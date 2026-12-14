CREATE OR REPLACE FUNCTION public.submit_player_loan(
  p_roster_id UUID,
  p_borrowing_organization_id UUID,
  p_start_date DATE,
  p_end_date DATE,
  p_loan_type TEXT,
  p_competition_id UUID DEFAULT NULL,
  p_allow_recall BOOLEAN DEFAULT TRUE,
  p_reason TEXT DEFAULT '',
  p_notes TEXT DEFAULT '',
  p_sha256_hash TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_caller UUID := auth.uid();
  v_lending_org UUID;
  v_football_id UUID;
  v_source_team_id UUID;
  v_source_team_age_category TEXT;
  v_borrowing_org public.organizations%ROWTYPE;
  v_loan_id UUID;
  v_payload JSONB;
  v_hash TEXT;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan.' USING ERRCODE = '42501';
  END IF;

  IF p_start_date IS NULL OR p_end_date IS NULL OR p_end_date < p_start_date THEN
    RAISE EXCEPTION 'Rentang tanggal peminjaman tidak valid.' USING ERRCODE = '22023';
  END IF;
  IF p_loan_type NOT IN ('tournament_period', 'seasonal', 'development') THEN
    RAISE EXCEPTION 'Jenis peminjaman tidak valid.' USING ERRCODE = '22023';
  END IF;

  SELECT team.id, team.organization_id, team.age_category, r.football_id
  INTO v_source_team_id, v_lending_org, v_source_team_age_category, v_football_id
  FROM public.rosters r
  JOIN public.teams team ON team.id = r.team_id
  WHERE r.id = p_roster_id
    AND r.is_active = true
  LIMIT 1;

  IF v_football_id IS NULL THEN
    RAISE EXCEPTION 'Roster sumber tidak aktif atau tidak ditemukan.' USING ERRCODE = 'P0002';
  END IF;

  IF NOT (
    EXISTS (
      SELECT 1 FROM public.organization_memberships om
      WHERE om.user_id = v_caller
        AND om.organization_id = v_lending_org
        AND om.role IN ('academy'::public.app_role, 'club'::public.app_role)
    )
    OR public.has_role(v_caller, 'admin'::public.app_role)
  ) THEN
    RAISE EXCEPTION 'Akun tidak berwenang mengajukan peminjaman dari organisasi ini.' USING ERRCODE = '42501';
  END IF;

  IF p_borrowing_organization_id IS NULL OR p_borrowing_organization_id = v_lending_org THEN
    RAISE EXCEPTION 'Organisasi peminjam harus berbeda dari organisasi asal.' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_borrowing_org
  FROM public.organizations
  WHERE id = p_borrowing_organization_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Organisasi peminjam tidak ditemukan.' USING ERRCODE = 'P0002';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.player_loans loan
    WHERE loan.football_id = v_football_id
      AND loan.status IN ('pending_guardian', 'pending_asprov', 'approved')
  ) THEN
    RAISE EXCEPTION 'Pemain masih memiliki pengajuan atau peminjaman aktif.' USING ERRCODE = '23505';
  END IF;

  v_payload := pg_catalog.jsonb_build_object(
    'roster_id', p_roster_id,
    'football_id', v_football_id,
    'lending_organization_id', v_lending_org,
    'borrowing_organization_id', p_borrowing_organization_id,
    'start_date', p_start_date,
    'end_date', p_end_date,
    'loan_type', p_loan_type,
    'competition_id', p_competition_id,
    'allow_recall', p_allow_recall,
    'reason', NULLIF(pg_catalog.btrim(p_reason), ''),
    'notes', NULLIF(pg_catalog.btrim(p_notes), ''),
    'timestamp', pg_catalog.to_char(pg_catalog.now(), 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
  );
  v_hash := COALESCE(NULLIF(pg_catalog.btrim(p_sha256_hash), ''), repeat('0', 64));

  INSERT INTO public.player_loans (
    football_id,
    lending_organization_id,
    borrowing_organization_id,
    competition_id,
    start_date,
    end_date,
    loan_type,
    recall_clause_allowed,
    status,
    notes,
    updated_at
  ) VALUES (
    v_football_id,
    v_lending_org,
    p_borrowing_organization_id,
    p_competition_id,
    p_start_date,
    p_end_date,
    p_loan_type,
    p_allow_recall,
    'pending_guardian',
    pg_catalog.btrim(p_reason) || CASE WHEN NULLIF(pg_catalog.btrim(p_notes), '') IS NULL THEN '' ELSE ' | ' || pg_catalog.btrim(p_notes) END,
    pg_catalog.now()
  ) RETURNING id INTO v_loan_id;

  INSERT INTO public.audit_logs (
    actor_user_id,
    event_code,
    domain,
    action,
    subject_id,
    sha256_hash,
    payload_diff
  ) VALUES (
    v_caller,
    'PLAYER_LOAN_INITIATED',
    'mutation',
    'loan',
    p_roster_id::TEXT,
    v_hash,
    v_payload
  );

  RETURN pg_catalog.jsonb_build_object(
    'success', true,
    'loan_id', v_loan_id,
    'status', 'pending_guardian',
    'lending_organization_id', v_lending_org,
    'borrowing_organization_id', p_borrowing_organization_id
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.approve_player_loan(p_loan_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_caller UUID := auth.uid();
  v_loan public.player_loans%ROWTYPE;
  v_source_team public.teams%ROWTYPE;
  v_source_roster public.rosters%ROWTYPE;
  v_target_team public.teams%ROWTYPE;
  v_target_roster_id UUID;
  v_payload JSONB;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_loan FROM public.player_loans WHERE id = p_loan_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pengajuan peminjaman tidak ditemukan.' USING ERRCODE = 'P0002';
  END IF;
  IF v_loan.status NOT IN ('pending_guardian', 'pending_asprov') THEN
    RAISE EXCEPTION 'Peminjaman tidak dalam status yang dapat disetujui.' USING ERRCODE = 'P0001';
  END IF;

  IF NOT (
    EXISTS (
      SELECT 1 FROM public.organization_memberships om
      WHERE om.user_id = v_caller
        AND om.organization_id IN (v_loan.lending_organization_id, v_loan.borrowing_organization_id)
        AND om.role IN ('academy'::public.app_role, 'club'::public.app_role, 'apssi'::public.app_role)
    )
    OR public.has_role(v_caller, 'pssi'::public.app_role)
    OR public.has_role(v_caller, 'admin'::public.app_role)
  ) THEN
    RAISE EXCEPTION 'Akun tidak berwenang menyetujui peminjaman ini.' USING ERRCODE = '42501';
  END IF;

  SELECT team.* INTO v_source_team
  FROM public.rosters roster
  JOIN public.teams team ON team.id = roster.team_id
  WHERE roster.football_id = v_loan.football_id
    AND team.organization_id = v_loan.lending_organization_id
    AND roster.is_active = true
  LIMIT 1;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Roster asal aktif tidak ditemukan.' USING ERRCODE = 'P0002';
  END IF;

  SELECT * INTO v_source_roster
  FROM public.rosters
  WHERE football_id = v_loan.football_id
    AND team_id = v_source_team.id
    AND is_active = true
  LIMIT 1;

  SELECT * INTO v_target_team
  FROM public.teams
  WHERE organization_id = v_loan.borrowing_organization_id
    AND age_category = v_source_team.age_category
  LIMIT 1;

  IF NOT FOUND THEN
    INSERT INTO public.teams (organization_id, name, age_category)
    VALUES (
      v_loan.borrowing_organization_id,
      'Loan ' || v_source_team.age_category,
      v_source_team.age_category
    )
    RETURNING * INTO v_target_team;
  END IF;

  SELECT id INTO v_target_roster_id
  FROM public.rosters
  WHERE football_id = v_loan.football_id
    AND team_id = v_target_team.id
  LIMIT 1;

  IF v_target_roster_id IS NULL THEN
    INSERT INTO public.rosters (
      team_id,
      football_id,
      jersey_number,
      position,
      is_active,
      loan_id,
      roster_status
    )
    SELECT
      v_target_team.id,
      v_loan.football_id,
      v_source_roster.jersey_number,
      v_source_roster.position,
      true,
      v_loan.id,
      'loaned_in'
    RETURNING id INTO v_target_roster_id;
  ELSE
    UPDATE public.rosters
    SET is_active = true,
        loan_id = v_loan.id,
        roster_status = 'loaned_in'
    WHERE id = v_target_roster_id;
  END IF;

  UPDATE public.rosters
  SET is_active = false,
      loan_id = v_loan.id,
      roster_status = 'loaned_out'
  WHERE id = v_source_roster.id;

  UPDATE public.player_loans
  SET status = 'approved', updated_at = pg_catalog.now()
  WHERE id = v_loan.id;

  v_payload := pg_catalog.jsonb_build_object(
    'loan_id', v_loan.id,
    'football_id', v_loan.football_id,
    'source_roster_id', v_source_roster.id,
    'target_roster_id', v_target_roster_id,
    'timestamp', pg_catalog.now()
  );

  INSERT INTO public.audit_logs (
    actor_user_id,
    event_code,
    domain,
    action,
    subject_id,
    sha256_hash,
    payload_diff
  ) VALUES (
    v_caller,
    'PLAYER_LOAN_APPROVED',
    'mutation',
    'loan',
    v_loan.id::TEXT,
    repeat('0', 64),
    v_payload
  );

  RETURN pg_catalog.jsonb_build_object(
    'success', true,
    'loan_id', v_loan.id,
    'status', 'approved',
    'target_roster_id', v_target_roster_id
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.recall_player_loan(p_loan_id UUID, p_reason TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_caller UUID := auth.uid();
  v_loan public.player_loans%ROWTYPE;
  v_source_roster public.rosters%ROWTYPE;
  v_target_roster public.rosters%ROWTYPE;
  v_payload JSONB;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_loan FROM public.player_loans WHERE id = p_loan_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Peminjaman tidak ditemukan.' USING ERRCODE = 'P0002';
  END IF;
  IF v_loan.status <> 'approved' THEN
    RAISE EXCEPTION 'Peminjaman tidak dalam status aktif.' USING ERRCODE = 'P0001';
  END IF;
  IF NOT v_loan.recall_clause_allowed THEN
    RAISE EXCEPTION 'Peminjaman ini tidak memiliki klausul recall.' USING ERRCODE = 'P0001';
  END IF;

  IF NOT (
    EXISTS (
      SELECT 1 FROM public.organization_memberships om
      WHERE om.user_id = v_caller
        AND om.organization_id = v_loan.lending_organization_id
        AND om.role IN ('academy'::public.app_role, 'club'::public.app_role)
    )
    OR public.has_role(v_caller, 'admin'::public.app_role)
  ) THEN
    RAISE EXCEPTION 'Hanya organisasi pemberi pinjaman atau admin yang dapat recall.' USING ERRCODE = '42501';
  END IF;

  IF NULLIF(pg_catalog.btrim(p_reason), '') IS NULL THEN
    RAISE EXCEPTION 'Alasan recall wajib diisi.' USING ERRCODE = '22023';
  END IF;

  SELECT r.* INTO v_source_roster
  FROM public.rosters r
  JOIN public.teams t ON t.id = r.team_id
  WHERE r.football_id = v_loan.football_id
    AND t.organization_id = v_loan.lending_organization_id
    AND r.loan_id = v_loan.id
  LIMIT 1;

  SELECT r.* INTO v_target_roster
  FROM public.rosters r
  JOIN public.teams t ON t.id = r.team_id
  WHERE r.football_id = v_loan.football_id
    AND t.organization_id = v_loan.borrowing_organization_id
    AND r.loan_id = v_loan.id
  LIMIT 1;

  IF v_source_roster.id IS NOT NULL THEN
    UPDATE public.rosters
    SET is_active = true, roster_status = 'permanent', loan_id = NULL
    WHERE id = v_source_roster.id;
  END IF;
  IF v_target_roster.id IS NOT NULL THEN
    UPDATE public.rosters
    SET is_active = false, roster_status = 'permanent', loan_id = NULL
    WHERE id = v_target_roster.id;
  END IF;

  UPDATE public.player_loans
  SET status = 'recalled', recalled_at = pg_catalog.now(), recall_reason = pg_catalog.btrim(p_reason), updated_at = pg_catalog.now()
  WHERE id = v_loan.id;

  v_payload := pg_catalog.jsonb_build_object(
    'loan_id', v_loan.id,
    'football_id', v_loan.football_id,
    'reason', pg_catalog.btrim(p_reason),
    'timestamp', pg_catalog.now()
  );

  INSERT INTO public.audit_logs (
    actor_user_id,
    event_code,
    domain,
    action,
    subject_id,
    sha256_hash,
    payload_diff
  ) VALUES (
    v_caller,
    'PLAYER_LOAN_RECALLED',
    'mutation',
    'recall',
    v_loan.id::TEXT,
    repeat('0', 64),
    v_payload
  );

  RETURN pg_catalog.jsonb_build_object(
    'success', true,
    'loan_id', v_loan.id,
    'status', 'recalled'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.submit_player_loan(UUID, UUID, DATE, DATE, TEXT, UUID, BOOLEAN, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_player_loan(UUID, UUID, DATE, DATE, TEXT, UUID, BOOLEAN, TEXT, TEXT, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.approve_player_loan(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_player_loan(UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.recall_player_loan(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.recall_player_loan(UUID, TEXT) TO authenticated;

DROP POLICY IF EXISTS "Organizations and federation can update player loans" ON public.player_loans;
CREATE POLICY "Organizations and federation can update player loans"
  ON public.player_loans
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.organization_memberships om
      WHERE om.user_id = (SELECT auth.uid())
        AND om.organization_id IN (lending_organization_id, borrowing_organization_id)
    )
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = (SELECT auth.uid())
        AND ur.is_active = true
        AND ur.role IN ('pssi', 'apssi', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.organization_memberships om
      WHERE om.user_id = (SELECT auth.uid())
        AND om.organization_id IN (lending_organization_id, borrowing_organization_id)
    )
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = (SELECT auth.uid())
        AND ur.is_active = true
        AND ur.role IN ('pssi', 'apssi', 'admin')
    )
  );

CREATE OR REPLACE FUNCTION public.touch_player_loans_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = pg_catalog.now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS player_loans_touch_updated_at ON public.player_loans;
CREATE TRIGGER player_loans_touch_updated_at
BEFORE UPDATE ON public.player_loans
FOR EACH ROW EXECUTE FUNCTION public.touch_player_loans_updated_at();

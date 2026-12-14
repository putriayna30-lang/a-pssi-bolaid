CREATE OR REPLACE FUNCTION public.submit_player_loan_guardian_consent(
  p_loan_id UUID,
  p_reason TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_caller UUID := auth.uid();
  v_loan public.player_loans%ROWTYPE;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_loan FROM public.player_loans WHERE id = p_loan_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pengajuan peminjaman tidak ditemukan.' USING ERRCODE = 'P0002';
  END IF;
  IF v_loan.status <> 'pending_guardian' THEN
    RAISE EXCEPTION 'Persetujuan wali hanya berlaku untuk pengajuan menunggu guardian.' USING ERRCODE = 'P0001';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.guardianships g
    WHERE g.parent_user_id = v_caller
      AND g.player_id = v_loan.football_id
      AND g.status = 'active'
  ) THEN
    RAISE EXCEPTION 'Akun tidak memiliki kuasa asuh aktif untuk pemain peminjaman.' USING ERRCODE = '42501';
  END IF;

  UPDATE public.player_loans
  SET status = 'pending_asprov', notes = COALESCE(NULLIF(pg_catalog.btrim(p_reason), ''), notes), updated_at = pg_catalog.now()
  WHERE id = v_loan.id;

  INSERT INTO public.audit_logs (
    actor_user_id, event_code, domain, action, subject_id, sha256_hash, payload_diff
  ) VALUES (
    v_caller, 'PLAYER_LOAN_GUARDIAN_APPROVED', 'mutation', 'guardian_approval', v_loan.id::TEXT,
    repeat('0', 64), pg_catalog.jsonb_build_object(
      'loan_id', v_loan.id, 'football_id', v_loan.football_id,
      'reason', NULLIF(pg_catalog.btrim(p_reason), ''), 'timestamp', pg_catalog.now()
    )
  );

  RETURN pg_catalog.jsonb_build_object('success', true, 'loan_id', v_loan.id, 'status', 'pending_asprov');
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
  IF v_loan.status <> 'pending_asprov' THEN
    RAISE EXCEPTION 'Persetujuan federasi membutuhkan status pending_asprov.' USING ERRCODE = 'P0001';
  END IF;
  IF NOT (
    public.has_role(v_caller, 'pssi'::public.app_role)
    OR public.has_role(v_caller, 'apssi'::public.app_role)
    OR public.has_role(v_caller, 'admin'::public.app_role)
  ) THEN
    RAISE EXCEPTION 'Hanya pengelola federasi yang dapat menyetujui peminjaman.' USING ERRCODE = '42501';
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
    VALUES (v_loan.borrowing_organization_id, 'Loan ' || v_source_team.age_category, v_source_team.age_category)
    RETURNING * INTO v_target_team;
  END IF;

  SELECT id INTO v_target_roster_id
  FROM public.rosters
  WHERE football_id = v_loan.football_id AND team_id = v_target_team.id
  LIMIT 1;

  IF v_target_roster_id IS NULL THEN
    INSERT INTO public.rosters (
      team_id, football_id, jersey_number, position, is_active, loan_id, roster_status
    )
    SELECT v_target_team.id, v_loan.football_id, v_source_roster.jersey_number,
      v_source_roster.position, true, v_loan.id, 'loaned_in'
    RETURNING id INTO v_target_roster_id;
  ELSE
    UPDATE public.rosters
    SET is_active = true, loan_id = v_loan.id, roster_status = 'loaned_in'
    WHERE id = v_target_roster_id;
  END IF;

  UPDATE public.rosters
  SET is_active = false, loan_id = v_loan.id, roster_status = 'loaned_out'
  WHERE id = v_source_roster.id;

  UPDATE public.player_loans
  SET status = 'approved', updated_at = pg_catalog.now()
  WHERE id = v_loan.id;

  v_payload := pg_catalog.jsonb_build_object(
    'loan_id', v_loan.id, 'football_id', v_loan.football_id,
    'source_roster_id', v_source_roster.id, 'target_roster_id', v_target_roster_id,
    'timestamp', pg_catalog.now()
  );

  INSERT INTO public.audit_logs (
    actor_user_id, event_code, domain, action, subject_id, sha256_hash, payload_diff
  ) VALUES (
    v_caller, 'PLAYER_LOAN_APPROVED', 'mutation', 'loan', v_loan.id::TEXT,
    repeat('0', 64), v_payload
  );

  RETURN pg_catalog.jsonb_build_object(
    'success', true, 'loan_id', v_loan.id, 'status', 'approved',
    'target_roster_id', v_target_roster_id
  );
END;
$$;

DROP POLICY IF EXISTS "Organizations and federation can update player_loans" ON public.player_loans;
DROP POLICY IF EXISTS "Organizations and federation can update player loans" ON public.player_loans;
DROP POLICY IF EXISTS "Lending organization can insert player loans" ON public.player_loans;

REVOKE INSERT, UPDATE ON public.player_loans FROM authenticated;
REVOKE INSERT, UPDATE ON public.player_loans FROM anon;

REVOKE ALL ON FUNCTION public.submit_player_loan_guardian_consent(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_player_loan_guardian_consent(UUID, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.approve_player_loan(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_player_loan(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.reject_player_loan(p_loan_id UUID, p_reason TEXT)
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
  IF v_loan.status NOT IN ('pending_guardian', 'pending_asprov') THEN
    RAISE EXCEPTION 'Pengajuan peminjaman tidak dapat ditolak pada status ini.' USING ERRCODE = 'P0001';
  END IF;
  IF NOT (
    public.has_role(v_caller, 'pssi'::public.app_role)
    OR public.has_role(v_caller, 'apssi'::public.app_role)
    OR public.has_role(v_caller, 'admin'::public.app_role)
  ) THEN
    RAISE EXCEPTION 'Hanya pengelola federasi yang dapat menolak peminjaman.' USING ERRCODE = '42501';
  END IF;
  IF NULLIF(pg_catalog.btrim(p_reason), '') IS NULL THEN
    RAISE EXCEPTION 'Alasan penolakan wajib diisi.' USING ERRCODE = '22023';
  END IF;

  UPDATE public.player_loans
  SET status = 'rejected', notes = pg_catalog.btrim(p_reason), updated_at = pg_catalog.now()
  WHERE id = v_loan.id;

  INSERT INTO public.audit_logs (
    actor_user_id, event_code, domain, action, subject_id, sha256_hash, payload_diff
  ) VALUES (
    v_caller,
    'PLAYER_LOAN_REJECTED',
    'mutation',
    'reject',
    v_loan.id::TEXT,
    repeat('0', 64),
    pg_catalog.jsonb_build_object('loan_id', v_loan.id, 'reason', pg_catalog.btrim(p_reason), 'timestamp', pg_catalog.now())
  );

  RETURN pg_catalog.jsonb_build_object('success', true, 'loan_id', v_loan.id, 'status', 'rejected');
END;
$$;

CREATE OR REPLACE FUNCTION public.complete_player_loan(p_loan_id UUID)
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
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_loan FROM public.player_loans WHERE id = p_loan_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Peminjaman tidak ditemukan.' USING ERRCODE = 'P0002';
  END IF;
  IF v_loan.status <> 'approved' THEN
    RAISE EXCEPTION 'Hanya peminjaman berstatus disetujui yang dapat diselesaikan.' USING ERRCODE = 'P0001';
  END IF;
  IF NOT (
    public.has_role(v_caller, 'pssi'::public.app_role)
    OR public.has_role(v_caller, 'apssi'::public.app_role)
    OR public.has_role(v_caller, 'admin'::public.app_role)
  ) THEN
    RAISE EXCEPTION 'Hanya pengelola federasi yang dapat menyelesaikan peminjaman.' USING ERRCODE = '42501';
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

  IF v_source_roster.id IS NULL OR v_target_roster.id IS NULL THEN
    RAISE EXCEPTION 'Roster peminjaman tidak lengkap; lifecycle tidak dapat diselesaikan.' USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.rosters
  SET is_active = true, roster_status = 'permanent', loan_id = NULL
  WHERE id = v_source_roster.id;

  UPDATE public.rosters
  SET is_active = false, roster_status = 'permanent', loan_id = NULL
  WHERE id = v_target_roster.id;

  UPDATE public.player_loans
  SET status = 'completed', updated_at = pg_catalog.now()
  WHERE id = v_loan.id;

  INSERT INTO public.audit_logs (
    actor_user_id, event_code, domain, action, subject_id, sha256_hash, payload_diff
  ) VALUES (
    v_caller,
    'PLAYER_LOAN_COMPLETED',
    'mutation',
    'complete',
    v_loan.id::TEXT,
    repeat('0', 64),
    pg_catalog.jsonb_build_object(
      'loan_id', v_loan.id,
      'football_id', v_loan.football_id,
      'source_roster_id', v_source_roster.id,
      'target_roster_id', v_target_roster.id,
      'timestamp', pg_catalog.now()
    )
  );

  RETURN pg_catalog.jsonb_build_object(
    'success', true,
    'loan_id', v_loan.id,
    'status', 'completed',
    'source_roster_id', v_source_roster.id,
    'target_roster_id', v_target_roster.id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.reject_player_loan(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reject_player_loan(UUID, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.complete_player_loan(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_player_loan(UUID) TO authenticated;

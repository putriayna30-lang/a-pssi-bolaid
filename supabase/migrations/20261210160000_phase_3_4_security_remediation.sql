-- ====================================================================
-- A-PSSI BoladID - Phase 3.4 Security Remediation Migration
-- Migration ID: 20261210160000_phase_3_4_security_remediation.sql
-- Temuan: SEC-01 s.d SEC-07 & RLS InitPlan Performance Optimization
-- ====================================================================

-- --------------------------------------------------------------------
-- 1. SEC-01 & SEC-02: Hardening Hak Akses Tabel & Default Privileges
-- --------------------------------------------------------------------
-- Cabut seluruh privilege default berlebih dari role anon
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;

-- Berikan hanya SELECT pada tabel yang memang dikonsumsi publik
GRANT SELECT ON public.competitions TO anon;
GRANT SELECT ON public.organizations TO anon;
GRANT SELECT ON public.football_ids TO anon;
GRANT SELECT ON public.matches TO anon;

-- Cabut wewenang TRUNCATE, TRIGGER, dan REFERENCES dari role aplikasi (anon & authenticated)
REVOKE TRUNCATE, TRIGGER, REFERENCES ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

-- Perketat default privileges untuk tabel yang dibuat di masa mendatang
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE TRUNCATE, TRIGGER, REFERENCES ON TABLES FROM authenticated;

-- --------------------------------------------------------------------
-- 2. SEC-03 & SEC-04: Default Function & Sequence Privileges
-- --------------------------------------------------------------------
-- Cabut izin eksekusi otomatis pada fungsi baru
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon;

-- Cabut akses sequence berlebih
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM PUBLIC, anon;

-- --------------------------------------------------------------------
-- 3. SEC-07: Kunci Mutasi & TRUNCATE pada Log Audit (Append-Only)
-- --------------------------------------------------------------------
-- Pastikan authenticated hanya dapat melakukan INSERT & SELECT pada audit_logs
REVOKE UPDATE, DELETE, TRUNCATE ON public.audit_logs FROM authenticated;
REVOKE UPDATE, DELETE, TRUNCATE ON public.consent_audit_trail FROM authenticated;

-- Perbarui fungsi pemicu integritas audit log
CREATE OR REPLACE FUNCTION public.prevent_audit_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RAISE EXCEPTION 'Audit logs and consent audit trails are strictly append-only (immutable)';
END;
$$;

-- --------------------------------------------------------------------
-- 4. SEC-06: Hardening has_role (Pencegahan Eksplorasi ID Bebas)
-- --------------------------------------------------------------------
-- Sediakan overload 1-argumen yang otomatis mengikat ke auth.uid() pengguna aktif
CREATE OR REPLACE FUNCTION public.has_role(_role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid()) AND role = _role AND is_active = true
  );
$$;

-- Perketat overload 2-argumen: jika memeriksa user lain, wajib superadmin atau service_role
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _user_id IS DISTINCT FROM (SELECT auth.uid()) THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = (SELECT auth.uid()) AND role = 'admin'::public.app_role AND is_active = true
    ) AND (SELECT auth.role()) <> 'service_role' THEN
      RETURN FALSE;
    END IF;
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role AND is_active = true
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.has_role(public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(public.app_role) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) TO authenticated, service_role;

-- --------------------------------------------------------------------
-- 5. SEC-05: Hardening RPC batch_sync_field_attendance
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.batch_sync_field_attendance(payload JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_id UUID := (SELECT auth.uid());
  item JSONB;
  synced_count INT := 0;
  v_session_id UUID;
  v_football_id UUID;
  v_status_text TEXT;
  v_status public.attendance_status;
  v_team_id UUID;
  v_coach_id UUID;
BEGIN
  -- 1. Validasi Autentikasi Pengguna
  IF caller_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required for field synchronization';
  END IF;

  -- 2. Validasi Hak Akses Peran Lapangan
  IF NOT (
    public.has_role(caller_id, 'coach'::public.app_role)
    OR public.has_role(caller_id, 'academy'::public.app_role)
    OR public.has_role(caller_id, 'admin'::public.app_role)
  ) THEN
    RAISE EXCEPTION 'Insufficient role to synchronize attendance';
  END IF;

  -- 3. Validasi Tipe & Batas Ukuran Batch Payload (Maksimum 100 entri)
  IF jsonb_typeof(payload) <> 'array' THEN
    RAISE EXCEPTION 'Payload must be a valid JSON array';
  END IF;

  IF jsonb_array_length(payload) = 0 THEN
    RETURN jsonb_build_object('success', true, 'synced_count', 0, 'message', 'Empty payload');
  END IF;

  IF jsonb_array_length(payload) > 100 THEN
    RAISE EXCEPTION 'Batch size exceeds maximum limit of 100 entries per request';
  END IF;

  -- 4. Iterasi dan Validasi Lingkup Sesi serta Roster
  FOR item IN SELECT * FROM jsonb_array_elements(payload)
  LOOP
    v_session_id := (item->>'session_id')::UUID;
    v_football_id := (item->>'football_id')::UUID;
    v_status_text := item->>'status';

    -- Validasi status kehadiran resmi
    IF v_status_text NOT IN ('hadir', 'izin', 'sakit', 'absen') THEN
      RAISE EXCEPTION 'Invalid attendance status: %', v_status_text;
    END IF;
    v_status := v_status_text::public.attendance_status;

    -- Validasi keberadaan sesi latihan
    SELECT team_id, coach_id INTO v_team_id, v_coach_id
    FROM public.training_sessions
    WHERE id = v_session_id;

    IF v_team_id IS NULL THEN
      RAISE EXCEPTION 'Training session % not found', v_session_id;
    END IF;

    -- Validasi otorisasi pelatih/staf atas sesi latihan tersebut
    IF NOT (
      caller_id = v_coach_id
      OR public.has_role(caller_id, 'admin'::public.app_role)
      OR EXISTS (SELECT 1 FROM public.teams t WHERE t.id = v_team_id AND t.head_coach_id = caller_id)
      OR public.has_role(caller_id, 'academy'::public.app_role)
    ) THEN
      RAISE EXCEPTION 'Caller is not authorized for training session %', v_session_id;
    END IF;

    -- Validasi apakah atlet terdaftar aktif dalam roster tim sesi tersebut
    IF NOT EXISTS (
      SELECT 1 FROM public.rosters
      WHERE team_id = v_team_id AND football_id = v_football_id AND is_active = true
    ) THEN
      RAISE EXCEPTION 'Athlete % is not in active roster for team %', v_football_id, v_team_id;
    END IF;

    -- Simpan entri presensi
    INSERT INTO public.attendance_logs (
      session_id,
      football_id,
      status,
      checkin_method,
      recorded_at,
      synced_from_offline
    ) VALUES (
      v_session_id,
      v_football_id,
      v_status,
      COALESCE(item->>'checkin_method', 'kiosk_barcode'),
      COALESCE((item->>'recorded_at')::TIMESTAMPTZ, now()),
      true
    )
    ON CONFLICT (session_id, football_id) DO UPDATE
    SET status = EXCLUDED.status,
        recorded_at = EXCLUDED.recorded_at,
        synced_from_offline = true;

    synced_count := synced_count + 1;
  END LOOP;

  RETURN jsonb_build_object('success', true, 'synced_count', synced_count);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.batch_sync_field_attendance(JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.batch_sync_field_attendance(JSONB) TO authenticated, service_role;

-- --------------------------------------------------------------------
-- 6. Optimasi InitPlan RLS (Subplan Invariant untuk Peningkatan Performa)
-- --------------------------------------------------------------------

-- Profiles
DROP POLICY IF EXISTS "Users read own profile or admin" ON public.profiles;
CREATE POLICY "Users read own profile or admin" ON public.profiles
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile" ON public.profiles
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- User Roles
DROP POLICY IF EXISTS "Users read own roles" ON public.user_roles;
CREATE POLICY "Users read own roles" ON public.user_roles
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Guardianships
DROP POLICY IF EXISTS "Parents manage own guardianships" ON public.guardianships;
CREATE POLICY "Parents manage own guardianships" ON public.guardianships
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = parent_user_id)
  WITH CHECK ((SELECT auth.uid()) = parent_user_id);

-- Consent Audit Trail
DROP POLICY IF EXISTS "Parents read consent audit for their children" ON public.consent_audit_trail;
CREATE POLICY "Parents read consent audit for their children" ON public.consent_audit_trail
  FOR SELECT TO authenticated
  USING (
    guardianship_id IN (SELECT id FROM public.guardianships WHERE parent_user_id = (SELECT auth.uid()))
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  );

-- Organizations
DROP POLICY IF EXISTS "Org managers manage their org" ON public.organizations;
CREATE POLICY "Org managers manage their org" ON public.organizations
  FOR ALL TO authenticated
  USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role) OR public.has_role((SELECT auth.uid()), 'academy'::public.app_role))
  WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'::public.app_role) OR public.has_role((SELECT auth.uid()), 'academy'::public.app_role));

-- Teams
DROP POLICY IF EXISTS "Coaches and admins manage teams" ON public.teams;
CREATE POLICY "Coaches and admins manage teams" ON public.teams
  FOR ALL TO authenticated
  USING (public.has_role((SELECT auth.uid()), 'coach'::public.app_role) OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  WITH CHECK (public.has_role((SELECT auth.uid()), 'coach'::public.app_role) OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role));

-- Rosters
DROP POLICY IF EXISTS "Staff manages rosters" ON public.rosters;
CREATE POLICY "Staff manages rosters" ON public.rosters
  FOR ALL TO authenticated
  USING (
    public.has_role((SELECT auth.uid()), 'coach'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  )
  WITH CHECK (
    public.has_role((SELECT auth.uid()), 'coach'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  );

DROP POLICY IF EXISTS "Players read own roster entry" ON public.rosters;
CREATE POLICY "Players read own roster entry" ON public.rosters
  FOR SELECT TO authenticated
  USING (
    football_id IN (SELECT id FROM public.football_ids WHERE user_id = (SELECT auth.uid()))
    OR football_id IN (SELECT player_id FROM public.guardianships WHERE parent_user_id = (SELECT auth.uid()) AND status = 'active')
  );

-- Training Sessions
DROP POLICY IF EXISTS "Involved users read training sessions" ON public.training_sessions;
CREATE POLICY "Involved users read training sessions" ON public.training_sessions
  FOR SELECT TO authenticated
  USING (
    coach_id = (SELECT auth.uid())
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
    OR EXISTS (SELECT 1 FROM public.teams t WHERE t.id = team_id AND t.head_coach_id = (SELECT auth.uid()))
    OR EXISTS (SELECT 1 FROM public.rosters r JOIN public.football_ids f ON f.id = r.football_id WHERE r.team_id = training_sessions.team_id AND r.is_active AND f.user_id = (SELECT auth.uid()))
    OR EXISTS (SELECT 1 FROM public.rosters r JOIN public.guardianships g ON g.player_id = r.football_id WHERE r.team_id = training_sessions.team_id AND r.is_active AND g.status = 'active' AND g.parent_user_id = (SELECT auth.uid()))
  );

-- Filanesia Assessments
DROP POLICY IF EXISTS "Involved users read assessments" ON public.filanesia_assessments;
CREATE POLICY "Involved users read assessments" ON public.filanesia_assessments
  FOR SELECT TO authenticated
  USING (
    football_id IN (SELECT id FROM public.football_ids WHERE user_id = (SELECT auth.uid()))
    OR football_id IN (SELECT player_id FROM public.guardianships WHERE parent_user_id = (SELECT auth.uid()) AND status = 'active')
    OR evaluator_id = (SELECT auth.uid())
    OR public.has_role((SELECT auth.uid()), 'coach'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'scout'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  );

DROP POLICY IF EXISTS "Coaches insert assessments" ON public.filanesia_assessments;
CREATE POLICY "Coaches insert assessments" ON public.filanesia_assessments
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role((SELECT auth.uid()), 'coach'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  );

-- Referee Appointments
DROP POLICY IF EXISTS "Referees read own appointments" ON public.referee_appointments;
CREATE POLICY "Referees read own appointments" ON public.referee_appointments
  FOR SELECT TO authenticated
  USING (
    referee_user_id = (SELECT auth.uid())
    OR public.has_role((SELECT auth.uid()), 'referee'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  );

-- Audit Logs
DROP POLICY IF EXISTS "Admins read audit logs" ON public.audit_logs;
CREATE POLICY "Admins read audit logs" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (
    public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
  );

DROP POLICY IF EXISTS "Authenticated users insert audit log" ON public.audit_logs;
CREATE POLICY "Authenticated users insert audit log" ON public.audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (actor_user_id IS NULL OR actor_user_id = (SELECT auth.uid()));

-- SSB Curriculums
DROP POLICY IF EXISTS "Coaches and academies read curriculums" ON public.ssb_curriculums;
CREATE POLICY "Coaches and academies read curriculums" ON public.ssb_curriculums
  FOR SELECT TO authenticated
  USING (
    public.has_role((SELECT auth.uid()), 'coach'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  );

-- Match Incidents
DROP POLICY IF EXISTS "Competition managers and admins insert match incidents" ON public.match_incidents;
CREATE POLICY "Competition managers and admins insert match incidents" ON public.match_incidents
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role((SELECT auth.uid()), 'competition'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  );

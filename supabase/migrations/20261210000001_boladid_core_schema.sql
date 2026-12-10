-- =============================================================================
-- A-PSSI BoladID: Core Relational Database Schema & RLS Policies
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. ENUMS
CREATE TYPE public.app_role AS ENUM (
  'player', 'parent', 'coach', 'academy', 'competition',
  'apssi', 'pssi', 'referee', 'scout', 'club', 'admin'
);

CREATE TYPE public.verification_status AS ENUM (
  'draft', 'pending', 'verified', 'revision', 'rejected', 'expired'
);

CREATE TYPE public.attendance_status AS ENUM (
  'hadir', 'izin', 'sakit', 'absen'
);

-- =============================================================================
-- KLUSTER A: IDENTITAS & HAK AKSES (AUTH & RBAC)
-- =============================================================================

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  avatar_url TEXT,
  city TEXT,
  province TEXT,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read profiles" ON public.profiles
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  is_active BOOLEAN DEFAULT true NOT NULL,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role AND is_active = true
  );
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) TO authenticated, service_role;

CREATE TABLE public.football_ids (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  bid_number VARCHAR(30) NOT NULL UNIQUE,
  nik_hash VARCHAR(64) NOT NULL,
  nisn VARCHAR(20),
  birth_date DATE NOT NULL,
  birth_place TEXT NOT NULL,
  gender VARCHAR(10) DEFAULT 'L' NOT NULL,
  preferred_foot VARCHAR(10) DEFAULT 'Kanan',
  primary_position VARCHAR(50) DEFAULT 'Gelandang Serang',
  status public.verification_status DEFAULT 'pending' NOT NULL,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);
GRANT SELECT ON public.football_ids TO anon;
GRANT SELECT, INSERT, UPDATE ON public.football_ids TO authenticated;
GRANT ALL ON public.football_ids TO service_role;
ALTER TABLE public.football_ids ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can verify masked BID" ON public.football_ids
  FOR SELECT TO anon, authenticated USING (status = 'verified');

-- =============================================================================
-- KLUSTER B: PERLINDUNGAN ANAK & KUASA ASUH
-- =============================================================================

CREATE TABLE public.guardianships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  player_id UUID REFERENCES public.football_ids(id) ON DELETE CASCADE NOT NULL,
  relation_type VARCHAR(20) NOT NULL,
  consent_medical BOOLEAN DEFAULT false NOT NULL,
  consent_media BOOLEAN DEFAULT false NOT NULL,
  consent_safeguarding BOOLEAN DEFAULT false NOT NULL,
  status VARCHAR(20) DEFAULT 'active' NOT NULL CHECK (status IN ('active', 'revoked')),
  consent_signed_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(parent_user_id, player_id)
);
GRANT SELECT, INSERT, UPDATE ON public.guardianships TO authenticated;
GRANT ALL ON public.guardianships TO service_role;
ALTER TABLE public.guardianships ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Guardians read and update own relations" ON public.guardianships
  FOR ALL TO authenticated
  USING (auth.uid() = parent_user_id)
  WITH CHECK (auth.uid() = parent_user_id);

CREATE TABLE public.consent_audit_trail (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guardianship_id UUID REFERENCES public.guardianships(id) ON DELETE CASCADE NOT NULL,
  action VARCHAR(20) NOT NULL,
  reason TEXT,
  evidence_hash VARCHAR(64) NOT NULL,
  ip_address INET,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);
GRANT SELECT, INSERT ON public.consent_audit_trail TO authenticated;
GRANT ALL ON public.consent_audit_trail TO service_role;
ALTER TABLE public.consent_audit_trail ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Parents and Admins read consent audit" ON public.consent_audit_trail
  FOR SELECT TO authenticated
  USING (
    guardianship_id IN (SELECT id FROM public.guardianships WHERE parent_user_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin')
  );

-- =============================================================================
-- KLUSTER C: ORGANISASI, AKADEMI, & SKUAD
-- =============================================================================

CREATE TABLE public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(80) NOT NULL UNIQUE,
  legal_name TEXT NOT NULL,
  org_type VARCHAR(30) NOT NULL,
  accreditation_star INT DEFAULT 1,
  city TEXT NOT NULL,
  province TEXT NOT NULL,
  is_verified BOOLEAN DEFAULT false NOT NULL,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);
GRANT SELECT ON public.organizations TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.organizations TO authenticated;
GRANT ALL ON public.organizations TO service_role;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read organizations" ON public.organizations
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admin & Org Admins update organization" ON public.organizations
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'academy'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'academy'));

CREATE TABLE public.teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  name VARCHAR(100) NOT NULL,
  age_category VARCHAR(10) NOT NULL,
  head_coach_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);
GRANT SELECT ON public.teams TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.teams TO authenticated;
GRANT ALL ON public.teams TO service_role;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read teams" ON public.teams FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.rosters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID REFERENCES public.teams(id) ON DELETE CASCADE NOT NULL,
  football_id UUID REFERENCES public.football_ids(id) ON DELETE CASCADE NOT NULL,
  jersey_number INT,
  position VARCHAR(50),
  is_active BOOLEAN DEFAULT true NOT NULL,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(team_id, football_id)
);
GRANT SELECT ON public.rosters TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.rosters TO authenticated;
GRANT ALL ON public.rosters TO service_role;
ALTER TABLE public.rosters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read rosters" ON public.rosters FOR SELECT TO anon, authenticated USING (true);

-- =============================================================================
-- KLUSTER D: KEPELATIHAN, FILANESIA, & PRESENSI LAPANGAN
-- =============================================================================

CREATE TABLE public.training_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID REFERENCES public.teams(id) ON DELETE CASCADE NOT NULL,
  coach_id UUID REFERENCES auth.users(id) NOT NULL,
  session_date DATE NOT NULL,
  start_time TIME NOT NULL,
  title TEXT NOT NULL,
  venue TEXT NOT NULL,
  duration_minutes INT DEFAULT 90 NOT NULL,
  rpe_load NUMERIC(3,1) DEFAULT 7.5,
  phases_json JSONB,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_sessions TO authenticated;
GRANT ALL ON public.training_sessions TO service_role;
ALTER TABLE public.training_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated read training sessions" ON public.training_sessions
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Coaches manage training sessions" ON public.training_sessions
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'coach') OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'coach') OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.attendance_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES public.training_sessions(id) ON DELETE CASCADE NOT NULL,
  football_id UUID REFERENCES public.football_ids(id) ON DELETE CASCADE NOT NULL,
  status public.attendance_status NOT NULL,
  checkin_method VARCHAR(30) DEFAULT 'kiosk_barcode',
  recorded_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  synced_from_offline BOOLEAN DEFAULT false,
  UNIQUE(session_id, football_id)
);
GRANT SELECT, INSERT, UPDATE ON public.attendance_logs TO authenticated;
GRANT ALL ON public.attendance_logs TO service_role;
ALTER TABLE public.attendance_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff manage attendance" ON public.attendance_logs
  FOR ALL TO authenticated
  USING (
    public.has_role(auth.uid(), 'coach') OR public.has_role(auth.uid(), 'academy') OR public.has_role(auth.uid(), 'admin')
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'coach') OR public.has_role(auth.uid(), 'academy') OR public.has_role(auth.uid(), 'admin')
  );
CREATE POLICY "Players and Parents view attendance" ON public.attendance_logs
  FOR SELECT TO authenticated
  USING (
    football_id IN (SELECT id FROM public.football_ids WHERE user_id = auth.uid())
    OR football_id IN (SELECT player_id FROM public.guardianships WHERE parent_user_id = auth.uid() AND status = 'active')
  );

CREATE TABLE public.filanesia_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  football_id UUID REFERENCES public.football_ids(id) ON DELETE CASCADE NOT NULL,
  evaluator_id UUID REFERENCES auth.users(id) NOT NULL,
  quarter VARCHAR(10) NOT NULL,
  teknik NUMERIC(4,1) NOT NULL,
  taktik NUMERIC(4,1) NOT NULL,
  fisik NUMERIC(4,1) NOT NULL,
  mental NUMERIC(4,1) NOT NULL,
  sosial NUMERIC(4,1) NOT NULL,
  growth_phv_status VARCHAR(30) DEFAULT 'Peak-PHV',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);
GRANT SELECT, INSERT, UPDATE ON public.filanesia_assessments TO authenticated;
GRANT ALL ON public.filanesia_assessments TO service_role;
ALTER TABLE public.filanesia_assessments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "View Filanesia Assessment" ON public.filanesia_assessments
  FOR SELECT TO authenticated
  USING (
    football_id IN (SELECT id FROM public.football_ids WHERE user_id = auth.uid())
    OR football_id IN (SELECT player_id FROM public.guardianships WHERE parent_user_id = auth.uid() AND status = 'active')
    OR evaluator_id = auth.uid()
    OR public.has_role(auth.uid(), 'coach')
    OR public.has_role(auth.uid(), 'scout')
    OR public.has_role(auth.uid(), 'admin')
  );
CREATE POLICY "Coaches Insert Assessment" ON public.filanesia_assessments
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'coach') OR public.has_role(auth.uid(), 'admin'));

-- =============================================================================
-- KLUSTER E: KOMPETISI, PERANGKAT LAGA, & MATCHDAY
-- =============================================================================

CREATE TABLE public.competitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organizer_id UUID REFERENCES public.organizations(id) ON DELETE RESTRICT NOT NULL,
  name TEXT NOT NULL,
  age_category VARCHAR(10) NOT NULL,
  sanction_p_ssi_number VARCHAR(80),
  status VARCHAR(20) DEFAULT 'Berlangsung' NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);
GRANT SELECT ON public.competitions TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.competitions TO authenticated;
GRANT ALL ON public.competitions TO service_role;
ALTER TABLE public.competitions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read competitions" ON public.competitions FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  competition_id UUID REFERENCES public.competitions(id) ON DELETE CASCADE NOT NULL,
  home_team_id UUID REFERENCES public.teams(id) NOT NULL,
  away_team_id UUID REFERENCES public.teams(id) NOT NULL,
  venue TEXT NOT NULL,
  match_date TIMESTAMPTZ NOT NULL,
  home_score INT DEFAULT 0,
  away_score INT DEFAULT 0,
  status VARCHAR(20) DEFAULT 'Mendatang' NOT NULL,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);
GRANT SELECT ON public.matches TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.matches TO authenticated;
GRANT ALL ON public.matches TO service_role;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read matches" ON public.matches FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.match_incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID REFERENCES public.matches(id) ON DELETE CASCADE NOT NULL,
  minute INT NOT NULL,
  incident_type VARCHAR(20) NOT NULL,
  team_id UUID REFERENCES public.teams(id) NOT NULL,
  player_id UUID REFERENCES public.football_ids(id),
  sub_in_player_id UUID REFERENCES public.football_ids(id),
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);
GRANT SELECT ON public.match_incidents TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.match_incidents TO authenticated;
GRANT ALL ON public.match_incidents TO service_role;
ALTER TABLE public.match_incidents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read match incidents" ON public.match_incidents FOR SELECT TO anon, authenticated USING (true);

-- Domain expansion to reach 18 relational tables.
CREATE TABLE public.ssb_curriculums (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  age_category VARCHAR(20) NOT NULL,
  duration_weeks INT NOT NULL,
  accreditation_level VARCHAR(20) NOT NULL,
  approved_by_asprov BOOLEAN DEFAULT false NOT NULL,
  document_summary TEXT,
  phases_json JSONB,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);
GRANT SELECT ON public.ssb_curriculums TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ssb_curriculums TO authenticated;
GRANT ALL ON public.ssb_curriculums TO service_role;
ALTER TABLE public.ssb_curriculums ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read curricula" ON public.ssb_curriculums FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.referee_appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID REFERENCES public.matches(id) ON DELETE CASCADE NOT NULL,
  referee_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  letter_number TEXT NOT NULL,
  status VARCHAR(20) DEFAULT 'pending' NOT NULL,
  checked_in_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);
GRANT SELECT, INSERT, UPDATE ON public.referee_appointments TO authenticated;
GRANT ALL ON public.referee_appointments TO service_role;
ALTER TABLE public.referee_appointments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Referees and admins read appointments" ON public.referee_appointments
  FOR SELECT TO authenticated
  USING (
    referee_user_id = auth.uid() OR public.has_role(auth.uid(), 'referee') OR public.has_role(auth.uid(), 'admin')
  );

CREATE TABLE public.bap_archives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID REFERENCES public.matches(id) ON DELETE CASCADE NOT NULL,
  referee_id UUID REFERENCES auth.users(id),
  letter_number TEXT NOT NULL,
  signed_at TIMESTAMPTZ,
  sha256_hash VARCHAR(64) NOT NULL,
  incidents_count INT DEFAULT 0 NOT NULL,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);
GRANT SELECT ON public.bap_archives TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.bap_archives TO authenticated;
GRANT ALL ON public.bap_archives TO service_role;
ALTER TABLE public.bap_archives ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read signed BAP archive" ON public.bap_archives
  FOR SELECT TO anon, authenticated USING (signed_at IS NOT NULL);

-- =============================================================================
-- KLUSTER F: AUDIT TRAIL LINTAS ORGANISASI (APPEND-ONLY)
-- =============================================================================

CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES auth.users(id),
  event_code VARCHAR(30) NOT NULL,
  domain VARCHAR(20) NOT NULL,
  action TEXT NOT NULL,
  subject_id TEXT,
  sha256_hash VARCHAR(64) NOT NULL,
  payload_diff JSONB,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);
GRANT SELECT, INSERT ON public.audit_logs TO authenticated;
GRANT ALL ON public.audit_logs TO service_role;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Auditors and Admins view audit logs" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'pssi'));
CREATE POLICY "Authenticated users can append audit log" ON public.audit_logs
  FOR INSERT TO authenticated WITH CHECK (actor_user_id IS NULL OR actor_user_id = auth.uid());

-- Append-only protection for audit tables.
CREATE OR REPLACE FUNCTION public.prevent_audit_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RAISE EXCEPTION 'Audit logs are append-only';
END;
$$;

CREATE TRIGGER prevent_audit_logs_update BEFORE UPDATE OR DELETE ON public.audit_logs
FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_mutation();
CREATE TRIGGER prevent_consent_audit_update BEFORE UPDATE OR DELETE ON public.consent_audit_trail
FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_mutation();

-- RPC: Sinkronisasi Massal Antrean Presensi Offline
CREATE OR REPLACE FUNCTION public.batch_sync_field_attendance(payload JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  item JSONB;
  synced_count INT := 0;
BEGIN
  IF NOT (
    public.has_role(auth.uid(), 'coach')
    OR public.has_role(auth.uid(), 'academy')
    OR public.has_role(auth.uid(), 'admin')
  ) THEN
    RAISE EXCEPTION 'Insufficient role to synchronize attendance';
  END IF;

  FOR item IN SELECT * FROM jsonb_array_elements(payload)
  LOOP
    INSERT INTO public.attendance_logs (
      session_id, football_id, status, checkin_method, recorded_at, synced_from_offline
    ) VALUES (
      (item->>'session_id')::UUID,
      (item->>'football_id')::UUID,
      (item->>'status')::public.attendance_status,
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
REVOKE EXECUTE ON FUNCTION public.batch_sync_field_attendance(JSONB) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.batch_sync_field_attendance(JSONB) TO authenticated, service_role;

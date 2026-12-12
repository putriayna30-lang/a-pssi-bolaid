BEGIN;

DO $$ BEGIN
  CREATE TYPE public.competition_entry_status AS ENUM ('draft', 'submitted', 'revision', 'approved', 'rejected', 'withdrawn');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.competition_player_eligibility_status AS ENUM ('pending', 'eligible', 'ineligible');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE public.competitions
  ADD COLUMN IF NOT EXISTS registration_status TEXT NOT NULL DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS registration_open_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS registration_close_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS registration_fee NUMERIC(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS format TEXT,
  ADD COLUMN IF NOT EXISTS team_capacity INT,
  ADD COLUMN IF NOT EXISTS half_duration_minutes INT,
  ADD COLUMN IF NOT EXISTS ball_size TEXT,
  ADD COLUMN IF NOT EXISTS substitution_rule TEXT,
  ADD COLUMN IF NOT EXISTS primary_venue TEXT,
  ADD COLUMN IF NOT EXISTS secondary_venue TEXT,
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS review_notes TEXT,
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS version INT NOT NULL DEFAULT 1;

ALTER TABLE public.competitions
  DROP CONSTRAINT IF EXISTS competitions_registration_status_check;
ALTER TABLE public.competitions
  ADD CONSTRAINT competitions_registration_status_check
  CHECK (registration_status IN ('draft', 'open', 'closed', 'cancelled', 'approved'));

CREATE TABLE IF NOT EXISTS public.competition_team_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  competition_id UUID NOT NULL REFERENCES public.competitions(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE RESTRICT,
  age_category TEXT NOT NULL,
  status public.competition_entry_status NOT NULL DEFAULT 'draft',
  registration_number TEXT,
  fee_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  submitted_by UUID REFERENCES auth.users(id),
  submitted_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (competition_id, team_id)
);

CREATE TABLE IF NOT EXISTS public.competition_entry_players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id UUID NOT NULL REFERENCES public.competition_team_entries(id) ON DELETE CASCADE,
  football_id UUID NOT NULL REFERENCES public.football_ids(id) ON DELETE RESTRICT,
  jersey_number INT,
  position TEXT,
  birth_date_snapshot DATE,
  age_group_snapshot TEXT,
  eligibility_status public.competition_player_eligibility_status NOT NULL DEFAULT 'pending',
  eligibility_notes TEXT,
  screened_by UUID REFERENCES auth.users(id),
  screened_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (entry_id, football_id),
  CONSTRAINT competition_entry_players_jersey_check CHECK (jersey_number IS NULL OR (jersey_number BETWEEN 1 AND 99))
);

CREATE TABLE IF NOT EXISTS public.competition_entry_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id UUID NOT NULL REFERENCES public.competition_team_entries(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  file_name TEXT,
  content_type TEXT,
  status public.verification_status NOT NULL DEFAULT 'pending',
  review_notes TEXT,
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS competition_team_entries_competition_status_idx
  ON public.competition_team_entries (competition_id, status);
CREATE INDEX IF NOT EXISTS competition_team_entries_org_idx
  ON public.competition_team_entries (organization_id, status);
CREATE INDEX IF NOT EXISTS competition_entry_players_entry_idx
  ON public.competition_entry_players (entry_id, eligibility_status);
CREATE INDEX IF NOT EXISTS competition_entry_documents_entry_idx
  ON public.competition_entry_documents (entry_id, status);
CREATE INDEX IF NOT EXISTS competitions_registration_window_idx
  ON public.competitions (is_published, registration_status, registration_open_at, registration_close_at);

ALTER TABLE public.competition_team_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competition_entry_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competition_entry_documents ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON public.competition_team_entries TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.competition_entry_players TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.competition_entry_documents TO authenticated;
GRANT ALL ON public.competition_team_entries TO service_role;
GRANT ALL ON public.competition_entry_players TO service_role;
GRANT ALL ON public.competition_entry_documents TO service_role;

DROP POLICY IF EXISTS "Org entries read by owner and reviewers" ON public.competition_team_entries;
CREATE POLICY "Org entries read by owner and reviewers"
  ON public.competition_team_entries FOR SELECT TO authenticated
  USING (
    public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'apssi'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'competition'::public.app_role)
    OR EXISTS (
      SELECT 1 FROM public.organization_memberships om
      WHERE om.user_id = (SELECT auth.uid())
        AND om.organization_id = competition_team_entries.organization_id
    )
  );

DROP POLICY IF EXISTS "Org entries insert by owner" ON public.competition_team_entries;
CREATE POLICY "Org entries insert by owner"
  ON public.competition_team_entries FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR EXISTS (
      SELECT 1 FROM public.organization_memberships om
      WHERE om.user_id = (SELECT auth.uid())
        AND om.organization_id = competition_team_entries.organization_id
        AND om.role IN ('academy'::public.app_role, 'club'::public.app_role)
    )
  );

DROP POLICY IF EXISTS "Org entries update by owner and competition reviewers" ON public.competition_team_entries;
CREATE POLICY "Org entries update by owner and competition reviewers"
  ON public.competition_team_entries FOR UPDATE TO authenticated
  USING (
    public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'apssi'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'competition'::public.app_role)
    OR EXISTS (
      SELECT 1 FROM public.organization_memberships om
      WHERE om.user_id = (SELECT auth.uid())
        AND om.organization_id = competition_team_entries.organization_id
        AND om.role IN ('academy'::public.app_role, 'club'::public.app_role)
    )
  )
  WITH CHECK (
    public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'apssi'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'competition'::public.app_role)
    OR EXISTS (
      SELECT 1 FROM public.organization_memberships om
      WHERE om.user_id = (SELECT auth.uid())
        AND om.organization_id = competition_team_entries.organization_id
        AND om.role IN ('academy'::public.app_role, 'club'::public.app_role)
    )
  );

CREATE OR REPLACE FUNCTION public.create_competition(
  _name TEXT,
  _age_category TEXT,
  _start_date DATE,
  _end_date DATE,
  _registration_open_at TIMESTAMPTZ,
  _registration_close_at TIMESTAMPTZ,
  _format TEXT,
  _team_capacity INT,
  _registration_fee NUMERIC,
  _half_duration_minutes INT,
  _ball_size TEXT,
  _substitution_rule TEXT,
  _primary_venue TEXT,
  _secondary_venue TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_caller UUID := auth.uid();
  v_organization_id UUID;
  v_competition_id UUID := gen_random_uuid();
  v_name TEXT := pg_catalog.btrim(_name);
  v_payload JSONB;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan.' USING ERRCODE = '42501';
  END IF;

  SELECT om.organization_id INTO v_organization_id
  FROM public.organization_memberships om
  WHERE om.user_id = v_caller
    AND om.role IN ('competition'::public.app_role, 'admin'::public.app_role)
  ORDER BY om.created_at ASC
  LIMIT 1;

  IF v_organization_id IS NULL AND NOT public.has_role(v_caller, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Pengguna tidak terhubung ke organisasi penyelenggara kompetisi.' USING ERRCODE = '42501';
  END IF;

  IF v_name = '' OR _start_date IS NULL OR _end_date IS NULL OR _end_date < _start_date THEN
    RAISE EXCEPTION 'Nama, tanggal mulai, dan tanggal selesai kompetisi tidak valid.' USING ERRCODE = '22023';
  END IF;

  IF _registration_close_at IS NOT NULL AND _registration_close_at < now() THEN
    RAISE EXCEPTION 'Batas waktu pendaftaran tidak boleh berada di masa lalu.' USING ERRCODE = '22023';
  END IF;

  IF v_organization_id IS NULL THEN
    SELECT o.id INTO v_organization_id
    FROM public.organizations o
    ORDER BY o.created_at ASC
    LIMIT 1;
  END IF;

  INSERT INTO public.competitions (
    id, organizer_id, name, age_category, status, start_date, end_date,
    registration_status, registration_open_at, registration_close_at,
    registration_fee, format, team_capacity, half_duration_minutes, ball_size,
    substitution_rule, primary_venue, secondary_venue, is_published
  ) VALUES (
    v_competition_id, v_organization_id, v_name, _age_category,
    'Menunggu Persetujuan', _start_date, _end_date,
    'draft', _registration_open_at, _registration_close_at,
    COALESCE(_registration_fee, 0), NULLIF(pg_catalog.btrim(_format), ''),
    _team_capacity, _half_duration_minutes, NULLIF(pg_catalog.btrim(_ball_size), ''),
    NULLIF(pg_catalog.btrim(_substitution_rule), ''),
    NULLIF(pg_catalog.btrim(_primary_venue), ''),
    NULLIF(pg_catalog.btrim(_secondary_venue), ''), false
  );

  v_payload := jsonb_build_object(
    'competition_id', v_competition_id,
    'name', v_name,
    'age_category', _age_category,
    'start_date', _start_date,
    'end_date', _end_date,
    'registration_close_at', _registration_close_at
  );

  INSERT INTO public.audit_logs (actor_user_id, event_code, domain, action, subject_id, sha256_hash, payload_diff)
  VALUES (v_caller, 'COMPETITION_CREATED', 'competition', 'CREATE_COMPETITION', v_competition_id::TEXT,
    encode(extensions.digest(v_payload::TEXT, 'sha256'), 'hex'), v_payload);

  RETURN v_payload;
END;
$$;

CREATE OR REPLACE FUNCTION public.submit_academy_competition_entry(
  _competition_id UUID,
  _team_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_caller UUID := auth.uid();
  v_competition RECORD;
  v_team RECORD;
  v_entry_id UUID;
  v_registration_number TEXT;
  v_roster RECORD;
  v_birth_date DATE;
  v_calculated_age INT;
  v_expected_age INT;
  v_age_group_snapshot TEXT;
  v_eligibility public.competition_player_eligibility_status;
  v_payload JSONB;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_competition FROM public.competitions c WHERE c.id = _competition_id;
  IF v_competition.id IS NULL THEN
    RAISE EXCEPTION 'Kompetisi tidak ditemukan.' USING ERRCODE = 'P0002';
  END IF;

  IF NOT v_competition.is_published OR v_competition.registration_status <> 'open' THEN
    RAISE EXCEPTION 'Pendaftaran kompetisi belum dibuka.' USING ERRCODE = 'P0001';
  END IF;

  IF v_competition.registration_close_at IS NOT NULL AND now() > v_competition.registration_close_at THEN
    RAISE EXCEPTION 'Waktu pendaftaran kompetisi telah berakhir.' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_team FROM public.teams t WHERE t.id = _team_id;
  IF v_team.id IS NULL THEN
    RAISE EXCEPTION 'Tim tidak ditemukan.' USING ERRCODE = 'P0002';
  END IF;

  IF NOT (
    public.has_role(v_caller, 'admin'::public.app_role)
    OR EXISTS (
      SELECT 1 FROM public.organization_memberships om
      WHERE om.user_id = v_caller
        AND om.organization_id = v_team.organization_id
        AND om.role IN ('academy'::public.app_role, 'club'::public.app_role)
    )
  ) THEN
    RAISE EXCEPTION 'Akses ditolak: Anda bukan pengurus organisasi tim.' USING ERRCODE = '42501';
  END IF;

  IF v_team.age_category <> v_competition.age_category THEN
    RAISE EXCEPTION 'Kelompok usia tim tidak sesuai dengan kompetisi.' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.competition_team_entries (
    competition_id, organization_id, team_id, age_category, status,
    fee_amount, submitted_by, submitted_at
  ) VALUES (
    v_competition.id, v_team.organization_id, v_team.id, v_team.age_category,
    'submitted', v_competition.registration_fee, v_caller, now()
  )
  ON CONFLICT (competition_id, team_id)
  DO UPDATE SET
    status = 'submitted',
    fee_amount = EXCLUDED.fee_amount,
    submitted_by = EXCLUDED.submitted_by,
    submitted_at = EXCLUDED.submitted_at,
    review_notes = NULL,
    updated_at = now()
  RETURNING id INTO v_entry_id;

  DELETE FROM public.competition_entry_players WHERE entry_id = v_entry_id;

  FOR v_roster IN
    SELECT r.id, r.football_id, r.jersey_number, r.position, f.birth_date
    FROM public.rosters r
    JOIN public.football_ids f ON f.id = r.football_id
    WHERE r.team_id = v_team.id AND r.is_active = true
  LOOP
    v_birth_date := v_roster.birth_date;
    v_calculated_age := EXTRACT(YEAR FROM now())::INT - EXTRACT(YEAR FROM v_birth_date)::INT;
    v_age_group_snapshot := CASE
      WHEN v_calculated_age <= 10 THEN 'KU-10'
      WHEN v_calculated_age <= 12 THEN 'KU-12'
      WHEN v_calculated_age <= 14 THEN 'KU-14'
      WHEN v_calculated_age <= 16 THEN 'KU-16'
      WHEN v_calculated_age <= 18 THEN 'KU-18'
      ELSE 'Senior'
    END;

    v_expected_age := CASE
      WHEN pg_catalog.right(v_team.age_category, 2) ~ '^([0-9]{2})$'
      THEN pg_catalog.right(v_team.age_category, 2)::INT
      ELSE 0
    END;

    v_eligibility := CASE
      WHEN v_expected_age > 0 AND v_calculated_age > v_expected_age THEN 'ineligible'
      WHEN v_age_group_snapshot = v_team.age_category THEN 'eligible'
      ELSE 'pending'
    END;

    INSERT INTO public.competition_entry_players (
      entry_id, football_id, jersey_number, position, birth_date_snapshot,
      age_group_snapshot, eligibility_status, eligibility_notes
    ) VALUES (
      v_entry_id, v_roster.football_id, v_roster.jersey_number, v_roster.position,
      v_birth_date, v_age_group_snapshot, v_eligibility,
      CASE WHEN v_eligibility = 'ineligible' THEN 'Usia melebihi kategori kompetisi.' ELSE NULL END
    );
  END LOOP;

  v_registration_number := 'REG-' || pg_catalog.upper(pg_catalog.left(v_entry_id::TEXT, 8));
  UPDATE public.competition_team_entries
  SET registration_number = v_registration_number
  WHERE id = v_entry_id;

  v_payload := jsonb_build_object(
    'entry_id', v_entry_id,
    'competition_id', v_competition.id,
    'team_id', v_team.id,
    'organization_id', v_team.organization_id,
    'age_category', v_team.age_category,
    'registration_number', v_registration_number
  );

  INSERT INTO public.audit_logs (actor_user_id, event_code, domain, action, subject_id, sha256_hash, payload_diff)
  VALUES (v_caller, 'COMPETITION_ENTRY_SUBMITTED', 'competition', 'SUBMIT_COMPETITION_ENTRY', v_entry_id::TEXT,
    encode(extensions.digest(v_payload::TEXT, 'sha256'), 'hex'), v_payload);

  RETURN v_payload;
END;
$$;

CREATE OR REPLACE FUNCTION public.review_competition_entry(
  _entry_id UUID,
  _decision TEXT,
  _notes TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_caller UUID := auth.uid();
  v_entry public.competition_team_entries%ROWTYPE;
  v_competition public.competitions%ROWTYPE;
  v_status public.competition_entry_status;
  v_payload JSONB;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_entry FROM public.competition_team_entries WHERE id = _entry_id;
  IF v_entry.id IS NULL THEN
    RAISE EXCEPTION 'Entry kompetisi tidak ditemukan.' USING ERRCODE = 'P0002';
  END IF;

  SELECT * INTO v_competition FROM public.competitions WHERE id = v_entry.competition_id;

  IF NOT (
    public.has_role(v_caller, 'admin'::public.app_role)
    OR public.has_role(v_caller, 'pssi'::public.app_role)
    OR public.has_role(v_caller, 'apssi'::public.app_role)
    OR (
      public.has_role(v_caller, 'competition'::public.app_role)
      AND EXISTS (
        SELECT 1 FROM public.organization_memberships om
        WHERE om.user_id = v_caller AND om.organization_id = v_competition.organizer_id
      )
    )
  ) THEN
    RAISE EXCEPTION 'Akses ditolak: Anda bukan reviewer kompetisi.' USING ERRCODE = '42501';
  END IF;

  v_status := CASE
    WHEN _decision = 'approved' THEN 'approved'::public.competition_entry_status
    WHEN _decision = 'revision' THEN 'revision'::public.competition_entry_status
    WHEN _decision = 'rejected' THEN 'rejected'::public.competition_entry_status
    ELSE NULL
  END;

  IF v_status IS NULL THEN
    RAISE EXCEPTION 'Keputusan review tidak valid.' USING ERRCODE = '22023';
  END IF;

  UPDATE public.competition_team_entries
  SET status = v_status,
      reviewed_by = v_caller,
      reviewed_at = now(),
      review_notes = NULLIF(pg_catalog.btrim(_notes), ''),
      updated_at = now()
  WHERE id = _entry_id;

  v_payload := jsonb_build_object('entry_id', _entry_id, 'decision', _decision, 'notes', pg_catalog.btrim(_notes));
  INSERT INTO public.audit_logs (actor_user_id, event_code, domain, action, subject_id, sha256_hash, payload_diff)
  VALUES (v_caller, 'COMPETITION_ENTRY_REVIEWED', 'competition', 'REVIEW_COMPETITION_ENTRY', _entry_id::TEXT,
    encode(extensions.digest(v_payload::TEXT, 'sha256'), 'hex'), v_payload);

  RETURN v_payload;
END;
$$;

CREATE OR REPLACE FUNCTION public.withdraw_competition_entry(_entry_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_caller UUID := auth.uid();
  v_entry public.competition_team_entries%ROWTYPE;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_entry FROM public.competition_team_entries WHERE id = _entry_id;
  IF v_entry.id IS NULL THEN
    RAISE EXCEPTION 'Entry kompetisi tidak ditemukan.' USING ERRCODE = 'P0002';
  END IF;

  IF NOT (
    public.has_role(v_caller, 'admin'::public.app_role)
    OR EXISTS (
      SELECT 1 FROM public.organization_memberships om
      WHERE om.user_id = v_caller
        AND om.organization_id = v_entry.organization_id
        AND om.role IN ('academy'::public.app_role, 'club'::public.app_role)
    )
  ) THEN
    RAISE EXCEPTION 'Akses ditolak: Anda bukan pengurus organisasi entry.' USING ERRCODE = '42501';
  END IF;

  UPDATE public.competition_team_entries
  SET status = 'withdrawn', updated_at = now()
  WHERE id = _entry_id;

  RETURN jsonb_build_object('entry_id', _entry_id, 'status', 'withdrawn');
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_competition FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.submit_academy_competition_entry FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.review_competition_entry FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.withdraw_competition_entry FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_competition TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_academy_competition_entry TO authenticated;
GRANT EXECUTE ON FUNCTION public.review_competition_entry TO authenticated;
GRANT EXECUTE ON FUNCTION public.withdraw_competition_entry TO authenticated;

COMMIT;

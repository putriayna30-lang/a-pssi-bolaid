BEGIN;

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
    AND om.role = 'competition'::public.app_role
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
    substitution_rule, primary_venue, secondary_venue, is_published, published_at
  ) VALUES (
    v_competition_id, v_organization_id, v_name, _age_category,
    'Berlangsung', _start_date, _end_date,
    'open', COALESCE(_registration_open_at, now()), _registration_close_at,
    COALESCE(_registration_fee, 0), NULLIF(pg_catalog.btrim(_format), ''),
    _team_capacity, _half_duration_minutes, NULLIF(pg_catalog.btrim(_ball_size), ''),
    NULLIF(pg_catalog.btrim(_substitution_rule), ''),
    NULLIF(pg_catalog.btrim(_primary_venue), ''),
    NULLIF(pg_catalog.btrim(_secondary_venue), ''), true, now()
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

REVOKE EXECUTE ON FUNCTION public.create_competition FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_competition TO authenticated;

COMMIT;

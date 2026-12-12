BEGIN;

CREATE OR REPLACE FUNCTION public.get_global_players_directory(
  _search TEXT DEFAULT NULL,
  _status_filter TEXT DEFAULT NULL,
  _age_group_filter TEXT DEFAULT NULL,
  _affiliation_filter TEXT DEFAULT NULL,
  _limit INT DEFAULT 50,
  _offset INT DEFAULT 0
)
RETURNS TABLE (
  football_id_id UUID,
  bid_number VARCHAR,
  full_name TEXT,
  birth_date DATE,
  birth_place TEXT,
  calculated_age INT,
  calculated_ku TEXT,
  player_position TEXT,
  dominant_foot TEXT,
  verification_status VARCHAR,
  is_independent BOOLEAN,
  current_team_id UUID,
  current_team_name TEXT,
  current_organization_name TEXT,
  jersey_number INT,
  avatar_url TEXT,
  pending_documents_count BIGINT,
  total_count BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_caller UUID := auth.uid();
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak: Autentikasi diperlukan.' USING ERRCODE = '42501';
  END IF;

  IF NOT (
    public.has_role(v_caller, 'admin'::public.app_role)
    OR public.has_role(v_caller, 'pssi'::public.app_role)
    OR public.has_role(v_caller, 'apssi'::public.app_role)
    OR public.has_role(v_caller, 'scout'::public.app_role)
    OR public.has_role(v_caller, 'competition'::public.app_role)
  ) THEN
    RAISE EXCEPTION 'Akses ditolak: Hak akses direktori pemain diperlukan.' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  WITH base_players AS (
    SELECT
      f.id AS f_id,
      f.bid_number AS f_bid,
      COALESCE(p.full_name, 'Pemain Belum Dinamai') AS f_name,
      f.birth_date AS f_bdate,
      f.birth_place AS f_bplace,
      (EXTRACT(YEAR FROM CURRENT_DATE)::INT - EXTRACT(YEAR FROM f.birth_date)::INT) AS f_age,
      CASE
        WHEN (EXTRACT(YEAR FROM CURRENT_DATE)::INT - EXTRACT(YEAR FROM f.birth_date)::INT) <= 10 THEN 'KU-10'
        WHEN (EXTRACT(YEAR FROM CURRENT_DATE)::INT - EXTRACT(YEAR FROM f.birth_date)::INT) <= 12 THEN 'KU-12'
        WHEN (EXTRACT(YEAR FROM CURRENT_DATE)::INT - EXTRACT(YEAR FROM f.birth_date)::INT) <= 14 THEN 'KU-14'
        WHEN (EXTRACT(YEAR FROM CURRENT_DATE)::INT - EXTRACT(YEAR FROM f.birth_date)::INT) <= 16 THEN 'KU-16'
        WHEN (EXTRACT(YEAR FROM CURRENT_DATE)::INT - EXTRACT(YEAR FROM f.birth_date)::INT) <= 18 THEN 'KU-18'
        ELSE 'Senior'
      END AS f_ku,
      COALESCE(f.primary_position, 'Pemain') AS f_pos,
      COALESCE(f.preferred_foot, 'Kanan') AS f_foot,
      f.status::TEXT AS f_status,
      (r.team_id IS NULL) AS f_is_indep,
      r.team_id AS f_team_id,
      t.name AS f_team_name,
      o.legal_name AS f_org_name,
      r.jersey_number AS f_jersey,
      p.avatar_url AS f_avatar,
      (
        SELECT COUNT(*)
        FROM public.verification_requests vr
        WHERE vr.football_id = f.id
          AND vr.status = 'pending'::public.verification_status
      ) AS f_docs_count
    FROM public.football_ids f
    LEFT JOIN public.profiles p ON p.user_id = f.user_id
    LEFT JOIN LATERAL (
      SELECT ros.team_id, ros.jersey_number
      FROM public.rosters ros
      WHERE ros.football_id = f.id
        AND ros.is_active = true
      ORDER BY ros.created_at DESC
      LIMIT 1
    ) r ON TRUE
    LEFT JOIN public.teams t ON t.id = r.team_id
    LEFT JOIN public.organizations o ON o.id = t.organization_id
    WHERE
      (_search IS NULL OR pg_catalog.btrim(_search) = '' OR
        f.bid_number ILIKE '%' || pg_catalog.btrim(_search) || '%' OR
        p.full_name ILIKE '%' || pg_catalog.btrim(_search) || '%' OR
        pg_catalog.coalesce(f.nisn, '') ILIKE '%' || pg_catalog.btrim(_search) || '%')
      AND (_status_filter IS NULL OR _status_filter = 'all' OR f.status::TEXT = _status_filter)
  ),
  filtered AS (
    SELECT * FROM base_players bp
    WHERE (_age_group_filter IS NULL OR _age_group_filter = 'all' OR bp.f_ku = _age_group_filter)
      AND (
        _affiliation_filter IS NULL OR _affiliation_filter = 'all' OR
        (_affiliation_filter = 'affiliated' AND bp.f_org_name IS NOT NULL) OR
        (_affiliation_filter = 'independent' AND bp.f_org_name IS NULL)
      )
  ),
  counted AS (
    SELECT COUNT(*) AS total FROM filtered
  )
  SELECT
    fl.f_id,
    fl.f_bid,
    fl.f_name,
    fl.f_bdate,
    fl.f_bplace,
    fl.f_age,
    fl.f_ku,
    fl.f_pos,
    fl.f_foot,
    fl.f_status::VARCHAR,
    fl.f_is_indep,
    fl.f_team_id,
    fl.f_team_name,
    fl.f_org_name,
    fl.f_jersey,
    fl.f_avatar,
    fl.f_docs_count,
    c.total
  FROM filtered fl
  CROSS JOIN counted c
  ORDER BY fl.f_name ASC
  LIMIT GREATEST(_limit, 1)
  OFFSET GREATEST(_offset, 0);
END;
$$;

CREATE OR REPLACE FUNCTION public.link_independent_player_to_ssb(
  _bid_number TEXT,
  _team_id UUID,
  _jersey_number INT,
  _position TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_caller UUID := auth.uid();
  v_player_id UUID;
  v_player_name TEXT;
  v_team_org_id UUID;
  v_team_age_group TEXT;
  v_player_birth_date DATE;
  v_roster_id UUID;
  v_payload JSONB;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak: Autentikasi diperlukan.' USING ERRCODE = '42501';
  END IF;

  SELECT t.organization_id, t.age_category
  INTO v_team_org_id, v_team_age_group
  FROM public.teams t
  WHERE t.id = _team_id;

  IF v_team_org_id IS NULL THEN
    RAISE EXCEPTION 'Tim kelompok usia tidak ditemukan.' USING ERRCODE = 'P0002';
  END IF;

  IF NOT (
    public.has_role(v_caller, 'admin'::public.app_role)
    OR public.has_role(v_caller, 'academy'::public.app_role)
    OR public.has_role(v_caller, 'club'::public.app_role)
    OR EXISTS (
      SELECT 1
      FROM public.organization_memberships om
      WHERE om.user_id = v_caller
        AND om.organization_id = v_team_org_id
        AND om.role IN ('academy'::public.app_role, 'club'::public.app_role)
    )
  ) THEN
    RAISE EXCEPTION 'Akses ditolak: Anda bukan pengurus tim organisasi ini.' USING ERRCODE = '42501';
  END IF;

  SELECT f.id, COALESCE(p.full_name, 'Pemain Belum Dinamai'), f.birth_date
  INTO v_player_id, v_player_name, v_player_birth_date
  FROM public.football_ids f
  LEFT JOIN public.profiles p ON p.user_id = f.user_id
  WHERE pg_catalog.upper(pg_catalog.btrim(f.bid_number)) = pg_catalog.upper(pg_catalog.btrim(_bid_number));

  IF v_player_id IS NULL THEN
    RAISE EXCEPTION 'Pemain dengan Nomor BID % tidak ditemukan di sistem database nasional.', _bid_number USING ERRCODE = 'P0002';
  END IF;

  IF _jersey_number IS NULL OR _jersey_number < 1 OR _jersey_number > 99 THEN
    RAISE EXCEPTION 'Nomor punggung harus di antara 1 dan 99.' USING ERRCODE = '22023';
  END IF;

  UPDATE public.rosters
  SET is_active = false
  WHERE team_id = _team_id AND football_id = v_player_id;

  INSERT INTO public.rosters (
    team_id,
    football_id,
    jersey_number,
    position,
    is_active,
    created_at
  ) VALUES (
    _team_id,
    v_player_id,
    _jersey_number,
    COALESCE(NULLIF(pg_catalog.btrim(_position), ''), 'Pemain'),
    true,
    NOW()
  )
  ON CONFLICT (team_id, football_id)
  DO UPDATE SET
    jersey_number = EXCLUDED.jersey_number,
    position = EXCLUDED.position,
    is_active = true,
    created_at = NOW()
  RETURNING id INTO v_roster_id;

  v_payload := jsonb_build_object(
    'bid_number', pg_catalog.upper(pg_catalog.btrim(_bid_number)),
    'team_id', _team_id,
    'team_age_group', v_team_age_group,
    'player_id', v_player_id,
    'jersey_number', _jersey_number,
    'birth_date', v_player_birth_date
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
    'PLAYER_AFFILIATED_TO_SSB',
    'roster',
    'LINK_PLAYER_TO_ROSTER',
    v_roster_id::TEXT,
    encode(extensions.digest(v_payload::TEXT, 'sha256'), 'hex'),
    v_payload
  );

  RETURN jsonb_build_object(
    'success', true,
    'roster_id', v_roster_id,
    'player_id', v_player_id,
    'player_name', v_player_name,
    'message', 'Pemain berhasil dihubungkan ke kelompok usia SSB/Akademi.'
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_global_players_directory FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_global_players_directory TO authenticated;

REVOKE EXECUTE ON FUNCTION public.link_independent_player_to_ssb FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.link_independent_player_to_ssb TO authenticated;

COMMIT;

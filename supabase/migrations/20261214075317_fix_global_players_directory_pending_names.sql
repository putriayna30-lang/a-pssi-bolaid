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
      COALESCE(
        NULLIF(pg_catalog.btrim(p.full_name), ''),
        NULLIF(pg_catalog.btrim(vr_latest.req_name), ''),
        'Pemain Belum Dinamai'
      ) AS f_name,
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
      SELECT vr.request_payload->>'full_name' AS req_name
      FROM public.verification_requests vr
      WHERE vr.football_id = f.id
      ORDER BY vr.created_at DESC
      LIMIT 1
    ) vr_latest ON TRUE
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
        vr_latest.req_name ILIKE '%' || pg_catalog.btrim(_search) || '%' OR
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

REVOKE EXECUTE ON FUNCTION public.get_global_players_directory FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_global_players_directory TO authenticated;

COMMIT;

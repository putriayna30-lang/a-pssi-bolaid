BEGIN;

-- 1. Perbarui RLS pada public.rosters agar peran 'club' memiliki hak kelola skuad
DROP POLICY IF EXISTS "Staff insert rosters" ON public.rosters;
CREATE POLICY "Staff insert rosters"
  ON public.rosters
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role((SELECT auth.uid()), 'coach'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'club'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  );

DROP POLICY IF EXISTS "Staff update rosters" ON public.rosters;
CREATE POLICY "Staff update rosters"
  ON public.rosters
  FOR UPDATE TO authenticated
  USING (
    public.has_role((SELECT auth.uid()), 'coach'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'club'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  )
  WITH CHECK (
    public.has_role((SELECT auth.uid()), 'coach'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'club'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  );

DROP POLICY IF EXISTS "Staff delete rosters" ON public.rosters;
CREATE POLICY "Staff delete rosters"
  ON public.rosters
  FOR DELETE TO authenticated
  USING (
    public.has_role((SELECT auth.uid()), 'coach'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'club'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  );

DROP POLICY IF EXISTS "Owners guardians and staff read rosters" ON public.rosters;
CREATE POLICY "Owners guardians and staff read rosters"
  ON public.rosters
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.football_ids f
      WHERE f.id = rosters.football_id AND f.user_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.guardianships g
      WHERE g.player_id = rosters.football_id
        AND g.parent_user_id = (SELECT auth.uid())
        AND g.revoked_at IS NULL
    )
    OR public.has_role((SELECT auth.uid()), 'coach'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'club'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'scout'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'competition'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'apssi'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  );

-- 2. Fungsi pembuatan Tim Kelompok Usia Baru untuk Organisasi (SSB / Club)
CREATE OR REPLACE FUNCTION public.create_organization_team(
  _age_category TEXT,
  _team_name TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  caller_id UUID := auth.uid();
  v_organization_id UUID;
  new_team_id UUID := gen_random_uuid();
  sanitized_name TEXT := pg_catalog.btrim(_team_name);
BEGIN
  IF caller_id IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan.';
  END IF;

  SELECT membership.organization_id INTO v_organization_id
  FROM public.organization_memberships AS membership
  WHERE membership.user_id = caller_id
    AND membership.role IN ('academy'::public.app_role, 'club'::public.app_role);

  IF v_organization_id IS NULL THEN
    RAISE EXCEPTION 'Pengguna tidak terhubung ke organisasi SSB atau Klub yang valid.';
  END IF;

  IF _age_category NOT IN ('KU-10', 'KU-12', 'KU-14', 'KU-16', 'KU-18', 'U-16', 'U-18', 'U-20') THEN
    RAISE EXCEPTION 'Kategori usia tidak valid.';
  END IF;

  IF sanitized_name IS NULL OR sanitized_name = '' THEN
    sanitized_name := 'Tim ' || _age_category;
  END IF;

  INSERT INTO public.teams (id, organization_id, age_category, name)
  VALUES (new_team_id, v_organization_id, _age_category, sanitized_name);

  RETURN jsonb_build_object(
    'id', new_team_id,
    'organization_id', v_organization_id,
    'age_category', _age_category,
    'name', sanitized_name
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_organization_team(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_organization_team(TEXT, TEXT) TO authenticated;

-- 3. Fungsi Tambah Pemain Ber-Football ID ke Roster Tim (Klub / SSB / Pelatih)
CREATE OR REPLACE FUNCTION public.assign_player_to_team_roster(
  _team_id UUID,
  _bid_number TEXT,
  _jersey_number INT,
  _position TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  caller_id UUID := auth.uid();
  v_football_id UUID;
  v_roster_id UUID := gen_random_uuid();
  v_clean_bid TEXT := pg_catalog.upper(pg_catalog.btrim(_bid_number));
BEGIN
  IF caller_id IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan.';
  END IF;

  SELECT id INTO v_football_id
  FROM public.football_ids
  WHERE upper(bid_number) = v_clean_bid;

  IF v_football_id IS NULL THEN
    RAISE EXCEPTION 'Football ID % tidak ditemukan dalam pangkalan data nasional.', _bid_number;
  END IF;

  IF _jersey_number < 1 OR _jersey_number > 99 THEN
    RAISE EXCEPTION 'Nomor punggung harus di antara 1 dan 99.';
  END IF;

  UPDATE public.rosters
  SET is_active = false
  WHERE team_id = _team_id AND football_id = v_football_id;

  INSERT INTO public.rosters (id, team_id, football_id, jersey_number, position, is_active)
  VALUES (v_roster_id, _team_id, v_football_id, _jersey_number, _position, true);

  RETURN jsonb_build_object(
    'roster_id', v_roster_id,
    'team_id', _team_id,
    'football_id', v_football_id,
    'bid_number', v_clean_bid
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.assign_player_to_team_roster(UUID, TEXT, INT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.assign_player_to_team_roster(UUID, TEXT, INT, TEXT) TO authenticated;

COMMIT;

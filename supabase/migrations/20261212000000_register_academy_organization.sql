ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS address TEXT,
  ADD COLUMN IF NOT EXISTS safeguarding_pact BOOLEAN NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.register_academy_organization(
  _legal_name TEXT,
  _city TEXT,
  _province TEXT,
  _address TEXT,
  _age_categories TEXT[],
  _safeguarding_pact BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  caller_id UUID := auth.uid();
  new_organization_id UUID;
  new_slug TEXT;
  age_category TEXT;
BEGIN
  IF caller_id IS NULL THEN
    RAISE EXCEPTION 'Sesi pengguna tidak valid untuk mendaftarkan organisasi.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = caller_id
      AND role = 'academy'::public.app_role
      AND is_active = true
  ) THEN
    RAISE EXCEPTION 'Hanya akun akademi aktif yang dapat mendaftarkan SSB.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.organization_memberships
    WHERE user_id = caller_id
      AND role = 'academy'::public.app_role
  ) THEN
    RAISE EXCEPTION 'Akun akademi ini sudah terhubung dengan organisasi.';
  END IF;

  IF NULLIF(pg_catalog.btrim(_legal_name), '') IS NULL
    OR NULLIF(pg_catalog.btrim(_city), '') IS NULL
    OR NULLIF(pg_catalog.btrim(_province), '') IS NULL THEN
    RAISE EXCEPTION 'Nama resmi, kota/kabupaten, dan provinsi wajib diisi.';
  END IF;

  IF _safeguarding_pact IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Persetujuan komitmen Filanesia dan perlindungan anak wajib diberikan.';
  END IF;

  IF _age_categories IS NULL
    OR pg_catalog.cardinality(_age_categories) < 1
    OR pg_catalog.cardinality(_age_categories) > 5
    OR pg_catalog.cardinality(_age_categories) <> (
      SELECT pg_catalog.count(DISTINCT category)
      FROM pg_catalog.unnest(_age_categories) AS category
    )
    OR EXISTS (
      SELECT 1
      FROM pg_catalog.unnest(_age_categories) AS category
      WHERE category IS NULL
        OR category NOT IN ('KU-10', 'KU-12', 'KU-14', 'KU-16', 'KU-18')
    ) THEN
    RAISE EXCEPTION 'Pilih minimal satu kelompok usia yang valid tanpa duplikasi.';
  END IF;

  new_organization_id := gen_random_uuid();
  new_slug := pg_catalog.left(
    pg_catalog.coalesce(
      NULLIF(
        pg_catalog.btrim(pg_catalog.regexp_replace(pg_catalog.lower(pg_catalog.btrim(_legal_name)), '[^a-z0-9]+', '-', 'g'), '-'),
        ''
      ),
      'ssb'
    ),
    63
  ) || '-' || pg_catalog.left(pg_catalog.replace(new_organization_id::TEXT, '-', ''), 16);

  INSERT INTO public.organizations (
    id,
    slug,
    legal_name,
    org_type,
    city,
    province,
    address,
    safeguarding_pact,
    is_verified
  )
  VALUES (
    new_organization_id,
    new_slug,
    pg_catalog.btrim(_legal_name),
    'academy',
    pg_catalog.btrim(_city),
    pg_catalog.btrim(_province),
    NULLIF(pg_catalog.btrim(_address), ''),
    true,
    false
  );

  INSERT INTO public.organization_memberships (user_id, organization_id, role)
  VALUES (caller_id, new_organization_id, 'academy'::public.app_role);

  FOREACH age_category IN ARRAY _age_categories LOOP
    INSERT INTO public.teams (organization_id, name, age_category)
    VALUES (
      new_organization_id,
      pg_catalog.left(pg_catalog.btrim(_legal_name) || ' ' || age_category, 100),
      age_category
    );
  END LOOP;

  RETURN pg_catalog.jsonb_build_object(
    'organization_id', new_organization_id,
    'slug', new_slug,
    'legal_name', pg_catalog.btrim(_legal_name)
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.register_academy_organization(TEXT, TEXT, TEXT, TEXT, TEXT[], BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_academy_organization(TEXT, TEXT, TEXT, TEXT, TEXT[], BOOLEAN) TO authenticated;
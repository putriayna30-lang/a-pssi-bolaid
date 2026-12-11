-- ============================================================================
-- A-PSSI BoladID: Final Production Readiness & Linter Hardening
-- ============================================================================

-- 1. Injeksi Data Lisensi Pelatih APSSI Resmi
INSERT INTO public.coach_licenses (
  id,
  coach_user_id,
  kta_number,
  license_level,
  asprov_id,
  valid_until,
  cpd_hours,
  qr_code_hash,
  is_active
)
SELECT
  'f1111111-1111-1111-1111-111111111111'::uuid,
  users.id,
  'KTA-APSSI-32-004812',
  'B'::public.license_level,
  organization.id,
  (CURRENT_DATE + INTERVAL '2 years')::date,
  25,
  'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  true
FROM auth.users AS users
JOIN public.user_roles AS roles
  ON roles.user_id = users.id
 AND roles.role = 'coach'::public.app_role
 AND roles.is_active
JOIN public.organizations AS organization
  ON organization.id = '22222222-2222-2222-2222-222222222222'::uuid
ORDER BY users.created_at
LIMIT 1
ON CONFLICT DO NOTHING;

-- 2. Injeksi Penugasan Wasit Resmi untuk Laga Soeratin U-15
-- No referee account is assigned unless an active referee role exists.
INSERT INTO public.referee_appointments (
  id,
  match_id,
  referee_user_id,
  letter_number,
  status
)
SELECT
  'f2222222-2222-2222-2222-222222222222'::uuid,
  match.id,
  referee.id,
  'REF-PSSI-JBR-2026-081',
  CASE WHEN referee.id IS NULL THEN 'pending' ELSE 'assigned' END
FROM public.matches AS match
LEFT JOIN LATERAL (
  SELECT users.id
  FROM auth.users AS users
  JOIN public.user_roles AS roles
    ON roles.user_id = users.id
   AND roles.role = 'referee'::public.app_role
   AND roles.is_active
  ORDER BY users.created_at
  LIMIT 1
) AS referee ON true
WHERE match.id = 'b1111111-1111-1111-1111-111111111111'::uuid
ON CONFLICT DO NOTHING;

-- 3. Hardening hak RPC tanpa memutus helper yang dipanggil kebijakan RLS.
REVOKE EXECUTE ON FUNCTION public.has_role(public.app_role)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(public.app_role)
  TO postgres, service_role;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role)
  TO authenticated, postgres, service_role;
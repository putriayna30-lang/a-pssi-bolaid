-- ====================================================================
-- A-PSSI BoladID: Izinkan Pengguna Terotentikasi Menyisipkan Profil & Peran Awal
-- ====================================================================

-- 1. Izin INSERT pada public.profiles
GRANT INSERT ON public.profiles TO authenticated;

DROP POLICY IF EXISTS "Users insert own profile" ON public.profiles;
CREATE POLICY "Users insert own profile" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- 2. Izin INSERT pada public.user_roles
GRANT INSERT ON public.user_roles TO authenticated;

DROP POLICY IF EXISTS "Users insert own role" ON public.user_roles;
CREATE POLICY "Users insert own role" ON public.user_roles
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

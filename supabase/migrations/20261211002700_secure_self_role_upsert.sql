CREATE SCHEMA IF NOT EXISTS boladid_private;
REVOKE ALL ON SCHEMA boladid_private FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION boladid_private.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
	INSERT INTO public.profiles (user_id, full_name, email, phone)
	VALUES (
		NEW.id,
		COALESCE(NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'full_name'), ''), 'Pengguna'),
		NEW.email,
		NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'phone'), '')
	)
	ON CONFLICT (user_id) DO NOTHING;

	IF NEW.raw_user_meta_data ->> 'registration_role' IN (
		'player', 'parent', 'coach', 'referee', 'competition', 'academy'
	) THEN
		INSERT INTO public.user_roles (user_id, role, is_active)
		VALUES (
			NEW.id,
			(NEW.raw_user_meta_data ->> 'registration_role')::public.app_role,
			true
		)
		ON CONFLICT (user_id, role) DO NOTHING;
	END IF;

	RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION boladid_private.handle_new_auth_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS a_pssi_on_auth_user_created ON auth.users;
CREATE TRIGGER a_pssi_on_auth_user_created
	AFTER INSERT ON auth.users
	FOR EACH ROW EXECUTE FUNCTION boladid_private.handle_new_auth_user();

GRANT UPDATE ON public.user_roles TO authenticated;

DROP POLICY IF EXISTS "Users insert own role" ON public.user_roles;
CREATE POLICY "Users insert own role" ON public.user_roles
	FOR INSERT TO authenticated
	WITH CHECK (
		(SELECT auth.uid()) = user_id
		AND role IN (
			'player'::public.app_role,
			'parent'::public.app_role,
			'coach'::public.app_role,
			'referee'::public.app_role,
			'competition'::public.app_role,
			'academy'::public.app_role
		)
	);

DROP POLICY IF EXISTS "Users update own role" ON public.user_roles;
CREATE POLICY "Users update own role" ON public.user_roles
	FOR UPDATE TO authenticated
	USING (
		(SELECT auth.uid()) = user_id
		AND role IN (
			'player'::public.app_role,
			'parent'::public.app_role,
			'coach'::public.app_role,
			'referee'::public.app_role,
			'competition'::public.app_role,
			'academy'::public.app_role
		)
	)
	WITH CHECK (
		(SELECT auth.uid()) = user_id
		AND role IN (
			'player'::public.app_role,
			'parent'::public.app_role,
			'coach'::public.app_role,
			'referee'::public.app_role,
			'competition'::public.app_role,
			'academy'::public.app_role
		)
	);

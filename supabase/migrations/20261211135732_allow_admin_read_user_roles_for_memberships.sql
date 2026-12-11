CREATE POLICY "Admins read all user roles"
	ON public.user_roles
	FOR SELECT TO authenticated
	USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));

CREATE TABLE public.organization_memberships (
	user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
	organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
	role public.app_role NOT NULL,
	created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
	CONSTRAINT organization_memberships_user_role_pk PRIMARY KEY (user_id, role),
	CONSTRAINT organization_memberships_supported_role CHECK (
		role IN ('academy'::public.app_role, 'club'::public.app_role, 'competition'::public.app_role, 'apssi'::public.app_role, 'pssi'::public.app_role)
	)
);

CREATE INDEX idx_organization_memberships_organization_id
	ON public.organization_memberships (organization_id);

ALTER TABLE public.organization_memberships ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.organization_memberships FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.organization_memberships TO authenticated;

CREATE POLICY "Users and admins read organization memberships"
	ON public.organization_memberships
	FOR SELECT TO authenticated
	USING (
		user_id = (SELECT auth.uid())
		OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
	);

CREATE POLICY "Admins assign organization memberships"
	ON public.organization_memberships
	FOR INSERT TO authenticated
	WITH CHECK (
		public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
		AND public.has_role(user_id, role)
	);

CREATE POLICY "Admins update organization memberships"
	ON public.organization_memberships
	FOR UPDATE TO authenticated
	USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
	WITH CHECK (
		public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
		AND public.has_role(user_id, role)
	);

CREATE POLICY "Admins remove organization memberships"
	ON public.organization_memberships
	FOR DELETE TO authenticated
	USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));

BEGIN;

DROP POLICY IF EXISTS "Admin & Org Admins update organization" ON public.organizations;
DROP POLICY IF EXISTS "Org managers manage their org" ON public.organizations;

CREATE POLICY "Organization members update assigned SSB profile"
	ON public.organizations
	FOR UPDATE TO authenticated
	USING (
		public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
		OR EXISTS (
			SELECT 1
			FROM public.organization_memberships AS membership
			WHERE membership.user_id = (SELECT auth.uid())
				AND membership.organization_id = organizations.id
				AND membership.role = 'academy'::public.app_role
		)
	)
	WITH CHECK (
		public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
		OR EXISTS (
			SELECT 1
			FROM public.organization_memberships AS membership
			WHERE membership.user_id = (SELECT auth.uid())
				AND membership.organization_id = organizations.id
				AND membership.role = 'academy'::public.app_role
		)
	);

REVOKE INSERT, UPDATE, DELETE ON TABLE public.organizations FROM authenticated;
GRANT UPDATE (legal_name, city, province, address)
	ON TABLE public.organizations TO authenticated;

COMMIT;

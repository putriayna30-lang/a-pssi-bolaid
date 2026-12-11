DROP POLICY IF EXISTS "Audit logs read" ON public.audit_logs;

CREATE POLICY "Audit logs read"
	ON public.audit_logs
	FOR SELECT TO authenticated
	USING (
		public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
		OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
		OR EXISTS (
			SELECT 1
			FROM public.organization_memberships AS membership
			WHERE membership.user_id = (SELECT auth.uid())
				AND membership.role = 'apssi'::public.app_role
				AND membership.organization_id::text = audit_logs.payload_diff ->> 'organization_id'
		)
	);

CREATE INDEX idx_audit_logs_organization_id
	ON public.audit_logs ((payload_diff ->> 'organization_id'))
	WHERE payload_diff ? 'organization_id';

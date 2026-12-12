DROP POLICY IF EXISTS "Org managers update organization" ON public.organizations;

CREATE POLICY "Org managers update organization"
  ON public.organizations
  FOR UPDATE TO authenticated
  USING (
    public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR EXISTS (
      SELECT 1
      FROM public.organization_memberships AS membership
      WHERE membership.user_id = (SELECT auth.uid())
        AND membership.organization_id = organizations.id
        AND public.has_role((SELECT auth.uid()), membership.role)
    )
  )
  WITH CHECK (
    public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR EXISTS (
      SELECT 1
      FROM public.organization_memberships AS membership
      WHERE membership.user_id = (SELECT auth.uid())
        AND membership.organization_id = organizations.id
        AND public.has_role((SELECT auth.uid()), membership.role)
    )
  );
DROP POLICY IF EXISTS "Public read organizations" ON public.organizations;
CREATE POLICY "Public read verified organizations" ON public.organizations
  FOR SELECT TO anon, authenticated USING (is_verified = true);
CREATE POLICY "Members and reviewers read organizations" ON public.organizations
  FOR SELECT TO authenticated USING (
    public.has_role((SELECT auth.uid()), 'admin'::app_role)
    OR public.has_role((SELECT auth.uid()), 'pssi'::app_role)
    OR public.has_role((SELECT auth.uid()), 'apssi'::app_role)
    OR EXISTS (SELECT 1 FROM public.organization_memberships m
               WHERE m.organization_id = organizations.id AND m.user_id = (SELECT auth.uid()))
  );
DROP POLICY IF EXISTS "Public read curricula" ON public.ssb_curriculums;
CREATE POLICY "Members and reviewers read curricula" ON public.ssb_curriculums
FOR SELECT TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.organization_memberships m
          WHERE m.organization_id = ssb_curriculums.organization_id AND m.user_id = auth.uid())
  OR public.has_role(auth.uid(), 'admin'::app_role)
  OR public.has_role(auth.uid(), 'pssi'::app_role)
  OR public.has_role(auth.uid(), 'apssi'::app_role)
);
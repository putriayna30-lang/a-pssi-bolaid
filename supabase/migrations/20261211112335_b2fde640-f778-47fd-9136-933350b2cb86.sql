DROP POLICY IF EXISTS "Public and users can read open cpd courses" ON public.cpd_courses;
CREATE POLICY "Read published cpd courses" ON public.cpd_courses FOR SELECT TO anon, authenticated
USING (status IN ('open','ongoing','completed','closed'));

DROP POLICY IF EXISTS "Public read competitions" ON public.competitions;
CREATE POLICY "Read sanctioned competitions" ON public.competitions FOR SELECT TO anon, authenticated
USING (lower(status) NOT IN ('draft','cancelled','dibatalkan'));

DROP POLICY IF EXISTS "Public read match incidents" ON public.match_incidents;
CREATE POLICY "Read incidents of public matches" ON public.match_incidents FOR SELECT TO anon, authenticated
USING (EXISTS (
  SELECT 1 FROM public.matches m JOIN public.competitions c ON c.id = m.competition_id
  WHERE m.id = match_incidents.match_id
    AND lower(m.status) <> 'draft'
    AND lower(c.status) NOT IN ('draft','cancelled','dibatalkan')
));

DROP POLICY IF EXISTS "Public read rosters" ON public.rosters;
REVOKE SELECT ON public.rosters FROM anon;
CREATE POLICY "Owners guardians and staff read rosters" ON public.rosters FOR SELECT TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.football_ids f WHERE f.id = rosters.football_id AND f.user_id = (SELECT auth.uid()))
  OR EXISTS (SELECT 1 FROM public.guardianships g WHERE g.player_id = rosters.football_id AND g.parent_user_id = (SELECT auth.uid()) AND g.revoked_at IS NULL)
  OR public.has_role((SELECT auth.uid()), 'coach'::app_role)
  OR public.has_role((SELECT auth.uid()), 'academy'::app_role)
  OR public.has_role((SELECT auth.uid()), 'competition'::app_role)
  OR public.has_role((SELECT auth.uid()), 'scout'::app_role)
  OR public.has_role((SELECT auth.uid()), 'apssi'::app_role)
  OR public.has_role((SELECT auth.uid()), 'pssi'::app_role)
  OR public.has_role((SELECT auth.uid()), 'admin'::app_role)
);
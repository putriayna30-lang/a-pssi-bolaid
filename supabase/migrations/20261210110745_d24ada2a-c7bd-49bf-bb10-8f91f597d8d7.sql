DROP POLICY IF EXISTS "Users can read profiles" ON public.profiles;
CREATE POLICY "Users read own profile or admin" ON public.profiles FOR SELECT TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Authenticated read training sessions" ON public.training_sessions;
CREATE POLICY "Involved users read training sessions" ON public.training_sessions FOR SELECT TO authenticated
USING (
  coach_id = auth.uid()
  OR public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'academy')
  OR EXISTS (SELECT 1 FROM public.teams t WHERE t.id = team_id AND t.head_coach_id = auth.uid())
  OR EXISTS (SELECT 1 FROM public.rosters r JOIN public.football_ids f ON f.id = r.football_id
             WHERE r.team_id = training_sessions.team_id AND r.is_active AND f.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM public.rosters r JOIN public.guardianships g ON g.player_id = r.football_id
             WHERE r.team_id = training_sessions.team_id AND r.is_active AND g.status = 'active' AND g.parent_user_id = auth.uid())
);
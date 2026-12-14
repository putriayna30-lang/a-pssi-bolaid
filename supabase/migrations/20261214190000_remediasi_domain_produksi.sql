CREATE TABLE IF NOT EXISTS public.player_contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  football_id UUID NOT NULL REFERENCES public.football_ids(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  contract_type VARCHAR(30) NOT NULL CHECK (contract_type IN ('permanent', 'loan', 'youth_development', 'trial')),
  start_date DATE NOT NULL,
  end_date DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'expired', 'released')),
  evidence_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now(),
  CONSTRAINT player_contract_dates_valid CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE TABLE IF NOT EXISTS public.player_match_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  football_id UUID NOT NULL REFERENCES public.football_ids(id) ON DELETE CASCADE,
  minutes_played SMALLINT NOT NULL DEFAULT 0 CHECK (minutes_played BETWEEN 0 AND 180),
  goals SMALLINT NOT NULL DEFAULT 0 CHECK (goals BETWEEN 0 AND 50),
  assists SMALLINT NOT NULL DEFAULT 0 CHECK (assists BETWEEN 0 AND 50),
  yellow_cards SMALLINT NOT NULL DEFAULT 0 CHECK (yellow_cards BETWEEN 0 AND 2),
  red_cards SMALLINT NOT NULL DEFAULT 0 CHECK (red_cards BETWEEN 0 AND 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now(),
  UNIQUE (match_id, football_id)
);

CREATE TABLE IF NOT EXISTS public.player_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  football_id UUID NOT NULL REFERENCES public.football_ids(id) ON DELETE CASCADE,
  competition_id UUID REFERENCES public.competitions(id) ON DELETE SET NULL,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  achievement_type VARCHAR(50) NOT NULL,
  title TEXT NOT NULL CHECK (NULLIF(pg_catalog.btrim(title), '') IS NOT NULL),
  achieved_at DATE,
  evidence_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now()
);

CREATE TABLE IF NOT EXISTS public.scout_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scout_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  athlete_football_id UUID NOT NULL REFERENCES public.football_ids(id) ON DELETE CASCADE,
  observation_id UUID REFERENCES public.scout_observations(id) ON DELETE SET NULL,
  note TEXT NOT NULL CHECK (char_length(note) BETWEEN 1 AND 10000),
  status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'shared', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now()
);

CREATE INDEX IF NOT EXISTS idx_player_contracts_football ON public.player_contracts(football_id, status);
CREATE INDEX IF NOT EXISTS idx_player_contracts_organization ON public.player_contracts(organization_id, status);
CREATE INDEX IF NOT EXISTS idx_player_match_stats_match ON public.player_match_stats(match_id);
CREATE INDEX IF NOT EXISTS idx_player_match_stats_football ON public.player_match_stats(football_id);
CREATE INDEX IF NOT EXISTS idx_player_achievements_football ON public.player_achievements(football_id, achieved_at DESC);
CREATE INDEX IF NOT EXISTS idx_scout_notes_scout ON public.scout_notes(scout_user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_scout_notes_athlete ON public.scout_notes(athlete_football_id);

ALTER TABLE public.player_contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_match_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scout_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Player contracts scoped read" ON public.player_contracts;
CREATE POLICY "Player contracts scoped read"
ON public.player_contracts FOR SELECT TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.football_ids f WHERE f.id = football_id AND f.user_id = (SELECT auth.uid()))
  OR EXISTS (
    SELECT 1 FROM public.organization_memberships om
    WHERE om.user_id = (SELECT auth.uid()) AND om.organization_id = organization_id
  )
  OR EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = (SELECT auth.uid()) AND ur.is_active = true AND ur.role IN ('pssi', 'apssi', 'admin')
  )
);

DROP POLICY IF EXISTS "Organization contract write" ON public.player_contracts;
CREATE POLICY "Organization contract write"
ON public.player_contracts FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.organization_memberships om
    WHERE om.user_id = (SELECT auth.uid()) AND om.organization_id = organization_id
      AND om.role IN ('academy', 'club', 'apssi')
  )
  OR EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = (SELECT auth.uid()) AND ur.is_active = true AND ur.role IN ('pssi', 'admin')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.organization_memberships om
    WHERE om.user_id = (SELECT auth.uid()) AND om.organization_id = organization_id
      AND om.role IN ('academy', 'club', 'apssi')
  )
  OR EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = (SELECT auth.uid()) AND ur.is_active = true AND ur.role IN ('pssi', 'admin')
  )
);

DROP POLICY IF EXISTS "Match stats scoped read" ON public.player_match_stats;
CREATE POLICY "Match stats scoped read"
ON public.player_match_stats FOR SELECT TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.football_ids f WHERE f.id = football_id AND f.user_id = (SELECT auth.uid()))
  OR EXISTS (
    SELECT 1 FROM public.organization_memberships om
    JOIN public.teams t ON t.organization_id = om.organization_id
    WHERE om.user_id = (SELECT auth.uid()) AND t.id = team_id
  )
  OR EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = (SELECT auth.uid()) AND ur.is_active = true AND ur.role IN ('competition', 'pssi', 'apssi', 'admin')
  )
);

DROP POLICY IF EXISTS "Competition match stats write" ON public.player_match_stats;
CREATE POLICY "Competition match stats write"
ON public.player_match_stats FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.organization_memberships om
    WHERE om.user_id = (SELECT auth.uid()) AND om.role IN ('competition', 'pssi', 'apssi', 'admin')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.organization_memberships om
    WHERE om.user_id = (SELECT auth.uid()) AND om.role IN ('competition', 'pssi', 'apssi', 'admin')
  )
);

DROP POLICY IF EXISTS "Player achievements scoped read" ON public.player_achievements;
CREATE POLICY "Player achievements scoped read"
ON public.player_achievements FOR SELECT TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.football_ids f WHERE f.id = football_id AND f.user_id = (SELECT auth.uid()))
  OR EXISTS (
    SELECT 1 FROM public.organization_memberships om
    WHERE om.user_id = (SELECT auth.uid()) AND (om.organization_id = organization_id OR organization_id IS NULL)
  )
  OR EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = (SELECT auth.uid()) AND ur.is_active = true AND ur.role IN ('pssi', 'apssi', 'admin')
  )
);

DROP POLICY IF EXISTS "Federation achievement write" ON public.player_achievements;
CREATE POLICY "Federation achievement write"
ON public.player_achievements FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = (SELECT auth.uid()) AND ur.is_active = true AND ur.role IN ('pssi', 'apssi', 'admin')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = (SELECT auth.uid()) AND ur.is_active = true AND ur.role IN ('pssi', 'apssi', 'admin')
  )
);

DROP POLICY IF EXISTS "Scout notes owner or federation read" ON public.scout_notes;
CREATE POLICY "Scout notes owner or federation read"
ON public.scout_notes FOR SELECT TO authenticated
USING (
  scout_user_id = (SELECT auth.uid())
  OR EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = (SELECT auth.uid()) AND ur.is_active = true AND ur.role IN ('pssi', 'apssi', 'admin')
  )
);

DROP POLICY IF EXISTS "Scout notes owner write" ON public.scout_notes;
CREATE POLICY "Scout notes owner write"
ON public.scout_notes FOR ALL TO authenticated
USING (
  scout_user_id = (SELECT auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = (SELECT auth.uid()) AND ur.is_active = true AND ur.role = 'scout'
  )
)
WITH CHECK (
  scout_user_id = (SELECT auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = (SELECT auth.uid()) AND ur.is_active = true AND ur.role = 'scout'
  )
);

GRANT SELECT, INSERT, UPDATE ON public.player_contracts TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.player_match_stats TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.player_achievements TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.scout_notes TO authenticated;
GRANT SELECT ON public.player_contracts TO anon;
GRANT SELECT ON public.player_match_stats TO anon;
GRANT SELECT ON public.player_achievements TO anon;

CREATE TABLE IF NOT EXISTS public.player_loans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  football_id UUID NOT NULL REFERENCES public.football_ids(id) ON DELETE CASCADE,
  lending_organization_id UUID NOT NULL REFERENCES public.organizations(id),
  borrowing_organization_id UUID NOT NULL REFERENCES public.organizations(id),
  competition_id UUID REFERENCES public.competitions(id) ON DELETE SET NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  loan_type VARCHAR(30) NOT NULL DEFAULT 'tournament_period',
  recall_clause_allowed BOOLEAN NOT NULL DEFAULT TRUE,
  loan_agreement_doc_path TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'approved',
  recalled_at TIMESTAMPTZ,
  recall_reason TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT player_loans_dates_valid CHECK (end_date >= start_date),
  CONSTRAINT player_loans_type_valid CHECK (loan_type IN ('tournament_period', 'seasonal', 'development')),
  CONSTRAINT player_loans_status_valid CHECK (status IN ('pending_guardian', 'pending_asprov', 'approved', 'recalled', 'completed', 'rejected'))
);

CREATE INDEX IF NOT EXISTS idx_player_loans_football_id ON public.player_loans(football_id);
CREATE INDEX IF NOT EXISTS idx_player_loans_lending_org ON public.player_loans(lending_organization_id);
CREATE INDEX IF NOT EXISTS idx_player_loans_borrowing_org ON public.player_loans(borrowing_organization_id);
CREATE INDEX IF NOT EXISTS idx_player_loans_status ON public.player_loans(status);

ALTER TABLE public.rosters
  ADD COLUMN IF NOT EXISTS loan_id UUID REFERENCES public.player_loans(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS roster_status VARCHAR(20) NOT NULL DEFAULT 'permanent';

ALTER TABLE public.rosters DROP CONSTRAINT IF EXISTS rosters_status_valid;
ALTER TABLE public.rosters ADD CONSTRAINT rosters_status_valid
  CHECK (roster_status IN ('permanent', 'loaned_in', 'loaned_out'));

ALTER TABLE public.player_loans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Organizations read their own player loans" ON public.player_loans;
CREATE POLICY "Organizations read their own player loans"
  ON public.player_loans
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.organization_memberships om
      WHERE om.user_id = auth.uid()
        AND om.organization_id IN (lending_organization_id, borrowing_organization_id)
    )
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.role IN ('pssi', 'apssi', 'admin')
    )
  );

DROP POLICY IF EXISTS "Lending organization can insert player loans" ON public.player_loans;
CREATE POLICY "Lending organization can insert player loans"
  ON public.player_loans
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.organization_memberships om
      WHERE om.user_id = auth.uid()
        AND om.organization_id = lending_organization_id
    )
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.role IN ('pssi', 'apssi', 'admin')
    )
  );

DROP POLICY IF EXISTS "Organizations and federation can update player loans" ON public.player_loans;
CREATE POLICY "Organizations and federation can update player loans"
  ON public.player_loans
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.organization_memberships om
      WHERE om.user_id = auth.uid()
        AND om.organization_id IN (lending_organization_id, borrowing_organization_id)
    )
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.role IN ('pssi', 'apssi', 'admin')
    )
  );

GRANT SELECT, INSERT, UPDATE ON public.player_loans TO authenticated;
GRANT SELECT ON public.player_loans TO anon;

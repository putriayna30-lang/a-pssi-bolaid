DROP POLICY IF EXISTS "Organizations read their own player loans" ON public.player_loans;
CREATE POLICY "Organizations read their own player loans"
ON public.player_loans
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.organization_memberships om
    WHERE om.user_id = (SELECT auth.uid())
      AND om.organization_id IN (lending_organization_id, borrowing_organization_id)
  )
  OR EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = (SELECT auth.uid())
      AND ur.is_active = true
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
    WHERE om.user_id = (SELECT auth.uid())
      AND om.organization_id = lending_organization_id
      AND om.role IN ('academy', 'club')
  )
  OR EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = (SELECT auth.uid())
      AND ur.is_active = true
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
    WHERE om.user_id = (SELECT auth.uid())
      AND om.organization_id IN (lending_organization_id, borrowing_organization_id)
      AND om.role IN ('academy', 'club', 'apssi')
  )
  OR EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = (SELECT auth.uid())
      AND ur.is_active = true
      AND ur.role IN ('pssi', 'apssi', 'admin')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.organization_memberships om
    WHERE om.user_id = (SELECT auth.uid())
      AND om.organization_id IN (lending_organization_id, borrowing_organization_id)
      AND om.role IN ('academy', 'club', 'apssi')
  )
  OR EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = (SELECT auth.uid())
      AND ur.is_active = true
      AND ur.role IN ('pssi', 'apssi', 'admin')
  )
);

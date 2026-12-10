DROP POLICY IF EXISTS "Parents insert own consent audit" ON public.consent_audit_trail;
CREATE POLICY "Parents insert own consent audit" ON public.consent_audit_trail
  FOR INSERT TO authenticated
  WITH CHECK (
    guardianship_id IN (
      SELECT id
      FROM public.guardianships
      WHERE parent_user_id = (SELECT auth.uid())
        AND status = 'active'
    )
  );

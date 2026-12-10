BEGIN;

-- Audit logs: one read policy and one append-only insert policy.
DROP POLICY IF EXISTS "Auditors and Admins view audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Admins read audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Authenticated users can append audit log" ON public.audit_logs;
DROP POLICY IF EXISTS "Authenticated users insert audit log" ON public.audit_logs;

CREATE POLICY "Audit logs read" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (
    public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
  );

CREATE POLICY "Audit logs append" ON public.audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (
    actor_user_id IS NULL
    OR actor_user_id = (SELECT auth.uid())
  );

-- Guardianships: remove the FOR ALL legacy policy and keep one owner policy per action.
DROP POLICY IF EXISTS "Guardians read and update own relations" ON public.guardianships;
DROP POLICY IF EXISTS "Parents manage own guardianships" ON public.guardianships;

CREATE POLICY "Guardianships owner select" ON public.guardianships
  FOR SELECT TO authenticated
  USING (parent_user_id = (SELECT auth.uid()));

CREATE POLICY "Guardianships owner insert" ON public.guardianships
  FOR INSERT TO authenticated
  WITH CHECK (parent_user_id = (SELECT auth.uid()));

CREATE POLICY "Guardianships owner update" ON public.guardianships
  FOR UPDATE TO authenticated
  USING (parent_user_id = (SELECT auth.uid()))
  WITH CHECK (parent_user_id = (SELECT auth.uid()));

CREATE POLICY "Guardianships owner delete" ON public.guardianships
  FOR DELETE TO authenticated
  USING (parent_user_id = (SELECT auth.uid()));

-- Filanesia: consolidate duplicate SELECT and INSERT policies, and add one UPDATE policy.
DROP POLICY IF EXISTS "View Filanesia Assessment" ON public.filanesia_assessments;
DROP POLICY IF EXISTS "Involved users read assessments" ON public.filanesia_assessments;
DROP POLICY IF EXISTS "Coaches Insert Assessment" ON public.filanesia_assessments;
DROP POLICY IF EXISTS "Coaches insert assessments" ON public.filanesia_assessments;

CREATE POLICY "Filanesia assessments read" ON public.filanesia_assessments
  FOR SELECT TO authenticated
  USING (
    football_id IN (
      SELECT id FROM public.football_ids
      WHERE user_id = (SELECT auth.uid())
    )
    OR football_id IN (
      SELECT player_id FROM public.guardianships
      WHERE parent_user_id = (SELECT auth.uid()) AND status = 'active'
    )
    OR evaluator_id = (SELECT auth.uid())
    OR public.has_role((SELECT auth.uid()), 'coach'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'scout'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  );

CREATE POLICY "Filanesia assessments insert" ON public.filanesia_assessments
  FOR INSERT TO authenticated
  WITH CHECK (
    evaluator_id = (SELECT auth.uid())
    AND (
      public.has_role((SELECT auth.uid()), 'coach'::public.app_role)
      OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    )
  );

CREATE POLICY "Filanesia assessments update" ON public.filanesia_assessments
  FOR UPDATE TO authenticated
  USING (
    evaluator_id = (SELECT auth.uid())
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  )
  WITH CHECK (
    evaluator_id = (SELECT auth.uid())
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  );

COMMIT;

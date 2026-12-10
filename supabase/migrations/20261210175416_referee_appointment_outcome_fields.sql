ALTER TABLE public.referee_appointments
  ADD COLUMN IF NOT EXISTS decline_reason TEXT,
  ADD COLUMN IF NOT EXISTS checked_in_latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS checked_in_longitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS checked_in_accuracy_m DOUBLE PRECISION;

ALTER TABLE public.referee_appointments
  ADD CONSTRAINT referee_appointments_decline_reason_present
  CHECK (status <> 'declined' OR NULLIF(BTRIM(decline_reason), '') IS NOT NULL);

DROP POLICY IF EXISTS "Referees update own appointment outcome" ON public.referee_appointments;
CREATE POLICY "Referees update own appointment outcome" ON public.referee_appointments
  FOR UPDATE TO authenticated
  USING (
    referee_user_id = (SELECT auth.uid())
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  )
  WITH CHECK (
    referee_user_id = (SELECT auth.uid())
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  );

GRANT SELECT, UPDATE ON public.referee_appointments TO authenticated;

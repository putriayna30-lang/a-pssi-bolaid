ALTER TABLE public.match_incidents
	ADD COLUMN IF NOT EXISTS player_name TEXT,
	ADD COLUMN IF NOT EXISTS notes TEXT;

DROP POLICY IF EXISTS "Competition roles add match incidents" ON public.match_incidents;
CREATE POLICY "Competition roles add match incidents" ON public.match_incidents
	FOR INSERT TO authenticated
	WITH CHECK (
		public.has_role(auth.uid(), 'competition'::public.app_role)
		OR public.has_role(auth.uid(), 'admin'::public.app_role)
	);

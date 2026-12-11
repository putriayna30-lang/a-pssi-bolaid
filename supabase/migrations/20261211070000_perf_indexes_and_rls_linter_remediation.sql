-- ============================================================================
-- A-PSSI BoladID - Paket B: Linter Remediation & Performance Indexing
-- 1. Covering Index untuk Foreign Key yang hilang
-- 2. Eliminasi Duplikasi & InitPlan RLS (Konsolidasi Multiple Permissive Policies)
-- 3. Pembatasan Hak Eksekusi Fungsi SECURITY DEFINER
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. INDEKS FOREIGN KEY
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_safeguarding_reports_reporter_user_id
	ON public.safeguarding_reports(reporter_user_id);

CREATE INDEX IF NOT EXISTS idx_scout_observations_match_id
	ON public.scout_observations(match_id);

-- ----------------------------------------------------------------------------
-- 2. KONSOLIDASI RLS: consent_audit_trail
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Parents and Admins read consent audit" ON public.consent_audit_trail;
DROP POLICY IF EXISTS "Parents read consent audit for their children" ON public.consent_audit_trail;

CREATE POLICY "Parents and Admins read consent audit"
	ON public.consent_audit_trail
	FOR SELECT TO authenticated
	USING (
		has_role((SELECT auth.uid()), 'admin'::public.app_role)
		OR guardianship_id IN (
			SELECT g.id FROM public.guardianships g
			WHERE g.parent_user_id = (SELECT auth.uid())
		)
	);

-- ----------------------------------------------------------------------------
-- 3. KONSOLIDASI RLS: match_incidents
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Competition roles add match incidents" ON public.match_incidents;
DROP POLICY IF EXISTS "Competition managers and admins insert match incidents" ON public.match_incidents;

CREATE POLICY "Competition managers and admins insert match incidents"
	ON public.match_incidents
	FOR INSERT TO authenticated
	WITH CHECK (
		has_role((SELECT auth.uid()), 'competition'::public.app_role)
		OR has_role((SELECT auth.uid()), 'admin'::public.app_role)
	);

-- ----------------------------------------------------------------------------
-- 4. KONSOLIDASI RLS: profiles
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;

CREATE POLICY "Users update own profile"
	ON public.profiles
	FOR UPDATE TO authenticated
	USING ((SELECT auth.uid()) = user_id)
	WITH CHECK ((SELECT auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 5. KONSOLIDASI RLS: referee_appointments
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Referees and admins read appointments" ON public.referee_appointments;
DROP POLICY IF EXISTS "Referees read own appointments" ON public.referee_appointments;

CREATE POLICY "Referees and admins read appointments"
	ON public.referee_appointments
	FOR SELECT TO authenticated
	USING (
		referee_user_id = (SELECT auth.uid())
		OR has_role((SELECT auth.uid()), 'referee'::public.app_role)
		OR has_role((SELECT auth.uid()), 'admin'::public.app_role)
	);

-- ----------------------------------------------------------------------------
-- 6. KONSOLIDASI RLS: organizations
-- Pisahkan FOR ALL menjadi INSERT, UPDATE, DELETE spesifik agar tidak bertabrakan dengan Public read
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admin & Org Admins update organization" ON public.organizations;
DROP POLICY IF EXISTS "Org managers manage their org" ON public.organizations;
DROP POLICY IF EXISTS "Org managers insert organization" ON public.organizations;
DROP POLICY IF EXISTS "Org managers update organization" ON public.organizations;
DROP POLICY IF EXISTS "Org managers delete organization" ON public.organizations;

CREATE POLICY "Org managers insert organization"
	ON public.organizations
	FOR INSERT TO authenticated
	WITH CHECK (
		has_role((SELECT auth.uid()), 'admin'::public.app_role)
		OR has_role((SELECT auth.uid()), 'academy'::public.app_role)
	);

CREATE POLICY "Org managers update organization"
	ON public.organizations
	FOR UPDATE TO authenticated
	USING (
		has_role((SELECT auth.uid()), 'admin'::public.app_role)
		OR has_role((SELECT auth.uid()), 'academy'::public.app_role)
	)
	WITH CHECK (
		has_role((SELECT auth.uid()), 'admin'::public.app_role)
		OR has_role((SELECT auth.uid()), 'academy'::public.app_role)
	);

CREATE POLICY "Org managers delete organization"
	ON public.organizations
	FOR DELETE TO authenticated
	USING (has_role((SELECT auth.uid()), 'admin'::public.app_role));

-- ----------------------------------------------------------------------------
-- 7. KONSOLIDASI RLS: ssb_curriculums, teams, rosters
-- Hapus policy SELECT berlebih karena sudah dicakup oleh "Public read ..."
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Coaches and academies read curriculums" ON public.ssb_curriculums;

-- teams (ganti FOR ALL menjadi INSERT, UPDATE, DELETE agar SELECT tunggal)
DROP POLICY IF EXISTS "Coaches and admins manage teams" ON public.teams;
DROP POLICY IF EXISTS "Coaches and admins insert teams" ON public.teams;
DROP POLICY IF EXISTS "Coaches and admins update teams" ON public.teams;
DROP POLICY IF EXISTS "Coaches and admins delete teams" ON public.teams;

CREATE POLICY "Coaches and admins insert teams"
	ON public.teams
	FOR INSERT TO authenticated
	WITH CHECK (
		has_role((SELECT auth.uid()), 'coach'::public.app_role)
		OR has_role((SELECT auth.uid()), 'admin'::public.app_role)
	);

CREATE POLICY "Coaches and admins update teams"
	ON public.teams
	FOR UPDATE TO authenticated
	USING (
		has_role((SELECT auth.uid()), 'coach'::public.app_role)
		OR has_role((SELECT auth.uid()), 'admin'::public.app_role)
	)
	WITH CHECK (
		has_role((SELECT auth.uid()), 'coach'::public.app_role)
		OR has_role((SELECT auth.uid()), 'admin'::public.app_role)
	);

CREATE POLICY "Coaches and admins delete teams"
	ON public.teams
	FOR DELETE TO authenticated
	USING (has_role((SELECT auth.uid()), 'admin'::public.app_role));

-- rosters (hapus SELECT redundant, jadikan mutasi eksplisit)
DROP POLICY IF EXISTS "Players read own roster entry" ON public.rosters;
DROP POLICY IF EXISTS "Staff manages rosters" ON public.rosters;
DROP POLICY IF EXISTS "Staff insert rosters" ON public.rosters;
DROP POLICY IF EXISTS "Staff update rosters" ON public.rosters;
DROP POLICY IF EXISTS "Staff delete rosters" ON public.rosters;

CREATE POLICY "Staff insert rosters"
	ON public.rosters
	FOR INSERT TO authenticated
	WITH CHECK (
		has_role((SELECT auth.uid()), 'coach'::public.app_role)
		OR has_role((SELECT auth.uid()), 'academy'::public.app_role)
		OR has_role((SELECT auth.uid()), 'admin'::public.app_role)
	);

CREATE POLICY "Staff update rosters"
	ON public.rosters
	FOR UPDATE TO authenticated
	USING (
		has_role((SELECT auth.uid()), 'coach'::public.app_role)
		OR has_role((SELECT auth.uid()), 'academy'::public.app_role)
		OR has_role((SELECT auth.uid()), 'admin'::public.app_role)
	)
	WITH CHECK (
		has_role((SELECT auth.uid()), 'coach'::public.app_role)
		OR has_role((SELECT auth.uid()), 'academy'::public.app_role)
		OR has_role((SELECT auth.uid()), 'admin'::public.app_role)
	);

CREATE POLICY "Staff delete rosters"
	ON public.rosters
	FOR DELETE TO authenticated
	USING (
		has_role((SELECT auth.uid()), 'coach'::public.app_role)
		OR has_role((SELECT auth.uid()), 'academy'::public.app_role)
		OR has_role((SELECT auth.uid()), 'admin'::public.app_role)
	);

-- ----------------------------------------------------------------------------
-- 8. KONSOLIDASI RLS: training_sessions
-- Ganti FOR ALL menjadi INSERT, UPDATE, DELETE spesifik
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Coaches manage training sessions" ON public.training_sessions;
DROP POLICY IF EXISTS "Coaches insert training sessions" ON public.training_sessions;
DROP POLICY IF EXISTS "Coaches update training sessions" ON public.training_sessions;
DROP POLICY IF EXISTS "Coaches delete training sessions" ON public.training_sessions;

CREATE POLICY "Coaches insert training sessions"
	ON public.training_sessions
	FOR INSERT TO authenticated
	WITH CHECK (
		has_role((SELECT auth.uid()), 'coach'::public.app_role)
		OR has_role((SELECT auth.uid()), 'admin'::public.app_role)
	);

CREATE POLICY "Coaches update training sessions"
	ON public.training_sessions
	FOR UPDATE TO authenticated
	USING (
		has_role((SELECT auth.uid()), 'coach'::public.app_role)
		OR has_role((SELECT auth.uid()), 'admin'::public.app_role)
	)
	WITH CHECK (
		has_role((SELECT auth.uid()), 'coach'::public.app_role)
		OR has_role((SELECT auth.uid()), 'admin'::public.app_role)
	);

CREATE POLICY "Coaches delete training sessions"
	ON public.training_sessions
	FOR DELETE TO authenticated
	USING (
		has_role((SELECT auth.uid()), 'coach'::public.app_role)
		OR has_role((SELECT auth.uid()), 'admin'::public.app_role)
	);

-- ----------------------------------------------------------------------------
-- 9. PENGETATAN KEAMANAN FUNGSI has_role (Overload 2 Argumen)
-- Tolak pemeriksaan user lain, termasuk saat auth.uid() NULL, kecuali admin/service role.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
	IF _user_id IS DISTINCT FROM (SELECT auth.uid()) THEN
		IF NOT (
			EXISTS (
				SELECT 1 FROM public.user_roles
				WHERE user_id = (SELECT auth.uid())
					AND role = 'admin'::public.app_role
					AND is_active = true
			)
			OR (SELECT auth.role()) IS NOT DISTINCT FROM 'service_role'
		) THEN
			RETURN false;
		END IF;
	END IF;

	RETURN EXISTS (
		SELECT 1 FROM public.user_roles
		WHERE user_id = _user_id
			AND role = _role
			AND is_active = true
	);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

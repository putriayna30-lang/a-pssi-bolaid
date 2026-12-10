BEGIN;

CREATE TYPE public.invoice_category AS ENUM ('iuran', 'kta', 'lisensi', 'kompetisi');
CREATE TYPE public.invoice_status AS ENUM ('unpaid', 'paid', 'overdue', 'cancelled');
CREATE TYPE public.observation_status AS ENUM ('draft', 'finalized');
CREATE TYPE public.report_status AS ENUM ('submitted', 'under_review', 'resolved');
CREATE TYPE public.license_level AS ENUM ('D', 'C', 'B', 'A', 'Pro');

CREATE TABLE public.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (NULLIF(BTRIM(title), '') IS NOT NULL),
  category public.invoice_category NOT NULL,
  amount NUMERIC(14,2) NOT NULL CHECK (amount >= 0),
  status public.invoice_status NOT NULL DEFAULT 'unpaid',
  due_date DATE NOT NULL,
  va_number VARCHAR(34),
  qris_code TEXT,
  paid_at TIMESTAMPTZ,
  receipt_number VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT invoices_paid_fields_consistent CHECK (
    (status = 'paid' AND paid_at IS NOT NULL AND receipt_number IS NOT NULL)
    OR (status <> 'paid')
  )
);

CREATE TABLE public.insurance_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_football_id UUID NOT NULL REFERENCES public.football_ids(id) ON DELETE CASCADE,
  provider_name TEXT NOT NULL CHECK (NULLIF(BTRIM(provider_name), '') IS NOT NULL),
  policy_number VARCHAR(100) NOT NULL,
  coverage_type TEXT NOT NULL CHECK (NULLIF(BTRIM(coverage_type), '') IS NOT NULL),
  premium_amount NUMERIC(14,2) NOT NULL CHECK (premium_amount >= 0),
  valid_from DATE NOT NULL,
  valid_until DATE NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT insurance_policies_dates_valid CHECK (valid_until >= valid_from),
  CONSTRAINT insurance_policies_status_valid CHECK (status IN ('draft', 'active', 'expired', 'cancelled')),
  CONSTRAINT insurance_policies_number_unique UNIQUE (provider_name, policy_number)
);

CREATE TABLE public.scout_observations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scout_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  athlete_football_id UUID NOT NULL REFERENCES public.football_ids(id) ON DELETE CASCADE,
  match_id UUID REFERENCES public.matches(id) ON DELETE SET NULL,
  observed_at DATE NOT NULL,
  minutes_observed INTEGER NOT NULL CHECK (minutes_observed BETWEEN 0 AND 300),
  pillars JSONB NOT NULL DEFAULT '{}'::jsonb,
  strengths TEXT,
  weaknesses TEXT,
  recommendation VARCHAR(100),
  status public.observation_status NOT NULL DEFAULT 'draft',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT scout_observations_pillars_object CHECK (jsonb_typeof(pillars) = 'object'),
  CONSTRAINT scout_observations_pillar_keys CHECK (
    pillars ? 'teknik' AND pillars ? 'taktik' AND pillars ? 'fisik'
    AND pillars ? 'kecepatan' AND pillars ? 'mental'
  )
);

CREATE TABLE public.coach_licenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coach_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kta_number VARCHAR(100) NOT NULL UNIQUE,
  license_level public.license_level NOT NULL,
  asprov_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT,
  valid_until DATE NOT NULL,
  cpd_hours NUMERIC(8,2) NOT NULL DEFAULT 0 CHECK (cpd_hours >= 0),
  qr_code_hash VARCHAR(128),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.cpd_quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coach_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  module_code VARCHAR(100) NOT NULL CHECK (NULLIF(BTRIM(module_code), '') IS NOT NULL),
  score NUMERIC(5,2) NOT NULL CHECK (score BETWEEN 0 AND 100),
  passed BOOLEAN NOT NULL,
  certificate_number VARCHAR(100),
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT cpd_attempt_pass_consistent CHECK (
    (passed = true AND score >= 70 AND certificate_number IS NOT NULL)
    OR (passed = false AND score < 70 AND (certificate_number IS NULL OR certificate_number = ''))
  ),
  CONSTRAINT cpd_attempt_certificate_unique UNIQUE (certificate_number)
);

CREATE TABLE public.safeguarding_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  incident_category VARCHAR(100) NOT NULL CHECK (NULLIF(BTRIM(incident_category), '') IS NOT NULL),
  description TEXT NOT NULL CHECK (char_length(description) BETWEEN 20 AND 10000),
  is_anonymous BOOLEAN NOT NULL DEFAULT false,
  status public.report_status NOT NULL DEFAULT 'submitted',
  evidence_urls TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT safeguarding_anonymous_owner_consistent CHECK (
    (is_anonymous = true AND reporter_user_id IS NULL)
    OR (is_anonymous = false)
  )
);

CREATE INDEX idx_invoices_user_status ON public.invoices(user_id, status);
CREATE INDEX idx_invoices_org_status ON public.invoices(organization_id, status);
CREATE INDEX idx_insurance_policies_athlete ON public.insurance_policies(athlete_football_id);
CREATE INDEX idx_scout_observations_scout ON public.scout_observations(scout_user_id, observed_at DESC);
CREATE INDEX idx_scout_observations_athlete ON public.scout_observations(athlete_football_id, observed_at DESC);
CREATE INDEX idx_coach_licenses_coach ON public.coach_licenses(coach_user_id);
CREATE INDEX idx_coach_licenses_asprov_active ON public.coach_licenses(asprov_id, is_active);
CREATE INDEX idx_cpd_attempts_coach ON public.cpd_quiz_attempts(coach_user_id, completed_at DESC);
CREATE INDEX idx_safeguarding_reports_status ON public.safeguarding_reports(status, created_at DESC);

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.insurance_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scout_observations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coach_licenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cpd_quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.safeguarding_reports ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.invoices FROM anon;
REVOKE ALL ON TABLE public.insurance_policies FROM anon;
REVOKE ALL ON TABLE public.scout_observations FROM anon;
REVOKE ALL ON TABLE public.coach_licenses FROM anon;
REVOKE ALL ON TABLE public.cpd_quiz_attempts FROM anon;
REVOKE ALL ON TABLE public.safeguarding_reports FROM anon;

GRANT SELECT ON public.invoices TO authenticated;
GRANT INSERT, UPDATE ON public.invoices TO authenticated;
GRANT SELECT ON public.insurance_policies TO authenticated;
GRANT INSERT, UPDATE ON public.insurance_policies TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.scout_observations TO authenticated;
GRANT SELECT ON public.coach_licenses TO anon, authenticated;
GRANT INSERT, UPDATE ON public.coach_licenses TO authenticated;
GRANT SELECT, INSERT ON public.cpd_quiz_attempts TO authenticated;
GRANT INSERT ON public.safeguarding_reports TO anon, authenticated;
GRANT SELECT ON public.safeguarding_reports TO authenticated;

GRANT SELECT ON public.invoices TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.insurance_policies TO service_role;
GRANT ALL ON public.scout_observations TO service_role;
GRANT ALL ON public.coach_licenses TO service_role;
GRANT ALL ON public.cpd_quiz_attempts TO service_role;
GRANT ALL ON public.safeguarding_reports TO service_role;

CREATE POLICY "Invoice owner and finance staff read invoices" ON public.invoices
  FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'club'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
  );

CREATE POLICY "Finance staff create invoices" ON public.invoices
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'club'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
  );

CREATE POLICY "Invoice owner pays or staff amends invoices" ON public.invoices
  FOR UPDATE TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'club'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
  )
  WITH CHECK (
    user_id = (SELECT auth.uid())
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'club'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
  );

CREATE POLICY "Insurance owner and authorized staff read policies" ON public.insurance_policies
  FOR SELECT TO authenticated
  USING (
    athlete_football_id IN (
      SELECT id FROM public.football_ids
      WHERE user_id = (SELECT auth.uid())
         OR id IN (SELECT player_id FROM public.guardianships WHERE parent_user_id = (SELECT auth.uid()) AND status = 'active')
    )
    OR public.has_role((SELECT auth.uid()), 'coach'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'club'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
  );

CREATE POLICY "Authorized staff manage insurance policies" ON public.insurance_policies
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'club'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
  );

CREATE POLICY "Authorized staff update insurance policies" ON public.insurance_policies
  FOR UPDATE TO authenticated
  USING (
    public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'club'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
  )
  WITH CHECK (
    public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'club'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
  );

CREATE POLICY "Authorized observers read scouting observations" ON public.scout_observations
  FOR SELECT TO authenticated
  USING (
    scout_user_id = (SELECT auth.uid())
    OR athlete_football_id IN (
      SELECT id FROM public.football_ids
      WHERE user_id = (SELECT auth.uid())
         OR id IN (SELECT player_id FROM public.guardianships WHERE parent_user_id = (SELECT auth.uid()) AND status = 'active')
    )
    OR public.has_role((SELECT auth.uid()), 'coach'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'scout'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'club'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  );

CREATE POLICY "Scouts create own observations" ON public.scout_observations
  FOR INSERT TO authenticated
  WITH CHECK (
    scout_user_id = (SELECT auth.uid())
    AND (
      public.has_role((SELECT auth.uid()), 'scout'::public.app_role)
      OR public.has_role((SELECT auth.uid()), 'coach'::public.app_role)
      OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    )
  );

CREATE POLICY "Scouts amend own observations" ON public.scout_observations
  FOR UPDATE TO authenticated
  USING (
    scout_user_id = (SELECT auth.uid())
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  )
  WITH CHECK (
    scout_user_id = (SELECT auth.uid())
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  );

CREATE POLICY "Public active coach license verification" ON public.coach_licenses
  FOR SELECT TO anon
  USING (is_active = true AND valid_until >= CURRENT_DATE);

CREATE POLICY "Authorized users read coach licenses" ON public.coach_licenses
  FOR SELECT TO authenticated
  USING (
    coach_user_id = (SELECT auth.uid())
    OR public.has_role((SELECT auth.uid()), 'coach'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'apssi'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  );

CREATE POLICY "APSSI PSSI and admin manage coach licenses" ON public.coach_licenses
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'apssi'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  );

CREATE POLICY "APSSI PSSI and admin update coach licenses" ON public.coach_licenses
  FOR UPDATE TO authenticated
  USING (
    public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'apssi'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  )
  WITH CHECK (
    public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'apssi'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  );

CREATE POLICY "Coach reads own CPD attempts" ON public.cpd_quiz_attempts
  FOR SELECT TO authenticated
  USING (
    coach_user_id = (SELECT auth.uid())
    OR public.has_role((SELECT auth.uid()), 'coach'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'apssi'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  );

CREATE POLICY "Coach submits own CPD attempts" ON public.cpd_quiz_attempts
  FOR INSERT TO authenticated
  WITH CHECK (
    coach_user_id = (SELECT auth.uid())
    AND (
      public.has_role((SELECT auth.uid()), 'coach'::public.app_role)
      OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    )
  );

CREATE POLICY "Safeguarding reporter reads own nonanonymous report" ON public.safeguarding_reports
  FOR SELECT TO authenticated
  USING (
    (reporter_user_id = (SELECT auth.uid()) AND is_anonymous = false)
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'apssi'::public.app_role)
  );

CREATE POLICY "Reporter or anonymous user submits safeguarding report" ON public.safeguarding_reports
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    (
      is_anonymous = true
      AND reporter_user_id IS NULL
    )
    OR (
      is_anonymous = false
      AND (
        reporter_user_id IS NULL
        OR reporter_user_id = (SELECT auth.uid())
      )
    )
  );

CREATE POLICY "Safeguarding committee updates reports" ON public.safeguarding_reports
  FOR UPDATE TO authenticated
  USING (
    public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'apssi'::public.app_role)
  )
  WITH CHECK (
    public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'apssi'::public.app_role)
  );

COMMIT;

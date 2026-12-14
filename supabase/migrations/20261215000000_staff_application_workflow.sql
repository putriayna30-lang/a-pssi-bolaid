BEGIN;

CREATE TABLE IF NOT EXISTS public.staff_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  applicant_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  requested_role public.app_role NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'granted')),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  review_notes TEXT,
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  granted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT staff_applications_supported_role CHECK (
    requested_role IN (
      'coach'::public.app_role,
      'academy'::public.app_role,
      'referee'::public.app_role,
      'competition'::public.app_role
    )
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS staff_applications_one_pending_per_role
  ON public.staff_applications (applicant_user_id, requested_role)
  WHERE status IN ('pending', 'approved');
CREATE INDEX IF NOT EXISTS staff_applications_status_created_idx
  ON public.staff_applications (status, created_at DESC);

ALTER TABLE public.staff_applications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.staff_applications FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.staff_applications TO authenticated;

DROP POLICY IF EXISTS "Applicants read own staff applications" ON public.staff_applications;
CREATE POLICY "Applicants read own staff applications"
  ON public.staff_applications FOR SELECT TO authenticated
  USING (applicant_user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Operators read staff applications" ON public.staff_applications;
CREATE POLICY "Operators read staff applications"
  ON public.staff_applications FOR SELECT TO authenticated
  USING (
    public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'apssi'::public.app_role)
  );

CREATE OR REPLACE FUNCTION public.submit_staff_application(
  p_requested_role public.app_role,
  p_payload jsonb,
  p_organization_id uuid DEFAULT NULL
)
RETURNS public.staff_applications
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_application public.staff_applications;
  v_payload jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan.';
  END IF;

  IF p_requested_role NOT IN ('coach'::public.app_role, 'academy'::public.app_role,
                              'referee'::public.app_role, 'competition'::public.app_role) THEN
    RAISE EXCEPTION 'Role pengajuan staf tidak didukung.';
  END IF;

  IF p_payload IS NULL OR jsonb_typeof(p_payload) <> 'object' THEN
    RAISE EXCEPTION 'Payload pengajuan wajib berupa objek JSON.';
  END IF;

  IF public.has_role(auth.uid(), p_requested_role) THEN
    RAISE EXCEPTION 'Role staf sudah aktif pada akun ini.';
  END IF;

  IF p_organization_id IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.organizations WHERE id = p_organization_id) THEN
      RAISE EXCEPTION 'Organisasi tidak ditemukan.';
    END IF;
  END IF;

  v_payload := p_payload || jsonb_build_object(
    'submitted_email', (SELECT email FROM public.profiles WHERE user_id = auth.uid()),
    'submitted_full_name', (SELECT full_name FROM public.profiles WHERE user_id = auth.uid())
  );

  INSERT INTO public.staff_applications (
    applicant_user_id, requested_role, status, organization_id, payload
  ) VALUES (
    auth.uid(), p_requested_role, 'pending', p_organization_id, v_payload
  )
  RETURNING * INTO v_application;

  INSERT INTO public.audit_logs (
    actor_user_id, event_code, domain, action, subject_id, sha256_hash, payload_diff
  ) VALUES (
    auth.uid(),
    'STAFF_APPLICATION_SUBMIT',
    'staff',
    'Pengajuan role staf disampaikan',
    v_application.id::text,
    encode(digest(v_application.id::text || '|submit|' || v_application.requested_role::text, 'sha256'), 'hex'),
    jsonb_build_object('application_id', v_application.id, 'requested_role', v_application.requested_role)
  );

  RETURN v_application;
END;
$function$;

REVOKE ALL ON FUNCTION public.submit_staff_application(public.app_role, jsonb, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_staff_application(public.app_role, jsonb, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.submit_coach_application(p_payload jsonb)
RETURNS public.staff_applications
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT public.submit_staff_application('coach'::public.app_role, p_payload, NULL);
$function$;

CREATE OR REPLACE FUNCTION public.submit_ssb_application(p_payload jsonb, p_organization_id uuid DEFAULT NULL)
RETURNS public.staff_applications
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT public.submit_staff_application('academy'::public.app_role, p_payload, p_organization_id);
$function$;

CREATE OR REPLACE FUNCTION public.submit_referee_application(p_payload jsonb)
RETURNS public.staff_applications
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT public.submit_staff_application('referee'::public.app_role, p_payload, NULL);
$function$;

CREATE OR REPLACE FUNCTION public.submit_organizer_application(p_payload jsonb, p_organization_id uuid DEFAULT NULL)
RETURNS public.staff_applications
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT public.submit_staff_application('competition'::public.app_role, p_payload, p_organization_id);
$function$;

REVOKE ALL ON FUNCTION public.submit_coach_application(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.submit_ssb_application(jsonb, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.submit_referee_application(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.submit_organizer_application(jsonb, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_coach_application(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_ssb_application(jsonb, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_referee_application(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_organizer_application(jsonb, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.approve_staff_application(
  p_application_id uuid,
  p_decision text,
  p_review_notes text DEFAULT NULL
)
RETURNS public.staff_applications
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_application public.staff_applications;
  v_decision text;
BEGIN
  IF NOT (
    public.has_role(auth.uid(), 'admin'::public.app_role)
    OR public.has_role(auth.uid(), 'pssi'::public.app_role)
  ) THEN
    RAISE EXCEPTION 'Hanya operator PSSI atau admin yang dapat meninjau pengajuan staf.';
  END IF;

  v_decision := lower(trim(p_decision));
  IF v_decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Keputusan hanya approved atau rejected.';
  END IF;

  SELECT * INTO v_application
  FROM public.staff_applications
  WHERE id = p_application_id
  FOR UPDATE;

  IF v_application.id IS NULL THEN
    RAISE EXCEPTION 'Pengajuan staf tidak ditemukan.';
  END IF;
  IF v_application.status <> 'pending' THEN
    RAISE EXCEPTION 'Pengajuan staf sudah diproses.';
  END IF;

  UPDATE public.staff_applications
  SET status = v_decision,
      review_notes = NULLIF(btrim(p_review_notes), ''),
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      updated_at = now()
  WHERE id = p_application_id
  RETURNING * INTO v_application;

  INSERT INTO public.audit_logs (
    actor_user_id, event_code, domain, action, subject_id, sha256_hash, payload_diff
  ) VALUES (
    auth.uid(),
    'STAFF_APPLICATION_REVIEW',
    'staff',
    'Pengajuan staf ditinjau',
    p_application_id::text,
    encode(digest(p_application_id::text || '|review|' || v_decision, 'sha256'), 'hex'),
    jsonb_build_object('application_id', p_application_id, 'decision', v_decision, 'notes', NULLIF(btrim(p_review_notes), ''))
  );

  RETURN v_application;
END;
$function$;

REVOKE ALL ON FUNCTION public.approve_staff_application(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_staff_application(uuid, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.grant_staff_role(p_application_id uuid)
RETURNS public.user_roles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_application public.staff_applications;
  v_role public.user_roles;
  v_org_id uuid;
  v_license_level public.license_level;
  v_asprov_id uuid;
BEGIN
  IF NOT (
    public.has_role(auth.uid(), 'admin'::public.app_role)
    OR public.has_role(auth.uid(), 'pssi'::public.app_role)
  ) THEN
    RAISE EXCEPTION 'Hanya operator PSSI atau admin yang dapat memberi role staf.';
  END IF;

  SELECT * INTO v_application
  FROM public.staff_applications
  WHERE id = p_application_id
  FOR UPDATE;

  IF v_application.id IS NULL THEN
    RAISE EXCEPTION 'Pengajuan staf tidak ditemukan.';
  END IF;
  IF v_application.status <> 'approved' THEN
    RAISE EXCEPTION 'Pengajuan staf belum disetujui.';
  END IF;

  INSERT INTO public.user_roles (user_id, role, is_active)
  VALUES (v_application.applicant_user_id, v_application.requested_role, true)
  ON CONFLICT (user_id, role) DO UPDATE SET is_active = true
  RETURNING * INTO v_role;

  v_org_id := v_application.organization_id;

  IF v_application.requested_role = 'coach'::public.app_role THEN
    BEGIN
      v_license_level := NULLIF(btrim(v_application.payload ->> 'license_level'), '')::public.license_level;
    EXCEPTION WHEN invalid_text_representation THEN
      RAISE EXCEPTION 'Level lisensi pelatih tidak valid.';
    END;

    v_asprov_id := NULLIF(v_application.payload ->> 'asprov_id', '')::uuid;
    IF v_license_level IS NOT NULL AND v_asprov_id IS NOT NULL
      AND NULLIF(btrim(v_application.payload ->> 'kta_number'), '') IS NOT NULL
    THEN
      INSERT INTO public.coach_licenses (
        coach_user_id, kta_number, license_level, asprov_id, valid_until
      ) VALUES (
        v_application.applicant_user_id,
        btrim(v_application.payload ->> 'kta_number'),
        v_license_level,
        v_asprov_id,
        COALESCE(NULLIF(v_application.payload ->> 'valid_until', '')::date, CURRENT_DATE + interval '1 year')
      )
      ON CONFLICT (kta_number) DO NOTHING;
    END IF;
  ELSIF v_application.requested_role = 'academy'::public.app_role THEN
    IF v_org_id IS NULL THEN
      INSERT INTO public.organizations (
        slug, legal_name, org_type, city, province, is_verified
      ) VALUES (
        'ssb-' || replace(lower(regexp_replace(coalesce(v_application.payload ->> 'org_name', 'ssb'), '[^a-zA-Z0-9]+', '-', 'g')), '--', '-') || '-' || substr(v_application.applicant_user_id::text, 1, 8),
        coalesce(NULLIF(btrim(v_application.payload ->> 'org_name'), ''), 'SSB belum diberi nama'),
        'ssb',
        coalesce(NULLIF(btrim(v_application.payload ->> 'city'), ''), 'Belum diisi'),
        coalesce(NULLIF(btrim(v_application.payload ->> 'province'), ''), 'Belum diisi'),
        false
      )
      RETURNING id INTO v_org_id;
    END IF;

    INSERT INTO public.organization_memberships (user_id, organization_id, role)
    VALUES (v_application.applicant_user_id, v_org_id, 'academy'::public.app_role)
    ON CONFLICT (user_id, role) DO UPDATE
      SET organization_id = EXCLUDED.organization_id;

    INSERT INTO public.verification_requests (
      id, organization_id, football_id, request_type, status, request_payload,
      documents, requested_by, reviewer_role
    ) VALUES (
      gen_random_uuid(), v_org_id, NULL, 'ssb_legal_verification_request',
      'pending'::public.verification_status,
      v_application.payload, '[]'::jsonb, v_application.applicant_user_id, 'apssi'::public.app_role
    );
  ELSIF v_application.requested_role = 'competition'::public.app_role THEN
    IF v_org_id IS NULL THEN
      INSERT INTO public.organizations (
        slug, legal_name, org_type, city, province, is_verified
      ) VALUES (
        'competition-' || substr(v_application.applicant_user_id::text, 1, 8),
        coalesce(NULLIF(btrim(v_application.payload ->> 'organizer_name'), ''), 'Penyelenggara belum diberi nama'),
        'competition',
        coalesce(NULLIF(btrim(v_application.payload ->> 'city'), ''), 'Belum diisi'),
        coalesce(NULLIF(btrim(v_application.payload ->> 'province'), ''), 'Belum diisi'),
        false
      )
      RETURNING id INTO v_org_id;
    END IF;

    INSERT INTO public.organization_memberships (user_id, organization_id, role)
    VALUES (v_application.applicant_user_id, v_org_id, 'competition'::public.app_role)
    ON CONFLICT (user_id, role) DO UPDATE
      SET organization_id = EXCLUDED.organization_id;
  END IF;

  IF v_org_id IS NOT NULL AND v_application.requested_role IN ('coach'::public.app_role, 'academy'::public.app_role, 'competition'::public.app_role) THEN
    UPDATE public.staff_applications
    SET organization_id = v_org_id,
        status = 'granted', granted_at = now(), updated_at = now()
    WHERE id = p_application_id;
  ELSE
    UPDATE public.staff_applications
    SET status = 'granted', granted_at = now(), updated_at = now()
    WHERE id = p_application_id;
  END IF;

  INSERT INTO public.audit_logs (
    actor_user_id, event_code, domain, action, subject_id, sha256_hash, payload_diff
  ) VALUES (
    auth.uid(),
    'STAFF_ROLE_GRANTED',
    'staff',
    'Role staf diberikan setelah persetujuan operator',
    p_application_id::text,
    encode(digest(p_application_id::text || '|grant|' || v_application.requested_role::text || '|' || v_application.applicant_user_id::text, 'sha256'), 'hex'),
    jsonb_build_object(
      'application_id', p_application_id,
      'applicant_user_id', v_application.applicant_user_id,
      'role', v_application.requested_role,
      'organization_id', v_org_id
    )
  );

  RETURN v_role;
END;
$function$;

REVOKE ALL ON FUNCTION public.grant_staff_role(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.grant_staff_role(uuid) TO authenticated;

DROP POLICY IF EXISTS "Referees and admins read appointments" ON public.referee_appointments;
CREATE POLICY "Referees and admins read appointments"
  ON public.referee_appointments
  FOR SELECT TO authenticated
  USING (
    referee_user_id = (SELECT auth.uid())
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'apssi'::public.app_role)
  );

COMMIT;

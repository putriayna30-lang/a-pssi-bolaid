BEGIN;

ALTER TABLE public.organizations
	ADD COLUMN IF NOT EXISTS popular_name TEXT,
	ADD COLUMN IF NOT EXISTS ahu_number TEXT,
	ADD COLUMN IF NOT EXISTS foundation_npwp TEXT,
	ADD COLUMN IF NOT EXISTS asprov_affiliation_number TEXT,
	ADD COLUMN IF NOT EXISTS legal_representative TEXT,
	ADD COLUMN IF NOT EXISTS contact_phone TEXT,
	ADD COLUMN IF NOT EXISTS official_email TEXT,
	ADD COLUMN IF NOT EXISTS homebase_address TEXT;

REVOKE SELECT ON TABLE public.organizations FROM anon, authenticated;
GRANT SELECT (id, slug, legal_name, org_type, accreditation_star, city, province, is_verified, address, safeguarding_pact)
	ON TABLE public.organizations TO anon, authenticated;

CREATE TABLE public.verification_requests (
	id UUID PRIMARY KEY,
	organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
	football_id UUID REFERENCES public.football_ids(id) ON DELETE CASCADE,
	request_type TEXT NOT NULL CHECK (request_type IN ('ssb_legal_verification_request', 'player_verification_request')),
	status public.verification_status NOT NULL DEFAULT 'pending',
	request_payload JSONB NOT NULL,
	documents JSONB NOT NULL CHECK (jsonb_typeof(documents) = 'array'),
	requested_by UUID NOT NULL REFERENCES auth.users(id),
	reviewer_user_id UUID REFERENCES auth.users(id),
	reviewer_role public.app_role,
	review_notes TEXT,
	created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
	reviewed_at TIMESTAMPTZ,
	CONSTRAINT verification_requests_subject_check CHECK (
		(request_type = 'ssb_legal_verification_request' AND football_id IS NULL)
		OR (request_type = 'player_verification_request' AND football_id IS NOT NULL)
	)
);

CREATE INDEX verification_requests_org_status_created_idx
	ON public.verification_requests (organization_id, status, created_at DESC);
CREATE INDEX verification_requests_type_status_created_idx
	ON public.verification_requests (request_type, status, created_at DESC);
CREATE INDEX verification_requests_football_id_idx
	ON public.verification_requests (football_id)
	WHERE football_id IS NOT NULL;

ALTER TABLE public.verification_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.verification_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.verification_requests TO authenticated;

CREATE POLICY "Applicants and assigned reviewers read verification requests"
	ON public.verification_requests
	FOR SELECT TO authenticated
	USING (
		public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
		OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
		OR (
			public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
			AND EXISTS (
				SELECT 1
				FROM public.organization_memberships AS applicant_membership
				WHERE applicant_membership.user_id = (SELECT auth.uid())
					AND applicant_membership.organization_id = verification_requests.organization_id
					AND applicant_membership.role = 'academy'::public.app_role
			)
		)
		OR (
			public.has_role((SELECT auth.uid()), 'apssi'::public.app_role)
			AND EXISTS (
				SELECT 1
				FROM public.organization_memberships AS reviewer_membership
				JOIN public.organizations AS reviewer_org
					ON reviewer_org.id = reviewer_membership.organization_id
				JOIN public.organizations AS applicant_org
					ON applicant_org.id = verification_requests.organization_id
				WHERE reviewer_membership.user_id = (SELECT auth.uid())
					AND reviewer_membership.role = 'apssi'::public.app_role
					AND reviewer_org.province = applicant_org.province
			)
		)
	);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
	'ssb-verification-documents',
	'ssb-verification-documents',
	false,
	8388608,
	ARRAY['application/pdf', 'image/jpeg', 'image/png']::TEXT[]
)
ON CONFLICT (id) DO UPDATE
SET public = false,
		file_size_limit = EXCLUDED.file_size_limit,
		allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY "Academies upload SSB verification documents"
	ON storage.objects
	FOR INSERT TO authenticated
	WITH CHECK (
		bucket_id = 'ssb-verification-documents'
		AND public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
		AND EXISTS (
			SELECT 1
			FROM public.organization_memberships AS membership
			WHERE membership.user_id = (SELECT auth.uid())
				AND membership.role = 'academy'::public.app_role
				AND membership.organization_id::TEXT = (storage.foldername(name))[1]
		)
	);

CREATE POLICY "Applicants and assigned reviewers read SSB verification documents"
	ON storage.objects
	FOR SELECT TO authenticated
	USING (
		bucket_id = 'ssb-verification-documents'
		AND (
			public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
			OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
			OR (
				public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
				AND EXISTS (
					SELECT 1
					FROM public.organization_memberships AS membership
					WHERE membership.user_id = (SELECT auth.uid())
						AND membership.role = 'academy'::public.app_role
						AND membership.organization_id::TEXT = (storage.foldername(name))[1]
				)
			)
			OR (
				public.has_role((SELECT auth.uid()), 'apssi'::public.app_role)
				AND EXISTS (
					SELECT 1
					FROM public.organization_memberships AS reviewer_membership
					JOIN public.organizations AS reviewer_org
						ON reviewer_org.id = reviewer_membership.organization_id
					JOIN public.organizations AS applicant_org
						ON applicant_org.id::TEXT = (storage.foldername(name))[1]
					WHERE reviewer_membership.user_id = (SELECT auth.uid())
						AND reviewer_membership.role = 'apssi'::public.app_role
						AND reviewer_org.province = applicant_org.province
				)
			)
		)
	);

CREATE POLICY "Academies delete their SSB verification documents"
	ON storage.objects
	FOR DELETE TO authenticated
	USING (
		bucket_id = 'ssb-verification-documents'
		AND public.has_role((SELECT auth.uid()), 'academy'::public.app_role)
		AND EXISTS (
			SELECT 1
			FROM public.organization_memberships AS membership
			WHERE membership.user_id = (SELECT auth.uid())
				AND membership.role = 'academy'::public.app_role
				AND membership.organization_id::TEXT = (storage.foldername(name))[1]
		)
	);

CREATE OR REPLACE FUNCTION public.submit_ssb_legal_verification(
	_request_id UUID,
	_payload JSONB,
	_documents JSONB,
	_sha256_hash TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
	caller_id UUID := auth.uid();
	v_organization_id UUID;
	document_count INTEGER;
BEGIN
	IF caller_id IS NULL OR NOT public.has_role(caller_id, 'academy'::public.app_role) THEN
		RAISE EXCEPTION 'Akun akademi aktif diperlukan untuk mengajukan verifikasi.';
	END IF;

	SELECT membership.organization_id INTO v_organization_id
	FROM public.organization_memberships AS membership
	WHERE membership.user_id = caller_id
		AND membership.role = 'academy'::public.app_role;

	IF v_organization_id IS NULL THEN
		RAISE EXCEPTION 'Membership organisasi akademi tidak ditemukan.';
	END IF;

	IF _request_id IS NULL
		OR _payload IS NULL
		OR jsonb_typeof(_documents) <> 'array'
		OR _sha256_hash !~ '^[0-9a-f]{64}$' THEN
		RAISE EXCEPTION 'Data pengajuan atau dokumen tidak valid.';
	END IF;

	SELECT count(DISTINCT document.value->>'type') INTO document_count
	FROM jsonb_array_elements(_documents) AS document(value);

	IF document_count <> 5
		OR EXISTS (
			SELECT 1
			FROM jsonb_array_elements(_documents) AS document(value)
			WHERE COALESCE(document.value->>'type', '') NOT IN ('ahu', 'npwp', 'field_permit', 'safeguarding', 'asprov_recommendation')
				OR COALESCE(document.value->>'storage_path', '') NOT LIKE (v_organization_id::TEXT || '/' || _request_id::TEXT || '/%')
		) THEN
		RAISE EXCEPTION 'Lima dokumen legalitas wajib diunggah ke lokasi privat organisasi.';
	END IF;

	IF NULLIF(pg_catalog.btrim(_payload->>'legal_name'), '') IS NULL
		OR NULLIF(pg_catalog.btrim(_payload->>'popular_name'), '') IS NULL
		OR NULLIF(pg_catalog.btrim(_payload->>'ahu_number'), '') IS NULL
		OR NULLIF(pg_catalog.btrim(_payload->>'foundation_npwp'), '') IS NULL
		OR NULLIF(pg_catalog.btrim(_payload->>'asprov_affiliation_number'), '') IS NULL
		OR NULLIF(pg_catalog.btrim(_payload->>'legal_representative'), '') IS NULL
		OR NULLIF(pg_catalog.btrim(_payload->>'contact_phone'), '') IS NULL
		OR NULLIF(pg_catalog.btrim(_payload->>'official_email'), '') IS NULL
		OR NULLIF(pg_catalog.btrim(_payload->>'homebase_address'), '') IS NULL THEN
		RAISE EXCEPTION 'Lengkapi seluruh biodata legal organisasi sebelum pengajuan.';
	END IF;

	UPDATE public.organizations AS organization
	SET legal_name = pg_catalog.btrim(_payload->>'legal_name'),
		popular_name = pg_catalog.btrim(_payload->>'popular_name'),
		ahu_number = pg_catalog.btrim(_payload->>'ahu_number'),
		foundation_npwp = pg_catalog.btrim(_payload->>'foundation_npwp'),
		asprov_affiliation_number = pg_catalog.btrim(_payload->>'asprov_affiliation_number'),
		legal_representative = pg_catalog.btrim(_payload->>'legal_representative'),
		contact_phone = pg_catalog.btrim(_payload->>'contact_phone'),
		official_email = pg_catalog.btrim(_payload->>'official_email'),
		homebase_address = pg_catalog.btrim(_payload->>'homebase_address'),
		address = pg_catalog.btrim(_payload->>'homebase_address'),
		safeguarding_pact = true,
		is_verified = false
	WHERE organization.id = v_organization_id;

	IF NOT FOUND THEN
		RAISE EXCEPTION 'Organisasi akademi tidak ditemukan.';
	END IF;

	INSERT INTO public.verification_requests (
		id, organization_id, request_type, status, request_payload, documents, requested_by
	) VALUES (
		_request_id, v_organization_id, 'ssb_legal_verification_request', 'pending', _payload, _documents, caller_id
	);

	INSERT INTO public.audit_logs (
		actor_user_id, event_code, domain, action, subject_id, sha256_hash, payload_diff
	) VALUES (
		caller_id,
		'ssb_legal_verification_request',
		'academy',
		'ssb_legal_verification_request',
		_request_id::TEXT,
		_sha256_hash,
		jsonb_build_object(
			'request_id', _request_id,
			'request_type', 'ssb_legal_verification_request',
			'organization_id', v_organization_id,
			'organization_name', pg_catalog.btrim(_payload->>'legal_name')
		)
	);

	RETURN _request_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.submit_ssb_legal_verification(UUID, JSONB, JSONB, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_ssb_legal_verification(UUID, JSONB, JSONB, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.submit_ssb_player_registration(
	_request_id UUID,
	_team_id UUID,
	_nik_hash TEXT,
	_payload JSONB,
	_documents JSONB,
	_sha256_hash TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
	caller_id UUID := auth.uid();
	v_organization_id UUID;
	football_id UUID := gen_random_uuid();
	bid_number TEXT;
	document_count INTEGER;
	jersey_number INTEGER;
BEGIN
	IF caller_id IS NULL OR NOT public.has_role(caller_id, 'academy'::public.app_role) THEN
		RAISE EXCEPTION 'Akun akademi aktif diperlukan untuk mendaftarkan pemain.';
	END IF;

	SELECT membership.organization_id INTO v_organization_id
	FROM public.organization_memberships AS membership
	WHERE membership.user_id = caller_id
		AND membership.role = 'academy'::public.app_role;

	IF v_organization_id IS NULL OR NOT EXISTS (
		SELECT 1 FROM public.teams AS team
		WHERE team.id = _team_id
			AND team.organization_id = v_organization_id
			AND team.age_category = _payload->>'ku'
	) THEN
		RAISE EXCEPTION 'Kelompok usia tidak ditemukan pada organisasi akademi ini.';
	END IF;

	IF _request_id IS NULL
		OR _nik_hash !~ '^[0-9a-f]{64}$'
		OR _sha256_hash !~ '^[0-9a-f]{64}$'
		OR jsonb_typeof(_documents) <> 'array'
		OR NULLIF(pg_catalog.btrim(_payload->>'full_name'), '') IS NULL
		OR (_payload->>'nisn') !~ '^[0-9]{10}$'
		OR NULLIF(pg_catalog.btrim(_payload->>'birth_place'), '') IS NULL
		OR (_payload->>'gender') NOT IN ('L', 'P')
		OR (_payload->>'position') NOT IN ('Kiper', 'Bek', 'Gelandang', 'Penyerang')
		OR (_payload->>'preferred_foot') NOT IN ('Kanan', 'Kiri', 'Keduanya')
		OR (_payload->>'ku') NOT IN ('KU-10', 'KU-12', 'KU-14', 'KU-16', 'KU-18') THEN
		RAISE EXCEPTION 'Biodata pemain tidak lengkap atau tidak valid.';
	END IF;

	BEGIN
		jersey_number := (_payload->>'jersey_number')::INTEGER;
	EXCEPTION WHEN OTHERS THEN
		RAISE EXCEPTION 'Nomor punggung harus berupa angka antara 1 dan 99.';
	END;

	IF jersey_number < 1 OR jersey_number > 99
		OR (_payload->>'birth_date')::DATE > CURRENT_DATE
		OR (_payload->>'birth_date')::DATE < DATE '1900-01-01' THEN
		RAISE EXCEPTION 'Tanggal lahir atau nomor punggung tidak valid.';
	END IF;

	SELECT count(DISTINCT document.value->>'type') INTO document_count
	FROM jsonb_array_elements(_documents) AS document(value);

	IF document_count <> 4
		OR EXISTS (
			SELECT 1
			FROM jsonb_array_elements(_documents) AS document(value)
			WHERE COALESCE(document.value->>'type', '') NOT IN ('birth_certificate', 'family_card', 'school_record', 'official_photo')
				OR COALESCE(document.value->>'storage_path', '') NOT LIKE (v_organization_id::TEXT || '/' || _request_id::TEXT || '/%')
		) THEN
		RAISE EXCEPTION 'Empat dokumen verifikasi pemain wajib diunggah ke lokasi privat organisasi.';
	END IF;

	IF EXISTS (SELECT 1 FROM public.football_ids AS identity WHERE identity.nik_hash = _nik_hash) THEN
		RAISE EXCEPTION 'Identitas dengan NIK ini sudah terdaftar.';
	END IF;

	bid_number := 'BID-SSB-' || pg_catalog.upper(pg_catalog.left(pg_catalog.replace(football_id::TEXT, '-', ''), 12));

	INSERT INTO public.football_ids (
		id, bid_number, nik_hash, nisn, birth_date, birth_place, gender,
		preferred_foot, primary_position, status
	) VALUES (
		football_id,
		bid_number,
		_nik_hash,
		_payload->>'nisn',
		(_payload->>'birth_date')::DATE,
		pg_catalog.btrim(_payload->>'birth_place'),
		_payload->>'gender',
		_payload->>'preferred_foot',
		_payload->>'position',
		'pending'
	);

	INSERT INTO public.rosters (team_id, football_id, jersey_number, position, is_active)
	VALUES (_team_id, football_id, jersey_number, _payload->>'position', true);

	INSERT INTO public.verification_requests (
		id, organization_id, football_id, request_type, status, request_payload, documents, requested_by
	) VALUES (
		_request_id, v_organization_id, football_id, 'player_verification_request', 'pending', _payload, _documents, caller_id
	);

	INSERT INTO public.audit_logs (
		actor_user_id, event_code, domain, action, subject_id, sha256_hash, payload_diff
	) VALUES (
		caller_id,
		'player_verification_request',
		'academy',
		'player_verification_request',
		_request_id::TEXT,
		_sha256_hash,
		jsonb_build_object(
			'request_id', _request_id,
			'request_type', 'player_verification_request',
			'organization_id', v_organization_id,
			'football_id', football_id,
			'bid_number', bid_number
		)
	);

	RETURN jsonb_build_object('request_id', _request_id, 'football_id', football_id, 'bid_number', bid_number);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.submit_ssb_player_registration(UUID, UUID, TEXT, JSONB, JSONB, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_ssb_player_registration(UUID, UUID, TEXT, JSONB, JSONB, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.decide_ssb_verification_request(
	_request_id UUID,
	_decision TEXT,
	_notes TEXT,
	_sha256_hash TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
	caller_id UUID := auth.uid();
	request_row public.verification_requests%ROWTYPE;
	v_reviewer_role public.app_role;
BEGIN
	IF caller_id IS NULL
		OR _decision NOT IN ('verified', 'revision', 'rejected')
		OR _sha256_hash !~ '^[0-9a-f]{64}$' THEN
		RAISE EXCEPTION 'Keputusan review tidak valid.';
	END IF;

	SELECT * INTO request_row
	FROM public.verification_requests
	WHERE id = _request_id
	FOR UPDATE;

	IF NOT FOUND OR request_row.status <> 'pending' THEN
		RAISE EXCEPTION 'Permohonan tidak ditemukan atau sudah diproses.';
	END IF;

	IF public.has_role(caller_id, 'pssi'::public.app_role) THEN
		v_reviewer_role := 'pssi'::public.app_role;
	ELSIF public.has_role(caller_id, 'apssi'::public.app_role)
		AND EXISTS (
			SELECT 1
			FROM public.organization_memberships AS reviewer_membership
			JOIN public.organizations AS reviewer_org
				ON reviewer_org.id = reviewer_membership.organization_id
			JOIN public.organizations AS applicant_org
				ON applicant_org.id = request_row.organization_id
			WHERE reviewer_membership.user_id = caller_id
				AND reviewer_membership.role = 'apssi'::public.app_role
				AND reviewer_org.province = applicant_org.province
		) THEN
		v_reviewer_role := 'apssi'::public.app_role;
	ELSE
		RAISE EXCEPTION 'Reviewer tidak memiliki assignment untuk wilayah pengajuan ini.';
	END IF;

	UPDATE public.verification_requests
	SET status = _decision::public.verification_status,
			reviewer_user_id = caller_id,
			reviewer_role = v_reviewer_role,
			review_notes = NULLIF(pg_catalog.btrim(_notes), ''),
			reviewed_at = now()
	WHERE id = _request_id;

	IF request_row.request_type = 'ssb_legal_verification_request' THEN
		UPDATE public.organizations
		SET is_verified = (_decision = 'verified')
		WHERE id = request_row.organization_id;
	ELSE
		UPDATE public.football_ids
		SET status = _decision::public.verification_status
		WHERE id = request_row.football_id;
	END IF;

	INSERT INTO public.audit_logs (
		actor_user_id, event_code, domain, action, subject_id, sha256_hash, payload_diff
	) VALUES (
		caller_id,
		'review_decision',
		request_row.request_type,
		'review_' || _decision,
		_request_id::TEXT,
		_sha256_hash,
		jsonb_build_object(
			'target_type', request_row.request_type,
			'target_id', COALESCE(request_row.football_id, request_row.organization_id),
			'organization_id', request_row.organization_id,
			'decision', _decision,
			'notes', NULLIF(pg_catalog.btrim(_notes), ''),
			'reviewer_role', v_reviewer_role,
			'decided_at', now()
		)
	);

	RETURN jsonb_build_object('success', true, 'request_id', _request_id, 'decision', _decision);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.decide_ssb_verification_request(UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.decide_ssb_verification_request(UUID, TEXT, TEXT, TEXT) TO authenticated;

COMMIT;

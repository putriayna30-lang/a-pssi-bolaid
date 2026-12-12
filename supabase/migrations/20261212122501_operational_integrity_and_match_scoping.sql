CREATE OR REPLACE FUNCTION public.submit_guardian_consent(
	p_guardianship_id UUID,
	p_title TEXT,
	p_guardian_name TEXT,
	p_medical BOOLEAN,
	p_media BOOLEAN,
	p_safeguarding BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
	v_signed_at TIMESTAMPTZ := now();
	v_evidence JSONB;
	v_evidence_hash TEXT;
BEGIN
	IF auth.uid() IS NULL OR pg_catalog.btrim(p_guardian_name) = '' OR pg_catalog.btrim(p_title) = '' THEN
		RAISE EXCEPTION 'Data persetujuan wali tidak valid.' USING ERRCODE = '22023';
	END IF;

	UPDATE public.guardianships
	SET consent_medical = p_medical,
			consent_media = p_media,
			consent_safeguarding = p_safeguarding,
			consent_signed_at = v_signed_at
	WHERE id = p_guardianship_id
		AND parent_user_id = auth.uid()
		AND status = 'active'
		AND revoked_at IS NULL;

	IF NOT FOUND THEN
		RAISE EXCEPTION 'Relasi wali tidak ditemukan atau tidak aktif.' USING ERRCODE = '42501';
	END IF;

	v_evidence := pg_catalog.jsonb_build_object(
		'title', pg_catalog.btrim(p_title),
		'guardian_name', pg_catalog.btrim(p_guardian_name),
		'medical', p_medical,
		'media', p_media,
		'safeguarding', p_safeguarding,
		'signed_at', v_signed_at
	);
	v_evidence_hash := pg_catalog.encode(extensions.digest(v_evidence::TEXT, 'sha256'), 'hex');

	INSERT INTO public.consent_audit_trail (guardianship_id, action, reason, evidence_hash)
	VALUES (p_guardianship_id, 'approved', pg_catalog.btrim(p_title), v_evidence_hash);

	RETURN pg_catalog.jsonb_build_object(
		'success', true,
		'evidence_hash', v_evidence_hash,
		'signed_at', v_signed_at
	);
END;
$$;

REVOKE ALL ON FUNCTION public.submit_guardian_consent(UUID, TEXT, TEXT, BOOLEAN, BOOLEAN, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_guardian_consent(UUID, TEXT, TEXT, BOOLEAN, BOOLEAN, BOOLEAN) TO authenticated;

CREATE OR REPLACE FUNCTION public.create_competition(
	_name TEXT,
	_age_category TEXT,
	_start_date DATE,
	_end_date DATE,
	_registration_open_at TIMESTAMPTZ,
	_registration_close_at TIMESTAMPTZ,
	_format TEXT,
	_team_capacity INT,
	_registration_fee NUMERIC,
	_half_duration_minutes INT,
	_ball_size TEXT,
	_substitution_rule TEXT,
	_primary_venue TEXT,
	_secondary_venue TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
	v_caller UUID := auth.uid();
	v_organizations UUID[];
	v_organization_id UUID;
	v_competition_id UUID := gen_random_uuid();
	v_name TEXT := pg_catalog.btrim(_name);
	v_payload JSONB;
BEGIN
	IF v_caller IS NULL OR NOT (
		public.has_role(v_caller, 'competition'::public.app_role)
		OR public.has_role(v_caller, 'pssi'::public.app_role)
		OR public.has_role(v_caller, 'admin'::public.app_role)
	) THEN
		RAISE EXCEPTION 'Role penyelenggara aktif diperlukan.' USING ERRCODE = '42501';
	END IF;

	SELECT pg_catalog.array_agg(DISTINCT om.organization_id)
	INTO v_organizations
	FROM public.organization_memberships AS om
	WHERE om.user_id = v_caller
		AND om.role IN ('competition'::public.app_role, 'pssi'::public.app_role);

	IF COALESCE(pg_catalog.cardinality(v_organizations), 0) <> 1 THEN
		RAISE EXCEPTION 'Penyelenggara harus memiliki tepat satu organisasi kompetisi yang ditetapkan.' USING ERRCODE = '42501';
	END IF;
	v_organization_id := v_organizations[1];

	IF v_name = '' OR pg_catalog.btrim(_age_category) = '' OR _start_date IS NULL OR _end_date IS NULL OR _end_date < _start_date THEN
		RAISE EXCEPTION 'Nama, kategori, dan tanggal kompetisi tidak valid.' USING ERRCODE = '22023';
	END IF;
	IF _team_capacity IS NOT NULL AND _team_capacity < 1 OR COALESCE(_registration_fee, 0) < 0 THEN
		RAISE EXCEPTION 'Kapasitas dan biaya pendaftaran tidak valid.' USING ERRCODE = '22023';
	END IF;
	IF _registration_close_at IS NOT NULL AND _registration_open_at IS NOT NULL AND _registration_close_at <= _registration_open_at THEN
		RAISE EXCEPTION 'Batas pendaftaran harus setelah tanggal pembukaan.' USING ERRCODE = '22023';
	END IF;

	INSERT INTO public.competitions (
		id, organizer_id, name, age_category, status, start_date, end_date,
		registration_status, registration_open_at, registration_close_at,
		registration_fee, format, team_capacity, half_duration_minutes, ball_size,
		substitution_rule, primary_venue, secondary_venue, is_published, version
	) VALUES (
		v_competition_id, v_organization_id, v_name, _age_category, 'draft', _start_date, _end_date,
		'draft', _registration_open_at, _registration_close_at, COALESCE(_registration_fee, 0),
		NULLIF(pg_catalog.btrim(_format), ''), _team_capacity, _half_duration_minutes,
		NULLIF(pg_catalog.btrim(_ball_size), ''), NULLIF(pg_catalog.btrim(_substitution_rule), ''),
		NULLIF(pg_catalog.btrim(_primary_venue), ''), NULLIF(pg_catalog.btrim(_secondary_venue), ''), false, 1
	);

	v_payload := pg_catalog.jsonb_build_object(
		'competition_id', v_competition_id,
		'name', v_name,
		'organizer_id', v_organization_id,
		'status', 'draft'
	);
	INSERT INTO public.audit_logs (actor_user_id, event_code, domain, action, subject_id, sha256_hash, payload_diff)
	VALUES (
		v_caller, 'COMPETITION_DRAFT_CREATED', 'competition', 'CREATE_COMPETITION_DRAFT', v_competition_id::TEXT,
		pg_catalog.encode(extensions.digest(v_payload::TEXT, 'sha256'), 'hex'), v_payload
	);
	RETURN v_payload;
END;
$$;

REVOKE ALL ON FUNCTION public.create_competition(TEXT, TEXT, DATE, DATE, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, INT, NUMERIC, INT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_competition(TEXT, TEXT, DATE, DATE, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, INT, NUMERIC, INT, TEXT, TEXT, TEXT, TEXT) TO authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.competitions FROM authenticated;

DROP POLICY IF EXISTS "Read sanctioned competitions" ON public.competitions;
CREATE POLICY "Read published competitions" ON public.competitions
	FOR SELECT TO anon, authenticated USING (is_published IS TRUE);
CREATE POLICY "Reviewers read unpublished competitions" ON public.competitions
	FOR SELECT TO authenticated
	USING (
		is_published IS FALSE
		AND (
			public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
			OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
		)
	);

CREATE OR REPLACE FUNCTION public.review_competition(
	p_competition_id UUID,
	p_decision TEXT,
	p_notes TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
	v_caller UUID := auth.uid();
	v_competition public.competitions%ROWTYPE;
	v_payload JSONB;
BEGIN
	IF v_caller IS NULL OR NOT (
		public.has_role(v_caller, 'admin'::public.app_role)
		OR public.has_role(v_caller, 'pssi'::public.app_role)
	) THEN
		RAISE EXCEPTION 'Role reviewer PSSI atau admin diperlukan.' USING ERRCODE = '42501';
	END IF;
	IF p_decision NOT IN ('approved', 'revision', 'rejected') THEN
		RAISE EXCEPTION 'Keputusan review tidak valid.' USING ERRCODE = '22023';
	END IF;

	SELECT * INTO v_competition
	FROM public.competitions
	WHERE id = p_competition_id
	FOR UPDATE;
	IF NOT FOUND OR v_competition.is_published OR v_competition.status <> 'draft' THEN
		RAISE EXCEPTION 'Draf kompetisi tidak ditemukan atau sudah diproses.' USING ERRCODE = 'P0002';
	END IF;

	UPDATE public.competitions
	SET status = CASE WHEN p_decision = 'approved' THEN 'Berlangsung' WHEN p_decision = 'rejected' THEN 'cancelled' ELSE 'draft' END,
			registration_status = CASE WHEN p_decision = 'approved' THEN 'open' WHEN p_decision = 'rejected' THEN 'cancelled' ELSE 'draft' END,
			is_published = (p_decision = 'approved'),
			published_at = CASE WHEN p_decision = 'approved' THEN now() ELSE NULL END,
			reviewed_by = v_caller,
			reviewed_at = now(),
			review_notes = NULLIF(pg_catalog.btrim(p_notes), ''),
			version = version + 1
	WHERE id = p_competition_id;

	v_payload := pg_catalog.jsonb_build_object(
		'competition_id', p_competition_id,
		'decision', p_decision,
		'is_published', p_decision = 'approved',
		'notes', NULLIF(pg_catalog.btrim(p_notes), '')
	);
	INSERT INTO public.audit_logs (actor_user_id, event_code, domain, action, subject_id, sha256_hash, payload_diff)
	VALUES (
		v_caller, 'COMPETITION_REVIEWED', 'competition', 'REVIEW_COMPETITION', p_competition_id::TEXT,
		pg_catalog.encode(extensions.digest(v_payload::TEXT, 'sha256'), 'hex'), v_payload
	);
	RETURN v_payload;
END;
$$;

REVOKE ALL ON FUNCTION public.review_competition(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_competition(UUID, TEXT, TEXT) TO authenticated;

ALTER TABLE public.matches
	ADD COLUMN IF NOT EXISTS venue_latitude DOUBLE PRECISION,
	ADD COLUMN IF NOT EXISTS venue_longitude DOUBLE PRECISION;
DO $$ BEGIN
	ALTER TABLE public.matches ADD CONSTRAINT matches_venue_coordinates_valid
		CHECK (
			(venue_latitude IS NULL AND venue_longitude IS NULL)
			OR (venue_latitude BETWEEN -90 AND 90 AND venue_longitude BETWEEN -180 AND 180)
		);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE OR REPLACE FUNCTION public.record_match_incident(
	p_match_id UUID,
	p_team_id UUID,
	p_minute INT,
	p_incident_type TEXT,
	p_player_name TEXT,
	p_notes TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
	v_caller UUID := auth.uid();
	v_match public.matches%ROWTYPE;
	v_organizer_id UUID;
	v_incident_id UUID;
BEGIN
	IF v_caller IS NULL THEN
		RAISE EXCEPTION 'Autentikasi diperlukan.' USING ERRCODE = '42501';
	END IF;
	SELECT m.*, c.organizer_id INTO v_match, v_organizer_id
	FROM public.matches AS m
	JOIN public.competitions AS c ON c.id = m.competition_id
	WHERE m.id = p_match_id
	FOR UPDATE OF m;
	IF NOT FOUND THEN RAISE EXCEPTION 'Pertandingan tidak ditemukan.' USING ERRCODE = 'P0002'; END IF;
	IF NOT (
		public.has_role(v_caller, 'admin'::public.app_role)
		OR EXISTS (
			SELECT 1 FROM public.organization_memberships AS om
			WHERE om.user_id = v_caller
				AND om.organization_id = v_organizer_id
				AND om.role = 'competition'::public.app_role
		)
	) THEN
		RAISE EXCEPTION 'Akun tidak berwenang mengelola pertandingan ini.' USING ERRCODE = '42501';
	END IF;
	IF p_team_id NOT IN (v_match.home_team_id, v_match.away_team_id)
		 OR p_minute NOT BETWEEN 0 AND 150
		 OR p_incident_type NOT IN ('goal', 'yellow', 'red', 'sub')
		 OR pg_catalog.btrim(p_player_name) = '' THEN
		RAISE EXCEPTION 'Data insiden pertandingan tidak valid.' USING ERRCODE = '22023';
	END IF;

	INSERT INTO public.match_incidents (match_id, team_id, minute, incident_type, player_name, notes)
	VALUES (p_match_id, p_team_id, p_minute, p_incident_type, pg_catalog.btrim(p_player_name), NULLIF(pg_catalog.btrim(p_notes), ''))
	RETURNING id INTO v_incident_id;

	IF p_incident_type = 'goal' THEN
		UPDATE public.matches
		SET home_score = COALESCE(home_score, 0) + CASE WHEN home_team_id = p_team_id THEN 1 ELSE 0 END,
				away_score = COALESCE(away_score, 0) + CASE WHEN away_team_id = p_team_id THEN 1 ELSE 0 END
		WHERE id = p_match_id
		RETURNING * INTO v_match;
	END IF;

	RETURN pg_catalog.jsonb_build_object(
		'incident_id', v_incident_id,
		'match_id', p_match_id,
		'home_score', v_match.home_score,
		'away_score', v_match.away_score
	);
END;
$$;

REVOKE ALL ON FUNCTION public.record_match_incident(UUID, UUID, INT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_match_incident(UUID, UUID, INT, TEXT, TEXT, TEXT) TO authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.match_incidents FROM authenticated;
CREATE INDEX IF NOT EXISTS match_incidents_match_created_at_idx ON public.match_incidents(match_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.check_in_referee_appointment(
	p_appointment_id UUID,
	p_latitude DOUBLE PRECISION,
	p_longitude DOUBLE PRECISION,
	p_accuracy_m DOUBLE PRECISION
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
	v_caller UUID := auth.uid();
	v_match RECORD;
	v_distance DOUBLE PRECISION;
	v_checked_in_at TIMESTAMPTZ := now();
BEGIN
	IF v_caller IS NULL OR p_latitude NOT BETWEEN -90 AND 90 OR p_longitude NOT BETWEEN -180 AND 180
		 OR p_accuracy_m < 0 OR p_accuracy_m > 1000 THEN
		RAISE EXCEPTION 'Koordinat check-in tidak valid.' USING ERRCODE = '22023';
	END IF;

	SELECT a.id, a.status, a.referee_user_id, m.venue_latitude, m.venue_longitude
	INTO v_match
	FROM public.referee_appointments AS a
	JOIN public.matches AS m ON m.id = a.match_id
	WHERE a.id = p_appointment_id
	FOR UPDATE OF a;
	IF NOT FOUND OR v_match.referee_user_id <> v_caller OR v_match.status <> 'accepted'
		 OR v_match.venue_latitude IS NULL OR v_match.venue_longitude IS NULL THEN
		RAISE EXCEPTION 'Penugasan tidak aktif, tidak dimiliki pengguna, atau venue belum memiliki koordinat.' USING ERRCODE = '42501';
	END IF;

	v_distance := 6371000 * 2 * pg_catalog.asin(pg_catalog.sqrt(
		pg_catalog.sin(pg_catalog.radians(p_latitude - v_match.venue_latitude) / 2) ^ 2
		+ pg_catalog.cos(pg_catalog.radians(v_match.venue_latitude)) * pg_catalog.cos(pg_catalog.radians(p_latitude))
			* pg_catalog.sin(pg_catalog.radians(p_longitude - v_match.venue_longitude) / 2) ^ 2
	));
	IF v_distance > 50 THEN
		RAISE EXCEPTION 'Check-in berada di luar radius venue.' USING ERRCODE = '22023';
	END IF;

	UPDATE public.referee_appointments
	SET checked_in_at = v_checked_in_at,
			checked_in_latitude = p_latitude,
			checked_in_longitude = p_longitude,
			checked_in_accuracy_m = p_accuracy_m
	WHERE id = p_appointment_id;

	RETURN pg_catalog.jsonb_build_object('checked_in_at', v_checked_in_at, 'distance_m', v_distance);
END;
$$;

REVOKE ALL ON FUNCTION public.check_in_referee_appointment(UUID, DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_in_referee_appointment(UUID, DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION) TO authenticated;

DROP POLICY IF EXISTS "Match operators receive scoped broadcast" ON realtime.messages;
CREATE POLICY "Match operators receive scoped broadcast" ON realtime.messages
	FOR SELECT TO authenticated
	USING (
		extension = 'broadcast'
		AND EXISTS (
			SELECT 1
			FROM public.matches AS m
			JOIN public.competitions AS c ON c.id = m.competition_id
			WHERE (SELECT realtime.topic()) = 'match-live:' || m.id::TEXT
				AND (
					public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
					OR public.has_role((SELECT auth.uid()), 'pssi'::public.app_role)
					OR EXISTS (
						SELECT 1 FROM public.organization_memberships AS om
						WHERE om.user_id = (SELECT auth.uid())
							AND om.organization_id = c.organizer_id
							AND om.role = 'competition'::public.app_role
					)
					OR EXISTS (
						SELECT 1 FROM public.referee_appointments AS ra
						WHERE ra.match_id = m.id AND ra.referee_user_id = (SELECT auth.uid())
					)
				)
		)
	);
DROP POLICY IF EXISTS "Match operators send scoped broadcast" ON realtime.messages;
CREATE POLICY "Match operators send scoped broadcast" ON realtime.messages
	FOR INSERT TO authenticated
	WITH CHECK (
		extension = 'broadcast'
		AND EXISTS (
			SELECT 1
			FROM public.matches AS m
			JOIN public.competitions AS c ON c.id = m.competition_id
			WHERE (SELECT realtime.topic()) = 'match-live:' || m.id::TEXT
				AND (
					public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
					OR EXISTS (
						SELECT 1 FROM public.organization_memberships AS om
						WHERE om.user_id = (SELECT auth.uid())
							AND om.organization_id = c.organizer_id
							AND om.role = 'competition'::public.app_role
					)
				)
		)
	);

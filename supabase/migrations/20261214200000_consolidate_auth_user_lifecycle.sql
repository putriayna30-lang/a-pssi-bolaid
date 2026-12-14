-- One trigger owns auth.users account initialization.
-- Signup may assign only player or parent; staff roles require operator grant.

DROP TRIGGER IF EXISTS initialize_boladid_account ON auth.users;
DROP TRIGGER IF EXISTS a_pssi_on_auth_user_created ON auth.users;

CREATE OR REPLACE FUNCTION boladid_private.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
	v_registration_role text;
	v_nik_hash text;
	v_birth_date date;
BEGIN
	INSERT INTO public.profiles (user_id, full_name, email, phone)
	VALUES (
		NEW.id,
		COALESCE(NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'full_name'), ''), 'Pengguna'),
		NEW.email,
		NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'phone'), '')
	)
	ON CONFLICT (user_id) DO NOTHING;

	v_registration_role := NEW.raw_user_meta_data ->> 'registration_role';

	IF v_registration_role IN ('player', 'parent') THEN
		INSERT INTO public.user_roles (user_id, role, is_active)
		VALUES (
			NEW.id,
			v_registration_role::public.app_role,
			true
		)
		ON CONFLICT (user_id, role) DO NOTHING;
	END IF;

	IF v_registration_role = 'player' THEN
		v_nik_hash := NEW.raw_user_meta_data ->> 'nik_hash';

		IF v_nik_hash ~ '^[a-f0-9]{64}$'
			AND NEW.raw_user_meta_data ->> 'birth_date' ~ '^\d{4}-\d{2}-\d{2}$'
		THEN
			v_birth_date := (NEW.raw_user_meta_data ->> 'birth_date')::date;

			IF v_birth_date >= DATE '1900-01-01'
				AND v_birth_date <= CURRENT_DATE
				AND length(BTRIM(COALESCE(NEW.raw_user_meta_data ->> 'birth_place', ''))) BETWEEN 1 AND 200
				AND NEW.raw_user_meta_data ->> 'gender' IN ('L', 'P')
			THEN
				INSERT INTO public.football_ids (
					user_id, bid_number, nik_hash, nisn, birth_date, birth_place, gender, status
				)
				VALUES (
					NEW.id,
					'BID-' || upper(replace(gen_random_uuid()::text, '-', '')),
					v_nik_hash,
					NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'nisn'), ''),
					v_birth_date,
					BTRIM(NEW.raw_user_meta_data ->> 'birth_place'),
					NEW.raw_user_meta_data ->> 'gender',
					'pending'
				)
				ON CONFLICT (user_id) DO NOTHING;
			END IF;
		END IF;
	END IF;

	RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION boladid_private.handle_new_auth_user() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER a_pssi_on_auth_user_created
	AFTER INSERT ON auth.users
	FOR EACH ROW EXECUTE FUNCTION boladid_private.handle_new_auth_user();

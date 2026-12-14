BEGIN;

-- Exercise the public signup trigger and self-role policies.
-- Run this against a disposable Supabase/Postgres test database only.

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
	('b0000000-0000-0000-0000-000000000001', 'player@test.invalid', '{"full_name":"Player Test","registration_role":"player"}'::jsonb),
	('b0000000-0000-0000-0000-000000000002', 'parent@test.invalid', '{"full_name":"Parent Test","registration_role":"parent"}'::jsonb),
	('b0000000-0000-0000-0000-000000000003', 'coach@test.invalid', '{"full_name":"Coach Test","registration_role":"coach"}'::jsonb),
	('b0000000-0000-0000-0000-000000000004', 'academy@test.invalid', '{"full_name":"Academy Test","registration_role":"academy"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
	IF NOT EXISTS (
		SELECT 1 FROM public.user_roles
		WHERE user_id = 'b0000000-0000-0000-0000-000000000001'
		AND role = 'player'::public.app_role
		AND is_active
	) THEN
		RAISE EXCEPTION 'Player signup did not receive player role';
	END IF;

	IF NOT EXISTS (
		SELECT 1 FROM public.user_roles
		WHERE user_id = 'b0000000-0000-0000-0000-000000000002'
		AND role = 'parent'::public.app_role
		AND is_active
	) THEN
		RAISE EXCEPTION 'Parent signup did not receive parent role';
	END IF;

	IF EXISTS (
		SELECT 1 FROM public.user_roles
		WHERE user_id IN (
			'b0000000-0000-0000-0000-000000000003',
			'b0000000-0000-0000-0000-000000000004'
		)
	) THEN
		RAISE EXCEPTION 'Staff signup self-assigned an active role';
	END IF;
END $$;

ROLLBACK;

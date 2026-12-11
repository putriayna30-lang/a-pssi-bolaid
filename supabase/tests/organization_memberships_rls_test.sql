BEGIN;
SELECT plan(12);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
	('a0000000-0000-0000-0000-000000000001', 'org-admin@test.invalid', '{"full_name":"Org Admin"}'::jsonb),
	('a0000000-0000-0000-0000-000000000002', 'org-owner@test.invalid', '{"full_name":"Org Owner","registration_role":"academy"}'::jsonb),
	('a0000000-0000-0000-0000-000000000003', 'org-stranger@test.invalid', '{"full_name":"Org Stranger","registration_role":"academy"}'::jsonb),
	('a0000000-0000-0000-0000-000000000004', 'org-player@test.invalid', '{"full_name":"Org Player","registration_role":"player"}'::jsonb),
	('a0000000-0000-0000-0000-000000000005', 'org-apssi@test.invalid', '{"full_name":"Org APSSI"}'::jsonb);

INSERT INTO public.user_roles (user_id, role, is_active)
VALUES
	('a0000000-0000-0000-0000-000000000001', 'admin', true),
	('a0000000-0000-0000-0000-000000000005', 'apssi', true);

INSERT INTO public.organizations (id, slug, legal_name, org_type, city, province)
VALUES
	('a0000000-0000-0000-0000-000000000011', 'org-membership-test-a', 'Test Academy A', 'ssb', 'Bandung', 'Jawa Barat'),
	('a0000000-0000-0000-0000-000000000012', 'org-membership-test-b', 'Test Academy B', 'ssb', 'Bandung', 'Jawa Barat');

INSERT INTO public.organization_memberships (user_id, organization_id, role)
VALUES ('a0000000-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-000000000011', 'apssi');

INSERT INTO public.audit_logs (actor_user_id, event_code, domain, action, subject_id, sha256_hash, payload_diff)
VALUES
	('a0000000-0000-0000-0000-000000000001', 'academy_upgrade_request', 'academy', 'academy_upgrade_request', 'request-org-a', repeat('a', 64), '{"organization_id":"a0000000-0000-0000-0000-000000000011"}'::jsonb),
	('a0000000-0000-0000-0000-000000000001', 'academy_upgrade_request', 'academy', 'academy_upgrade_request', 'request-org-b', repeat('b', 64), '{"organization_id":"a0000000-0000-0000-0000-000000000012"}'::jsonb);

SET LOCAL ROLE anon;
SELECT throws_ok(
	$$SELECT organization_id FROM public.organization_memberships$$,
	'42501',
	NULL,
	'anonymous users cannot read organization memberships'
);
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000001', true);
SELECT results_eq(
	$$SELECT role::text FROM public.user_roles WHERE user_id = 'a0000000-0000-0000-0000-000000000002'$$,
	ARRAY['academy'],
	'an admin can read active roles to assign organization memberships'
);
SELECT results_eq(
	$$INSERT INTO public.organization_memberships (user_id, organization_id, role)
		VALUES ('a0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000011', 'academy')
		RETURNING user_id::text$$,
	ARRAY['a0000000-0000-0000-0000-000000000002'],
	'an admin can assign an active organization role'
);

SELECT set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000002', true);
SELECT results_eq(
	$$SELECT role::text FROM public.organization_memberships$$,
	ARRAY['academy'],
	'a member can read their own assignment'
);

SELECT set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000003', true);
SELECT is_empty(
	$$SELECT organization_id FROM public.organization_memberships$$,
	'a user without an assignment cannot read another organization'
);
SELECT throws_ok(
	$$INSERT INTO public.organization_memberships (user_id, organization_id, role)
		VALUES ('a0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000011', 'academy')$$,
	'42501',
	NULL,
	'a user cannot assign an organization to themselves'
);

SELECT set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000001', true);
SELECT throws_ok(
	$$INSERT INTO public.organization_memberships (user_id, organization_id, role)
		VALUES ('a0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000011', 'club')$$,
	'42501',
	NULL,
	'an admin cannot assign a role the user does not hold'
);

SELECT set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000002', true);
SELECT is_empty(
	$$UPDATE public.organization_memberships
		SET organization_id = 'a0000000-0000-0000-0000-000000000012'
		RETURNING organization_id::text$$,
	'a member cannot change their organization assignment'
);

SELECT set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000001', true);
SELECT results_eq(
	$$DELETE FROM public.organization_memberships
		WHERE user_id = 'a0000000-0000-0000-0000-000000000002'
		RETURNING user_id::text$$,
	ARRAY['a0000000-0000-0000-0000-000000000002'],
	'an admin can remove an organization assignment'
);

SELECT set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000003', true);
SELECT is_empty(
	$$SELECT subject_id FROM public.audit_logs WHERE event_code = 'academy_upgrade_request'$$,
	'a user without an organization membership cannot read organization audit logs'
);

SELECT set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000005', true);
SELECT results_eq(
	$$SELECT subject_id FROM public.audit_logs WHERE event_code = 'academy_upgrade_request' ORDER BY subject_id$$,
	ARRAY['request-org-a'],
	'an APSSI member reads only its assigned organization audit log'
);
SELECT is_empty(
	$$SELECT subject_id FROM public.audit_logs WHERE payload_diff ->> 'organization_id' = 'a0000000-0000-0000-0000-000000000012'$$,
	'an APSSI member cannot read audit logs for another organization'
);

SELECT * FROM finish();
ROLLBACK;

BEGIN;
SELECT plan(14);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
  ('c1000000-0000-0000-0000-000000000001', 'loan-pssi@test.invalid', '{"full_name":"Loan PSSI"}'::jsonb),
  ('c1000000-0000-0000-0000-000000000002', 'loan-academy@test.invalid', '{"full_name":"Loan Academy"}'::jsonb);

INSERT INTO public.user_roles (user_id, role, is_active)
VALUES
  ('c1000000-0000-0000-0000-000000000001', 'pssi', true),
  ('c1000000-0000-0000-0000-000000000002', 'academy', true),
  ('c1000000-0000-0000-0000-000000000002', 'parent', true);

INSERT INTO public.guardianships (id, parent_user_id, player_id, relation_type, status)
VALUES (
  'c1000000-0000-0000-0000-000000000061',
  'c1000000-0000-0000-0000-000000000002',
  'c1000000-0000-0000-0000-000000000021',
  'wali', 'active'
);

INSERT INTO public.organizations (id, slug, legal_name, org_type, city, province)
VALUES
  ('c1000000-0000-0000-0000-000000000011', 'loan-source-org', 'Loan Source Academy', 'academy', 'Bandung', 'Jawa Barat'),
  ('c1000000-0000-0000-0000-000000000012', 'loan-target-org', 'Loan Target Academy', 'academy', 'Cimahi', 'Jawa Barat');

INSERT INTO public.organization_memberships (user_id, organization_id, role)
VALUES
  ('c1000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000011', 'pssi'),
  ('c1000000-0000-0000-0000-000000000002', 'c1000000-0000-0000-0000-000000000011', 'academy');

INSERT INTO public.football_ids (id, bid_number, nik_hash, birth_date, birth_place, gender, status)
VALUES
  ('c1000000-0000-0000-0000-000000000021', 'BID-LOAN-LIFECYCLE', repeat('c', 64), '2012-01-01', 'Bandung', 'L', 'verified');

INSERT INTO public.teams (id, organization_id, name, age_category)
VALUES
  ('c1000000-0000-0000-0000-000000000031', 'c1000000-0000-0000-0000-000000000011', 'Loan Source Team', 'KU-15');

INSERT INTO public.rosters (id, team_id, football_id, jersey_number, position, is_active, roster_status)
VALUES
  ('c1000000-0000-0000-0000-000000000041', 'c1000000-0000-0000-0000-000000000031', 'c1000000-0000-0000-0000-000000000021', 10, 'Forward', true, 'permanent');

INSERT INTO public.player_loans (
  id, football_id, lending_organization_id, borrowing_organization_id,
  start_date, end_date, loan_type, recall_clause_allowed, status
) VALUES
  ('c1000000-0000-0000-0000-000000000051', 'c1000000-0000-0000-0000-000000000021', 'c1000000-0000-0000-0000-000000000011', 'c1000000-0000-0000-0000-000000000012', CURRENT_DATE, CURRENT_DATE + 30, 'seasonal', true, 'pending_asprov'),
  ('c1000000-0000-0000-0000-000000000052', 'c1000000-0000-0000-0000-000000000021', 'c1000000-0000-0000-0000-000000000011', 'c1000000-0000-0000-0000-000000000012', CURRENT_DATE, CURRENT_DATE + 30, 'tournament_period', true, 'pending_guardian');

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'c1000000-0000-0000-0000-000000000002', true);
SELECT throws_ok(
  $$SELECT public.reject_player_loan('c1000000-0000-0000-0000-000000000052', 'Dokumen tidak lengkap')$$,
  '42501', NULL,
  'academy role cannot reject a loan because rejection is federation-only'
);

SELECT lives_ok(
  $$SELECT public.submit_player_loan_guardian_consent('c1000000-0000-0000-0000-000000000052', 'Guardian consent diberikan')$$,
  'active guardian can move a pending guardian loan to pending_asprov'
);
SELECT results_eq(
  $$SELECT status FROM public.player_loans WHERE id = 'c1000000-0000-0000-0000-000000000052'$$,
  ARRAY['pending_asprov'],
  'guardian consent transitions the loan to pending_asprov'
);

SELECT throws_ok(
  $$UPDATE public.player_loans SET status = 'approved' WHERE id = 'c1000000-0000-0000-0000-000000000052'$$,
  '42501', NULL,
  'direct status update is denied without an lifecycle RPC'
);

SELECT set_config('request.jwt.claim.sub', 'c1000000-0000-0000-0000-000000000001', true);
SELECT lives_ok(
  $$SELECT public.approve_player_loan('c1000000-0000-0000-0000-000000000051')$$,
  'PSSI reviewer can approve a pending loan'
);
SELECT results_eq(
  $$SELECT status FROM public.player_loans WHERE id = 'c1000000-0000-0000-0000-000000000051'$$,
  ARRAY['approved'],
  'approval transitions the loan to approved'
);
SELECT results_eq(
  $$SELECT is_active::text || ':' || roster_status FROM public.rosters r JOIN public.teams t ON t.id = r.team_id WHERE r.football_id = 'c1000000-0000-0000-0000-000000000021' AND t.organization_id = 'c1000000-0000-0000-0000-000000000011'$$,
  ARRAY['false:loaned_out'],
  'approval marks the source roster loaned out'
);
SELECT results_eq(
  $$SELECT is_active::text || ':' || roster_status FROM public.rosters r JOIN public.teams t ON t.id = r.team_id WHERE r.football_id = 'c1000000-0000-0000-0000-000000000021' AND t.organization_id = 'c1000000-0000-0000-0000-000000000012'$$,
  ARRAY['true:loaned_in'],
  'approval creates or activates the target loaned-in roster'
);
SELECT lives_ok(
  $$SELECT public.complete_player_loan('c1000000-0000-0000-0000-000000000051')$$,
  'PSSI reviewer can complete an approved loan'
);
SELECT results_eq(
  $$SELECT status FROM public.player_loans WHERE id = 'c1000000-0000-0000-0000-000000000051'$$,
  ARRAY['completed'],
  'completion transitions the loan to completed'
);
SELECT results_eq(
  $$SELECT count(*)::text FROM public.rosters r WHERE r.football_id = 'c1000000-0000-0000-0000-000000000021' AND r.loan_id IS NULL AND r.is_active = true AND r.roster_status = 'permanent'$$,
  ARRAY['1'],
  'completion restores exactly one permanent active roster'
);
SELECT lives_ok(
  $$SELECT public.reject_player_loan('c1000000-0000-0000-0000-000000000052', 'Dokumen guardian belum lengkap')$$,
  'PSSI reviewer can reject a pending loan with a reason'
);
SELECT results_eq(
  $$SELECT status || ':' || coalesce(notes, '') FROM public.player_loans WHERE id = 'c1000000-0000-0000-0000-000000000052'$$,
  ARRAY['rejected:Dokumen guardian belum lengkap'],
  'rejection stores status and reason'
);
SELECT results_eq(
  $$SELECT count(*)::text FROM public.audit_logs WHERE subject_id = 'c1000000-0000-0000-0000-000000000051' AND event_code IN ('PLAYER_LOAN_APPROVED', 'PLAYER_LOAN_COMPLETED')$$,
  ARRAY['2'],
  'approval and completion each produce audit events'
);
RESET ROLE;

SELECT * FROM finish(true);
ROLLBACK;

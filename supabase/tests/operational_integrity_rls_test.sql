BEGIN;
SELECT plan(20);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
  ('b1000000-0000-0000-0000-000000000001', 'competition-owner@test.invalid', '{"full_name":"Competition Owner"}'::jsonb),
  ('b1000000-0000-0000-0000-000000000002', 'competition-outsider@test.invalid', '{"full_name":"Competition Outsider"}'::jsonb),
  ('b1000000-0000-0000-0000-000000000003', 'pssi-reviewer@test.invalid', '{"full_name":"PSSI Reviewer"}'::jsonb),
  ('b1000000-0000-0000-0000-000000000004', 'parent@test.invalid', '{"full_name":"Parent"}'::jsonb),
  ('b1000000-0000-0000-0000-000000000005', 'scout@test.invalid', '{"full_name":"Scout"}'::jsonb),
  ('b1000000-0000-0000-0000-000000000006', 'ordinary-user@test.invalid', '{"full_name":"Ordinary User"}'::jsonb),
  ('b1000000-0000-0000-0000-000000000007', 'referee@test.invalid', '{"full_name":"Referee"}'::jsonb),
  ('b1000000-0000-0000-0000-000000000008', 'other-referee@test.invalid', '{"full_name":"Other Referee"}'::jsonb);

INSERT INTO public.user_roles (user_id, role, is_active)
VALUES
  ('b1000000-0000-0000-0000-000000000001', 'competition', true),
  ('b1000000-0000-0000-0000-000000000002', 'competition', true),
  ('b1000000-0000-0000-0000-000000000003', 'pssi', true),
  ('b1000000-0000-0000-0000-000000000004', 'parent', true),
  ('b1000000-0000-0000-0000-000000000005', 'scout', true),
  ('b1000000-0000-0000-0000-000000000007', 'referee', true),
  ('b1000000-0000-0000-0000-000000000008', 'referee', true);

INSERT INTO public.organizations (id, slug, legal_name, org_type, city, province)
VALUES
  ('b1000000-0000-0000-0000-000000000011', 'integrity-owner-org', 'Integrity Owner Org', 'ssb', 'Bandung', 'Jawa Barat'),
  ('b1000000-0000-0000-0000-000000000012', 'integrity-other-org', 'Integrity Other Org', 'ssb', 'Cimahi', 'Jawa Barat');

INSERT INTO public.organization_memberships (user_id, organization_id, role)
VALUES
  ('b1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000011', 'competition'),
  ('b1000000-0000-0000-0000-000000000003', 'b1000000-0000-0000-0000-000000000011', 'pssi');

INSERT INTO public.football_ids (id, user_id, bid_number, nik_hash, birth_date, birth_place, gender, status)
VALUES
  ('b1000000-0000-0000-0000-000000000021', NULL, 'BID-PARENT-CHILD-1', repeat('1', 64), '2012-01-01', 'Bandung', 'L', 'verified'),
  ('b1000000-0000-0000-0000-000000000022', NULL, 'BID-PARENT-CHILD-2', repeat('2', 64), '2013-01-01', 'Bandung', 'P', 'verified'),
  ('b1000000-0000-0000-0000-000000000023', NULL, 'BID-SCOUT-TARGET', repeat('3', 64), '2011-01-01', 'Bandung', 'L', 'verified');

INSERT INTO public.guardianships (id, parent_user_id, player_id, relation_type, status)
VALUES
  ('b1000000-0000-0000-0000-000000000031', 'b1000000-0000-0000-0000-000000000004', 'b1000000-0000-0000-0000-000000000021', 'wali', 'active'),
  ('b1000000-0000-0000-0000-000000000032', 'b1000000-0000-0000-0000-000000000004', 'b1000000-0000-0000-0000-000000000022', 'wali', 'active'),
  ('b1000000-0000-0000-0000-000000000033', 'b1000000-0000-0000-0000-000000000004', 'b1000000-0000-0000-0000-000000000023', 'wali', 'active');

INSERT INTO public.teams (id, organization_id, name, age_category)
VALUES
  ('b1000000-0000-0000-0000-000000000041', 'b1000000-0000-0000-0000-000000000011', 'Owner Home', 'KU-15'),
  ('b1000000-0000-0000-0000-000000000042', 'b1000000-0000-0000-0000-000000000011', 'Owner Away', 'KU-15'),
  ('b1000000-0000-0000-0000-000000000043', 'b1000000-0000-0000-0000-000000000012', 'Outsider Team', 'KU-15');

INSERT INTO public.competitions (
  id, organizer_id, name, age_category, status, start_date, end_date,
  registration_status, is_published, registration_fee
)
VALUES (
  'b1000000-0000-0000-0000-000000000051', 'b1000000-0000-0000-0000-000000000011',
  'Integrity Match Competition', 'KU-15', 'Berlangsung', CURRENT_DATE, CURRENT_DATE + 1,
  'open', true, 0
);

INSERT INTO public.matches (
  id, competition_id, home_team_id, away_team_id, venue, match_date,
  home_score, away_score, status, venue_latitude, venue_longitude
)
VALUES (
  'b1000000-0000-0000-0000-000000000061', 'b1000000-0000-0000-0000-000000000051',
  'b1000000-0000-0000-0000-000000000041', 'b1000000-0000-0000-0000-000000000042',
  'Lapangan Uji', now(), 0, 0, 'Berlangsung', -6.9147, 107.6782
);

INSERT INTO public.referee_appointments (id, match_id, referee_user_id, letter_number, status)
VALUES ('b1000000-0000-0000-0000-000000000071', 'b1000000-0000-0000-0000-000000000061', 'b1000000-0000-0000-0000-000000000007', 'ST-TEST-1', 'accepted');

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'b1000000-0000-0000-0000-000000000001', true);
SELECT lives_ok(
  $$SELECT public.create_competition('Owned Draft', 'KU-15', CURRENT_DATE + 10, CURRENT_DATE + 20, NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL)$$,
  'competition owner can create a draft'
);
SELECT throws_ok(
  $$SELECT public.create_competition('No Owner', 'KU-15', CURRENT_DATE + 10, CURRENT_DATE + 20, NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL)$$,
  '42501', NULL,
  'competition role without an organization cannot create a draft'
);
RESET ROLE;

SELECT results_eq(
  $$SELECT organizer_id::text || ':' || status || ':' || is_published::text FROM public.competitions WHERE name = 'Owned Draft'$$,
  ARRAY['b1000000-0000-0000-0000-000000000011:draft:false'],
  'new competition belongs to its assigned organization and remains unpublished'
);

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'b1000000-0000-0000-0000-000000000003', true);
SELECT results_eq(
  $$SELECT count(*)::text FROM public.competitions WHERE name = 'Owned Draft' AND is_published IS FALSE$$,
  ARRAY['1'],
  'PSSI reviewer can read unpublished drafts'
);
SELECT lives_ok(
  $$SELECT public.review_competition((SELECT id FROM public.competitions WHERE name = 'Owned Draft'), 'approved', 'Dokumen lengkap')$$,
  'PSSI reviewer can approve and publish a draft'
);
RESET ROLE;
SELECT results_eq(
  $$SELECT registration_status || ':' || is_published::text FROM public.competitions WHERE name = 'Owned Draft'$$,
  ARRAY['open:true'],
  'approval opens registration and publishes the competition'
);

INSERT INTO public.competitions (
  id, organizer_id, name, age_category, status, start_date, end_date,
  registration_status, is_published, registration_fee
)
VALUES (
  'b1000000-0000-0000-0000-000000000052', 'b1000000-0000-0000-0000-000000000011',
  'Hidden Draft', 'KU-15', 'draft', CURRENT_DATE + 10, CURRENT_DATE + 20,
  'draft', false, 0
);
SET LOCAL ROLE anon;
SELECT is_empty(
  $$SELECT id FROM public.competitions WHERE name = 'Hidden Draft'$$,
  'anonymous users cannot read unpublished drafts'
);
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'b1000000-0000-0000-0000-000000000001', true);
SELECT lives_ok(
  $$SELECT public.record_match_incident('b1000000-0000-0000-0000-000000000061', 'b1000000-0000-0000-0000-000000000041', 12, 'goal', 'Pemain Uji', 'Gol')$$,
  'competition member can record an incident for an assigned match'
);
SELECT throws_ok(
  $$SELECT public.record_match_incident('b1000000-0000-0000-0000-000000000061', 'b1000000-0000-0000-0000-000000000043', 13, 'goal', 'Pemain Uji', 'Tim bukan peserta')$$,
  '22023', NULL,
  'competition member cannot record an incident for an unrelated team'
);
SELECT set_config('request.jwt.claim.sub', 'b1000000-0000-0000-0000-000000000002', true);
SELECT throws_ok(
  $$SELECT public.record_match_incident('b1000000-0000-0000-0000-000000000061', 'b1000000-0000-0000-0000-000000000041', 14, 'goal', 'Pemain Uji', 'Tanpa membership')$$,
  '42501', NULL,
  'competition role without matching organization membership cannot mutate a match'
);
RESET ROLE;
SELECT results_eq(
  $$SELECT home_score::text || ':' || away_score::text FROM public.matches WHERE id = 'b1000000-0000-0000-0000-000000000061'$$,
  ARRAY['1:0'],
  'incident insertion and score update commit together'
);

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'b1000000-0000-0000-0000-000000000004', true);
SELECT lives_ok(
  $$SELECT public.submit_guardian_consent('b1000000-0000-0000-0000-000000000032', 'Consent child two', 'Parent Test', true, true, true)$$,
  'parent can consent to the specifically selected active guardianship'
);
SELECT results_eq(
  $$SELECT id::text || ':' || consent_medical::text FROM public.guardianships WHERE parent_user_id = 'b1000000-0000-0000-0000-000000000004' ORDER BY id$$,
  ARRAY[
    'b1000000-0000-0000-0000-000000000031:false',
    'b1000000-0000-0000-0000-000000000032:true',
    'b1000000-0000-0000-0000-000000000033:false'
  ],
  'consent only changes the selected child'
);
SELECT results_eq(
  $$SELECT guardianship_id::text FROM public.consent_audit_trail WHERE guardianship_id = 'b1000000-0000-0000-0000-000000000032'$$,
  ARRAY['b1000000-0000-0000-0000-000000000032'],
  'consent audit references the selected child'
);
RESET ROLE;

CREATE FUNCTION public.test_fail_consent_audit_insert()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NEW.reason = 'FORCE_ATOMIC_ROLLBACK' THEN
    RAISE EXCEPTION 'forced audit insert failure' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER test_fail_consent_audit_insert
  BEFORE INSERT ON public.consent_audit_trail
  FOR EACH ROW EXECUTE FUNCTION public.test_fail_consent_audit_insert();
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'b1000000-0000-0000-0000-000000000004', true);
SELECT throws_ok(
  $$SELECT public.submit_guardian_consent('b1000000-0000-0000-0000-000000000033', 'FORCE_ATOMIC_ROLLBACK', 'Parent Test', true, true, true)$$,
  'P0001', 'forced audit insert failure',
  'audit failure aborts the consent mutation'
);
RESET ROLE;
DROP TRIGGER test_fail_consent_audit_insert ON public.consent_audit_trail;
DROP FUNCTION public.test_fail_consent_audit_insert();
SELECT results_eq(
  $$SELECT consent_medical::text || ':' || (consent_signed_at IS NULL)::text FROM public.guardianships WHERE id = 'b1000000-0000-0000-0000-000000000033'$$,
  ARRAY['false:true'],
  'failed audit leaves the selected guardianship unchanged'
);

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'b1000000-0000-0000-0000-000000000005', true);
SELECT lives_ok(
  $$INSERT INTO public.scout_observations (scout_user_id, athlete_football_id, observed_at, minutes_observed, pillars, status)
    VALUES ('b1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000023', CURRENT_DATE, 30,
      '{"teknik":70,"taktik":70,"fisik":70,"kecepatan":70,"mental":70}'::jsonb, 'draft')$$,
  'scout can create their own observation'
);
SELECT set_config('request.jwt.claim.sub', 'b1000000-0000-0000-0000-000000000006', true);
SELECT throws_ok(
  $$INSERT INTO public.scout_observations (scout_user_id, athlete_football_id, observed_at, minutes_observed, pillars, status)
    VALUES ('b1000000-0000-0000-0000-000000000006', 'b1000000-0000-0000-0000-000000000023', CURRENT_DATE, 30,
      '{"teknik":70,"taktik":70,"fisik":70,"kecepatan":70,"mental":70}'::jsonb, 'draft')$$,
  '42501', NULL,
  'ordinary user cannot create a scout observation'
);
SELECT set_config('request.jwt.claim.sub', 'b1000000-0000-0000-0000-000000000007', true);
SELECT lives_ok(
  $$SELECT public.check_in_referee_appointment('b1000000-0000-0000-0000-000000000071', -6.9147, 107.6782, 8)$$,
  'assigned referee can check in within the venue radius'
);
SELECT set_config('request.jwt.claim.sub', 'b1000000-0000-0000-0000-000000000008', true);
SELECT throws_ok(
  $$SELECT public.check_in_referee_appointment('b1000000-0000-0000-0000-000000000071', -6.9147, 107.6782, 8)$$,
  '42501', NULL,
  'another referee cannot check in for this appointment'
);

SELECT * FROM finish();
ROLLBACK;
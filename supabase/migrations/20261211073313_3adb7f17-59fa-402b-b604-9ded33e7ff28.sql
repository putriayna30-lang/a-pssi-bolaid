-- A-PSSI BoladID: Comprehensive Test Suite Seeds (Smoke, E2E, B2B, Stress)

-- 1. B2B: Organisasi federasi (yang lain sudah ada, diselaraskan per slug)
INSERT INTO public.organizations (id, slug, legal_name, org_type, accreditation_star, city, province, is_verified)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'pssi-pusat', 'Persatuan Sepakbola Seluruh Indonesia', 'federation', 5, 'Jakarta Pusat', 'DKI Jakarta', true)
ON CONFLICT (slug) DO NOTHING;

-- 2. B2B: Invoices
INSERT INTO public.invoices (id, organization_id, user_id, title, category, amount, status, due_date, paid_at, receipt_number)
SELECT seed.id, seed.org, u.id, seed.title, seed.cat::public.invoice_category, seed.amount, seed.st::public.invoice_status, seed.due, seed.paid, seed.rcp
FROM (VALUES
  ('e1111111-1111-1111-1111-111111111101'::uuid, '11111111-1111-1111-1111-111111111111'::uuid, 'Akreditasi SSB Bintang 3', 'iuran', 3500000.00, 'paid', CURRENT_DATE - 15, now() - interval '14 days', 'RCP-B2B-2026-001'),
  ('e1111111-1111-1111-1111-111111111102'::uuid, '55555555-5555-5555-5555-555555555555'::uuid, 'Registrasi EPA U-16 Soeratin', 'kompetisi', 15000000.00, 'unpaid', CURRENT_DATE + 30, NULL::timestamptz, NULL)
) AS seed(id, org, title, cat, amount, st, due, paid, rcp)
CROSS JOIN LATERAL (SELECT id FROM auth.users ORDER BY created_at LIMIT 1) u
ON CONFLICT (id) DO NOTHING;

-- 3. E2E: Atlet uji (tanpa akun tertaut)
INSERT INTO public.football_ids (id, user_id, bid_number, nik_hash, nisn, birth_date, birth_place, gender, preferred_foot, primary_position, status)
VALUES ('f1111111-1111-1111-1111-111111111101', NULL, 'BID-3273-009121',
  encode(extensions.digest('3273010101100001', 'sha256'), 'hex'), '0091234567', '2010-05-14', 'Bandung', 'L', 'Kanan', 'Gelandang Serang', 'verified')
ON CONFLICT (bid_number) DO NOTHING;

INSERT INTO public.rosters (id, team_id, football_id, jersey_number, position, is_active) VALUES
  ('b2222222-1111-1111-1111-111111111101', '33333333-3333-3333-3333-333333333335', 'f1111111-1111-1111-1111-111111111101', 10, 'Gelandang Serang', true),
  ('b2222222-1111-1111-1111-111111111102', '66666666-6666-6666-6666-666666666661', 'f1111111-1111-1111-1111-111111111101', 19, 'Penyerang Sayap', true)
ON CONFLICT (team_id, football_id) DO NOTHING;

INSERT INTO public.insurance_policies (id, athlete_football_id, provider_name, policy_number, coverage_type, premium_amount, valid_from, valid_until, status)
VALUES ('d1111111-1111-1111-1111-111111111101', 'f1111111-1111-1111-1111-111111111101', 'BPJS Ketenagakerjaan Atlet PSSI', 'POL-BPJS-TK-ATLET-2026-9901', 'Cedera Latihan & Pertandingan Resmi', 150000.00, CURRENT_DATE - 180, CURRENT_DATE + 185, 'active')
ON CONFLICT (provider_name, policy_number) DO NOTHING;

INSERT INTO public.filanesia_assessments (id, football_id, evaluator_id, quarter, teknik, taktik, fisik, mental, sosial, growth_phv_status, notes)
SELECT 'a1111111-1111-1111-1111-111111111101'::uuid, 'f1111111-1111-1111-1111-111111111101'::uuid, u.id, 'Q4-2026', 88.5, 84.0, 81.5, 90.0, 86.0, 'Peak-PHV',
  'Visi bermain istimewa saat transisi positif; ketenangan dan kepemimpinan tinggi.'
FROM (SELECT ur.user_id AS id FROM public.user_roles ur WHERE ur.role = 'coach' AND ur.is_active ORDER BY ur.created_at LIMIT 1) u
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.scout_observations (id, scout_user_id, athlete_football_id, match_id, observed_at, minutes_observed, pillars, strengths, weaknesses, recommendation, status)
SELECT 'c3333333-1111-1111-1111-111111111101'::uuid, u.id, 'f1111111-1111-1111-1111-111111111101'::uuid, 'b1111111-1111-1111-1111-111111111111'::uuid,
  CURRENT_DATE - 10, 85,
  jsonb_build_object('teknik', 8.8, 'taktik', 8.5, 'fisik', 8.2, 'kecepatan', 8.6, 'mental', 9.0),
  'First touch tajam, orientasi tubuh terbuka saat menerima bola',
  'Perlu peningkatan duel udara',
  'Direkomendasikan seleksi Timnas Pelajar', 'finalized'::public.observation_status
FROM (SELECT id FROM auth.users ORDER BY created_at LIMIT 1) u
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.match_incidents (id, match_id, minute, incident_type, team_id, player_id, player_name, notes)
VALUES ('c4444444-1111-1111-1111-111111111101', 'b1111111-1111-1111-1111-111111111111', 38, 'goal',
  (SELECT home_team_id FROM public.matches WHERE id = 'b1111111-1111-1111-1111-111111111111'),
  'f1111111-1111-1111-1111-111111111101', 'Atlet Uji BID-3273-009121', 'Gol placing setelah kombinasi one-two')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.safeguarding_reports (id, reporter_user_id, incident_category, description, is_anonymous, status)
VALUES ('c2222222-2222-2222-2222-222222222201', NULL, 'Verbal Abuse / Tekanan Berlebih',
  'Laporan uji: teriakan intimidasi berlebih terhadap pemain KU-14 yang melakukan kesalahan umpan.', true, 'under_review'::public.report_status)
ON CONFLICT (id) DO NOTHING;

-- 4. STRESS: 100 atlet uji, roster massal, 100 log presensi
INSERT INTO public.football_ids (bid_number, nik_hash, nisn, birth_date, birth_place, gender, preferred_foot, primary_position, status)
SELECT 'BID-TEST-' || lpad(i::text, 4, '0'),
  encode(extensions.digest('NIK-STRESS-TEST-' || i::text, 'sha256'), 'hex'),
  (1000000000 + i)::text, DATE '2012-01-01' + (i % 365), 'Bandung', 'L',
  CASE WHEN i % 4 = 0 THEN 'Kiri' ELSE 'Kanan' END,
  (ARRAY['Penyerang','Gelandang','Bek Tengah','Kiper'])[(i % 4) + 1],
  'verified'::public.verification_status
FROM generate_series(1, 100) s(i)
ON CONFLICT (bid_number) DO NOTHING;

INSERT INTO public.rosters (team_id, football_id, jersey_number, position, is_active)
SELECT '33333333-3333-3333-3333-333333333335'::uuid, f.id, (row_number() OVER (ORDER BY f.bid_number) + 20)::int, f.primary_position, true
FROM public.football_ids f WHERE f.bid_number LIKE 'BID-TEST-%'
ON CONFLICT (team_id, football_id) DO NOTHING;

INSERT INTO public.attendance_logs (session_id, football_id, status, checkin_method, recorded_at, synced_from_offline)
SELECT 'a1111111-1111-1111-1111-111111111111'::uuid, f.id,
  CASE WHEN rn % 10 = 0 THEN 'izin'::public.attendance_status ELSE 'hadir'::public.attendance_status END,
  'kiosk_barcode', now() - (rn || ' minutes')::interval, true
FROM (SELECT id, row_number() OVER (ORDER BY bid_number) rn FROM public.football_ids WHERE bid_number LIKE 'BID-TEST-%') f
ON CONFLICT (session_id, football_id) DO NOTHING;

-- 5. Audit jejak eksekusi
INSERT INTO public.audit_logs (actor_user_id, event_code, domain, action, subject_id, sha256_hash, payload_diff)
VALUES (NULL, 'TEST_RUN_EXECUTE', 'SYSTEM', 'EXECUTE_COMPREHENSIVE_TEST_SUITE', 'TEST-SUITE-2026-12',
  encode(extensions.digest('TEST-SUITE-EXECUTION-HASH', 'sha256'), 'hex'),
  jsonb_build_object('test_type', 'SMOKE_E2E_B2B_STRESS', 'batch_athletes', 100, 'batch_attendances', 100));
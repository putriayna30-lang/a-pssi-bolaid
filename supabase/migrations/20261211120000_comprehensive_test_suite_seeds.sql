-- ============================================================================
-- A-PSSI BoladID: Comprehensive Test Suite Seed Data (Strict Schema Compliant)
-- Meliputi: Smoke Test, E2E Journey, B2B Ecosystem, dan Stress Testing
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. SMOKE TEST & B2B: Ekosistem Federasi, Asprov, SSB, & Klub Pro
-- ============================================================================

-- B2B Organisasi (Menggunakan kolom riil: accreditation_star, bukan star_rating)
INSERT INTO public.organizations (
  id, slug, legal_name, org_type, accreditation_star, city, province, is_verified
) VALUES
  ('11111111-1111-1111-1111-111111111111', 'pssi-pusat', 'Persatuan Sepakbola Seluruh Indonesia', 'federation', 5, 'Jakarta Pusat', 'DKI Jakarta', true),
  ('22222222-2222-2222-2222-222222222222', 'asprov-jabar', 'Asosiasi Provinsi PSSI Jawa Barat', 'asprov', 4, 'Bandung', 'Jawa Barat', true),
  ('33333333-3333-3333-3333-333333333333', 'ssb-garuda-muda', 'SSB Garuda Muda Bandung Pratama', 'ssb', 3, 'Bandung', 'Jawa Barat', true),
  ('44444444-4444-4444-4444-444444444444', 'persib-bandung-pro-academy', 'PT Persib Bandung Bermartabat - Pro Academy', 'club', 4, 'Bandung', 'Jawa Barat', true)
ON CONFLICT (id) DO UPDATE SET
  is_verified = EXCLUDED.is_verified,
  accreditation_star = EXCLUDED.accreditation_star;

-- B2B Tim / Kelompok Umur
INSERT INTO public.teams (id, organization_id, name, age_category)
VALUES
  ('33333333-3333-3333-3333-333333333334', '33333333-3333-3333-3333-333333333333', 'Garuda Muda U-12', 'KU-12'),
  ('33333333-3333-3333-3333-333333333335', '33333333-3333-3333-3333-333333333333', 'Garuda Muda U-14', 'KU-14'),
  ('44444444-4444-4444-4444-444444444445', '44444444-4444-4444-4444-444444444444', 'Persib Elite Pro Academy U-16', 'KU-16')
ON CONFLICT (id) DO NOTHING;

-- B2B Transaksi Afiliasi & Iuran (Invoices)
INSERT INTO public.invoices (
  id, organization_id, user_id, title, category, amount, status, due_date, paid_at, receipt_number
)
SELECT
  seed.id,
  seed.organization_id,
  u.id,
  seed.title,
  seed.category::public.invoice_category,
  seed.amount,
  seed.status::public.invoice_status,
  seed.due_date,
  seed.paid_at,
  seed.receipt_number
FROM (
  VALUES
    ('e1111111-1111-1111-1111-111111111101'::uuid, '33333333-3333-3333-3333-333333333333'::uuid, 'Akreditasi SSB Bintang 3', 'iuran', 3500000.00, 'paid', CURRENT_DATE - 15, CURRENT_TIMESTAMP - interval '14 days', 'RCP-B2B-2026-001'),
    ('e1111111-1111-1111-1111-111111111102'::uuid, '44444444-4444-4444-4444-444444444444'::uuid, 'Registrasi EPA U-16 Soeratin', 'kompetisi', 15000000.00, 'unpaid', CURRENT_DATE + 30, NULL, NULL)
) AS seed(id, organization_id, title, category, amount, status, due_date, paid_at, receipt_number)
CROSS JOIN LATERAL (
  SELECT id FROM auth.users ORDER BY created_at LIMIT 1
) AS u
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 2. E2E JOURNEY TEST: Siklus Hidup Atlet Utama (BID-3273-009121)
-- ============================================================================

-- Identitas Pemain (BID)
INSERT INTO public.football_ids (
  id, user_id, bid_number, nik_hash, nisn, birth_date, birth_place, gender, preferred_foot, primary_position, status
) VALUES (
  'f1111111-1111-1111-1111-111111111101', NULL, 'BID-3273-009121',
  encode(digest('3273010101100001', 'sha256'), 'hex'),
  '0091234567',
  '2010-05-14',
  'Bandung',
  'L',
  'Kanan',
  'Gelandang Serang',
  'verified'
) ON CONFLICT (bid_number) DO NOTHING;

-- Perwalian & Persetujuan Orang Tua
INSERT INTO public.guardianships (
  id, parent_user_id, player_id, relation_type, consent_medical, consent_media, consent_safeguarding, status, consent_signed_at
)
SELECT
  'g1111111-1111-1111-1111-111111111101'::uuid,
  u.id,
  'f1111111-1111-1111-1111-111111111101'::uuid,
  'Ayah Kandung',
  true, true, true,
  'active',
  CURRENT_TIMESTAMP - interval '180 days'
FROM (SELECT id FROM auth.users ORDER BY created_at LIMIT 1) AS u
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.consent_audit_trail (
  id, guardianship_id, action, reason, evidence_hash, ip_address
)
SELECT
  'c1111111-1111-1111-1111-111111111101'::uuid,
  'g1111111-1111-1111-1111-111111111101'::uuid,
  'GRANT',
  'Persetujuan partisipasi penuh program Filanesia dan perlindungan anak',
  encode(digest('CONSENT-PROOF-2026-001', 'sha256'), 'hex'),
  '180.252.160.10'::inet
WHERE EXISTS (SELECT 1 FROM public.guardianships WHERE id = 'g1111111-1111-1111-1111-111111111101')
ON CONFLICT (id) DO NOTHING;

-- Roster Atlet di SSB Garuda Muda & Persib EPA
INSERT INTO public.rosters (
  id, team_id, football_id, jersey_number, position, is_active
) VALUES
  ('r1111111-1111-1111-1111-111111111101', '33333333-3333-3333-3333-333333333335', 'f1111111-1111-1111-1111-111111111101', 10, 'Gelandang Serang', true),
  ('r1111111-1111-1111-1111-111111111102', '44444444-4444-4444-4444-444444444445', 'f1111111-1111-1111-1111-111111111101', 19, 'Penyerang Sayap', true)
ON CONFLICT (team_id, football_id) DO NOTHING;

-- Asuransi Atlet
INSERT INTO public.insurance_policies (
  id, athlete_football_id, provider_name, policy_number, coverage_type, premium_amount, valid_from, valid_until, status
) VALUES (
  'p1111111-1111-1111-1111-111111111101',
  'f1111111-1111-1111-1111-111111111101',
  'BPJS Ketenagakerjaan Atlet PSSI',
  'POL-BPJS-TK-ATLET-2026-9901',
  'Cedera Latihan & Pertandingan Resmi',
  150000.00,
  CURRENT_DATE - 180,
  CURRENT_DATE + 185,
  'active'
) ON CONFLICT (provider_name, policy_number) DO NOTHING;

-- Rapor Filanesia 5 Pilar
INSERT INTO public.filanesia_assessments (
  id, football_id, evaluator_id, quarter,
  teknik, taktik, fisik, mental, sosial,
  growth_phv_status, notes
)
SELECT
  'a1111111-1111-1111-1111-111111111101'::uuid,
  'f1111111-1111-1111-1111-111111111101'::uuid,
  u.id,
  'Q4-2026',
  88.5, 84.0, 81.5, 90.0, 86.0,
  'Peak-PHV',
  'Visi bermain istimewa saat transisi positif; ketenangan dan kepemimpinan tinggi.'
FROM (SELECT id FROM auth.users ORDER BY created_at LIMIT 1) AS u
ON CONFLICT (id) DO NOTHING;

-- Scouting Radar & Pemantauan Bakat (Menggunakan format JSONB pillars yang valid)
INSERT INTO public.scout_observations (
  id, scout_user_id, athlete_football_id, observed_at, minutes_observed,
  pillars, strengths, weaknesses, recommendation, status
)
SELECT
  's1111111-1111-1111-1111-111111111101'::uuid,
  u.id,
  'f1111111-1111-1111-1111-111111111101'::uuid,
  CURRENT_DATE - 10,
  85,
  jsonb_build_object(
    'teknik', 8.8,
    'taktik', 8.5,
    'fisik', 8.2,
    'kecepatan', 8.6,
    'mental', 9.0
  ),
  'First touch tajam, orientasi tubuh open body saat menerima bola',
  'Perlu peningkatan kekuatan duel udara bola atas',
  'Direkomendasikan seleksi Timnas Pelajar & EPA Persib U-16',
  'finalized'::public.observation_status
FROM (SELECT id FROM auth.users ORDER BY created_at LIMIT 1) AS u
ON CONFLICT (id) DO NOTHING;

-- Insiden Pertandingan Resmi
INSERT INTO public.match_incidents (
  id, match_id, minute, incident_type, team_id, player_id
)
SELECT
  'm1111111-1111-1111-1111-111111111101'::uuid,
  m.id,
  38,
  'goal',
  '33333333-3333-3333-3333-333333333335'::uuid,
  'f1111111-1111-1111-1111-111111111101'::uuid
FROM (SELECT id FROM public.matches ORDER BY created_at LIMIT 1) AS m
ON CONFLICT (id) DO NOTHING;

-- Pelaporan Safeguarding (Deskripsi antara 20 dan 10000 karakter)
INSERT INTO public.safeguarding_reports (
  id, reporter_user_id, incident_category, description, is_anonymous, status
) VALUES (
  'c2222222-2222-2222-2222-222222222201',
  NULL,
  'Verbal Abuse / Tekanan Berlebih',
  'Laporan pengamatan: Teriakan intimidasi berlebih terhadap pemain muda KU-14 yang melakukan kesalahan umpan pada laga pembuka.',
  true,
  'under_review'::public.report_status
) ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 3. STRESS TEST & CONCURRENCY: Batch 100 Pemain & 100 Log Presensi
-- ============================================================================

-- Batch 100 Identitas Football ID (Simulasi Load Roster & Index Scanning)
INSERT INTO public.football_ids (
  id, bid_number, nik_hash, nisn, birth_date, birth_place, gender, preferred_foot, primary_position, status
)
SELECT
  gen_random_uuid(),
  'BID-TEST-' || lpad(i::text, 4, '0'),
  encode(digest('NIK-STRESS-TEST-' || i::text, 'sha256'), 'hex'),
  lpad((1000000000 + i)::text, 10, '0'),
  DATE '2012-01-01' + (i % 365),
  'Bandung',
  'L',
  CASE WHEN i % 4 = 0 THEN 'Kiri' ELSE 'Kanan' END,
  CASE (i % 4)
    WHEN 0 THEN 'Penyerang'
    WHEN 1 THEN 'Gelandang'
    WHEN 2 THEN 'Bek Tengah'
    ELSE 'Kiper'
  END,
  'verified'::public.verification_status
FROM generate_series(1, 100) AS s(i)
ON CONFLICT (bid_number) DO NOTHING;

-- Penempatan Roster Massal ke Skuad U-14
INSERT INTO public.rosters (team_id, football_id, jersey_number, position, is_active)
SELECT
  '33333333-3333-3333-3333-333333333335'::uuid,
  f.id,
  (row_number() OVER () + 20)::int,
  f.primary_position,
  true
FROM public.football_ids f
WHERE f.bid_number LIKE 'BID-TEST-%'
ON CONFLICT (team_id, football_id) DO NOTHING;

-- Batch 100 Log Presensi Massal (Menggunakan enum valid: hadir / izin)
INSERT INTO public.attendance_logs (
  session_id, football_id, status, checkin_method, recorded_at, synced_from_offline
)
SELECT
  ts.id,
  f.id,
  CASE WHEN (row_number() OVER () % 10 = 0) THEN 'izin'::public.attendance_status ELSE 'hadir'::public.attendance_status END,
  'kiosk_barcode',
  CURRENT_TIMESTAMP - ((row_number() OVER ()) || ' minutes')::interval,
  true
FROM public.football_ids f
CROSS JOIN LATERAL (
  SELECT id FROM public.training_sessions ORDER BY created_at LIMIT 1
) AS ts
WHERE f.bid_number LIKE 'BID-TEST-%'
ON CONFLICT (session_id, football_id) DO NOTHING;

-- Audit Log Sistem atas Eksekusi Pengujian
INSERT INTO public.audit_logs (
  actor_user_id, event_code, domain, action, subject_id, sha256_hash, payload_diff
)
SELECT
  u.id,
  'TEST_RUN_EXECUTE',
  'SYSTEM',
  'EXECUTE_COMPREHENSIVE_TEST_SUITE',
  'TEST-SUITE-2026-12',
  encode(digest('TEST-SUITE-EXECUTION-HASH', 'sha256'), 'hex'),
  jsonb_build_object(
    'test_type', 'SMOKE_E2E_B2B_STRESS',
    'total_batch_athletes', 100,
    'total_batch_attendances', 100,
    'executed_at', CURRENT_TIMESTAMP
  )
FROM (SELECT id FROM auth.users ORDER BY created_at LIMIT 1) AS u
ON CONFLICT (id) DO NOTHING;

COMMIT;

-- ============================================================================
-- A-PSSI BoladID: Comprehensive Test Suite Seed Data
-- Meliputi: Smoke Test, E2E Journey, B2B Ecosystem, dan Stress Testing
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. SMOKE TEST & B2B: Ekosistem Federasi, Asprov, SSB, & Klub Pro
-- ============================================================================

-- B2B Entitas Organisasi
INSERT INTO public.organizations (
  id, slug, legal_name, alias, org_type, sanction_p_ssi_number,
  is_verified, star_rating, address_line, city, province
) VALUES
  ('11111111-1111-1111-1111-111111111111', 'pssi-pusat', 'Persatuan Sepakbola Seluruh Indonesia', 'PSSI Pusat', 'federation', 'SK-MENKUMHAM-AHU-001-PSSI', true, 5, 'GBK Arena, Lt. 6', 'Jakarta Pusat', 'DKI Jakarta'),
  ('22222222-2222-2222-2222-222222222222', 'asprov-jabar', 'Asosiasi Provinsi PSSI Jawa Barat', 'Asprov PSSI Jabar', 'asprov', 'SK-PSSI-ASP-32-2024', true, 4, 'Jl. Lodaya No. 20', 'Bandung', 'Jawa Barat'),
  ('33333333-3333-3333-3333-333333333333', 'ssb-garuda-muda', 'SSB Garuda Muda Bandung Pratama', 'Garuda Muda FC', 'ssb', 'SK-PSSI-JBR-SSB-042', true, 3, 'Jl. Pacuan Kuda No. 15 Arcamanik', 'Bandung', 'Jawa Barat'),
  ('44444444-4444-4444-4444-444444444444', 'persib-bandung-pro-academy', 'PT Persib Bandung Bermartabat - Pro Academy', 'Persib EPA', 'club', 'SK-PSSI-PRO-EPA-003', true, 4, 'Stadion Sidolig, Jl. Ahmad Yani', 'Bandung', 'Jawa Barat')
ON CONFLICT (id) DO UPDATE SET
  is_verified = EXCLUDED.is_verified,
  star_rating = EXCLUDED.star_rating;

-- B2B Tim / Kelompok Umur
INSERT INTO public.teams (id, organization_id, name, age_category, gender)
VALUES
  ('33333333-3333-3333-3333-333333333334', '33333333-3333-3333-3333-333333333333', 'Garuda Muda U-12', 'KU-12', 'putra'),
  ('33333333-3333-3333-3333-333333333335', '33333333-3333-3333-3333-333333333333', 'Garuda Muda U-14', 'KU-14', 'putra'),
  ('44444444-4444-4444-4444-444444444445', '44444444-4444-4444-4444-444444444444', 'Persib Elite Pro Academy U-16', 'KU-16', 'putra')
ON CONFLICT (id) DO NOTHING;

-- B2B Transaksi Afiliasi & Iuran (Tabel Invoices)
INSERT INTO public.invoices (
  id, organization_id, invoice_number, amount, currency, category, status, due_date, paid_at, description
) VALUES
  ('e1111111-1111-1111-1111-111111111101', '33333333-3333-3333-3333-333333333333', 'INV-B2B-2026-001', 3500000.00, 'IDR', 'Akreditasi SSB Bintang 3', 'paid', CURRENT_DATE - 15, CURRENT_TIMESTAMP - interval '14 days', 'Biaya Asesmen Lapangan Akreditasi Filanesia Bintang 3'),
  ('e1111111-1111-1111-1111-111111111102', '44444444-4444-4444-4444-444444444444', 'INV-B2B-2026-002', 15000000.00, 'IDR', 'Registrasi EPA U-16 Soeratin', 'pending', CURRENT_DATE + 30, NULL, 'Biaya Pendaftaran Resmi EPA 2026')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 2. E2E JOURNEY TEST: Siklus Hidup Atlet Utama (BID-3273-009121)
-- ============================================================================

-- Identitas Pemain (BID)
INSERT INTO public.football_ids (
  id, user_id, bid_number, national_id_hash, nisn_hash, status, tier, is_verified, issued_at
) VALUES (
  'f1111111-1111-1111-1111-111111111101', NULL, 'BID-3273-009121',
  encode(digest('3273010101100001', 'sha256'), 'hex'),
  encode(digest('0091234567', 'sha256'), 'hex'),
  'verified', 'gold', true, CURRENT_DATE - 365
) ON CONFLICT (bid_number) DO NOTHING;

-- Perwalian & Jejak Persetujuan Orang Tua (UU PDP & Filanesia Consent)
INSERT INTO public.guardianships (
  id, player_id, guardian_name, guardian_phone, guardian_email, relationship, is_verified
) VALUES (
  'g1111111-1111-1111-1111-111111111101',
  'f1111111-1111-1111-1111-111111111101',
  'Hendra Pratama', '+628122334455', 'wali.hendra@example.com', 'Ayah Kandung', true
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.consent_audit_trail (
  id, guardianship_id, player_id, consent_type, version, decision, ip_address, granted_at
) VALUES (
  'c1111111-1111-1111-1111-111111111101',
  'g1111111-1111-1111-1111-111111111101',
  'f1111111-1111-1111-1111-111111111101',
  'filanesia_data_processing', 'v1.0', 'granted', '180.252.160.10'::inet, CURRENT_TIMESTAMP - interval '180 days'
) ON CONFLICT (id) DO NOTHING;

-- Roster Atlet di SSB Garuda Muda & Persib EPA
INSERT INTO public.rosters (
  id, team_id, football_id, jersey_number, position, status, start_date
) VALUES
  ('r1111111-1111-1111-1111-111111111101', '33333333-3333-3333-3333-333333333335', 'f1111111-1111-1111-1111-111111111101', 10, 'Attacking Midfielder', 'active', CURRENT_DATE - 180),
  ('r1111111-1111-1111-1111-111111111102', '44444444-4444-4444-4444-444444444445', 'f1111111-1111-1111-1111-111111111101', 19, 'Winger', 'active', CURRENT_DATE - 30)
ON CONFLICT (id) DO NOTHING;

-- Asuransi Atlet (Proteksi Pihak Ketiga)
INSERT INTO public.insurance_policies (
  id, player_id, policy_number, provider, coverage_type, status, valid_from, valid_until
) VALUES (
  'p1111111-1111-1111-1111-111111111101',
  'f1111111-1111-1111-1111-111111111101',
  'POL-BPJS-TK-ATLET-2026-9901', 'BPJS Ketenagakerjaan Atlet PSSI',
  'Cedera Latihan & Pertandingan Resmi', 'active', CURRENT_DATE - 180, CURRENT_DATE + 185
) ON CONFLICT (id) DO NOTHING;

-- Rapor Filanesia 5 Pilar
INSERT INTO public.filanesia_assessments (
  id, player_id, assessment_date,
  technical_score, tactical_score, physical_score, mental_score, social_score,
  dominant_foot, notes
) VALUES (
  'a1111111-1111-1111-1111-111111111101',
  'f1111111-1111-1111-1111-111111111101',
  CURRENT_DATE - 10,
  88.5, 84.0, 81.5, 90.0, 86.0,
  'Kaki Kanan', 'Visi bermain istimewa saat transisi positif; ketenangan dan kepemimpinan tinggi.'
) ON CONFLICT (id) DO NOTHING;

-- Scouting Radar & Pemantauan Bakat
INSERT INTO public.scout_observations (
  id, player_id, rating, potential, dominant_traits, scouting_notes, is_shortlisted
) VALUES (
  's1111111-1111-1111-1111-111111111101',
  'f1111111-1111-1111-1111-111111111101',
  8.7, 'A (Timnas U-17 Prospect)',
  'First touch tajam, orientasi tubuh open body saat menerima bola, determinasi tinggi',
  'Direkomendasikan masuk radar seleksi Timnas Pelajar & EPA Persib U-16.', true
) ON CONFLICT (id) DO NOTHING;

-- Insiden Laga / Match Events
INSERT INTO public.match_incidents (
  id, match_id, football_id, incident_type, minute, notes
) VALUES
  ('m1111111-1111-1111-1111-111111111101', 'd3333333-3333-3333-3333-333333333333', 'f1111111-1111-1111-1111-111111111101', 'goal', 38, 'Gol placing mendatar pojok kiri bawah setelah kombinasi one-two'),
  ('m1111111-1111-1111-1111-111111111102', 'd3333333-3333-3333-3333-333333333333', 'f1111111-1111-1111-1111-111111111101', 'assist', 74, 'Through-pass matang menusuk pertahanan lawan')
ON CONFLICT (id) DO NOTHING;

-- Pelaporan Safeguarding / Perlindungan Anak
INSERT INTO public.safeguarding_reports (
  id, is_anonymous, incident_category, subject_name, incident_date, venue, description, status
) VALUES (
  'c2222222-2222-2222-2222-222222222201',
  true, 'Verbal Abuse / Tekanan Berlebih', 'Oknum Penonton / Suporter',
  CURRENT_DATE - 5, 'Tribun Barat Lapangan Arcamanik',
  'Teriakan intimidasi berlebih terhadap pemain U-14 yang melakukan kesalahan passing.',
  'under_review'
) ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 3. STRESS TEST & CONCURRENCY: Batch 100 Pemain & 100 Log Presensi
-- ============================================================================

-- Batch 100 Identitas Football ID (Simulasi Load Roster & Index Scanning)
INSERT INTO public.football_ids (
  id, bid_number, national_id_hash, nisn_hash, status, tier, is_verified, issued_at
)
SELECT
  gen_random_uuid(),
  'BID-TEST-' || lpad(i::text, 4, '0'),
  encode(digest('NIK-STRESS-TEST-' || i::text, 'sha256'), 'hex'),
  encode(digest('NISN-STRESS-TEST-' || i::text, 'sha256'), 'hex'),
  'verified',
  CASE WHEN i % 3 = 0 THEN 'gold' WHEN i % 2 = 0 THEN 'silver' ELSE 'standard' END,
  true,
  CURRENT_DATE - (i % 60)
FROM generate_series(1, 100) AS s(i)
ON CONFLICT (bid_number) DO NOTHING;

-- Penempatan Roster Massal ke Skuad U-14
INSERT INTO public.rosters (team_id, football_id, jersey_number, position, status, start_date)
SELECT
  '33333333-3333-3333-3333-333333333335'::uuid,
  f.id,
  (row_number() OVER () + 20)::int,
  CASE (row_number() OVER () % 4)
    WHEN 0 THEN 'Forward'
    WHEN 1 THEN 'Midfielder'
    WHEN 2 THEN 'Defender'
    ELSE 'Goalkeeper'
  END,
  'active',
  CURRENT_DATE - 30
FROM public.football_ids f
WHERE f.bid_number LIKE 'BID-TEST-%'
ON CONFLICT (team_id, football_id) DO NOTHING;

-- Batch 100 Log Presensi Massal (Uji Throughput Field Attendance & Kiosk Barcode)
INSERT INTO public.attendance_logs (
  session_id, football_id, status, method, checked_in_at, device_info
)
SELECT
  'a1111111-1111-1111-1111-111111111111'::uuid,
  f.id,
  CASE WHEN (row_number() OVER () % 10 = 0) THEN 'izin' ELSE 'hadir' END,
  'qr_scanner',
  CURRENT_TIMESTAMP - ((row_number() OVER ()) || ' minutes')::interval,
  'Kiosk-Barcode-Android-Arcamanik-01'
FROM public.football_ids f
WHERE f.bid_number LIKE 'BID-TEST-%'
ON CONFLICT (session_id, football_id) DO NOTHING;

-- Rekam Log Audit Sistem atas Pelaksanaan Pengujian
INSERT INTO public.audit_logs (action, entity_type, entity_id, details)
VALUES (
  'EXECUTE_TEST_SUITE',
  'system_test_runner',
  '11111111-1111-1111-1111-111111111111',
  jsonb_build_object(
    'test_type', 'SMOKE_E2E_B2B_STRESS',
    'total_batch_athletes', 100,
    'total_batch_attendances', 100,
    'execution_timestamp', CURRENT_TIMESTAMP
  )
);

COMMIT;

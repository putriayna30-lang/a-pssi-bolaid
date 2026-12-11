-- ============================================================================
-- A-PSSI BoladID: Operational Staging Seed Data
-- Mengisi data awal operasional agar UI terikat langsung ke data Supabase nyata
-- ============================================================================

-- 1. Sesi Latihan SSB Arcamanik
INSERT INTO public.training_sessions (
  id,
  team_id,
  coach_id,
  title,
  session_date,
  start_time,
  duration_minutes,
  venue
)
SELECT
  staging.id,
  staging.team_id,
  coach.id,
  staging.title,
  CURRENT_DATE + staging.days_after,
  staging.start_time,
  staging.duration_minutes,
  staging.venue
FROM (
  VALUES
    ('a1111111-1111-1111-1111-111111111111'::uuid, '33333333-3333-3333-3333-333333333335'::uuid, 'Sesi Taktikal KU-14: Zonal Marking & Build-up', 1, '16:00:00'::time, 90, 'Stadion Arcamanik Sub B'),
    ('a1111111-1111-1111-1111-111111111112'::uuid, '33333333-3333-3333-3333-333333333336'::uuid, 'Sesi Fisik KU-16: Endurance & High Pressing', 2, '15:30:00'::time, 120, 'Stadion Arcamanik Lapangan Utama')
) AS staging(id, team_id, title, days_after, start_time, duration_minutes, venue)
JOIN public.teams AS team ON team.id = staging.team_id
CROSS JOIN LATERAL (
  SELECT users.id
  FROM auth.users AS users
  JOIN public.user_roles AS roles
    ON roles.user_id = users.id
   AND roles.role = 'coach'::public.app_role
   AND roles.is_active
  ORDER BY users.created_at
  LIMIT 1
) AS coach
ON CONFLICT (id) DO NOTHING;

-- 2. Kompetisi Soeratin U-15 sebagai referensi pertandingan
INSERT INTO public.competitions (
  id,
  organizer_id,
  name,
  age_category,
  sanction_p_ssi_number,
  status,
  start_date,
  end_date
)
VALUES
  ('c2222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222', 'Piala Soeratin U-15 Jawa Barat 2026', 'KU-15', 'SK-PSSI-JBR-2026-081', 'Berlangsung', CURRENT_DATE - 30, CURRENT_DATE + 90)
ON CONFLICT (id) DO NOTHING;

-- 3. Pertandingan Kompetisi Resmi Soeratin U-15
INSERT INTO public.matches (
  id,
  competition_id,
  home_team_id,
  away_team_id,
  match_date,
  venue,
  home_score,
  away_score,
  status
)
VALUES
  ('b1111111-1111-1111-1111-111111111111', 'c2222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333335', '66666666-6666-6666-6666-666666666661', CURRENT_DATE + INTERVAL '3 days', 'Stadion Arcamanik Utama', 0, 0, 'scheduled')
ON CONFLICT (id) DO NOTHING;

-- 4. Arsip BAP Matchday Resmi
INSERT INTO public.bap_archives (
  id,
  match_id,
  letter_number,
  signed_at,
  incidents_count,
  sha256_hash
)
VALUES
  ('d1111111-1111-1111-1111-111111111111', 'b1111111-1111-1111-1111-111111111111', 'BAP-PSSI-JBR-2026-081', CURRENT_TIMESTAMP - INTERVAL '2 days', 3, 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
ON CONFLICT (id) DO NOTHING;

-- 5. Tagihan Keuangan Resmi (Invoices)
INSERT INTO public.invoices (
  id,
  organization_id,
  user_id,
  title,
  category,
  amount,
  due_date,
  status,
  paid_at,
  receipt_number
)
SELECT
  staging.id,
  organization.id,
  account.id,
  staging.title,
  staging.category::public.invoice_category,
  staging.amount,
  staging.due_date,
  staging.status::public.invoice_status,
  staging.paid_at,
  staging.receipt_number
FROM (
  VALUES
    ('e1111111-1111-1111-1111-111111111111'::uuid, '11111111-1111-1111-1111-111111111111'::uuid, 'Iuran Tahunan Afiliasi SSB Asprov PSSI Jabar', 'iuran', 2500000::numeric, CURRENT_DATE + 14, 'unpaid', NULL::timestamptz, NULL::text),
    ('e1111111-1111-1111-1111-111111111112'::uuid, '55555555-5555-5555-5555-555555555555'::uuid, 'Registrasi Lisensi Klub Elite Pro Academy (EPA)', 'lisensi', 15000000::numeric, CURRENT_DATE - 5, 'paid', CURRENT_TIMESTAMP, 'INV-PSSI-2026-0042')
) AS staging(id, organization_id, title, category, amount, due_date, status, paid_at, receipt_number)
JOIN public.organizations AS organization ON organization.id = staging.organization_id
CROSS JOIN LATERAL (
  SELECT users.id
  FROM auth.users AS users
  ORDER BY users.created_at
  LIMIT 1
) AS account
ON CONFLICT (id) DO NOTHING;
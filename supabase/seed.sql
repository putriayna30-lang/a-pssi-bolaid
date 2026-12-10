-- Seed Organisasi
INSERT INTO public.organizations (id, slug, legal_name, org_type, accreditation_star, city, province, is_verified)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'ssb-garuda-muda', 'SSB Garuda Muda Bandung', 'ssb', 2, 'Bandung', 'Jawa Barat', true),
  ('22222222-2222-2222-2222-222222222222', 'asprov-jabar', 'Asprov PSSI Jawa Barat', 'asprov', 3, 'Bandung', 'Jawa Barat', true)
ON CONFLICT (slug) DO NOTHING;

-- Seed Tim U-15
INSERT INTO public.teams (id, organization_id, name, age_category)
VALUES
  ('33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', 'SSB Garuda Muda U-15 Elite', 'KU-15')
ON CONFLICT DO NOTHING;

-- Seed Football ID Rizky Pratama
INSERT INTO public.football_ids (id, bid_number, nik_hash, birth_date, birth_place, preferred_foot, primary_position, status)
VALUES
  ('44444444-4444-4444-4444-444444444444', 'BID-3273-0815-2011', encode(digest('3273011508110001', 'sha256'), 'hex'), '2011-08-15', 'Bandung', 'Kanan', 'Gelandang Serang', 'verified')
ON CONFLICT (bid_number) DO NOTHING;

-- Seed Kompetisi
INSERT INTO public.competitions (id, organizer_id, name, age_category, sanction_p_ssi_number, status, start_date, end_date)
VALUES
  ('55555555-5555-5555-5555-555555555555', '22222222-2222-2222-2222-222222222222', 'Liga Grassroots Jawa Barat U-15', 'KU-15', 'SK-REK/042/ASPROV-JBR/XII/2026', 'Berlangsung', '2026-10-01', '2027-02-28')
ON CONFLICT DO NOTHING;

-- 1. Pastikan slug SSB konsisten dan tambahkan Klub EPA Persib Bandung
INSERT INTO public.organizations (id, slug, legal_name, org_type, accreditation_star, is_verified, city, province)
VALUES
	('11111111-1111-1111-1111-111111111111', 'ssb-garuda-muda', 'SSB Garuda Muda Bandung', 'ssb', 2, true, 'Bandung', 'Jawa Barat'),
	('55555555-5555-5555-5555-555555555555', 'persib-bandung-pro-academy', 'Persib Bandung Pro Academy', 'club', 3, true, 'Bandung', 'Jawa Barat')
ON CONFLICT (id) DO UPDATE SET
	slug = EXCLUDED.slug,
	legal_name = EXCLUDED.legal_name,
	accreditation_star = EXCLUDED.accreditation_star,
	is_verified = EXCLUDED.is_verified;

-- 2. Buat Tim Kelompok Usia SSB
INSERT INTO public.teams (id, organization_id, name, age_category)
VALUES
	('33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', 'Garuda Muda U-10 Fun Grassroots', 'KU-10'),
	('33333333-3333-3333-3333-333333333334', '11111111-1111-1111-1111-111111111111', 'Garuda Muda U-12 Development', 'KU-12'),
	('33333333-3333-3333-3333-333333333335', '11111111-1111-1111-1111-111111111111', 'Garuda Muda U-14 Youth Filanesia', 'KU-14'),
	('33333333-3333-3333-3333-333333333336', '11111111-1111-1111-1111-111111111111', 'Garuda Muda U-16 Elite Prep', 'KU-16')
ON CONFLICT (id) DO UPDATE SET
	organization_id = EXCLUDED.organization_id,
	name = EXCLUDED.name,
	age_category = EXCLUDED.age_category;

-- 3. Buat Tim Elite Pro Academy Klub
INSERT INTO public.teams (id, organization_id, name, age_category)
VALUES
	('66666666-6666-6666-6666-666666666661', '55555555-5555-5555-5555-555555555555', 'Persib Bandung EPA U-16', 'U-16'),
	('66666666-6666-6666-6666-666666666662', '55555555-5555-5555-5555-555555555555', 'Persib Bandung EPA U-18', 'U-18'),
	('66666666-6666-6666-6666-666666666663', '55555555-5555-5555-5555-555555555555', 'Persib Bandung EPA U-20', 'U-20')
ON CONFLICT (id) DO NOTHING;

-- 4. Masukkan Kurikulum Resmi Filanesia untuk SSB
INSERT INTO public.ssb_curriculums (id, organization_id, title, age_category, duration_weeks, accreditation_level, approved_by_asprov, document_summary)
VALUES
	('77777777-7777-7777-7777-777777777771', '11111111-1111-1111-1111-111111111111', 'Kurikulum KU-10 Grassroots Fun & Ball Mastery', 'KU-10', 16, 'Bintang 2', true, 'Fokus pengenalan sentuhan bola, koordinasi motorik, dan kegembiraan bermain sesuai panduan Filanesia Fase 1.'),
	('77777777-7777-7777-7777-777777777772', '11111111-1111-1111-1111-111111111111', 'Kurikulum KU-12 Development & 7v7 Game Intelligence', 'KU-12', 20, 'Bintang 2', true, 'Fokus transisi bertahan ke menyerang, pemahaman ruang, dan format pertandingan 7v7 / 9v9.'),
	('77777777-7777-7777-7777-777777777773', '11111111-1111-1111-1111-111111111111', 'Kurikulum KU-14 Youth Tactical Awareness 11v11', 'KU-14', 24, 'Bintang 2', true, 'Transisi ke lapangan penuh 11v11, prinsip zonal marking, dan penguatan fisik usia pertumbuhan.'),
	('77777777-7777-7777-7777-777777777774', '11111111-1111-1111-1111-111111111111', 'Kurikulum KU-16 Pre-Academy Elite Competency', 'KU-16', 24, 'Bintang 2', true, 'Persiapan kompetisi nasional Soeratin/EPA, analitik performa video, dan kedewasaan mental bertanding.')
ON CONFLICT (id) DO NOTHING;

-- 5. Masukkan Skuad EPA Roster Awal
INSERT INTO public.rosters (id, team_id, football_id, jersey_number, position, is_active)
VALUES
	('88888888-8888-8888-8888-888888888881', '66666666-6666-6666-6666-666666666661', '44444444-4444-4444-4444-444444444444', 10, 'FW', true)
ON CONFLICT (id) DO NOTHING;

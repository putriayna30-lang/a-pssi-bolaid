-- Katalog kursus dan workshop CPD
CREATE TABLE IF NOT EXISTS public.cpd_courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  format TEXT NOT NULL DEFAULT 'daring',
  date_start DATE NOT NULL,
  date_end DATE NOT NULL,
  venue TEXT NOT NULL DEFAULT 'Daring via Zoom / LMS PSSI',
  cpd_hours NUMERIC(4, 1) NOT NULL DEFAULT 4.0,
  quota INTEGER NOT NULL DEFAULT 30,
  enrolled_count INTEGER NOT NULL DEFAULT 0,
  price_idr NUMERIC(12, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open',
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Materi dan modul pembelajaran CPD
CREATE TABLE IF NOT EXISTS public.cpd_materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES public.cpd_courses(id) ON DELETE SET NULL,
  module_code TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  summary TEXT NOT NULL,
  content_body TEXT NOT NULL,
  attachment_url TEXT,
  estimated_minutes INTEGER NOT NULL DEFAULT 30,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Bank soal evaluasi kuis CPD
CREATE TABLE IF NOT EXISTS public.cpd_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_code TEXT NOT NULL,
  question TEXT NOT NULL,
  options JSONB NOT NULL,
  correct_answer INTEGER NOT NULL DEFAULT 0,
  explanation TEXT NOT NULL,
  points INTEGER NOT NULL DEFAULT 25,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Pendaftaran kursus pelatih
CREATE TABLE IF NOT EXISTS public.cpd_course_enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.cpd_courses(id) ON DELETE CASCADE,
  coach_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'registered',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_course_coach_enrollment UNIQUE (course_id, coach_user_id)
);

CREATE INDEX IF NOT EXISTS idx_cpd_courses_status ON public.cpd_courses(status);
CREATE INDEX IF NOT EXISTS idx_cpd_materials_module ON public.cpd_materials(module_code);
CREATE INDEX IF NOT EXISTS idx_cpd_questions_module ON public.cpd_questions(module_code, is_active);
CREATE INDEX IF NOT EXISTS idx_cpd_enrollments_coach ON public.cpd_course_enrollments(coach_user_id);

GRANT SELECT ON public.cpd_courses TO anon, authenticated;
GRANT SELECT ON public.cpd_materials TO anon, authenticated;
GRANT SELECT ON public.cpd_questions TO authenticated;
GRANT SELECT, INSERT ON public.cpd_course_enrollments TO authenticated;
GRANT ALL ON public.cpd_courses TO authenticated;
GRANT ALL ON public.cpd_materials TO authenticated;
GRANT ALL ON public.cpd_questions TO authenticated;

ALTER TABLE public.cpd_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cpd_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cpd_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cpd_course_enrollments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public and users can read open cpd courses" ON public.cpd_courses;
CREATE POLICY "Public and users can read open cpd courses"
ON public.cpd_courses FOR SELECT
USING (true);

DROP POLICY IF EXISTS "APSSI and admin manage cpd courses" ON public.cpd_courses;
CREATE POLICY "APSSI and admin manage cpd courses"
ON public.cpd_courses FOR ALL
TO authenticated
USING (
  has_role((SELECT auth.uid()), 'apssi'::app_role) OR
  has_role((SELECT auth.uid()), 'admin'::app_role)
)
WITH CHECK (
  has_role((SELECT auth.uid()), 'apssi'::app_role) OR
  has_role((SELECT auth.uid()), 'admin'::app_role)
);

DROP POLICY IF EXISTS "Authenticated users read published materials" ON public.cpd_materials;
CREATE POLICY "Authenticated users read published materials"
ON public.cpd_materials FOR SELECT
TO authenticated
USING (
  is_published = true OR
  has_role((SELECT auth.uid()), 'apssi'::app_role) OR
  has_role((SELECT auth.uid()), 'admin'::app_role)
);

DROP POLICY IF EXISTS "APSSI and admin manage cpd materials" ON public.cpd_materials;
CREATE POLICY "APSSI and admin manage cpd materials"
ON public.cpd_materials FOR ALL
TO authenticated
USING (
  has_role((SELECT auth.uid()), 'apssi'::app_role) OR
  has_role((SELECT auth.uid()), 'admin'::app_role)
)
WITH CHECK (
  has_role((SELECT auth.uid()), 'apssi'::app_role) OR
  has_role((SELECT auth.uid()), 'admin'::app_role)
);

DROP POLICY IF EXISTS "Authenticated users read active questions" ON public.cpd_questions;
CREATE POLICY "Authenticated users read active questions"
ON public.cpd_questions FOR SELECT
TO authenticated
USING (
  is_active = true OR
  has_role((SELECT auth.uid()), 'apssi'::app_role) OR
  has_role((SELECT auth.uid()), 'admin'::app_role)
);

DROP POLICY IF EXISTS "APSSI and admin manage cpd questions" ON public.cpd_questions;
CREATE POLICY "APSSI and admin manage cpd questions"
ON public.cpd_questions FOR ALL
TO authenticated
USING (
  has_role((SELECT auth.uid()), 'apssi'::app_role) OR
  has_role((SELECT auth.uid()), 'admin'::app_role)
)
WITH CHECK (
  has_role((SELECT auth.uid()), 'apssi'::app_role) OR
  has_role((SELECT auth.uid()), 'admin'::app_role)
);

DROP POLICY IF EXISTS "Coach reads own enrollments, APSSI reads all" ON public.cpd_course_enrollments;
CREATE POLICY "Coach reads own enrollments, APSSI reads all"
ON public.cpd_course_enrollments FOR SELECT
TO authenticated
USING (
  coach_user_id = (SELECT auth.uid()) OR
  has_role((SELECT auth.uid()), 'apssi'::app_role) OR
  has_role((SELECT auth.uid()), 'admin'::app_role)
);

DROP POLICY IF EXISTS "Coach enrolls self into cpd course" ON public.cpd_course_enrollments;
CREATE POLICY "Coach enrolls self into cpd course"
ON public.cpd_course_enrollments FOR INSERT
TO authenticated
WITH CHECK (coach_user_id = (SELECT auth.uid()));

INSERT INTO public.cpd_courses (id, title, category, format, date_start, date_end, venue, cpd_hours, quota, enrolled_count, status)
VALUES
  ('c1111111-1111-1111-1111-111111111101', 'Penyegaran Filanesia 2027: Fase Fondasi Grassroots (KU-6 s.d KU-12)', 'Pengembangan Pelatih', 'daring', '2027-01-15', '2027-01-16', 'Platform LMS APSSI Daring', 8.0, 50, 0, 'open'),
  ('c1111111-1111-1111-1111-111111111102', 'Workshop Child Safeguarding & Penanganan Darurat Medis Lapangan', 'Child Safeguarding', 'hybrid', '2027-02-05', '2027-02-06', 'Stadion Sidolig Bandung & Zoom Daring', 6.0, 40, 0, 'open'),
  ('c1111111-1111-1111-1111-111111111103', 'Taktik Periodisasi & Positional Play Tingkat Lanjut Lisensi B PSSI', 'Filanesia Spesifik', 'luring', '2027-02-20', '2027-02-22', 'Pusat Latihan Arcamanik Bandung', 16.0, 25, 0, 'open')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.cpd_materials (id, course_id, module_code, title, category, summary, content_body, estimated_minutes)
VALUES
  ('51111111-1111-1111-1111-111111111101', 'c1111111-1111-1111-1111-111111111101', 'FILANESIA-CPD-2026', 'Filanesia: 3 Momen Utama dan Struktur Sesi Pembinaan Usia Muda', 'Filanesia Spesifik', 'Konsep inti Filosofi Sepak Bola Indonesia dalam membangun penguasaan bola dan transisi terstruktur.', 'Filanesia membagi permainan ke dalam 3 Momen Inti: Menyerang, Bertahan, dan Transisi (Positif & Negatif). Pada usia dini, pelatih wajib menerapkan Small-Sided Games (SSG) 4v4 hingga 7v7 agar sentuhan bola maksimal dan kegembiraan bermain tetap terjaga.', 45),
  ('51111111-1111-1111-1111-111111111102', 'c1111111-1111-1111-1111-111111111102', 'SAFEGUARDING-2026', 'Panduan Safeguarding Anak & Kepatuhan Perlindungan Data (UU PDP No. 27/2022)', 'Child Safeguarding', 'Pedoman etika kepelatihan bebas perundungan, kekerasan fisik/verbal, serta perlindungan privasi identitas anak di media sosial.', 'Pelatih memiliki posisi kepercayaan (position of trust). Dilarang berkomunikasi privat secara tertutup dengan anak di bawah umur tanpa melibatkan orang tua/wali resmi. Pengambilan foto dan video dokumentasi wajib mengantongi Parental Consent.', 30)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.cpd_questions (id, module_code, question, options, correct_answer, explanation, points)
VALUES
  ('91111111-1111-1111-1111-111111111101', 'FILANESIA-CPD-2026', 'Dalam Filosofi Sepak Bola Indonesia (Filanesia), apa 3 Momen Utama yang menjadi fokus pembinaan usia muda?', '["Menyerang, Bertahan, dan Transisi (Positif & Negatif)","Pemanasan, Latihan Inti, dan Pendinginan","Kebugaran Fisik, Teknik Dasar, dan Taktik Tim","Babak Pertama, Babak Kedua, dan Perpanjangan Waktu"]'::jsonb, 0, 'Filanesia membagi permainan ke dalam 3 Momen: Menyerang, Bertahan, dan Transisi.', 25),
  ('91111111-1111-1111-1111-111111111102', 'FILANESIA-CPD-2026', 'Sesuai standar Child Safeguarding FIFA & UU PDP No. 27/2022, tindakan apa yang dilarang keras bagi pelatih?', '["Evaluasi video bersama seluruh skuad","Mengirim pesan teks pribadi di luar grup resmi yang melibatkan wali","Memberikan instruksi taktis di ruang ganti saat jeda laga","Mencatat daftar kehadiran latihan harian"]'::jsonb, 1, 'Pelatih dilarang berkomunikasi privat tertutup dengan atlet di bawah umur tanpa sepengetahuan orang tua/wali resmi.', 25),
  ('91111111-1111-1111-1111-111111111103', 'FILANESIA-CPD-2026', 'Berapa batas jam belajar berkelanjutan (CPD) tahunan yang diwajibkan APSSI untuk memvalidasi KTA digital pelatih aktif?', '["10 Jam","15 Jam","25 Jam","50 Jam"]'::jsonb, 2, 'Standar kepatuhan CPD APSSI tahunan adalah minimal 25 jam pelatihan, webinar, atau evaluasi terakreditasi.', 25),
  ('91111111-1111-1111-1111-111111111104', 'FILANESIA-CPD-2026', 'Pada fase pembinaan Grassroots KU-6 sampai KU-12, format latihan pertandingan terbaik menurut standar kurikulum Filanesia adalah?', '["Langsung 11v11 di lapangan besar","Small-Sided Games (4v4, 5v5, 7v7)","Fokus penuh pada ketahanan fisik lari jarak jauh tanpa bola","Menerapkan jebakan offside statis"]'::jsonb, 1, 'Format Small-Sided Games (SSG) memaksimalkan sentuhan bola, keputusan persepsi-aksi, serta keceriaan anak bermain.', 25)
ON CONFLICT (id) DO NOTHING;

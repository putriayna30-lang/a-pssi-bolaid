import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Award, BookOpen, CalendarDays, CheckCircle2, Download, Eye, FileCheck,
  GraduationCap, MapPin, Printer, Search, ShieldCheck, Trophy, Users, XCircle,
} from "lucide-react";
import { PageHeader, Panel, Stat, StatusBadge } from "@/components/boladid/ui-bits";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { courses } from "@/lib/boladid-data";
import { cn } from "@/lib/utils";
import { useRole } from "@/components/boladid/role-context";
import {
  createCPDCourse,
  createCPDMaterial,
  createCPDQuestion,
  enrollCPDCourse,
  fetchCPDCourses,
  fetchCPDMaterials,
  fetchCPDQuestions,
  fetchMyCPDEnrollments,
  fetchCoachDirectory,
  fetchOwnCoachLicense,
  submitCPDQuiz,
  type CPDCourse,
  type CPDMaterial,
  type CPDQuestionItem,
} from "@/lib/data-adapter";

const meta = "Direktori nasional pelatih berlisensi APSSI, portal rekomendasi turnamen Asprov PSSI, repositori regulasi resmi, dan program edukasi CPD.";

export const Route = createFileRoute("/app/education")({
  head: () => ({
    meta: [
      { title: "Direktori Nasional APSSI & Tata Kelola PSSI — A-PSSI BoladID" },
      { name: "description", content: meta },
      { property: "og:title", content: "Direktori Nasional APSSI & Tata Kelola PSSI — A-PSSI BoladID" },
      { property: "og:description", content: meta },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Page,
});

interface CoachMember {
  id: string;
  name: string;
  ktaNumber: string;
  license: "AFC Pro" | "Lisensi A AFC" | "Lisensi B PSSI" | "Lisensi C PSSI" | "Lisensi D Grassroots";
  dpd: string;
  club: string;
  cpdHours: number;
  cpdTarget: number;
  status: "verified" | "pending" | "rejected";
  expiresAt: string;
  safeguardingVerified: boolean;
  specialization: string;
  careerHistory: string[];
}

interface TournamentSanction {
  id: string;
  tournamentName: string;
  organizer: string;
  category: string;
  targetTeams: number;
  dates: string;
  venue: string;
  status: "approved" | "pending" | "revision";
  skNumber?: string;
  medicalCheck: boolean;
  fieldStandard: boolean;
  safeguardingPact: boolean;
  refereeOfficialCheck: boolean;
}

const initialCoaches: CoachMember[] = [
  { id: "c-1", name: "Indra Wijaya, S.Pd.", ktaNumber: "KTA-APSSI-32-004812", license: "Lisensi B PSSI", dpd: "DPD Jawa Barat (Kota Bandung)", club: "SSB Garuda Muda U-15", cpdHours: 28, cpdTarget: 25, status: "verified", expiresAt: "31 Des 2027", safeguardingVerified: true, specialization: "Youth Development & Filanesia Positional Play", careerHistory: ["Pelatih Kepala SSB Garuda Muda (2022–Sekarang)", "Asisten Pelatih Persib U-16 (2020–2022)"] },
  { id: "c-2", name: "Rahmat Santoso, M.Or.", ktaNumber: "KTA-APSSI-31-001920", license: "Lisensi A AFC", dpd: "DPD DKI Jakarta", club: "Persija EPA U-18", cpdHours: 32, cpdTarget: 30, status: "verified", expiresAt: "15 Agu 2028", safeguardingVerified: true, specialization: "Tactical Periodization & High-Press Transitions", careerHistory: ["Direktur Teknik Akademi Bina Taruna (2019–2023)", "Instruktur Kursus D PSSI"] },
  { id: "c-3", name: "Yudi Guntara", ktaNumber: "KTA-APSSI-32-003114", license: "Lisensi C PSSI", dpd: "DPD Jawa Barat (Kab. Bandung)", club: "SSB Saint Prima U-13", cpdHours: 18, cpdTarget: 25, status: "verified", expiresAt: "20 Mei 2027", safeguardingVerified: true, specialization: "Grassroots Fundamentals & Ball Mastery", careerHistory: ["Pelatih KU-12 SSB Saint Prima (2021–Sekarang)"] },
  { id: "c-4", name: "Bambang Pamungkas", ktaNumber: "KTA-APSSI-35-007721", license: "AFC Pro", dpd: "DPD Jawa Timur (Surabaya)", club: "Persebaya Youth Academy", cpdHours: 40, cpdTarget: 35, status: "verified", expiresAt: "30 Nov 2028", safeguardingVerified: true, specialization: "Elite Performance & Finishing Drills", careerHistory: ["Head of Academy Persebaya (2023–Sekarang)"] },
  { id: "c-5", name: "Dedi Suhendar", ktaNumber: "KTA-APSSI-32-009941", license: "Lisensi D Grassroots", dpd: "DPD Jawa Barat (Cimahi)", club: "Bina Putra Cimahi KU-10", cpdHours: 10, cpdTarget: 20, status: "pending", expiresAt: "28 Feb 2027", safeguardingVerified: false, specialization: "Fun Grassroots & Motoric Skills 5v5", careerHistory: ["Pelatih Grassroots Mandiri"] },
];

const initialSanctions: TournamentSanction[] = [
  { id: "snc-1", tournamentName: "Bandung Junior Premier League U-14", organizer: "PT Grassroots Kreasi Nusantara & SSB Prima", category: "KU-14 (11v11)", targetTeams: 16, dates: "14 Feb – 20 Mar 2027", venue: "Stadion Sidolig & Lapangan Arcamanik", status: "approved", skNumber: "SK-REK/042/ASPROV-JBR/XII/2026", medicalCheck: true, fieldStandard: true, safeguardingPact: true, refereeOfficialCheck: true },
  { id: "snc-2", tournamentName: "Festival Sepak Bola Usia Dini Priangan Timur U-11", organizer: "Askab PSSI Tasikmalaya", category: "KU-11 (7v7)", targetTeams: 24, dates: "10–12 Jan 2027", venue: "Stadion Dadaha Tasikmalaya", status: "pending", medicalCheck: true, fieldStandard: true, safeguardingPact: false, refereeOfficialCheck: true },
  { id: "snc-3", tournamentName: "Piala Bergilir Askab Bogor KU-16", organizer: "Asosiasi SSB Kabupaten Bogor", category: "KU-16 (11v11)", targetTeams: 20, dates: "25 Jan – 15 Feb 2027", venue: "Stadion Pakansari Luar", status: "revision", medicalCheck: false, fieldStandard: true, safeguardingPact: true, refereeOfficialCheck: false },
];

const regulationLibrary = [
  { id: "reg-1", title: "Statuta & Manual Regulasi Kompetisi Grassroots PSSI 2026", section: "Regulasi Kompetisi & Teknis Lapangan", date: "Revisi Oktober 2026", format: "Ringkasan teks · PDF sumber belum tersedia", summary: "Standar pertandingan berjenjang usia muda, dimensi lapangan 5v5, 7v7, dan 9v9, serta batasan menit bermain harian." },
  { id: "reg-2", title: "Pedoman Child Safeguarding & Perlindungan Pesepakbola Muda", section: "Perlindungan Anak & Kepatuhan Hukum", date: "Standar FIFA / UU PDP", format: "Ringkasan teks · PDF sumber belum tersedia", summary: "Pencegahan perundungan, kekerasan, perlindungan privasi identitas siswa, hak citra, dan kode etik pelatih." },
  { id: "reg-3", title: "SOP Medis Lapangan, Protokol Gegar Otak & Kesiapsiagaan AED", section: "Keselamatan & Darurat Medis Lapangan", date: "Edisi Medis PSSI 2026", format: "Ringkasan teks · PDF sumber belum tersedia", summary: "Standar tim medis, penggunaan AED, dan kartu Concussion Substitution pada turnamen resmi." },
  { id: "reg-4", title: "Petunjuk Teknis Akreditasi SSB Bintang 1–3 PSSI", section: "Standarisasi Lembaga & Tata Kelola", date: "Panduan Asosiasi 2026", format: "Ringkasan teks · PDF sumber belum tersedia", summary: "Kelayakan hukum, kurikulum Filanesia, rasio pelatih ber-KTA, gawat darurat, dan tata kelola finansial." },
];

interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

const cpdQuestions: QuizQuestion[] = [
  { id: 1, question: "Dalam Filosofi Sepak Bola Indonesia (Filanesia), apa 3 Momen Utama yang menjadi fokus pembinaan usia muda?", options: ["Menyerang, Bertahan, dan Transisi (Positif & Negatif)", "Pemanasan, Latihan Inti, dan Pendinginan", "Kebugaran Fisik, Teknik Dasar, dan Taktik Tim", "Babak Pertama, Babak Kedua, dan Perpanjangan Waktu"], correctAnswer: 0, explanation: "Filanesia membagi permainan ke dalam 3 Momen: Menyerang, Bertahan, dan Transisi." },
  { id: 2, question: "Sesuai safeguarding anak FIFA & UU PDP No. 27/2022, tindakan apa yang dilarang bagi pelatih?", options: ["Evaluasi video bersama seluruh skuad", "Mengirim pesan teks pribadi di luar grup resmi yang melibatkan wali", "Memberikan instruksi taktis di ruang ganti saat jeda", "Mencatat kehadiran latihan harian"], correctAnswer: 1, explanation: "Pelatih dilarang berkomunikasi privat tertutup dengan anak di bawah umur tanpa pendampingan wali." },
  { id: 3, question: "Berapa jam CPD tahunan yang diwajibkan APSSI untuk memvalidasi KTA digital?", options: ["10 Jam", "15 Jam", "25 Jam", "50 Jam"], correctAnswer: 2, explanation: "Standar tahunan CPD APSSI adalah minimal 25 jam pelatihan, workshop, atau webinar terakreditasi." },
  { id: 4, question: "Pada fase Grassroots KU-6 sampai KU-12, format pertandingan terbaik menurut Filanesia?", options: ["Langsung 11v11", "Small-Sided Games (4v4, 5v5, 7v7)", "Fokus penuh pada ketahanan fisik tanpa bola", "Menerapkan jebakan offside ketat"], correctAnswer: 1, explanation: "Small-Sided Games memaksimalkan sentuhan bola dan keputusan individu anak." },
];

const educationTabsByRole = {
  coach: [
    { value: "cpd", label: "Modul CPD & Kuis" },
    { value: "regulations", label: "Pedoman Teknis & Regulasi" },
  ],
  apssi: [
    { value: "directory", label: "Direktori Pelatih" },
    { value: "manage_courses", label: "Katalog Kursus" },
    { value: "manage_materials", label: "Materi CPD" },
    { value: "manage_questions", label: "Bank Soal Kuis" },
    { value: "standards", label: "Kurikulum SSB" },
    { value: "regulations", label: "Regulasi Resmi" },
  ],
  pssi: [
    { value: "sanctions", label: "Rekomendasi Turnamen Daerah" },
    { value: "safeguarding", label: "Pakta Safeguarding" },
    { value: "regulations", label: "Regulasi & Manual Disiplin" },
  ],
} as const;

const generalEducationTabs = [{ value: "regulations", label: "Regulasi & Standar Sepak Bola Usia Dini" }];

function Page() {
  const { role } = useRole();
  const [requestedTab, setRequestedTab] = useState("directory");
  const educationTabs = role === "coach"
    ? educationTabsByRole.coach
    : role === "apssi"
      ? educationTabsByRole.apssi
      : role === "pssi"
        ? educationTabsByRole.pssi
        : generalEducationTabs;
  const defaultTab = educationTabs[0]?.value ?? "regulations";
  const activeTab = educationTabs.some((tab) => tab.value === requestedTab) ? requestedTab : defaultTab;
  const [coaches, setCoaches] = useState<CoachMember[]>(initialCoaches);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLicenseFilter, setSelectedLicenseFilter] = useState("all");
  const [selectedDpdFilter, setSelectedDpdFilter] = useState("all");
  const [selectedCoachDetail, setSelectedCoachDetail] = useState<CoachMember | null>(null);
  const [sanctions, setSanctions] = useState<TournamentSanction[]>(initialSanctions);
  const [evaluatingSanction, setEvaluatingSanction] = useState<TournamentSanction | null>(null);
  const [registeredCourses, setRegisteredCourses] = useState<string[]>([]);
  const [isQuizModalOpen, setIsQuizModalOpen] = useState(false);
  const [isCertificateOpen, setIsCertificateOpen] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({});
  const [isQuizFinished, setIsQuizFinished] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [ownLicense, setOwnLicense] = useState<Awaited<ReturnType<typeof fetchOwnCoachLicense>>>(null);
  const [isOwnLicenseLoading, setIsOwnLicenseLoading] = useState(false);
  const [savedCertificateNumber, setSavedCertificateNumber] = useState<string | null>(null);
  const [isCertificateSaved, setIsCertificateSaved] = useState(false);
  const [cpdCourses, setCpdCourses] = useState<CPDCourse[]>([]);
  const [cpdMaterials, setCpdMaterials] = useState<CPDMaterial[]>([]);
  const [cpdQuestionsList, setCpdQuestionsList] = useState<CPDQuestionItem[]>([]);
  const [isCpdCloudConnected, setIsCpdCloudConnected] = useState(false);
  const [isNewCourseOpen, setIsNewCourseOpen] = useState(false);
  const [isNewMaterialOpen, setIsNewMaterialOpen] = useState(false);
  const [isNewQuestionOpen, setIsNewQuestionOpen] = useState(false);
  const [courseForm, setCourseForm] = useState({ title: "", category: "Pengembangan Pelatih", format: "daring", dateStart: "", dateEnd: "", venue: "Daring via Zoom / LMS PSSI", cpdHours: 4, quota: 30 });
  const [materialForm, setMaterialForm] = useState({ moduleCode: "FILANESIA-CPD-2026", title: "", category: "Filanesia Spesifik", summary: "", contentBody: "", estimatedMinutes: 30 });
  const [questionForm, setQuestionForm] = useState({ moduleCode: "FILANESIA-CPD-2026", question: "", options: ["", "", "", ""], correctAnswer: 0, explanation: "" });

  useEffect(() => {
    let active = true;
    void Promise.all([
      fetchCPDCourses(),
      fetchCPDMaterials(),
      fetchCPDQuestions(),
      fetchMyCPDEnrollments(),
    ]).then(([courseResult, materialResult, questionResult, enrollmentIds]) => {
      if (!active) return;
      setCpdCourses(courseResult.courses);
      setCpdMaterials(materialResult.materials);
      setCpdQuestionsList(questionResult.questions);
      setRegisteredCourses(enrollmentIds);
      setIsCpdCloudConnected(courseResult.hasCloudData || materialResult.hasCloudData || questionResult.hasCloudData);
    });
    return () => { active = false; };
  }, [role]);

  useEffect(() => {
    if (role !== "coach") {
      setOwnLicense(null);
      return;
    }

    let active = true;
    setIsOwnLicenseLoading(true);
    void fetchOwnCoachLicense()
      .then((license) => {
        if (active) setOwnLicense(license);
      })
      .finally(() => {
        if (active) setIsOwnLicenseLoading(false);
      });

    return () => {
      active = false;
    };
  }, [role]);

  const isOwnLicenseValid = Boolean(
    ownLicense?.is_active && ownLicense.valid_until >= new Date().toISOString().slice(0, 10),
  );

  useEffect(() => {
    void fetchCoachDirectory().then((result) => {
      if (!result.hasCloudData) return;
      setCoaches((current) => result.coaches.map((license) => {
        const fallback = current.find((coach) => coach.ktaNumber === license.kta_number);
        const levelMap: Record<string, CoachMember["license"]> = {
          A: "Lisensi A AFC",
          B: "Lisensi B PSSI",
          C: "Lisensi C PSSI",
          D: "Lisensi D Grassroots",
          Pro: "AFC Pro",
        };
        return {
          id: license.id,
          name: fallback?.name ?? `Pelatih KTA ${license.kta_number}`,
          ktaNumber: license.kta_number,
          license: levelMap[license.license_level] ?? "Lisensi D Grassroots",
          dpd: fallback?.dpd ?? "Asprov terdaftar",
          club: fallback?.club ?? "Afiliasi belum diisi",
          cpdHours: Number(license.cpd_hours),
          cpdTarget: 25,
          status: "verified",
          expiresAt: new Date(license.valid_until).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }),
          safeguardingVerified: true,
          specialization: fallback?.specialization ?? "Pembaruan lisensi kepelatihan",
          careerHistory: fallback?.careerHistory ?? [],
        };
      }));
    });
  }, []);

  const filteredCoaches = coaches.filter((coach) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch = coach.name.toLowerCase().includes(query) || coach.club.toLowerCase().includes(query) || coach.ktaNumber.toLowerCase().includes(query);
    const matchesLicense = selectedLicenseFilter === "all" || coach.license === selectedLicenseFilter;
    const matchesDpd = selectedDpdFilter === "all" || coach.dpd.includes(selectedDpdFilter);
    return matchesSearch && matchesLicense && matchesDpd;
  });

  const handleApproveSanction = (id: string) => {
    const currentYear = new Date().getFullYear();
    const generatedSk = `SK-REK/${Math.floor(100 + Math.random() * 900)}/ASPROV-JBR/XII/${currentYear}`;
    setSanctions((current) => current.map((item) => item.id === id ? { ...item, status: "approved", skNumber: generatedSk } : item));
    toast.success("Rekomendasi Turnamen Disetujui!", { description: `SK Nomor ${generatedSk} diterbitkan untuk kalender resmi PSSI Jawa Barat.` });
    setEvaluatingSanction(null);
  };

  const displayCourses = cpdCourses.length
    ? cpdCourses.map((course) => ({
        id: course.id,
        title: course.title,
        category: course.category,
        format: course.format,
        date: `${new Date(course.dateStart).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })} – ${new Date(course.dateEnd).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}`,
        seats: `${course.enrolledCount} / ${course.quota} peserta`,
        cpdHours: course.cpdHours,
      }))
    : courses.map((course) => ({
        id: course.title,
        title: course.title,
        category: course.category,
        format: course.format,
        date: course.date,
        seats: course.seats,
        cpdHours: 0,
      }));

  const activeQuizQuestions = cpdQuestionsList.length
    ? cpdQuestionsList.map((question) => ({
        id: question.id,
        question: question.question,
        options: question.options,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation,
      }))
    : cpdQuestions;

  const refreshCpdData = async () => {
    const [courseResult, materialResult, questionResult] = await Promise.all([
      fetchCPDCourses(), fetchCPDMaterials(), fetchCPDQuestions(),
    ]);
    setCpdCourses(courseResult.courses);
    setCpdMaterials(materialResult.materials);
    setCpdQuestionsList(questionResult.questions);
    setIsCpdCloudConnected(courseResult.hasCloudData || materialResult.hasCloudData || questionResult.hasCloudData);
  };

  const handleCreateCourse = async () => {
    if (!courseForm.title.trim() || !courseForm.dateStart || !courseForm.dateEnd) {
      toast.error("Lengkapi judul, tanggal mulai, dan tanggal selesai kursus.");
      return;
    }
    try {
      await createCPDCourse(courseForm);
      await refreshCpdData();
      setIsNewCourseOpen(false);
      toast.success("Kursus CPD berhasil diterbitkan.");
    } catch (error) {
      toast.error("Gagal menerbitkan kursus", { description: error instanceof Error ? error.message : undefined });
    }
  };

  const handleCreateMaterial = async () => {
    if (!materialForm.title.trim() || !materialForm.summary.trim() || !materialForm.contentBody.trim()) {
      toast.error("Lengkapi judul, ringkasan, dan isi materi.");
      return;
    }
    try {
      await createCPDMaterial(materialForm);
      await refreshCpdData();
      setIsNewMaterialOpen(false);
      toast.success("Materi pembelajaran CPD berhasil ditambahkan.");
    } catch (error) {
      toast.error("Gagal menambahkan materi", { description: error instanceof Error ? error.message : undefined });
    }
  };

  const handleCreateQuestion = async () => {
    if (!questionForm.question.trim() || questionForm.options.some((option) => !option.trim()) || !questionForm.explanation.trim()) {
      toast.error("Lengkapi soal, empat pilihan jawaban, dan penjelasan.");
      return;
    }
    try {
      await createCPDQuestion(questionForm);
      await refreshCpdData();
      setIsNewQuestionOpen(false);
      toast.success("Pertanyaan kuis CPD berhasil ditambahkan.");
    } catch (error) {
      toast.error("Gagal menambahkan pertanyaan", { description: error instanceof Error ? error.message : undefined });
    }
  };

  const handleDownloadDoc = (title: string) => {
    const regulation = regulationLibrary.find((item) => item.title === title);
    const text = [
      "RINGKASAN INFORMASI REGULASI PSSI / APSSI",
      `Judul: ${title}`,
      regulation ? `Kategori: ${regulation.section}` : "Kategori: Buku saku regulasi",
      regulation?.summary ?? "Ringkasan regulasi sepak bola usia dini.",
      "",
      "Catatan: PDF sumber resmi belum tersedia di aplikasi. Berkas ini adalah ringkasan informasi, bukan dokumen resmi atau salinan bertanda tangan.",
    ].join("\n");
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title.toLowerCase().replace(/[^a-z0-9]/g, "-")}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Ringkasan Regulasi Diunduh");
  };

  return (
    <>
      <PageHeader
        title={role === "coach" ? "Portal Lisensi & Edukasi CPD Pelatih" : role === "apssi" ? "Konsol Direktori & Standarisasi Pelatih APSSI" : role === "pssi" ? "Portal Rekomendasi Turnamen & Regulasi Asprov" : "Regulasi & Standar Sepak Bola Usia Dini PSSI / APSSI"}
        subtitle={role === "coach" ? "Pantau kepatuhan jam belajar CPD, masa berlaku lisensi, dan sertifikasi kepelatihan mandiri." : role === "apssi" ? "Tata kelola data pelatih nasional berlisensi di 38 DPD, nomor registrasi KTA, dan standarisasi kurikulum." : role === "pssi" ? "Verifikasi kelaikan turnamen sepak bola daerah, penerbitan SK Rekomendasi resmi, dan manual disiplin." : "Repositori dokumen resmi regulasi dan standar pembinaan sepak bola usia dini."}
        actions={
          role === "coach" ? (
            <Button size="sm" onClick={() => setRequestedTab("cpd")}><GraduationCap className="mr-1.5 h-4 w-4" />Buka Modul CPD</Button>
          ) : role === "apssi" ? (
            <Button size="sm" onClick={() => setRequestedTab("directory")}><Users className="mr-1.5 h-4 w-4" />Cari Pelatih</Button>
          ) : role === "pssi" ? (
            <Button size="sm" onClick={() => setRequestedTab("sanctions")}><FileCheck className="mr-1.5 h-4 w-4" />Tinjau Rekomendasi</Button>
          ) : (
            <Button variant="outline" size="sm" onClick={() => handleDownloadDoc("Statuta Grassroots PSSI 2026")}><Download className="mr-1.5 h-4 w-4" />Unduh Ringkasan Regulasi</Button>
          )
        }
      />

      {role === "coach" ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label="Total Jam CPD" value={isOwnLicenseLoading ? "Memuat..." : `${Number(ownLicense?.cpd_hours ?? 0)} / 25 Jam Target`} hint="Berdasarkan lisensi akun aktif" />
          <Stat label="Lisensi Aktif" value={isOwnLicenseValid ? `Lisensi ${ownLicense?.license_level} PSSI` : ownLicense ? "Lisensi tidak aktif" : "Belum terhubung"} hint={ownLicense ? `Berlaku sampai ${new Date(ownLicense.valid_until).toLocaleDateString("id-ID")}` : "Tidak ada lisensi pada akun ini"} />
          <Stat label="Kepatuhan Safeguarding" value="Perlu verifikasi" hint="Status pakta belum terhubung ke profil lisensi" />
        </div>
      ) : role === "apssi" ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label="Cakupan Direktori" value="38 DPD" hint="Jaringan pelatih nasional" />
          <Stat label="Pelatih Terdaftar" value="12.480 KTA" hint="Rekap direktori nasional" />
          <Stat label="Memenuhi Target CPD" value="9.824 Orang" hint="Target minimal 25 jam / tahun" />
        </div>
      ) : role === "pssi" ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label="Permohonan Rekomendasi" value={`${sanctions.length} Event`} hint="Dalam daftar evaluasi Asprov" />
          <Stat label="Menunggu Pemeriksaan" value={`${sanctions.filter((item) => item.status === "pending").length} Event`} hint="Standar medis dan lapangan" />
          <Stat label="Pakta Safeguarding" value={`${sanctions.filter((item) => item.safeguardingPact).length} / ${sanctions.length}`} hint="Permohonan dengan pakta tercatat" />
        </div>
      ) : null}

      {(role === "apssi" || role === "coach") && (
        <Badge variant="outline" className="mt-4 border-emerald-500/40 bg-emerald-500/10 text-emerald-700">
          {isCpdCloudConnected ? "Terhubung Supabase" : "Fallback data lokal"}
        </Badge>
      )}

      <Tabs value={activeTab} onValueChange={setRequestedTab} className="mt-6 space-y-6">
        <div className="overflow-x-auto pb-1">
          <TabsList className="inline-flex h-auto w-max min-w-full justify-start gap-1 rounded-lg bg-muted/50 p-1">
            {educationTabs.map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="shrink-0 whitespace-nowrap px-3 py-2 text-xs font-medium"
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value="directory" className="space-y-6">
          <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center">
            <div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input placeholder="Cari nama pelatih, klub/SSB, atau nomor KTA APSSI..." value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} className="pl-9" /></div>
            <select value={selectedLicenseFilter} onChange={(event) => setSelectedLicenseFilter(event.target.value)} className="rounded-md border bg-background px-3 py-2 text-xs font-medium"><option value="all">Semua Lisensi</option><option value="AFC Pro">AFC Pro</option><option value="Lisensi A AFC">Lisensi A AFC</option><option value="Lisensi B PSSI">Lisensi B PSSI</option><option value="Lisensi C PSSI">Lisensi C PSSI</option><option value="Lisensi D Grassroots">Lisensi D Grassroots</option></select>
            <select value={selectedDpdFilter} onChange={(event) => setSelectedDpdFilter(event.target.value)} className="rounded-md border bg-background px-3 py-2 text-xs font-medium"><option value="all">Semua Wilayah DPD</option><option value="Jawa Barat">DPD Jawa Barat</option><option value="DKI Jakarta">DPD DKI Jakarta</option><option value="Jawa Timur">DPD Jawa Timur</option></select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCoaches.map((coach) => (
              <article key={coach.id} className="flex flex-col justify-between rounded-xl border bg-card p-4 shadow-sm">
                <div>
                  <div className="flex items-start justify-between gap-2"><Badge className="border-primary/30 bg-primary/10 text-primary">{coach.license}</Badge><StatusBadge status={coach.status} /></div>
                  <div className="mt-3 flex items-center gap-3"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-secondary font-display text-base font-extrabold text-primary">{coach.name.split(" ").slice(0, 2).map((part) => part[0]).join("")}</div><div className="min-w-0"><h3 className="truncate font-bold">{coach.name}</h3><p className="font-mono text-[11px] text-muted-foreground">{coach.ktaNumber}</p></div></div>
                  <div className="mt-4 space-y-1.5 text-xs text-muted-foreground"><div className="flex gap-1.5"><MapPin className="h-3.5 w-3.5 shrink-0 text-accent" /><span>{coach.dpd}</span></div><div className="flex gap-1.5"><Award className="h-3.5 w-3.5 shrink-0 text-accent" /><span>Klub Aktif: <strong className="text-foreground">{coach.club}</strong></span></div></div>
                  <div className="mt-4 rounded-lg bg-secondary/30 p-2.5"><div className="mb-1 flex justify-between text-xs"><span className="text-muted-foreground">Jam CPD</span><strong>{coach.cpdHours} / {coach.cpdTarget} Jam</strong></div><Progress value={Math.min(100, (coach.cpdHours / coach.cpdTarget) * 100)} className="h-1.5" /></div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t pt-3"><span className="text-[11px] text-muted-foreground">Berlaku s.d. {coach.expiresAt}</span><Button size="sm" variant="outline" onClick={() => setSelectedCoachDetail(coach)}><Eye className="mr-1 h-3.5 w-3.5" />Portofolio</Button></div>
              </article>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="manage_courses" className="space-y-4">
          <Panel title="Katalog Kursus & Workshop CPD" subtitle="Kelola kursus nasional dan workshop pengembangan pelatih." action={<Button size="sm" onClick={() => setIsNewCourseOpen(true)}>+ Terbitkan Kursus Baru</Button>}>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {displayCourses.map((course) => (
                <article key={course.id} className="rounded-xl border bg-card p-4">
                  <Badge variant="outline">{course.category}</Badge>
                  <h3 className="mt-3 font-bold">{course.title}</h3>
                  <p className="mt-2 text-xs text-muted-foreground">Format: {course.format}</p>
                  <p className="mt-1 text-xs text-muted-foreground">Tanggal: {course.date}</p>
                  <p className="mt-1 text-xs text-muted-foreground">Peserta: {course.seats}</p>
                  {course.cpdHours > 0 && <p className="mt-1 text-xs font-semibold text-primary">{course.cpdHours} jam CPD</p>}
                </article>
              ))}
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="manage_materials" className="space-y-4">
          <Panel title="Materi Pembelajaran CPD" subtitle="Panduan dan modul resmi Filanesia serta Child Safeguarding." action={<Button size="sm" onClick={() => setIsNewMaterialOpen(true)}>+ Tambah Materi Modul</Button>}>
            <div className="grid gap-4 md:grid-cols-2">
              {cpdMaterials.length ? cpdMaterials.map((material) => (
                <article key={material.id} className="rounded-xl border bg-card p-4">
                  <Badge variant="outline">{material.moduleCode}</Badge>
                  <h3 className="mt-3 font-bold">{material.title}</h3>
                  <p className="mt-2 text-xs text-muted-foreground">{material.summary}</p>
                  <details className="mt-3 text-xs"><summary className="cursor-pointer font-semibold">Pratinjau Isi Materi</summary><p className="mt-2 leading-relaxed text-muted-foreground">{material.contentBody}</p></details>
                </article>
              )) : <Panel className="p-5"><p className="text-sm text-muted-foreground">Belum ada materi cloud. Gunakan tombol tambah untuk menerbitkan modul baru.</p></Panel>}
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="manage_questions" className="space-y-4">
          <Panel title="Bank Soal Kuis CPD" subtitle="Kelola pertanyaan evaluasi dan kunci jawaban untuk modul Filanesia." action={<Button size="sm" onClick={() => setIsNewQuestionOpen(true)}>+ Tambah Pertanyaan Kuis</Button>}>
            <div className="space-y-3">
              {activeQuizQuestions.map((question, questionIndex) => (
                <article key={question.id} className="rounded-xl border bg-card p-4">
                  <div className="flex items-start justify-between gap-3"><strong className="text-sm">{questionIndex + 1}. {question.question}</strong><Badge variant="outline">{question.correctAnswer === -1 ? "Isi baru" : "Aktif"}</Badge></div>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">{question.options.map((option, optionIndex) => <div key={option} className={cn("rounded-md border p-2 text-xs", optionIndex === question.correctAnswer && "border-emerald-500 bg-emerald-500/10")}>{String.fromCharCode(65 + optionIndex)}. {option}{optionIndex === question.correctAnswer && <CheckCircle2 className="ml-2 inline h-3.5 w-3.5 text-emerald-600" />}</div>)}</div>
                </article>
              ))}
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="standards" className="space-y-6">
          <Panel title="Standarisasi Kurikulum Pembinaan Nasional" subtitle="Acuan kurikulum, akreditasi, dan perlindungan pemain usia dini di seluruh DPD.">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border p-4"><div className="text-xs font-semibold uppercase text-muted-foreground">Kurikulum</div><div className="mt-1 font-bold">Filanesia berjenjang</div><p className="mt-2 text-xs text-muted-foreground">Evaluasi kesesuaian program dan kelompok usia.</p></div>
              <div className="rounded-lg border p-4"><div className="text-xs font-semibold uppercase text-muted-foreground">Akreditasi</div><div className="mt-1 font-bold">Standar SSB Bintang 1–3</div><p className="mt-2 text-xs text-muted-foreground">Kelayakan legal, fasilitas, dan rasio pelatih.</p></div>
              <div className="rounded-lg border p-4"><div className="text-xs font-semibold uppercase text-muted-foreground">Pengembangan</div><div className="mt-1 font-bold">Pemetaan CPD nasional</div><p className="mt-2 text-xs text-muted-foreground">Pemantauan capaian belajar berkelanjutan pelatih.</p></div>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="sanctions" className="space-y-6">
          <Panel title="Permohonan Rekomendasi Resmi Turnamen Grassroots" subtitle="Legitimasi turnamen usia dini di wilayah Asprov PSSI Jawa Barat" action={<Badge variant="outline" className="border-accent text-accent">Kewenangan Asprov & Askab PSSI</Badge>}>
            <div className="space-y-4">
              {sanctions.map((sanction) => (
                <div key={sanction.id} className="space-y-4 rounded-xl border bg-card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-3"><div><div className="flex items-center gap-2"><span className="text-xs font-bold uppercase text-accent">{sanction.category}</span>{sanction.skNumber && <Badge className="border-success/40 bg-success/15 font-mono text-success">{sanction.skNumber}</Badge>}</div><h3 className="mt-1 font-bold">{sanction.tournamentName}</h3><p className="text-xs text-muted-foreground">Penyelenggara: {sanction.organizer} · Target: {sanction.targetTeams} Tim</p></div><div className="flex gap-2"><StatusBadge status={sanction.status === "approved" ? "verified" : sanction.status === "revision" ? "revision" : "pending"} /><Button size="sm" variant="outline" onClick={() => setEvaluatingSanction(sanction)}>Verifikasi Syarat</Button></div></div>
                  <div className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4"><div className="rounded-lg border bg-secondary/20 p-3"><span className="block text-[10px] font-bold uppercase text-muted-foreground">Jadwal & Venue</span><strong className="mt-1 block">{sanction.dates}</strong><span className="text-muted-foreground">{sanction.venue}</span></div><div className="rounded-lg border bg-secondary/20 p-3"><span className="block text-[10px] font-bold uppercase text-muted-foreground">Tenaga Medis & AED</span><strong className={cn("mt-1 block", sanction.medicalCheck ? "text-success" : "text-destructive")}>{sanction.medicalCheck ? "Standar Medis Lengkap" : "Belum Ada Standar AED"}</strong></div><div className="rounded-lg border bg-secondary/20 p-3"><span className="block text-[10px] font-bold uppercase text-muted-foreground">Child Safeguarding</span><strong className={cn("mt-1 block", sanction.safeguardingPact ? "text-success" : "text-warning-foreground")}>{sanction.safeguardingPact ? "Pakta Integritas Terisi" : "Menunggu Berkas Wali"}</strong></div><div className="rounded-lg border bg-secondary/20 p-3"><span className="block text-[10px] font-bold uppercase text-muted-foreground">Perangkat Laga PSSI</span><strong className={cn("mt-1 block", sanction.refereeOfficialCheck ? "text-success" : "text-destructive")}>{sanction.refereeOfficialCheck ? "Wasit Berlisensi C1/C2" : "Perangkat Belum Terdaftar"}</strong></div></div>
                </div>
              ))}
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="safeguarding" className="space-y-6">
          <Panel title="Pakta Safeguarding Turnamen Daerah" subtitle="Pemeriksaan perlindungan pemain muda sebelum rekomendasi Asprov diterbitkan.">
            <div className="space-y-3">
              {["Kebijakan perlindungan anak dan kanal pelaporan insiden", "Penanggung jawab safeguarding selama kegiatan", "Persetujuan wali dan tata kelola dokumentasi pemain", "Protokol respons medis dan keselamatan venue"].map((item) => (
                <div key={item} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
                  <span>{item}</span><Badge variant="outline">Wajib diverifikasi</Badge>
                </div>
              ))}
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="regulations" className="space-y-6">
          <Panel title="Repositori Dokumen Resmi Regulasi PSSI & APSSI" action={<BookOpen className="h-4 w-4 text-muted-foreground" />}><div className="grid gap-4 lg:grid-cols-2">{regulationLibrary.map((regulation) => <article key={regulation.id} className="flex flex-col justify-between space-y-4 rounded-xl border bg-card p-5"><div><div className="flex items-center justify-between text-xs"><Badge variant="secondary">{regulation.section}</Badge><span className="text-muted-foreground">{regulation.date}</span></div><h3 className="mt-3 font-bold">{regulation.title}</h3><p className="mt-2 text-xs leading-relaxed text-muted-foreground">{regulation.summary}</p></div><div className="flex items-center justify-between border-t pt-3"><span className="font-mono text-[11px] text-primary">{regulation.format}</span><Button size="sm" variant="outline" onClick={() => handleDownloadDoc(regulation.title)}><Download className="mr-1.5 h-3.5 w-3.5" />Unduh Dokumen</Button></div></article>)}</div></Panel>
        </TabsContent>

        <TabsContent value="cpd" className="space-y-6">
          <Panel className="border-primary/30 bg-primary/5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="grid h-12 w-12 place-items-center rounded-xl border bg-card text-accent"><GraduationCap className="h-6 w-6" /></div>
                <div>
                  <span className="text-xs font-semibold uppercase text-muted-foreground">Lisensi pada akun Anda</span>
                  <h3 className="mt-1 text-xl font-black">{ownLicense ? `Lisensi ${ownLicense.license_level} PSSI` : isOwnLicenseLoading ? "Memuat lisensi..." : "Lisensi belum terhubung"}</h3>
                  <p className="text-xs text-muted-foreground">KTA: {ownLicense?.kta_number ?? "Belum tercatat"}</p>
                </div>
              </div>
              <StatusBadge status={isOwnLicenseValid ? "verified" : ownLicense ? "expired" : "pending"} />
            </div>
            <div className="mt-5 border-t pt-4">
              <div className="mb-2 flex justify-between gap-3 text-sm"><span className="font-semibold">Progres Jam CPD Tahunan</span><span className="font-bold text-primary">{Number(ownLicense?.cpd_hours ?? 0)} / 25 Jam</span></div>
              <Progress value={Math.min(100, (Number(ownLicense?.cpd_hours ?? 0) / 25) * 100)} className="h-2" />
              <p className="mt-2 text-xs text-muted-foreground">{ownLicense ? `Masa berlaku sampai ${new Date(ownLicense.valid_until).toLocaleDateString("id-ID")}.` : "Data lisensi dan CPD akan muncul setelah terhubung ke akun pelatih."}</p>
            </div>
          </Panel>
          <Panel title="Materi Persiapan Evaluasi">
            {cpdMaterials.length ? (
              <div className="grid gap-3 md:grid-cols-2">
                {cpdMaterials.map((material) => (
                  <article key={material.id} className="rounded-lg border p-4">
                    <Badge variant="outline">{material.moduleCode}</Badge>
                    <h3 className="mt-2 font-bold">{material.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{material.summary}</p>
                    <details className="mt-3 text-xs"><summary className="cursor-pointer font-semibold">Baca Ringkas Materi</summary><p className="mt-2 text-muted-foreground">{material.contentBody}</p></details>
                    <p className="mt-3 text-xs text-muted-foreground">Estimasi: {material.estimatedMinutes} menit</p>
                  </article>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Materi persiapan belum tersedia dari cloud. Materi fallback regulasi tetap dapat dibaca pada tab Regulasi.</p>
            )}
          </Panel>
          <Panel title="Katalog Kursus & Workshop Kepelatihan Resmi">
            <div className="grid gap-4 sm:grid-cols-3">
              {displayCourses.map((course) => {
                const isRegistered = registeredCourses.includes(course.id);
                return (
                  <article key={course.id} className="flex flex-col justify-between rounded-xl border bg-card p-4">
                    <div>
                      <div className="flex items-center justify-between"><span className="text-[11px] font-bold uppercase text-accent">{course.category}</span><Badge variant="outline">{course.format}</Badge></div>
                      <h3 className="mt-2.5 font-bold">{course.title}</h3>
                      <p className="mt-2 flex gap-1.5 text-xs text-muted-foreground"><CalendarDays className="h-3.5 w-3.5" />{course.date}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{course.seats}</p>
                    </div>
                    <Button
                      size="sm"
                      disabled={isRegistered}
                      onClick={async () => {
                        if (cpdCourses.length) {
                          try {
                            await enrollCPDCourse(course.id);
                            setRegisteredCourses((current) => [...current, course.id]);
                            toast.success("Pendaftaran Kursus Berhasil", { description: "Pendaftaran tersimpan di Supabase Cloud." });
                          } catch (error) {
                            toast.error("Pendaftaran kursus belum tersimpan", { description: error instanceof Error ? error.message : undefined });
                          }
                        } else {
                          setRegisteredCourses((current) => [...current, course.id]);
                          toast.success("Pendaftaran Kursus Dicatat", { description: "Fallback lokal, belum tersinkron ke cloud." });
                        }
                      }}
                      className="mt-4 w-full"
                    >
                      {isRegistered ? "Terdaftar Resmi (Cloud)" : "Daftar Kursus"}
                    </Button>
                    <Button size="sm" onClick={() => { setCurrentQuestionIndex(0); setUserAnswers({}); setIsQuizFinished(false); setIsQuizModalOpen(true); }} className="mt-3 w-full gap-1.5"><GraduationCap className="h-4 w-4" />Mulai Ujian CPD &amp; Dapatkan Sertifikat (+5 Jam)</Button>
                  </article>
                );
              })}
            </div>
          </Panel>
        </TabsContent>
      </Tabs>

      {role === "coach" && (
      <Dialog open={isQuizModalOpen} onOpenChange={setIsQuizModalOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><GraduationCap className="h-5 w-5 text-primary" />Evaluasi Kompetensi CPD: Filanesia & Child Safeguarding</DialogTitle>
            <DialogDescription>Jawab 4 pertanyaan studi kasus. Nilai minimal kelulusan adalah 75%.</DialogDescription>
          </DialogHeader>

          {!isQuizFinished ? (
            <div className="space-y-4 py-3">
              <div className="flex justify-between border-b pb-2 text-xs text-muted-foreground"><span>Soal {currentQuestionIndex + 1} dari {activeQuizQuestions.length}</span><span className="font-semibold text-primary">Standar Akreditasi APSSI</span></div>
              <h4 className="text-sm font-semibold leading-relaxed">{activeQuizQuestions[currentQuestionIndex]?.question}</h4>
              <div className="space-y-2">{activeQuizQuestions[currentQuestionIndex]?.options.map((option, optionIndex) => (
                <button key={option} type="button" onClick={() => { setUserAnswers((current) => ({ ...current, [currentQuestionIndex]: optionIndex })); toast.info(`Jawaban ${String.fromCharCode(65 + optionIndex)} dipilih`); }} className={cn("w-full rounded-lg border p-3 text-left text-xs transition", userAnswers[currentQuestionIndex] === optionIndex ? "border-primary bg-primary/10 font-semibold text-primary" : "hover:bg-secondary")}><span className="mr-2 font-mono font-bold">{String.fromCharCode(65 + optionIndex)}.</span>{option}</button>
              ))}</div>
              <div className="flex justify-between pt-2">
                <Button variant="outline" size="sm" disabled={currentQuestionIndex === 0} onClick={() => setCurrentQuestionIndex((current) => current - 1)}>Sebelumnya</Button>
                {currentQuestionIndex < activeQuizQuestions.length - 1 ? (
                  <Button size="sm" disabled={userAnswers[currentQuestionIndex] === undefined} onClick={() => setCurrentQuestionIndex((current) => current + 1)}>Selanjutnya</Button>
                ) : (
                  <Button size="sm" disabled={userAnswers[currentQuestionIndex] === undefined} onClick={() => {
                    let correctCount = 0;
                    activeQuizQuestions.forEach((question, index) => { if (userAnswers[index] === question.correctAnswer) correctCount += 1; });
                    const finalScore = Math.round((correctCount / activeQuizQuestions.length) * 100);
                    const certificateNumber = finalScore >= 75 ? `CPD-FILANESIA-${Date.now()}` : null;
                    setQuizScore(finalScore);
                    setIsQuizFinished(true);
                    setSavedCertificateNumber(certificateNumber);
                    setIsCertificateSaved(false);
                    void submitCPDQuiz({
                      moduleCode: "FILANESIA-CPD-2026",
                      score: finalScore,
                      passed: finalScore >= 75,
                      ...(certificateNumber ? { certificateNumber } : {}),
                    }).then(() => {
                      if (certificateNumber) {
                        setIsCertificateSaved(true);
                        toast.success(`Kuis lulus dengan nilai ${finalScore}%. Attempt dan nomor sertifikat tersimpan.`);
                      }
                      else toast.error(`Nilai Anda ${finalScore}%. Silakan ulangi evaluasi.`);
                    }).catch((error) => {
                      toast.error("Attempt CPD belum tersimpan", { description: error instanceof Error ? error.message : "Coba kembali." });
                    });
                  }}>Kirim Jawaban</Button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4 py-6 text-center">
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-primary/10 text-primary">{quizScore >= 75 ? <Award className="h-8 w-8" /> : <XCircle className="h-8 w-8 text-destructive" />}</div>
              <h3 className="text-xl font-bold">{quizScore >= 75 ? "Evaluasi CPD Berhasil Diselesaikan!" : "Belum Memenuhi Batas Kelulusan"}</h3>
              <p className="text-sm text-muted-foreground">Skor Akhir: <strong className="text-foreground">{quizScore}%</strong> (Batas Minimal: 75%).</p>
              {quizScore >= 75 ? isCertificateSaved && savedCertificateNumber ? <Button onClick={() => { setIsQuizModalOpen(false); setIsCertificateOpen(true); }} className="gap-2"><Award className="h-4 w-4" /> Lihat Sertifikat CPD</Button> : <p className="text-sm text-muted-foreground" role="status">Menunggu penyimpanan attempt CPD...</p> : <Button variant="outline" onClick={() => { setCurrentQuestionIndex(0); setUserAnswers({}); setIsQuizFinished(false); toast.info("Ujian CPD dimulai ulang"); }}>Ulangi Ujian Kuis</Button>}
            </div>
          )}
        </DialogContent>
      </Dialog>
      )}

      {role === "coach" && (
      <Dialog open={isCertificateOpen} onOpenChange={setIsCertificateOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Award className="h-5 w-5 text-accent" />Sertifikat Digital Kelulusan CPD Resmi</DialogTitle><DialogDescription>Diterbitkan oleh Asosiasi Pelatih Sepak Bola Seluruh Indonesia (APSSI).</DialogDescription></DialogHeader>
          <div className="space-y-4 rounded-xl border-4 border-double border-accent/40 bg-card p-6 text-center shadow-inner">
            <div className="text-xs font-bold uppercase text-muted-foreground">Asosiasi Pelatih Sepak Bola Seluruh Indonesia</div>
            <h2 className="text-xl font-black text-primary">Sertifikat Kompetensi CPD</h2>
            <p className="text-xs text-muted-foreground">Nomor Registrasi: <span className="font-mono font-bold text-foreground">{savedCertificateNumber}</span></p>
            <div className="py-2"><p className="text-xs text-muted-foreground">Diberikan kepada:</p><h3 className="mt-1 text-lg font-black">{ownLicense?.full_name ?? "Nama belum tercatat"}</h3><p className="font-mono text-xs text-muted-foreground">KTA: {ownLicense?.kta_number ?? "Belum terhubung"} · Lisensi {ownLicense?.license_level ?? "belum tercatat"}</p></div>
            <p className="mx-auto max-w-md text-xs leading-relaxed text-muted-foreground">Telah menyelesaikan evaluasi kompetensi <strong className="text-foreground">Filanesia &amp; Child Safeguarding</strong>. Penambahan jam CPD menunggu pencatatan dan validasi sesuai kebijakan APSSI.</p>
            <div className="flex items-end justify-between border-t pt-4 text-left text-xs"><div><div className="text-[10px] text-muted-foreground">Tanggal Terbit: {new Date().toLocaleDateString("id-ID")}</div><div className="text-[10px] font-semibold text-success">Attempt CPD tersimpan pada akun terautentikasi</div></div><div className="text-right"><div className="text-[11px] font-semibold">Komite Edukasi & Lisensi</div><div className="text-[10px] text-muted-foreground">APSSI</div></div></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setIsCertificateOpen(false)}>Tutup</Button><Button onClick={() => { window.print(); toast.success("Mencetak sertifikat digital..."); }} className="gap-2"><Printer className="h-4 w-4" /> Unduh / Cetak Sertifikat (PDF)</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      )}

      {role === "apssi" && (
        <>
          <Dialog open={isNewCourseOpen} onOpenChange={setIsNewCourseOpen}>
            <DialogContent className="max-w-xl">
              <DialogHeader><DialogTitle>Terbitkan Kursus CPD Baru</DialogTitle><DialogDescription>Isi data kursus yang akan tersedia bagi pelatih.</DialogDescription></DialogHeader>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-xs font-semibold sm:col-span-2">Judul Kursus<Input value={courseForm.title} onChange={(event) => setCourseForm((current) => ({ ...current, title: event.target.value }))} /></label>
                <label className="grid gap-1.5 text-xs font-semibold">Kategori<select className="h-9 rounded-md border bg-background px-3" value={courseForm.category} onChange={(event) => setCourseForm((current) => ({ ...current, category: event.target.value }))}><option>Pengembangan Pelatih</option><option>Lisensi Kepelatihan</option><option>Filanesia Spesifik</option><option>Child Safeguarding</option></select></label>
                <label className="grid gap-1.5 text-xs font-semibold">Format<select className="h-9 rounded-md border bg-background px-3" value={courseForm.format} onChange={(event) => setCourseForm((current) => ({ ...current, format: event.target.value }))}><option value="daring">Daring</option><option value="luring">Luring</option><option value="hybrid">Hibrida</option></select></label>
                <label className="grid gap-1.5 text-xs font-semibold">Tanggal Mulai<Input type="date" value={courseForm.dateStart} onChange={(event) => setCourseForm((current) => ({ ...current, dateStart: event.target.value }))} /></label>
                <label className="grid gap-1.5 text-xs font-semibold">Tanggal Selesai<Input type="date" value={courseForm.dateEnd} onChange={(event) => setCourseForm((current) => ({ ...current, dateEnd: event.target.value }))} /></label>
                <label className="grid gap-1.5 text-xs font-semibold sm:col-span-2">Venue / Lokasi<Input value={courseForm.venue} onChange={(event) => setCourseForm((current) => ({ ...current, venue: event.target.value }))} /></label>
                <label className="grid gap-1.5 text-xs font-semibold">Jam CPD<Input type="number" min="0.5" step="0.5" value={courseForm.cpdHours} onChange={(event) => setCourseForm((current) => ({ ...current, cpdHours: Number(event.target.value) }))} /></label>
                <label className="grid gap-1.5 text-xs font-semibold">Kuota Peserta<Input type="number" min="1" value={courseForm.quota} onChange={(event) => setCourseForm((current) => ({ ...current, quota: Number(event.target.value) }))} /></label>
              </div>
              <DialogFooter><Button variant="outline" onClick={() => setIsNewCourseOpen(false)}>Batal</Button><Button onClick={handleCreateCourse}>Terbitkan Kursus</Button></DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={isNewMaterialOpen} onOpenChange={setIsNewMaterialOpen}>
            <DialogContent className="max-w-xl">
              <DialogHeader><DialogTitle>Tambah Materi Modul CPD</DialogTitle></DialogHeader>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-xs font-semibold sm:col-span-2">Judul Modul<Input value={materialForm.title} onChange={(event) => setMaterialForm((current) => ({ ...current, title: event.target.value }))} /></label>
                <label className="grid gap-1.5 text-xs font-semibold">Kode Modul<Input value={materialForm.moduleCode} onChange={(event) => setMaterialForm((current) => ({ ...current, moduleCode: event.target.value }))} /></label>
                <label className="grid gap-1.5 text-xs font-semibold">Kategori<Input value={materialForm.category} onChange={(event) => setMaterialForm((current) => ({ ...current, category: event.target.value }))} /></label>
                <label className="grid gap-1.5 text-xs font-semibold sm:col-span-2">Ringkasan<textarea className="min-h-16 rounded-md border bg-background px-3 py-2" value={materialForm.summary} onChange={(event) => setMaterialForm((current) => ({ ...current, summary: event.target.value }))} /></label>
                <label className="grid gap-1.5 text-xs font-semibold sm:col-span-2">Isi Materi<textarea className="min-h-28 rounded-md border bg-background px-3 py-2" value={materialForm.contentBody} onChange={(event) => setMaterialForm((current) => ({ ...current, contentBody: event.target.value }))} /></label>
                <label className="grid gap-1.5 text-xs font-semibold">Estimasi Menit<Input type="number" min="1" value={materialForm.estimatedMinutes} onChange={(event) => setMaterialForm((current) => ({ ...current, estimatedMinutes: Number(event.target.value) }))} /></label>
              </div>
              <DialogFooter><Button variant="outline" onClick={() => setIsNewMaterialOpen(false)}>Batal</Button><Button onClick={handleCreateMaterial}>Simpan Materi</Button></DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={isNewQuestionOpen} onOpenChange={setIsNewQuestionOpen}>
            <DialogContent className="max-w-xl">
              <DialogHeader><DialogTitle>Tambah Pertanyaan Kuis CPD</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <label className="grid gap-1.5 text-xs font-semibold">Kode Modul<Input value={questionForm.moduleCode} onChange={(event) => setQuestionForm((current) => ({ ...current, moduleCode: event.target.value }))} /></label>
                <label className="grid gap-1.5 text-xs font-semibold">Pertanyaan<Input value={questionForm.question} onChange={(event) => setQuestionForm((current) => ({ ...current, question: event.target.value }))} /></label>
                {questionForm.options.map((option, index) => (
                  <label key={index} className="grid gap-1.5 text-xs font-semibold">Pilihan {String.fromCharCode(65 + index)}<Input value={option} onChange={(event) => setQuestionForm((current) => ({ ...current, options: current.options.map((value, optionIndex) => optionIndex === index ? event.target.value : value) }))} /></label>
                ))}
                <fieldset className="grid gap-2 text-xs font-semibold"><legend>Kunci Jawaban</legend><div className="flex gap-2">{[0, 1, 2, 3].map((answer) => <label key={answer} className="flex items-center gap-1 rounded-md border px-2 py-1"><input type="radio" name="correct-answer" checked={questionForm.correctAnswer === answer} onChange={() => setQuestionForm((current) => ({ ...current, correctAnswer: answer }))} />{String.fromCharCode(65 + answer)}</label>)}</div></fieldset>
                <label className="grid gap-1.5 text-xs font-semibold">Penjelasan Jawaban<textarea className="min-h-20 rounded-md border bg-background px-3 py-2" value={questionForm.explanation} onChange={(event) => setQuestionForm((current) => ({ ...current, explanation: event.target.value }))} /></label>
              </div>
              <DialogFooter><Button variant="outline" onClick={() => setIsNewQuestionOpen(false)}>Batal</Button><Button onClick={handleCreateQuestion}>Simpan Pertanyaan</Button></DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={Boolean(selectedCoachDetail)} onOpenChange={(open) => { if (!open) setSelectedCoachDetail(null); }}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl"><DialogHeader><DialogTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" />Profil Anggota Resmi APSSI</DialogTitle><DialogDescription>Data terverifikasi pada Pangkalan Data Nasional PSSI & APSSI.</DialogDescription></DialogHeader>{selectedCoachDetail && <div className="space-y-4 text-sm"><div className="rounded-xl border bg-secondary/30 p-4"><div className="flex items-center gap-3"><div className="grid h-14 w-14 place-items-center rounded-full bg-primary text-xl font-black text-primary-foreground">{selectedCoachDetail.name.split(" ").slice(0, 2).map((part) => part[0]).join("")}</div><div><h3 className="text-lg font-black">{selectedCoachDetail.name}</h3><p className="font-mono text-xs font-bold text-primary">{selectedCoachDetail.ktaNumber}</p><p className="text-xs text-muted-foreground">{selectedCoachDetail.license} · {selectedCoachDetail.dpd}</p></div></div></div><div className="grid grid-cols-2 gap-3 text-xs"><div className="rounded-lg border p-3"><span className="block text-[10px] font-bold uppercase text-muted-foreground">Klub / SSB Binaan</span><strong className="mt-0.5 block">{selectedCoachDetail.club}</strong></div><div className="rounded-lg border p-3"><span className="block text-[10px] font-bold uppercase text-muted-foreground">Masa Berlaku KTA</span><strong className="mt-0.5 block text-success">{selectedCoachDetail.expiresAt}</strong></div></div><div><span className="text-xs font-bold uppercase text-muted-foreground">Spesialisasi</span><p className="mt-1 rounded-md border bg-secondary/30 p-2.5 text-xs">{selectedCoachDetail.specialization}</p></div><div><span className="text-xs font-bold uppercase text-muted-foreground">Rekam Jejak</span><ul className="mt-1.5 space-y-1 text-xs">{selectedCoachDetail.careerHistory.map((history) => <li key={history} className="flex gap-2"><span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary" />{history}</li>)}</ul></div><div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-xs text-success"><CheckCircle2 className="h-4 w-4" />Pakta integritas Child Safeguarding PSSI 2026 telah ditandatangani.</div></div>}<DialogFooter><Button variant="outline" onClick={() => setSelectedCoachDetail(null)}>Tutup</Button><Button onClick={() => { toast.success("KTA Digital Terverifikasi", { description: "QR Code KTA valid dan aktif." }); setSelectedCoachDetail(null); }}>Verifikasi Keaslian KTA</Button></DialogFooter></DialogContent>
      </Dialog>
        </>
      )}

      {role === "pssi" && (
      <Dialog open={Boolean(evaluatingSanction)} onOpenChange={(open) => { if (!open) setEvaluatingSanction(null); }}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg"><DialogHeader><DialogTitle className="flex items-center gap-2"><Trophy className="h-5 w-5 text-accent" />Verifikasi Kelayakan Rekomendasi Turnamen</DialogTitle><DialogDescription>{evaluatingSanction?.tournamentName}</DialogDescription></DialogHeader>{evaluatingSanction && <div className="space-y-4"><div className="space-y-1 rounded-lg border bg-secondary/30 p-3 text-xs"><div>Penyelenggara: <strong>{evaluatingSanction.organizer}</strong></div><div>Venue: <strong>{evaluatingSanction.venue}</strong></div><div>Format: <strong>{evaluatingSanction.category}</strong></div></div><div className="space-y-2">{[["Kesiapsiagaan Tim Medis & AED Lapangan", evaluatingSanction.medicalCheck, "Lengkap", "Kurang"], ["Standar Dimensi Lapangan & Gawang", evaluatingSanction.fieldStandard, "Sesuai", "Tidak Standar"], ["Pakta Perlindungan Anak", evaluatingSanction.safeguardingPact, "Terpenuhi", "Belum Ada"], ["Korps Wasit Berlisensi PSSI", evaluatingSanction.refereeOfficialCheck, "Terdaftar", "Tidak Terdaftar"]].map(([label, valid, yesText, noText]) => <div key={String(label)} className="flex items-center justify-between rounded-md border p-2.5 text-xs"><span>{String(label)}</span><Badge variant={valid === true ? "default" : "destructive"}>{valid === true ? String(yesText) : String(noText)}</Badge></div>)}</div></div>}<DialogFooter className="sm:justify-between"><Button variant="outline" onClick={() => { if (evaluatingSanction) { setSanctions((current) => current.map((item) => item.id === evaluatingSanction.id ? { ...item, status: "revision" } : item)); toast.warning("Klarifikasi Syarat Teknis Diminta ke Penyelenggara"); setEvaluatingSanction(null); } }}>Minta Revisi</Button><Button onClick={() => { if (evaluatingSanction) handleApproveSanction(evaluatingSanction.id); }}>Terbitkan SK Rekomendasi Resmi</Button></DialogFooter></DialogContent>
      </Dialog>
      )}
    </>
  );
}

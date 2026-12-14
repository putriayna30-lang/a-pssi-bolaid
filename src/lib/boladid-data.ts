export type RoleKey = "player" | "parent" | "coach" | "academy" | "apssi" | "pssi" | "referee" | "competition" | "scout" | "club" | "admin";

export const roles: Record<RoleKey, { label: string; scope: string; group: string; inactive?: boolean }> = {
  player: { label: "Pemain", scope: "Rizky Pratama · U-15", group: "Personal" },
  parent: { label: "Orang Tua / Wali", scope: "Wali dari 2 anak", group: "Personal" },
  coach: { label: "Pelatih", scope: "SSB Garuda Muda · Lisensi C AFC", group: "Personal" },
  academy: { label: "Akademi / SSB", scope: "SSB Garuda Muda, Bandung", group: "Organisasi" },
  competition: { label: "Penyelenggara Kompetisi", scope: "Panpel Liga Grassroots Jabar U-15", group: "Organisasi" },
  apssi: { label: "APSSI", scope: "Pengurus Pusat · Reviewer", group: "Tata Kelola" },
  pssi: { label: "PSSI / Asprov", scope: "Asprov Jawa Barat", group: "Tata Kelola" },
  referee: { label: "Wasit & Match Official", scope: "Wasit Lisensi C1 Nasional · Asprov Jabar", group: "Tata Kelola" },
  scout: { label: "Pemandu Bakat (Scout)", scope: "Pemandu Bakat EPA & Timnas Junior", group: "Personal" },
  club: { label: "Klub Peserta Turnamen", scope: "Pendaftaran turnamen saja · EPA nonaktif", group: "Organisasi" },
  admin: { label: "Platform Admin", scope: "Pusat Data A-PSSI / PSSI", group: "Tata Kelola" },
};

export type Status = "verified" | "pending" | "revision" | "rejected" | "expired" | "draft";
export const statusMeta: Record<Status, { label: string; tone: string }> = {
  verified: { label: "Terverifikasi", tone: "bg-success/15 text-success" },
  pending: { label: "Menunggu Review", tone: "bg-warning/20 text-gold-foreground" },
  revision: { label: "Perlu Perbaikan", tone: "bg-accent/15 text-accent" },
  rejected: { label: "Ditolak", tone: "bg-destructive/15 text-destructive" },
  expired: { label: "Kedaluwarsa", tone: "bg-muted text-muted-foreground" },
  draft: { label: "Draft", tone: "bg-secondary text-secondary-foreground" },
};

export const person = {
  name: "Rizky Pratama",
  footballId: "BID-3273-0815-2011",
  dob: "15 Agustus 2011",
  position: "Gelandang Serang",
  foot: "Kanan",
  org: "SSB Garuda Muda",
  team: "U-15 Elite",
  city: "Bandung, Jawa Barat",
};

export const schedule = [
  { day: "Hari ini", time: "15.30", title: "Latihan Taktik — Transisi", place: "Lap. Siliwangi", type: "Latihan" },
  { day: "Sab, 12 Des", time: "08.00", title: "Liga Grassroots Jabar U-15 · vs Persib Junior", place: "Stadion Arcamanik", type: "Pertandingan" },
  { day: "Sen, 14 Des", time: "15.30", title: "Latihan Fisik & Kelincahan", place: "Lap. Siliwangi", type: "Latihan" },
];

export const skills = [
  { area: "Teknik", value: 78 },
  { area: "Taktik", value: 71 },
  { area: "Fisik", value: 66 },
  { area: "Mental", value: 82 },
  { area: "Sosial", value: 88 },
];

export const timeline = [
  { date: "Nov 2026", title: "Top skor Festival U-15 Bandung", kind: "Prestasi" },
  { date: "Okt 2026", title: "Asesmen kuartal 3 oleh Coach Dimas", kind: "Pengembangan" },
  { date: "Jul 2026", title: "Naik ke tim U-15 Elite", kind: "Tim" },
  { date: "Jan 2025", title: "Bergabung dengan SSB Garuda Muda", kind: "Afiliasi" },
  { date: "Agu 2024", title: "Football ID dibuat & diverifikasi", kind: "Identitas" },
];

export const inbox = [
  { title: "Undangan seleksi tim Asprov Jabar U-15", from: "Asprov Jawa Barat", kind: "Undangan", time: "2 jam lalu", action: true },
  { title: "Persetujuan wali: publikasi foto pertandingan", from: "SSB Garuda Muda", kind: "Persetujuan", time: "Kemarin", action: true },
  { title: "Feedback baru dari Coach Dimas", from: "Coach Dimas Saputra", kind: "Notifikasi", time: "2 hari lalu", action: false },
  { title: "Tagihan iuran Desember telah terbit", from: "SSB Garuda Muda", kind: "Pembayaran", time: "3 hari lalu", action: false },
];

export const academies = [
  { name: "SSB Garuda Muda", city: "Bandung", groups: "U-8 – U-17", players: 186, verified: true },
  { name: "Akademi Rajawali Nusantara", city: "Surabaya", groups: "U-10 – U-19", players: 240, verified: true },
  { name: "SSB Putra Samudra", city: "Makassar", groups: "U-8 – U-15", players: 112, verified: false },
  { name: "Bina Bola Merapi", city: "Yogyakarta", groups: "U-9 – U-16", players: 98, verified: true },
];

export const competitions = [
  { name: "Liga Grassroots Jawa Barat U-15", org: "Asprov Jawa Barat", status: "Berlangsung", teams: 24, date: "Okt 2026 – Feb 2027" },
  { name: "Piala Soeratin U-13 Nasional", org: "PSSI", status: "Pendaftaran", teams: 34, date: "Mar 2027" },
  { name: "Festival Sepakbola Usia Dini Surabaya", org: "Askot Surabaya", status: "Berlangsung", teams: 48, date: "Des 2026" },
  { name: "Liga Pelajar Sulawesi U-17", org: "Asprov Sulsel", status: "Selesai", teams: 16, date: "Jun – Sep 2026" },
];

export const standings = [
  { team: "SSB Garuda Muda", p: 9, w: 7, d: 1, l: 1, pts: 22 },
  { team: "Persib Junior", p: 9, w: 6, d: 2, l: 1, pts: 20 },
  { team: "Bina Taruna Cimahi", p: 9, w: 5, d: 1, l: 3, pts: 16 },
  { team: "SSB Pajajaran", p: 9, w: 3, d: 3, l: 3, pts: 12 },
  { team: "Akademi Priangan", p: 9, w: 2, d: 2, l: 5, pts: 8 },
];

export const refereeMatches = [
  { home: "SSB Garuda Muda", away: "Persib Junior", venue: "Stadion Arcamanik", kickoff: "15:30", status: "Siap DSP" },
];

export const screeningQueue = [
  { id: "SCR-0158", name: "Rafi Alfarizi", club: "SSB Garuda Muda", ageGroup: "U-15", nik: true, akta: true, nisn: false },
  { id: "SCR-0162", name: "Dimas Putra", club: "Persib Junior", ageGroup: "U-15", nik: true, akta: false, nisn: true },
  { id: "SCR-0167", name: "Fikri Ramadhan", club: "Bina Taruna Cimahi", ageGroup: "U-15", nik: true, akta: true, nisn: true },
];

export const scoutWatchlist = [
  { name: "Rizky Pratama", club: "SSB Garuda Muda", position: "Gelandang", age: 15, potential: 5, foot: "Kanan", region: "Bandung", note: "Visi bermain kuat dan konsisten membuka ruang." },
  { name: "Bagas Wicaksono", club: "Persib Junior", position: "Penyerang", age: 15, potential: 4, foot: "Kiri", region: "Bandung", note: "Akselerasi baik, perlu evaluasi penyelesaian akhir." },
  { name: "Fajar Nugraha", club: "Bina Taruna Cimahi", position: "Bek", age: 14, potential: 4, foot: "Kanan", region: "Cimahi", note: "Antisipasi dan duel satu lawan satu menonjol." },
  { name: "Daffa Ramadhan", club: "Akademi Priangan", position: "Kiper", age: 16, potential: 3, foot: "Kanan", region: "Bandung", note: "Distribusi bola berkembang; pantau komunikasi." },
];

export const competitionSchedule = [
  { round: "Pekan 10", home: "SSB Garuda Muda", away: "Persib Junior", time: "Sabtu, 12 Des · 08:00", venue: "Stadion Arcamanik", referee: "Wasit terkonfirmasi", venueStatus: "Siap" },
  { round: "Pekan 10", home: "Bina Taruna Cimahi", away: "SSB Pajajaran", time: "Sabtu, 12 Des · 10:30", venue: "Lapangan Siliwangi", referee: "Menunggu penugasan", venueStatus: "Perlu konfirmasi" },
  { round: "Pekan 10", home: "Akademi Priangan", away: "SSB Garuda Muda", time: "Minggu, 13 Des · 08:00", venue: "Stadion Arcamanik", referee: "Wasit terkonfirmasi", venueStatus: "Siap" },
];

export const fairplayStandings = [
  { team: "SSB Garuda Muda", pts: 22, yellow: 8, red: 0, fairplay: 34 },
  { team: "Persib Junior", pts: 20, yellow: 11, red: 1, fairplay: 28 },
  { team: "Bina Taruna Cimahi", pts: 16, yellow: 7, red: 0, fairplay: 31 },
  { team: "SSB Pajajaran", pts: 12, yellow: 13, red: 2, fairplay: 20 },
  { team: "Akademi Priangan", pts: 8, yellow: 5, red: 0, fairplay: 33 },
];

export const refereeMatch = {
  home: "SSB Garuda Muda",
  away: "Persib Junior",
  period: "Babak 2",
  minute: 64,
  homeScore: 2,
  awayScore: 1,
  venue: "Stadion Arcamanik",
  referee: "Hendra Wijaya C1",
  kickoff: "15:30",
  lineups: [
    { team: "SSB Garuda Muda", players: [
      { number: 1, name: "Daffa Ramadhan", position: "Kiper", starter: true, photoVerified: true, idValid: true },
      { number: 2, name: "Arya Saputra", position: "Bek", starter: true, photoVerified: true, idValid: true },
      { number: 4, name: "Bagas Wicaksono", position: "Bek", starter: true, photoVerified: true, idValid: true },
      { number: 6, name: "Naufal Hakim", position: "Gelandang", starter: true, photoVerified: false, idValid: true },
      { number: 8, name: "Rizky Pratama", position: "Gelandang", starter: true, photoVerified: true, idValid: true },
      { number: 9, name: "Fajar Nugraha", position: "Penyerang", starter: true, photoVerified: true, idValid: false },
      { number: 12, name: "Rangga Maulana", position: "Kiper", starter: false, photoVerified: true, idValid: true },
      { number: 14, name: "Ilham Akbar", position: "Bek", starter: false, photoVerified: false, idValid: true },
      { number: 17, name: "Yoga Pratama", position: "Penyerang", starter: false, photoVerified: true, idValid: true },
    ] },
    { team: "Persib Junior", players: [
      { number: 1, name: "Rafi Alfarizi", position: "Kiper", starter: true, photoVerified: true, idValid: true },
      { number: 3, name: "Dimas Putra", position: "Bek", starter: true, photoVerified: true, idValid: true },
      { number: 5, name: "Fikri Ramadhan", position: "Bek", starter: true, photoVerified: false, idValid: true },
      { number: 7, name: "Raka Firmansyah", position: "Gelandang", starter: true, photoVerified: true, idValid: true },
      { number: 10, name: "Rangga Prakoso", position: "Gelandang", starter: true, photoVerified: true, idValid: true },
      { number: 11, name: "Ilham Fauzan", position: "Penyerang", starter: true, photoVerified: true, idValid: false },
      { number: 13, name: "Aldi Nugraha", position: "Kiper", starter: false, photoVerified: true, idValid: true },
      { number: 15, name: "Rizal Hidayat", position: "Gelandang", starter: false, photoVerified: true, idValid: true },
      { number: 18, name: "Deni Kurniawan", position: "Penyerang", starter: false, photoVerified: false, idValid: true },
    ] },
  ],
};

export const screeningDocs = [
  { id: "SCR-0158", name: "Rafi Alfarizi", club: "SSB Garuda Muda", nik: true, nisn: true, birthCertificate: true, status: "pending" as const },
  { id: "SCR-0162", name: "Dimas Putra", club: "Persib Junior", nik: true, nisn: false, birthCertificate: true, status: "revision" as const },
  { id: "SCR-0167", name: "Fikri Ramadhan", club: "Bina Taruna Cimahi", nik: true, nisn: true, birthCertificate: true, status: "pending" as const },
  { id: "SCR-0171", name: "Rangga Maulana", club: "SSB Pajajaran", nik: false, nisn: true, birthCertificate: true, status: "revision" as const },
  { id: "SCR-0175", name: "Yoga Pratama", club: "Akademi Priangan", nik: true, nisn: true, birthCertificate: false, status: "pending" as const },
];

export const scoutProfiles = [
  { name: "Rizky Pratama", club: "SSB Garuda Muda", age: 15, position: "Gelandang", foot: "Kanan", region: "Jawa Barat", potential: "A", goals: 9, assists: 7, status: "Pantauan utama", dimensions: { Teknik: 82, Taktik: 78, Fisik: 74, Mental: 86, Sosial: 88 }, recommendation: "Pantau pada laga berintensitas tinggi; visi bermain dan komunikasi menonjol.", note: "Scanning sebelum menerima bola konsisten. Perlu evaluasi pengambilan keputusan di sepertiga akhir." },
  { name: "Bagas Wicaksono", club: "Persib Junior", age: 15, position: "Striker", foot: "Kiri", region: "Jawa Barat", potential: "A", goals: 12, assists: 3, status: "Pantauan utama", dimensions: { Teknik: 86, Taktik: 79, Fisik: 83, Mental: 80, Sosial: 74 }, recommendation: "Amati penyelesaian akhir saat menghadapi blok rendah.", note: "Akselerasi bagus, first touch masih perlu konsistensi." },
  { name: "Fajar Nugraha", club: "Bina Taruna Cimahi", age: 14, position: "Bek", foot: "Kanan", region: "Jawa Barat", potential: "B", goals: 2, assists: 4, status: "Pantauan lanjutan", dimensions: { Teknik: 75, Taktik: 84, Fisik: 79, Mental: 82, Sosial: 80 }, recommendation: "Pantau transisi bertahan dan duel udara pada festival berikutnya.", note: "Antisipasi dan orientasi tubuh kuat; perlu melihat konsistensi umpan progresif." },
  { name: "Daffa Ramadhan", club: "Akademi Priangan", age: 16, position: "Kiper", foot: "Kanan", region: "Jawa Barat", potential: "C", goals: 0, assists: 1, status: "Pantauan berkala", dimensions: { Teknik: 81, Taktik: 76, Fisik: 80, Mental: 78, Sosial: 85 }, recommendation: "Tinjau distribusi bola dan komunikasi lini belakang.", note: "Refleks baik, perlu meningkatkan keputusan saat membangun serangan." },
];

export const courses = [
  { title: "Penyegaran Filanesia 2026", category: "Pengembangan Pelatih", date: "17–18 Des 2026", format: "Daring · 8 jam CPD", seats: "12 tempat tersisa", status: "Pendaftaran dibuka" },
  { title: "Lisensi C Diploma AFC", category: "Lisensi Kepelatihan", date: "12 Jan–2 Feb 2027", format: "Bandung · 60 jam", seats: "Seleksi berkas", status: "Pendaftaran dibuka" },
  { title: "Workshop Wasit Grassroots", category: "Perwasitan", date: "20 Des 2026", format: "Bandung · 6 jam CPD", seats: "24 tempat tersisa", status: "Pendaftaran dibuka" },
];

export const weeklyFixtures = [
  { match: "SSB Garuda Muda vs Persib Junior", venue: "Stadion Arcamanik", kickoff: "Sabtu · 08:00", referee: "Hendra Wijaya", supervisor: "Asep Saepudin", status: "Siap" },
  { match: "Bina Taruna Cimahi vs SSB Pajajaran", venue: "Lapangan Siliwangi", kickoff: "Sabtu · 10:30", referee: "Menunggu penugasan", supervisor: "Dedi Kurnia", status: "Perlu konfirmasi" },
  { match: "Akademi Priangan vs SSB Garuda Muda", venue: "Stadion Arcamanik", kickoff: "Minggu · 08:00", referee: "Fajar Nugraha", supervisor: "Rina Puspita", status: "Siap" },
  { match: "Persib Junior vs Bina Taruna Cimahi", venue: "Lapangan Lodaya", kickoff: "Minggu · 10:30", referee: "Menunggu penugasan", supervisor: "Asep Saepudin", status: "Siap" },
  { match: "SSB Bintang Utara vs Akademi Priangan", venue: "Lapangan UPI", kickoff: "Sabtu · 13:00", referee: "Budi Haryanto", supervisor: "Rina Puspita", status: "Siap" },
  { match: "SSB Pajajaran vs Persib Junior", venue: "Stadion Arcamanik", kickoff: "Sabtu · 15:30", referee: "Dedi Kurnia", supervisor: "Asep Saepudin", status: "Siap" },
  { match: "Garuda Muda U-15 vs Bina Taruna Cimahi", venue: "Lapangan Siliwangi", kickoff: "Minggu · 13:00", referee: "Menunggu penugasan", supervisor: "Dedi Kurnia", status: "Perlu konfirmasi" },
  { match: "Akademi Priangan vs SSB Bintang Utara", venue: "Lapangan Lodaya", kickoff: "Minggu · 15:30", referee: "Fajar Nugraha", supervisor: "Rina Puspita", status: "Siap" },
];

export const disciplineCases = [
  { player: "Dimas Putra", club: "Persib Junior", yellowCards: 3, redCards: 0, sanction: "Akumulasi 1 kartu lagi" },
  { player: "Raka Firmansyah", club: "SSB Pajajaran", yellowCards: 1, redCards: 1, sanction: "Skorsing 1 pertandingan" },
];

export const passportAffiliations = [
  { date: "Jan 2025 – sekarang", club: "SSB Garuda Muda", level: "U-15 Elite", status: "Aktif" },
  { date: "Agu 2022 – Des 2024", club: "SSB Bintang Utara", level: "U-12", status: "Riwayat terverifikasi" },
  { date: "Agu 2024", club: "Football ID diterbitkan", level: "Registrasi nasional", status: "Terverifikasi" },
];

export const passportTournaments = [
  { name: "Liga Grassroots Jawa Barat U-15", year: "2026", organizer: "Asprov PSSI Jawa Barat" },
  { name: "Festival Sepakbola U-15 Bandung", year: "2025", organizer: "APSSI Kota Bandung" },
  { name: "Piala Soeratin U-13 Jawa Barat", year: "2024", organizer: "PSSI Jawa Barat" },
];

export const roster = [
  { name: "Rizky Pratama", pos: "GS", att: 96, rating: 7.8 },
  { name: "Bagas Wicaksono", pos: "PB", att: 92, rating: 7.1 },
  { name: "Fajar Nugraha", pos: "PJ", att: 88, rating: 7.4 },
  { name: "Daffa Ramadhan", pos: "GK", att: 100, rating: 7.0 },
  { name: "Arya Saputra", pos: "SY", att: 79, rating: 6.6 },
  { name: "Naufal Hakim", pos: "GB", att: 90, rating: 7.2 },
];

export type Application = { id: string; name: string; type: string; region: string; submitted: string; status: Status; license: string };
export const applications: Application[] = [
  { id: "APP-2026-1183", name: "Dimas Saputra", type: "Keanggotaan Baru", region: "Jawa Barat", submitted: "8 Des 2026", status: "pending", license: "Lisensi C AFC" },
  { id: "APP-2026-1179", name: "Siti Rahmawati", type: "Perpanjangan KTA", region: "DKI Jakarta", submitted: "7 Des 2026", status: "pending", license: "Lisensi B AFC" },
  { id: "APP-2026-1170", name: "Yohanes Lewa", type: "Keanggotaan Baru", region: "NTT", submitted: "5 Des 2026", status: "revision", license: "Lisensi D Nasional" },
  { id: "APP-2026-1162", name: "Andi Mappanyukki", type: "Penggantian KTA", region: "Sulawesi Selatan", submitted: "3 Des 2026", status: "verified", license: "Lisensi A AFC" },
  { id: "APP-2026-1151", name: "Bayu Prasetyo", type: "Keanggotaan Baru", region: "Jawa Timur", submitted: "1 Des 2026", status: "rejected", license: "—" },
];

export const orgQueue: Application[] = [
  { id: "ORG-2026-0412", name: "SSB Putra Samudra", type: "Registrasi Akademi", region: "Kota Makassar", submitted: "6 Des 2026", status: "pending", license: "Akta & NIB" },
  { id: "ORG-2026-0409", name: "Akademi Tunas Bekasi", type: "Registrasi Akademi", region: "Kab. Bekasi", submitted: "4 Des 2026", status: "revision", license: "Akta" },
  { id: "ORG-2026-0401", name: "Liga Pelajar Bogor", type: "Izin Kompetisi", region: "Kota Bogor", submitted: "2 Des 2026", status: "pending", license: "Proposal" },
];

export const ktaRecords: Record<string, { name: string; number: string; license: string; region: string; validUntil: string; status: Status }> = {
  "KTA-APSSI-32-004812": { name: "Dimas Saputra", number: "KTA-APSSI-32-004812", license: "Lisensi C AFC", region: "Jawa Barat", validUntil: "31 Des 2027", status: "verified" },
  "KTA-APSSI-31-001207": { name: "Siti Rahmawati", number: "KTA-APSSI-31-001207", license: "Lisensi B AFC", region: "DKI Jakarta", validUntil: "30 Nov 2026", status: "expired" },
};

export type InvoiceCategory = "iuran" | "kta" | "lisensi" | "kompetisi";
export type InvoiceStatus = "pending" | "paid" | "overdue";

export interface InvoiceItem {
  description: string;
  qty: number;
  price: number;
}

export interface Invoice {
  id: string;
  title: string;
  category: InvoiceCategory;
  amount: number;
  dueDate: string;
  status: InvoiceStatus;
  recipient: string;
  biller: string;
  paidAt?: string;
  paymentMethod?: string;
  receiptNo?: string;
  items: InvoiceItem[];
}

export const initialInvoices: Invoice[] = [
  {
    id: "INV-2026-12-0081",
    title: "Iuran Pembinaan Siswa Desember 2026",
    category: "iuran",
    amount: 350000,
    dueDate: "15 Des 2026",
    status: "pending",
    recipient: "Rizky Pratama (KU-15)",
    biller: "SSB Garuda Muda Bandung",
    items: [
      { description: "Iuran Pelatihan Rutin (12 Sesi)", qty: 1, price: 300000 },
      { description: "Iuran Pemeliharaan Lapangan & Fasilitas", qty: 1, price: 50000 },
    ],
  },
  {
    id: "INV-2026-KTA-1102",
    title: "Iuran Perpanjangan KTA & Asuransi Pelatih APSSI 2027",
    category: "kta",
    amount: 250000,
    dueDate: "31 Des 2026",
    status: "pending",
    recipient: "Coach Dimas Saputra (Lisensi C AFC)",
    biller: "Pengurus Pusat APSSI",
    items: [
      { description: "Iuran Tahunan Anggota APSSI Periode 2027", qty: 1, price: 150000 },
      { description: "Premi Asuransi Kecelakaan Pelatih Lapangan", qty: 1, price: 100000 },
    ],
  },
  {
    id: "INV-2026-EDU-0914",
    title: "Biaya Registrasi Workshop CPD Filanesia 2026",
    category: "lisensi",
    amount: 750000,
    dueDate: "18 Des 2026",
    status: "pending",
    recipient: "Coach Dimas Saputra",
    biller: "APSSI Training Center",
    items: [
      { description: "Akses Materi & Kurikulum Taktik Filanesia", qty: 1, price: 500000 },
      { description: "Sertifikat Digital 8 Jam CPD", qty: 1, price: 250000 },
    ],
  },
  {
    id: "INV-2026-CMP-0318",
    title: "Registrasi Tim Liga Grassroots Jabar U-15",
    category: "kompetisi",
    amount: 2500000,
    dueDate: "1 Des 2026",
    status: "paid",
    paidAt: "1 Des 2026 · 14:22 WIB",
    paymentMethod: "Mandiri Virtual Account",
    receiptNo: "REC-2026-1201-9921",
    recipient: "SSB Garuda Muda",
    biller: "Panitia Pelaksana Liga Jabar",
    items: [
      { description: "Biaya Pendaftaran 1 Tim (22 Pemain)", qty: 1, price: 2000000 },
      { description: "Deposit Kartu Disiplin & Fairplay", qty: 1, price: 500000 },
    ],
  },
  {
    id: "INV-2026-11-0042",
    title: "Iuran Pembinaan Siswa November 2026",
    category: "iuran",
    amount: 350000,
    dueDate: "15 Nov 2026",
    status: "paid",
    paidAt: "10 Nov 2026 · 09:15 WIB",
    paymentMethod: "QRIS GPN",
    receiptNo: "REC-2026-1110-3341",
    recipient: "Rizky Pratama (KU-15)",
    biller: "SSB Garuda Muda Bandung",
    items: [{ description: "Iuran Pelatihan Rutin Bulan November", qty: 1, price: 350000 }],
  },
];

export type MarketplaceCategory = "asuransi" | "medis" | "logistik" | "venue";

export interface MarketplaceItem {
  id: string;
  name: string;
  provider: string;
  providerBadge: "Official PSSI Partner" | "Mitra APSSI" | "Terakreditasi Asprov" | "OJK Regulated";
  category: MarketplaceCategory;
  price: number;
  priceUnit: string;
  rating: number;
  reviewCount: number;
  coverageMax?: string;
  features: string[];
  description: string;
  isPopular?: boolean;
}

export interface ActivePolicyOrOrder {
  id: string;
  itemTitle: string;
  category: MarketplaceCategory;
  provider: string;
  beneficiaryName: string;
  footballId: string;
  policyOrOrderNumber: string;
  coverage: string;
  premiumPaid: number;
  startDate: string;
  expiryDate: string;
  status: "active" | "expiring_soon" | "claimed" | "completed";
  claimHistory?: Array<{
    claimId: string;
    incidentDate: string;
    description: string;
    amountRequested: number;
    amountApproved: number;
    status: "in_review" | "approved" | "disbursed";
  }>;
}

export const marketplaceCatalog: MarketplaceItem[] = [
  {
    id: "MKT-INS-01",
    name: "BPJS Ketenagakerjaan Atlet Grassroots",
    provider: "BPJS Ketenagakerjaan RI",
    providerBadge: "Official PSSI Partner",
    category: "asuransi",
    price: 16800,
    priceUnit: "/ atlet / bulan",
    rating: 4.9,
    reviewCount: 1420,
    coverageMax: "Biaya Pengobatan Tanpa Batas Plafon (RS Pemerintah/Swasta)",
    features: [
      "Jaminan Kecelakaan Kerja (JKK) saat bertanding & berlatih",
      "Perawatan medis hingga sembuh total tanpa batas biaya",
      "Santunan Sementara Tidak Mampu Bekerja/Beraktivitas",
      "Santunan Kematian & Beasiswa Pendidikan hingga Perguruan Tinggi",
    ],
    description: "Perlindungan dasar wajib bagi seluruh pesepak bola usia muda yang berlaga di kompetisi resmi PSSI dan SSB terakreditasi.",
    isPopular: true,
  },
  {
    id: "MKT-INS-02",
    name: "PSSI Youth Athlete Protection (Gold Shield)",
    provider: "PT Asuransi Jasindo Syariah",
    providerBadge: "OJK Regulated",
    category: "asuransi",
    price: 150000,
    priceUnit: "/ atlet / musim (6 bulan)",
    rating: 4.8,
    reviewCount: 680,
    coverageMax: "Plafon Rp 35.000.000 / insiden",
    features: [
      "Rekonstruksi Ligamen (ACL / PCL / MCL) & Meniscus",
      "Fisioterapi pasca-operasi hingga 15 sesi",
      "Ambulans darurat lapangan gratis ke RS Rekanan",
      "Proses persetujuan klaim cashless berbasis barcode Football ID",
    ],
    description: "Asuransi komprehensif spesialis cedera olahraga sepak bola usia muda dengan jaringan rumah sakit ortopedi rujukan nasional.",
  },
  {
    id: "MKT-MED-01",
    name: "Paket Unit Ambulans Siaga Gawat Darurat & AED",
    provider: "Palang Merah Indonesia & Medika Sports Jabar",
    providerBadge: "Terakreditasi Asprov",
    category: "medis",
    price: 1250000,
    priceUnit: "/ hari pertandingan (8 jam)",
    rating: 4.9,
    reviewCount: 312,
    coverageMax: "Standar Keselamatan Medis FIFA Matchday",
    features: [
      "1 Unit Ambulans Emergency Type A dengan tandu spinal & tabung O2",
      "1 Unit Automated External Defibrillator (AED) terkalibrasi",
      "2 Paramedis terlatih Basic Life Support (BLS) & Resusitasi Jantung",
      "Jalur evakuasi prioritas ke Rumah Sakit Rujukan Turnamen",
    ],
    description: "Fasilitas wajib bagi panpel kompetisi grassroots untuk memastikan keselamatan nyawa pemain di lapangan.",
  },
  {
    id: "MKT-MED-02",
    name: "Tim Fisioterapis Olahraga Lapangan (2 Personil)",
    provider: "Ikatan Fisioterapi Olahraga Indonesia (IFI)",
    providerBadge: "Mitra APSSI",
    category: "medis",
    price: 750000,
    priceUnit: "/ hari pertandingan",
    rating: 4.7,
    reviewCount: 195,
    features: [
      "2 Fisioterapis olahraga berlisensi APSSI",
      "Penanganan cedera akut lapangan: RICE Protocol & Taping elastis",
      "Screening Return-to-Play dan tes concussion",
      "Pencatatan rekam medis cedera ke database BoladID",
    ],
    description: "Dukungan profesional mitigasi cedera langsung di bench pertandingan untuk kompetisi usia dini.",
  },
  {
    id: "MKT-LOG-01",
    name: "Paket Bola Pertandingan Resmi Standar PSSI (10 Bola)",
    provider: "Specs Official Partner PSSI",
    providerBadge: "Official PSSI Partner",
    category: "logistik",
    price: 2450000,
    priceUnit: "/ paket (10 bola + tas jaring)",
    rating: 4.8,
    reviewCount: 450,
    features: [
      "Pilihan Ukuran: Size 4 (KU-10 s.d. KU-12) atau Size 5 (KU-14+)",
      "Standar FIFA Quality Pro & Emboss Logo Resmi PSSI",
      "Konstruksi Thermo-Bonded tahan air",
      "Bonus pompa digital presisi 0.6 - 0.8 bar",
    ],
    description: "Bola resmi yang digunakan pada seluruh festival Grassroots dan kompetisi Piala Soeratin.",
  },
  {
    id: "MKT-LOG-02",
    name: "Papan Pergantian Pemain Elektronik Dual-Sided LED",
    provider: "Sportronics Nusantara",
    providerBadge: "Mitra APSSI",
    category: "logistik",
    price: 3200000,
    priceUnit: "/ unit",
    rating: 4.9,
    reviewCount: 88,
    features: [
      "LED Ultra-Bright untuk kondisi terik matahari",
      "Nomor masuk (Hijau) & keluar (Merah)",
      "Baterai tahan 4-5 pertandingan",
      "Bodi tahan hujan bersertifikasi IP54",
    ],
    description: "Perangkat standar untuk operator matchday dan meja wasit cadangan.",
  },
  {
    id: "MKT-VEN-01",
    name: "Sewa Lapangan Rumput Alami Std. Arcamanik (Match Slot)",
    provider: "UPTD Pengelolaan Gelora Olahraga Asprov Jabar",
    providerBadge: "Terakreditasi Asprov",
    category: "venue",
    price: 850000,
    priceUnit: "/ slot (2 jam)",
    rating: 4.6,
    reviewCount: 210,
    features: [
      "Rumput Zoysia Matrella dengan drainase cepat",
      "Garis lapangan standar regulasi PSSI",
      "Akses ruang ganti ber-AC",
      "Tribun penonton kapasitas 2.000 kursi",
    ],
    description: "Venue terakreditasi untuk penyelenggaraan pertandingan Liga Grassroots Jawa Barat.",
  },
];

export const initialActivePolicies: ActivePolicyOrOrder[] = [
  {
    id: "POL-2026-0012",
    itemTitle: "BPJS Ketenagakerjaan Atlet Grassroots",
    category: "asuransi",
    provider: "BPJS Ketenagakerjaan RI",
    beneficiaryName: "Rizky Pratama",
    footballId: "BID-3273-0815-2011",
    policyOrOrderNumber: "0002891048123901",
    coverage: "Perawatan Medis Tanpa Batas Plafon + Santunan JKK",
    premiumPaid: 201600,
    startDate: "01 Jan 2026",
    expiryDate: "31 Des 2026",
    status: "active",
    claimHistory: [{
      claimId: "CLM-2026-081",
      incidentDate: "14 Okt 2026",
      description: "Sprain Ankle Grade 2 saat semifinal Liga Grassroots Arcamanik",
      amountRequested: 3500000,
      amountApproved: 3500000,
      status: "disbursed",
    }],
  },
  {
    id: "ORD-2026-0419",
    itemTitle: "Paket Unit Ambulans Siaga Gawat Darurat & AED",
    category: "medis",
    provider: "Palang Merah Indonesia & Medika Sports Jabar",
    beneficiaryName: "Panpel Liga Grassroots Jabar U-15",
    footballId: "ORG-32-ASPROV-JBR",
    policyOrOrderNumber: "ORD-MED-20261219-01",
    coverage: "Layanan Siaga 1 Hari Penuh di Std. Arcamanik",
    premiumPaid: 1250000,
    startDate: "19 Des 2026",
    expiryDate: "19 Des 2026",
    status: "active",
  },
];

export type EPACategory = "U-16" | "U-18" | "U-20";

export interface ClubPlayer {
  id: string;
  footballId: string;
  name: string;
  age: number | null;
  category: EPACategory;
  position: string;
  number: number | null;
  originSsb: string;
  contractType: "Beasiswa Penuh" | "Kontrak Semi-Pro" | "Magang EPA" | "Belum tercatat";
  minutesPlayed: number | null;
  matchesPlayed: number | null;
  isHomegrown: boolean | null;
  status: "active" | "injured" | "called_national_team" | "inactive";
  rosterLoanStatus?: "permanent" | "loaned_in" | "loaned_out";
  loanId?: string | undefined;
  loanTargetOrg?: string | undefined;
  loanEndDate?: string | undefined;
}

export interface ClubTransferRecord {
  id: string;
  footballId: string;
  playerName: string;
  category: EPACategory;
  fromSsb: string;
  toClub: string;
  requestDate: string;
  trainingCompensation: number;
  status: "pending_apssi" | "approved" | "rejected";
  suratKeluarNo: string;
}

export const clubProfile = {
  name: "Persib Bandung Pro Academy",
  nickname: "Maung Ngora",
  asprov: "PSSI Jawa Barat",
  licenseGrade: "PSSI Pro Club Licensing 2026 - Grade A",
  homeGround: "Stadion Sidolig / Gelora Bandung Lautan Api",
  headOfAcademy: "Coach Budiman Yunus (Lisensi A AFC)",
  totalPlayers: 68,
  activeTransfers: 3,
  homegrownRatio: "74%",
};

export const epaSquad: ClubPlayer[] = [
  {
    id: "CP-01",
    footballId: "BID-3273-0815-2011",
    name: "Rizky Pratama",
    age: 15,
    category: "U-16",
    position: "FW",
    number: 10,
    originSsb: "SSB Garuda Muda Bandung",
    contractType: "Beasiswa Penuh",
    minutesPlayed: 720,
    matchesPlayed: 9,
    isHomegrown: true,
    status: "active",
  },
  {
    id: "CP-02",
    footballId: "BID-3273-0102-2010",
    name: "Ahmad Fajar Subagja",
    age: 16,
    category: "U-16",
    position: "MF",
    number: 8,
    originSsb: "SSB UNI Bandung",
    contractType: "Beasiswa Penuh",
    minutesPlayed: 640,
    matchesPlayed: 8,
    isHomegrown: true,
    status: "active",
  },
  {
    id: "CP-03",
    footballId: "BID-3171-0512-2009",
    name: "Bagas Satria",
    age: 17,
    category: "U-18",
    position: "DF",
    number: 4,
    originSsb: "SSB Asiop Jakarta",
    contractType: "Kontrak Semi-Pro",
    minutesPlayed: 990,
    matchesPlayed: 11,
    isHomegrown: false,
    status: "called_national_team",
  },
  {
    id: "CP-04",
    footballId: "BID-3204-1120-2008",
    name: "Dandi Maulana",
    age: 18,
    category: "U-18",
    position: "GK",
    number: 1,
    originSsb: "SSB Saint Prima",
    contractType: "Kontrak Semi-Pro",
    minutesPlayed: 810,
    matchesPlayed: 9,
    isHomegrown: true,
    status: "active",
  },
  {
    id: "CP-05",
    footballId: "BID-3273-0304-2006",
    name: "Rafi Ramadhan",
    age: 20,
    category: "U-20",
    position: "MF",
    number: 6,
    originSsb: "Diklat Persib",
    contractType: "Kontrak Semi-Pro",
    minutesPlayed: 1120,
    matchesPlayed: 13,
    isHomegrown: true,
    status: "active",
  },
];

export const initialClubTransfers: ClubTransferRecord[] = [
  {
    id: "TRF-2026-001",
    footballId: "BID-3273-0815-2011",
    playerName: "Rizky Pratama",
    category: "U-16",
    fromSsb: "SSB Garuda Muda Bandung",
    toClub: "Persib Bandung Pro Academy",
    requestDate: "28 Nov 2026",
    trainingCompensation: 15000000,
    status: "approved",
    suratKeluarNo: "SK/SSB-GM/XI/2026/044",
  },
  {
    id: "TRF-2026-002",
    footballId: "BID-3204-0911-2010",
    playerName: "Farhan Hakim",
    category: "U-16",
    fromSsb: "SSB Saswco Bandung",
    toClub: "Persib Bandung Pro Academy",
    requestDate: "4 Des 2026",
    trainingCompensation: 12500000,
    status: "pending_apssi",
    suratKeluarNo: "SK/SAS/XII/2026/012",
  },
  {
    id: "TRF-2026-003",
    footballId: "BID-3374-0402-2008",
    playerName: "Gilang Ramadhan",
    category: "U-18",
    fromSsb: "SSB Terang Bangsa Semarang",
    toClub: "Persib Bandung Pro Academy",
    requestDate: "1 Des 2026",
    trainingCompensation: 22000000,
    status: "pending_apssi",
    suratKeluarNo: "SK/TB-SMG/XII/2026/089",
  },
];

export interface SSBLegalProfile {
  id?: string;
  organizationId?: string;
  name: string;
  legalName?: string;
  city?: string;
  province?: string;
  affiliationNumber?: string;
  accreditationLevel?: "Bintang 1" | "Bintang 2" | "Bintang 3" | "Belum tercatat";
  accreditationScore?: number | null;
  address?: string;
  status?: "verified" | "pending" | "revision" | "rejected" | "not_submitted";
  popularName?: string;
  ahuNumber?: string;
  foundationNpwp?: string;
  asprovAffiliationNumber?: string;
  legalRepresentative?: string;
  contactPhone?: string;
  officialEmail?: string;
  homebaseAddress?: string;
  uploadedDocuments?: Array<{
    type: string;
    name: string;
    fileName: string;
    size: number;
    contentType: string;
    storagePath: string;
    status: Status;
    uploadedAt: string;
  }>;
  badgeLevel: "Bintang 1" | "Bintang 2" | "Bintang 3" | "Belum tercatat";
  score: number | null;
  skKemenkumham: string;
  npwp: string;
  asprovRec: string;
  safeguardingPact: boolean | null;
  documents: Array<{ name: string; number: string; status: "verified" | "pending" | "revision" | "rejected"; validUntil: string }>;
}

export interface SSBAgeGroup {
  id: string;
  ku: string;
  name: string;
  headCoach: string;
  coachLicense: string;
  coachKta: string;
  enrolled: number;
  capacity: number | null;
  coachRatio: string;
  homeGround: string;
  schedule: string;
}

export interface SSBStudentTransfer {
  id: string;
  playerName: string;
  footballId: string;
  ageGroup: string;
  type: "masuk" | "keluar";
  otherClub: string;
  date: string;
  status: "verified" | "pending" | "revision";
  guardianConsent: boolean;
  compensation: string;
  reason: string;
}

export interface SSBStaffMember {
  id: string;
  name: string;
  role: string;
  license: string;
  ktaNumber: string;
  ktaStatus: "active" | "expired" | "renewal";
  safeguardingCertified: boolean;
  assignedKU: string;
}

export interface SSBInventoryItem {
  id: string;
  name: string;
  category: "Bola & Rompi" | "Peralatan Taktis" | "Medis & Keselamatan";
  qty: number;
  unit: string;
  condition: "Baik" | "Perlu Perbaikan" | "Habis / Rusak";
  location: string;
  lastChecked: string;
}

export const ssbProfileData: SSBLegalProfile = {
  name: "SSB Garuda Muda Bandung",
  badgeLevel: "Bintang 2",
  score: 88,
  skKemenkumham: "AHU-0019284.AH.01.07.2021",
  npwp: "84.920.194.2-429.000",
  asprovRec: "042/REK-ASPROV-JBR/VII/2023",
  safeguardingPact: true,
  documents: [
    { name: "SK Kemenkumham RI", number: "AHU-0019284.AH.01.07", status: "verified", validUntil: "Permanen" },
    { name: "NPWP Lembaga Yayasan", number: "84.920.194.2-429", status: "verified", validUntil: "Aktif" },
    { name: "Surat Afiliasi Asprov PSSI Jabar", number: "042/REK-ASPROV/23", status: "verified", validUntil: "31 Des 2026" },
    { name: "Pakta Child Safeguarding PSSI", number: "CS-PSSI-2024-912", status: "verified", validUntil: "31 Des 2027" },
    { name: "Sertifikasi Lapangan Arcamanik", number: "SL-JBR-8812", status: "verified", validUntil: "15 Agu 2027" },
  ],
};

export const ssbAgeGroupsData: SSBAgeGroup[] = [
  { id: "ku10", ku: "KU-10", name: "Garuda Muda U-10 Fun Grassroots", headCoach: "Coach Rudi Haryanto", coachLicense: "Lisensi D Nasional", coachKta: "KTA-APSSI-32-004812", enrolled: 22, capacity: 24, coachRatio: "1:11", homeGround: "Lapangan Sintetis Secapa AD", schedule: "Rabu & Sabtu, 15:30 WIB" },
  { id: "ku12", ku: "KU-12", name: "Garuda Muda U-12 Development", headCoach: "Coach Deni Pratama", coachLicense: "Lisensi C PSSI", coachKta: "KTA-APSSI-32-005119", enrolled: 26, capacity: 28, coachRatio: "1:13", homeGround: "Stadion Arcamanik Sub B", schedule: "Selasa, Kamis, Sabtu, 15:30 WIB" },
  { id: "ku14", ku: "KU-14", name: "Garuda Muda U-14 Youth Filanesia", headCoach: "Coach Hendra Wijaya", coachLicense: "Lisensi C AFC", coachKta: "KTA-APSSI-32-003920", enrolled: 24, capacity: 25, coachRatio: "1:12", homeGround: "Stadion Arcamanik Utama", schedule: "Senin, Rabu, Jumat, 16:00 WIB" },
  { id: "ku16", ku: "KU-16", name: "Garuda Muda U-16 Elite Prep", headCoach: "Coach Bambang Sulaiman", coachLicense: "Lisensi B AFC", coachKta: "KTA-APSSI-32-001044", enrolled: 25, capacity: 26, coachRatio: "1:12", homeGround: "Stadion Arcamanik Utama", schedule: "Senin s.d. Jumat, 16:00 WIB" },
];

export const ssbTransfersData: SSBStudentTransfer[] = [
  { id: "trf-1", playerName: "Rizky Pratama", footballId: "BID-3273-0815-2011", ageGroup: "KU-14", type: "keluar", otherClub: "Persib Bandung EPA U-14", date: "12 Des 2026", status: "verified", guardianConsent: true, compensation: "Rp 7.500.000", reason: "Promosi ke Elite Pro Academy (EPA)" },
  { id: "trf-2", playerName: "Dimas Anggara", footballId: "BID-3273-0412-2013", ageGroup: "KU-12", type: "masuk", otherClub: "SSB Saswco Bandung", date: "05 Des 2026", status: "verified", guardianConsent: true, compensation: "Rp 1.200.000", reason: "Pindah domisili keluarga ke Bandung Timur" },
  { id: "trf-3", playerName: "Faiz Ramadhan", footballId: "BID-3273-0919-2010", ageGroup: "KU-16", type: "keluar", otherClub: "ASIOP Academy Jakarta", date: "28 Nov 2026", status: "pending", guardianConsent: true, compensation: "Rp 5.000.000", reason: "Beasiswa pembinaan lanjutan" },
];

export const ssbStaffData: SSBStaffMember[] = [
  { id: "stf-1", name: "Coach Hendra Wijaya", role: "Direktur Teknik & Head Coach U-14", license: "Lisensi C AFC", ktaNumber: "KTA-APSSI-32-003920", ktaStatus: "active", safeguardingCertified: true, assignedKU: "KU-14 & Supervisi Kurikulum" },
  { id: "stf-2", name: "Coach Rudi Haryanto", role: "Pelatih Kepala KU-10", license: "Lisensi D Nasional", ktaNumber: "KTA-APSSI-32-004812", ktaStatus: "active", safeguardingCertified: true, assignedKU: "KU-10" },
  { id: "stf-3", name: "Coach Deni Pratama", role: "Pelatih Kepala KU-12", license: "Lisensi C PSSI", ktaNumber: "KTA-APSSI-32-005119", ktaStatus: "active", safeguardingCertified: true, assignedKU: "KU-12" },
  { id: "stf-4", name: "dr. Asep Suryana", role: "Fisioterapis & Tim Medis", license: "Sertifikasi Sports Physio", ktaNumber: "MED-PSSI-2023-019", ktaStatus: "active", safeguardingCertified: true, assignedKU: "Seluruh Kelompok Usia" },
];

export const ssbInventoryData: SSBInventoryItem[] = [
  { id: "inv-1", name: "Bola Sepak No. 4 (FIFA Basic)", category: "Bola & Rompi", qty: 35, unit: "Buah", condition: "Baik", location: "Gudang Arcamanik Rak A", lastChecked: "08 Des 2026" },
  { id: "inv-2", name: "Bola Sepak No. 5 (FIFA Quality)", category: "Bola & Rompi", qty: 30, unit: "Buah", condition: "Baik", location: "Gudang Arcamanik Rak A", lastChecked: "08 Des 2026" },
  { id: "inv-3", name: "Rompi Latihan 4 Warna (Merah/Kuning/Biru/Hijau)", category: "Bola & Rompi", qty: 80, unit: "Pcs", condition: "Baik", location: "Gudang Rak B", lastChecked: "01 Des 2026" },
  { id: "inv-4", name: "Agility Ladder & Cone Mangkok 50 pcs", category: "Peralatan Taktis", qty: 8, unit: "Set", condition: "Baik", location: "Loker Lapangan", lastChecked: "05 Des 2026" },
  { id: "inv-5", name: "Manekin Free-kick Portabel", category: "Peralatan Taktis", qty: 4, unit: "Unit", condition: "Perlu Perbaikan", location: "Pinggir Lapangan Arcamanik", lastChecked: "02 Des 2026" },
  { id: "inv-6", name: "Defibrilator Eksternal Otomatis (AED)", category: "Medis & Keselamatan", qty: 1, unit: "Unit", condition: "Baik", location: "Ruang Medis Lapangan", lastChecked: "09 Des 2026" },
  { id: "inv-7", name: "Tas P3K Kit Lapangan & Cold Spray", category: "Medis & Keselamatan", qty: 3, unit: "Tas", condition: "Baik", location: "Bench Medis", lastChecked: "09 Des 2026" },
];

export type FilanesiaPillar = "Teknik" | "Taktik" | "Fisik" | "Mental" | "Sosial";

export interface FilanesiaAssessment {
  pillar: FilanesiaPillar;
  score: number;
  benchmark: number;
  subParams: { name: string; score: number; note: string }[];
}

export interface PlayerMatchLog {
  id: string;
  date: string;
  competition: string;
  matchDay: string;
  opponent: string;
  result: "win" | "draw" | "loss";
  scoreText: string;
  role: "Starter" | "Pengganti";
  minutesPlayed: number;
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  rating: number;
  refereeBAP: string;
  stadium: string;
  veoVideoUrl?: string;
  events: { minute: number; type: "goal" | "assist" | "yellow_card" | "sub"; player: string; desc: string }[];
  lineup: { number: number; name: string; pos: string; isUser?: boolean }[];
}

export interface PlayerGoalItem {
  id: string;
  title: string;
  pillar: FilanesiaPillar;
  targetDate: string;
  status: "active" | "completed";
  progressPercent: number;
  coachFeedback?: string;
}

export interface PlayerTrophyItem {
  id: string;
  title: string;
  competition: string;
  year: string;
  category: "Gelar Tim" | "Penghargaan Individu";
  organizer: string;
  certificateNo: string;
  isOfficial: boolean;
}

export interface CoachEvaluationNote {
  id: string;
  date: string;
  coachName: string;
  license: string;
  topic: string;
  notes: string;
  homeworkDrill: string;
}

export const playerFilanesiaRadarData: FilanesiaAssessment[] = [
  { pillar: "Teknik", score: 82, benchmark: 74, subParams: [
    { name: "First Touch & Kontrol Bola", score: 85, note: "Penerimaan bola terarah sangat baik di bawah tekanan." },
    { name: "Akurasi Umpan Pendek & Sedang", score: 84, note: "Akurasi 88% pada sepertiga akhir lapangan." },
    { name: "Dribbling & Ball Protection", score: 78, note: "Mampu melindungi bola dengan postur tubuh seimbang." },
    { name: "Penyelesaian Akhir (Finishing)", score: 81, note: "Penempatan bola akurat menggunakan kedua kaki." },
  ] },
  { pillar: "Taktik", score: 75, benchmark: 70, subParams: [
    { name: "Scanning Lapangan (Vision)", score: 78, note: "Mulai rutin memeriksa bahu sebelum menerima umpan." },
    { name: "Penempatan Posisi (Positioning)", score: 76, note: "Mengisi celah half-space secara tepat waktu." },
    { name: "Transisi Menyerang ke Bertahan", score: 71, note: "Perlu meningkatkan kecepatan pressing balik saat kehilangan bola." },
  ] },
  { pillar: "Fisik", score: 70, benchmark: 72, subParams: [
    { name: "Sprint 30 Meter", score: 76, note: "Catatan waktu 4.38 detik (kategori baik)." },
    { name: "Kelincahan (Agility T-Test)", score: 74, note: "Perubahan arah cepat dan stabil." },
    { name: "Daya Tahan Aerobik (Beep Test)", score: 65, note: "Level 11.2, tingkatkan kapasitas VO₂ Max ke level 12." },
    { name: "Kekuatan Inti & Keseimbangan", score: 68, note: "Stabil saat kontak fisik satu lawan satu." },
  ] },
  { pillar: "Mental", score: 84, benchmark: 73, subParams: [
    { name: "Ketahanan di Bawah Tekanan", score: 85, note: "Tetap tenang saat tim tertinggal skor." },
    { name: "Fokus & Konsentrasi Laga", score: 83, note: "Disiplin menjaga instruksi formasi selama 70 menit." },
    { name: "Fighting Spirit & Agresivitas Positif", score: 84, note: "Semangat juang tinggi tanpa memicu pelanggaran kotor." },
  ] },
  { pillar: "Sosial", score: 88, benchmark: 75, subParams: [
    { name: "Komunikasi Antar Lini", score: 86, note: "Vokal mengarahkan rekan pemain sayap." },
    { name: "Respek terhadap Wasit & Lawan", score: 92, note: "Zero kartu akibat protes; teladan fairplay di tim." },
    { name: "Kedisiplinan & Ketepatan Waktu", score: 87, note: "Tingkat kehadiran latihan 96% selalu tepat waktu." },
  ] },
];

export const playerQuarterlyTrends = [
  { quarter: "Kuartal 1 (Mei 2026)", overallScore: 68.5, coach: "Coach Dimas Saputra", status: "Kenaikan Fase KU-14 ke U-15" },
  { quarter: "Kuartal 2 (Agu 2026)", overallScore: 72.0, coach: "Coach Dimas Saputra", status: "Pemain Inti Tim U-15" },
  { quarter: "Kuartal 3 (Nov 2026)", overallScore: 76.2, coach: "Coach Dimas Saputra", status: "Performa Unggulan Liga Jabar" },
];

export const playerCoachNotesList: CoachEvaluationNote[] = [
  { id: "NOTE-001", date: "28 November 2026", coachName: "Coach Dimas Saputra", license: "Lisensi B AFC", topic: "Evaluasi Pasca Laga vs Persib Junior U-15", notes: "Visi bermain Rizky sangat matang. Dua assist tercipta dari kejelian scanning ruang antar bek. Catatan perbaikan: saat transisi bertahan, jangan terpaku melihat bola, segera tutup jalur umpan nomor 8 lawan.", homeworkDrill: "Latihan scanning 2 kali sebelum menerima bola pantul di tembok (3 set x 50 sentuhan/hari)." },
  { id: "NOTE-002", date: "14 Oktober 2026", coachName: "Coach Hendro Kartiko", license: "Pelatih Fisik Lisensi C AFC", topic: "Hasil Tes Fisik Berkala Kuartal 3", notes: "Kecepatan akselerasi 10m pertama meningkat pesat. Daya tahan kardio aerobik masih perlu ditingkatkan agar konsisten menekan hingga menit 70.", homeworkDrill: "Interval run 150m (tempo 75%) jeda istirahat aktif 30 detik (sebanyak 8 repetisi, 2 kali seminggu)." },
];

export const playerMatchLogsData: PlayerMatchLog[] = [
  { id: "MATCH-2026-001", date: "05 Des 2026", competition: "Liga Grassroots Jawa Barat U-15", matchDay: "Pekan 8", opponent: "Persib Junior U-15", result: "win", scoreText: "3 - 1", role: "Starter", minutesPlayed: 65, goals: 1, assists: 2, yellowCards: 0, redCards: 0, rating: 8.9, refereeBAP: "BAP-WASIT-JB-2026-1182", stadium: "Stadion Arcamanik, Bandung", veoVideoUrl: "https://veo.co/matches/garudamuda-vs-persib-u15", events: [
    { minute: 14, type: "assist", player: "Rizky Pratama", desc: "Umpan terobosan akurat ke Bagas Wicaksono" },
    { minute: 38, type: "goal", player: "Rizky Pratama", desc: "Tendangan mendatar menyusur tanah kaki kanan" },
    { minute: 52, type: "assist", player: "Rizky Pratama", desc: "Sepak pojok melengkung disundul Fajar Maulana" },
    { minute: 65, type: "sub", player: "Rizky Pratama", desc: "Digantikan Aldi Firmansyah" },
  ], lineup: [
    { number: 1, name: "Satria Pratama", pos: "Kiper" }, { number: 4, name: "Reza Anugrah", pos: "Bek Tengah" },
    { number: 5, name: "Fajar Maulana", pos: "Bek Tengah" }, { number: 8, name: "Ardan Fauzi", pos: "Gelandang Bertahan" },
    { number: 10, name: "Rizky Pratama", pos: "Gelandang Serang", isUser: true }, { number: 9, name: "Bagas Wicaksono", pos: "Penyerang Depan" },
  ] },
  { id: "MATCH-2026-002", date: "28 Nov 2026", competition: "Liga Grassroots Jawa Barat U-15", matchDay: "Pekan 7", opponent: "SSB UNI Bandung U-15", result: "draw", scoreText: "1 - 1", role: "Starter", minutesPlayed: 70, goals: 0, assists: 1, yellowCards: 1, redCards: 0, rating: 7.8, refereeBAP: "BAP-WASIT-JB-2026-1140", stadium: "Lapangan Lodaya, Bandung", events: [
    { minute: 31, type: "assist", player: "Rizky Pratama", desc: "Crossing silang ke tiang jauh" },
    { minute: 58, type: "yellow_card", player: "Rizky Pratama", desc: "Pelanggaran taktis menghentikan counter attack" },
  ], lineup: [
    { number: 1, name: "Satria Pratama", pos: "Kiper" }, { number: 10, name: "Rizky Pratama", pos: "Gelandang Serang", isUser: true },
    { number: 9, name: "Bagas Wicaksono", pos: "Penyerang Depan" },
  ] },
  { id: "MATCH-2026-003", date: "21 Nov 2026", competition: "Liga Grassroots Jawa Barat U-15", matchDay: "Pekan 6", opponent: "Akademi Cimahi United U-15", result: "win", scoreText: "4 - 0", role: "Starter", minutesPlayed: 55, goals: 2, assists: 0, yellowCards: 0, redCards: 0, rating: 8.7, refereeBAP: "BAP-WASIT-JB-2026-1092", stadium: "Stadion Sangkuriang, Cimahi", events: [
    { minute: 19, type: "goal", player: "Rizky Pratama", desc: "Tendangan bebas melengkung sudut gawang" },
    { minute: 44, type: "goal", player: "Rizky Pratama", desc: "Rebound bola muntah kiper lawan" },
  ], lineup: [{ number: 10, name: "Rizky Pratama", pos: "Gelandang Serang", isUser: true }] },
];

export const playerTrophiesList: PlayerTrophyItem[] = [
  { id: "TRP-001", title: "Pencetak Gol Terbanyak (Top Scorer)", competition: "Festival Sepakbola Pelajar U-15 Bandung Raya 2026", year: "2026", category: "Penghargaan Individu", organizer: "APSSI Kota Bandung", certificateNo: "SERT-APSSI-BDG-2026-089", isOfficial: true },
  { id: "TRP-002", title: "Pemain Terbaik Bulan Oktober", competition: "Liga Grassroots Jawa Barat Seri II", year: "2026", category: "Penghargaan Individu", organizer: "Asprov PSSI Jawa Barat", certificateNo: "SERT-PSSI-JBR-2026-112", isOfficial: true },
  { id: "TRP-003", title: "Juara 2 (Runner-Up) Kejuaraan Provinsi", competition: "Piala Menpora Grassroots Cup Jawa Barat U-14", year: "2025", category: "Gelar Tim", organizer: "Kemenpora RI & PSSI Jabar", certificateNo: "SERT-KMNP-2025-0441", isOfficial: true },
];

export const initialPlayerGoals: PlayerGoalItem[] = [
  { id: "GOAL-001", title: "Scanning frekuensi minimal 2x sebelum menerima umpan terobosan", pillar: "Taktik", targetDate: "31 Des 2026", status: "active", progressPercent: 70, coachFeedback: "Coach Dimas: Sudah terlihat kemajuan signifikan saat uji tanding." },
  { id: "GOAL-002", title: "Meningkatkan daya tahan aerobik Beep Test mencapai Level 12.0", pillar: "Fisik", targetDate: "15 Jan 2027", status: "active", progressPercent: 50, coachFeedback: "Coach Hendro: Jaga konsistensi interval run mingguan." },
  { id: "GOAL-003", title: "Sprint 30m di bawah 4.40 detik", pillar: "Fisik", targetDate: "15 Nov 2026", status: "completed", progressPercent: 100, coachFeedback: "Tercapai: 4.38 detik tercatat pada tes fisik Nov 2026." },
];

export interface ChildRecord {
  id: string;
  name: string;
  footballId: string;
  category: string;
  team: string;
  dob: string;
  att: number | null;
  verified: boolean;
  photoUrl?: string;
  consents: {
    emergencyMedical: boolean;
    matchPhoto: boolean;
    verifiedScout: boolean;
    awayTrip: boolean;
  };
}

export const parentKidsList: ChildRecord[] = [
  {
    id: "child-1",
    name: "Rizky Pratama",
    footballId: "BID-3273-0815-2011",
    category: "KU-15 (Competitive)",
    team: "SSB Garuda Muda U-15",
    dob: "15 Agustus 2011",
    att: 96,
    verified: true,
    consents: { emergencyMedical: true, matchPhoto: true, verifiedScout: true, awayTrip: true },
  },
  {
    id: "child-2",
    name: "Satria Pratama",
    footballId: "BID-3273-2204-2016",
    category: "KU-10 (Grassroots)",
    team: "SSB Garuda Muda KU-10",
    dob: "22 April 2016",
    att: 90,
    verified: true,
    consents: { emergencyMedical: true, matchPhoto: false, verifiedScout: false, awayTrip: false },
  },
];

export interface ConsentAuditItem {
  id: string;
  childName: string;
  consentType: string;
  grantedDate: string;
  guardianName: string;
  status: "active" | "revoked";
  revokedDate?: string;
  revocationReason?: string;
  digitalFingerprint: string;
}

export const initialConsentAudits: ConsentAuditItem[] = [
  { id: "PDP-2026-0815-01", childName: "Rizky Pratama", consentType: "Izin Medis Darurat & Pertolongan Pertama", grantedDate: "10 Januari 2026 · 09:30 WIB", guardianName: "Bambang Pratama (Ayah Kandung)", status: "active", digitalFingerprint: "SHA256:7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069" },
  { id: "PDP-2026-0815-02", childName: "Rizky Pratama", consentType: "Hak Siar Dokumentasi & Live Streaming Kompetisi", grantedDate: "12 Januari 2026 · 14:15 WIB", guardianName: "Bambang Pratama (Ayah Kandung)", status: "active", digitalFingerprint: "SHA256:5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8" },
  { id: "PDP-2026-2204-01", childName: "Satria Pratama", consentType: "Hak Siar Dokumentasi Pertandingan Publik", grantedDate: "05 Februari 2026 · 10:00 WIB", guardianName: "Bambang Pratama (Ayah Kandung)", status: "revoked", revokedDate: "20 Februari 2026 · 16:40 WIB", revocationReason: "Permintaan perlindungan privasi anak di bawah umur 12 tahun.", digitalFingerprint: "SHA256:4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a" },
];

export const publicPlayerRecords: Record<string, { name: string; footballId: string; birthYear: string; category: string; club: string; region: string; status: "verified" | "pending"; pssiVerifiedDate: string }> = {
  "BID-3273-0815-2011": { name: "Rizky Pratama", footballId: "BID-3273-0815-2011", birthYear: "2011 (KU-15)", category: "Pemain Kompetisi Muda", club: "SSB Garuda Muda Bandung", region: "Kota Bandung, Jawa Barat", status: "verified", pssiVerifiedDate: "15 Januari 2026" },
  "BID-3273-2204-2016": { name: "Satria Pratama", footballId: "BID-3273-2204-2016", birthYear: "2016 (KU-10)", category: "Grassroots Foundation", club: "SSB Garuda Muda Bandung", region: "Kota Bandung, Jawa Barat", status: "verified", pssiVerifiedDate: "02 Februari 2026" },
};

export interface KomdisDecision {
  skNumber: string;
  date: string;
  respondent: string;
  entityType: "Pemain" | "Klub" | "Ofisial";
  violation: string;
  sanction: string;
  fineAmount: string;
  appealDeadline: string;
  status: "Berkekuatan Hukum Tetap" | "Masa Banding";
}

export const komdisRegistryData: KomdisDecision[] = [
  { skNumber: "SK-KOMDIS/014/ASPROV-JBR/XI/2026", date: "28 November 2026", respondent: "Fajar Pratama (Bina Sentra)", entityType: "Pemain", violation: "Tindakan tidak sportif kartu merah langsung (menjegal dari belakang)", sanction: "Larangan bermain 2 pertandingan resmi kompetisi PSSI", fineAmount: "Rp 500.000,-", appealDeadline: "05 Desember 2026", status: "Berkekuatan Hukum Tetap" },
  { skNumber: "SK-KOMDIS/015/ASPROV-JBR/XII/2026", date: "04 Desember 2026", respondent: "SSB Putra Panjalu U-15", entityType: "Klub", violation: "Memainkan pemain tanpa verifikasi keabsahan dokumen Dapodik", sanction: "Diskualifikasi dari turnamen & denda pembinaan", fineAmount: "Rp 2.500.000,-", appealDeadline: "12 Desember 2026", status: "Masa Banding" },
];

export interface CompetitionDetailData {
  id: string;
  name: string;
  category: string;
  season: string;
  sanctionNumber: string;
  regulations: { duration: string; ballSize: string; substitutions: string; venue: string };
  groupA: Array<{ team: string; p: number; w: number; d: number; l: number; gf: number; ga: number; gd: number; pts: number }>;
  groupB: Array<{ team: string; p: number; w: number; d: number; l: number; gf: number; ga: number; gd: number; pts: number }>;
  bracket: {
    semifinal1: { home: string; away: string; score: string; status: string };
    semifinal2: { home: string; away: string; score: string; status: string };
    final: { home: string; away: string; score: string; status: string };
  };
  matches: Array<{ id: string; stage: string; home: string; away: string; score?: string; time: string; venue: string; status: "completed" | "upcoming" }>;
  topScorers: Array<{ rank: number; name: string; team: string; goals: number }>;
}

export interface SSBCurriculumItem {
  id: string;
  ageGroup?: string;
  filanesiaPillar?: string;
  approvedByAPSSI?: boolean;
  fileUrl?: string;
  fileSize?: string;
  lastUpdated?: string;
  title: string;
  ageCategory: string;
  focus: string;
  durationWeeks: number;
  accreditationLevel: "Bintang 1" | "Bintang 2" | "Bintang 3" | "Belum tercatat";
  sessionsCount: number | null;
  approvedByAsprov: boolean;
  documentSummary: string;
  phases: Array<{ name: string; minutes: number; objective: string }>;
}

export const ssbCurriculumsData: SSBCurriculumItem[] = [
  {
    id: "CURR-KU10-2026",
    title: "Kurikulum Grassroots: Kegembiraan & Penguasaan Bola Dasar",
    ageCategory: "KU-10 (Grassroots)",
    focus: "Ball mastery, 1v1 play, dan penanaman nilai fair play",
    durationWeeks: 16,
    accreditationLevel: "Bintang 3",
    sessionsCount: 48,
    approvedByAsprov: true,
    documentSummary: "Silabus 4 fase berstandar Filanesia dengan bola nomor 4 dan lapangan 50x35m. Menekankan sentuhan bola maksimal tanpa tekanan hasil pertandingan.",
    phases: [
      { name: "Pemanasan Bermain (Fun Games)", minutes: 15, objective: "Aktivasi koordinasi fisik dan kelincahan dengan bola" },
      { name: "Penguasaan Teknik 1v1", minutes: 25, objective: "Dribbling dua arah dan keberanian duel individu" },
      { name: "Permainan Lapangan Kecil (SSG 4v4)", minutes: 35, objective: "Pengambilan keputusan mandiri tanpa intervensi keras" },
      { name: "Refleksi & Fun Shooting", minutes: 15, objective: "Pendinginan dan penanaman disiplin sportif" },
    ],
  },
  {
    id: "CURR-KU15-2026",
    title: "Kurikulum Pengembangan Taktikal: 3 Momen Filanesia",
    ageCategory: "KU-15 (Youth Development)",
    focus: "Transisi menyerang-bertahan, position play, dan pressing terstruktur",
    durationWeeks: 24,
    accreditationLevel: "Bintang 3",
    sessionsCount: 72,
    approvedByAsprov: true,
    documentSummary: "Pedoman latihan taktis kelompok berstandar FIFA & PSSI Youth Development. Dilengkapi modul pencegahan cedera Peak Height Velocity (PHV).",
    phases: [
      { name: "Pemanasan Dinamis & Rondo 5v2", minutes: 15, objective: "Pemanasan neuromuskular dan sirkulasi bola cepat satu-dua sentuhan" },
      { name: "Position Play (Build-up dari Bawah)", minutes: 25, objective: "Pembongkaran blok pertahanan lawan melalui kiper dan pivot" },
      { name: "Game Taktikal 8v8 + 2 Netral", minutes: 35, objective: "Simulasi transisi kilat setelah kehilangan penguasaan bola" },
      { name: "Regenerasi Otot & Diskusi Video", minutes: 15, objective: "Peregangan statis dan pemahaman taktik kelompok" },
    ],
  },
];

export const publicCompetitionDetail: CompetitionDetailData = {
  id: "CMP-JBR-2026-01",
  name: "Liga Grassroots Jawa Barat U-15",
  category: "Kelompok Usia U-15 (Competitive)",
  season: "Musim 2026/2027",
  sanctionNumber: "SK-REK/042/ASPROV-JBR/XII/2026",
  regulations: {
    duration: "2 x 35 Menit (Jeda 10 Menit)",
    ballSize: "Ukuran No. 5 (Standar FIFA)",
    substitutions: "Maksimal 7 Pemain Cadangan (Rolling Substitution)",
    venue: "Stadion Arcamanik & Lapangan Lodaya Bandung",
  },
  groupA: [
    { team: "SSB Garuda Muda U-15", p: 5, w: 4, d: 1, l: 0, gf: 14, ga: 2, gd: 12, pts: 13 },
    { team: "Persib Junior U-15", p: 5, w: 4, d: 0, l: 1, gf: 11, ga: 4, gd: 7, pts: 12 },
    { team: "Bina Taruna Cimahi", p: 5, w: 2, d: 1, l: 2, gf: 7, ga: 8, gd: -1, pts: 7 },
    { team: "Akademi Sukabumi", p: 5, w: 1, d: 0, l: 4, gf: 4, ga: 11, gd: -7, pts: 3 },
    { team: "SSB Tasik Raya", p: 5, w: 0, d: 0, l: 5, gf: 2, ga: 13, gd: -11, pts: 0 },
  ],
  groupB: [
    { team: "Bina Sentra Cirebon", p: 5, w: 4, d: 1, l: 0, gf: 12, ga: 3, gd: 9, pts: 13 },
    { team: "SSB Pajajaran Bogor", p: 5, w: 3, d: 1, l: 1, gf: 9, ga: 5, gd: 4, pts: 10 },
    { team: "Akademi Priangan", p: 5, w: 2, d: 1, l: 2, gf: 6, ga: 7, gd: -1, pts: 7 },
    { team: "Young Tiger Bekasi", p: 5, w: 1, d: 1, l: 3, gf: 5, ga: 8, gd: -3, pts: 4 },
    { team: "Putra Panjalu U-15", p: 5, w: 0, d: 0, l: 5, gf: 1, ga: 10, gd: -9, pts: 0 },
  ],
  bracket: {
    semifinal1: { home: "SSB Garuda Muda U-15", away: "SSB Pajajaran Bogor", score: "2 - 1", status: "Selesai" },
    semifinal2: { home: "Bina Sentra Cirebon", away: "Persib Junior U-15", score: "1 - 2", status: "Selesai" },
    final: { home: "SSB Garuda Muda U-15", away: "Persib Junior U-15", score: "vs", status: "Minggu, 14 Des · 15:30" },
  },
  matches: [
    { id: "M-01", stage: "Babak Grup", home: "SSB Garuda Muda", away: "Persib Junior", score: "2 - 1", time: "01 Des 2026 · 09:00", venue: "Stadion Arcamanik", status: "completed" },
    { id: "M-02", stage: "Babak Grup", home: "Bina Sentra Cirebon", away: "SSB Pajajaran", score: "1 - 1", time: "01 Des 2026 · 10:30", venue: "Lapangan Lodaya", status: "completed" },
    { id: "M-03", stage: "Semifinal", home: "SSB Garuda Muda", away: "SSB Pajajaran", score: "2 - 1", time: "08 Des 2026 · 14:00", venue: "Stadion Arcamanik", status: "completed" },
    { id: "M-04", stage: "Final Akbar", home: "SSB Garuda Muda", away: "Persib Junior", score: "vs", time: "14 Des 2026 · 15:30", venue: "Stadion Arcamanik", status: "upcoming" },
  ],
  topScorers: [
    { rank: 1, name: "Rizky Pratama", team: "SSB Garuda Muda", goals: 7 },
    { rank: 2, name: "Fajar Pratama", team: "Persib Junior", goals: 5 },
    { rank: 3, name: "Irfan Maulana", team: "Bina Sentra Cirebon", goals: 4 },
  ],
};

export interface RefereeAppointmentItem {
  id: string;
  letterNumber: string;
  match: string;
  competition: string;
  role: "Wasit Utama" | "Asisten Wasit 1" | "Asisten Wasit 2" | "Wasit Keempat";
  venue: string;
  kickoff: string;
  date: string;
  matchFee: string;
  status: "pending" | "accepted" | "declined";
  venueLatitude?: number;
  venueLongitude?: number;
  checkedIn: boolean;
  checkedInAt?: string;
  declineReason?: string;
}

export const initialRefereeAppointments: RefereeAppointmentItem[] = [
  { id: "APT-2026-1214-01", letterNumber: "ST-WASIT/088/KOMWAS-JBR/XII/2026", match: "SSB Garuda Muda vs Persib Junior (Final Akbar U-15)", competition: "Liga Grassroots Jawa Barat U-15", role: "Wasit Utama", venue: "Stadion Arcamanik, Bandung", kickoff: "15:30 WIB", date: "Minggu, 14 Desember 2026", matchFee: "Rp 650.000,- (Honor Resmi Asprov)", status: "accepted", venueLatitude: -6.9147, venueLongitude: 107.6782, checkedIn: false },
  { id: "APT-2026-1220-02", letterNumber: "ST-WASIT/091/KOMWAS-JBR/XII/2026", match: "Bina Taruna Cimahi vs Akademi Priangan (Perebutan Tempat Ketiga)", competition: "Liga Grassroots Jawa Barat U-15", role: "Wasit Utama", venue: "Lapangan Lodaya, Bandung", kickoff: "09:00 WIB", date: "Sabtu, 20 Desember 2026", matchFee: "Rp 550.000,- (Honor Resmi Asprov)", status: "pending", venueLatitude: -6.9288, venueLongitude: 107.6241, checkedIn: false },
];

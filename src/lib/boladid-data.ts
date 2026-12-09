export type RoleKey = "player" | "parent" | "coach" | "academy" | "apssi" | "pssi";

export const roles: Record<RoleKey, { label: string; scope: string; group: string }> = {
  player: { label: "Pemain", scope: "Rizky Pratama · U-15", group: "Personal" },
  parent: { label: "Orang Tua / Wali", scope: "Wali dari 2 anak", group: "Personal" },
  coach: { label: "Pelatih", scope: "SSB Garuda Muda · Lisensi C AFC", group: "Personal" },
  academy: { label: "Akademi / SSB", scope: "SSB Garuda Muda, Bandung", group: "Organisasi" },
  apssi: { label: "APSSI", scope: "Pengurus Pusat · Reviewer", group: "Tata Kelola" },
  pssi: { label: "PSSI / Asprov", scope: "Asprov Jawa Barat", group: "Tata Kelola" },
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

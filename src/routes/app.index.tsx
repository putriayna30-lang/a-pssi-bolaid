import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, AlertCircle, Building2, CalendarDays, Camera, CheckCircle2, ChevronRight, Clock, FileText, MapPin, MessageSquareQuote, Navigation, QrCode, ShieldCheck, Shirt, Sparkles, Trophy, Upload, UserCheck, Users, ClipboardCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { PageHeader, Panel, Stat, StatusBadge } from "@/components/boladid/ui-bits";
import { useRole } from "@/components/boladid/role-context";
import { useFieldResilience } from "@/components/boladid/field-resilience";
import { applications, initialConsentAudits, orgQueue, parentKidsList, person, refereeMatch, roles, roster, schedule, scoutProfiles, screeningDocs, skills, weeklyFixtures, type ChildRecord, type ConsentAuditItem } from "@/lib/boladid-data";
import { fetchPlayerProfile } from "@/lib/data-adapter";

export const Route = createFileRoute("/app/")({
  head: () => ({ meta: [{ title: "Beranda — A-PSSI BoladID" }, { name: "description", content: "Dasbor workspace A-PSSI BoladID." }, { property: "og:title", content: "Beranda — A-PSSI BoladID" }, { property: "og:description", content: "Dasbor workspace A-PSSI BoladID." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Dashboard,
});

interface TrainingSession {
  id: string;
  day: string;
  dateStr: string;
  time: string;
  title: string;
  type: "Latihan" | "Pertandingan";
  place: string;
  address: string;
  gpsCoords: string;
  coach: string;
  focus: string;
  dresscode: string;
  mandatoryGear: string[];
  weather: string;
  drills: { time: string; activity: string; category: string }[];
  checkinCode: string;
  status: "Belum Check-in" | "Hadir" | "Izin";
}

const initialSessions: TrainingSession[] = [
  { id: "SES-2026-1210", day: "Hari ini", dateStr: "Kamis, 10 Des 2026", time: "15.30 - 17.30 WIB", title: "Latihan Taktik — Transisi Positif Filanesia", type: "Latihan", place: "Lap. Siliwangi, Bandung", address: "Jl. Lombok No. 10, Merdeka, Sumur Bandung", gpsCoords: "-6.9147, 107.6186", coach: "Coach Dimas Saputra (Lisensi B PSSI / KTA-APSSI-32-004812)", focus: "Sirkulasi cepat dan counter-pressing", dresscode: "Rompi Merah Latihan A-PSSI, Celana Pendek Hitam, Kaos Kaki Putih", mandatoryGear: ["Sepatu Pul FG", "Shin Guard Wajib", "Tumbler Air Minum 1.5L", "Buku Catatan Taktik"], weather: "28°C Cerah Berawan", drills: [
    { time: "15.30 - 15.45", activity: "Pemanasan Dinamis & Rondo 4v2", category: "Pemanasan" },
    { time: "15.45 - 16.15", activity: "Sirkulasi Diamond & Ruang Antar Lini", category: "Teknik & Taktik" },
    { time: "16.15 - 17.00", activity: "Game Situasional 8v8 Transisi", category: "Game Realistis" },
    { time: "17.00 - 17.15", activity: "Cool-down dan Evaluasi Tim", category: "Penutup" },
  ], checkinCode: "SIL-815", status: "Belum Check-in" },
  { id: "SES-2026-1212", day: "Sab, 12 Des", dateStr: "Sabtu, 12 Des 2026", time: "08.00 - 10.30 WIB", title: "Liga Grassroots Jabar U-15 · vs Persib Junior", type: "Pertandingan", place: "Stadion Arcamanik, Bandung", address: "Jl. Pacuan Kuda No. 120, Arcamanik", gpsCoords: "-6.9112, 107.6743", coach: "Coach Dimas Saputra & Tim Analis", focus: "Pekan 8 Liga Resmi PSSI", dresscode: "Jersey Tanding Utama Putih-Biru, Shin Guard Resmi, Football ID", mandatoryGear: ["Sepatu Lapangan", "Peralatan Medis Personal", "QR / Kartu Football ID"], weather: "26°C Cerah", drills: [
    { time: "07.00 - 07.30", activity: "Screening DSP Digital", category: "Administrasi" },
    { time: "07.30 - 07.50", activity: "Pemanasan dan Briefing Strategi", category: "Aktivasi" },
    { time: "08.00 - 09.30", activity: "Pertandingan 2 x 35 Menit", category: "Pertandingan Resmi" },
  ], checkinCode: "ARC-120", status: "Belum Check-in" },
  { id: "SES-2026-1214", day: "Sen, 14 Des", dateStr: "Senin, 14 Des 2026", time: "15.30 - 17.00 WIB", title: "Latihan Fisik, Agility, & Daya Tahan Aerobik", type: "Latihan", place: "Lap. Siliwangi, Bandung", address: "Jl. Lombok No. 10, Merdeka, Sumur Bandung", gpsCoords: "-6.9147, 107.6186", coach: "Coach Hendra (Lisensi C)", focus: "Kelincahan dan daya tahan kardio", dresscode: "Kaos Latihan Abu-Abu, Celana Pendek Hitam", mandatoryGear: ["Sepatu Running", "Sepatu Pul FG", "Handuk Kecil", "Tumbler Isotonik"], weather: "29°C Berawan", drills: [
    { time: "15.30 - 15.50", activity: "Mobilitas Sendi & Aktivasi Otot Inti", category: "Pemanasan" },
    { time: "15.50 - 16.30", activity: "Agility Ladder & Shuttle Run", category: "Fisik" },
    { time: "16.30 - 17.00", activity: "Possession Fun Game", category: "Penutup" },
  ], checkinCode: "SIL-816", status: "Belum Check-in" },
];

function Schedule() {
  return (
    <Panel title="Jadwal mendatang" action={<CalendarDays className="h-4 w-4 text-muted-foreground" />}>
      <ul className="space-y-3">
        {schedule.map((item) => (
          <li key={item.title} className="grid grid-cols-[64px_minmax(0,1fr)] gap-3">
            <div className="rounded-lg bg-secondary py-2 text-center"><div className="text-[10px] font-semibold uppercase text-muted-foreground">{item.day}</div><div className="font-display font-extrabold">{item.time}</div></div>
            <div className="min-w-0"><div className="truncate font-semibold">{item.title}</div><div className="text-xs text-muted-foreground">{item.type} · {item.place}</div></div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function ScheduleWidget({ sessions, onOpenDetail }: { sessions: TrainingSession[]; onOpenDetail: (session: TrainingSession) => void }) {
  return (
    <Panel title="Kalender & Jadwal Latihan" action={<CalendarDays className="h-4 w-4 text-muted-foreground" />}>
      <ul className="space-y-3">{sessions.map((session) => (
        <li key={session.id} onClick={() => onOpenDetail(session)} className="group flex cursor-pointer items-center justify-between rounded-lg border border-transparent p-2 transition-colors hover:border-border hover:bg-secondary/40">
          <div className="grid grid-cols-[68px_minmax(0,1fr)] items-center gap-3"><div className="rounded-lg bg-secondary py-2 text-center"><div className="text-[10px] font-semibold uppercase text-muted-foreground">{session.day}</div><div className="font-display text-sm font-extrabold">{session.time.split(" ")[0]}</div></div><div className="min-w-0"><div className="truncate font-semibold group-hover:text-primary">{session.title}</div><div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground"><MapPin className="h-3 w-3" /><span className="truncate">{session.place}</span><span className={session.status === "Hadir" ? "text-success" : session.status === "Izin" ? "text-gold-foreground" : ""}>· {session.status}</span></div></div></div>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
        </li>
      ))}</ul>
    </Panel>
  );
}

function Skills() {
  return (
    <Panel title="Perkembangan">
      <div className="space-y-3">
        {skills.map((s) => (
          <div key={s.area}><div className="mb-1 flex justify-between text-sm"><span>{s.area}</span><span className="font-semibold">{s.value}</span></div><Progress value={s.value} /></div>
        ))}
      </div>
    </Panel>
  );
}

function PlayerHome() {
  const { queue, online, record } = useFieldResilience();
  const [profile, setProfile] = useState(person);
  useEffect(() => { fetchPlayerProfile(person.footballId).then(setProfile); }, []);
  const [sessions, setSessions] = useState<TrainingSession[]>(initialSessions);
  const [selectedSession, setSelectedSession] = useState<TrainingSession | null>(null);
  const [isCheckinOpen, setIsCheckinOpen] = useState(false);
  const [isLeaveOpen, setIsLeaveOpen] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const recordedSessions = sessions.map((session) => {
    const latest = queue.filter((item) => item.personId === profile.footballId && item.sessionId === session.id).at(-1);
    return latest ? { ...session, status: latest.kind === "checkin" ? "Hadir" as const : "Izin" as const } : session;
  });
  const activeSession = recordedSessions[0];
  const [leaveCategory, setLeaveCategory] = useState("sakit");
  const [leaveReason, setLeaveReason] = useState("");
  const [leaveSessionId, setLeaveSessionId] = useState(activeSession?.id ?? "");
  const [returnDate, setReturnDate] = useState("2026-12-14");
  const [fileName, setFileName] = useState<string | null>(null);

  if (!activeSession) return <PageHeader title="Belum ada sesi latihan" />;

  const handleCheckin = () => {
    if (!record({ sessionId: activeSession.id, personId: profile.footballId, kind: "checkin", label: `Presensi · ${activeSession.title}` })) { toast.error("Presensi belum tersimpan. Coba kembali."); return; }
    setSessions((current) => current.map((session) => session.id === activeSession.id ? { ...session, status: "Hadir" } : session));
    setIsCheckinOpen(false);
    toast.success(online ? "Presensi tersimpan (simulasi lokal)" : "Presensi masuk antrean offline", { description: "Tersimpan di perangkat ini; belum dikirim ke pelatih." });
  };

  const submitManualCode = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (manualCode.trim().toUpperCase() === activeSession.checkinCode) handleCheckin();
    else toast.error("Kode Presensi Tidak Sesuai", { description: `Masukkan kode sesi pelatih, misalnya ${activeSession.checkinCode}.` });
  };

  return (
    <>
      <PageHeader title={`Halo, ${profile.name.split(" ")[0]}!`} subtitle={`${profile.team} · ${profile.org} · No. Punggung 10`} actions={<div className="flex flex-wrap items-center gap-2"><Button variant="outline" size="sm" onClick={() => setIsLeaveOpen(true)} className="gap-2"><FileText className="h-4 w-4" />Ajukan Izin / Sakit</Button><Button size="sm" onClick={() => setIsCheckinOpen(true)} className="gap-2"><QrCode className="h-4 w-4 text-gold" />Check-in Lapangan</Button></div>} />

      {activeSession && (
        <div className="relative mb-6 overflow-hidden rounded-xl border border-primary/20 bg-primary/5 p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1"><div className="flex flex-wrap items-center gap-2"><span className="inline-flex items-center gap-1.5 rounded-full bg-primary/20 px-2.5 py-0.5 text-xs font-bold text-primary"><Clock className="h-3.5 w-3.5" />Sesi Latihan Hari Ini</span><span className="text-xs text-muted-foreground">Pukul {activeSession.time}</span></div><h3 className="font-display text-lg font-bold">{activeSession.title}</h3><p className="flex items-center gap-2 text-xs text-muted-foreground"><MapPin className="h-3.5 w-3.5 text-accent" />{activeSession.place} · {activeSession.coach}</p></div>
            <div className="flex flex-wrap items-center gap-2">{activeSession.status === "Hadir" ? <div className="flex items-center gap-2 rounded-lg bg-success/15 px-3 py-2 text-sm font-semibold text-success"><CheckCircle2 className="h-4 w-4" />{online ? "Hadir · simulasi lokal" : "Hadir · tersimpan offline"}</div> : activeSession.status === "Izin" ? <div className="flex items-center gap-2 rounded-lg bg-warning/15 px-3 py-2 text-sm font-semibold text-gold-foreground"><AlertCircle className="h-4 w-4" />Izin Tercatat</div> : <Button onClick={() => setIsCheckinOpen(true)}><Camera className="mr-2 h-4 w-4 text-gold" />Scan QR Sekarang</Button>}<Button variant="outline" size="sm" onClick={() => setSelectedSession(activeSession)}>Detail Sesi</Button></div>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-4"><Stat label="Kehadiran Latihan" value="96%" hint="24 hadir / 1 izin" /><Stat label="Pertandingan Resmi" value="14" hint="Musim kompetisi 2026" /><Stat label="Gol / Assist" value="9 / 6" hint="Kontribusi bulan ini" /><Stat label="Indeks Filanesia" value="76.2" hint="Evaluasi kuartal 4" /></div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]"><ScheduleWidget sessions={recordedSessions} onOpenDetail={setSelectedSession} /><Panel title="Catatan Evaluasi Pelatih" action={<MessageSquareQuote className="h-4 w-4 text-muted-foreground" />}><blockquote className="rounded-lg border-l-4 border-accent bg-secondary/30 p-3 text-sm italic">"Visi umpan terobosan dan ketenangan saat menerima bola sangat baik. Fokus: kecepatan scanning dan disiplin transisi bertahan."</blockquote><div className="mt-3 flex justify-between text-xs text-muted-foreground"><span>Coach Dimas Saputra</span><span>2 hari lalu</span></div><Link to="/app/journey" className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline">Buka Pusat Perjalanan Pemain <ChevronRight className="h-3 w-3" /></Link></Panel></div>
      <div className="mt-6"><Skills /></div>

      <Dialog open={isCheckinOpen} onOpenChange={setIsCheckinOpen}><DialogContent className="max-h-[90vh] max-w-md overflow-y-auto"><DialogHeader><DialogTitle className="flex items-center gap-2"><QrCode className="h-5 w-5 text-primary" />Check-in Presensi Lapangan</DialogTitle><DialogDescription>Arahkan kamera ke QR Code pelatih atau masukkan kode sesi manual.</DialogDescription></DialogHeader><div className="space-y-4"><div className="relative flex h-60 w-full flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-primary/40 bg-muted"><div className="absolute inset-4 rounded-lg border border-primary/30" /><Camera className="h-10 w-10 text-muted-foreground" /><p className="mt-2 text-xs text-muted-foreground">Mencari QR Code Sesi...</p><div className="absolute bottom-2 left-3 right-3 flex items-center justify-between rounded-md bg-card px-2 py-1 text-[11px"><span className="flex items-center gap-1 text-success"><CheckCircle2 className="h-3 w-3" />GPS: Radius Lapangan 12m</span><span className="text-muted-foreground">A-PSSI GeoLock</span></div></div><Button type="button" onClick={handleCheckin} className="w-full"><Sparkles className="mr-2 h-4 w-4 text-gold" />Simulasikan QR Terdeteksi</Button><div className="text-center text-xs text-muted-foreground">Atau masukkan kode PIN sesi manual</div><form onSubmit={submitManualCode} className="space-y-2"><Label htmlFor="manualCode">Kode Sesi Pelatih</Label><div className="flex gap-2"><Input id="manualCode" placeholder={activeSession.checkinCode} value={manualCode} onChange={(event) => setManualCode(event.target.value)} className="font-mono uppercase" /><Button type="submit" variant="secondary">Verifikasi</Button></div></form></div><DialogFooter><div className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4 text-success" />ID: {profile.footballId}</div></DialogFooter></DialogContent></Dialog>

      <Dialog open={isLeaveOpen} onOpenChange={setIsLeaveOpen}><DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto"><DialogHeader><DialogTitle className="flex items-center gap-2"><FileText className="h-5 w-5 text-accent" />Formulir Pengajuan Izin / Sakit</DialogTitle><DialogDescription>Permohonan akan diteruskan ke pelatih dan membutuhkan konfirmasi wali.</DialogDescription></DialogHeader><form onSubmit={(event) => { event.preventDefault(); if (!leaveReason.trim() || !leaveSessionId) { toast.error("Pilih sesi dan isi alasan izin"); return; } if (!record({ sessionId: leaveSessionId, personId: profile.footballId, kind: "leave", label: `Pengajuan izin · ${leaveSessionId}` })) { toast.error("Izin belum tersimpan. Coba kembali."); return; } setSessions((current) => current.map((session) => session.id === leaveSessionId ? { ...session, status: "Izin" } : session)); setIsLeaveOpen(false); toast.success(online ? "Izin tersimpan (simulasi lokal)" : "Izin masuk antrean offline", { description: "Belum dikirim ke pelatih atau wali." }); }} className="space-y-4"><div className="space-y-1.5"><Label>Sesi Latihan / Pertandingan</Label><select value={leaveSessionId} onChange={(event) => setLeaveSessionId(event.target.value)} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"><option value="">Pilih sesi</option>{sessions.map((session) => <option key={session.id} value={session.id}>{session.dateStr} · {session.title}</option>)}</select></div><div className="space-y-1.5"><Label>Kategori Alasan</Label><div className="grid grid-cols-1 gap-2 sm:grid-cols-3">{[{ key: "sakit", label: "Sakit Medis" }, { key: "cedera", label: "Cedera Olahraga" }, { key: "sekolah", label: "Akademik / Ujian" }].map((item) => <button key={item.key} type="button" onClick={() => setLeaveCategory(item.key)} className={`min-h-11 rounded-lg border p-2 text-xs ${leaveCategory === item.key ? "border-primary bg-primary/10 font-semibold text-primary" : "border-border bg-card text-muted-foreground"}`}>{item.label}</button>)}</div></div><div className="space-y-1.5"><Label htmlFor="leaveReason">Keterangan & Gejala / Keperluan</Label><Textarea id="leaveReason" rows={3} value={leaveReason} onChange={(event) => setLeaveReason(event.target.value)} placeholder="Contoh: Mengalami demam dan disarankan istirahat dokter." /></div><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-1.5"><Label htmlFor="returnDate">Estimasi Kembali</Label><Input id="returnDate" type="date" value={returnDate} onChange={(event) => setReturnDate(event.target.value)} /></div><div className="space-y-1.5"><Label>Surat Dokter / Bukti</Label><button type="button" onClick={() => setFileName("Surat_Keterangan_Dokter.pdf")} className="flex h-11 w-full items-center justify-between rounded-md border border-dashed px-3 text-xs"><span className="truncate text-muted-foreground">{fileName ?? "Pilih PDF / Foto"}</span><Upload className="h-4 w-4" /></button></div></div><div className="rounded-lg border border-gold/30 bg-warning/10 p-3 text-xs text-gold-foreground"><div className="flex gap-2"><AlertCircle className="h-4 w-4 shrink-0" />Permohonan akan memicu konfirmasi di akun wali sesuai regulasi safeguarding.</div></div><DialogFooter><Button type="button" variant="outline" onClick={() => setIsLeaveOpen(false)}>Batal</Button><Button type="submit">Kirim Permohonan Izin</Button></DialogFooter></form></DialogContent></Dialog>

      {selectedSession && (<Dialog open onOpenChange={(open) => !open && setSelectedSession(null)}><DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto"><DialogHeader><div className="flex items-center gap-2"><span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">{selectedSession.type}</span><span className="text-xs text-muted-foreground">{selectedSession.dateStr}</span></div><DialogTitle>{selectedSession.title}</DialogTitle><DialogDescription className="flex items-center gap-2"><Clock className="h-3.5 w-3.5" />{selectedSession.time} · {selectedSession.weather}</DialogDescription></DialogHeader><div className="space-y-5"><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-lg border p-3"><div className="flex items-center gap-2 text-xs font-bold text-muted-foreground"><UserCheck className="h-4 w-4 text-primary" />Pelatih Penanggung Jawab</div><div className="mt-1 text-sm font-semibold">{selectedSession.coach}</div></div><div className="rounded-lg border p-3"><div className="flex items-center gap-2 text-xs font-bold text-muted-foreground"><MapPin className="h-4 w-4 text-accent" />Lokasi Lapangan</div><div className="mt-1 text-sm font-semibold">{selectedSession.place}</div><div className="text-xs text-muted-foreground">{selectedSession.address}</div><div className="mt-2 flex items-center gap-2"><span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px]">GPS: {selectedSession.gpsCoords}</span><a href={`https://maps.google.com/?q=${selectedSession.gpsCoords}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent"><Navigation className="h-3 w-3" />Buka Maps</a></div></div></div><div className="rounded-lg border border-primary/20 bg-primary/5 p-4"><h4 className="flex items-center gap-2 text-sm font-bold text-primary"><Shirt className="h-4 w-4" />Seragam & Perlengkapan Wajib</h4><p className="mt-1 text-xs text-muted-foreground"><strong>Dresscode:</strong> {selectedSession.dresscode}</p><div className="mt-3 flex flex-wrap gap-2">{selectedSession.mandatoryGear.map((gear) => <span key={gear} className="inline-flex items-center gap-1 rounded-md border bg-background px-2.5 py-1 text-xs"><CheckCircle2 className="h-3 w-3 text-success" />{gear}</span>)}</div></div><div><h4 className="mb-2.5 text-sm font-bold">Rencana Latihan 90 Menit (Filanesia)</h4><div className="space-y-2">{selectedSession.drills.map((drill) => <div key={drill.time} className="flex items-start justify-between rounded-lg border p-3 text-xs"><div><div className="font-semibold">{drill.activity}</div><div className="text-[11px] text-muted-foreground">Kategori: {drill.category}</div></div><span className="rounded bg-secondary px-2 py-1 font-mono">{drill.time}</span></div>)}</div></div></div><DialogFooter><div className="mr-auto text-xs">Kode Presensi: <strong className="font-mono">{selectedSession.checkinCode}</strong></div><Button variant="outline" onClick={() => setSelectedSession(null)}>Tutup</Button>{selectedSession.status === "Belum Check-in" && <Button onClick={() => { setSelectedSession(null); setIsCheckinOpen(true); }}><QrCode className="mr-2 h-4 w-4 text-gold" />Check-in Sesi Ini</Button>}</DialogFooter></DialogContent></Dialog>)}</>
  );
}

function ParentHome() {
  const [kids, setKids] = useState<ChildRecord[]>(parentKidsList);
  const [activeChildId, setActiveChildId] = useState(parentKidsList[0]?.id ?? "");
  const [isLinkChildOpen, setIsLinkChildOpen] = useState(false);
  const [isConsentOpen, setIsConsentOpen] = useState(false);
  const [linkName, setLinkName] = useState("");
  const [linkNik, setLinkNik] = useState("");
  const [linkNisn, setLinkNisn] = useState("");
  const [linkDoc, setLinkDoc] = useState("");
  const [consents, setConsents] = useState(parentKidsList[0]?.consents ?? { emergencyMedical: false, matchPhoto: false, verifiedScout: false, awayTrip: false });
  const [isAuditOpen, setIsAuditOpen] = useState(false);
  const [consentAudits, setConsentAudits] = useState<ConsentAuditItem[]>(initialConsentAudits);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [revocationReason, setRevocationReason] = useState("");

  const activeChild = kids.find((kid) => kid.id === activeChildId) ?? kids[0];

  const selectChild = (childId: string) => {
    setActiveChildId(childId);
    const selected = kids.find((kid) => kid.id === childId);
    if (selected) setConsents(selected.consents);
  };

  const linkNewChild = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!linkName.trim() || !/^\d{16}$/.test(linkNik) || !/^\d{10}$/.test(linkNisn) || !linkDoc) {
      toast.error("Verifikasi Data Anak Belum Lengkap", { description: "Periksa nama, NIK 16 digit, NISN 10 digit, dan berkas KK/Akta." });
      return;
    }
    const newKid: ChildRecord = {
      id: `child-${Date.now()}`,
      name: linkName.trim(),
      footballId: `BID-NEW-${linkNisn}`,
      category: "Menunggu Verifikasi",
      team: "Menunggu Konfirmasi SSB",
      dob: "Belum diverifikasi",
      att: 0,
      verified: false,
      consents: { emergencyMedical: false, matchPhoto: false, verifiedScout: false, awayTrip: false },
    };
    setKids((current) => [...current, newKid]);
    setActiveChildId(newKid.id);
    setLinkName("");
    setLinkNik("");
    setLinkNisn("");
    setLinkDoc("");
    setIsLinkChildOpen(false);
    toast.success("Permohonan Tautan Anak Berhasil Dikirim", { description: "Berkas akan divalidasi melalui Dukcapil, data SSB, dan persetujuan wali." });
  };

  const saveConsents = () => {
    setKids((current) => current.map((kid) => kid.id === activeChild?.id ? { ...kid, consents } : kid));
    setIsConsentOpen(false);
    toast.success("Preferensi Safeguarding & PDP Disimpan", { description: "Persetujuan hanya berlaku untuk profil anak yang sedang aktif." });
  };

  const revokeConsent = (item: ConsentAuditItem) => {
    if (!revocationReason.trim()) {
      toast.error("Alasan pencabutan izin wajib diisi.");
      return;
    }
    setConsentAudits((current) => current.map((audit) => audit.id === item.id ? { ...audit, status: "revoked", revokedDate: "10 Desember 2026 · 15:20 WIB", revocationReason: revocationReason.trim() } : audit));
    setRevokingId(null);
    setRevocationReason("");
    toast.success("Izin berhasil dicabut", { description: "Status publikasi dan jejak audit telah diperbarui." });
  };

  if (!activeChild) return <PageHeader title="Belum ada profil anak" />;

  return (
    <>
      <PageHeader
        title="Ruang Kerja Orang Tua / Wali"
        subtitle="Safeguarding anak & persetujuan konsensus terverifikasi"
        actions={<div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setIsLinkChildOpen(true)} className="min-h-11 gap-2"><Users className="h-4 w-4" />Tautkan Anak Baru</Button><Button variant="outline" onClick={() => setIsAuditOpen(true)} className="min-h-11 gap-2"><ShieldCheck className="h-4 w-4 text-primary" />Audit & Penarikan Konsensus (UU PDP)</Button><Button onClick={() => setIsConsentOpen(true)} className="min-h-11 gap-2"><ShieldCheck className="h-4 w-4 text-gold" />Pusat Konsensus</Button></div>}
      />

      <Panel title="Pilih Anak Aktif" className="mb-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full sm:max-w-md"><Label>Profil Anak</Label><Select value={activeChildId} onValueChange={selectChild}><SelectTrigger className="mt-1.5 min-h-11"><SelectValue /></SelectTrigger><SelectContent>{kids.map((kid) => <SelectItem key={kid.id} value={kid.id}>{kid.name} · {kid.team}</SelectItem>)}</SelectContent></Select></div>
          <div className="flex items-center gap-2 rounded-lg border px-3 py-2 text-xs"><ShieldCheck className="h-4 w-4 text-success" />{activeChild.verified ? "Identitas Terverifikasi" : "Menunggu Verifikasi"}</div>
        </div>
      </Panel>

      <div className="grid gap-4 md:grid-cols-2">
        {kids.map((kid) => (
          <button key={kid.id} type="button" onClick={() => selectChild(kid.id)} className="min-h-32 text-left">
            <Panel className={activeChildId === kid.id ? "border-primary/50 bg-primary/5" : "hover:border-primary/30"}>
              <div className="flex items-center gap-3"><div className="grid h-12 w-12 place-items-center rounded-full bg-primary font-display font-bold text-gold">{kid.name.split(" ").map((word) => word[0]).join("").slice(0, 2)}</div><div className="min-w-0"><div className="font-display font-bold">{kid.name}</div><div className="text-xs text-muted-foreground">{kid.team}</div></div></div>
              <div className="mt-4 text-sm">Kehadiran {kid.att}%</div><Progress value={kid.att} className="mt-1" />
              <div className="mt-3 flex items-center gap-1 text-xs text-muted-foreground"><CheckCircle2 className="h-3.5 w-3.5 text-success" />NIK & NISN {kid.verified ? "terverifikasi" : "menunggu review"}</div>
            </Panel>
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Schedule />
        <Panel title="Menunggu Persetujuan Anda" action={<Link to="/app/inbox" className="text-sm font-semibold text-accent">Buka Inbox</Link>}>
          <ul className="space-y-3 text-sm"><li className="rounded-lg border p-3"><div className="font-semibold">Publikasi foto pertandingan</div><div className="text-xs text-muted-foreground">{activeChild.name} · Menunggu persetujuan wali</div></li><li className="rounded-lg border p-3"><div className="font-semibold">Undangan seleksi Asprov Jabar</div><div className="text-xs text-muted-foreground">{activeChild.name} · Butuh konfirmasi</div></li></ul>
        </Panel>
      </div>

      <Dialog open={isLinkChildOpen} onOpenChange={setIsLinkChildOpen}><DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto"><DialogHeader><DialogTitle className="flex items-center gap-2"><UserCheck className="h-5 w-5 text-primary" />Tautkan Profil Anak Baru</DialogTitle><DialogDescription>Verifikasi identitas anak melalui data Dukcapil dan SSB sebelum akun terhubung.</DialogDescription></DialogHeader><form onSubmit={linkNewChild} className="space-y-4"><div className="space-y-1.5"><Label htmlFor="linkName">Nama Lengkap Sesuai Akta</Label><Input id="linkName" value={linkName} onChange={(event) => setLinkName(event.target.value)} placeholder="Contoh: Satria Pratama" required /></div><div className="grid gap-3 sm:grid-cols-2"><div className="space-y-1.5"><Label htmlFor="linkNik">NIK Anak</Label><Input id="linkNik" inputMode="numeric" maxLength={16} value={linkNik} onChange={(event) => setLinkNik(event.target.value.replace(/\D/g, ""))} placeholder="16 digit" required /></div><div className="space-y-1.5"><Label htmlFor="linkNisn">NISN Anak</Label><Input id="linkNisn" inputMode="numeric" maxLength={10} value={linkNisn} onChange={(event) => setLinkNisn(event.target.value.replace(/\D/g, ""))} placeholder="10 digit" required /></div></div><div className="space-y-1.5"><Label>KK / Akta Kelahiran</Label><button type="button" onClick={() => setLinkDoc("KK_Satria_Pratama.pdf")} className="flex min-h-11 w-full items-center justify-between rounded-md border border-dashed px-3 text-xs"><span className="truncate text-muted-foreground">{linkDoc || "Unggah PDF atau foto dokumen"}</span><Upload className="h-4 w-4 shrink-0" /></button><p className="text-[11px] text-muted-foreground">Unggah hanya dokumen milik anak. Berkas dienkripsi dan dilindungi UU PDP 27/2022.</p></div><DialogFooter><Button type="button" variant="outline" onClick={() => setIsLinkChildOpen(false)}>Batal</Button><Button type="submit">Ajukan Verifikasi</Button></DialogFooter></form></DialogContent></Dialog>

      <Dialog open={isConsentOpen} onOpenChange={setIsConsentOpen}><DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto"><DialogHeader><DialogTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" />Pusat Konsensus & Safeguarding</DialogTitle><DialogDescription>Pengaturan persetujuan khusus untuk {activeChild.name}. Dapat ditinjau atau dicabut kapan saja.</DialogDescription></DialogHeader><div className="space-y-3">{[
        { key: "emergencyMedical" as const, title: "Izin Medis Darurat", description: "Memungkinkan tim medis memberikan pertolongan pertama dalam situasi darurat.", icon: AlertCircle },
        { key: "matchPhoto" as const, title: "Hak Siar Dokumentasi Pertandingan", description: "Memenuhi persetujuan publikasi foto/video laga untuk kanal resmi PSSI dan APSSI.", icon: Camera },
        { key: "verifiedScout" as const, title: "Peninjauan Agen / Pemandu Bakat Terverifikasi", description: "Memungkinkan agen dan pemandu bakat berlisensi mengakses data pembinaan terbatas.", icon: UserCheck },
        { key: "awayTrip" as const, title: "Izin Laga Tandang Luar Kota", description: "Mengizinkan perjalanan, akomodasi, dan pertandingan tandang yang disetujui SSB.", icon: MapPin },
      ].map((item) => { const Icon = item.icon; return <div key={item.key} className="flex items-start justify-between gap-4 rounded-lg border p-3.5"><div className="flex gap-3"><Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><div><div className="text-sm font-semibold">{item.title}</div><div className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.description}</div></div></div><Switch checked={consents[item.key]} onCheckedChange={(checked) => setConsents((current) => ({ ...current, [item.key]: checked }))} aria-label={item.title} /></div>; })}</div><div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs text-muted-foreground"><strong className="text-primary">Standar perlindungan:</strong> Child Safeguarding PSSI, minimisasi data, hak akses terbatas, dan pemrosesan sesuai UU PDP 27/2022.</div><DialogFooter><Button variant="outline" onClick={() => setIsConsentOpen(false)}>Batal</Button><Button onClick={saveConsents}>Simpan Persetujuan</Button></DialogFooter></DialogContent></Dialog>

      <Dialog open={isAuditOpen} onOpenChange={setIsAuditOpen}><DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto"><DialogHeader><DialogTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" />Audit Persetujuan UU PDP</DialogTitle><DialogDescription>Jejak pemberian dan pencabutan persetujuan bagi profil anak yang terhubung.</DialogDescription></DialogHeader><div className="space-y-3">{consentAudits.filter((item) => item.childName === activeChild.name).map((item) => <div key={item.id} className="rounded-lg border p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="font-semibold">{item.consentType}</div><div className="mt-1 text-xs text-muted-foreground">{item.id} · {item.guardianName}</div></div><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.status === "active" ? "bg-success/15 text-success" : "bg-destructive/10 text-destructive"}`}>{item.status === "active" ? "Aktif" : "Dicabut"}</span></div><dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2"><div><dt className="text-muted-foreground">Tanggal persetujuan</dt><dd className="mt-0.5 font-medium">{item.grantedDate}</dd></div>{item.revokedDate && <div><dt className="text-muted-foreground">Tanggal pencabutan</dt><dd className="mt-0.5 font-medium">{item.revokedDate}</dd></div>}</dl>{item.revocationReason && <p className="mt-2 rounded-md bg-muted p-2 text-xs">Alasan pencabutan: {item.revocationReason}</p>}<p className="mt-3 break-all font-mono text-[10px] text-muted-foreground">{item.digitalFingerprint}</p>{item.status === "active" && (revokingId === item.id ? <div className="mt-3 space-y-2 border-t pt-3"><p className="text-xs font-medium">Apakah Anda yakin ingin mencabut izin hak siar media untuk anak ini? Foto dan nama anak tidak akan lagi dimuat di galeri publik turnamen.</p><Textarea value={revocationReason} onChange={(event) => setRevocationReason(event.target.value)} placeholder="Tuliskan alasan pencabutan yang resmi" /><div className="flex justify-end gap-2"><Button variant="outline" size="sm" onClick={() => { setRevokingId(null); setRevocationReason(""); }}>Batalkan</Button><Button variant="destructive" size="sm" onClick={() => revokeConsent(item)}>Cabut Izin</Button></div></div> : <Button variant="outline" size="sm" className="mt-3 border-destructive text-destructive" onClick={() => setRevokingId(item.id)}>Cabut Izin</Button>)}</div>)}</div><DialogFooter><Button onClick={() => setIsAuditOpen(false)}>Tutup Audit</Button></DialogFooter></DialogContent></Dialog>
    </>
  );
}

function CoachHome() {
  return (
    <>
      <PageHeader title="Dasbor Pelatih" subtitle="U-15 Elite · SSB Garuda Muda" actions={<Link to="/app/team" className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground">Mulai absensi</Link>} />
      <div className="grid gap-4 sm:grid-cols-4"><Stat label="Pemain" value="22" /><Stat label="Sesi minggu ini" value="3" /><Stat label="Asesmen tertunda" value="5" /><Stat label="KTA APSSI" value="Aktif" hint="s.d. Des 2027" /></div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Schedule />
        <Panel title="Snapshot tim" action={<Users className="h-4 w-4 text-muted-foreground" />}>
          <ul className="divide-y text-sm">{roster.slice(0, 5).map((p) => (<li key={p.name} className="flex justify-between py-2"><span>{p.name} <span className="text-muted-foreground">· {p.pos}</span></span><span className="font-semibold">{p.rating}</span></li>))}</ul>
        </Panel>
      </div>
    </>
  );
}

function AcademyHome() {
  return (
    <>
      <PageHeader
        title="SSB Garuda Muda"
        subtitle="Organisasi terverifikasi · Bandung"
        actions={<Link to="/app/academy" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Pusat SSB & Legalitas</Link>}
      />
      <div className="grid gap-4 sm:grid-cols-4"><Stat label="Pemain aktif" value="186" /><Stat label="Tim" value="9" /><Stat label="Pelatih" value="14" hint="12 ber-KTA APSSI" /><Stat label="Iuran terbayar" value="84%" hint="Desember" /></div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Permintaan afiliasi" action={<Link to="/app/review" className="text-sm font-semibold text-accent">Kelola</Link>}>
          <ul className="space-y-2 text-sm"><li className="flex justify-between rounded-lg border p-3"><span>Arkan Maulana · U-12</span><StatusBadge status="pending" /></li><li className="flex justify-between rounded-lg border p-3"><span>Raka Firmansyah · U-15</span><StatusBadge status="pending" /></li><li className="flex justify-between rounded-lg border p-3"><span>Coach Lukman · Pelatih</span><StatusBadge status="revision" /></li></ul>
        </Panel>
        <Schedule />
      </div>
    </>
  );
}

function GovHome({ kind }: { kind: "apssi" | "pssi" }) {
  const list = kind === "apssi" ? applications : orgQueue;
  return (
    <>
      <PageHeader title={kind === "apssi" ? "Dasbor APSSI" : "Dasbor Asprov Jawa Barat"} subtitle={roles[kind].scope} actions={<Link to="/app/review" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Antrian review</Link>} />
      <div className="grid gap-4 sm:grid-cols-4">
        {kind === "apssi" ? (<><Stat label="Anggota aktif" value="12.480" /><Stat label="Menunggu review" value="38" /><Stat label="KTA terbit bulan ini" value="412" /><Stat label="Perlu perpanjangan" value="1.206" hint="< 60 hari" /></>) : (<><Stat label="Organisasi terdaftar" value="642" /><Stat label="Verifikasi tertunda" value="17" /><Stat label="Kompetisi aktif" value="23" /><Stat label="Pemain terdaftar" value="48.910" /></>)}
      </div>
      <Panel title="Antrian terbaru" className="mt-6" action={<ClipboardCheck className="h-4 w-4 text-muted-foreground" />}>
        <ul className="divide-y">{list.map((a) => (<li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"><div className="min-w-0"><div className="truncate font-semibold">{a.name}</div><div className="text-xs text-muted-foreground">{a.type} · {a.region} · {a.submitted}</div></div><StatusBadge status={a.status} /></li>))}</ul>
      </Panel>
    </>
  );
}

function RefereeHome() {
  return (
    <>
      <PageHeader title="Dasbor Wasit" subtitle={roles.referee.scope} actions={<Link to="/app/referee" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Buka lembar pertandingan</Link>} />
      <div className="grid gap-3 sm:grid-cols-3"><Stat label="Laga hari ini" value="1" hint="Penugasan aktif" /><Stat label="Berita acara terbuka" value="1" hint="Stadion Arcamanik" /><Stat label="Lisensi" value="C1 Nasional" hint="Aktif s.d. Des 2027" /></div>
      <Panel title="Laga berikutnya" className="mt-6" action={<ClipboardCheck className="h-4 w-4 text-muted-foreground" />}>
        <div className="flex flex-wrap items-center justify-between gap-4"><div><div className="font-display text-lg font-bold">{refereeMatch.home} vs {refereeMatch.away}</div><div className="mt-1 text-sm text-muted-foreground">{refereeMatch.venue} · Kickoff {refereeMatch.kickoff}</div><div className="mt-1 text-xs text-accent">{refereeMatch.period} · Menit {refereeMatch.minute}&apos;</div></div><Link to="/app/referee" className="rounded-md border px-3 py-2 text-sm font-semibold hover:bg-secondary">Kelola DSP</Link></div>
      </Panel>
    </>
  );
}

function CompetitionHome() {
  const pending = screeningDocs.filter((document) => document.status === "pending" || document.status === "revision").length;
  return (
    <>
      <PageHeader title="Dasbor Penyelenggara" subtitle={roles.competition.scope} actions={<Link to="/app/competition" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Pusat turnamen</Link>} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Stat label="Tim peserta" value="24" /><Stat label="Pemain lolos" value="432" /><Stat label="Laga pekan ini" value="8" /><Stat label="Antrean berkas" value={String(pending)} hint="Butuh keputusan" /></div>
      <Panel title="Jadwal pekan ini" className="mt-6" action={<Trophy className="h-4 w-4 text-muted-foreground" />}>
        <ul className="divide-y">{weeklyFixtures.slice(0, 3).map((fixture) => <li key={fixture.match} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><div className="font-semibold">{fixture.match}</div><div className="text-xs text-muted-foreground">{fixture.kickoff} · {fixture.venue}</div></div><span className="text-xs font-medium text-muted-foreground">{fixture.status}</span></li>)}</ul>
      </Panel>
    </>
  );
}

function ScoutHome() {
  return (
    <>
      <PageHeader title="Watchlist Pemandu Bakat" subtitle={roles.scout.scope} actions={<Link to="/app/scout" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Buka Talent Radar</Link>} />
      <div className="grid gap-3 sm:grid-cols-3"><Stat label="Pantauan utama" value="2" hint="Prioritas A" /><Stat label="Agenda pekan ini" value="3" hint="Festival dan laga" /><Stat label="Prospek tersimpan" value={String(scoutProfiles.length)} /></div>
      <Panel title="Prioritas pantauan" className="mt-6" action={<Users className="h-4 w-4 text-muted-foreground" />}>
        <ul className="divide-y">{scoutProfiles.slice(0, 3).map((profile) => <li key={profile.name} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><div className="font-semibold">{profile.name}</div><div className="text-xs text-muted-foreground">{profile.club} · {profile.position} · {profile.goals} gol / {profile.assists} assist</div></div><span className="rounded-full bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent">Potensi {profile.potential}</span></li>)}</ul>
      </Panel>
    </>
  );
}

function ClubHome() {
  return (
    <>
      <PageHeader title="Akademi Elit Pro U-16" subtitle={roles.club.scope} actions={<Link to="/app/team" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Kelola skuad</Link>} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Stat label="Pemain terdaftar" value="32" hint="U-16 Elite" /><Stat label="Pemain terverifikasi" value="29" /><Stat label="Pelatih berlisensi" value="4" /><Stat label="Kompetisi aktif" value="2" /></div>
      <Panel title="Kesiapan administrasi skuad" className="mt-6" action={<Building2 className="h-4 w-4 text-muted-foreground" />}>
        <p className="text-sm text-muted-foreground">29 dari 32 pemain memiliki Football ID aktif. Tiga berkas masih memerlukan verifikasi sebelum pendaftaran kompetisi.</p>
        <Link to="/app/football-id" className="mt-4 inline-flex rounded-md border px-3 py-2 text-sm font-semibold hover:bg-secondary">Tinjau registrasi pemain</Link>
      </Panel>
    </>
  );
}

function AdminHome() {
  return (
    <>
      <PageHeader title="Sistem Metrik Platform" subtitle={roles.admin.scope} actions={<Link to="/app/admin" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Buka Konsol Admin</Link>} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Stat label="Pengguna" value="48.910" hint="Seluruh Indonesia" /><Stat label="Integrasi tersinkron" value="2 / 3" /><Stat label="Audit hari ini" value="1.284" /><Stat label="Ketersediaan" value="99,96%" hint="30 hari terakhir" /></div>
      <Panel title="Kesehatan layanan" className="mt-6" action={<Activity className="h-4 w-4 text-muted-foreground" />}>
        <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2 text-sm"><ShieldCheck className="h-4 w-4 text-success" /> NIK Dukcapil dan KTA APSSI tersinkron</div><Link to="/app/admin" className="text-sm font-semibold text-accent">Tinjau integritas data</Link></div>
      </Panel>
    </>
  );
}

function Dashboard() {
  const { role } = useRole();
  if (role === "parent") return <ParentHome />;
  if (role === "coach") return <CoachHome />;
  if (role === "academy") return <AcademyHome />;
  if (role === "apssi" || role === "pssi") return <GovHome kind={role} />;
  if (role === "referee") return <RefereeHome />;
  if (role === "competition") return <CompetitionHome />;
  if (role === "scout") return <ScoutHome />;
  if (role === "club") return <ClubHome />;
  if (role === "admin") return <AdminHome />;
  return <PlayerHome />;
}

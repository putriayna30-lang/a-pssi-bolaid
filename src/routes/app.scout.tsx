import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  CalendarDays, CheckCircle2, ClipboardList, FileText, MapPin,
  PencilLine, Plus, Printer, Send, ShieldAlert, ShieldCheck,
} from "lucide-react";
import { PageHeader, Panel, Stat } from "@/components/boladid/ui-bits";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { scoutProfiles } from "@/lib/boladid-data";
import { fetchScoutWorkspaceData, saveScoutObservation } from "@/lib/data-adapter";

const meta = "Radar Filanesia, watchlist rahasia, dan agenda scouting pemain muda berdasarkan wilayah.";
const scoutingAgenda = [
  { event: "Festival Grassroots Bandung U-13", date: "Rabu, 16 Des · 09:00", venue: "Lapangan Siliwangi", recommendations: "Pantau bek kiri dan gelandang transisi dari SSB Bintang Utara." },
  { event: "Liga Grassroots Jabar U-15", date: "Sabtu, 19 Des · 08:00", venue: "Stadion Arcamanik", recommendations: "Rizky Pratama · gelandang; Bagas Wicaksono · striker." },
  { event: "Festival EPA U-17", date: "Minggu, 20 Des · 14:30", venue: "Lapangan Lodaya", recommendations: "Amati Daffa Ramadhan · kiper dan Fajar Nugraha · bek." },
];

export const Route = createFileRoute("/app/scout")({
  head: () => ({ meta: [{ title: "Pemandu Bakat (Talent Scouting) | A-PSSI BoladID" }, { name: "description", content: meta }, { property: "og:title", content: "Pemandu Bakat (Talent Scouting) | A-PSSI BoladID" }, { property: "og:description", content: meta }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

interface MatchObservationRecord {
  id: string;
  playerName: string;
  playerClub: string;
  ageCategory: string;
  matchEvent: string;
  opponent: string;
  date: string;
  scoutName: string;
  minutesObserved: number;
  pillars: { teknik: number; taktik: number; fisik: number; kecepatan: number; mental: number };
  strengths: string;
  weaknesses: string;
  recommendation: "Trial EPA Segera" | "Pantau Berkala" | "Belum Memenuhi" | "Belum direkomendasikan";
  status: "Draft" | "Finalized";
}

interface SafeguardingContactRequest {
  id: string;
  playerName: string;
  playerAge: number;
  clubName: string;
  guardianName: string;
  requestingClub: string;
  scoutName: string;
  purpose: string;
  submittedAt: string;
  status: "Menunggu Persetujuan Wali" | "Izin Diberikan" | "Ditolak";
}

const initialObservations: MatchObservationRecord[] = [{
  id: "OBS-2026-081",
  playerName: "Rizky Pratama",
  playerClub: "SSB Garuda Muda Bandung",
  ageCategory: "U-15",
  matchEvent: "Liga Grassroots Jabar U-15 · Matchday 4",
  opponent: "Persib Junior U-15",
  date: "14 Des 2026",
  scoutName: "Coach Danurwindo (PSSI Scout)",
  minutesObserved: 70,
  pillars: { teknik: 82, taktik: 78, fisik: 75, kecepatan: 80, mental: 85 },
  strengths: "First touch tenang di bawah tekanan dan visi progresi bola tajam.",
  weaknesses: "Perlu penguatan duel udara saat sepak pojok bertahan.",
  recommendation: "Trial EPA Segera",
  status: "Finalized",
}];

const initialContactRequests: SafeguardingContactRequest[] = [{
  id: "REQ-SAF-2026-012",
  playerName: "Rizky Pratama",
  playerAge: 15,
  clubName: "SSB Garuda Muda Bandung",
  guardianName: "Bambang Pratama (Ayah)",
  requestingClub: "Persib Bandung Pro Academy (EPA U-16)",
  scoutName: "Indra Syafri (Scout ID: SC-009)",
  purpose: "Undangan seleksi tertutup dan program beasiswa pembinaan EPA U-16 Musim 2027.",
  submittedAt: "10 Des 2026 · 14:20 WIB",
  status: "Menunggu Persetujuan Wali",
}];

function Page() {
  const [ageFilter, setAgeFilter] = useState("Semua");
  const [positionFilter, setPositionFilter] = useState("Semua");
  const [footFilter, setFootFilter] = useState("Semua");
  const [regionFilter, setRegionFilter] = useState("Semua");
  const [activePlayer, setActivePlayer] = useState<(typeof scoutProfiles)[number] | null>(null);
  const [draftNote, setDraftNote] = useState("");
  const [savedNotes, setSavedNotes] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState("prospects");
  const [observations, setObservations] = useState<MatchObservationRecord[]>(initialObservations);
  const [agenda, setAgenda] = useState(scoutingAgenda);
  const [isLiveCloud, setIsLiveCloud] = useState(false);
  const [isObservationOpen, setIsObservationOpen] = useState(false);
  const [selectedObsPlayer, setSelectedObsPlayer] = useState(scoutProfiles[0]?.name ?? "Rizky Pratama");
  const [matchEvent, setMatchEvent] = useState("Liga Grassroots Jabar U-15");
  const [opponent, setOpponent] = useState("Persib Junior U-15");
  const [minutesObserved, setMinutesObserved] = useState(70);
  const [obsPillars, setObsPillars] = useState({ teknik: 80, taktik: 75, fisik: 75, kecepatan: 80, mental: 80 });
  const [strengths, setStrengths] = useState("");
  const [weaknesses, setWeaknesses] = useState("");
  const [recommendation, setRecommendation] = useState<MatchObservationRecord["recommendation"]>("Trial EPA Segera");
  const [contactRequests, setContactRequests] = useState<SafeguardingContactRequest[]>(initialContactRequests);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [targetContactPlayer, setTargetContactPlayer] = useState<(typeof scoutProfiles)[number] | null>(null);
  const [requestPurpose, setRequestPurpose] = useState("Undangan Seleksi Tertutup EPA U-16 dan Beasiswa Pembinaan");
  const [legalConsentChecked, setLegalConsentChecked] = useState(false);
  const [dossierRecord, setDossierRecord] = useState<MatchObservationRecord | null>(null);

  useEffect(() => {
    void fetchScoutWorkspaceData().then((workspace) => {
      if (!workspace.hasCloudData) return;
      setIsLiveCloud(true);
      if (workspace.observations.length) {
        setObservations(workspace.observations.map((observation) => ({
          id: observation.id,
          playerName: observation.playerName,
          playerClub: observation.playerClub,
          ageCategory: observation.ageCategory,
          matchEvent: observation.matchEvent,
          opponent: observation.opponent,
          date: observation.date,
          scoutName: observation.scoutName,
          minutesObserved: observation.minutesObserved,
          pillars: observation.pillars,
          strengths: observation.strengths,
          weaknesses: observation.weaknesses,
          recommendation: observation.recommendation,
          status: observation.status,
        })));
      }
      if (workspace.agenda.length) setAgenda(workspace.agenda);
    }).catch(() => setIsLiveCloud(false));
  }, []);

  const filteredPlayers = scoutProfiles.filter((player) => {
    const ageGroup = player.age <= 13 ? "U-13" : player.age <= 15 ? "U-15" : "U-17";
    const position = player.position === "Striker" ? "Penyerang" : player.position;
    return (ageFilter === "Semua" || ageGroup === ageFilter)
      && (positionFilter === "Semua" || position === positionFilter)
      && (footFilter === "Semua" || player.foot === footFilter)
      && (regionFilter === "Semua" || player.region === regionFilter);
  });

  const openNote = (player: (typeof scoutProfiles)[number]) => {
    setActivePlayer(player);
    setDraftNote(savedNotes[player.name] ?? player.note);
  };

  const handleCreateObservation = async () => {
    const matched = scoutProfiles.find((player) => player.name === selectedObsPlayer);
    try {
      await saveScoutObservation({
        athleteName: selectedObsPlayer,
        observedAt: new Date().toISOString().slice(0, 10),
        minutesObserved,
        pillars: obsPillars,
        strengths,
        weaknesses,
        recommendation,
        status: "finalized",
      });

      const record: MatchObservationRecord = {
        id: `OBS-2026-${String(observations.length + 81).padStart(3, "0")}`,
        playerName: selectedObsPlayer,
        playerClub: matched?.club ?? "SSB Garuda Muda Bandung",
        ageCategory: "U-15",
        matchEvent,
        opponent,
        date: new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }),
        scoutName: "Coach Danurwindo (PSSI Scout)",
        minutesObserved,
        pillars: obsPillars,
        strengths: strengths || "Pengambilan keputusan cepat dan postur proporsional.",
        weaknesses: weaknesses || "Stamina pada 15 menit akhir perlu ditingkatkan.",
        recommendation,
        status: "Finalized",
      };
      setObservations((current) => [record, ...current]);
      setIsLiveCloud(true);
      setIsObservationOpen(false);
      toast.success("Laporan observasi berhasil disimpan ke Supabase", { description: `Data ${selectedObsPlayer} masuk ke riwayat scouting.` });
    } catch (error) {
      toast.error("Observasi belum tersimpan", { description: error instanceof Error ? error.message : "Coba kembali." });
    }
  };

  const handleOpenContactModal = (player: (typeof scoutProfiles)[number]) => {
    setTargetContactPlayer(player);
    setLegalConsentChecked(false);
    setIsContactModalOpen(true);
  };

  const handleSubmitContactRequest = () => {
    if (!targetContactPlayer) return;
    if (!legalConsentChecked) {
      toast.error("Persetujuan kepatuhan perlindungan anak UU PDP wajib dicentang.");
      return;
    }
    setContactRequests((current) => [{
      id: `REQ-SAF-2026-${String(current.length + 13).padStart(3, "0")}`,
      playerName: targetContactPlayer.name,
      playerAge: targetContactPlayer.age,
      clubName: targetContactPlayer.club,
      guardianName: "Wali Terdaftar di Dukcapil",
      requestingClub: "Persib Bandung Pro Academy (EPA U-16)",
      scoutName: "Danurwindo (Scout ID: SC-009)",
      purpose: requestPurpose,
      submittedAt: "Baru saja",
      status: "Menunggu Persetujuan Wali",
    }, ...current]);
    setIsContactModalOpen(false);
    toast.success("Permohonan Izin Resmi Dikirim ke Wali Murid", { description: "Komunikasi hanya dapat dilakukan setelah wali menyetujui permohonan." });
  };

  const featuredPlayer = scoutProfiles[0];
  if (!featuredPlayer) return <PageHeader title="Belum ada pemain pantauan" />;

  return (
    <>
      <PageHeader
        title="Pemandu Bakat (Talent Scouting)"
        subtitle="Radar Filanesia, lembar observasi tribun, dan alur perizinan kontak wali berstandar UU PDP."
        actions={<div className="flex flex-wrap gap-2">{isLiveCloud && <Badge variant="outline" className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700">Terhubung Cloud (Supabase)</Badge>}<Button onClick={() => setIsObservationOpen(true)} className="gap-2"><Plus className="h-4 w-4" /> Lembar Observasi Tribun</Button></div>}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        <Stat label="Total Prospek Diamati" value={scoutProfiles.length} hint="Tersebar di 3 kelompok usia" />
        <Stat label="Lembar Observasi" value={observations.length} hint="Formulir resmi tersimpan" />
        <Stat label="Permohonan Izin Wali" value={contactRequests.length} hint="UU PDP No. 27/2022" />
        <Stat label="Rekomendasi EPA" value={observations.filter((item) => item.recommendation === "Trial EPA Segera").length} hint="Siap tahap seleksi lanjutan" />
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid max-w-xl grid-cols-3"><TabsTrigger value="prospects">Prospek & Radar</TabsTrigger><TabsTrigger value="observations">Riwayat Observasi</TabsTrigger><TabsTrigger value="safeguarding">Safeguarding</TabsTrigger></TabsList>

        <TabsContent value="prospects" className="space-y-6">
          <Panel title="Filter Pemain Binaan">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">Kelompok usia<select value={ageFilter} onChange={(event) => setAgeFilter(event.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm text-foreground"><option>Semua</option><option>U-13</option><option>U-15</option><option>U-17</option></select></label>
              <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">Posisi<select value={positionFilter} onChange={(event) => setPositionFilter(event.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm text-foreground"><option>Semua</option><option>Penyerang</option><option>Gelandang</option><option>Bek</option><option>Kiper</option></select></label>
              <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">Kaki dominan<select value={footFilter} onChange={(event) => setFootFilter(event.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm text-foreground"><option>Semua</option><option>Kanan</option><option>Kiri</option></select></label>
              <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">Wilayah Asprov<select value={regionFilter} onChange={(event) => setRegionFilter(event.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm text-foreground"><option>Semua</option><option>Jawa Barat</option></select></label>
            </div>
          </Panel>

          <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
            <Panel title="Radar Filanesia Terpilih">
              <div className="mb-5 flex items-center justify-between rounded-lg bg-secondary/60 p-3"><div><div className="font-semibold">{featuredPlayer.name}</div><div className="text-xs text-muted-foreground">{featuredPlayer.position} · {featuredPlayer.club} · U-15</div></div><span className="rounded-full bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent">Potensi {featuredPlayer.potential}</span></div>
              <div className="space-y-4">{Object.entries(featuredPlayer.dimensions).map(([label, value]) => <div key={label}><div className="mb-1.5 flex justify-between text-sm"><span className="font-medium">{label}</span><span className="text-muted-foreground">{value}/100</span></div><Progress value={value} aria-label={`${label}: ${value}`} /></div>)}</div>
              <p className="mt-5 border-t pt-4 text-xs text-muted-foreground"><strong className="text-foreground">Catatan Instruktur:</strong> {featuredPlayer.recommendation}</p>
            </Panel>

            <Panel title="Watchlist Rahasia Scout" action={<span className="text-xs text-muted-foreground">{filteredPlayers.length} prospek</span>}>
              {filteredPlayers.length ? <div className="grid gap-3 sm:grid-cols-2">{filteredPlayers.map((player) => <article key={player.name} className="flex flex-col justify-between rounded-lg border bg-background p-4"><div><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="truncate font-semibold">{player.name}</h3><p className="mt-0.5 text-xs text-muted-foreground">{player.club} · U-{player.age <= 13 ? 13 : player.age <= 15 ? 15 : 17}</p></div><Badge variant="secondary">Potensi {player.potential}</Badge></div><div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground"><span>{player.position === "Striker" ? "Penyerang" : player.position} · {player.foot}</span><span>{player.goals} gol</span><span>{player.assists} assist</span></div><div className="mt-3 flex items-start justify-between gap-2 border-t pt-3"><div><div className="text-[11px] font-semibold uppercase text-muted-foreground">Evaluasi Internal</div><p className="mt-1 line-clamp-2 text-xs">{savedNotes[player.name] ?? player.note}</p></div><button aria-label={`Edit catatan ${player.name}`} onClick={() => openNote(player)} className="shrink-0 rounded-md border p-1.5 hover:bg-secondary"><PencilLine className="h-4 w-4" /></button></div></div><Button variant="outline" size="sm" onClick={() => handleOpenContactModal(player)} className="mt-4 w-full gap-1.5 border-primary/30 text-primary"><ShieldCheck className="h-3.5 w-3.5" /> Ajukan Kontak Wali (UU PDP)</Button></article>)}</div> : <p className="py-8 text-center text-sm text-muted-foreground">Tidak ada prospek yang cocok dengan filter ini.</p>}
            </Panel>

            <Panel title="Kalender Agenda Scouting Lapangan" action={<CalendarDays className="h-4 w-4 text-muted-foreground" />} className="lg:col-span-2"><ul className="divide-y">{agenda.map((agendaItem) => <li key={agendaItem.event} className="grid gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"><div><div className="font-semibold">{agendaItem.event}</div><div className="mt-1 text-xs text-muted-foreground">{agendaItem.date} · {agendaItem.venue}</div><div className="mt-2 text-sm">{agendaItem.recommendations}</div></div><span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent"><MapPin className="h-3.5 w-3.5" /> Pemantauan Langsung di Tribun</span></li>)}</ul></Panel>
          </div>
        </TabsContent>

        <TabsContent value="observations" className="space-y-4">
          {observations.map((observation) => { const average = Math.round((observation.pillars.teknik + observation.pillars.taktik + observation.pillars.fisik + observation.pillars.kecepatan + observation.pillars.mental) / 5); return <div key={observation.id} className="rounded-xl border bg-card p-5"><div className="flex flex-wrap items-start justify-between gap-4"><div><div className="flex items-center gap-2 text-xs text-muted-foreground"><span className="font-mono font-bold">{observation.id}</span><span>{observation.date}</span><Badge variant="outline">{observation.status}</Badge></div><h3 className="mt-1 text-lg font-bold">{observation.playerName} <span className="text-sm font-normal text-muted-foreground">({observation.playerClub} · {observation.ageCategory})</span></h3><p className="mt-1 text-xs text-muted-foreground">{observation.matchEvent} vs {observation.opponent} · {observation.minutesObserved} menit</p></div><div className="flex items-center gap-3"><div className="text-right"><div className="text-xs text-muted-foreground">Indeks Evaluasi</div><div className="text-xl font-black text-primary">{average}/100</div></div><Badge>{observation.recommendation}</Badge></div></div><div className="mt-4 grid gap-2 rounded-lg bg-muted/40 p-3 text-xs sm:grid-cols-5"><span>Teknik: <strong>{observation.pillars.teknik}</strong></span><span>Taktik: <strong>{observation.pillars.taktik}</strong></span><span>Fisik: <strong>{observation.pillars.fisik}</strong></span><span>Kecepatan: <strong>{observation.pillars.kecepatan}</strong></span><span>Mental: <strong>{observation.pillars.mental}</strong></span></div><div className="mt-3 grid gap-3 text-xs sm:grid-cols-2"><div className="rounded-md border p-2.5"><strong className="text-success">Kelebihan:</strong><p className="mt-1 text-muted-foreground">{observation.strengths}</p></div><div className="rounded-md border p-2.5"><strong className="text-accent">Area Pengembangan:</strong><p className="mt-1 text-muted-foreground">{observation.weaknesses}</p></div></div><div className="mt-4 flex flex-wrap justify-between gap-3 border-t pt-3 text-xs"><span className="text-muted-foreground">Pencari Bakat: <strong className="text-foreground">{observation.scoutName}</strong></span><Button variant="outline" size="sm" onClick={() => setDossierRecord(observation)} className="gap-1.5"><FileText className="h-3.5 w-3.5" /> Pratinjau Dossier & Ekspor</Button></div></div>; })}
        </TabsContent>

        <TabsContent value="safeguarding" className="space-y-6">
          <Panel className="border-accent/30 bg-accent/5"><div className="flex items-start gap-3"><ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-accent" /><div><h3 className="font-bold">Protokol Safeguarding & Kepatuhan UU PDP No. 27/2022</h3><p className="mt-1 text-xs leading-relaxed text-muted-foreground">Pencari bakat dilarang menghubungi atlet di bawah 18 tahun secara langsung. Pendekatan rekrutmen harus melalui wali dan pengurus SSB asal.</p></div></div></Panel>
          <Panel title="Log Permohonan Izin Kontak Resmi ke Wali"><div className="space-y-4">{contactRequests.map((request) => <div key={request.id} className="rounded-xl border bg-card p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><span className="font-mono text-xs text-muted-foreground">{request.id} · {request.submittedAt}</span><h4 className="mt-1 font-bold">{request.playerName} ({request.clubName})</h4><p className="text-xs text-muted-foreground">Wali: <strong>{request.guardianName}</strong></p></div><Badge variant="secondary">{request.status}</Badge></div><div className="mt-3 rounded-lg bg-muted/50 p-3 text-xs"><div><span className="text-muted-foreground">Klub Pemrakarsa:</span> <strong>{request.requestingClub}</strong></div><div className="mt-1"><span className="text-muted-foreground">Tujuan:</span> {request.purpose}</div></div></div>)}</div></Panel>
        </TabsContent>
      </Tabs>

      <Dialog open={isObservationOpen} onOpenChange={setIsObservationOpen}><DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto"><DialogHeader><DialogTitle className="flex items-center gap-2"><ClipboardList className="h-5 w-5 text-primary" />Lembar Observasi Tribun Pertandingan</DialogTitle><DialogDescription>Catat atribut Filanesia dan evaluasi teknis pemain langsung dari stadion.</DialogDescription></DialogHeader><div className="space-y-4 py-2"><div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-1.5 text-xs font-semibold">Pilih Pemain<select value={selectedObsPlayer} onChange={(event) => setSelectedObsPlayer(event.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm text-foreground">{scoutProfiles.map((player) => <option key={player.name} value={player.name}>{player.name} ({player.club})</option>)}</select></label><label className="grid gap-1.5 text-xs font-semibold">Turnamen / Pertandingan<Input value={matchEvent} onChange={(event) => setMatchEvent(event.target.value)} /></label></div><div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-1.5 text-xs font-semibold">Tim Lawan<Input value={opponent} onChange={(event) => setOpponent(event.target.value)} /></label><label className="grid gap-1.5 text-xs font-semibold">Menit Pengamatan ({minutesObserved})<input type="range" min={15} max={90} step={5} value={minutesObserved} onChange={(event) => setMinutesObserved(Number(event.target.value))} className="h-2 w-full accent-primary" /></label></div><div className="grid gap-3 sm:grid-cols-2">{([{ key: "teknik", label: "Teknik & Ball Mastery" }, { key: "taktik", label: "Taktik & Spasial" }, { key: "fisik", label: "Daya Tahan" }, { key: "kecepatan", label: "Akselerasi & Reaktivitas" }, { key: "mental", label: "Resiliensi & Komunikasi" }] as const).map(({ key, label }) => <div key={key} className="rounded-lg border p-2.5"><div className="mb-1 flex justify-between text-xs"><span>{label}</span><strong className="text-primary">{obsPillars[key]}/100</strong></div><input type="range" min={40} max={98} value={obsPillars[key]} onChange={(event) => setObsPillars((current) => ({ ...current, [key]: Number(event.target.value) }))} className="h-2 w-full accent-primary" /></div>)}</div><div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-1.5 text-xs font-semibold">Kekuatan Utama<Textarea value={strengths} onChange={(event) => setStrengths(event.target.value)} rows={3} /></label><label className="grid gap-1.5 text-xs font-semibold">Titik Lemah / Evaluasi<Textarea value={weaknesses} onChange={(event) => setWeaknesses(event.target.value)} rows={3} /></label></div><label className="grid gap-1.5 text-xs font-semibold">Rekomendasi<select value={recommendation} onChange={(event) => setRecommendation(event.target.value as MatchObservationRecord["recommendation"])} className="h-10 rounded-md border bg-background px-3 text-sm"><option value="Trial EPA Segera">Trial EPA Segera</option><option value="Pantau Berkala">Pantau Berkala</option><option value="Belum Memenuhi">Belum Memenuhi</option></select></label></div><DialogFooter><Button variant="outline" onClick={() => setIsObservationOpen(false)}>Batal</Button><Button onClick={handleCreateObservation}>Simpan Lembar Observasi</Button></DialogFooter></DialogContent></Dialog>

      <Dialog open={isContactModalOpen} onOpenChange={setIsContactModalOpen}><DialogContent className="max-w-md"><DialogHeader><DialogTitle className="flex items-center gap-2 text-accent"><ShieldAlert className="h-5 w-5" />Permohonan Izin Kontak Resmi ke Wali</DialogTitle><DialogDescription>UU PDP No. 27/2022 dan standar safeguarding PSSI.</DialogDescription></DialogHeader>{targetContactPlayer && <div className="space-y-4 py-2"><div className="rounded-lg bg-muted/60 p-3 text-xs"><div>Pemain: <strong>{targetContactPlayer.name}</strong> ({targetContactPlayer.age} tahun)</div><div>SSB Asal: {targetContactPlayer.club}</div></div><label className="grid gap-1.5 text-xs font-semibold">Maksud & Tujuan Komunikasi<Textarea value={requestPurpose} onChange={(event) => setRequestPurpose(event.target.value)} rows={3} /></label><label className="flex cursor-pointer items-start gap-2 rounded-lg border bg-card p-3 text-xs leading-relaxed"><input type="checkbox" checked={legalConsentChecked} onChange={(event) => setLegalConsentChecked(event.target.checked)} className="mt-0.5" /><span>Saya menjamin tidak ada kontak langsung ke anak, seluruh komunikasi diawasi wali, dan tunduk pada UU PDP serta protokol safeguarding.</span></label></div>}<DialogFooter><Button variant="outline" onClick={() => setIsContactModalOpen(false)}>Batal</Button><Button onClick={handleSubmitContactRequest} disabled={!legalConsentChecked} className="gap-2"><Send className="h-4 w-4" /> Kirim Permohonan Resmi</Button></DialogFooter></DialogContent></Dialog>

      <Dialog open={Boolean(dossierRecord)} onOpenChange={(open) => { if (!open) setDossierRecord(null); }}><DialogContent className="max-w-lg"><DialogHeader><DialogTitle className="flex items-center gap-2"><FileText className="h-5 w-5 text-primary" />Dossier Scouting Resmi APSSI</DialogTitle><DialogDescription>Dokumen evaluasi untuk dewan teknis klub profesional.</DialogDescription></DialogHeader>{dossierRecord && <div className="space-y-4 rounded-xl border bg-muted/20 p-4"><div className="flex justify-between border-b pb-3"><div><span className="font-mono text-xs">{dossierRecord.id}</span><h3 className="font-bold">{dossierRecord.playerName}</h3><p className="text-xs text-muted-foreground">{dossierRecord.playerClub} · {dossierRecord.ageCategory}</p></div><Badge>{dossierRecord.recommendation}</Badge></div><div className="grid grid-cols-2 gap-2 text-xs"><div>Laga: <strong>{dossierRecord.matchEvent}</strong></div><div>Lawan: <strong>{dossierRecord.opponent}</strong></div><div>Tanggal: <strong>{dossierRecord.date}</strong></div><div>Scout: <strong>{dossierRecord.scoutName}</strong></div></div><div className="rounded-lg border bg-background p-3 text-xs space-y-1"><div>Teknik: <strong>{dossierRecord.pillars.teknik}/100</strong></div><div>Taktik: <strong>{dossierRecord.pillars.taktik}/100</strong></div><div>Fisik: <strong>{dossierRecord.pillars.fisik}/100</strong></div><div>Kecepatan: <strong>{dossierRecord.pillars.kecepatan}/100</strong></div><div>Mental: <strong>{dossierRecord.pillars.mental}/100</strong></div></div><p className="text-xs"><strong>Kelebihan:</strong> {dossierRecord.strengths}</p><p className="text-xs"><strong>Kelemahan:</strong> {dossierRecord.weaknesses}</p></div>}<DialogFooter><Button variant="outline" onClick={() => setDossierRecord(null)}>Tutup</Button><Button onClick={() => { window.print(); toast.success("Mempersiapkan cetak dokumen dossier..."); }} className="gap-2"><Printer className="h-4 w-4" /> Cetak Dossier PDF</Button></DialogFooter></DialogContent></Dialog>

      <Dialog open={Boolean(activePlayer)} onOpenChange={(open) => { if (!open) setActivePlayer(null); }}><DialogContent><DialogHeader><DialogTitle>Catatan Rahasia Scout</DialogTitle><DialogDescription>{activePlayer?.name} · {activePlayer?.club}</DialogDescription></DialogHeader><label htmlFor="scout-secret-note" className="grid gap-2 text-sm font-medium">Evaluasi Internal<Textarea id="scout-secret-note" autoFocus value={draftNote} onChange={(event) => setDraftNote(event.target.value)} rows={5} /></label><DialogFooter><Button variant="outline" onClick={() => setActivePlayer(null)}>Batal</Button><Button disabled={!activePlayer} onClick={() => { if (activePlayer) setSavedNotes((current) => ({ ...current, [activePlayer.name]: draftNote })); toast.success("Catatan scouting disimpan"); setActivePlayer(null); }}>Simpan Catatan</Button></DialogFooter></DialogContent></Dialog>
    </>
  );
}
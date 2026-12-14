import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Flag,
  Play,
  Plus,
  Printer,
  Radio,
  ShieldAlert,
  Trophy,
  Users,
  Wifi,
} from "lucide-react";
import { PageHeader, Panel, Stat, StatusBadge } from "@/components/boladid/ui-bits";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { disciplineCases, komdisRegistryData, screeningDocs, weeklyFixtures } from "@/lib/boladid-data";
import { cn } from "@/lib/utils";
import { broadcastMatchIncident, broadcastMatchScore, createCompetition, fetchActiveMatchId, saveMatchIncidentForActiveMatch, subscribeMatchOperator } from "@/lib/data-adapter";

const meta = "Pengelolaan kompetisi, screening kelayakan usia, live matchday operator, penugasan wasit, dan disiplin fairplay.";

export const Route = createFileRoute("/app/competition")({
  head: () => ({
    meta: [
      { title: "Konsol Penyelenggara Kompetisi — A-PSSI BoladID" },
      { name: "description", content: meta },
      { property: "og:title", content: "Konsol Penyelenggara Kompetisi — A-PSSI BoladID" },
      { property: "og:description", content: meta },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Page,
});

type Decision = "verified" | "revision" | "rejected";
type IncidentType = "goal" | "yellow" | "red" | "sub";

interface MatchIncident {
  id: string;
  minute: number;
  type: IncidentType;
  team: "home" | "away";
  playerName: string;
  detail: string;
}

interface MatchOfficialAssignment {
  id: string;
  matchTitle: string;
  kickoff: string;
  venue: string;
  referee: string;
  refereeLicense: string;
  assistant1: string;
  assistant2: string;
  fourthOfficial: string;
  matchComm: string;
  status: "Terkonfirmasi" | "Menunggu Konfirmasi";
}

const initialAssignments: MatchOfficialAssignment[] = [
  {
    id: "off-1",
    matchTitle: "SSB Garuda Muda U-15 vs Saint Prima U-15",
    kickoff: "Sabtu, 14:00 WIB",
    venue: "Stadion Sidolig Bandung",
    referee: "Hendra Wijaya",
    refereeLicense: "C1 Nasional PSSI",
    assistant1: "Budi Santoso (C2 Daerah)",
    assistant2: "Agus Pratama (C2 Daerah)",
    fourthOfficial: "Rudi Hermawan (C3)",
    matchComm: "Asep Saepudin (PSSI Jabar)",
    status: "Terkonfirmasi",
  },
  {
    id: "off-2",
    matchTitle: "Bina Taruna Cimahi vs SSB Pajajaran",
    kickoff: "Sabtu, 16:00 WIB",
    venue: "Lapangan Siliwangi",
    referee: "Fajar Nugraha",
    refereeLicense: "C2 Nasional PSSI",
    assistant1: "Dedi Kurnia (C2)",
    assistant2: "Irfan Hakim (C3)",
    fourthOfficial: "Menunggu Penunjukan",
    matchComm: "Rina Puspita (PSSI)",
    status: "Menunggu Konfirmasi",
  },
  {
    id: "off-3",
    matchTitle: "Akademi Priangan vs Persib Junior U-15",
    kickoff: "Minggu, 08:30 WIB",
    venue: "Stadion Arcamanik",
    referee: "Budi Haryanto",
    refereeLicense: "C1 Nasional PSSI",
    assistant1: "Slamet Riyadi (C2)",
    assistant2: "Yayan Sofyan (C2)",
    fourthOfficial: "Rian Permana (C3)",
    matchComm: "Asep Saepudin (PSSI Jabar)",
    status: "Terkonfirmasi",
  },
];

function Page() {
  const [activeTab, setActiveTab] = useState("matchday");
  const [komdisEntityFilter, setKomdisEntityFilter] = useState("Semua");
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [inspectingPlayer, setInspectingPlayer] = useState<(typeof screeningDocs)[number] | null>(null);
  const [ageDiscrepancy, setAgeDiscrepancy] = useState(false);
  const [investigationNotes, setInvestigationNotes] = useState<Record<string, string>>({});

  const [homeScore, setHomeScore] = useState(2);
  const [awayScore, setAwayScore] = useState(1);
  const [matchMinute, setMatchMinute] = useState(54);
  const [matchHalf, setMatchHalf] = useState<"Babak 1" | "Babak 2" | "Selesai">("Babak 2");
  const [incidents, setIncidents] = useState<MatchIncident[]>([
    { id: "inc-1", minute: 14, type: "goal", team: "home", playerName: "Rizky Pratama", detail: "Tendangan mendatar pojok kiri (Assist: Arya Saputra)" },
    { id: "inc-2", minute: 28, type: "yellow", team: "away", playerName: "Reza Fahlevi", detail: "Tekel terlambat di lini tengah" },
    { id: "inc-3", minute: 42, type: "goal", team: "away", playerName: "Dimas Aditya", detail: "Sundulan meneruskan sepak pojok" },
    { id: "inc-4", minute: 49, type: "goal", team: "home", playerName: "Muhammad Ilham", detail: "Rebound bola muntah kiper" },
  ]);

  const [operatorModal, setOperatorModal] = useState<"goal" | "card" | "sub" | null>(null);
  const [opTeam, setOpTeam] = useState<"home" | "away">("home");
  const [opMinute, setOpMinute] = useState(55);
  const [opPlayer, setOpPlayer] = useState("");
  const [opDetail, setOpDetail] = useState("");
  const [opCardType, setOpCardType] = useState<"yellow" | "red">("yellow");

  const [isRealtimeActive, setIsRealtimeActive] = useState(false);
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);

  useEffect(() => {
    let unsubscribe = () => {};
    void fetchActiveMatchId().then((matchId) => {
      setActiveMatchId(matchId);
      if (!matchId) {
        setIsRealtimeActive(false);
        return;
      }
      unsubscribe = subscribeMatchOperator(
      matchId,
      (payload) => {
        const incident = payload as MatchIncident;
        setIncidents((current) => {
          if (current.some((item) => item.id === incident.id)) return current;
          return [incident, ...current];
        });
        if (incident.type === "goal") {
          if (incident.team === "home") setHomeScore((value) => value + 1);
          else setAwayScore((value) => value + 1);
        }
        toast.info(`Realtime: ${incident.playerName} (${incident.team === "home" ? "Garuda Muda" : "Saint Prima"}) - ${incident.detail}`);
      },
      (home, away) => {
        setHomeScore(home);
        setAwayScore(away);
      },
    );
      setIsRealtimeActive(true);
    });

    return () => unsubscribe();
  }, []);

  const [isBapOpen, setIsBapOpen] = useState(false);
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [newTourney, setNewTourney] = useState({
    title: "Piala Bergilir Soeratin U-15 Jawa Barat 2027",
    category: "KU-15",
    level: "Rekomendasi Asprov PSSI Jawa Barat",
    teamCount: "16 Tim",
    format: "Fase Grup (4 Grup) + Babak Gugur 8 Besar",
    halfDuration: 35,
    ballSize: "Ukuran No. 5",
    subRule: "Maksimal 5 Pergantian (3 Jendela)",
    venuePrimary: "Stadion Arcamanik Bandung",
    venueSecondary: "Lapangan Lodaya",
    registrationFee: "Rp 2.500.000 / Tim",
    startDate: "2027-03-01",
    endDate: "2027-03-21",
    registrationCloseAt: "2027-02-20",
  });

  const [assignments, setAssignments] = useState<MatchOfficialAssignment[]>(initialAssignments);
  const [assigningMatch, setAssigningMatch] = useState<MatchOfficialAssignment | null>(null);
  const [selectedReferee, setSelectedReferee] = useState("Hendra Wijaya");
  const [selectedAssistant1, setSelectedAssistant1] = useState("Budi Santoso (C2 Daerah)");
  const [selectedAssistant2, setSelectedAssistant2] = useState("Agus Pratama (C2 Daerah)");
  const [selectedFourthOfficial, setSelectedFourthOfficial] = useState("Rudi Hermawan (C3)");
  const [selectedMatchComm, setSelectedMatchComm] = useState("Asep Saepudin (PSSI Jabar)");

  const handlePublishTournament = async () => {
    const teamCapacity = Number((newTourney.teamCount.match(/\d+/)?.[0] ?? "0"));
    const feeDigits = newTourney.registrationFee.replace(/[^0-9]/g, "");
    try {
      const result = await createCompetition({
        name: newTourney.title.trim(),
        ageCategory: newTourney.category,
        startDate: newTourney.startDate,
        endDate: newTourney.endDate,
        ...(newTourney.registrationCloseAt ? { registrationCloseAt: `${newTourney.registrationCloseAt}T23:59:59Z` } : {}),
        format: newTourney.format,
        ...(teamCapacity ? { teamCapacity } : {}),
        registrationFee: Number(feeDigits) || 0,
        halfDurationMinutes: newTourney.halfDuration,
        ballSize: newTourney.ballSize,
        substitutionRule: newTourney.subRule,
        primaryVenue: newTourney.venuePrimary,
        secondaryVenue: newTourney.venueSecondary,
      });
      toast.success("Draf kompetisi tersimpan", {
        description: `${result.name} menunggu review PSSI sebelum dibuka untuk pendaftaran.`,
      });
      setIsWizardOpen(false);
    } catch (error) {
      toast.error("Turnamen belum tersimpan", {
        description: error instanceof Error ? error.message : "Database tidak tersedia.",
      });
    }
  };

  const decide = (id: string, decision: Decision, playerName: string) => {
    setDecisions((current) => ({ ...current, [id]: decision }));
    if (decision === "rejected") {
      setInvestigationNotes((current) => ({
        ...current,
        [id]: "Dugaan manipulasi usia dicatat untuk investigasi lanjutan Komisi Disiplin PSSI.",
      }));
    }
    toast.success(`${playerName}: ${decision === "verified" ? "Lolos screening kelayakan" : decision === "revision" ? "Klarifikasi berkas fisik diminta" : "Berkas ditolak"}`);
    setInspectingPlayer(null);
  };

  const handleAddIncident = async () => {
    if (!opPlayer.trim()) {
      toast.error("Nama pemain wajib diisi");
      return;
    }

    const incidentType: IncidentType = operatorModal === "goal" ? "goal" : operatorModal === "card" ? opCardType : "sub";
    const incident: MatchIncident = {
      id: `inc-${Date.now()}`,
      minute: opMinute,
      type: incidentType,
      team: opTeam,
      playerName: opPlayer,
      detail: opDetail || (incidentType === "goal" ? "Gol dicetak melalui permainan terbuka" : incidentType === "sub" ? "Pergantian pemain taktis" : "Pelanggaran taktis"),
    };
    try {
      const saved = await saveMatchIncidentForActiveMatch({
        team: opTeam,
        minute: opMinute,
        incidentType,
        playerName: opPlayer.trim(),
        notes: opDetail || (incidentType === "goal" ? "Gol pertandingan" : "Catatan insiden"),
      });
      const result = saved.result as { incident_id?: string; home_score?: number; away_score?: number } | null;
      const persistedIncident = result?.incident_id ? { ...incident, id: result.incident_id } : incident;
      setIncidents((current) => [persistedIncident, ...current]);

      if (activeMatchId) {
        await broadcastMatchIncident(activeMatchId, persistedIncident);
        await broadcastMatchScore(activeMatchId, result?.home_score ?? homeScore, result?.away_score ?? awayScore);
      }
      setHomeScore(result?.home_score ?? homeScore);
      setAwayScore(result?.away_score ?? awayScore);

      if (incidentType === "goal") toast.success(`Gol tersimpan untuk ${opTeam === "home" ? "Garuda Muda" : "Saint Prima"} pada menit ${opMinute}'`);
      if (incidentType === "yellow" || incidentType === "red") toast.success(`Kartu ${incidentType === "yellow" ? "kuning" : "merah"} tersimpan untuk ${opPlayer}`);
      if (incidentType === "sub") toast.success(`Pergantian pemain tersimpan: ${opPlayer} pada menit ${opMinute}'`);
    } catch (error) {
      console.warn("[Matchday] Gagal menyimpan insiden ke cloud:", error);
      toast.error("Insiden belum tersimpan ke cloud", { description: error instanceof Error ? error.message : "Coba kembali." });
      return;
    }

    setOperatorModal(null);
    setOpPlayer("");
    setOpDetail("");
  };

  const handleUpdateAssignment = () => {
    if (!assigningMatch) return;
    setAssignments((current) => current.map((assignment) =>
      assignment.id === assigningMatch.id
        ? {
            ...assignment,
            referee: selectedReferee,
            assistant1: selectedAssistant1,
            assistant2: selectedAssistant2,
            fourthOfficial: selectedFourthOfficial,
            matchComm: selectedMatchComm,
            status: "Terkonfirmasi" as const,
          }
        : assignment,
    ));
    toast.success(`Wasit Utama diperbarui untuk ${assigningMatch.matchTitle}`);
    setAssigningMatch(null);
  };

  return (
    <>
      <PageHeader
        title="Konsol Penyelenggara Kompetisi"
        subtitle="Liga Grassroots Jabar U-15 · Badan Penyelenggara Terdaftar PSSI"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsBapOpen(true)}><Printer className="mr-1.5 h-4 w-4" />Pratinjau BAP Simulasi</Button>
            <Button size="sm" disabled><Plus className="mr-1.5 h-4 w-4" />Turnamen Belum Tersinkron</Button>
          </div>
        }
      />

      <div className="mb-4 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm">
        <strong className="font-semibold text-warning-foreground">MODE SIMULASI</strong>
        <span className="ml-2 text-muted-foreground">
          Data tim, screening, perangkat laga, skor, dan sanksi pada halaman ini adalah contoh lokal. Belum merupakan keputusan atau dokumen resmi PSSI.
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total Tim Terdaftar" value="24 SSB" hint="4 Grup x 6 Tim" />
        <Stat label="Pemain Lolos Screening" value="432 Siswa" hint="Dokumen kelayakan valid" />
        <Stat label="Laga Berjalan Hari Ini" value="1 Laga Aktif" hint="Pekan Ke-4 Lapangan Sidolig" />
        <Stat label="Perangkat Bertugas" value="12 Personel" hint="Wasit & Pengawas Lisensi PSSI" />
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-6 space-y-6">
        <div className="min-w-0 max-w-full overflow-x-auto p-1">
          <TabsList className="inline-flex h-auto w-max min-w-full justify-start gap-1 bg-muted/50 p-1">
            <TabsTrigger value="matchday" className="min-h-[48px] shrink-0 whitespace-nowrap gap-2 px-3 py-2.5 text-xs sm:text-sm"><Play className="h-4 w-4 shrink-0 text-accent" />Matchday Operator</TabsTrigger>
            <TabsTrigger value="screening" className="min-h-[48px] shrink-0 whitespace-nowrap gap-2 px-3 py-2.5 text-xs sm:text-sm"><Users className="h-4 w-4 shrink-0 text-primary" />Screening Pemain</TabsTrigger>
            <TabsTrigger value="officials" className="min-h-[48px] shrink-0 whitespace-nowrap gap-2 px-3 py-2.5 text-xs sm:text-sm"><Flag className="h-4 w-4 shrink-0 text-accent" />Perangkat Laga</TabsTrigger>
            <TabsTrigger value="discipline" className="min-h-[48px] shrink-0 whitespace-nowrap gap-2 px-3 py-2.5 text-xs sm:text-sm"><ShieldAlert className="h-4 w-4 shrink-0 text-destructive" />Disiplin & Fairplay</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="matchday" className="space-y-6">
          <Panel
            title="Konsol Pertandingan Hari-H (Live Operator)"
            subtitle="Stadion Sidolig Bandung · Pekan Ke-4 KU-15 Jawa Barat"
            action={<Badge className="bg-success text-primary-foreground">Sedang Berlangsung · {matchHalf} ({matchMinute}') </Badge>}
          >
            <div className="rounded-xl border bg-secondary/20 p-4 text-center sm:p-6">
              <div className="flex items-center justify-between gap-3"><div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Grup B · Match #14 · Durasi Standar 2 x 35 Menit</div>{isRealtimeActive ? <Badge variant="outline" className="gap-1.5 border-emerald-500/40 bg-emerald-500/10 py-1 text-emerald-600 dark:text-emerald-400"><Radio className="h-3 w-3 animate-pulse text-emerald-500" />Live Sync Supabase Aktif</Badge> : <Badge variant="outline" className="gap-1.5 border-amber-500/40 bg-amber-500/10 py-1 text-amber-600 dark:text-amber-400"><Wifi className="h-3 w-3 text-amber-500" />Mode Lokal / Standalone</Badge>}</div>
              <div className="mt-4 grid grid-cols-3 items-center gap-3">
                <div className="text-right"><h3 className="font-display text-lg font-black sm:text-2xl">SSB Garuda Muda U-15</h3><p className="text-xs text-muted-foreground">Tuan Rumah</p></div>
                <div><div className="font-display text-5xl font-black text-primary sm:text-6xl">{homeScore} - {awayScore}</div><Badge variant="secondary" className="mt-2"><Clock className="mr-1 h-3.5 w-3.5" />Menit {matchMinute}' ({matchHalf})</Badge></div>
                <div className="text-left"><h3 className="font-display text-lg font-black sm:text-2xl">Saint Prima U-15</h3><p className="text-xs text-muted-foreground">Tamu</p></div>
              </div>
              <div className="mt-6 flex flex-wrap justify-center gap-2 border-t pt-4">
                <Button onClick={() => { setOperatorModal("goal"); setOpMinute(matchMinute); setOpPlayer(""); }}>Catat Gol</Button>
                <Button variant="outline" onClick={() => { setOperatorModal("card"); setOpMinute(matchMinute); setOpPlayer(""); }}><AlertTriangle className="mr-1.5 h-4 w-4 text-warning" />Kartu Pelanggaran</Button>
                <Button variant="outline" onClick={() => { setOperatorModal("sub"); setOpMinute(matchMinute); setOpPlayer(""); }}><ArrowRightLeft className="mr-1.5 h-4 w-4" />Pergantian Pemain</Button>
                <Button variant="secondary" onClick={() => { const nextMinute = matchMinute + 5; setMatchMinute(nextMinute); if (nextMinute >= 70) setMatchHalf("Selesai"); toast.info(`Waktu pertandingan dimajukan ke menit ${nextMinute}'`); }}>+5 Menit</Button>
                <Button variant="outline" onClick={() => setIsBapOpen(true)}><FileText className="mr-1.5 h-4 w-4" />Buka Lembar BAP</Button>
              </div>
            </div>

            <div className="mt-6">
              <h3 className="mb-3 text-sm font-bold uppercase text-muted-foreground">Log Kronologis Pertandingan</h3>
              <div className="space-y-2.5">
                {incidents.map((incident) => (
                  <div key={incident.id} className={cn("flex items-start justify-between gap-3 rounded-lg border p-3", incident.type === "goal" ? "border-primary/30 bg-primary/5" : incident.type === "yellow" ? "border-warning/30 bg-warning/10" : incident.type === "red" ? "border-destructive/30 bg-destructive/10" : "border-border bg-secondary/30")}>
                    <div className="flex gap-3">
                      <div className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-bold", incident.type === "goal" ? "bg-primary text-primary-foreground" : incident.type === "yellow" ? "bg-warning text-warning-foreground" : incident.type === "red" ? "bg-destructive text-destructive-foreground" : "bg-secondary text-foreground")}>{incident.minute}'</div>
                      <div><div className="font-semibold">{incident.type === "goal" ? "Gol — " : incident.type === "yellow" ? "Kartu kuning — " : incident.type === "red" ? "Kartu merah — " : "Pergantian — "}{incident.playerName} ({incident.team === "home" ? "Garuda Muda" : "Saint Prima"})</div><p className="text-xs text-muted-foreground">{incident.detail}</p></div>
                    </div>
                    <Badge variant="outline">Menit {incident.minute}'</Badge>
                  </div>
                ))}
              </div>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="screening" className="space-y-6">
          <Panel title="Antrean Screening Kelayakan Usia & Legalitas" action={<Users className="h-4 w-4 text-muted-foreground" />}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="border-b text-xs uppercase text-muted-foreground"><tr><th className="pb-3 pr-4">Pemain / SSB</th><th className="px-3 pb-3">NIK Dukcapil</th><th className="px-3 pb-3">NISN Dapodik</th><th className="px-3 pb-3">Akta Lahir</th><th className="px-3 pb-3">Status Verifikasi</th><th className="py-3 pl-3">Keputusan Panitia</th></tr></thead>
                <tbody className="divide-y">
                  {screeningDocs.map((player) => {
                    const decision = decisions[player.id] ?? player.status;
                    const documentsComplete = player.nik && player.nisn && player.birthCertificate;
                    const documentState = (valid: boolean) => <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", valid ? "bg-success/15 text-success" : "bg-warning/20 text-warning-foreground")}>{valid ? "Terverifikasi" : "Belum Valid"}</span>;
                    return (
                      <tr key={player.id}>
                        <td className="py-3 pr-4"><div className="font-semibold">{player.name}</div><div className="text-xs text-muted-foreground">{player.club} · {player.id}</div></td>
                        <td className="px-3 py-3">{documentState(player.nik)}</td>
                        <td className="px-3 py-3">{documentState(player.nisn)}</td>
                        <td className="px-3 py-3">{documentState(player.birthCertificate)}</td>
                        <td className="px-3 py-3"><StatusBadge status={decision} /></td>
                        <td className="py-3 pl-3"><div className="flex flex-wrap gap-2">{decisions[player.id] ? <span className="text-xs text-muted-foreground">Keputusan tersimpan</span> : <><Button size="sm" disabled={!documentsComplete} onClick={() => decide(player.id, "verified", player.name)}>Loloskan</Button><Button size="sm" variant="outline" onClick={() => decide(player.id, "revision", player.name)}>Minta Klarifikasi</Button></>}<Button size="sm" variant="secondary" onClick={() => { setInspectingPlayer(player); setAgeDiscrepancy(false); }}><Eye className="mr-1 h-3.5 w-3.5" />Inspeksi Tripartit</Button></div></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="officials" className="space-y-6">
          <Panel title="Jadwal & Penugasan Perangkat Laga Resmi" action={<Flag className="h-4 w-4 text-muted-foreground" />}>
            <div className="space-y-4">
              {assignments.map((assignment) => (
                <div key={assignment.id} className="space-y-4 rounded-xl border bg-card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                    <div><span className="text-xs font-bold uppercase text-accent">{assignment.kickoff}</span><h3 className="mt-0.5 font-bold">{assignment.matchTitle}</h3><p className="text-xs text-muted-foreground">{assignment.venue}</p></div>
                    <div className="flex gap-2"><Badge variant="outline" className={assignment.status === "Terkonfirmasi" ? "border-success/40 bg-success/15 text-success" : "border-warning/40 bg-warning/15 text-warning-foreground"}>{assignment.status}</Badge><Button size="sm" variant="outline" onClick={() => { setAssigningMatch(assignment); setSelectedReferee(assignment.referee); setSelectedAssistant1(assignment.assistant1); setSelectedAssistant2(assignment.assistant2); setSelectedFourthOfficial(assignment.fourthOfficial); setSelectedMatchComm(assignment.matchComm); }}>Ubah Perangkat</Button></div>
                  </div>
                  <div className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-lg border bg-secondary/30 p-3"><span className="block text-[10px] font-bold uppercase text-muted-foreground">Wasit Utama</span><strong className="mt-1 block text-sm">{assignment.referee}</strong><span className="text-primary">{assignment.refereeLicense}</span></div>
                    <div className="rounded-lg border bg-secondary/30 p-3"><span className="block text-[10px] font-bold uppercase text-muted-foreground">Asisten Wasit</span><div className="mt-1 font-medium">{assignment.assistant1}</div><div className="text-muted-foreground">{assignment.assistant2}</div></div>
                    <div className="rounded-lg border bg-secondary/30 p-3"><span className="block text-[10px] font-bold uppercase text-muted-foreground">Wasit Keempat</span><strong className="mt-1 block text-sm">{assignment.fourthOfficial}</strong></div>
                    <div className="rounded-lg border bg-secondary/30 p-3"><span className="block text-[10px] font-bold uppercase text-muted-foreground">Match Commissioner</span><strong className="mt-1 block text-sm">{assignment.matchComm}</strong><span className="text-success">Pengawas Resmi</span></div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 border-t pt-3">{weeklyFixtures.map((fixture) => <div key={fixture.match} className="flex flex-wrap justify-between gap-2 py-2 text-xs"><span className="font-medium">{fixture.kickoff} · {fixture.match}</span><span className="text-muted-foreground">{fixture.venue}</span></div>)}</div>
          </Panel>
        </TabsContent>

        <TabsContent value="discipline" className="space-y-6">
          <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm"><ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-destructive" /><div><div className="font-semibold text-destructive">Peringatan Penangguhan untuk Penyusunan DSP</div><p className="mt-1 text-xs text-muted-foreground">Raka Firmansyah memiliki kartu merah aktif dan wajib dikeluarkan dari daftar susunan pemain hingga masa skorsing berakhir.</p></div></div>

          <Panel title="Disiplin, Akumulasi Kartu & Sanksi Resmi" action={<ShieldAlert className="h-4 w-4 text-muted-foreground" />}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="border-b text-xs text-muted-foreground"><tr><th className="pb-3 pr-4">Pemain / SSB</th><th className="px-3 pb-3 text-center">Kartu kuning</th><th className="px-3 pb-3 text-center">Kartu merah</th><th className="px-3 pb-3 text-center">Hasil akumulasi</th><th className="px-3 pb-3">Keputusan Komdis PSSI</th></tr></thead>
                <tbody className="divide-y">{disciplineCases.map((item) => {
                  const suspensionMatches = Math.floor(item.yellowCards / 2) + item.redCards * 2;
                  return <tr key={item.player}><td className="py-3 pr-4"><div className="font-semibold">{item.player}</div><div className="text-xs text-muted-foreground">{item.club}</div></td><td className="px-3 py-3 text-center font-bold text-warning">{item.yellowCards}</td><td className="px-3 py-3 text-center font-bold text-destructive">{item.redCards}</td><td className="px-3 py-3 text-center"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${suspensionMatches > 0 ? "bg-destructive/10 text-destructive" : "bg-success/15 text-success"}`}>{suspensionMatches > 0 ? `Skorsing ${suspensionMatches} laga` : "Tidak diskors"}</span></td><td className="px-3 py-3"><Badge variant="outline" className="border-accent text-accent">{item.sanction}</Badge></td></tr>;
                })}</tbody>
              </table>
            </div>
            <p className="mt-4 border-t pt-3 text-xs text-muted-foreground">Kalkulator fairplay: setiap 2 kartu kuning menghasilkan penangguhan 1 laga; kartu merah langsung dihitung paling sedikit 2 laga skorsing.</p>
          </Panel>

          <Panel title="Registri Putusan Komisi Disiplin PSSI" action={<Select value={komdisEntityFilter} onValueChange={setKomdisEntityFilter}><SelectTrigger className="h-9 w-36 text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Semua">Semua entitas</SelectItem><SelectItem value="Pemain">Pemain</SelectItem><SelectItem value="Klub">Klub</SelectItem><SelectItem value="Ofisial">Ofisial</SelectItem></SelectContent></Select>}>
            <div className="space-y-3">{komdisRegistryData.filter((decision) => komdisEntityFilter === "Semua" || decision.entityType === komdisEntityFilter).map((decision) => <div key={decision.skNumber} className="rounded-lg border p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="font-mono text-xs text-muted-foreground">{decision.skNumber}</div><div className="mt-1 font-semibold">{decision.respondent}</div><div className="mt-1 text-xs text-muted-foreground">{decision.date} · {decision.entityType}</div></div><Badge variant="outline" className={decision.status === "Masa Banding" ? "border-warning text-warning" : "border-primary text-primary"}>{decision.status}</Badge></div><div className="mt-3 grid gap-3 text-xs sm:grid-cols-2"><div><span className="text-muted-foreground">Pelanggaran</span><p className="mt-1 font-medium">{decision.violation}</p></div><div><span className="text-muted-foreground">Sanksi</span><p className="mt-1 font-medium">{decision.sanction}</p></div><div><span className="text-muted-foreground">Denda</span><p className="mt-1 font-medium">{decision.fineAmount}</p></div><div><span className="text-muted-foreground">Batas banding</span><p className="mt-1 font-medium">{decision.appealDeadline}</p></div></div><Button variant="outline" size="sm" className="mt-4 gap-2" onClick={() => toast.success(`Salinan PDF ${decision.skNumber} siap dicetak atau disimpan.`)}><Printer className="h-3.5 w-3.5" />Unduh salinan PDF SK</Button></div>)}</div>
          </Panel>
        </TabsContent>
      </Tabs>

      <Dialog open={Boolean(operatorModal)} onOpenChange={(open) => { if (!open) setOperatorModal(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{operatorModal === "goal" ? "Catat Gol Pertandingan" : operatorModal === "card" ? "Catat Kartu Pelanggaran" : "Catat Pergantian Pemain"}</DialogTitle><DialogDescription>Kejadian langsung tercatat pada Berita Acara Pertandingan resmi.</DialogDescription></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><label className="text-xs font-bold uppercase text-muted-foreground">Tim</label><Select value={opTeam} onValueChange={(value) => setOpTeam(value as "home" | "away")}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="home">SSB Garuda Muda</SelectItem><SelectItem value="away">Saint Prima</SelectItem></SelectContent></Select></div>
              <div><label className="text-xs font-bold uppercase text-muted-foreground">Menit Kejadian</label><Input type="number" min="1" max="80" value={opMinute} onChange={(event) => setOpMinute(Number(event.target.value))} className="mt-1" /></div>
            </div>
            {operatorModal === "card" && <div><label className="text-xs font-bold uppercase text-muted-foreground">Tingkat Kartu</label><div className="mt-1 flex gap-2"><Button size="sm" variant={opCardType === "yellow" ? "secondary" : "outline"} onClick={() => setOpCardType("yellow")}>Kartu Kuning</Button><Button size="sm" variant={opCardType === "red" ? "destructive" : "outline"} onClick={() => setOpCardType("red")}>Kartu Merah</Button></div></div>}
            <div><label className="text-xs font-bold uppercase text-muted-foreground">{operatorModal === "sub" ? "Pemain Pengganti Masuk" : "Nama Pemain"}</label><Input value={opPlayer} onChange={(event) => setOpPlayer(event.target.value)} placeholder="Contoh: Rizky Pratama (#10)" className="mt-1" /></div>
            <div><label className="text-xs font-bold uppercase text-muted-foreground">{operatorModal === "sub" ? "Pemain Keluar" : "Detail"}</label><Textarea value={opDetail} onChange={(event) => setOpDetail(event.target.value)} rows={2} placeholder={operatorModal === "sub" ? "Contoh: Arya Saputra (#7)" : "Assist, alasan kartu, atau kronologi"} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setOperatorModal(null)}>Batal</Button><Button onClick={handleAddIncident}>Simpan Insiden ke BAP</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isBapOpen} onOpenChange={setIsBapOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><FileText className="h-5 w-5 text-primary" />Pratinjau BAP Simulasi — Form C-01</DialogTitle><DialogDescription>Contoh visual lokal. Belum sah secara hukum dan belum tersinkron ke database.</DialogDescription></DialogHeader>
          <div className="space-y-5 rounded-xl border bg-card p-6 text-sm">
            <div className="border-b pb-4 text-center"><p className="text-xs font-bold uppercase text-primary">Asosiasi Sepak Bola Provinsi Jawa Barat · Badan Kompetisi Grassroots</p><h2 className="mt-1 text-xl font-black">LEMBAR BERITA ACARA PERTANDINGAN RESMI</h2><p className="mt-1 text-xs text-muted-foreground">Nomor BAP-2026-U15-0042 · Stadion Sidolig Bandung · {new Date().toLocaleDateString("id-ID", { dateStyle: "full" })}</p></div>
            <div className="grid grid-cols-3 items-center rounded-lg border bg-secondary/20 p-4 text-center"><div><strong>SSB Garuda Muda U-15</strong><p className="text-xs text-muted-foreground">Skor Akhir: {homeScore}</p></div><div className="text-3xl font-black text-primary">{homeScore} - {awayScore}</div><div><strong>Saint Prima U-15</strong><p className="text-xs text-muted-foreground">Skor Akhir: {awayScore}</p></div></div>
            <div><h3 className="text-xs font-bold uppercase text-muted-foreground">Insiden Lapangan Tercatat</h3><ul className="mt-2 space-y-1.5">{incidents.map((incident) => <li key={incident.id} className="flex justify-between border-b pb-1"><span><strong>Menit {incident.minute}'</strong> — {incident.type.toUpperCase()} : {incident.playerName}</span><span className="text-muted-foreground">{incident.detail}</span></li>)}</ul></div>
            <div className="grid grid-cols-2 gap-4 border-t pt-4"><div className="rounded-lg border p-3"><span className="text-xs text-muted-foreground">Wasit Utama</span><strong className="mt-1 block">Hendra Wijaya · C1 Nasional</strong><p className="mt-2 flex items-center gap-1 text-success"><CheckCircle2 className="h-4 w-4" />Tanda tangan digital tervalidasi</p></div><div className="rounded-lg border p-3"><span className="text-xs text-muted-foreground">Pengawas Pertandingan</span><strong className="mt-1 block">Asep Saepudin · PSSI Jabar</strong><p className="mt-2 flex items-center gap-1 text-success"><CheckCircle2 className="h-4 w-4" />BAP sah dan terunggah</p></div></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setIsBapOpen(false)}>Tutup</Button><Button disabled>PDF Resmi Belum Tersedia</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isWizardOpen} onOpenChange={setIsWizardOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Trophy className="h-5 w-5 text-accent" />Wizard Pembuatan Turnamen (Langkah {wizardStep} dari 4)</DialogTitle><DialogDescription>Konfigurasi regulasi teknis, kelompok usia, dan venue berstandar PSSI.</DialogDescription></DialogHeader>
          {wizardStep === 1 && <div className="space-y-4"><div><label className="text-xs font-bold uppercase text-muted-foreground">Nama Resmi Turnamen</label><Input value={newTourney.title} onChange={(event) => setNewTourney((current) => ({ ...current, title: event.target.value }))} className="mt-1" /></div><div className="grid grid-cols-2 gap-3"><div><label className="text-xs font-bold uppercase text-muted-foreground">Tingkatan Rekomendasi</label><Select value={newTourney.level} onValueChange={(value) => setNewTourney((current) => ({ ...current, level: value }))}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Rekomendasi Asprov PSSI Jawa Barat">Asprov PSSI Jawa Barat</SelectItem><SelectItem value="Rekomendasi Askab/Askot PSSI">Askab / Askot PSSI</SelectItem><SelectItem value="Penyelenggaraan Mandiri SSB">Mandiri Afiliasi APSSI</SelectItem></SelectContent></Select></div><div><label className="text-xs font-bold uppercase text-muted-foreground">Kelompok Usia</label><Select value={newTourney.category} onValueChange={(value) => setNewTourney((current) => ({ ...current, category: value }))}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="KU-10">KU-10 7v7</SelectItem><SelectItem value="KU-11">KU-11 7v7</SelectItem><SelectItem value="KU-12">KU-12 9v9</SelectItem><SelectItem value="KU-13">KU-13 9v9</SelectItem><SelectItem value="KU-14">KU-14 11v11</SelectItem><SelectItem value="KU-15">KU-15 11v11</SelectItem><SelectItem value="KU-16">KU-16 11v11</SelectItem><SelectItem value="KU-17">KU-17 11v11</SelectItem></SelectContent></Select></div></div></div>}
          {wizardStep === 2 && <div className="space-y-4"><div><label className="text-xs font-bold uppercase text-muted-foreground">Format Turnamen</label><Select value={newTourney.format} onValueChange={(value) => setNewTourney((current) => ({ ...current, format: value }))}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Fase Grup (4 Grup) + Babak Gugur 8 Besar">Fase Grup + Babak Gugur</SelectItem><SelectItem value="Fase Grup (6 Grup) + 16 Besar">Fase Grup + 16 Besar</SelectItem><SelectItem value="Sistem Setengah Kompetisi (Single Round Robin)">Liga Penuh</SelectItem></SelectContent></Select></div><div><label className="text-xs font-bold uppercase text-muted-foreground">Jumlah Tim</label><Input value={newTourney.teamCount} onChange={(event) => setNewTourney((current) => ({ ...current, teamCount: event.target.value }))} /></div></div>}
          {wizardStep === 3 && <div className="space-y-4"><div className="grid grid-cols-2 gap-3"><div><label className="text-xs font-bold uppercase text-muted-foreground">Durasi Babak</label><Input type="number" value={newTourney.halfDuration} onChange={(event) => setNewTourney((current) => ({ ...current, halfDuration: Number(event.target.value) }))} /><p className="mt-1 text-[11px] text-muted-foreground">Standar KU-15: 2 x 35 menit</p></div><div><label className="text-xs font-bold uppercase text-muted-foreground">Ukuran Bola</label><Select value={newTourney.ballSize} onValueChange={(value) => setNewTourney((current) => ({ ...current, ballSize: value }))}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Ukuran No. 4">No. 4: KU-10 s.d KU-12</SelectItem><SelectItem value="Ukuran No. 5">No. 5: KU-14 s.d KU-17</SelectItem></SelectContent></Select></div></div><div><label className="text-xs font-bold uppercase text-muted-foreground">Aturan Pergantian</label><Input value={newTourney.subRule} onChange={(event) => setNewTourney((current) => ({ ...current, subRule: event.target.value }))} /></div></div>}
          {wizardStep === 4 && <div className="space-y-4"><div className="grid grid-cols-2 gap-3"><div><label className="text-xs font-bold uppercase text-muted-foreground">Stadion Utama</label><Input value={newTourney.venuePrimary} onChange={(event) => setNewTourney((current) => ({ ...current, venuePrimary: event.target.value }))} /></div><div><label className="text-xs font-bold uppercase text-muted-foreground">Lapangan Cadangan</label><Input value={newTourney.venueSecondary} onChange={(event) => setNewTourney((current) => ({ ...current, venueSecondary: event.target.value }))} /></div></div><div className="grid grid-cols-2 gap-3"><div><label className="text-xs font-bold uppercase text-muted-foreground">Tanggal Mulai</label><Input type="date" value={newTourney.startDate} onChange={(event) => setNewTourney((current) => ({ ...current, startDate: event.target.value }))} /></div><div><label className="text-xs font-bold uppercase text-muted-foreground">Tanggal Selesai</label><Input type="date" value={newTourney.endDate} onChange={(event) => setNewTourney((current) => ({ ...current, endDate: event.target.value }))} /></div></div><div className="grid grid-cols-2 gap-3"><div><label className="text-xs font-bold uppercase text-muted-foreground">Batas Pendaftaran</label><Input type="date" value={newTourney.registrationCloseAt} onChange={(event) => setNewTourney((current) => ({ ...current, registrationCloseAt: event.target.value }))} /></div><div><label className="text-xs font-bold uppercase text-muted-foreground">Biaya Pendaftaran</label><Input value={newTourney.registrationFee} onChange={(event) => setNewTourney((current) => ({ ...current, registrationFee: event.target.value }))} /></div></div></div>}
          <DialogFooter className="sm:justify-between">
            {wizardStep > 1 ? <Button variant="outline" onClick={() => setWizardStep((current) => current - 1)}>Kembali</Button> : <div />}
            {wizardStep < 4 ? <Button onClick={() => setWizardStep((current) => current + 1)}>Lanjut ke Langkah {wizardStep + 1}</Button> : <Button disabled>Publikasi Database Belum Tersedia</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(assigningMatch)} onOpenChange={(open) => { if (!open) setAssigningMatch(null); }}>
        <DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>Tugaskan Perangkat Laga</DialogTitle><DialogDescription>{assigningMatch?.matchTitle}</DialogDescription></DialogHeader><div className="space-y-3"><div><label className="text-xs font-bold uppercase text-muted-foreground">Wasit Utama</label><Select value={selectedReferee} onValueChange={setSelectedReferee}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Hendra Wijaya">Hendra Wijaya — C1 Nasional</SelectItem><SelectItem value="Fajar Nugraha">Fajar Nugraha — C2 Daerah</SelectItem><SelectItem value="Budi Haryanto">Budi Haryanto — C1 Nasional</SelectItem><SelectItem value="Agus Setiawan">Agus Setiawan — C2 Daerah</SelectItem></SelectContent></Select></div><div><label className="text-xs font-bold uppercase text-muted-foreground">Asisten Wasit 1</label><Select value={selectedAssistant1} onValueChange={setSelectedAssistant1}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Budi Santoso (C2 Daerah)">Budi Santoso — C2 Daerah</SelectItem><SelectItem value="Dedi Kurnia (C2)">Dedi Kurnia — C2</SelectItem><SelectItem value="Slamet Riyadi (C2)">Slamet Riyadi — C2</SelectItem></SelectContent></Select></div><div><label className="text-xs font-bold uppercase text-muted-foreground">Asisten Wasit 2</label><Select value={selectedAssistant2} onValueChange={setSelectedAssistant2}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Agus Pratama (C2 Daerah)">Agus Pratama — C2 Daerah</SelectItem><SelectItem value="Irfan Hakim (C3)">Irfan Hakim — C3</SelectItem><SelectItem value="Yayan Sofyan (C2)">Yayan Sofyan — C2</SelectItem></SelectContent></Select></div><div><label className="text-xs font-bold uppercase text-muted-foreground">Wasit Keempat</label><Select value={selectedFourthOfficial} onValueChange={setSelectedFourthOfficial}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Rudi Hermawan (C3)">Rudi Hermawan — C3</SelectItem><SelectItem value="Rian Permana (C3)">Rian Permana — C3</SelectItem><SelectItem value="Menunggu Penunjukan">Menunggu Penunjukan</SelectItem></SelectContent></Select></div><div><label className="text-xs font-bold uppercase text-muted-foreground">Match Commissioner</label><Select value={selectedMatchComm} onValueChange={setSelectedMatchComm}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Asep Saepudin (PSSI Jabar)">Asep Saepudin — PSSI Jabar</SelectItem><SelectItem value="Rina Puspita (PSSI)">Rina Puspita — PSSI</SelectItem></SelectContent></Select></div></div><DialogFooter><Button variant="outline" onClick={() => setAssigningMatch(null)}>Batal</Button><Button onClick={handleUpdateAssignment}>Simpan Penugasan</Button></DialogFooter></DialogContent>
      </Dialog>

      <Dialog open={Boolean(inspectingPlayer)} onOpenChange={(open) => { if (!open) setInspectingPlayer(null); }}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader><DialogTitle>Inspeksi Dokumen Tripartit Kelayakan Usia</DialogTitle><DialogDescription>Bandingkan Dukcapil, Dapodik Kemendikbud, dan Akta Kelahiran.</DialogDescription></DialogHeader>
          {inspectingPlayer && (
            <>
              <div className="grid gap-2 rounded-lg border bg-secondary/30 p-4 text-sm sm:grid-cols-2"><div><span className="text-muted-foreground">Nama Pemain</span><div className="font-semibold">{inspectingPlayer.name}</div></div><div><span className="text-muted-foreground">SSB Asal</span><div className="font-semibold">{inspectingPlayer.club}</div></div><div><span className="text-muted-foreground">NIK Kependudukan</span><div className="font-semibold">3273 1508 1100 {inspectingPlayer.id.slice(-4)}</div></div><div><span className="text-muted-foreground">Tanggal Lahir Terdaftar</span><div className="font-semibold">15 Agustus 2011 (KU-15)</div></div></div>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <section className="rounded-lg border bg-card p-4"><h3 className="text-sm font-bold">1. Dokumen Akta Kelahiran & Kartu Keluarga</h3><dl className="mt-3 space-y-2 text-sm"><div className="flex justify-between"><dt className="text-muted-foreground">Nomor Akta</dt><dd className="font-semibold">3273-LT-15082011-0021</dd></div><div className="flex justify-between"><dt className="text-muted-foreground">Tanggal Lahir</dt><dd className="font-semibold">15 Agustus 2011</dd></div><div className="flex justify-between"><dt className="text-muted-foreground">Nama Wali</dt><dd className="font-semibold">Bambang Pratama</dd></div></dl><div className="mt-4 flex min-h-12 items-center justify-center rounded-md border border-dashed bg-secondary/50 text-xs text-muted-foreground">Stempel Catatan Sipil · Terverifikasi</div></section>
                <section className="rounded-lg border bg-card p-4"><h3 className="text-sm font-bold">2. Sinkronisasi Dapodik & Dukcapil</h3><dl className="mt-3 space-y-2 text-sm"><div className="flex justify-between"><dt className="text-muted-foreground">Nomor NISN</dt><dd className="font-semibold">0115829102</dd></div><div className="flex justify-between"><dt className="text-muted-foreground">Tanggal Lahir Dapodik</dt><dd className="font-semibold">{ageDiscrepancy ? "15 Agustus 2009 (Selisih 2 Tahun)" : "15 Agustus 2011"}</dd></div><div className="flex justify-between"><dt className="text-muted-foreground">Sekolah</dt><dd className="font-semibold">SMPN 2 Bandung</dd></div></dl><label className="mt-4 flex items-center gap-2 text-xs"><input type="checkbox" checked={ageDiscrepancy} onChange={(event) => setAgeDiscrepancy(event.target.checked)} className="size-4 accent-primary" />Simulasikan selisih usia Dapodik</label></section>
              </div>
              <div className={cn("mt-4 rounded-lg border p-3 text-sm", ageDiscrepancy ? "border-destructive bg-destructive/10 text-destructive" : "border-success/30 bg-success/10 text-success")}>{ageDiscrepancy ? "Peringatan diskrepansi umur: tahun lahir Dapodik tidak identik dengan Akta. Indikasi manipulasi usia terdeteksi." : "Data tripartit identik: Akta, NIK, dan NISN cocok. Tidak ditemukan indikasi manipulasi usia."}</div>
              {investigationNotes[inspectingPlayer.id] && <p className="mt-3 rounded-md bg-destructive/10 p-3 text-sm text-destructive">Catatan investigasi: {investigationNotes[inspectingPlayer.id]}</p>}
              <DialogFooter className="sm:justify-between"><Button variant="outline" onClick={() => decide(inspectingPlayer.id, "rejected", inspectingPlayer.name)} className="border-destructive text-destructive">Tolak & Laporkan ke Komdis</Button><div className="flex gap-2"><Button variant="outline" onClick={() => decide(inspectingPlayer.id, "revision", inspectingPlayer.name)}>Minta Dokumen Fisik</Button><Button disabled={ageDiscrepancy} onClick={() => decide(inspectingPlayer.id, "verified", inspectingPlayer.name)}>Loloskan Berkas</Button></div></DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

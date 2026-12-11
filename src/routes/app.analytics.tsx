import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Activity, AlertTriangle, BarChart3, Bot, BrainCircuit, CheckCircle2, Download, Eye, FileSpreadsheet, FileText, Flame, HeartPulse, Lock, RefreshCw, Scale, ShieldCheck, Sparkles, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel, Stat } from "@/components/boladid/ui-bits";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fetchPlayerDashboardData, fetchAnalyticsWorkspaceData, type AnalyticsPlayerItem } from "@/lib/data-adapter";
import { useRole } from "@/components/boladid/role-context";

export const Route = createFileRoute("/app/analytics")({
  head: () => ({
    meta: [
      { title: "Ruang Kerja Analitik & Filanesia AI - A-PSSI BoladID" },
      { name: "description", content: "Komparasi pemain, prediksi PHV, rekomendasi drill Filanesia AI, dan ekspor laporan agregat." },
      { property: "og:title", content: "Ruang Kerja Analitik & Filanesia AI - A-PSSI BoladID" },
      { property: "og:description", content: "Komparasi pemain, prediksi PHV, rekomendasi drill Filanesia AI, dan ekspor laporan agregat." }, { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AnalyticsWorkspacePage,
});

interface PlayerProfile {
  id: string;
  name: string;
  footballId: string;
  age: number;
  dob: string;
  club: string;
  category: string;
  position: string;
  dominantFoot: string;
  minutesPlayed: number;
  matches: number;
  goals: number;
  assists: number;
  passAccuracy: number;
  interceptions: number;
  yellowCards: number;
  redCards: number;
  filanesiaScore: number;
  pillars: { teknik: number; taktik: number; fisik: number; mental: number; sosial: number };
  standingHeightCm: number;
  sittingHeightCm: number;
  weightKg: number;
  maturityOffsetYears: number;
  phvStatus: "pre" | "peak" | "post";
}

const PLAYERS: PlayerProfile[] = [
  { id: "P-01", name: "Rizky Pratama", footballId: "BID-3273-0815-2011", age: 14.8, dob: "15 Agustus 2011", club: "SSB Garuda Muda Bandung", category: "KU-15 Grassroots/Youth", position: "Gelandang Serang (GS)", dominantFoot: "Kanan", minutesPlayed: 1050, matches: 14, goals: 9, assists: 6, passAccuracy: 84, interceptions: 28, yellowCards: 1, redCards: 0, filanesiaScore: 76.2, pillars: { teknik: 80, taktik: 78, fisik: 72, mental: 75, sosial: 82 }, standingHeightCm: 164, sittingHeightCm: 84, weightKg: 52, maturityOffsetYears: -0.4, phvStatus: "peak" },
  { id: "P-02", name: "Bagas Wicaksono", footballId: "BID-3273-1022-2011", age: 14.6, dob: "22 Oktober 2011", club: "SSB Garuda Muda Bandung", category: "KU-15 Grassroots/Youth", position: "Penyerang Tengah (PB)", dominantFoot: "Kanan", minutesPlayed: 890, matches: 12, goals: 12, assists: 2, passAccuracy: 68, interceptions: 14, yellowCards: 2, redCards: 0, filanesiaScore: 71.8, pillars: { teknik: 74, taktik: 66, fisik: 84, mental: 70, sosial: 76 }, standingHeightCm: 171, sittingHeightCm: 87, weightKg: 61, maturityOffsetYears: 0.6, phvStatus: "post" },
  { id: "P-03", name: "Fajar Nugraha", footballId: "BID-3273-0304-2011", age: 14.9, dob: "04 Maret 2011", club: "SSB Garuda Muda Bandung", category: "KU-15 Grassroots/Youth", position: "Bek Tengah (PJ)", dominantFoot: "Kiri", minutesPlayed: 1120, matches: 14, goals: 1, assists: 3, passAccuracy: 88, interceptions: 46, yellowCards: 0, redCards: 0, filanesiaScore: 78.4, pillars: { teknik: 76, taktik: 84, fisik: 80, mental: 82, sosial: 85 }, standingHeightCm: 168, sittingHeightCm: 85, weightKg: 58, maturityOffsetYears: 0.1, phvStatus: "peak" },
];

function DualFilanesiaRadar({ playerA, playerB }: { playerA: PlayerProfile; playerB: PlayerProfile }) {
  const size = 320;
  const center = size / 2;
  const radius = 105;
  const categories = [
    { key: "teknik", label: "Teknik" },
    { key: "taktik", label: "Taktik" },
    { key: "fisik", label: "Fisik" },
    { key: "mental", label: "Mental" },
    { key: "sosial", label: "Sosial" },
  ] as const;

  const coordinates = (index: number, value: number) => {
    const angle = (Math.PI * 2 / categories.length) * index - Math.PI / 2;
    const distance = (value / 100) * radius;
    return { x: center + distance * Math.cos(angle), y: center + distance * Math.sin(angle) };
  };
  const polygon = (player: PlayerProfile) => categories.map((category, index) => { const point = coordinates(index, player.pillars[category.key]); return `${point.x},${point.y}`; }).join(" ");

  return <div className="flex flex-col items-center"><svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="max-w-full overflow-visible" role="img" aria-label={`Radar komparasi ${playerA.name} dan ${playerB.name}`}>
    {[20, 40, 60, 80, 100].map((ring) => <polygon key={ring} points={categories.map((_, index) => { const point = coordinates(index, ring); return `${point.x},${point.y}`; }).join(" ")} fill="none" stroke="currentColor" strokeDasharray={ring === 100 ? "none" : "2 2"} className="text-muted/30" />)}
    {categories.map((_, index) => { const point = coordinates(index, 100); return <line key={index} x1={center} y1={center} x2={point.x} y2={point.y} stroke="currentColor" className="text-muted/40" />; })}
    <polygon points={polygon(playerA)} fill="hsl(var(--primary) / 0.3)" stroke="hsl(var(--primary))" strokeWidth="2.5" />
    <polygon points={polygon(playerB)} fill="rgba(234, 179, 8, 0.28)" stroke="#eab308" strokeWidth="2.5" strokeDasharray="4 2" />
    {categories.map((category, index) => { const pointA = coordinates(index, playerA.pillars[category.key]); const pointB = coordinates(index, playerB.pillars[category.key]); return <g key={category.key}><circle cx={pointA.x} cy={pointA.y} r="4" fill="hsl(var(--primary))" /><circle cx={pointB.x} cy={pointB.y} r="4" fill="#eab308" /></g>; })}
    {categories.map((category, index) => { const point = coordinates(index, 122); return <text key={category.key} x={point.x} y={point.y} fontSize="11" fontWeight="600" textAnchor="middle" dominantBaseline="middle" className="fill-foreground">{category.label}</text>; })}
  </svg><div className="mt-4 flex flex-wrap items-center justify-center gap-6 text-xs"><div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-primary" /><strong>{playerA.name}</strong><span className="text-muted-foreground">({playerA.filanesiaScore})</span></div><div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-amber-500" /><strong>{playerB.name}</strong><span className="text-muted-foreground">({playerB.filanesiaScore})</span></div></div></div>;
}

function PHVCurve({ player }: { player: PlayerProfile }) {
  const width = 560;
  const height = 180;
  const paddingX = 40;
  const paddingY = 30;
  const age = Math.max(8, Math.min(18, player.age));
  const playerX = paddingX + ((age - 8) / 10) * (width - 2 * paddingX);
  const velocity = (value: number) => 5 + 4.8 * Math.exp(-Math.pow(value - 13.8, 2) / (2 * Math.pow(1.2, 2)));
  const playerVelocity = velocity(player.age);
  const playerY = height - paddingY - ((playerVelocity - 4) / 6.5) * (height - 2 * paddingY);
  const points: string[] = [];
  for (let value = 8; value <= 18; value += 0.25) {
    const x = paddingX + ((value - 8) / 10) * (width - 2 * paddingX);
    const y = height - paddingY - ((velocity(value) - 4) / 6.5) * (height - 2 * paddingY);
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }

  return <div className="space-y-3"><div className="overflow-x-auto"><svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[500px]" role="img" aria-label={`Kurva PHV ${player.name}`}><rect x={paddingX} y={paddingY} width={(width - 2 * paddingX) * 0.45} height={height - 2 * paddingY} fill="hsl(var(--muted) / 0.15)" /><rect x={paddingX + (width - 2 * paddingX) * 0.45} y={paddingY} width={(width - 2 * paddingX) * 0.25} height={height - 2 * paddingY} fill="rgba(239, 68, 68, 0.08)" /><rect x={paddingX + (width - 2 * paddingX) * 0.7} y={paddingY} width={(width - 2 * paddingX) * 0.3} height={height - 2 * paddingY} fill="hsl(var(--muted) / 0.15)" /><path d={`M ${points.join(" L ")}`} fill="none" stroke="hsl(var(--primary))" strokeWidth="2.5" /><circle cx={playerX} cy={playerY} r="6" fill="#ef4444" /><circle cx={playerX} cy={playerY} r="10" fill="none" stroke="#ef4444" strokeWidth="1.5" /><text x={paddingX + (width - 2 * paddingX) * 0.58} y={paddingY - 6} fontSize="10" textAnchor="middle" className="fill-destructive font-semibold">Puncak Lonjakan (Peak PHV 13.8 Thn)</text><text x={paddingX} y={height - 10} fontSize="10" className="fill-muted-foreground">KU-8 (Adaptasi)</text><text x={paddingX + (width - 2 * paddingX) * 0.55} y={height - 10} fontSize="10" textAnchor="middle" className="fill-muted-foreground">KU-14 (Lonjakan Kritis)</text><text x={width - paddingX} y={height - 10} fontSize="10" textAnchor="end" className="fill-muted-foreground">KU-18 (Konsolidasi)</text></svg></div><div className="grid gap-2 text-xs sm:grid-cols-3"><div className="rounded-lg border p-2.5"><div className="font-medium text-muted-foreground">Status kematangan</div><div className="mt-1 flex items-center gap-1.5 font-bold">{player.phvStatus === "peak" ? <><Flame className="h-4 w-4 text-destructive" /><span className="text-destructive">Fase Lonjakan Cepat</span></> : player.phvStatus === "pre" ? <><Activity className="h-4 w-4 text-primary" />Pra-Lonjakan</> : <><CheckCircle2 className="h-4 w-4 text-emerald-600" />Pasca-Lonjakan</>}</div></div><div className="rounded-lg border p-2.5"><div className="font-medium text-muted-foreground">Maturity offset</div><div className="mt-1 font-bold">{player.maturityOffsetYears > 0 ? `+${player.maturityOffsetYears}` : player.maturityOffsetYears} Tahun</div></div><div className="rounded-lg border p-2.5"><div className="font-medium text-muted-foreground">Tinggi duduk / berdiri</div><div className="mt-1 font-bold">{player.sittingHeightCm} / {player.standingHeightCm} cm</div></div></div></div>;
}

export function AnalyticsWorkspacePage() {
  const { role } = useRole();
  const [playerAId, setPlayerAId] = useState("P-01");
  const [playerBId, setPlayerBId] = useState("P-02");
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiInsight, setAiInsight] = useState("");
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [exportFormat, setExportFormat] = useState<"csv" | "pdf">("pdf");
  const [exportScope, setExportScope] = useState("squad");
  const [isExporting, setIsExporting] = useState(false);
  const [players, setPlayers] = useState<PlayerProfile[]>(PLAYERS);
  const [filanesiaHistory, setFilanesiaHistory] = useState<Array<{ quarter: string; teknik: number; taktik: number; fisik: number; mental: number; sosial: number; created_at: string }>>([]);
  const [isLiveCloud, setIsLiveCloud] = useState(false);
  const [regionalMetrics, setRegionalMetrics] = useState<{ totalAssessed: number; avgFilanesiaScore: number; dpdCount: number; topPillars: { teknik: number; taktik: number; fisik: number; mental: number; sosial: number } } | null>(null);

  useEffect(() => {
    void fetchAnalyticsWorkspaceData().then((analytics) => {
      if (analytics.hasCloudData) {
        setPlayers(analytics.players as AnalyticsPlayerItem[]);
        setRegionalMetrics(analytics.regionalMetrics ?? null);
        setIsLiveCloud(true);
      }
    }).catch(() => {
      setPlayers(PLAYERS);
      setIsLiveCloud(false);
    });

    void fetchPlayerDashboardData().then((workspace) => {
      if (!workspace.assessments.length) return;
      setFilanesiaHistory(workspace.assessments);
      const latest = workspace.assessments[0]!;
      setPlayers((current) => current.map((player, index) => index === 0 ? {
        ...player,
        pillars: {
          teknik: latest.teknik,
          taktik: latest.taktik,
          fisik: latest.fisik,
          mental: latest.mental,
          sosial: latest.sosial,
        },
        filanesiaScore: Number(((latest.teknik + latest.taktik + latest.fisik + latest.mental + latest.sosial) / 5).toFixed(1)),
      } : player));
    }).catch(() => {
      setPlayers(PLAYERS);
    });
  }, []);

  const playerA = players.find((player) => player.id === playerAId) ?? players[0]!;
  const playerB = players.find((player) => player.id === playerBId) ?? players[1]!;

  const generateInsight = () => {
    setIsAiLoading(true);
    setTimeout(() => {
      setIsAiLoading(false);
      setAiInsight(`Analisis Filanesia AI untuk ${playerA.name}\n\n1. Diagnosis taktis: skor taktik 78 menunjukkan perlu peningkatan orientasi tubuh dan recovery posisi setelah turnover.\n2. Faktor PHV: atlet berada pada fase peak, dengan offset ${playerA.maturityOffsetYears} tahun. Batasi sprint berulang dan beban benturan tinggi.\n3. Sesi 90 menit: 15 menit rondo orientasi; 25 menit position play counter-press 5 detik; 35 menit game situasional 7v7; 15 menit cool-down statokinesik.`);
      toast.success("Rekomendasi Filanesia AI berhasil digenerate.");
    }, 1200);
  };

  const exportReport = () => {
    setIsExporting(true);
    setTimeout(() => {
      setIsExporting(false);
      if (exportFormat === "csv") {
        const csv = "ID,Nama,FootballID,Posisi,Menit,Gol,Assist,AkurasiUmpan,SkorFilanesia,StatusPHV\n" + players.map((player) => `${player.id},"${player.name}","${player.footballId}","${player.position}",${player.minutesPlayed},${player.goals},${player.assists},${player.passAccuracy}%,${player.filanesiaScore},"${player.phvStatus}"`).join("\n");
        const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = `REKAP_ANALITIK_FILANESIA_${exportScope.toUpperCase()}_2026.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        toast.success("File CSV analitik performa berhasil diunduh.");
      } else {
        toast.success("Dokumen PDF Rapor Analitik Filanesia siap dicetak.");
        window.print();
      }
    }, 1000);
  };

  const analyticsHeader = role === "coach"
    ? { title: "Analitik Performa & Bio-Banding Skuad", subtitle: "Komparasi pemain, pemantauan pertumbuhan PHV, dan rekomendasi drill berbasis kurikulum PSSI." }
    : role === "academy"
      ? { title: "Pusat Analitik & Akreditasi Filanesia SSB", subtitle: "Pemantauan pertumbuhan, performa, dan kesesuaian kurikulum pembinaan SSB." }
      : role === "scout"
        ? { title: "Radar Filanesia & Komparator Bakat", subtitle: "Komparasi bakat, pemantauan kematangan, dan rekomendasi watchlist scouting." }
        : role === "apssi"
          ? { title: "Benchmarking Nasional 38 DPD & Standarisasi Filanesia", subtitle: "Perbandingan agregat standar pembinaan pelatih dan atlet di seluruh DPD APSSI." }
          : role === "pssi"
            ? { title: "Peta Pembinaan Wilayah & Pemantauan Atlet Asprov", subtitle: "Pemantauan perkembangan atlet, PHV, dan kesenjangan pembinaan lintas wilayah Asprov." }
            : { title: "Ruang Kerja Analitik & Filanesia AI", subtitle: "Komparasi pemain, pemantauan pertumbuhan PHV, dan rekomendasi drill berbasis kurikulum PSSI." };

  return <div className="space-y-6">
    <PageHeader title={analyticsHeader.title} subtitle={analyticsHeader.subtitle} actions={<div className="flex flex-wrap gap-2">{isLiveCloud && <Badge variant="outline" className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700">Data Live Cloud</Badge>}<Button variant="outline" size="sm" onClick={() => setShowPrivacy(true)} className="gap-1.5 border-primary/30"><ShieldCheck className="h-4 w-4 text-primary" />Kepatuhan Data AI</Button><Badge variant="outline" className="gap-1 border-primary/20 bg-primary/10 text-primary"><BrainCircuit className="h-3.5 w-3.5" />Filanesia AI v2.4</Badge></div>} />

    {(role === "apssi" || role === "pssi") && regionalMetrics && (
      <Panel title="Ringkasan Agregat Nasional" subtitle="Rata-rata pencapaian Filanesia dan distribusi lima pilar pembinaan.">
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Rata-rata Skor Filanesia" value={regionalMetrics.avgFilanesiaScore.toFixed(1)} hint={`${regionalMetrics.dpdCount} DPD terdaftar`} />
          <Stat label="Pemain Terasesmen" value={regionalMetrics.totalAssessed.toString()} hint="Assessment terbaru cloud" />
          <Stat label="Pilar Terkuat" value="Sosial" hint={`${regionalMetrics.topPillars.sosial.toFixed(1)} rata-rata nasional`} />
        </div>
        <div className="mt-4 grid grid-cols-5 gap-2 text-center text-xs">{Object.entries(regionalMetrics.topPillars).map(([pillar, score]) => <div key={pillar} className="rounded-md border p-2"><div className="capitalize text-muted-foreground">{pillar}</div><strong>{Number(score).toFixed(1)}</strong></div>)}</div>
      </Panel>
    )}

    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4"><Stat label="Indeks Filanesia Agregat" value="75.5" hint="Rata-rata KU-15 Jawa Barat · +3.4%" /><Stat label="Atlet Terpantau PHV" value="1.420" hint="KU-12 hingga KU-15" /><Stat label="Mitigasi Overuse Sendi" value="98.2%" hint="Kepatuhan batas menit main" /><Stat label="Akurasi Rekomendasi AI" value="94.6%" hint="Diverifikasi Instruktur APSSI" /></div>

    {filanesiaHistory.length > 0 && <Panel title="Riwayat Evaluasi Filanesia" subtitle="Seluruh kuartal assessment pemain yang terautentikasi."><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{filanesiaHistory.map((row) => <div key={row.created_at} className="rounded-lg border p-3 text-xs"><div className="font-semibold">{row.quarter}</div><div className="mt-1 text-muted-foreground">T {row.teknik} · K {row.taktik} · F {row.fisik} · M {row.mental} · S {row.sosial}</div></div>)}</div></Panel>}

    <Tabs defaultValue="comparator" className="space-y-6"><TabsList className="grid h-auto w-full grid-cols-2 lg:grid-cols-4"><TabsTrigger value="comparator" className="gap-2"><Scale className="h-4 w-4" />Head-to-Head</TabsTrigger><TabsTrigger value="phv" className="gap-2"><HeartPulse className="h-4 w-4" />Kurva PHV</TabsTrigger><TabsTrigger value="ai" className="gap-2"><Bot className="h-4 w-4" />Asisten AI</TabsTrigger><TabsTrigger value="export" className="gap-2"><Download className="h-4 w-4" />Ekspor Laporan</TabsTrigger></TabsList>

      <TabsContent value="comparator" className="space-y-6"><div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]"><Panel title="Radar 5 Pilar Filanesia" subtitle="Komparasi teknik, taktik, fisik, mental, dan sosial."><div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/40 p-3"><div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-primary" /><span className="text-xs text-muted-foreground">Pemain A</span><Select value={playerAId} onValueChange={setPlayerAId}><SelectTrigger className="h-8 w-44 text-xs"><SelectValue /></SelectTrigger><SelectContent>{players.map((player) => <SelectItem key={player.id} value={player.id} disabled={player.id === playerBId}>{player.name}</SelectItem>)}</SelectContent></Select></div><div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" /><span className="text-xs text-muted-foreground">Pemain B</span><Select value={playerBId} onValueChange={setPlayerBId}><SelectTrigger className="h-8 w-44 text-xs"><SelectValue /></SelectTrigger><SelectContent>{players.map((player) => <SelectItem key={player.id} value={player.id} disabled={player.id === playerAId}>{player.name}</SelectItem>)}</SelectContent></Select></div></div><DualFilanesiaRadar playerA={playerA} playerB={playerB} /><p className="mt-6 border-t pt-4 text-xs text-muted-foreground">Pilar Filanesia mencakup penguasaan bola, pengambilan keputusan, kebugaran spesifik, resiliensi kompetitif, serta fairplay dan sosial.</p></Panel>
        <Panel title="Matriks Statistik Head-to-Head" subtitle="Data BAP wasit dan catatan turnamen terafiliasi PSSI."><div className="grid grid-cols-2 gap-2 text-xs"><div className="rounded-lg border border-primary/30 bg-primary/5 p-3"><div className="font-bold text-primary">{playerA.name}</div><div className="text-muted-foreground">{playerA.position}</div><div className="mt-1 font-mono text-[11px]">{playerA.footballId}</div><div className="mt-2 text-lg font-bold">{playerA.filanesiaScore}</div></div><div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3"><div className="font-bold text-amber-600">{playerB.name}</div><div className="text-muted-foreground">{playerB.position}</div><div className="mt-1 font-mono text-[11px]">{playerB.footballId}</div><div className="mt-2 text-lg font-bold">{playerB.filanesiaScore}</div></div></div><div className="mt-4 rounded-lg border"><Table className="text-xs"><TableHeader><TableRow><TableHead>Parameter</TableHead><TableHead className="text-right text-primary">{playerA.name.split(" ")[0]}</TableHead><TableHead className="text-right text-amber-600">{playerB.name.split(" ")[0]}</TableHead><TableHead className="text-right">Delta</TableHead></TableRow></TableHeader><TableBody><TableRow><TableCell>Menit bermain</TableCell><TableCell className="text-right font-mono">{playerA.minutesPlayed}'</TableCell><TableCell className="text-right font-mono">{playerB.minutesPlayed}'</TableCell><TableCell className="text-right font-mono">{playerA.minutesPlayed - playerB.minutesPlayed >= 0 ? "+" : ""}{playerA.minutesPlayed - playerB.minutesPlayed}'</TableCell></TableRow><TableRow><TableCell>Gol / laga</TableCell><TableCell className="text-right font-mono">{playerA.goals} ({playerA.matches})</TableCell><TableCell className="text-right font-mono">{playerB.goals} ({playerB.matches})</TableCell><TableCell className="text-right font-mono">{playerA.goals - playerB.goals >= 0 ? "+" : ""}{playerA.goals - playerB.goals}</TableCell></TableRow><TableRow><TableCell>Assist resmi</TableCell><TableCell className="text-right font-mono">{playerA.assists}</TableCell><TableCell className="text-right font-mono">{playerB.assists}</TableCell><TableCell className="text-right font-mono">{playerA.assists - playerB.assists >= 0 ? "+" : ""}{playerA.assists - playerB.assists}</TableCell></TableRow><TableRow><TableCell>Akurasi umpan</TableCell><TableCell className="text-right font-mono">{playerA.passAccuracy}%</TableCell><TableCell className="text-right font-mono">{playerB.passAccuracy}%</TableCell><TableCell className="text-right font-mono">{playerA.passAccuracy - playerB.passAccuracy >= 0 ? "+" : ""}{playerA.passAccuracy - playerB.passAccuracy}%</TableCell></TableRow><TableRow><TableCell>Intersep</TableCell><TableCell className="text-right font-mono">{playerA.interceptions}</TableCell><TableCell className="text-right font-mono">{playerB.interceptions}</TableCell><TableCell className="text-right font-mono">{playerA.interceptions - playerB.interceptions >= 0 ? "+" : ""}{playerA.interceptions - playerB.interceptions}</TableCell></TableRow><TableRow><TableCell>Disiplin</TableCell><TableCell className="text-right font-mono">{playerA.yellowCards}/{playerA.redCards}</TableCell><TableCell className="text-right font-mono">{playerB.yellowCards}/{playerB.redCards}</TableCell><TableCell className="text-right text-emerald-600">Fairplay OK</TableCell></TableRow></TableBody></Table></div></Panel></div></TabsContent>

      <TabsContent value="phv" className="space-y-6"><div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]"><Panel title="Prediksi Lonjakan Pertumbuhan (PHV)" subtitle="Estimasi kematangan biologis untuk pencegahan cedera dan overuse sendi."><div className="mb-4 flex items-center justify-between gap-3"><span className="text-xs font-semibold text-muted-foreground">Profil atlet</span><Select value={playerAId} onValueChange={setPlayerAId}><SelectTrigger className="h-8 w-56 text-xs"><SelectValue /></SelectTrigger><SelectContent>{players.map((player) => <SelectItem key={player.id} value={player.id}>{player.name} ({player.age} thn)</SelectItem>)}</SelectContent></Select></div><PHVCurve player={playerA} /><div className="mt-6 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4"><div className="flex items-start gap-3"><AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" /><div className="space-y-1 text-xs"><div className="font-bold text-amber-800 dark:text-amber-300">Protokol safeguarding medan latihan</div><p className="text-amber-900/80 dark:text-amber-200/80">Batasi drill loncat dan plyometric intensitas tinggi pada permukaan keras. Batalkan latihan apabila muncul nyeri tuberositas tibia.</p></div></div></div></Panel><Panel title="Parameter Antropometri Atlet" subtitle="Data pengukuran fisik berkala."><div className="space-y-4 text-xs"><div className="space-y-1.5"><Label>Tinggi berdiri (cm)</Label><Input value={playerA.standingHeightCm} readOnly className="bg-muted/40 font-mono" /></div><div className="space-y-1.5"><Label>Tinggi duduk (cm)</Label><Input value={playerA.sittingHeightCm} readOnly className="bg-muted/40 font-mono" /></div><div className="space-y-1.5"><Label>Berat badan (kg)</Label><Input value={playerA.weightKg} readOnly className="bg-muted/40 font-mono" /></div><div className="space-y-1.5"><Label>Estimasi tinggi dewasa</Label><Input value="178.4 cm (±2.5 cm)" readOnly className="bg-muted/40 font-mono font-bold text-primary" /></div><Separator /><div className="rounded-lg bg-muted/50 p-3"><div className="flex items-center gap-1.5 font-semibold"><HeartPulse className="h-4 w-4 text-primary" />Beban latihan mingguan</div><div className="mt-2 space-y-1 text-muted-foreground"><div className="flex justify-between"><span>Latihan teknis</span><strong className="text-foreground">8 jam / pekan</strong></div><div className="flex justify-between"><span>Latihan beban</span><strong className="text-amber-600">Bodyweight & mobilitas</strong></div><div className="flex justify-between"><span>Pemulihan</span><strong className="text-foreground">48 jam pasca laga</strong></div></div></div></div></Panel></div></TabsContent>

      <TabsContent value="ai" className="space-y-6"><div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]"><Panel title="Konsol Rekomendasi Filanesia AI" subtitle="Asisten berdasarkan kurikulum sepakbola Indonesia." actions={<Button size="sm" onClick={generateInsight} disabled={isAiLoading} className="gap-2">{isAiLoading ? <><RefreshCw className="h-4 w-4 animate-spin" />Memproses...</> : <><Sparkles className="h-4 w-4" />Analisis dengan AI</>}</Button>}><div className="space-y-4"><div className="flex items-center gap-3 rounded-lg border bg-muted/20 p-3 text-xs"><Avatar className="h-9 w-9 border border-primary"><AvatarFallback className="bg-primary/10 font-bold text-primary">AI</AvatarFallback></Avatar><div><div className="font-semibold">Filanesia Intelligent Coach Assistant</div><div className="text-muted-foreground">Konteks: {playerA.name} · {playerA.position}</div></div></div>{aiInsight ? <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-xs leading-relaxed whitespace-pre-line">{aiInsight}</div> : <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-12 text-center text-muted-foreground"><Bot className="mb-2 h-10 w-10 text-muted-foreground/40" /><p className="text-sm font-semibold">Belum ada analisis AI</p><p className="mt-1 max-w-md text-xs">Generate tinjauan taktis dan drill remedial dari data kuartal pemain.</p></div>}</div></Panel><Panel title="Transparansi & Etika AI" subtitle="Tata kelola UU Perlindungan Data Pribadi."><div className="space-y-3 text-xs"><div className="flex gap-2.5 rounded-lg border p-3"><Lock className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><div><strong>Anonimisasi data anak</strong><p className="mt-0.5 text-muted-foreground">NIK, alamat, dan rekam medis tidak diproses oleh model AI.</p></div></div><div className="flex gap-2.5 rounded-lg border p-3"><BrainCircuit className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><div><strong>Model terkontrol</strong><p className="mt-0.5 text-muted-foreground">Data pembinaan tetap berada dalam yurisdiksi PSSI.</p></div></div><div className="flex gap-2.5 rounded-lg border p-3"><UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><div><strong>Keputusan akhir pelatih</strong><p className="mt-0.5 text-muted-foreground">Rekomendasi AI bersifat asistif dan tidak menggantikan penilaian manusia.</p></div></div><Button variant="outline" size="sm" className="w-full" onClick={() => setShowPrivacy(true)}>Lihat pernyataan kepatuhan</Button></div></Panel></div></TabsContent>

      <TabsContent value="export" className="space-y-6"><Panel title="Pusat Ekspor Laporan & Data Agregat" subtitle="Unduh rekap performa untuk evaluasi klub, wali murid, atau arsip Asprov."><div className="grid gap-6 md:grid-cols-2"><div className="space-y-4"><div className="space-y-2"><Label className="font-semibold">1. Format berkas</Label><div className="grid grid-cols-2 gap-3"><Card className={`cursor-pointer ${exportFormat === "pdf" ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:border-border"}`} onClick={() => setExportFormat("pdf")}><CardHeader className="p-3"><div className="flex items-center gap-2"><FileText className="h-5 w-5 text-primary" /><CardTitle className="text-sm">PDF resmi</CardTitle></div><CardDescription>Rapor Filanesia dengan stempel digital PSSI.</CardDescription></CardHeader></Card><Card className={`cursor-pointer ${exportFormat === "csv" ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:border-border"}`} onClick={() => setExportFormat("csv")}><CardHeader className="p-3"><div className="flex items-center gap-2"><FileSpreadsheet className="h-5 w-5 text-emerald-600" /><CardTitle className="text-sm">Dataset CSV</CardTitle></div><CardDescription>Tabel metrik untuk spreadsheet dan statistik.</CardDescription></CardHeader></Card></div></div><div className="space-y-2"><Label className="font-semibold">2. Cakupan data</Label><Select value={exportScope} onValueChange={setExportScope}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="individual">Individu ({playerA.name})</SelectItem><SelectItem value="squad">Skuad KU-15 (24 pemain)</SelectItem><SelectItem value="competition">Liga Grassroots Jabar U-15</SelectItem><SelectItem value="phv-medical">Laporan medis & PHV</SelectItem></SelectContent></Select></div><Button onClick={exportReport} disabled={isExporting} className="w-full gap-2">{isExporting ? <><RefreshCw className="h-4 w-4 animate-spin" />Menyiapkan berkas...</> : <><Download className="h-4 w-4" />Unduh laporan ({exportFormat.toUpperCase()})</>}</Button></div><div className="space-y-3 rounded-lg border bg-muted/30 p-4 text-xs"><div className="flex items-center justify-between border-b pb-2"><strong>Pratinjau struktur laporan</strong><Badge variant="outline">RESMI PSSI / APSSI</Badge></div><div className="space-y-1.5 font-mono text-[11px] text-muted-foreground"><div>Data: A-PSSI BoladID National Database</div><div>Jenis: Rapor Filanesia 5 Pilar & Indeks PHV</div><div>Tanggal: 10 Desember 2026</div><div>Verifikasi: Asprov Jawa Barat</div></div><div className="rounded border bg-background p-2.5 text-muted-foreground">Dokumen memuat data agregat performa pembinaan berstandar Filanesia dan tunduk pada perlindungan data anak.</div></div></div></Panel></TabsContent>
    </Tabs>

    <Dialog open={showPrivacy} onOpenChange={setShowPrivacy}><DialogContent className="max-w-md"><DialogHeader><DialogTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" />Kepatuhan Privasi Data AI</DialogTitle><DialogDescription>Kepatuhan pemrosesan kecerdasan buatan pada UU PDP dan safeguarding anak.</DialogDescription></DialogHeader><div className="space-y-3 py-2 text-xs text-muted-foreground"><p>A-PSSI BoladID memproses data anak sesuai <strong>UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi</strong>.</p><div className="space-y-2 rounded-lg border bg-muted/40 p-3"><div className="font-semibold text-foreground">Batasan pemrosesan</div><p>AI hanya membaca statistik olahraga, bukan NIK, biometrik wajah, atau rekam medis keluarga.</p><div className="mt-2 font-semibold text-foreground">Hak wali murid</div><p>Wali dapat mencabut persetujuan pemrosesan analitik melalui pengaturan akun tanpa mempengaruhi keanggotaan.</p></div></div><DialogFooter><Button onClick={() => setShowPrivacy(false)} className="w-full">Saya memahami pernyataan ini</Button></DialogFooter></DialogContent></Dialog>
  </div>;
}

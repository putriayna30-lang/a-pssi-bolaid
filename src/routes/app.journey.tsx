import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Activity, CheckCircle2, ChevronRight, Clock, FileCheck2, History, Info, Medal, MessageSquareQuote, PlayCircle, Plus, Target, Trophy, UserCheck, Video } from "lucide-react";
import { toast } from "sonner";
import { fetchPlayerFilanesiaAssessments } from "@/lib/data-adapter";

import { PageHeader, Panel, Stat } from "@/components/boladid/ui-bits";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  initialPlayerGoals,
  person,
  playerCoachNotesList,
  playerFilanesiaRadarData,
  playerMatchLogsData,
  playerQuarterlyTrends,
  playerTrophiesList,
  timeline,
  type FilanesiaAssessment,
  type FilanesiaPillar,
  type PlayerGoalItem,
  type PlayerMatchLog,
} from "@/lib/boladid-data";

export const Route = createFileRoute("/app/journey")({
  head: () => ({
    meta: [
      { title: "Pusat Perjalanan Pemain — A-PSSI BoladID" },
      { name: "description", content: "Rapor Filanesia 5 pilar, log pertandingan resmi, target pengembangan, dan lemari trofi digital pemain." },
      { property: "og:title", content: "Pusat Perjalanan Pemain — A-PSSI BoladID" },
      { property: "og:description", content: "Rapor Filanesia 5 pilar, statistik pertandingan resmi, dan penghargaan digital pemain." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PlayerJourneyPage,
});

function FilanesiaRadarChart({ assessments }: { assessments: FilanesiaAssessment[] }) {
  const size = 320;
  const center = size / 2;
  const radius = 110;
  const count = assessments.length;
  const coordinates = (index: number, value: number) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    const distance = (value / 100) * radius;
    return { x: center + distance * Math.cos(angle), y: center + distance * Math.sin(angle) };
  };
  const points = (values: number[]) => values.map((value, index) => { const point = coordinates(index, value); return `${point.x},${point.y}`; }).join(" ");
  const playerValues = assessments.map((item) => item.score);
  const benchmarkValues = assessments.map((item) => item.benchmark);

  return (
    <div className="flex flex-col items-center">
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="max-w-full overflow-visible">
        {[20, 40, 60, 80, 100].map((level) => (
          <polygon key={level} points={points(Array(count).fill(level))} fill="none" stroke="currentColor" className="text-border" strokeWidth={level === 100 ? 1.5 : 0.75} strokeDasharray={level === 100 ? undefined : "3 3"} />
        ))}
        {assessments.map((item, index) => {
          const end = coordinates(index, 100);
          return <line key={item.pillar} x1={center} y1={center} x2={end.x} y2={end.y} stroke="currentColor" className="text-border" />;
        })}
        <polygon points={points(benchmarkValues)} fill="currentColor" className="text-muted-foreground/15" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" />
        <polygon points={points(playerValues)} fill="var(--primary)" fillOpacity="0.28" stroke="var(--primary)" strokeWidth="2.5" />
        {assessments.map((item, index) => {
          const point = coordinates(index, item.score);
          return <circle key={item.pillar} cx={point.x} cy={point.y} r="4.5" fill="var(--primary)" stroke="var(--card)" strokeWidth="2" />;
        })}
        {assessments.map((item, index) => {
          const label = coordinates(index, 122);
          return <text key={item.pillar} x={label.x} y={label.y} textAnchor="middle" dominantBaseline="central" className="fill-foreground text-[11px] font-bold">{item.pillar} ({item.score})</text>;
        })}
      </svg>
      <div className="mt-4 flex flex-wrap justify-center gap-4 text-xs">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-primary/70" />Skor Pemain ({person.name.split(" ")[0]})</span>
        <span className="flex items-center gap-1.5 text-muted-foreground"><span className="h-0.5 w-3 border-b-2 border-dashed border-muted-foreground" />Rata-rata KU-15 Jawa Barat</span>
      </div>
    </div>
  );
}

function PlayerJourneyPage() {
  const [filanesiaRadar, setFilanesiaRadar] = useState(playerFilanesiaRadarData);
  const [currentQuarter, setCurrentQuarter] = useState("Q3-2026");
  const [selectedPillar, setSelectedPillar] = useState<FilanesiaPillar>("Teknik");
  const [selectedMatch, setSelectedMatch] = useState<PlayerMatchLog | null>(null);
  const [goals, setGoals] = useState<PlayerGoalItem[]>(initialPlayerGoals);
  const [goalFilter, setGoalFilter] = useState<"all" | "active" | "completed">("all");
  const [isGoalOpen, setIsGoalOpen] = useState(false);
  const [goalTitle, setGoalTitle] = useState("");
  const [goalPillar, setGoalPillar] = useState<FilanesiaPillar>("Teknik");
  const [goalDate, setGoalDate] = useState("");

  useEffect(() => {
    void fetchPlayerFilanesiaAssessments().then((res) => {
      setFilanesiaRadar(res.radarData);
      setCurrentQuarter(res.quarter);
    });
  }, []);

  const pillarData = filanesiaRadar.find((item) => item.pillar === selectedPillar) ?? filanesiaRadar[0];
  const filteredGoals = goals.filter((goal) => goalFilter === "all" || goal.status === goalFilter);

  const toggleGoal = (goalId: string) => {
    setGoals((current) => current.map((goal) => {
      if (goal.id !== goalId) return goal;
      const completed = goal.status === "active";
      toast.success(completed ? "Target berhasil diselesaikan!" : "Target dikembalikan ke Dalam Proses.");
      return { ...goal, status: completed ? "completed" : "active", progressPercent: completed ? 100 : 60 };
    }));
  };

  const createGoal = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!goalTitle.trim() || !goalDate) {
      toast.error("Lengkapi deskripsi target dan tanggal target.");
      return;
    }
    setGoals((current) => [{ id: `GOAL-${Date.now().toString().slice(-4)}`, title: goalTitle.trim(), pillar: goalPillar, targetDate: goalDate, status: "active", progressPercent: 10 }, ...current]);
    setGoalTitle("");
    setGoalDate("");
    setIsGoalOpen(false);
    toast.success("Target pengembangan baru berhasil disimpan!");
  };

  if (!pillarData) return <PageHeader title="Belum ada penilaian Filanesia" />;

  return (
    <>
      <PageHeader
        title={`Perjalanan Sepakbola — ${person.name}`}
        subtitle={`${person.position} · ${person.team} (${person.org}) · ID: ${person.footballId}`}
        actions={<Avatar><AvatarFallback>{person.name.split(" ").map((word) => word[0]).join("").slice(0, 2)}</AvatarFallback></Avatar>}
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Indeks Filanesia" value="76.2 / 100" hint="Kuartal 3 · Sangat Baik" />
        <Stat label="Menit Laga Resmi" value="1.050 menit" hint="14 Pertandingan · Terverifikasi" />
        <Stat label="Kontribusi Gol" value="9 Gol · 6 Assist" hint="Rata-rata 1.07 gol/pertandingan" />
        <Stat label="Trofi & Gelar" value="3 Terverifikasi" hint="Sertifikat resmi PSSI & APSSI" />
      </div>

      <Tabs defaultValue="filanesia" className="space-y-6">
        <TabsList className="grid h-auto w-full grid-cols-2 md:grid-cols-4">
          <TabsTrigger value="filanesia" className="min-h-11 gap-2"><Target className="h-4 w-4" />Rapor Filanesia</TabsTrigger>
          <TabsTrigger value="matches" className="min-h-11 gap-2"><Activity className="h-4 w-4" />Log Laga & DSP</TabsTrigger>
          <TabsTrigger value="goals" className="min-h-11 gap-2"><Trophy className="h-4 w-4" />Target & Trofi</TabsTrigger>
          <TabsTrigger value="timeline" className="min-h-11 gap-2"><History className="h-4 w-4" />Riwayat Karir</TabsTrigger>
        </TabsList>

        <TabsContent value="filanesia" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
            <Panel title="Profil Radar Filanesia (5 Pilar Pembinaan)" action={<Badge variant="outline" className="border-primary/40 text-primary">Standar PSSI Filanesia</Badge>}>
              <FilanesiaRadarChart assessments={filanesiaRadar} />
              <div className="mt-4 border-t pt-4">
                <div className="text-xs font-semibold text-muted-foreground">Pilih Pilar untuk Evaluasi Rinci</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {filanesiaRadar.map((item) => (
                    <Button key={item.pillar} size="sm" variant={selectedPillar === item.pillar ? "default" : "outline"} onClick={() => setSelectedPillar(item.pillar)} className="min-h-11 text-xs">{item.pillar} ({item.score})</Button>
                  ))}
                </div>
              </div>
            </Panel>

            <Panel title={`Rincian Sub-Atribut: Pilar ${pillarData.pillar}`} action={<span className="font-mono text-sm font-bold text-primary">Skor: {pillarData.score}/100</span>}>
              <div className="space-y-4">
                {pillarData.subParams.map((parameter) => (
                  <div key={parameter.name} className="rounded-lg border bg-secondary/30 p-3.5">
                    <div className="flex items-center justify-between text-sm"><span className="font-semibold">{parameter.name}</span><span className="font-mono text-xs font-bold text-primary">{parameter.score}/100</span></div>
                    <Progress value={parameter.score} className="mt-2 h-2" />
                    <p className="mt-2 text-xs text-muted-foreground">{parameter.note}</p>
                  </div>
                ))}
              </div>
              <div className="mt-5 rounded-lg border border-primary/20 bg-primary/5 p-3.5 text-xs text-muted-foreground">
                <div className="flex items-center gap-2 font-semibold text-primary"><Info className="h-4 w-4" />Prinsip Penilaian Filanesia</div>
                <p className="mt-1">Penilaian ditujukan untuk stimulasi belajar dan apresiasi perkembangan usia muda, bukan eliminasi bakat.</p>
              </div>
            </Panel>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
            <Panel title="Progresivitas Rapor Kuartalan">
              <div className="space-y-3">
                {playerQuarterlyTrends.map((trend) => (
                  <div key={trend.quarter} className="flex items-center justify-between rounded-lg border p-3 text-sm"><div><div className="font-semibold">{trend.quarter}</div><div className="text-xs text-muted-foreground">{trend.coach} · {trend.status}</div></div><div className="text-right"><div className="font-mono text-base font-extrabold text-primary">{trend.overallScore}</div><div className="text-[10px] text-success">Terverifikasi</div></div></div>
                ))}
              </div>
            </Panel>
            <Panel title="Catatan Pembinaan Pelatih" action={<MessageSquareQuote className="h-4 w-4 text-muted-foreground" />}>
              <div className="space-y-4">
                {playerCoachNotesList.map((note) => (
                  <div key={note.id} className="rounded-lg border bg-card p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2"><div><span className="text-xs font-semibold text-primary">{note.coachName}</span><span className="ml-2 text-xs text-muted-foreground">{note.license}</span></div><span className="text-xs text-muted-foreground">{note.date}</span></div>
                    <div className="mt-2 text-sm font-semibold">{note.topic}</div><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{note.notes}</p>
                    <div className="mt-3 rounded-md bg-secondary/60 p-2.5 text-xs"><strong>Tugas Mandiri:</strong> {note.homeworkDrill}</div>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        </TabsContent>

        <TabsContent value="matches">
          <Panel title="Riwayat Pertandingan Resmi" action={<Badge variant="outline" className="border-success/30 bg-success/10 text-success"><FileCheck2 className="mr-1 h-3.5 w-3.5" />Data Sah Federasi</Badge>}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="border-b text-xs text-muted-foreground"><th className="pb-3">Tanggal / Laga</th><th className="pb-3">Kompetisi</th><th className="pb-3 text-center">Hasil</th><th className="pb-3 text-center">Peran & Menit</th><th className="pb-3 text-center">G / A / K</th><th className="pb-3 text-center">Rating</th><th className="pb-3 text-right">Aksi</th></tr></thead>
                <tbody className="divide-y">{playerMatchLogsData.map((match) => (
                  <tr key={match.id} className="hover:bg-muted/40"><td className="py-3"><div className="font-semibold">{match.opponent}</div><div className="text-xs text-muted-foreground">{match.date} · {match.stadium}</div></td><td className="py-3"><div className="text-xs font-medium">{match.competition}</div><div className="text-[11px] text-muted-foreground">{match.matchDay}</div></td><td className="py-3 text-center"><span className={`rounded px-2 py-0.5 text-xs font-bold ${match.result === "win" ? "bg-success/20 text-success" : match.result === "draw" ? "bg-warning/20 text-gold-foreground" : "bg-destructive/20 text-destructive"}`}>{match.scoreText}</span></td><td className="py-3 text-center"><div className="text-xs">{match.role}</div><div className="text-[11px] text-muted-foreground">{match.minutesPlayed} menit</div></td><td className="py-3 text-center font-mono text-xs">{match.goals}G / {match.assists}A / {match.yellowCards}K</td><td className="py-3 text-center"><span className="rounded bg-primary/10 px-2 py-0.5 font-mono text-xs font-bold text-primary">{match.rating.toFixed(1)}</span></td><td className="py-3 text-right"><Button size="sm" variant="ghost" onClick={() => setSelectedMatch(match)} className="min-h-11 text-xs text-primary">Detail DSP<ChevronRight className="ml-1 h-3.5 w-3.5" /></Button></td></tr>
                ))}</tbody>
              </table>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="goals">
          <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
            <Panel title="Target Pengembangan Diri" action={<Button size="sm" onClick={() => setIsGoalOpen(true)} className="min-h-11"><Plus className="h-4 w-4" />Tambah Target</Button>}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-3"><span className="text-xs text-muted-foreground">Filter Status</span><div className="flex flex-wrap gap-1">{(["all", "active", "completed"] as const).map((filter) => <Button key={filter} size="sm" variant={goalFilter === filter ? "default" : "outline"} onClick={() => setGoalFilter(filter)} className="min-h-11 text-xs">{filter === "all" ? `Semua (${goals.length})` : filter === "active" ? "Aktif" : "Tercapai"}</Button>)}</div></div>
              <div className="space-y-3">{filteredGoals.map((goal) => (
                <div key={goal.id} className={`rounded-lg border p-4 ${goal.status === "completed" ? "border-success/30 bg-muted/30" : "bg-card"}`}>
                  <div className="flex flex-col items-start justify-between gap-3 sm:flex-row"><div className="space-y-1"><div className="flex items-center gap-2"><Badge variant="outline">{goal.pillar}</Badge><span className="text-xs text-muted-foreground">Target: {goal.targetDate}</span></div><div className={`text-sm font-semibold ${goal.status === "completed" ? "text-muted-foreground line-through" : ""}`}>{goal.title}</div>{goal.coachFeedback && <div className="text-xs italic text-muted-foreground">{goal.coachFeedback}</div>}</div><Button size="sm" variant={goal.status === "completed" ? "outline" : "default"} onClick={() => toggleGoal(goal.id)} className="min-h-11 shrink-0 text-xs">{goal.status === "completed" ? <><CheckCircle2 className="mr-1 h-4 w-4 text-success" />Tercapai</> : "Tandai Selesai"}</Button></div>
                  <div className="mt-3"><div className="mb-1 flex justify-between text-[11px] text-muted-foreground"><span>Pencapaian</span><span>{goal.progressPercent}%</span></div><Progress value={goal.progressPercent} className="h-1.5" /></div>
                </div>
              ))}</div>
            </Panel>
            <Panel title="Lemari Trofi & Penghargaan Resmi" action={<Trophy className="h-4 w-4 text-gold" />}>
              <div className="space-y-4">{playerTrophiesList.map((trophy) => (
                <div key={trophy.id} className="flex items-start gap-3 rounded-lg border bg-secondary/30 p-3.5"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-gold/30 bg-gold/15 text-gold"><Medal className="h-5 w-5" /></div><div className="min-w-0"><div className="text-sm font-semibold">{trophy.title}</div><div className="text-xs text-muted-foreground">{trophy.competition} ({trophy.year})</div><div className="mt-1 flex flex-wrap gap-2"><span className="font-mono text-[10px] text-muted-foreground">{trophy.certificateNo}</span><Badge variant="secondary" className="bg-success/15 text-success">Sah Asprov</Badge></div></div></div>
              ))}</div>
            </Panel>
          </div>
        </TabsContent>

        <TabsContent value="timeline">
          <Panel title="Kronologi Karir Sepakbola"><ol className="relative ml-3 border-l-2 border-border">{timeline.map((item) => (
            <li key={item.title} className="mb-6 ml-6 last:mb-0"><span className="absolute -left-[7px] mt-1.5 h-3.5 w-3.5 rounded-full bg-primary ring-4 ring-card" /><div className="flex items-center gap-2"><span className="text-xs font-bold uppercase text-primary">{item.date}</span><Badge variant="outline">{item.kind}</Badge></div><div className="mt-1 text-base font-semibold">{item.title}</div><div className="mt-0.5 text-xs text-muted-foreground">Tercatat resmi dalam ekosistem A-PSSI BoladID Jawa Barat.</div></li>
          ))}</ol></Panel>
        </TabsContent>
      </Tabs>

      {selectedMatch && (
        <Dialog open onOpenChange={(open) => !open && setSelectedMatch(null)}>
          <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
            <DialogHeader><Badge variant="outline" className="w-fit border-primary/40 text-primary">{selectedMatch.competition}</Badge><DialogTitle className="text-xl">Laporan Pertandingan: vs {selectedMatch.opponent}</DialogTitle><DialogDescription>Nomor Berita Acara Wasit: <strong className="font-mono text-foreground">{selectedMatch.refereeBAP}</strong></DialogDescription></DialogHeader>
            <div className="rounded-xl border bg-card p-4 text-center"><div className="text-xs text-muted-foreground">{selectedMatch.date} · {selectedMatch.stadium}</div><div className="mt-2 text-xl font-extrabold sm:text-3xl">Garuda Muda U-15 <span className="mx-2 text-primary">{selectedMatch.scoreText}</span> {selectedMatch.opponent}</div><div className="mt-3 flex flex-wrap justify-center gap-4 text-xs"><span>Peran: <strong className="text-primary">{selectedMatch.role}</strong> ({selectedMatch.minutesPlayed} menit)</span><span>Rating: <strong className="text-primary">{selectedMatch.rating}/10</strong></span></div></div>
            <div className="space-y-3"><div className="flex items-center gap-2 text-sm font-semibold"><Clock className="h-4 w-4 text-primary" />Kronologi Insiden Pertandingan</div>{selectedMatch.events.map((event, index) => <div key={index} className="flex flex-wrap items-center gap-2 rounded-lg border bg-secondary/30 p-2.5 text-xs"><span className="w-8 font-mono font-bold text-primary">{event.minute}'</span><Badge variant="secondary">{event.type.replace("_", " ")}</Badge><span className="font-semibold">{event.player}</span><span className="flex-1 text-muted-foreground">{event.desc}</span></div>)}</div>
            <div className="space-y-3"><div className="flex items-center gap-2 text-sm font-semibold"><UserCheck className="h-4 w-4 text-primary" />Daftar Susunan Pemain (DSP)</div><div className="grid gap-2 sm:grid-cols-2">{selectedMatch.lineup.map((player) => <div key={`${player.number}-${player.name}`} className={`flex items-center justify-between rounded border p-2 text-xs ${player.isUser ? "border-primary bg-primary/10 font-bold text-primary" : "bg-card"}`}><span>#{player.number} {player.name}</span><span className="text-[10px] text-muted-foreground">{player.pos}</span></div>)}</div></div>
            {selectedMatch.veoVideoUrl && <div className="flex flex-col justify-between gap-3 rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs sm:flex-row sm:items-center"><div className="flex items-center gap-2"><Video className="h-4 w-4 text-primary" />Rekaman Video Pertandingan Tersedia</div><Button size="sm" variant="outline" className="min-h-11" asChild><a href={selectedMatch.veoVideoUrl} target="_blank" rel="noreferrer"><PlayCircle className="h-4 w-4" />Putar Video</a></Button></div>}
            <DialogFooter><Button onClick={() => setSelectedMatch(null)} className="min-h-11">Tutup Rincian</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      <Dialog open={isGoalOpen} onOpenChange={setIsGoalOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <form onSubmit={createGoal}><DialogHeader><DialogTitle>Tetapkan Target Baru</DialogTitle><DialogDescription>Tuliskan target pengembangan diri yang ingin dicapai pada sesi latihan mendatang.</DialogDescription></DialogHeader>
            <div className="space-y-4 py-4"><div className="space-y-1.5"><Label htmlFor="goal-title">Deskripsi Target</Label><Input id="goal-title" value={goalTitle} onChange={(event) => setGoalTitle(event.target.value)} placeholder="Contoh: Akurasi umpan silang mencapai 80%" required /></div><div className="grid gap-3 sm:grid-cols-2"><div className="space-y-1.5"><Label>Pilar Filanesia</Label><Select value={goalPillar} onValueChange={(value) => setGoalPillar(value as FilanesiaPillar)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{(["Teknik", "Taktik", "Fisik", "Mental", "Sosial"] as const).map((pillar) => <SelectItem key={pillar} value={pillar}>{pillar}</SelectItem>)}</SelectContent></Select></div><div className="space-y-1.5"><Label htmlFor="goal-date">Tenggat Target</Label><Input id="goal-date" type="date" value={goalDate} onChange={(event) => setGoalDate(event.target.value)} required /></div></div></div>
            <DialogFooter><Button type="button" variant="outline" onClick={() => setIsGoalOpen(false)} className="min-h-11">Batal</Button><Button type="submit" className="min-h-11">Simpan Target</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

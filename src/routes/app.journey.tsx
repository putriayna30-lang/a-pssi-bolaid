import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Activity, CheckCircle2, ChevronRight, Clock, FileCheck2, History, Info, Medal, MessageSquareQuote, PlayCircle, Plus, Target, Trophy, UserCheck, Video } from "lucide-react";
import { toast } from "sonner";
import { fetchPlayerDashboardData, mapPlayerProfile, type PlayerWorkspaceData } from "@/lib/data-adapter";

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
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-primary/70" />Skor Pemain</span>
        
      </div>
    </div>
  );
}

function PlayerJourneyPage() {
  const [workspace, setWorkspace] = useState<PlayerWorkspaceData | null>(null);
  const [error, setError] = useState("");
  const load = async () => { setError(""); try { setWorkspace(await fetchPlayerDashboardData()); } catch { setError("Perjalanan pemain belum dapat dimuat."); } };
  useEffect(() => { void load(); }, []);
  if (error) return <><p role="alert" className="mb-4 text-destructive">{error}</p><Button onClick={() => void load()}>Coba kembali</Button></>;
  if (!workspace) return <p role="status">Memuat perjalanan pemain…</p>;
  const profile = mapPlayerProfile(workspace);
  if (!profile) return <PageHeader title="Football ID belum terhubung" subtitle="Hubungi pengelola untuk melengkapi identitas Anda." />;
  const latest = workspace.assessments[0];
  const radar: FilanesiaAssessment[] = latest ? (["Teknik", "Taktik", "Fisik", "Mental", "Sosial"] as const).map((pillar) => ({ pillar, score: Number(latest[pillar.toLowerCase() as "teknik" | "taktik" | "fisik" | "mental" | "sosial"]), benchmark: 0, subParams: [] })) : [];
  return <>
    <PageHeader title={`Perjalanan Sepakbola — ${profile.name}`} subtitle={`${profile.team} · ${profile.footballId}`} />
    <Tabs defaultValue="filanesia"><TabsList className="mb-6"><TabsTrigger value="filanesia">Rapor Filanesia</TabsTrigger><TabsTrigger value="matches">Laga Tim</TabsTrigger></TabsList>
      <TabsContent value="filanesia"><div className="grid gap-6 lg:grid-cols-2"><Panel title="Rapor Filanesia">{latest ? <><Badge variant="outline">{latest.quarter}</Badge><FilanesiaRadarChart assessments={radar} /><p className="mt-4 text-sm">{latest.notes ?? "Belum ada catatan tambahan."}</p></> : <p className="py-6 text-sm text-muted-foreground">Belum ada evaluasi pelatih.</p>}</Panel><Panel title="Riwayat Evaluasi">{workspace.assessments.length ? <ul className="divide-y">{workspace.assessments.map((row) => <li key={row.created_at} className="py-3"><h3 className="font-semibold">{row.quarter}</h3><p className="text-sm text-muted-foreground">Teknik {row.teknik} · Taktik {row.taktik} · Fisik {row.fisik} · Mental {row.mental} · Sosial {row.sosial}</p></li>)}</ul> : <p className="text-sm text-muted-foreground">Riwayat evaluasi masih kosong.</p>}</Panel></div></TabsContent>
      <TabsContent value="matches"><Panel title="Jadwal & Hasil Laga Tim">{workspace.matches.length ? <ul className="divide-y">{workspace.matches.map((match) => <li key={match.id} className="flex flex-wrap justify-between gap-3 py-4"><div><h3 className="font-semibold">{match.home_team?.name} vs {match.away_team?.name}</h3><p className="text-sm text-muted-foreground">{new Date(match.match_date).toLocaleString("id-ID")} · {match.venue}</p></div><span className="font-semibold">{match.home_score ?? "—"} : {match.away_score ?? "—"}</span></li>)}</ul> : <p className="py-6 text-sm text-muted-foreground">Belum ada laga tim terdaftar.</p>}</Panel></TabsContent>
    </Tabs>
  </>;
}

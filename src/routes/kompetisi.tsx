import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { BarChart3, Calendar, CheckCircle2, ChevronRight, Clock, Medal, ShieldCheck, Trophy, Users, Search, SearchX } from "lucide-react";
import { PublicShell } from "@/components/boladid/public-shell";
import { EmptyState, ListSkeleton, Panel } from "@/components/boladid/ui-bits";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { CompetitionDetailData } from "@/lib/boladid-data";
import { fetchPublicCompetitions, fetchCompetitionDetail, type PublicCompetition } from "@/lib/data-adapter";

export const Route = createFileRoute("/kompetisi")({
  head: () => ({ meta: [{ title: "Kompetisi Resmi Sepakbola Usia Muda - A-PSSI BoladID" }, { name: "description", content: "Direktori kompetisi sepakbola usia muda: jadwal lengkap, hasil laga, bagan gugur, dan klasemen terverifikasi." }, { property: "og:title", content: "Kompetisi Resmi Sepakbola Usia Muda - A-PSSI BoladID" }, { property: "og:description", content: "Direktori kompetisi sepakbola usia muda: jadwal lengkap, hasil laga, bagan gugur, dan klasemen terverifikasi." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Page,
});

function StandingTable({ title, rows }: { title: string; rows: CompetitionDetailData["groupA"] }) {
  return <div><h4 className="mb-2 text-sm font-bold text-primary">{title}</h4><div className="overflow-x-auto rounded-lg border"><table className="w-full text-xs"><thead className="border-b bg-secondary/50"><tr><th className="px-3 py-2 text-left">#</th><th className="text-left">Klub</th><th className="text-center">M</th><th className="text-center">M</th><th className="text-center">S</th><th className="text-center">K</th><th className="text-center">SG</th><th className="text-center font-bold">Poin</th></tr></thead><tbody className="divide-y">{rows.map((row, index) => <tr key={row.team} className={index < 2 ? "bg-primary/5 font-semibold" : ""}><td className="px-3 py-2">{index + 1}</td><td className="py-2">{row.team}{index < 2 && <span className="ml-1 text-[10px] text-primary">(Lolos)</span>}</td><td className="text-center">{row.p}</td><td className="text-center">{row.w}</td><td className="text-center">{row.d}</td><td className="text-center">{row.l}</td><td className="text-center">{row.gd > 0 ? `+${row.gd}` : row.gd}</td><td className="text-center font-bold text-primary">{row.pts}</td></tr>)}</tbody></table></div></div>;
}

function Page() {
  const [selectedComp, setSelectedComp] = useState<CompetitionDetailData | null>(null);
  const [compList, setCompList] = useState<PublicCompetition[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchPublicCompetitions()
      .then(setCompList)
      .finally(() => setLoading(false));
  }, []);

  const handleOpenDetail = async (competitionName: string) => {
    try {
      const detail = await fetchCompetitionDetail(competitionName);
      setSelectedComp(detail);
    } catch (err) {
      console.error("Gagal memuat detail kompetisi:", err);
      setSelectedComp(null);
    }
  };

  const standings: Array<{ team: string; p: number; w: number; d: number; l: number; pts: number }> = [];

  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return compList;
    const query = searchQuery.toLowerCase();
    return compList.filter((competition) =>
      competition.name.toLowerCase().includes(query)
      || competition.org.toLowerCase().includes(query)
      || competition.status.toLowerCase().includes(query)
    );
  }, [compList, searchQuery]);

  return <PublicShell>
    <div className="bg-hero text-primary-foreground"><div className="mx-auto max-w-6xl px-4 py-12"><Badge className="mb-3 bg-gold font-bold text-navy-dark">Kalender resmi PSSI</Badge><h1 className="font-display text-4xl font-black">Kompetisi Usia Muda</h1><p className="mt-2 max-w-2xl text-primary-foreground/75">Pusat informasi jadwal pertandingan, hasil langsung, bagan fase gugur, dan klasemen turnamen berlisensi Asprov dan Askot di seluruh Indonesia.</p></div></div>

    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 lg:grid-cols-[1fr_420px]">
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-xl font-bold">Turnamen terdaftar ({filtered.length})</h2>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Cari turnamen / asprov..."
              className="pl-9 text-xs"
            />
          </div>
        </div>

        {loading ? (
          <ListSkeleton count={3} type="card" />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="Kompetisi Tidak Ditemukan"
            description={`Tidak ada turnamen yang cocok dengan kata kunci "${searchQuery}". Coba gunakan nama kota atau kelompok usia lain.`}
            action={<Button variant="outline" size="sm" onClick={() => setSearchQuery("")}>Bersihkan Pencarian</Button>}
          />
        ) : (
          filtered.map((competition) => (
            <button type="button" key={competition.name} onClick={() => void handleOpenDetail(competition.name)} className="group grid w-full grid-cols-[minmax(0,1fr)_auto] gap-4 rounded-xl border bg-card p-5 text-left transition-all hover:border-primary/50 hover:shadow-md">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display text-lg font-bold transition-colors group-hover:text-primary">{competition.name}</span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{competition.org}</span>
                  <span>{competition.teams} tim peserta</span>
                  <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />{competition.date}</span>
                </div>
              </div>
              <div className="flex flex-col items-end justify-between">
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">{competition.status}</span>
                <span className="text-xs text-muted-foreground underline">Lihat bagan dan klasemen</span>
              </div>
            </button>
          ))
        )}
      </div>

      <div className="space-y-6"><Panel title="Klasemen sementara · Liga Jabar U-15" action={<Trophy className="h-4 w-4 text-gold" />}><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="border-b text-xs text-muted-foreground"><tr><th className="py-2 text-left">#</th><th className="text-left">Klub</th><th className="text-center">M</th><th className="text-center">M-S-K</th><th className="text-center font-bold">Poin</th></tr></thead><tbody className="divide-y">{standings.map((standing, index) => <tr key={standing.team}><td className="py-2.5 text-xs font-bold">{index + 1}</td><td className="max-w-[140px] truncate text-xs font-medium">{standing.team}</td><td className="text-center text-xs">{standing.p}</td><td className="text-center text-xs text-muted-foreground">{standing.w}-{standing.d}-{standing.l}</td><td className="text-center font-display font-extrabold text-primary">{standing.pts}</td></tr>)}</tbody></table></div><Button variant="outline" size="sm" onClick={() => void handleOpenDetail(filtered[0]?.name || "")} className="mt-4 w-full text-xs font-semibold">Buka Detail Klasemen Lengkap</Button></Panel><Panel title="Regulasi Standar Kompetisi"><div className="space-y-2.5 text-xs text-muted-foreground"><div className="flex items-start gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" /><span>Seluruh pemain disaring melalui validasi Akta, NIK Dukcapil, dan NISN Dapodik.</span></div><div className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span>Wasit dan asisten berlisensi C1, C2, atau C3 aktif terdaftar di Asosiasi PSSI.</span></div></div></Panel></div>
    </div>

    <Dialog open={!!selectedComp} onOpenChange={(open) => !open && setSelectedComp(null)}><DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">{selectedComp && <><DialogHeader><div className="flex flex-wrap items-center gap-2"><Badge variant="outline" className="border-primary/30 text-primary">{selectedComp.category}</Badge><span className="font-mono text-xs text-muted-foreground">{selectedComp.sanctionNumber}</span></div><DialogTitle className="mt-1.5 font-display text-2xl font-bold">{selectedComp.name}</DialogTitle><DialogDescription>Diselenggarakan oleh Asprov PSSI Jawa Barat · {selectedComp.season}</DialogDescription></DialogHeader><Tabs defaultValue="overview" className="mt-4"><TabsList className="grid w-full grid-cols-4"><TabsTrigger value="overview">Ikhtisar</TabsTrigger><TabsTrigger value="standings">Klasemen</TabsTrigger><TabsTrigger value="bracket">Bagan Gugur</TabsTrigger><TabsTrigger value="matches">Jadwal & Laga</TabsTrigger></TabsList>
      <TabsContent value="overview" className="space-y-4 pt-3"><div className="grid gap-3 text-xs sm:grid-cols-2"><div className="rounded-lg border bg-secondary/30 p-3"><span className="text-muted-foreground">Durasi Pertandingan</span><strong className="mt-1 block text-sm">{selectedComp.regulations.duration}</strong></div><div className="rounded-lg border bg-secondary/30 p-3"><span className="text-muted-foreground">Ukuran Bola Resmi</span><strong className="mt-1 block text-sm">{selectedComp.regulations.ballSize}</strong></div><div className="rounded-lg border bg-secondary/30 p-3"><span className="text-muted-foreground">Pergantian Pemain</span><strong className="mt-1 block text-sm">{selectedComp.regulations.substitutions}</strong></div><div className="rounded-lg border bg-secondary/30 p-3"><span className="text-muted-foreground">Stadion Penyelenggara</span><strong className="mt-1 block text-sm">{selectedComp.regulations.venue}</strong></div></div><div className="rounded-lg border bg-card p-4"><h4 className="mb-2 flex items-center gap-2 text-sm font-bold"><Medal className="h-4 w-4 text-gold" />Top Skor Sementara</h4><div className="divide-y text-xs">{selectedComp.topScorers.map((scorer) => <div key={scorer.name} className="flex items-center justify-between py-2"><div className="flex items-center gap-3"><span className="font-display text-sm font-black text-primary">#{scorer.rank}</span><div><div className="font-semibold">{scorer.name}</div><div className="text-[11px] text-muted-foreground">{scorer.team}</div></div></div><span className="font-display text-base font-bold text-accent">{scorer.goals} Gol</span></div>)}</div></div></TabsContent>
      <TabsContent value="standings" className="space-y-6 pt-3"><StandingTable title="Grup A" rows={selectedComp.groupA} /><StandingTable title="Grup B" rows={selectedComp.groupB} /></TabsContent>
      <TabsContent value="bracket" className="space-y-4 pt-3"><div className="grid gap-4 sm:grid-cols-2"><div className="rounded-lg border bg-secondary/20 p-3"><span className="text-muted-foreground text-[10px] font-bold">Semifinal 1</span><div className="mt-2 flex justify-between text-xs"><span>{selectedComp.bracket.semifinal1.home}</span><strong>{selectedComp.bracket.semifinal1.score.split(" - ")[0]}</strong></div><div className="mt-1 flex justify-between text-xs text-muted-foreground"><span>{selectedComp.bracket.semifinal1.away}</span><span>{selectedComp.bracket.semifinal1.score.split(" - ")[1]}</span></div><Badge variant="outline" className="mt-2 border-success/30 text-[10px] text-success">FT · {selectedComp.bracket.semifinal1.status}</Badge></div><div className="rounded-lg border bg-secondary/20 p-3"><span className="text-muted-foreground text-[10px] font-bold">Semifinal 2</span><div className="mt-2 flex justify-between text-xs"><span>{selectedComp.bracket.semifinal2.home}</span><strong>{selectedComp.bracket.semifinal2.score.split(" - ")[0]}</strong></div><div className="mt-1 flex justify-between text-xs"><span>{selectedComp.bracket.semifinal2.away}</span><strong className="text-primary">{selectedComp.bracket.semifinal2.score.split(" - ")[1]}</strong></div><Badge variant="outline" className="mt-2 border-success/30 text-[10px] text-success">FT · {selectedComp.bracket.semifinal2.status}</Badge></div></div><div className="rounded-xl border-2 border-gold/40 bg-gold/5 p-4 text-center"><span className="flex items-center justify-center gap-1.5 text-xs font-bold text-accent"><Trophy className="h-4 w-4 text-gold" />Final Akbar U-15 Jawa Barat</span><div className="mt-3 flex items-center justify-around font-display text-base font-extrabold"><span className="text-primary">{selectedComp.bracket.final.home}</span><span className="rounded bg-secondary px-3 py-1 font-mono text-sm">VS</span><span className="text-primary">{selectedComp.bracket.final.away}</span></div><div className="mt-2 text-xs text-muted-foreground">{selectedComp.bracket.final.status} · Stadion Arcamanik, Bandung</div></div></TabsContent>
      <TabsContent value="matches" className="space-y-3 pt-3">{selectedComp.matches.map((match) => <div key={match.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3 text-xs"><div><Badge variant="secondary" className="text-[10px]">{match.stage}</Badge><div className="mt-1 text-sm font-semibold">{match.home} vs {match.away}</div><div className="mt-0.5 flex items-center gap-1.5 text-muted-foreground"><Clock className="h-3 w-3" />{match.time} · {match.venue}</div></div>{match.status === "completed" ? <div className="font-display text-base font-extrabold text-primary">{match.score}</div> : <Badge className="bg-accent text-accent-foreground">Mendatang</Badge>}</div>)}</TabsContent>
    </Tabs></>}</DialogContent></Dialog>
  </PublicShell>;
}

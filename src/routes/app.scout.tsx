import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { CalendarDays, MapPin, PencilLine, Star } from "lucide-react";
import { PageHeader, Panel } from "@/components/boladid/ui-bits";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { scoutProfiles } from "@/lib/boladid-data";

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

function Page() {
  const [ageFilter, setAgeFilter] = useState("Semua");
  const [positionFilter, setPositionFilter] = useState("Semua");
  const [footFilter, setFootFilter] = useState("Semua");
  const [regionFilter, setRegionFilter] = useState("Semua");
  const [activePlayer, setActivePlayer] = useState<(typeof scoutProfiles)[number] | null>(null);
  const [draftNote, setDraftNote] = useState("");
  const [savedNotes, setSavedNotes] = useState<Record<string, string>>({});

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

  const featuredPlayer = scoutProfiles[0];
  if (!featuredPlayer) return <PageHeader title="Belum ada pemain pantauan" />;

  return (
    <>
      <PageHeader title="Pemandu Bakat (Talent Scouting)" subtitle="Radar Filanesia, pantauan prospek, dan agenda scouting pemain muda." />

      <Panel title="Filter pemain" className="mb-6">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">Kelompok usia
            <select value={ageFilter} onChange={(event) => setAgeFilter(event.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm text-foreground"><option>Semua</option><option>U-13</option><option>U-15</option><option>U-17</option></select>
          </label>
          <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">Posisi
            <select value={positionFilter} onChange={(event) => setPositionFilter(event.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm text-foreground"><option>Semua</option><option>Penyerang</option><option>Gelandang</option><option>Bek</option><option>Kiper</option></select>
          </label>
          <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">Kaki dominan
            <select value={footFilter} onChange={(event) => setFootFilter(event.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm text-foreground"><option>Semua</option><option>Kanan</option><option>Kiri</option></select>
          </label>
          <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">Wilayah Asprov
            <select value={regionFilter} onChange={(event) => setRegionFilter(event.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm text-foreground"><option>Semua</option><option>Jawa Barat</option></select>
          </label>
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <Panel title="Radar Filanesia terpilih">
          <div className="mb-5 flex items-center justify-between rounded-lg bg-secondary/60 p-3">
            <div><div className="font-semibold">{featuredPlayer.name}</div><div className="text-xs text-muted-foreground">{featuredPlayer.position} · {featuredPlayer.club} · U-15</div></div>
            <span className="rounded-full bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent">Potensi {featuredPlayer.potential}</span>
          </div>
          <div className="space-y-4">
            {Object.entries(featuredPlayer.dimensions).map(([label, value]) => <div key={label}><div className="mb-1.5 flex justify-between text-sm"><span className="font-medium">{label}</span><span className="text-muted-foreground">{value}</span></div><Progress value={value} aria-label={`${label}: ${value}`} /></div>)}
          </div>
          <p className="mt-5 border-t pt-4 text-xs leading-relaxed text-muted-foreground">Rekomendasi: {featuredPlayer.recommendation}</p>
        </Panel>

        <Panel title="Watchlist rahasia" action={<span className="text-xs text-muted-foreground">{filteredPlayers.length} prospek</span>}>
          {filteredPlayers.length ? <div className="grid gap-3 sm:grid-cols-2">
            {filteredPlayers.map((player) => <article key={player.name} className="rounded-lg border bg-background p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0"><h3 className="truncate font-semibold">{player.name}</h3><p className="mt-0.5 text-xs text-muted-foreground">{player.club} · U-{player.age <= 13 ? 13 : player.age <= 15 ? 15 : 17}</p></div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${player.potential === "A" ? "bg-accent/15 text-accent" : player.potential === "B" ? "bg-warning/20 text-gold-foreground" : "bg-secondary text-secondary-foreground"}`}>Potensi {player.potential}</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground"><span>{player.position === "Striker" ? "Penyerang" : player.position} · {player.foot}</span><span>{player.goals} gol</span><span>{player.assists} assist</span></div>
              <div className="mt-3 flex items-start justify-between gap-2 border-t pt-3"><div className="min-w-0"><div className="text-[11px] font-semibold uppercase text-muted-foreground">Catatan rahasia</div><p className="mt-1 line-clamp-2 text-xs">{savedNotes[player.name] ?? player.note}</p></div><button aria-label={`Edit catatan ${player.name}`} onClick={() => openNote(player)} className="shrink-0 rounded-md border p-2 hover:bg-secondary"><PencilLine className="h-4 w-4" /></button></div>
              <p className="mt-3 text-xs font-medium text-accent">{player.status}</p>
            </article>)}
          </div> : <p className="py-8 text-center text-sm text-muted-foreground">Tidak ada prospek yang cocok dengan filter ini.</p>}
        </Panel>

        <Panel title="Kalender scouting lapangan" action={<CalendarDays className="h-4 w-4 text-muted-foreground" />} className="lg:col-span-2">
          <ul className="divide-y">
            {scoutingAgenda.map((agenda) => <li key={agenda.event} className="grid gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div><div className="font-semibold">{agenda.event}</div><div className="mt-1 text-xs text-muted-foreground">{agenda.date} · {agenda.venue}</div><div className="mt-2 text-sm">{agenda.recommendations}</div></div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent"><MapPin className="h-3.5 w-3.5" /> Pemantauan langsung</span>
            </li>)}
          </ul>
        </Panel>
      </div>

      <Dialog open={Boolean(activePlayer)} onOpenChange={(open) => { if (!open) setActivePlayer(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Catatan rahasia scout</DialogTitle><DialogDescription>{activePlayer?.name} · {activePlayer?.club}</DialogDescription></DialogHeader>
          <label htmlFor="scout-secret-note" className="grid gap-2 text-sm font-medium">Evaluasi internal<textarea id="scout-secret-note" autoFocus value={draftNote} onChange={(event) => setDraftNote(event.target.value)} rows={5} className="resize-y rounded-md border bg-background p-3 font-normal text-foreground" /></label>
          <DialogFooter><button onClick={() => setActivePlayer(null)} className="rounded-md border px-4 py-2 text-sm font-semibold">Batal</button><button disabled={!activePlayer} onClick={() => { if (activePlayer) setSavedNotes((current) => ({ ...current, [activePlayer.name]: draftNote })); toast.success("Catatan scouting disimpan"); setActivePlayer(null); }} className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Simpan Catatan</button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
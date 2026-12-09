import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { MapPin, Star, X } from "lucide-react";
import { PageHeader, Panel } from "@/components/boladid/ui-bits";
import { Progress } from "@/components/ui/progress";
import { scoutWatchlist } from "@/lib/boladid-data";

const meta = "Eksplorasi potensi pemain muda, radar kemampuan, dan catatan rahasia pemandu bakat.";
const attributes = [
  { label: "Teknik", value: 84 },
  { label: "Taktik", value: 79 },
  { label: "Fisik", value: 72 },
  { label: "Mental", value: 88 },
  { label: "Visi Bermain", value: 85 },
];
const scoutingAgenda = [
  { event: "Festival Grassroots Bandung U-13", date: "Rabu, 10 Des · 09:00", venue: "Lapangan Siliwangi", players: "Naufal Hakim · gelandang; Ilham Akbar · bek" },
  { event: "Liga Grassroots Jabar U-15", date: "Sabtu, 12 Des · 08:00", venue: "Stadion Arcamanik", players: "Rizky Pratama · gelandang; Bagas Wicaksono · penyerang" },
  { event: "Persahabatan Akademi U-17", date: "Minggu, 13 Des · 14:30", venue: "Lapangan Lodaya", players: "Daffa Ramadhan · kiper; Fajar Nugraha · bek" },
];

export const Route = createFileRoute("/app/scout")({
  head: () => ({ meta: [{ title: "Pemandu Bakat — A-PSSI BoladID" }, { name: "description", content: meta }, { property: "og:title", content: "Pemandu Bakat — A-PSSI BoladID" }, { property: "og:description", content: meta }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

function Page() {
  const [ageFilter, setAgeFilter] = useState("Semua");
  const [positionFilter, setPositionFilter] = useState("Semua");
  const [footFilter, setFootFilter] = useState("Semua");
  const [regionFilter, setRegionFilter] = useState("Semua");
  const [activePlayer, setActivePlayer] = useState<(typeof scoutWatchlist)[number] | null>(null);
  const [draftNote, setDraftNote] = useState("");
  const [savedNotes, setSavedNotes] = useState<Record<string, string>>({});

  const filteredPlayers = scoutWatchlist.filter((player) => {
    const ageGroup = player.age <= 13 ? "U-13" : player.age <= 15 ? "U-15" : "U-17";
    return (ageFilter === "Semua" || ageGroup === ageFilter)
      && (positionFilter === "Semua" || player.position === positionFilter)
      && (footFilter === "Semua" || player.foot === footFilter)
      && (regionFilter === "Semua" || player.region === regionFilter);
  });

  const openNote = (player: (typeof scoutWatchlist)[number]) => {
    setActivePlayer(player);
    setDraftNote(savedNotes[player.name] ?? player.note);
  };

  return (
    <>
      <PageHeader title="Pemandu Bakat (Talent Scouting)" subtitle="Eksplorasi potensi pemain muda, radar kemampuan, dan catatan rahasia pemandu bakat." />

      <Panel title="Filter pemain" className="mb-6">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">Kelompok usia
            <select value={ageFilter} onChange={(event) => setAgeFilter(event.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm text-foreground"><option>Semua</option><option>U-13</option><option>U-15</option><option>U-17</option></select>
          </label>
          <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">Posisi
            <select value={positionFilter} onChange={(event) => setPositionFilter(event.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm text-foreground"><option>Semua</option><option>Penyerang</option><option>Gelandang</option><option>Bek</option><option>Kiper</option></select>
          </label>
          <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">Kaki utama
            <select value={footFilter} onChange={(event) => setFootFilter(event.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm text-foreground"><option>Semua</option><option>Kanan</option><option>Kiri</option></select>
          </label>
          <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">Wilayah
            <select value={regionFilter} onChange={(event) => setRegionFilter(event.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm text-foreground"><option>Semua</option><option>Bandung</option><option>Cimahi</option></select>
          </label>
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <Panel title="Radar bakat terpilih">
          <div className="mb-5 flex items-center justify-between rounded-lg bg-secondary/60 p-3">
            <div><div className="font-semibold">Rizky Pratama</div><div className="text-xs text-muted-foreground">Gelandang · SSB Garuda Muda · U-15</div></div>
            <span className="rounded-full bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent">Prioritas A</span>
          </div>
          <div className="space-y-4">
            {attributes.map((attribute) => <div key={attribute.label}><div className="mb-1.5 flex justify-between text-sm"><span className="font-medium">{attribute.label}</span><span className="text-muted-foreground">{attribute.value}</span></div><Progress value={attribute.value} aria-label={`${attribute.label}: ${attribute.value}`} /></div>)}
          </div>
          <p className="mt-5 border-t pt-4 text-xs leading-relaxed text-muted-foreground">Catatan: Visi bermain kuat dan konsisten membuka ruang. Evaluasi lanjutan pada pengambilan keputusan di sepertiga akhir.</p>
        </Panel>

        <Panel title="Watchlist pemain prioritas" action={<span className="text-xs text-muted-foreground">{filteredPlayers.length} pemain</span>}>
          {filteredPlayers.length ? <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b text-xs uppercase text-muted-foreground"><tr><th className="pb-3 pr-3 font-medium">Pemain / SSB</th><th className="px-3 pb-3 font-medium">Posisi · Usia</th><th className="px-3 pb-3 font-medium">Potensi</th><th className="px-3 pb-3 font-medium">Prioritas</th><th className="pb-3 pl-3 font-medium">Catatan</th></tr></thead>
              <tbody className="divide-y">{filteredPlayers.map((player) => <tr key={player.name}>
                <td className="py-3 pr-3"><div className="font-semibold">{player.name}</div><div className="text-xs text-muted-foreground">{player.club} · {player.region}</div></td>
                <td className="px-3 py-3 text-xs">{player.position}<br /><span className="text-muted-foreground">U-{player.age <= 13 ? 13 : player.age <= 15 ? 15 : 17} · {player.foot}</span></td>
                <td className="px-3 py-3"><span className="inline-flex gap-0.5" aria-label={`${player.potential} dari 5 bintang`}>{Array.from({ length: 5 }, (_, index) => <Star key={index} className={`h-3.5 w-3.5 ${index < player.potential ? "fill-accent text-accent" : "text-muted"}`} />)}</span></td>
                <td className="px-3 py-3"><span className={`rounded-full px-2 py-1 text-xs font-semibold ${player.potential >= 4 ? "bg-accent/10 text-accent" : "bg-secondary text-secondary-foreground"}`}>Prioritas {player.potential >= 4 ? "A" : "B"}</span></td>
                <td className="py-3 pl-3"><button onClick={() => openNote(player)} className="rounded-md border px-2.5 py-1.5 text-xs font-semibold hover:bg-secondary">Tambah Catatan Evaluasi</button></td>
              </tr>)}</tbody>
            </table>
          </div> : <p className="py-8 text-center text-sm text-muted-foreground">Tidak ada pemain yang cocok dengan filter ini.</p>}
        </Panel>

        <Panel title="Agenda tur scouting minggu ini" className="lg:col-span-2">
          <ul className="divide-y">
            {scoutingAgenda.map((agenda) => <li key={agenda.event} className="grid gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div><div className="font-semibold">{agenda.event}</div><div className="mt-1 text-xs text-muted-foreground">{agenda.date} · {agenda.venue}</div><div className="mt-2 text-sm">Pantau: {agenda.players}</div></div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent"><MapPin className="h-3.5 w-3.5" /> Rekomendasi pantauan langsung</span>
            </li>)}
          </ul>
        </Panel>
      </div>

      {activePlayer && <div className="fixed inset-0 z-50 grid place-items-center bg-foreground/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setActivePlayer(null); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="scout-note-title" className="w-full max-w-lg rounded-xl border bg-card p-5 shadow-lg">
          <div className="flex items-start justify-between gap-3"><div><h2 id="scout-note-title" className="font-display text-lg font-bold">Catatan evaluasi</h2><p className="mt-1 text-sm text-muted-foreground">{activePlayer.name} · {activePlayer.club}</p></div><button aria-label="Tutup" onClick={() => setActivePlayer(null)} className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary"><X className="h-4 w-4" /></button></div>
          <label className="mt-4 grid gap-2 text-sm font-medium">Catatan scouting<textarea autoFocus value={draftNote} onChange={(event) => setDraftNote(event.target.value)} rows={5} className="resize-y rounded-md border bg-background p-3 font-normal text-foreground" /></label>
          <div className="mt-4 flex justify-end gap-2"><button onClick={() => setActivePlayer(null)} className="rounded-md border px-3 py-2 text-sm font-semibold">Batal</button><button onClick={() => { setSavedNotes((current) => ({ ...current, [activePlayer.name]: draftNote })); toast.success("Catatan evaluasi disimpan", { description: `Catatan ${activePlayer.name} tersimpan di watchlist.` }); setActivePlayer(null); }} className="rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">Simpan Catatan</button></div>
        </section>
      </div>}
    </>
  );
}
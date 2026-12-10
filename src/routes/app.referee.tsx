import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Check, ClipboardCheck, Flag, ShieldCheck } from "lucide-react";
import { PageHeader, Panel } from "@/components/boladid/ui-bits";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/boladid/ui-bits";
import { refereeMatch } from "@/lib/boladid-data";

const meta = "Digital match sheet, screening DSP lapangan, dan pencatatan insiden laga resmi.";

export const Route = createFileRoute("/app/referee")({
  head: () => ({ meta: [{ title: "Operasional Pertandingan & DSP | A-PSSI BoladID" }, { name: "description", content: meta }, { property: "og:title", content: "Operasional Pertandingan & DSP | A-PSSI BoladID" }, { property: "og:description", content: meta }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

const quickIncidents = ["Gol", "Kartu Kuning", "Kartu Merah", "Pergantian Pemain"];

function Page() {
  const [photoChecks, setPhotoChecks] = useState<Record<string, boolean>>({});
  const [incidents, setIncidents] = useState<Array<{ minute: number; description: string }>>([]);
  const [closed, setClosed] = useState(false);
  const [signatureOpen, setSignatureOpen] = useState(false);
  const [signatureName, setSignatureName] = useState("");
  const match = refereeMatch;

  const recordIncident = (incident: string) => {
    setIncidents((current) => [{ minute: match.minute, description: incident }, ...current]);
    toast.success(`${incident} tercatat`, { description: "Insiden ditambahkan ke berita acara pertandingan." });
  };

  const signReport = () => {
    setClosed(true);
    setSignatureOpen(false);
    toast.success("Berita acara ditandatangani", { description: `Disahkan oleh ${signatureName.trim()} · ${incidents.length} insiden tercatat.` });
  };

  return (
    <>
      <PageHeader title="Operasional Pertandingan" subtitle="Digital match sheet, screening DSP lapangan, dan pencatatan insiden laga resmi." />

      <Panel className="mb-6 overflow-hidden border-primary/30 bg-primary/5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-accent"><span className="h-2 w-2 rounded-full bg-accent" /> Laga sedang berlangsung</div>
            <h2 className="mt-3 font-display text-xl font-extrabold">{match.home} <span className="text-muted-foreground">{match.homeScore} - {match.awayScore}</span> {match.away}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{match.venue} · Kickoff {match.kickoff} · Wasit utama {match.referee}</p>
          </div>
          <div className="rounded-lg border bg-card px-4 py-3 text-right">
            <div className="text-xs font-medium uppercase text-muted-foreground">Status laga</div>
            <div className="mt-1 font-semibold">{match.period} — Menit {match.minute}&apos;</div>
            <div className="mt-1 text-xs text-accent">Berlangsung</div>
          </div>
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Panel title="Pencatatan insiden lapangan" action={<Flag className="h-4 w-4 text-muted-foreground" />}>
          <div className="grid grid-cols-2 gap-3">
            {quickIncidents.map((incident) => (
              <button key={incident} disabled={closed} onClick={() => recordIncident(incident)} className="flex min-h-20 items-center justify-center gap-2 rounded-lg border bg-background px-3 py-4 text-sm font-semibold transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50">
                <span className="text-lg text-accent">+</span>{incident}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Setiap kejadian dicatat pada menit pertandingan aktif.</p>
        </Panel>

        <Panel title="Screening Daftar Susunan Pemain">
          <Tabs defaultValue="team-0">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="team-0">{match.lineups[0]?.team ?? "Tim kandang"}</TabsTrigger>
              <TabsTrigger value="team-1">{match.lineups[1]?.team ?? "Tim tamu"}</TabsTrigger>
            </TabsList>
            {match.lineups.map((lineup, index) => <TabsContent key={lineup.team} value={`team-${index}`}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-xs">
                  <thead className="border-b uppercase text-muted-foreground"><tr><th className="py-2 pr-3 font-medium">No.</th><th className="py-2 pr-3 font-medium">Pemain</th><th className="py-2 pr-3 font-medium">Status DSP</th><th className="py-2 pr-3 font-medium">Foto</th><th className="py-2 font-medium">Football ID</th></tr></thead>
                  <tbody className="divide-y">{lineup.players.map((player) => {
                    const key = `${lineup.team}-${player.number}`;
                    const photoValid = photoChecks[key] ?? player.photoVerified;
                    return <tr key={key}>
                      <td className="py-2.5 pr-3 font-bold">{player.number}</td>
                      <td className="py-2.5 pr-3"><div className="font-semibold">{player.name}</div><div className="text-muted-foreground">{player.position}</div></td>
                      <td className="py-2.5 pr-3">{player.starter ? "Pemain inti" : "Cadangan"}</td>
                      <td className="py-2.5 pr-3"><button type="button" aria-pressed={photoValid} onClick={() => setPhotoChecks((current) => ({ ...current, [key]: !photoValid }))} className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-medium ${photoValid ? "border-success/30 bg-success/10 text-success" : "text-muted-foreground hover:bg-secondary"}`}><Check className="h-3 w-3" />{photoValid ? "Sesuai" : "Periksa"}</button></td>
                      <td className="py-2.5">{player.idValid ? <StatusBadge status="verified" /> : <StatusBadge status="revision" />}</td>
                    </tr>;
                  })}</tbody>
                </table>
              </div>
            </TabsContent>)}
          </Tabs>
        </Panel>

        <Panel title="Riwayat log insiden" className="lg:col-span-2" action={<ClipboardCheck className="h-4 w-4 text-muted-foreground" />}>
          {incidents.length ? (
            <ol className="divide-y">
              {incidents.map((incident, index) => <li key={`${incident.description}-${index}`} className="flex gap-3 py-2.5 text-sm"><span className="shrink-0 font-semibold text-accent">{incident.minute}&apos;</span><span>{incident.description}</span></li>)}
            </ol>
          ) : (
            <p className="py-3 text-sm text-muted-foreground">Belum ada insiden tercatat. Insiden baru akan muncul di sini.</p>
          )}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <span className="text-xs text-muted-foreground">{incidents.length} insiden · {closed ? `Disahkan ${signatureName}` : "Belum disahkan"}</span>
            <button disabled={closed} onClick={() => setSignatureOpen(true)} className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">{closed ? "Berita Acara Ditandatangani" : "Tutup Berita Acara Pertandingan"}</button>
          </div>
        </Panel>
      </div>

      <Dialog open={signatureOpen} onOpenChange={setSignatureOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tanda tangan digital wasit</DialogTitle>
            <DialogDescription>Pastikan data pertandingan dan {incidents.length} catatan kejadian sudah benar sebelum berita acara ditutup.</DialogDescription>
          </DialogHeader>
          <label htmlFor="referee-signature" className="grid gap-2 text-sm font-medium">Nama lengkap wasit utama
            <Input id="referee-signature" value={signatureName} onChange={(event) => setSignatureName(event.target.value)} placeholder={match.referee} />
          </label>
          <DialogFooter>
            <button onClick={() => setSignatureOpen(false)} className="rounded-md border px-4 py-2 text-sm font-semibold">Kembali</button>
            <button onClick={signReport} disabled={!signatureName.trim()} className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">Tandatangani & Tutup</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
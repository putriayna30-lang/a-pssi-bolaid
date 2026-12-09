import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Award, ClipboardCheck } from "lucide-react";
import { PageHeader, Panel } from "@/components/boladid/ui-bits";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { roster } from "@/lib/boladid-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/team")({
  head: () => ({ meta: [{ title: "Tim & Absensi — A-PSSI BoladID" }, { name: "description", content: "Roster tim dan absensi sesi latihan." }, { property: "og:title", content: "Tim & Absensi — A-PSSI BoladID" }, { property: "og:description", content: "Roster tim dan absensi sesi latihan." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

type Mark = "hadir" | "izin" | "absen";
type Dimension = "teknik" | "taktik" | "fisik" | "mental" | "sosial";
type FilanesiaReport = Record<Dimension, number> & { note: string; target: string };

const dimensions: Array<{ key: Dimension; label: string; details: string }> = [
  { key: "teknik", label: "Teknik", details: "Passing, sentuhan pertama, dribel, penyelesaian akhir" },
  { key: "taktik", label: "Taktik", details: "Pemindaian sebelum menerima bola, posisi, transisi" },
  { key: "fisik", label: "Fisik", details: "Kecepatan, kelincahan, daya tahan" },
  { key: "mental", label: "Mental", details: "Fokus, keberanian berduel, pantang menyerah" },
  { key: "sosial", label: "Sosial", details: "Komunikasi lapangan, respek kepada wasit dan rekan" },
];

const initialReport: FilanesiaReport = { teknik: 78, taktik: 72, fisik: 70, mental: 80, sosial: 85, note: "", target: "" };

function Page() {
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const [evaluatingPlayer, setEvaluatingPlayer] = useState<(typeof roster)[number] | null>(null);
  const [filanesia, setFilanesia] = useState<FilanesiaReport>(initialReport);
  const count = Object.values(marks).filter((m) => m === "hadir").length;
  return (
    <>
      <PageHeader title="U-15 Elite" subtitle="Latihan Taktik — Transisi · Hari ini 15.30" actions={<button onClick={() => toast.success("Absensi disimpan", { description: `${count} pemain hadir` })} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground">Simpan absensi</button>} />
      <Panel title={`Absensi · ${count}/${roster.length} hadir`}>
        <ul className="divide-y">
          {roster.map((p) => (
            <li key={p.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 sm:flex">
              <div className="min-w-0 sm:flex-1"><div className="font-semibold">{p.name}</div><div className="text-xs text-muted-foreground">{p.pos} · Kehadiran {p.att}% · Rating {p.rating}</div></div>
              <div className="flex flex-wrap items-center justify-end gap-1.5">
                {(["hadir", "izin", "absen"] as Mark[]).map((m) => (
                  <button key={m} onClick={() => setMarks({ ...marks, [p.name]: m })} className={cn("rounded-lg border px-3 py-2 text-xs font-semibold capitalize", marks[p.name] === m && (m === "hadir" ? "border-success bg-success text-primary-foreground" : m === "izin" ? "border-warning bg-warning text-gold-foreground" : "border-destructive bg-destructive text-destructive-foreground"))}>{m}</button>
                ))}
                <button onClick={() => { setEvaluatingPlayer(p); setFilanesia({ ...initialReport, teknik: Math.round(p.rating * 10) }); }} className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-secondary">
                  <ClipboardCheck className="h-3.5 w-3.5" />Beri Rapor Filanesia
                </button>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
      <Dialog open={Boolean(evaluatingPlayer)} onOpenChange={(open) => { if (!open) setEvaluatingPlayer(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Award className="h-5 w-5 text-accent" />Evaluasi Filanesia 5 Dimensi — {evaluatingPlayer?.name}</DialogTitle>
            <DialogDescription>Berikan penilaian perkembangan pemain pada skala 1–100.</DialogDescription>
          </DialogHeader>
          <div className="space-y-5">
            {dimensions.map(({ key, label, details }) => (
              <label key={key} className="block space-y-2">
                <span className="flex items-center justify-between gap-3 text-sm font-semibold"><span>{label}<span className="mt-0.5 block text-xs font-normal text-muted-foreground">{details}</span></span><span className="tabular-nums text-accent">{filanesia[key]}/100</span></span>
                <input type="range" min="1" max="100" value={filanesia[key]} onChange={(event) => setFilanesia((current) => ({ ...current, [key]: Number(event.target.value) }))} aria-label={`Nilai ${label}`} className="w-full accent-primary" />
              </label>
            ))}
            <label className="grid gap-2 text-sm font-medium">Catatan Kualitatif Pelatih
              <textarea value={filanesia.note} onChange={(event) => setFilanesia((current) => ({ ...current, note: event.target.value }))} rows={3} placeholder="Contoh: evaluasi sesi transisi" className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            </label>
            <label className="grid gap-2 text-sm font-medium">Target Perkembangan Mingguan
              <input value={filanesia.target} onChange={(event) => setFilanesia((current) => ({ ...current, target: event.target.value }))} placeholder="Contoh: Scanning 2x sebelum menerima bola" className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            </label>
          </div>
          <DialogFooter>
            <button onClick={() => setEvaluatingPlayer(null)} className="rounded-md border px-4 py-2 text-sm font-semibold hover:bg-secondary">Batal</button>
            <button onClick={() => { toast.success("Rapor Filanesia berhasil disimpan ke Paspor Pemain"); setEvaluatingPlayer(null); }} className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Simpan ke Paspor Digital Pemain</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/boladid/ui-bits";
import { roster } from "@/lib/boladid-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/team")({
  head: () => ({ meta: [{ title: "Tim & Absensi — A-PSSI BoladID" }, { name: "description", content: "Roster tim dan absensi sesi latihan." }, { property: "og:title", content: "Tim & Absensi — A-PSSI BoladID" }, { property: "og:description", content: "Roster tim dan absensi sesi latihan." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

type Mark = "hadir" | "izin" | "absen";

function Page() {
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const count = Object.values(marks).filter((m) => m === "hadir").length;
  return (
    <>
      <PageHeader title="U-15 Elite" subtitle="Latihan Taktik — Transisi · Hari ini 15.30" actions={<button onClick={() => toast.success("Absensi disimpan", { description: `${count} pemain hadir` })} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground">Simpan absensi</button>} />
      <Panel title={`Absensi · ${count}/${roster.length} hadir`}>
        <ul className="divide-y">
          {roster.map((p) => (
            <li key={p.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 sm:flex">
              <div className="min-w-0 sm:flex-1"><div className="font-semibold">{p.name}</div><div className="text-xs text-muted-foreground">{p.pos} · Kehadiran {p.att}% · Rating {p.rating}</div></div>
              <div className="flex gap-1.5">
                {(["hadir", "izin", "absen"] as Mark[]).map((m) => (
                  <button key={m} onClick={() => setMarks({ ...marks, [p.name]: m })} className={cn("rounded-lg border px-3 py-2 text-xs font-semibold capitalize", marks[p.name] === m && (m === "hadir" ? "border-success bg-success text-primary-foreground" : m === "izin" ? "border-warning bg-warning text-gold-foreground" : "border-destructive bg-destructive text-destructive-foreground"))}>{m}</button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}

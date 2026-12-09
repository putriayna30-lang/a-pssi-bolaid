import { createFileRoute } from "@tanstack/react-router";
import { Trophy } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { PageHeader, Panel } from "@/components/boladid/ui-bits";
import { skills, timeline } from "@/lib/boladid-data";

export const Route = createFileRoute("/app/journey")({
  head: () => ({ meta: [{ title: "Journey — A-PSSI BoladID" }, { name: "description", content: "Perjalanan sepakbola: tim, latihan, pertandingan, dan perkembangan." }, { property: "og:title", content: "Journey — A-PSSI BoladID" }, { property: "og:description", content: "Perjalanan sepakbola: tim, latihan, pertandingan, dan perkembangan." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

function Page() {
  return (
    <>
      <PageHeader title="Journey Rizky" subtitle="Riwayat tetap milik pemain, lintas organisasi." />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Panel title="Timeline">
          <ol className="relative ml-2 border-l-2 border-border">
            {timeline.map((t) => (
              <li key={t.title} className="mb-6 ml-5 last:mb-0">
                <span className="absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full bg-accent ring-4 ring-card" />
                <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t.date} · {t.kind}</div>
                <div className="font-semibold">{t.title}</div>
              </li>
            ))}
          </ol>
        </Panel>
        <div className="space-y-6">
          <Panel title="Area keterampilan">
            {skills.map((s) => (<div key={s.area} className="mb-3"><div className="mb-1 flex justify-between text-sm"><span>{s.area}</span><b>{s.value}</b></div><Progress value={s.value} /></div>))}
          </Panel>
          <Panel title="Target pengembangan">
            <ul className="space-y-2 text-sm"><li className="rounded-lg bg-secondary p-3">Scanning 2x sebelum menerima bola — <b>Dalam progres</b></li><li className="rounded-lg bg-secondary p-3">Sprint 30m &lt; 4,6 detik — <b>Tercapai</b></li></ul>
          </Panel>
          <Panel title="Prestasi" action={<Trophy className="h-4 w-4 text-gold" />}><p className="text-sm">Top skor Festival U-15 Bandung 2026 · Pemain terbaik bulan Oktober</p></Panel>
        </div>
      </div>
    </>
  );
}

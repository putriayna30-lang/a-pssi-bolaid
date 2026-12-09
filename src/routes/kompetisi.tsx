import { createFileRoute } from "@tanstack/react-router";
import { PublicShell } from "@/components/boladid/public-shell";
import { Panel } from "@/components/boladid/ui-bits";
import { competitions, standings } from "@/lib/boladid-data";

export const Route = createFileRoute("/kompetisi")({
  head: () => ({ meta: [{ title: "Kompetisi — A-PSSI BoladID" }, { name: "description", content: "Direktori kompetisi sepakbola usia muda: jadwal, hasil, dan klasemen." }, { property: "og:title", content: "Kompetisi — A-PSSI BoladID" }, { property: "og:description", content: "Direktori kompetisi sepakbola usia muda: jadwal, hasil, dan klasemen." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Page,
});

function Page() {
  return (
    <PublicShell>
      <div className="bg-hero text-primary-foreground">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <h1 className="font-display text-4xl font-black">Kompetisi</h1>
          <p className="mt-2 text-primary-foreground/75">Jadwal, hasil, dan klasemen kompetisi grassroots di seluruh Indonesia.</p>
        </div>
      </div>
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 lg:grid-cols-[1fr_420px]">
        <div className="space-y-3">
          {competitions.map((c) => (
            <div key={c.name} className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 rounded-xl border bg-card p-5">
              <div className="min-w-0">
                <div className="font-display text-lg font-bold">{c.name}</div>
                <div className="text-sm text-muted-foreground">{c.org} · {c.teams} tim · {c.date}</div>
              </div>
              <span className="self-start rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">{c.status}</span>
            </div>
          ))}
        </div>
        <Panel title="Klasemen · Liga Grassroots Jabar U-15">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted-foreground"><tr><th className="py-2 text-left">#</th><th className="text-left">Tim</th><th>M</th><th>M-S-K</th><th>Poin</th></tr></thead>
            <tbody>
              {standings.map((s, i) => (
                <tr key={s.team} className="border-t">
                  <td className="py-2.5 font-semibold">{i + 1}</td><td className="font-medium">{s.team}</td>
                  <td className="text-center">{s.p}</td><td className="text-center text-muted-foreground">{s.w}-{s.d}-{s.l}</td>
                  <td className="text-center font-display font-extrabold text-primary">{s.pts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>
    </PublicShell>
  );
}

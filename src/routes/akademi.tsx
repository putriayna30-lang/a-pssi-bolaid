import { createFileRoute } from "@tanstack/react-router";
import { BadgeCheck, MapPin } from "lucide-react";
import { PublicShell } from "@/components/boladid/public-shell";
import { academies } from "@/lib/boladid-data";

export const Route = createFileRoute("/akademi")({
  head: () => ({ meta: [{ title: "Akademi & Klub — A-PSSI BoladID" }, { name: "description", content: "Direktori akademi, SSB, dan klub sepakbola usia muda yang terdaftar." }, { property: "og:title", content: "Akademi & Klub — A-PSSI BoladID" }, { property: "og:description", content: "Direktori akademi, SSB, dan klub sepakbola usia muda yang terdaftar." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Page,
});

function Page() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-6xl px-4 py-12">
        <h1 className="font-display text-4xl font-black text-foreground">Akademi & Klub</h1>
        <p className="mt-2 text-muted-foreground">Profil publik hanya menampilkan informasi yang telah disetujui organisasi.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {academies.map((a) => (
            <div key={a.name} className="rounded-xl border bg-card p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-primary font-display font-black text-gold">{a.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}</div>
                {a.verified && <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-1 text-xs font-semibold text-success"><BadgeCheck className="h-3.5 w-3.5" /> Terverifikasi</span>}
              </div>
              <div className="mt-4 font-display text-lg font-bold">{a.name}</div>
              <div className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="h-3.5 w-3.5" /> {a.city} · {a.groups} · {a.players} pemain</div>
            </div>
          ))}
        </div>
      </div>
    </PublicShell>
  );
}

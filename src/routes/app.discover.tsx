import { createFileRoute } from "@tanstack/react-router";
import { BadgeCheck, GraduationCap } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/boladid/ui-bits";
import { academies, competitions } from "@/lib/boladid-data";

export const Route = createFileRoute("/app/discover")({
  head: () => ({ meta: [{ title: "Jelajah — A-PSSI BoladID" }, { name: "description", content: "Temukan akademi, kompetisi, event, dan kursus." }, { property: "og:title", content: "Jelajah — A-PSSI BoladID" }, { property: "og:description", content: "Temukan akademi, kompetisi, event, dan kursus." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

const courses = [{ t: "Kursus Lisensi D Nasional", d: "Jan 2027 · Bandung" }, { t: "Safeguarding Anak dalam Sepakbola", d: "Online · 4 jam" }, { t: "Metodologi Latihan Usia Dini", d: "Feb 2027 · Jakarta" }];

function Page() {
  return (
    <>
      <PageHeader title="Jelajah" subtitle="Akademi, kompetisi, dan edukasi di sekitar Anda." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Kompetisi">
          <ul className="divide-y">{competitions.map((c) => (<li key={c.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"><div className="min-w-0"><div className="truncate font-semibold">{c.name}</div><div className="text-xs text-muted-foreground">{c.org} · {c.date}</div></div><span className="text-xs font-semibold text-primary">{c.status}</span></li>))}</ul>
        </Panel>
        <Panel title="Akademi & Klub">
          <ul className="divide-y">{academies.map((a) => (<li key={a.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"><div className="min-w-0"><div className="flex items-center gap-1 font-semibold">{a.name}{a.verified && <BadgeCheck className="h-4 w-4 text-success" />}</div><div className="text-xs text-muted-foreground">{a.city} · {a.groups}</div></div><button onClick={() => toast.success("Permintaan afiliasi terkirim", { description: a.name })} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">Ajukan</button></li>))}</ul>
        </Panel>
        <Panel title="Edukasi & kursus" className="lg:col-span-2">
          <div className="grid gap-3 sm:grid-cols-3">{courses.map((c) => (<div key={c.t} className="rounded-lg bg-secondary p-4"><GraduationCap className="h-5 w-5 text-accent" /><div className="mt-2 font-semibold">{c.t}</div><div className="text-xs text-muted-foreground">{c.d}</div></div>))}</div>
        </Panel>
      </div>
    </>
  );
}

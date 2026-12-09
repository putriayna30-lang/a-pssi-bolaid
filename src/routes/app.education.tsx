import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { BookOpen, CalendarDays, Download, GraduationCap } from "lucide-react";
import { PageHeader, Panel, StatusBadge } from "@/components/boladid/ui-bits";
import { Progress } from "@/components/ui/progress";
import { courses } from "@/lib/boladid-data";

const meta = "Katalog edukasi, pengembangan profesional berkelanjutan, dan lisensi kepelatihan APSSI.";
const modules = [
  { title: "Prinsip Bermain Filanesia", section: "Filosofi & prinsip permainan", summary: "Ringkasan simulasi: pengenalan prinsip permainan, fase menyerang dan bertahan, serta transisi untuk pembinaan pemain muda." },
  { title: "Rancangan Sesi Latihan Usia Muda", section: "Perencanaan latihan", summary: "Ringkasan simulasi: tujuan sesi, tahapan pemanasan, latihan inti, permainan, dan refleksi setelah latihan." },
  { title: "Tahapan Pembinaan U-13 sampai U-17", section: "Kurikulum kelompok usia", summary: "Ringkasan simulasi: penyesuaian sasaran teknik, taktik, fisik, dan sosial berdasarkan tahap perkembangan pemain." },
];

export const Route = createFileRoute("/app/education")({
  head: () => ({ meta: [{ title: "Akademi & Lisensi APSSI | A-PSSI BoladID" }, { name: "description", content: meta }, { property: "og:title", content: "Akademi & Lisensi APSSI | A-PSSI BoladID" }, { property: "og:description", content: meta }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

function Page() {
  const [registered, setRegistered] = useState<string[]>([]);

  const downloadModule = (module: (typeof modules)[number]) => {
    const file = new Blob([`${module.title}\n${module.section}\n\n${module.summary}\n\nRingkasan simulasi untuk prototipe A-PSSI BoladID. Bukan dokumen kurikulum resmi.`], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${module.title.toLowerCase().replaceAll(" ", "-")}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Ringkasan modul diunduh");
  };

  return (
    <>
      <PageHeader title="Akademi & Lisensi APSSI" subtitle="Pengembangan kompetensi dan pembelajaran berkelanjutan insan sepak bola." />
      <Panel className="mb-6 border-primary/30 bg-primary/5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border bg-card text-accent"><GraduationCap className="h-5 w-5" /></div><div><div className="text-xs font-semibold uppercase text-muted-foreground">Lisensi aktif</div><h2 className="mt-1 font-display text-xl font-extrabold">Lisensi C AFC</h2><p className="mt-1 text-sm text-muted-foreground">Berlaku sampai 31 Desember 2027</p></div></div>
          <StatusBadge status="verified" />
        </div>
        <div className="mt-5 border-t pt-4">
          <div className="mb-2 flex items-center justify-between gap-3 text-sm"><span className="font-semibold">Progres CPD tahunan</span><span className="font-bold">18 / 25 jam</span></div>
          <Progress value={72} aria-label="Progres CPD 18 dari 25 jam" />
          <p className="mt-2 text-xs text-muted-foreground">7 jam pengembangan profesional berkelanjutan tersisa untuk periode ini.</p>
        </div>
      </Panel>

      <div className="grid gap-6">
        <Panel title="Katalog kursus & workshop">
          <div className="grid gap-3 lg:grid-cols-3">
            {courses.map((course) => {
              const isRegistered = registered.includes(course.title);
              return <article key={course.title} className="flex flex-col rounded-lg border bg-background p-4">
                <div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold uppercase text-accent">{course.category}</span>{isRegistered ? <StatusBadge status="verified" /> : <span className="rounded-full bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">{course.status}</span>}</div>
                <h3 className="mt-3 font-display text-base font-bold">{course.title}</h3>
                <div className="mt-3 space-y-2 text-xs text-muted-foreground"><p className="flex items-center gap-2"><CalendarDays className="h-3.5 w-3.5" />{course.date}</p><p>{course.format}</p><p>{course.seats}</p></div>
                <button disabled={isRegistered} onClick={() => { setRegistered((current) => [...current, course.title]); toast.success("Pendaftaran kursus dicatat", { description: course.title }); }} className="mt-4 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">{isRegistered ? "Terdaftar" : "Daftar Kursus"}</button>
              </article>;
            })}
          </div>
        </Panel>

        <Panel title="Repositori modul Filanesia" action={<BookOpen className="h-4 w-4 text-muted-foreground" />}>
          <ul className="divide-y">
            {modules.map((module) => <li key={module.title} className="flex flex-wrap items-center gap-3 py-4">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-secondary text-accent"><BookOpen className="h-4 w-4" /></div>
              <div className="min-w-0 flex-1"><div className="font-semibold">{module.title}</div><div className="text-xs text-muted-foreground">{module.section}</div></div>
              <button onClick={() => downloadModule(module)} className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-semibold hover:bg-secondary"><Download className="h-4 w-4" /> Unduh Ringkasan</button>
            </li>)}
          </ul>
          <p className="mt-3 border-t pt-3 text-xs text-muted-foreground">Berkas yang tersedia merupakan ringkasan simulasi prototipe. Untuk dokumen kurikulum resmi, gunakan kanal pembelajaran APSSI.</p>
        </Panel>
      </div>
    </>
  );
}
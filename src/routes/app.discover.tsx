import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BadgeCheck, GraduationCap } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/boladid/ui-bits";
import { fetchCPDCourses, fetchPublicAcademies, fetchPublicCompetitions, type CPDCourse, type PublicAcademy, type PublicCompetition } from "@/lib/data-adapter";

export const Route = createFileRoute("/app/discover")({
  head: () => ({ meta: [{ title: "Jelajah — A-PSSI BoladID" }, { name: "description", content: "Temukan akademi, kompetisi, event, dan kursus." }, { property: "og:title", content: "Jelajah — A-PSSI BoladID" }, { property: "og:description", content: "Temukan akademi, kompetisi, event, dan kursus." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

function Page() {
  const [competitionsList, setCompetitionsList] = useState<PublicCompetition[]>([]);
  const [academiesList, setAcademiesList] = useState<PublicAcademy[]>([]);
  const [courses, setCourses] = useState<CPDCourse[]>([]);

  useEffect(() => {
    void Promise.all([fetchPublicCompetitions(), fetchPublicAcademies(), fetchCPDCourses()]).then(([competitionRows, academyRows, courseResult]) => {
      setCompetitionsList(competitionRows);
      setAcademiesList(academyRows);
      setCourses(courseResult.courses.filter((course) => course.status === "open"));
    });
  }, []);

  return (
    <>
      <PageHeader title="Jelajah" subtitle="Akademi, kompetisi, dan edukasi di sekitar Anda." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Kompetisi">
          {competitionsList.length ? <ul className="divide-y">{competitionsList.map((c) => (<li key={c.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"><div className="min-w-0"><div className="truncate font-semibold">{c.name}</div><div className="text-xs text-muted-foreground">{c.org} · {c.date}</div></div><span className="text-xs font-semibold text-primary">{c.status}</span></li>))}</ul> : <p className="py-3 text-sm text-muted-foreground">Belum ada kompetisi yang dipublikasikan.</p>}
        </Panel>
        <Panel title="Akademi & Klub">
          {academiesList.length ? <ul className="divide-y">{academiesList.map((a) => (<li key={a.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"><div className="min-w-0"><div className="flex items-center gap-1 font-semibold">{a.name}{a.verified && <BadgeCheck className="h-4 w-4 text-success" />}</div><div className="text-xs text-muted-foreground">{a.city} · {a.groups}</div></div></li>))}</ul> : <p className="py-3 text-sm text-muted-foreground">Belum ada akademi yang menyetujui publikasi.</p>}
        </Panel>
        <Panel title="Edukasi & kursus" className="lg:col-span-2">
          {courses.length ? <div className="grid gap-3 sm:grid-cols-3">{courses.map((course) => (<div key={course.id} className="rounded-lg bg-secondary p-4"><GraduationCap className="h-5 w-5 text-accent" /><div className="mt-2 font-semibold">{course.title}</div><div className="text-xs text-muted-foreground">{course.dateStart} · {course.format} · {course.cpdHours} jam CPD</div></div>))}</div> : <p className="py-3 text-sm text-muted-foreground">Belum ada kursus CPD yang dibuka.</p>}
        </Panel>
      </div>
    </>
  );
}

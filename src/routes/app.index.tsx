import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, Building2, CalendarDays, ClipboardCheck, MessageSquareQuote, ShieldCheck, Trophy, Users } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { PageHeader, Panel, Stat, StatusBadge } from "@/components/boladid/ui-bits";
import { useRole } from "@/components/boladid/role-context";
import { applications, orgQueue, person, refereeMatch, roles, roster, schedule, scoutProfiles, screeningDocs, skills, weeklyFixtures } from "@/lib/boladid-data";

export const Route = createFileRoute("/app/")({
  head: () => ({ meta: [{ title: "Beranda — A-PSSI BoladID" }, { name: "description", content: "Dasbor workspace A-PSSI BoladID." }, { property: "og:title", content: "Beranda — A-PSSI BoladID" }, { property: "og:description", content: "Dasbor workspace A-PSSI BoladID." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Dashboard,
});

function Schedule() {
  return (
    <Panel title="Jadwal mendatang" action={<CalendarDays className="h-4 w-4 text-muted-foreground" />}>
      <ul className="space-y-3">
        {schedule.map((s) => (
          <li key={s.title} className="grid grid-cols-[64px_minmax(0,1fr)] gap-3">
            <div className="rounded-lg bg-secondary py-2 text-center"><div className="text-[10px] font-semibold uppercase text-muted-foreground">{s.day}</div><div className="font-display font-extrabold">{s.time}</div></div>
            <div className="min-w-0"><div className="truncate font-semibold">{s.title}</div><div className="text-xs text-muted-foreground">{s.type} · {s.place}</div></div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function Skills() {
  return (
    <Panel title="Perkembangan">
      <div className="space-y-3">
        {skills.map((s) => (
          <div key={s.area}><div className="mb-1 flex justify-between text-sm"><span>{s.area}</span><span className="font-semibold">{s.value}</span></div><Progress value={s.value} /></div>
        ))}
      </div>
    </Panel>
  );
}

function PlayerHome() {
  return (
    <>
      <PageHeader title={`Halo, ${person.name.split(" ")[0]}!`} subtitle={`${person.team} · ${person.org}`} />
      <div className="grid gap-4 sm:grid-cols-4">
        <Stat label="Kehadiran" value="96%" hint="30 hari terakhir" /><Stat label="Pertandingan" value="14" hint="Musim ini" />
        <Stat label="Gol" value="9" hint="+2 bulan ini" /><Stat label="Rating" value="7.8" hint="Rata-rata" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Schedule />
        <Panel title="Feedback terbaru" action={<MessageSquareQuote className="h-4 w-4 text-muted-foreground" />}>
          <blockquote className="text-sm">"Visi umpan sudah sangat baik. Fokus berikutnya: scanning sebelum menerima bola dan kecepatan transisi bertahan."</blockquote>
          <div className="mt-3 text-xs text-muted-foreground">Coach Dimas Saputra · 2 hari lalu</div>
        </Panel>
      </div>
      <div className="mt-6"><Skills /></div>
    </>
  );
}

function ParentHome() {
  const kids = [{ name: "Rizky Pratama", team: "U-15 Elite · SSB Garuda Muda", att: 96 }, { name: "Nadia Pratama", team: "U-10 Putri · SSB Garuda Muda", att: 88 }];
  return (
    <>
      <PageHeader title="Ringkasan Keluarga" subtitle="Akses wali terverifikasi untuk 2 anak" />
      <div className="grid gap-4 md:grid-cols-2">
        {kids.map((k) => (
          <Panel key={k.name}>
            <div className="flex items-center gap-3"><div className="grid h-12 w-12 place-items-center rounded-full bg-primary font-display font-bold text-gold">{k.name.split(" ").map((w) => w[0]).join("")}</div>
              <div><div className="font-display font-bold">{k.name}</div><div className="text-xs text-muted-foreground">{k.team}</div></div></div>
            <div className="mt-4 text-sm">Kehadiran {k.att}%</div><Progress value={k.att} className="mt-1" />
          </Panel>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Schedule />
        <Panel title="Menunggu persetujuan Anda" action={<Link to="/app/inbox" className="text-sm font-semibold text-accent">Buka</Link>}>
          <ul className="space-y-3 text-sm"><li className="rounded-lg border p-3">Publikasi foto pertandingan · <span className="text-muted-foreground">Rizky</span></li><li className="rounded-lg border p-3">Undangan seleksi Asprov Jabar · <span className="text-muted-foreground">Rizky</span></li></ul>
        </Panel>
      </div>
    </>
  );
}

function CoachHome() {
  return (
    <>
      <PageHeader title="Dasbor Pelatih" subtitle="U-15 Elite · SSB Garuda Muda" actions={<Link to="/app/team" className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground">Mulai absensi</Link>} />
      <div className="grid gap-4 sm:grid-cols-4"><Stat label="Pemain" value="22" /><Stat label="Sesi minggu ini" value="3" /><Stat label="Asesmen tertunda" value="5" /><Stat label="KTA APSSI" value="Aktif" hint="s.d. Des 2027" /></div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Schedule />
        <Panel title="Snapshot tim" action={<Users className="h-4 w-4 text-muted-foreground" />}>
          <ul className="divide-y text-sm">{roster.slice(0, 5).map((p) => (<li key={p.name} className="flex justify-between py-2"><span>{p.name} <span className="text-muted-foreground">· {p.pos}</span></span><span className="font-semibold">{p.rating}</span></li>))}</ul>
        </Panel>
      </div>
    </>
  );
}

function AcademyHome() {
  return (
    <>
      <PageHeader
        title="SSB Garuda Muda"
        subtitle="Organisasi terverifikasi · Bandung"
        actions={<Link to="/app/academy" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Pusat SSB & Legalitas</Link>}
      />
      <div className="grid gap-4 sm:grid-cols-4"><Stat label="Pemain aktif" value="186" /><Stat label="Tim" value="9" /><Stat label="Pelatih" value="14" hint="12 ber-KTA APSSI" /><Stat label="Iuran terbayar" value="84%" hint="Desember" /></div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Permintaan afiliasi" action={<Link to="/app/review" className="text-sm font-semibold text-accent">Kelola</Link>}>
          <ul className="space-y-2 text-sm"><li className="flex justify-between rounded-lg border p-3"><span>Arkan Maulana · U-12</span><StatusBadge status="pending" /></li><li className="flex justify-between rounded-lg border p-3"><span>Raka Firmansyah · U-15</span><StatusBadge status="pending" /></li><li className="flex justify-between rounded-lg border p-3"><span>Coach Lukman · Pelatih</span><StatusBadge status="revision" /></li></ul>
        </Panel>
        <Schedule />
      </div>
    </>
  );
}

function GovHome({ kind }: { kind: "apssi" | "pssi" }) {
  const list = kind === "apssi" ? applications : orgQueue;
  return (
    <>
      <PageHeader title={kind === "apssi" ? "Dasbor APSSI" : "Dasbor Asprov Jawa Barat"} subtitle={roles[kind].scope} actions={<Link to="/app/review" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Antrian review</Link>} />
      <div className="grid gap-4 sm:grid-cols-4">
        {kind === "apssi" ? (<><Stat label="Anggota aktif" value="12.480" /><Stat label="Menunggu review" value="38" /><Stat label="KTA terbit bulan ini" value="412" /><Stat label="Perlu perpanjangan" value="1.206" hint="< 60 hari" /></>) : (<><Stat label="Organisasi terdaftar" value="642" /><Stat label="Verifikasi tertunda" value="17" /><Stat label="Kompetisi aktif" value="23" /><Stat label="Pemain terdaftar" value="48.910" /></>)}
      </div>
      <Panel title="Antrian terbaru" className="mt-6" action={<ClipboardCheck className="h-4 w-4 text-muted-foreground" />}>
        <ul className="divide-y">{list.map((a) => (<li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"><div className="min-w-0"><div className="truncate font-semibold">{a.name}</div><div className="text-xs text-muted-foreground">{a.type} · {a.region} · {a.submitted}</div></div><StatusBadge status={a.status} /></li>))}</ul>
      </Panel>
    </>
  );
}

function RefereeHome() {
  return (
    <>
      <PageHeader title="Dasbor Wasit" subtitle={roles.referee.scope} actions={<Link to="/app/referee" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Buka lembar pertandingan</Link>} />
      <div className="grid gap-3 sm:grid-cols-3"><Stat label="Laga hari ini" value="1" hint="Penugasan aktif" /><Stat label="Berita acara terbuka" value="1" hint="Stadion Arcamanik" /><Stat label="Lisensi" value="C1 Nasional" hint="Aktif s.d. Des 2027" /></div>
      <Panel title="Laga berikutnya" className="mt-6" action={<ClipboardCheck className="h-4 w-4 text-muted-foreground" />}>
        <div className="flex flex-wrap items-center justify-between gap-4"><div><div className="font-display text-lg font-bold">{refereeMatch.home} vs {refereeMatch.away}</div><div className="mt-1 text-sm text-muted-foreground">{refereeMatch.venue} · Kickoff {refereeMatch.kickoff}</div><div className="mt-1 text-xs text-accent">{refereeMatch.period} · Menit {refereeMatch.minute}&apos;</div></div><Link to="/app/referee" className="rounded-md border px-3 py-2 text-sm font-semibold hover:bg-secondary">Kelola DSP</Link></div>
      </Panel>
    </>
  );
}

function CompetitionHome() {
  const pending = screeningDocs.filter((document) => document.status === "pending" || document.status === "revision").length;
  return (
    <>
      <PageHeader title="Dasbor Penyelenggara" subtitle={roles.competition.scope} actions={<Link to="/app/competition" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Pusat turnamen</Link>} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Stat label="Tim peserta" value="24" /><Stat label="Pemain lolos" value="432" /><Stat label="Laga pekan ini" value="8" /><Stat label="Antrean berkas" value={String(pending)} hint="Butuh keputusan" /></div>
      <Panel title="Jadwal pekan ini" className="mt-6" action={<Trophy className="h-4 w-4 text-muted-foreground" />}>
        <ul className="divide-y">{weeklyFixtures.slice(0, 3).map((fixture) => <li key={fixture.match} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><div className="font-semibold">{fixture.match}</div><div className="text-xs text-muted-foreground">{fixture.kickoff} · {fixture.venue}</div></div><span className="text-xs font-medium text-muted-foreground">{fixture.status}</span></li>)}</ul>
      </Panel>
    </>
  );
}

function ScoutHome() {
  return (
    <>
      <PageHeader title="Watchlist Pemandu Bakat" subtitle={roles.scout.scope} actions={<Link to="/app/scout" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Buka Talent Radar</Link>} />
      <div className="grid gap-3 sm:grid-cols-3"><Stat label="Pantauan utama" value="2" hint="Prioritas A" /><Stat label="Agenda pekan ini" value="3" hint="Festival dan laga" /><Stat label="Prospek tersimpan" value={String(scoutProfiles.length)} /></div>
      <Panel title="Prioritas pantauan" className="mt-6" action={<Users className="h-4 w-4 text-muted-foreground" />}>
        <ul className="divide-y">{scoutProfiles.slice(0, 3).map((profile) => <li key={profile.name} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><div className="font-semibold">{profile.name}</div><div className="text-xs text-muted-foreground">{profile.club} · {profile.position} · {profile.goals} gol / {profile.assists} assist</div></div><span className="rounded-full bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent">Potensi {profile.potential}</span></li>)}</ul>
      </Panel>
    </>
  );
}

function ClubHome() {
  return (
    <>
      <PageHeader title="Akademi Elit Pro U-16" subtitle={roles.club.scope} actions={<Link to="/app/team" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Kelola skuad</Link>} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Stat label="Pemain terdaftar" value="32" hint="U-16 Elite" /><Stat label="Pemain terverifikasi" value="29" /><Stat label="Pelatih berlisensi" value="4" /><Stat label="Kompetisi aktif" value="2" /></div>
      <Panel title="Kesiapan administrasi skuad" className="mt-6" action={<Building2 className="h-4 w-4 text-muted-foreground" />}>
        <p className="text-sm text-muted-foreground">29 dari 32 pemain memiliki Football ID aktif. Tiga berkas masih memerlukan verifikasi sebelum pendaftaran kompetisi.</p>
        <Link to="/app/football-id" className="mt-4 inline-flex rounded-md border px-3 py-2 text-sm font-semibold hover:bg-secondary">Tinjau registrasi pemain</Link>
      </Panel>
    </>
  );
}

function AdminHome() {
  return (
    <>
      <PageHeader title="Sistem Metrik Platform" subtitle={roles.admin.scope} actions={<Link to="/app/admin" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Buka Konsol Admin</Link>} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Stat label="Pengguna" value="48.910" hint="Seluruh Indonesia" /><Stat label="Integrasi tersinkron" value="2 / 3" /><Stat label="Audit hari ini" value="1.284" /><Stat label="Ketersediaan" value="99,96%" hint="30 hari terakhir" /></div>
      <Panel title="Kesehatan layanan" className="mt-6" action={<Activity className="h-4 w-4 text-muted-foreground" />}>
        <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2 text-sm"><ShieldCheck className="h-4 w-4 text-success" /> NIK Dukcapil dan KTA APSSI tersinkron</div><Link to="/app/admin" className="text-sm font-semibold text-accent">Tinjau integritas data</Link></div>
      </Panel>
    </>
  );
}

function Dashboard() {
  const { role } = useRole();
  if (role === "parent") return <ParentHome />;
  if (role === "coach") return <CoachHome />;
  if (role === "academy") return <AcademyHome />;
  if (role === "apssi" || role === "pssi") return <GovHome kind={role} />;
  if (role === "referee") return <RefereeHome />;
  if (role === "competition") return <CompetitionHome />;
  if (role === "scout") return <ScoutHome />;
  if (role === "club") return <ClubHome />;
  if (role === "admin") return <AdminHome />;
  return <PlayerHome />;
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, BadgeCheck, GraduationCap, IdCard, LineChart, QrCode, ShieldCheck, Trophy, Users } from "lucide-react";
import { PublicShell } from "@/components/boladid/public-shell";
import { logos } from "@/components/boladid/brand";
import { fetchPublicCompetitions, type PublicCompetition } from "@/lib/data-adapter";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Ekosistem Sepakbola Usia Muda Indonesia — A-PSSI BoladID" }, { name: "description", content: "Satu Football ID untuk pemain, orang tua, pelatih, akademi, dan asosiasi sepakbola akar rumput Indonesia." }, { property: "og:title", content: "Ekosistem Sepakbola Usia Muda Indonesia — A-PSSI BoladID" }, { property: "og:description", content: "Satu Football ID untuk pemain, orang tua, pelatih, akademi, dan asosiasi sepakbola akar rumput Indonesia." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Home,
});

const features = [
  { icon: IdCard, title: "Satu Football ID", text: "Satu orang, satu identitas sepakbola — dengan banyak peran dan afiliasi." },
  { icon: LineChart, title: "Journey Pemain", text: "Latihan, absensi, pertandingan, dan perkembangan tercatat sepanjang karier." },
  { icon: ShieldCheck, title: "Perlindungan Anak", text: "Persetujuan wali, data minimum, dan akses yang dapat dicabut kapan saja." },
  { icon: BadgeCheck, title: "KTA Digital APSSI", text: "Keanggotaan pelatih terverifikasi dengan QR yang dapat dicek publik." },
  { icon: Trophy, title: "Kompetisi Terhubung", text: "Jadwal, hasil, dan klasemen kompetisi grassroots dalam satu portal." },
  { icon: GraduationCap, title: "Edukasi Pelatih", text: "Kursus, lisensi, dan pengembangan profesi yang terdokumentasi." },
];

const audiences = ["Pemain", "Orang Tua", "Pelatih", "Akademi/SSB", "Klub", "Wasit", "Scout", "Asosiasi"];

function Home() {
  const [competitions, setCompetitions] = useState<PublicCompetition[]>([]);
  const [competitionsLoading, setCompetitionsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void fetchPublicCompetitions().then((rows) => {
      if (active) setCompetitions(rows);
    }).finally(() => {
      if (active) setCompetitionsLoading(false);
    });
    return () => { active = false; };
  }, []);

  return (
    <PublicShell>
      <section className="bg-hero text-primary-foreground">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-[1.15fr_1fr] md:py-24">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary-foreground/20 bg-primary-foreground/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-gold">
              Youth & Grassroots Football Ecosystem
            </div>
            <h1 className="font-display text-4xl font-black leading-[1.02] tracking-tight md:text-6xl">
              Setiap perjalanan sepakbola dimulai dengan <span className="text-gold">satu identitas.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base text-primary-foreground/80 md:text-lg">
              A-PSSI BoladID menghubungkan pemain, orang tua, pelatih, akademi, dan asosiasi dalam satu platform yang aman, transparan, dan berpusat pada pemain.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/daftar" className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-3 font-semibold text-accent-foreground shadow-elegant hover:opacity-90">
                Buat Football ID <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/verifikasi" className="inline-flex items-center gap-2 rounded-lg border border-primary-foreground/30 px-5 py-3 font-semibold hover:bg-primary-foreground/10">
                <QrCode className="h-4 w-4" /> Verifikasi KTA
              </Link>
            </div>
            <div className="mt-10 flex items-center gap-4 text-xs text-primary-foreground/70">
              <img src={logos.pssi} alt="Logo PSSI" className="h-12 w-12 rounded-full bg-card object-contain p-1" />
              <img src={logos.apssi} alt="Logo APSSI" className="h-12 w-12 rounded-full bg-card object-contain p-1" />
              <span className="max-w-xs">Dirancang untuk ekosistem PSSI & Asosiasi Pelatih Sepakbola Seluruh Indonesia.</span>
            </div>
          </div>

          <div className="mx-auto w-full max-w-sm rounded-2xl border border-primary-foreground/20 bg-primary-foreground/10 p-7">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-gold">Football ID</span>
              <img src={logos.pssi} alt="" className="h-9 w-9 rounded-full bg-card object-contain p-0.5" />
            </div>
            <div className="mt-10 grid h-16 w-16 place-items-center rounded-xl bg-primary-foreground/15">
              <IdCard className="h-8 w-8 text-gold" />
            </div>
            <p className="mt-5 font-display text-xl font-bold">Identitas pemain terverifikasi</p>
            <p className="mt-2 text-sm text-primary-foreground/75">Data identitas hanya tampil untuk akun yang telah terdaftar dan terverifikasi.</p>
            <Link to="/verifikasi" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-gold hover:underline">
              Periksa status identitas <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-8 gap-y-2 px-4 py-5 text-sm font-semibold text-muted-foreground">
          <Users className="h-4 w-4 text-accent" />
          {audiences.map((a) => <span key={a}>{a}</span>)}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="font-display text-3xl font-black tracking-tight text-foreground md:text-4xl">Satu platform, banyak ruang kerja.</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">Peran bukan akun terpisah. Berpindah konteks — pemain, wali, pelatih, organisasi, atau asosiasi — tanpa mengubah identitas utama Anda.</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="rounded-xl border bg-card p-6 transition-shadow hover:shadow-elegant">
              <div className="grid h-11 w-11 place-items-center rounded-lg bg-primary text-gold"><f.icon className="h-5 w-5" /></div>
              <h3 className="mt-4 font-display text-lg font-bold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-secondary">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-display text-3xl font-black tracking-tight">Kompetisi berlangsung</h2>
            <Link to="/kompetisi" className="shrink-0 text-sm font-semibold text-accent">Lihat semua →</Link>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {competitionsLoading ? <p className="text-sm text-muted-foreground">Memuat kompetisi...</p> : competitions.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada kompetisi yang dipublikasikan.</p>
            ) : competitions.slice(0, 4).map((c) => (
              <div key={c.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-xl border bg-card p-5">
                <div className="min-w-0">
                  <div className="truncate font-display font-bold">{c.name}</div>
                  <div className="text-sm text-muted-foreground">{c.org} · {c.teams === null ? "Jumlah tim belum tercatat" : `${c.teams} tim`} · {c.date}</div>
                </div>
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">{c.status}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 text-center">
        <h2 className="font-display text-3xl font-black tracking-tight md:text-4xl">Siap memulai perjalanan?</h2>
        <p className="mx-auto mt-2 max-w-xl text-muted-foreground">Daftar dalam beberapa menit. Data anak dilindungi sejak desain.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/daftar" className="rounded-lg bg-accent px-5 py-3 font-semibold text-accent-foreground">Daftar sekarang</Link>
          <Link to="/app" className="rounded-lg border px-5 py-3 font-semibold">Buka Workspace</Link>
        </div>
      </section>
    </PublicShell>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CreditCard, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel, StatusBadge } from "@/components/boladid/ui-bits";
import { logos } from "@/components/boladid/brand";
import { fetchPlayerProfile, type PlayerProfile } from "@/lib/data-adapter";

export const Route = createFileRoute("/app/football-id")({
  head: () => ({ meta: [
    { title: "Football ID Saya — A-PSSI BoladID" },
    { name: "description", content: "Identitas pemain pribadi, afiliasi tim, dan status pemeriksaan Football ID." },
    { property: "og:title", content: "Football ID Saya — A-PSSI BoladID" },
    { property: "og:description", content: "Kartu identitas pemain dan status verifikasi dari akun BoladID." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }), component: Page,
});

function Page() {
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = async () => {
    setLoading(true); setError("");
    try { setProfile(await fetchPlayerProfile()); } catch { setError("Identitas belum dapat dimuat. Coba kembali."); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  if (loading) return <p role="status">Memuat Football ID…</p>;
  if (error) return <><p role="alert" className="mb-4 text-destructive">{error}</p><Button onClick={() => void load()}>Coba kembali</Button></>;
  if (!profile) return <PageHeader title="Football ID belum terhubung" subtitle="Hubungi pengelola untuk melengkapi identitas pemain Anda." />;
  return <>
    <PageHeader title="Football ID Saya" subtitle="Identitas pemain dan status pemeriksaan." actions={<Button variant="outline" disabled={profile.status !== "verified"} onClick={() => window.print()}><Printer />Cetak Kartu</Button>} />
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="flex aspect-[1.586] flex-col justify-between rounded-lg bg-idcard p-6 text-primary-foreground">
        <div className="flex items-center justify-between"><span className="flex items-center gap-2 font-semibold"><CreditCard className="h-5 w-5" />Football ID</span><img src={logos.pssi} alt="PSSI" className="h-12 w-12 rounded-full bg-card p-1 object-contain" /></div>
        <div><h2 className="font-display text-2xl font-bold">{profile.name}</h2><p className="mt-1 text-sm">{profile.team}</p></div>
        <div><p className="break-all font-mono text-xs">{profile.footballId}</p><div className="mt-2"><StatusBadge status={profile.status} /></div></div>
      </div>
      <Panel title="Data Identitas"><dl className="grid gap-4 text-sm sm:grid-cols-2">{[["Tanggal lahir", profile.dob], ["Posisi", profile.position], ["Kaki dominan", profile.foot], ["Afiliasi", profile.org], ["Domisili", profile.city]].map(([label, value]) => <div key={label}><dt className="text-muted-foreground">{label}</dt><dd className="mt-1 font-semibold">{value}</dd></div>)}</dl>{profile.status !== "verified" && <p className="mt-6 text-sm text-muted-foreground">Kartu belum terverifikasi. Pencetakan tersedia setelah pemeriksaan identitas selesai.</p>}</Panel>
    </div>
  </>;
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AlertTriangle, ArrowLeft, BadgeCheck, HeartPulse, LoaderCircle, ShieldCheck, Trophy } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel } from "@/components/boladid/ui-bits";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { fetchPlayerProfile, type PlayerProfile } from "@/lib/data-adapter";

const meta = "Profil digital, riwayat afiliasi resmi, data fisik, dan keikutsertaan turnamen pemain.";

export const Route = createFileRoute("/app/passport")({
  head: () => ({ meta: [{ title: "Paspor Digital Pemain | A-PSSI BoladID" }, { name: "description", content: meta }, { property: "og:title", content: "Paspor Digital Pemain | A-PSSI BoladID" }, { property: "og:description", content: meta }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

function Page() {
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void fetchPlayerProfile()
      .then(setProfile)
      .catch(() => setProfile(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <>
        <PageHeader title="Paspor Digital Pemain" subtitle="Memuat status identitas resmi dari platform." />
        <Panel>
          <div className="flex items-center gap-3 text-sm" role="status" aria-live="polite">
            <LoaderCircle className="h-5 w-5 animate-spin text-primary" />
            Memuat paspor resmi dan status Football ID...
          </div>
        </Panel>
      </>
    );
  }

  if (!profile || profile.status !== "verified") {
    const isPending = profile?.status === "pending";

    return (
      <>
        <PageHeader title="Paspor Digital Pemain" subtitle="Status penerbitan identitas resmi A-PSSI." />
        <Panel className={isPending ? "border-amber-500/40" : "border-destructive/40"}>
          <div className="flex items-start gap-4">
            <div className={`rounded-full p-3 ${isPending ? "bg-amber-500/10 text-amber-600" : "bg-destructive/10 text-destructive"}`}>
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-lg font-bold">Paspor Digital Belum Disahkan Platform</h2>
              <Badge className={`mt-2 ${isPending ? "bg-amber-500 text-white hover:bg-amber-500" : "bg-destructive text-destructive-foreground hover:bg-destructive"}`}>
                {isPending ? "Menunggu Verifikasi Operator / Dukcapil" : "Identitas Belum Terhubung atau Tidak Valid"}
              </Badge>
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                Paspor digital resmi hanya diterbitkan untuk pemain yang dokumen identitas (NIK/NISN) dan afiliasi organisasinya telah diverifikasi dan disahkan oleh operator A-PSSI.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button asChild variant="outline" className="gap-2">
                  <Link to="/app"><ArrowLeft className="h-4 w-4" />Kembali ke Beranda</Link>
                </Button>
                <Button asChild className="gap-2">
                  <Link to="/app/football-id"><ShieldCheck className="h-4 w-4" />Lengkapi Identitas</Link>
                </Button>
              </div>
            </div>
          </div>
        </Panel>
      </>
    );
  }

  const fullName = profile.fullName.trim() && profile.fullName !== "Pemain"
    ? profile.fullName.trim()
    : "Nama belum tercatat";
  const initials = fullName === "Nama belum tercatat"
    ? "ID"
    : fullName.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  return (
    <>
      <PageHeader title="Paspor Digital Pemain" subtitle="Identitas dan rekam jejak resmi atlet terverifikasi." />
      <Panel className="mb-6">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar className="h-20 w-20 border-2 border-border">
            <AvatarFallback className="bg-primary text-xl font-bold text-primary-foreground">{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2"><h2 className="font-display text-xl font-extrabold">{fullName}</h2><Badge className="bg-success text-success-foreground">Terverifikasi Resmi</Badge></div>
            <p className="mt-1 text-sm text-muted-foreground">{profile.position} · {profile.teamCategory}</p>
            <p className="text-sm text-muted-foreground">{profile.organizationName} · {profile.city}</p>
          </div>
          <div className="rounded-lg border bg-background px-4 py-3">
            <div className="text-xs font-medium uppercase text-muted-foreground">Nomor Football ID</div>
            <div className="mt-1 font-mono text-sm font-bold">{profile.footballId}</div>
          </div>
        </div>
        <div className="mt-5 grid gap-3 border-t pt-4 sm:grid-cols-3">
          <div className="flex items-center gap-2 text-sm"><BadgeCheck className="h-4 w-4 text-success" /><span>Status verifikasi identitas: <strong>Terverifikasi Resmi</strong></span></div>
          <div className="flex items-center gap-2 text-sm"><ShieldCheck className="h-4 w-4 text-accent" /><span>Afiliasi aktif: <strong>{profile.organizationName}</strong></span></div>
          <div className="flex items-center gap-2 text-sm"><HeartPulse className="h-4 w-4 text-muted-foreground" /><span>Data medis: <strong>Belum tersedia</strong></span></div>
        </div>
      </Panel>

      <Tabs defaultValue="affiliations">
        <TabsList className="grid h-auto w-full grid-cols-1 sm:grid-cols-3">
          <TabsTrigger value="affiliations">Afiliasi & Transfer</TabsTrigger>
          <TabsTrigger value="physical">Medis & Fisik</TabsTrigger>
          <TabsTrigger value="tournaments">Turnamen</TabsTrigger>
        </TabsList>

        <TabsContent value="affiliations">
          <Panel title="Riwayat afiliasi resmi">
            <ol className="divide-y">
              <li className="grid gap-2 py-4 sm:grid-cols-[170px_minmax(0,1fr)_auto] sm:items-center">
                <span className="text-xs font-semibold text-muted-foreground">Afiliasi saat ini</span>
                <div><div className="font-semibold">{profile.organizationName}</div><div className="text-xs text-muted-foreground">{profile.teamCategory}</div></div>
                <span className="rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success">Aktif · Terverifikasi</span>
              </li>
            </ol>
            <p className="mt-3 border-t pt-3 text-xs text-muted-foreground">Perpindahan klub dan afiliasi dicatat setelah verifikasi oleh organisasi terkait.</p>
          </Panel>
        </TabsContent>

        <TabsContent value="physical">
          <Panel title="Rekam medis & kondisi fisik" action={<HeartPulse className="h-4 w-4 text-muted-foreground" />}>
            <div className="flex items-start gap-3 rounded-lg border bg-secondary/50 p-4 text-sm">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <p>Belum ada catatan medis yang terhubung ke identitas ini. Data kesehatan hanya ditampilkan setelah dicatat oleh pihak berwenang dengan izin yang sesuai.</p>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="tournaments">
          <Panel title="Cap keikutsertaan turnamen resmi" action={<Trophy className="h-4 w-4 text-muted-foreground" />}>
            <ul className="divide-y">
              <li className="flex items-start gap-3 py-4">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border bg-secondary text-muted-foreground"><Trophy className="h-5 w-5" /></div>
                <div className="min-w-0 flex-1"><div className="font-semibold">Belum ada catatan keikutsertaan turnamen</div><div className="text-xs text-muted-foreground">Riwayat resmi akan tampil setelah terhubung dan disahkan untuk Football ID ini.</div></div>
              </li>
            </ul>
          </Panel>
        </TabsContent>
      </Tabs>
    </>
  );
}
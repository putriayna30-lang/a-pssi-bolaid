import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BadgeCheck, HeartPulse, ShieldCheck, Trophy } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { PageHeader, Panel, Stat, StatusBadge } from "@/components/boladid/ui-bits";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { passportAffiliations, passportTournaments, person } from "@/lib/boladid-data";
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

  const fullName = profile?.fullName ?? person.name;
  const initials = fullName.slice(0, 2).toUpperCase();
  const verificationStatus = profile?.status === "pending"
    ? "Menunggu Verifikasi Operator"
    : profile?.status === "verified" || !profile
      ? "Terverifikasi Resmi"
      : "Status verifikasi belum final";

  return (
    <>
      <PageHeader title="Paspor Digital Pemain" subtitle="Identitas dan rekam jejak sepak bola Rizky Pratama." />
      <Panel className="mb-6">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar className="h-20 w-20 border-2 border-border">
            <AvatarFallback className="bg-primary text-xl font-bold text-primary-foreground">{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2"><h2 className="font-display text-xl font-extrabold">{fullName}</h2><StatusBadge status={profile?.status ?? "verified"} /></div>
            <p className="mt-1 text-sm text-muted-foreground">{profile?.position ?? person.position} · {profile?.teamCategory ?? person.team}</p>
            <p className="text-sm text-muted-foreground">{profile?.organizationName ?? person.org} · {profile?.city ?? person.city}</p>
          </div>
          <div className="rounded-lg border bg-background px-4 py-3">
            <div className="text-xs font-medium uppercase text-muted-foreground">Nomor Football ID</div>
            <div className="mt-1 font-mono text-sm font-bold">{profile?.footballId ?? person.footballId}</div>
          </div>
        </div>
        <div className="mt-5 grid gap-3 border-t pt-4 sm:grid-cols-3">
          <div className="flex items-center gap-2 text-sm" aria-busy={loading}><BadgeCheck className="h-4 w-4 text-success" /><span>Status verifikasi identitas: <strong>{loading ? "Memuat profil..." : verificationStatus}</strong></span></div>
          <div className="flex items-center gap-2 text-sm"><ShieldCheck className="h-4 w-4 text-accent" /><span>Klub terkini: <strong>{profile?.organizationName ?? person.org}</strong></span></div>
          <div className="flex items-center gap-2 text-sm"><HeartPulse className="h-4 w-4 text-success" /><span>Kebugaran: <strong>Baik · 92%</strong></span></div>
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
              {passportAffiliations.map((entry) => <li key={`${entry.date}-${entry.club}`} className="grid gap-2 py-4 sm:grid-cols-[170px_minmax(0,1fr)_auto] sm:items-center">
                <span className="text-xs font-semibold text-muted-foreground">{entry.date}</span>
                <div><div className="font-semibold">{entry.club}</div><div className="text-xs text-muted-foreground">{entry.level}</div></div>
                <span className="rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success">{entry.status}</span>
              </li>)}
            </ol>
            <p className="mt-3 border-t pt-3 text-xs text-muted-foreground">Perpindahan klub dan afiliasi dicatat setelah verifikasi oleh organisasi terkait.</p>
          </Panel>
        </TabsContent>

        <TabsContent value="physical">
          <Panel title="Rekam medis & kondisi fisik" action={<HeartPulse className="h-4 w-4 text-muted-foreground" />}>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Stat label="Tinggi badan" value="168 cm" hint="Pembaruan Nov 2026" />
              <Stat label="Berat badan" value="58 kg" hint="Pembaruan Nov 2026" />
              <Stat label="Golongan darah" value="O" hint="Data terverifikasi wali" />
              <Stat label="Beep test" value="Level 11.2" hint="VO₂ Max estimasi 48 ml/kg/menit" />
            </div>
            <div className="mt-5 flex items-start gap-3 rounded-lg border bg-secondary/50 p-4 text-sm">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <p>Data kesehatan bersifat terbatas dan hanya dapat diakses oleh pemain, wali terverifikasi, serta tenaga medis dengan izin.</p>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="tournaments">
          <Panel title="Cap keikutsertaan turnamen resmi" action={<Trophy className="h-4 w-4 text-muted-foreground" />}>
            <ul className="divide-y">
              {passportTournaments.map((tournament) => <li key={tournament.name} className="flex flex-wrap items-center gap-3 py-4">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border bg-secondary text-accent"><Trophy className="h-5 w-5" /></div>
                <div className="min-w-0 flex-1"><div className="font-semibold">{tournament.name}</div><div className="text-xs text-muted-foreground">{tournament.organizer} · {tournament.year}</div></div>
                <div className="rounded-md border border-success/30 bg-success/10 px-3 py-1.5 text-xs font-semibold text-success">Cap resmi · {tournament.year}</div>
              </li>)}
            </ul>
          </Panel>
        </TabsContent>
      </Tabs>
    </>
  );
}
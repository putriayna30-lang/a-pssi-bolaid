import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { BadgeCheck, QrCode, ShieldCheck, SearchX } from "lucide-react";
import { PublicShell } from "@/components/boladid/public-shell";
import { StatusBadge } from "@/components/boladid/ui-bits";
import { logos } from "@/components/boladid/brand";
import { verifyCoachKta, verifyFootballId } from "@/lib/data-adapter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/verifikasi")({
  head: () => ({ meta: [{ title: "Verifikasi KTA & Football ID - A-PSSI BoladID" }, { name: "description", content: "Verifikasi keabsahan KTA pelatih APSSI dan Football ID pemain PSSI." }, { property: "og:title", content: "Verifikasi KTA & Football ID - A-PSSI BoladID" }, { property: "og:description", content: "Verifikasi keabsahan KTA pelatih APSSI dan Football ID pemain PSSI." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Page,
});

function Page() {
  const [coachQuery, setCoachQuery] = useState("");
  const [coachSearched, setCoachSearched] = useState<string | null>(null);
  const [coachResult, setCoachResult] = useState<any>(null);
  const [playerQuery, setPlayerQuery] = useState("");
  const [playerSearched, setPlayerSearched] = useState<string | null>(null);
  const [playerResult, setPlayerResult] = useState<any>(null);

  const handleVerifyCoach = async (number: string) => {
    setCoachSearched(number);
    setCoachResult(await verifyCoachKta(number));
  };

  const handleVerifyPlayer = async (number: string) => {
    setPlayerSearched(number);
    setPlayerResult(await verifyFootballId(number));
  };

  const coach = coachResult;
  const player = playerResult;

  return <PublicShell><div className="mx-auto max-w-2xl px-4 py-14">
    <img src={logos.apssi} alt="Logo APSSI" className="mx-auto h-20 w-20 object-contain" />
    <h1 className="mt-4 text-center font-display text-3xl font-black">Portal Verifikasi Resmi</h1>
    <p className="mt-2 text-center text-muted-foreground">Periksa identitas pelatih APSSI dan pemain PSSI yang telah terdaftar.</p>

    <Tabs defaultValue="coach" className="mt-8"><TabsList className="grid w-full grid-cols-2"><TabsTrigger value="coach">Pelatih (KTA APSSI)</TabsTrigger><TabsTrigger value="player">Pemain (Football ID PSSI)</TabsTrigger></TabsList>
      <TabsContent value="coach" className="mt-6"><form onSubmit={(event) => { event.preventDefault(); void handleVerifyCoach(coachQuery); }} className="flex gap-2"><input aria-label="Nomor KTA" value={coachQuery} onChange={(event) => setCoachQuery(event.target.value)} placeholder="KTA-APSSI-32-004812" className="min-w-0 flex-1 rounded-lg border bg-card px-4 py-3 font-mono text-sm outline-hidden focus:ring-3 focus:ring-ring/30" /><button className="rounded-lg bg-primary px-5 font-semibold text-primary-foreground">Periksa</button></form><button type="button" onClick={() => { setCoachQuery("KTA-APSSI-32-004812"); void handleVerifyCoach("KTA-APSSI-32-004812"); }} className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-accent"><QrCode className="h-4 w-4" />Coba contoh nomor</button>{coachSearched && (coach ? <div className="mt-6 rounded-xl border bg-card p-6"><div className="flex items-center justify-between"><span className="text-xs font-semibold text-muted-foreground">Hasil verifikasi</span><StatusBadge status={coach.status} /></div><dl className="mt-4 grid grid-cols-2 gap-4 text-sm"><div><dt className="text-muted-foreground">Nama</dt><dd className="font-semibold">{coach.name}</dd></div><div><dt className="text-muted-foreground">Nomor KTA</dt><dd className="font-mono">{coach.number}</dd></div><div><dt className="text-muted-foreground">Lisensi</dt><dd className="font-semibold">{coach.license}</dd></div><div><dt className="text-muted-foreground">Berlaku hingga</dt><dd className="font-semibold">{coach.validUntil}</dd></div></dl></div> : <div className="mt-6 flex items-center gap-3 rounded-xl border border-dashed bg-card p-6 text-sm text-muted-foreground"><SearchX className="h-5 w-5" />KTA tidak ditemukan.</div>)}</TabsContent>

      <TabsContent value="player" className="mt-6"><form onSubmit={(event) => { event.preventDefault(); void handleVerifyPlayer(playerQuery); }} className="flex gap-2"><input aria-label="Nomor Football ID" value={playerQuery} onChange={(event) => setPlayerQuery(event.target.value)} placeholder="BID-3273-0815-2011" className="min-w-0 flex-1 rounded-lg border bg-card px-4 py-3 font-mono text-sm outline-hidden focus:ring-3 focus:ring-ring/30" /><button className="rounded-lg bg-primary px-5 font-semibold text-primary-foreground">Periksa</button></form><button type="button" onClick={() => { setPlayerQuery("BID-3273-0815-2011"); void handleVerifyPlayer("BID-3273-0815-2011"); }} className="mt-3 text-sm font-medium text-accent">Coba contoh Football ID</button>{playerSearched && (player ? <div className="mt-6 rounded-xl border bg-card p-6"><div className="flex items-center justify-between gap-3"><span className="text-xs font-semibold text-muted-foreground">Kartu pemain publik</span><span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-1 text-xs font-semibold text-success"><BadgeCheck className="h-3.5 w-3.5" />Terverifikasi PSSI</span></div><dl className="mt-4 grid grid-cols-2 gap-4 text-sm"><div><dt className="text-muted-foreground">Nama</dt><dd className="font-semibold">{player.name}</dd></div><div><dt className="text-muted-foreground">Football ID</dt><dd className="font-mono">{player.footballId.replace(/-(\d{4})-(\d{4})$/, "-****-$2")}</dd></div><div><dt className="text-muted-foreground">Kelompok usia</dt><dd className="font-semibold">{player.birthYear}</dd></div><div><dt className="text-muted-foreground">Klub / SSB</dt><dd className="font-semibold">{player.club}</dd></div></dl><div className="mt-5 flex items-start gap-2 rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs"><ShieldCheck className="h-4 w-4 shrink-0 text-primary" /><p>Data dilindungi Privacy Shield A-PSSI. Informasi pribadi disamarkan sesuai UU PDP No. 27/2022. Terverifikasi PSSI pada {player.pssiVerifiedDate}.</p></div></div> : <div className="mt-6 flex items-center gap-3 rounded-xl border border-dashed bg-card p-6 text-sm text-muted-foreground"><SearchX className="h-5 w-5" />Football ID tidak ditemukan.</div>)}</TabsContent>
    </Tabs>
  </div></PublicShell>;
}

import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { SearchX } from "lucide-react";
import { PublicShell } from "@/components/boladid/public-shell";
import { logos } from "@/components/boladid/brand";
import { verifyCoachKta, verifyFootballId } from "@/lib/data-adapter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/verifikasi")({
  head: () => ({
    meta: [
      { title: "Verifikasi KTA & Football ID - A-PSSI BoladID" },
      {
        name: "description",
        content: "Verifikasi keabsahan KTA pelatih APSSI dan Football ID pemain PSSI.",
      },
      { property: "og:title", content: "Verifikasi KTA & Football ID - A-PSSI BoladID" },
      {
        property: "og:description",
        content: "Verifikasi keabsahan KTA pelatih APSSI dan Football ID pemain PSSI.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  const [coachQuery, setCoachQuery] = useState("");
  const [coachSearched, setCoachSearched] = useState<string | null>(null);
  const [coachResult, setCoachResult] = useState<Awaited<ReturnType<typeof verifyCoachKta>> | null>(null);
  const [coachError, setCoachError] = useState("");
  const [playerQuery, setPlayerQuery] = useState("");
  const [playerSearched, setPlayerSearched] = useState<string | null>(null);
  const [playerResult, setPlayerResult] = useState<Awaited<ReturnType<typeof verifyFootballId>> | null>(null);
  const [playerError, setPlayerError] = useState("");

  const handleVerifyCoach = async (number: string) => {
    setCoachSearched(number);
    setCoachError("");
    setCoachResult(null);
    try {
      setCoachResult(await verifyCoachKta(number));
    } catch (error) {
      setCoachError(error instanceof Error ? error.message : "Layanan verifikasi KTA tidak tersedia.");
    }
  };

  const handleVerifyPlayer = async (number: string) => {
    setPlayerSearched(number);
    setPlayerError("");
    setPlayerResult(null);
    try {
      setPlayerResult(await verifyFootballId(number));
    } catch (error) {
      setPlayerError(error instanceof Error ? error.message : "Layanan verifikasi Football ID tidak tersedia.");
    }
  };

  const coach = coachResult;
  const player = playerResult;

  return (
    <PublicShell>
      <div className="mx-auto max-w-2xl px-4 py-14">
        <img src={logos.apssi} alt="Logo APSSI" className="mx-auto h-20 w-20 object-contain" />
        <h1 className="mt-4 text-center font-display text-3xl font-black">
          Portal Verifikasi Resmi
        </h1>
        <p className="mt-2 text-center text-muted-foreground">
          Periksa identitas pelatih APSSI dan pemain PSSI yang telah terdaftar.
        </p>

        <Tabs defaultValue="coach" className="mt-8">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="coach">Pelatih (KTA APSSI)</TabsTrigger>
            <TabsTrigger value="player">Pemain (Football ID PSSI)</TabsTrigger>
          </TabsList>
          <TabsContent value="coach" className="mt-6">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void handleVerifyCoach(coachQuery);
              }}
              className="flex gap-2"
            >
              <input
                aria-label="Nomor KTA"
                value={coachQuery}
                onChange={(event) => setCoachQuery(event.target.value)}
                placeholder="Masukkan nomor KTA"
                className="min-w-0 flex-1 rounded-lg border bg-card px-4 py-3 font-mono text-sm outline-hidden focus:ring-3 focus:ring-ring/30"
              />
              <button className="rounded-lg bg-primary px-5 font-semibold text-primary-foreground">
                Periksa
              </button>
            </form>
            {coachSearched &&
              (coachError ? <p role="alert" className="mt-6 rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">{coachError}</p> : coach ? (
                <div className="mt-6 rounded-xl border bg-card p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Hasil verifikasi
                    </span>
                    <Badge>{coach.status}</Badge>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <dt className="text-muted-foreground">Nama</dt>
                      <dd className="font-semibold">{coach.name}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Nomor KTA</dt>
                      <dd className="font-mono">{coach.number}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Lisensi</dt>
                      <dd className="font-semibold">{coach.license}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Berlaku hingga</dt>
                      <dd className="font-semibold">{coach.validUntil}</dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <div className="mt-6 flex items-center gap-3 rounded-xl border border-dashed bg-card p-6 text-sm text-muted-foreground">
                  <SearchX className="h-5 w-5" />
                  KTA tidak ditemukan.
                </div>
              ))}
          </TabsContent>

          <TabsContent value="player" className="mt-6">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void handleVerifyPlayer(playerQuery);
              }}
              className="flex gap-2"
            >
              <input
                aria-label="Nomor Football ID"
                value={playerQuery}
                onChange={(event) => setPlayerQuery(event.target.value)}
                placeholder="Masukkan Football ID"
                className="min-w-0 flex-1 rounded-lg border bg-card px-4 py-3 font-mono text-sm outline-hidden focus:ring-3 focus:ring-ring/30"
              />
              <button className="rounded-lg bg-primary px-5 font-semibold text-primary-foreground">
                Periksa
              </button>
            </form>
            {playerSearched &&
              (playerError ? <p role="alert" className="mt-6 rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">{playerError}</p> : player ? (
                <div className="mt-6 rounded-xl border bg-card p-6">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Kartu pemain publik
                    </span>
                    <Badge>{player.status}</Badge>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <dt className="text-muted-foreground">Nama</dt>
                      <dd className="font-semibold">{player.name}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Football ID</dt>
                      <dd className="font-mono">
                        {player.footballId.replace(/-(\d{4})-(\d{4})$/, "-****-$2")}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Kelompok usia</dt>
                      <dd className="font-semibold">{player.birthYear}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Klub / SSB</dt>
                      <dd className="font-semibold">{player.club}</dd>
                    </div>
                  </dl>
                  <div className="mt-5 flex items-start gap-2 rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs">
                    <span className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <p>
                      Informasi yang tidak tersedia pada registri tidak ditampilkan.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="mt-6 flex items-center gap-3 rounded-xl border border-dashed bg-card p-6 text-sm text-muted-foreground">
                  <SearchX className="h-5 w-5" />
                  Football ID tidak ditemukan.
                </div>
              ))}
          </TabsContent>
        </Tabs>
      </div>
    </PublicShell>
  );
}

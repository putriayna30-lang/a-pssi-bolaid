import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { CalendarDays, ShieldAlert, Users } from "lucide-react";
import { PageHeader, Panel, Stat, StatusBadge } from "@/components/boladid/ui-bits";
import { disciplineCases, screeningDocs, weeklyFixtures } from "@/lib/boladid-data";

const meta = "Pengelolaan kompetisi, screening kelayakan usia, penugasan match official, dan disiplin fairplay.";

export const Route = createFileRoute("/app/competition")({
  head: () => ({ meta: [{ title: "Manajemen Kompetisi & Screening | A-PSSI BoladID" }, { name: "description", content: meta }, { property: "og:title", content: "Manajemen Kompetisi & Screening | A-PSSI BoladID" }, { property: "og:description", content: meta }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

function Page() {
  const [decisions, setDecisions] = useState<Record<string, "verified" | "revision">>({});

  const decide = (id: string, decision: "verified" | "revision", playerName: string) => {
    setDecisions((current) => ({ ...current, [id]: decision }));
    toast.success(`${playerName}: ${decision === "verified" ? "Lolos screening" : "Revisi diminta"}`, { description: "Keputusan dicatat pada turnamen ini." });
  };

  return (
    <>
      <PageHeader title="Manajemen Kompetisi & Turnamen" subtitle="Pengawasan legalitas tim, screening pemain, jadwal, dan disiplin fairplay." />
      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Tim peserta" value="24" hint="Liga Grassroots Jabar U-15" />
        <Stat label="Pemain lolos screening" value="432" hint="Dokumen kelayakan valid" />
        <Stat label="Laga pekan ini" value="8" hint="Pekan pertandingan berjalan" />
        <Stat label="Sanksi aktif" value="2" hint="Larangan bertanding" />
      </div>

      <div className="grid gap-6">
        <Panel title="Antrean screening kelayakan usia" action={<Users className="h-4 w-4 text-muted-foreground" />}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="border-b text-xs uppercase text-muted-foreground"><tr><th className="pb-3 pr-4 font-medium">Pemain / SSB</th><th className="pb-3 px-3 font-medium">NIK Dukcapil</th><th className="pb-3 px-3 font-medium">NISN</th><th className="pb-3 px-3 font-medium">Akta Kelahiran</th><th className="pb-3 px-3 font-medium">Status</th><th className="pb-3 pl-3 font-medium">Keputusan</th></tr></thead>
              <tbody className="divide-y">
                {screeningDocs.map((player) => {
                  const decision = decisions[player.id] ?? player.status;
                  const documentsComplete = player.nik && player.nisn && player.birthCertificate;
                  const documentState = (valid: boolean) => <span className={`rounded-full px-2 py-1 text-xs font-medium ${valid ? "bg-success/10 text-success" : "bg-warning/20 text-gold-foreground"}`}>{valid ? "Terverifikasi" : "Belum valid"}</span>;
                  return (
                    <tr key={player.id}>
                      <td className="py-3 pr-4"><div className="font-semibold">{player.name}</div><div className="text-xs text-muted-foreground">{player.club} · {player.id}</div></td>
                      <td className="px-3 py-3">{documentState(player.nik)}</td>
                      <td className="px-3 py-3">{documentState(player.nisn)}</td>
                      <td className="px-3 py-3">{documentState(player.birthCertificate)}</td>
                      <td className="px-3 py-3"><StatusBadge status={decision} /></td>
                      <td className="py-3 pl-3">
                        {decisions[player.id] ? <span className="text-xs text-muted-foreground">Keputusan tersimpan</span> : <div className="flex gap-2">
                          <button disabled={!documentsComplete} onClick={() => decide(player.id, "verified", player.name)} className="rounded-md bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40">Loloskan</button>
                          <button onClick={() => decide(player.id, "revision", player.name)} className="rounded-md border px-2.5 py-1.5 text-xs font-semibold hover:bg-secondary">Minta Revisi</button>
                        </div>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Pemain hanya dapat diloloskan jika NIK Dukcapil, NISN, dan akta kelahiran terverifikasi.</p>
        </Panel>

        <Panel title="Jadwal & penugasan match official" action={<CalendarDays className="h-4 w-4 text-muted-foreground" />}>
          <ul className="divide-y">
            {weeklyFixtures.map((match) => (
              <li key={match.match} className="grid gap-3 py-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                <div><div className="text-xs font-semibold uppercase text-accent">{match.kickoff}</div><div className="mt-1 font-semibold">{match.match}</div><div className="mt-1 text-xs text-muted-foreground">{match.venue}</div></div>
                <div className="grid gap-1 text-xs text-muted-foreground sm:grid-cols-2 sm:gap-x-5"><span>Wasit: <strong className="font-semibold text-foreground">{match.referee}</strong></span><span>Pengawas: <strong className="font-semibold text-foreground">{match.supervisor}</strong></span><span className={match.status === "Siap" ? "text-success" : "text-gold-foreground"}>Kesiapan: {match.status}</span></div>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Fairplay & disiplin" action={<ShieldAlert className="h-4 w-4 text-muted-foreground" />}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="border-b text-xs uppercase text-muted-foreground"><tr><th className="pb-3 pr-4 font-medium">Pemain / Klub</th><th className="px-3 pb-3 text-center font-medium">Kuning</th><th className="px-3 pb-3 text-center font-medium">Merah</th><th className="px-3 pb-3 font-medium">Tindak lanjut</th></tr></thead>
              <tbody className="divide-y">{disciplineCases.map((caseItem) => <tr key={caseItem.player}><td className="py-3 pr-4"><div className="font-semibold">{caseItem.player}</div><div className="text-xs text-muted-foreground">{caseItem.club}</div></td><td className="px-3 py-3 text-center">{caseItem.yellowCards}</td><td className="px-3 py-3 text-center">{caseItem.redCards}</td><td className="px-3 py-3"><span className="text-xs font-semibold text-accent">{caseItem.sanction}</span></td></tr>)}</tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Akumulasi dan sanksi diperbarui berdasarkan berita acara pertandingan yang telah ditandatangani.</p>
        </Panel>
      </div>
    </>
  );
}
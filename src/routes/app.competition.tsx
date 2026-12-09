import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { CalendarDays, ShieldAlert, Users } from "lucide-react";
import { PageHeader, Panel, Stat, StatusBadge } from "@/components/boladid/ui-bits";
import { competitionSchedule, fairplayStandings, screeningQueue } from "@/lib/boladid-data";

const meta = "Pengawasan legalitas tim, screening pemain, jadwal, dan disiplin fairplay.";

export const Route = createFileRoute("/app/competition")({
  head: () => ({ meta: [{ title: "Manajemen Kompetisi & Turnamen — A-PSSI BoladID" }, { name: "description", content: meta }, { property: "og:title", content: "Manajemen Kompetisi & Turnamen — A-PSSI BoladID" }, { property: "og:description", content: meta }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

function Page() {
  const [decisions, setDecisions] = useState<Record<string, string>>({});

  const decide = (id: string, decision: string, playerName: string) => {
    setDecisions((current) => ({ ...current, [id]: decision }));
    toast.success(`${playerName}: ${decision}`, { description: "Keputusan screening dicatat pada turnamen ini." });
  };

  return (
    <>
      <PageHeader title="Manajemen Kompetisi & Turnamen" subtitle="Pengawasan legalitas tim, screening pemain, jadwal, dan disiplin fairplay." />
      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Tim terdaftar" value="24" hint="Liga Grassroots Jabar U-15" />
        <Stat label="Pemain lolos screening" value="432" hint="Dokumen kelayakan valid" />
        <Stat label="Laga tersisa" value="18" hint="Sampai akhir kompetisi" />
        <Stat label="Kasus disiplin aktif" value="3" hint="Perlu tindak lanjut" />
      </div>

      <div className="grid gap-6">
        <Panel title="Antrian screening kelayakan umur pemain" action={<Users className="h-4 w-4 text-muted-foreground" />}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b text-xs uppercase text-muted-foreground"><tr><th className="pb-3 pr-4 font-medium">Pemain / SSB</th><th className="pb-3 px-3 font-medium">Kelompok</th><th className="pb-3 px-3 font-medium">NIK</th><th className="pb-3 px-3 font-medium">Akta</th><th className="pb-3 px-3 font-medium">NISN</th><th className="pb-3 pl-3 font-medium">Keputusan</th></tr></thead>
              <tbody className="divide-y">
                {screeningQueue.map((player) => {
                  const decision = decisions[player.id];
                  const documentsComplete = player.nik && player.akta && player.nisn;
                  return (
                    <tr key={player.id}>
                      <td className="py-3 pr-4"><div className="font-semibold">{player.name}</div><div className="text-xs text-muted-foreground">{player.club} · {player.id}</div></td>
                      <td className="px-3 py-3">{player.ageGroup}</td>
                      {[player.nik, player.akta, player.nisn].map((valid, index) => <td key={index} className="px-3 py-3"><span className={`rounded-full px-2 py-1 text-xs font-medium ${valid ? "bg-success/10 text-success" : "bg-warning/20 text-gold-foreground"}`}>{valid ? "Valid" : "Belum ada"}</span></td>)}
                      <td className="py-3 pl-3">
                        {decision ? <StatusBadge status={decision === "Disetujui" ? "verified" : "revision"} /> : <div className="flex gap-2">
                          <button disabled={!documentsComplete} onClick={() => decide(player.id, "Disetujui", player.name)} className="rounded-md bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40">Setujui</button>
                          <button onClick={() => decide(player.id, "Dokumen ulang diminta", player.name)} className="rounded-md border px-2.5 py-1.5 text-xs font-semibold hover:bg-secondary">Minta Dokumen Ulang</button>
                        </div>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Pemain hanya dapat disetujui jika NIK, akta, dan NISN tersedia.</p>
        </Panel>

        <Panel title="Manajemen jadwal pekan pertandingan" action={<CalendarDays className="h-4 w-4 text-muted-foreground" />}>
          <ul className="divide-y">
            {competitionSchedule.map((match) => (
              <li key={`${match.home}-${match.away}`} className="grid gap-3 py-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                <div><div className="text-xs font-semibold uppercase text-accent">{match.round} · {match.time}</div><div className="mt-1 font-semibold">{match.home} <span className="text-muted-foreground">vs</span> {match.away}</div><div className="mt-1 text-xs text-muted-foreground">{match.venue}</div></div>
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className={`rounded-full px-2.5 py-1 font-medium ${match.referee === "Wasit terkonfirmasi" ? "bg-success/10 text-success" : "bg-warning/20 text-gold-foreground"}`}>{match.referee}</span>
                  <span className={`rounded-full px-2.5 py-1 font-medium ${match.venueStatus === "Siap" ? "bg-success/10 text-success" : "bg-warning/20 text-gold-foreground"}`}>Venue: {match.venueStatus}</span>
                </div>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Klasemen & poin fairplay" action={<ShieldAlert className="h-4 w-4 text-muted-foreground" />}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="border-b text-xs uppercase text-muted-foreground"><tr><th className="pb-3 pr-4 font-medium">Klub</th><th className="px-3 pb-3 text-center font-medium">Poin</th><th className="px-3 pb-3 text-center font-medium">Kuning</th><th className="px-3 pb-3 text-center font-medium">Merah</th><th className="px-3 pb-3 text-center font-medium">Poin fairplay</th></tr></thead>
              <tbody className="divide-y">{fairplayStandings.map((team, index) => <tr key={team.team}><td className="py-3 pr-4"><span className="mr-3 text-xs text-muted-foreground">{index + 1}</span><span className="font-semibold">{team.team}</span></td><td className="px-3 py-3 text-center font-semibold">{team.pts}</td><td className="px-3 py-3 text-center">{team.yellow}</td><td className="px-3 py-3 text-center">{team.red}</td><td className="px-3 py-3 text-center font-semibold text-accent">{team.fairplay}</td></tr>)}</tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Poin fairplay dihitung dari catatan disiplin laga; poin lebih tinggi menunjukkan catatan lebih baik.</p>
        </Panel>
      </div>
    </>
  );
}
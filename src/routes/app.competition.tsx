import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { CalendarDays, Eye, ShieldAlert, Users } from "lucide-react";
import { PageHeader, Panel, Stat, StatusBadge } from "@/components/boladid/ui-bits";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { disciplineCases, screeningDocs, weeklyFixtures } from "@/lib/boladid-data";

const meta = "Pengelolaan kompetisi, screening kelayakan usia, penugasan match official, dan disiplin fairplay.";

export const Route = createFileRoute("/app/competition")({
  head: () => ({ meta: [{ title: "Manajemen Kompetisi & Screening | A-PSSI BoladID" }, { name: "description", content: meta }, { property: "og:title", content: "Manajemen Kompetisi & Screening | A-PSSI BoladID" }, { property: "og:description", content: meta }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

function Page() {
  const [decisions, setDecisions] = useState<Record<string, "verified" | "revision" | "rejected">>({});
  const [inspectingPlayer, setInspectingPlayer] = useState<(typeof screeningDocs)[number] | null>(null);
  const [ageDiscrepancy, setAgeDiscrepancy] = useState(false);
  const [investigationNotes, setInvestigationNotes] = useState<Record<string, string>>({});

  const decide = (id: string, decision: "verified" | "revision" | "rejected", playerName: string) => {
    setDecisions((current) => ({ ...current, [id]: decision }));
    if (decision === "rejected") setInvestigationNotes((current) => ({ ...current, [id]: "Dugaan pencurian umur dicatat untuk investigasi lanjutan." }));
    toast.success(`${playerName}: ${decision === "verified" ? "Lolos screening" : decision === "revision" ? "Klarifikasi berkas diminta" : "Berkas ditolak"}`, { description: decision === "rejected" ? "Catatan investigasi telah disimpan." : "Keputusan dicatat pada turnamen ini." });
    setInspectingPlayer(null);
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
                        <div className="flex flex-wrap items-center gap-2">
                          {decisions[player.id] ? <span className="text-xs text-muted-foreground">Keputusan tersimpan</span> : <>
                            <button disabled={!documentsComplete} onClick={() => decide(player.id, "verified", player.name)} className="rounded-md bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40">Loloskan</button>
                            <button onClick={() => decide(player.id, "revision", player.name)} className="rounded-md border px-2.5 py-1.5 text-xs font-semibold hover:bg-secondary">Minta Revisi</button>
                          </>}
                          <button onClick={() => { setInspectingPlayer(player); setAgeDiscrepancy(false); }} className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-semibold hover:bg-secondary"><Eye className="h-3.5 w-3.5" />Inspeksi Dokumen</button>
                        </div>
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

      <Dialog open={Boolean(inspectingPlayer)} onOpenChange={(open) => { if (!open) setInspectingPlayer(null); }}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>Inspeksi Dokumen Kelayakan Usia</DialogTitle>
            <DialogDescription>Bandingkan dokumen kependudukan dan data pendidikan pemain sebelum menetapkan keputusan.</DialogDescription>
          </DialogHeader>
          {inspectingPlayer && <>
            <div className="grid gap-x-6 gap-y-2 rounded-lg border bg-secondary/30 p-4 text-sm sm:grid-cols-2">
              <div><span className="text-muted-foreground">Nama pemain</span><div className="font-semibold">{inspectingPlayer.name}</div></div>
              <div><span className="text-muted-foreground">SSB</span><div className="font-semibold">{inspectingPlayer.club}</div></div>
              <div><span className="text-muted-foreground">NIK</span><div className="font-semibold">3273 1508 1100 {inspectingPlayer.id.slice(-4)}</div></div>
              <div><span className="text-muted-foreground">Tanggal lahir yang diklaim</span><div className="font-semibold">15 Agustus 2011</div></div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <section className="rounded-lg border bg-card p-4">
                <h3 className="text-sm font-bold">Dokumen Akta Kelahiran &amp; KK</h3>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Nomor akta</dt><dd className="text-right font-semibold">3273-LT-15082011-0021</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Tanggal lahir tercatat</dt><dd className="text-right font-semibold">15 Agustus 2011</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Nama orang tua</dt><dd className="text-right font-semibold">Bambang Pratama / Rini</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Wilayah terbit</dt><dd className="text-right font-semibold">Kota Bandung</dd></div>
                </dl>
                <div className="mt-4 flex min-h-14 items-center justify-center rounded-md border border-dashed bg-secondary/50 text-xs font-semibold text-muted-foreground">Stempel Cap Catatan Sipil · Terverifikasi</div>
              </section>
              <section className="rounded-lg border bg-card p-4">
                <h3 className="text-sm font-bold">Sinkronisasi Dapodik NISN &amp; NIK Dukcapil</h3>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Nomor NIK</dt><dd className="text-right font-semibold">3273 1508 1100 {inspectingPlayer.id.slice(-4)}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">NISN Kemendikbud</dt><dd className="text-right font-semibold">0115829102</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Tanggal lahir Dapodik</dt><dd className="text-right font-semibold">{ageDiscrepancy ? "15 Agustus 2010" : "15 Agustus 2011"}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Sekolah aktif</dt><dd className="text-right font-semibold">SMPN 2 Bandung</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Status siswa</dt><dd className="text-right font-semibold text-success">Aktif</dd></div>
                </dl>
              </section>
            </div>
            <div className={ageDiscrepancy ? "rounded-lg border border-warning bg-warning/15 p-3 text-sm text-gold-foreground" : "rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success"}>
              <div className="font-semibold">{ageDiscrepancy ? "Peringatan Selisih Umur — Tahun lahir Dapodik tidak sesuai dengan akta" : "✓ Data Akta dan NISN Identik — Tidak Ada Indikasi Manipulasi Usia"}</div>
              <label className="mt-2 inline-flex items-center gap-2 text-xs font-medium"><input type="checkbox" checked={ageDiscrepancy} onChange={(event) => setAgeDiscrepancy(event.target.checked)} className="size-4 accent-primary" />Simulasikan peringatan selisih umur (tahun lahir berbeda)</label>
            </div>
            {investigationNotes[inspectingPlayer.id] && <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">Catatan investigasi: {investigationNotes[inspectingPlayer.id]}</p>}
            <DialogFooter className="flex-wrap sm:justify-between">
              <button onClick={() => decide(inspectingPlayer.id, "rejected", inspectingPlayer.name)} className="rounded-md border border-destructive/40 px-3 py-2 text-sm font-semibold text-destructive hover:bg-destructive/10">Tolak &amp; Catat Dugaan Pencurian Umur</button>
              <div className="flex flex-wrap justify-end gap-2">
                <button onClick={() => decide(inspectingPlayer.id, "revision", inspectingPlayer.name)} className="rounded-md border px-3 py-2 text-sm font-semibold hover:bg-secondary">Minta Klarifikasi Berkas Fisik</button>
                <button disabled={!inspectingPlayer.nik || !inspectingPlayer.nisn || !inspectingPlayer.birthCertificate || ageDiscrepancy} onClick={() => decide(inspectingPlayer.id, "verified", inspectingPlayer.name)} className="rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40">Loloskan Berkas</button>
              </div>
            </DialogFooter>
          </>}
        </DialogContent>
      </Dialog>
    </>
  );
}
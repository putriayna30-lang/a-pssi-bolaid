import { createFileRoute } from "@tanstack/react-router";
import { Activity, Database, KeyRound, ShieldCheck } from "lucide-react";
import { PageHeader, Panel, Stat, StatusBadge } from "@/components/boladid/ui-bits";
import { Progress } from "@/components/ui/progress";

const meta = "Pemantauan integritas integrasi, jejak audit, dan distribusi akses platform A-PSSI BoladID.";
const integrations = [
  { name: "NIK Dukcapil", description: "Validasi identitas pemain", status: "Tersinkron", latency: "Respons 180 ms" },
  { name: "KTA APSSI", description: "Keanggotaan dan lisensi pelatih", status: "Tersinkron", latency: "Respons 240 ms" },
  { name: "SIAP PSSI", description: "Registrasi dan kompetisi nasional", status: "Perlu pemeriksaan", latency: "Sinkronisasi terakhir 09:42" },
];
const auditEvents = [
  { time: "10:18:42", actor: "Admin Pusat · Nadia S.", action: "Perubahan peran", detail: "Akun A-PS-0831 · Pelatih → Pengurus Asprov", status: "verified" as const },
  { time: "09:57:10", actor: "Layanan KTA APSSI", action: "Penerbitan KTA", detail: "KTA-APSSI-32-004812 · Dimas Saputra", status: "verified" as const },
  { time: "09:42:06", actor: "Admin Kompetisi · R. Firmansyah", action: "Persetujuan banding", detail: "BND-2026-119 · Liga Grassroots Jabar U-15", status: "verified" as const },
  { time: "09:26:31", actor: "Layanan NIK Dukcapil", action: "Validasi identitas", detail: "Batch screening pemain · 127 data diproses", status: "pending" as const },
];
const regionalRoles = [
  { region: "Jawa Barat", total: "12.480", coverage: 82 },
  { region: "Jawa Timur", total: "9.316", coverage: 69 },
  { region: "DKI Jakarta", total: "6.204", coverage: 58 },
  { region: "Sulawesi Selatan", total: "4.861", coverage: 47 },
  { region: "Wilayah lainnya", total: "16.049", coverage: 91 },
];
const roleDistribution = [
  { role: "Pemain", count: 26400 },
  { role: "Orang Tua / Wali", count: 9500 },
  { role: "Pelatih", count: 6300 },
  { role: "Akademi / SSB", count: 2600 },
  { role: "Wasit & Match Official", count: 1200 },
  { role: "Penyelenggara Kompetisi", count: 450 },
  { role: "Pemandu Bakat", count: 320 },
  { role: "Klub Profesional / EPA", count: 1400 },
  { role: "APSSI", count: 400 },
  { role: "PSSI / Asprov", count: 330 },
  { role: "Platform Admin", count: 10 },
];

export const Route = createFileRoute("/app/admin")({
  head: () => ({ meta: [{ title: "Konsol Administrasi & Audit | A-PSSI BoladID" }, { name: "description", content: meta }, { property: "og:title", content: "Konsol Administrasi & Audit | A-PSSI BoladID" }, { property: "og:description", content: meta }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

function Page() {
  return (
    <>
      <PageHeader title="Konsol Administrasi & Audit" subtitle="Integritas layanan, aktivitas terverifikasi, dan cakupan akses platform." />
      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Pengguna terdaftar" value="48.910" hint="Seluruh Indonesia" />
        <Stat label="Integrasi aktif" value="2 / 3" hint="Satu perlu pemeriksaan" />
        <Stat label="Audit hari ini" value="1.284" hint="Semua peran dan layanan" />
        <Stat label="Kesehatan platform" value="99,96%" hint="Ketersediaan 30 hari" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <Panel title="Status server & integritas data" action={<Activity className="h-4 w-4 text-muted-foreground" />}>
          <ul className="divide-y">
            {integrations.map((integration) => <li key={integration.name} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div className="flex min-w-0 items-start gap-3"><div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-secondary text-accent"><Database className="h-4 w-4" /></div><div><div className="font-semibold">{integration.name}</div><div className="text-xs text-muted-foreground">{integration.description}</div><div className="mt-1 text-xs text-muted-foreground">{integration.latency}</div></div></div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${integration.status === "Tersinkron" ? "bg-success/10 text-success" : "bg-warning/20 text-gold-foreground"}`}>{integration.status}</span>
            </li>)}
          </ul>
          <div className="mt-3 flex items-center gap-2 border-t pt-4 text-xs text-muted-foreground"><span className="h-2 w-2 rounded-full bg-success" /> Pemantauan diperbarui otomatis · 10:20 WIB</div>
        </Panel>

        <Panel title="Distribusi peran pengguna" action={<KeyRound className="h-4 w-4 text-muted-foreground" />}>
          <div className="space-y-4">
            {regionalRoles.map((region) => <div key={region.region}>
              <div className="mb-1.5 flex items-center justify-between gap-2 text-sm"><span className="font-medium">{region.region}</span><span className="text-muted-foreground">{region.total} akun</span></div>
              <Progress value={region.coverage} aria-label={`Cakupan ${region.region} ${region.coverage}%`} />
            </div>)}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 border-t pt-4 text-sm"><div><div className="text-xs text-muted-foreground">Role dengan akses aktif</div><div className="mt-1 font-bold">11 kategori</div></div><div><div className="text-xs text-muted-foreground">Akun perlu tinjauan</div><div className="mt-1 font-bold">23 akun</div></div></div>
        </Panel>

        <Panel title="Audit trail terkini" className="lg:col-span-2" action={<ShieldCheck className="h-4 w-4 text-muted-foreground" />}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b text-xs uppercase text-muted-foreground"><tr><th className="pb-3 pr-4 font-medium">Waktu</th><th className="px-3 pb-3 font-medium">Aktor</th><th className="px-3 pb-3 font-medium">Aktivitas</th><th className="px-3 pb-3 font-medium">Rincian</th><th className="pb-3 pl-3 font-medium">Status</th></tr></thead>
              <tbody className="divide-y">{auditEvents.map((event) => <tr key={`${event.time}-${event.action}`}><td className="py-3 pr-4 font-mono text-xs">{event.time}</td><td className="px-3 py-3">{event.actor}</td><td className="px-3 py-3 font-semibold">{event.action}</td><td className="px-3 py-3 text-xs text-muted-foreground">{event.detail}</td><td className="py-3 pl-3"><StatusBadge status={event.status} /></td></tr>)}</tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Jejak audit bersifat baca-saja dan mencatat perubahan akses maupun transaksi layanan.</p>
        </Panel>
      </div>
      <Panel title="Distribusi role nasional" className="mt-6">
        <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {roleDistribution.map((item) => {
            const share = Math.round((item.count / 48910) * 100);
            return <div key={item.role}>
              <div className="mb-1.5 flex items-center justify-between gap-3 text-sm"><span className="font-medium">{item.role}</span><span className="shrink-0 text-muted-foreground">{new Intl.NumberFormat("id-ID").format(item.count)} · {share}%</span></div>
              <Progress value={share} aria-label={`${item.role}: ${share}% dari akun terdaftar`} />
            </div>;
          })}
        </div>
      </Panel>
    </>
  );
}
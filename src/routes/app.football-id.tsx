import { createFileRoute } from "@tanstack/react-router";
import { BadgeCheck, FileText, Lock, QrCode } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { PageHeader, Panel, StatusBadge } from "@/components/boladid/ui-bits";
import { logos } from "@/components/boladid/brand";
import { useRole } from "@/components/boladid/role-context";
import { ktaRecords, person } from "@/lib/boladid-data";

export const Route = createFileRoute("/app/football-id")({
  head: () => ({ meta: [{ title: "Football ID — A-PSSI BoladID" }, { name: "description", content: "Identitas sepakbola, kartu digital, verifikasi, dan privasi." }, { property: "og:title", content: "Football ID — A-PSSI BoladID" }, { property: "og:description", content: "Identitas sepakbola, kartu digital, verifikasi, dan privasi." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

function Page() {
  const { role } = useRole();
  const coach = role === "coach" || role === "apssi";
  return (
    <>
      <PageHeader title={coach ? "KTA Digital & Lisensi" : "Football ID Saya"} subtitle="Identitas utama Anda — tetap sama di semua peran." />
      <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
        <div className="rounded-2xl bg-idcard p-6 text-primary-foreground shadow-elegant">
          <div className="flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-[0.25em] text-gold">{coach ? "KTA APSSI" : "Football ID"}</span><img src={coach ? logos.apssi : logos.pssi} alt="" className="h-10 w-10 rounded-full bg-card object-contain p-0.5" /></div>
          <div className="mt-6 font-display text-2xl font-extrabold">{coach ? "Dimas Saputra" : person.name}</div>
          <div className="text-sm text-primary-foreground/70">{coach ? "Lisensi C AFC · Jawa Barat" : `${person.position} · ${person.city}`}</div>
          <div className="mt-6 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
            <div><div className="font-mono text-sm tracking-wider">{coach ? "KTA-APSSI-32-004812" : person.footballId}</div><span className="mt-2 inline-flex items-center gap-1 rounded-full bg-success/25 px-2.5 py-1 text-xs font-semibold"><BadgeCheck className="h-3.5 w-3.5" /> Terverifikasi</span></div>
            <div className="rounded-lg bg-card p-1.5 text-primary"><QrCode className="h-16 w-16" /></div>
          </div>
        </div>
        <div className="space-y-6">
          <Panel title="Data identitas">
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div><dt className="text-muted-foreground">Tanggal lahir</dt><dd className="font-semibold">{person.dob}</dd></div>
              <div><dt className="text-muted-foreground">Kaki dominan</dt><dd className="font-semibold">{person.foot}</dd></div>
              <div><dt className="text-muted-foreground">Afiliasi</dt><dd className="font-semibold">{person.org}</dd></div>
              <div><dt className="text-muted-foreground">Berlaku hingga</dt><dd className="font-semibold">{coach ? (ktaRecords["KTA-APSSI-32-004812"]?.validUntil ?? "—") : "Seumur hidup"}</dd></div>
            </dl>
          </Panel>
          <Panel title="Verifikasi & dokumen">
            <ul className="divide-y text-sm">
              {[["Akta kelahiran", "verified"], ["Kartu Keluarga", "verified"], ["Pas foto terbaru", "pending"], ["Surat izin wali", "verified"]].map(([d, s]) => (
                <li key={d} className="flex items-center justify-between py-2.5"><span className="flex items-center gap-2"><FileText className="h-4 w-4 text-muted-foreground" />{d}</span><StatusBadge status={s as "verified" | "pending"} /></li>
              ))}
            </ul>
          </Panel>
          <Panel title="Privasi & persetujuan" action={<Lock className="h-4 w-4 text-muted-foreground" />}>
            {[["Tampilkan profil di portal publik", false], ["Izinkan scout terverifikasi melihat statistik", true], ["Publikasi foto pertandingan", false]].map(([l, v]) => (
              <label key={l as string} className="flex items-center justify-between gap-4 py-2 text-sm"><span>{l}</span><Switch defaultChecked={v as boolean} /></label>
            ))}
            <p className="mt-2 text-xs text-muted-foreground">Untuk pemain di bawah 18 tahun, perubahan memerlukan persetujuan wali.</p>
          </Panel>
        </div>
      </div>
    </>
  );
}

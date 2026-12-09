import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/boladid/ui-bits";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { inbox } from "@/lib/boladid-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/inbox")({
  head: () => ({ meta: [{ title: "Inbox — A-PSSI BoladID" }, { name: "description", content: "Notifikasi, undangan, permintaan, dan persetujuan." }, { property: "og:title", content: "Inbox — A-PSSI BoladID" }, { property: "og:description", content: "Notifikasi, undangan, permintaan, dan persetujuan." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

const tabs = ["Semua", "Undangan", "Persetujuan", "Notifikasi", "Pembayaran"];

function Page() {
  const [tab, setTab] = useState("Semua");
  const [done, setDone] = useState<string[]>([]);
  const [consentItem, setConsentItem] = useState<(typeof inbox)[number] | null>(null);
  const [clauses, setClauses] = useState({ medical: false, media: false, safeguarding: false });
  const [guardianName, setGuardianName] = useState("");
  const canSubmitConsent = clauses.medical && clauses.media && clauses.safeguarding && guardianName.trim().length > 2;

  const openConsent = (item: (typeof inbox)[number]) => {
    setConsentItem(item);
    setClauses({ medical: false, media: false, safeguarding: false });
    setGuardianName("");
  };

  const approveConsent = () => {
    if (!consentItem || !canSubmitConsent) return;
    setDone((current) => [...current, consentItem.title]);
    setConsentItem(null);
    toast.success("Persetujuan wali tersimpan resmi dengan stempel waktu");
  };

  const items = inbox.filter((i) => tab === "Semua" || i.kind === tab);
  return (
    <>
      <PageHeader title="Inbox" subtitle="Semua yang membutuhkan perhatian Anda." />
      <div className="mb-4 flex gap-2 overflow-x-auto">
        {tabs.map((t) => (<button key={t} onClick={() => setTab(t)} className={cn("shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium", tab === t ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>{t}</button>))}
      </div>
      <ul className="space-y-3">
        {items.map((i) => (
          <li key={i.title} className="rounded-xl border bg-card p-4">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
              <div className="min-w-0"><div className="text-xs font-semibold uppercase tracking-wide text-accent">{i.kind}</div><div className="font-semibold">{i.title}</div><div className="text-xs text-muted-foreground">{i.from} · {i.time}</div></div>
            </div>
            {i.action && (done.includes(i.title) ? <div className="mt-3 text-sm font-semibold text-success">Tanggapan terkirim</div> : (
              <div className="mt-3 flex gap-2">
                <button onClick={() => i.kind === "Persetujuan" ? openConsent(i) : (setDone([...done, i.title]), toast.success("Disetujui"))} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Setujui</button>
                <button onClick={() => { setDone([...done, i.title]); toast("Ditolak"); }} className="rounded-lg border px-4 py-2 text-sm font-semibold">Tolak</button>
              </div>
            ))}
          </li>
        ))}
      </ul>
      <Dialog open={Boolean(consentItem)} onOpenChange={(open) => { if (!open) setConsentItem(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Persetujuan Partisipasi &amp; Safeguarding Anak</DialogTitle>
            <DialogDescription>Tinjau setiap klausul dan berikan persetujuan sebagai orang tua atau wali.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 rounded-lg border bg-secondary/30 p-4 text-sm sm:grid-cols-2">
            <div><span className="text-muted-foreground">Nama anak</span><div className="font-semibold">Rizky Pratama</div></div>
            <div><span className="text-muted-foreground">Klub</span><div className="font-semibold">SSB Garuda Muda U-15</div></div>
            <div className="sm:col-span-2"><span className="text-muted-foreground">Kegiatan</span><div className="font-semibold">{consentItem?.title.replace("Persetujuan wali: ", "")}</div></div>
          </div>
          <div className="space-y-3">
            <label className="flex cursor-pointer gap-3 rounded-lg border p-3 text-sm"><input type="checkbox" checked={clauses.medical} onChange={(event) => setClauses((current) => ({ ...current, medical: event.target.checked }))} className="mt-0.5 size-4 shrink-0 accent-primary" /><span><strong className="block">Izin Medis &amp; Tindakan Darurat</strong><span className="text-muted-foreground">Memberikan wewenang kepada tim medis pertandingan resmi PSSI/APSSI untuk melakukan tindakan medis darurat jika terjadi cedera di lapangan.</span></span></label>
            <label className="flex cursor-pointer gap-3 rounded-lg border p-3 text-sm"><input type="checkbox" checked={clauses.media} onChange={(event) => setClauses((current) => ({ ...current, media: event.target.checked }))} className="mt-0.5 size-4 shrink-0 accent-primary" /><span><strong className="block">Hak Siar &amp; Publikasi Dokumentasi</strong><span className="text-muted-foreground">Mengizinkan penayangan siaran langsung, foto laga, dan statistik pertandingan anak untuk keperluan kompetisi resmi dan radar scouting.</span></span></label>
            <label className="flex cursor-pointer gap-3 rounded-lg border p-3 text-sm"><input type="checkbox" checked={clauses.safeguarding} onChange={(event) => setClauses((current) => ({ ...current, safeguarding: event.target.checked }))} className="mt-0.5 size-4 shrink-0 accent-primary" /><span><strong className="block">Kepatuhan Protokol Perlindungan Anak</strong><span className="text-muted-foreground">Menyatakan memahami aturan perlindungan anak (Child Safeguarding Guidelines) PSSI dan APSSI.</span></span></label>
          </div>
          <label className="grid gap-2 text-sm font-medium">Nama Lengkap Orang Tua / Wali Penandatangan
            <input value={guardianName} onChange={(event) => setGuardianName(event.target.value)} placeholder="Masukkan nama lengkap" className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          </label>
          <DialogFooter>
            <button onClick={() => setConsentItem(null)} className="rounded-md border px-4 py-2 text-sm font-semibold hover:bg-secondary">Batal</button>
            <button onClick={approveConsent} disabled={!canSubmitConsent} className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">Tanda Tangani Secara Digital &amp; Setujui</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

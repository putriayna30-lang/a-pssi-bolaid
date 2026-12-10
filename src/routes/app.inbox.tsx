import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Download, Eye, FileCheck, ShieldCheck, Inbox } from "lucide-react";
import { EmptyState, PageHeader, Panel } from "@/components/boladid/ui-bits";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { inbox } from "@/lib/boladid-data";
import { cn } from "@/lib/utils";
import { fetchInboxData, submitGuardianConsent } from "@/lib/data-adapter";

export const Route = createFileRoute("/app/inbox")({
  head: () => ({
    meta: [
      { title: "Inbox & Arsip Berita Acara — A-PSSI BoladID" },
      { name: "description", content: "Notifikasi, undangan, persetujuan wali, dan arsip digital BAP resmi." },
      { property: "og:title", content: "Inbox & Arsip Berita Acara — A-PSSI BoladID" }, { property: "og:description", content: "Notifikasi, undangan, persetujuan wali, dan arsip digital BAP resmi." }, { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Page,
});

interface BAPArchiveItem {
  id: string;
  matchTitle: string;
  competition: string;
  date: string;
  venue: string;
  referee: string;
  score: string;
  letterNumber: string;
  hashSha256: string;
  signedAt: string;
  incidentsCount: number;
}

const mockBAPArchives: BAPArchiveItem[] = [
  {
    id: "BAP-2026-ARC-01",
    matchTitle: "SSB Garuda Muda U-15 vs Persib Junior U-15",
    competition: "Piala Soeratin U-15 Jawa Barat 2026",
    date: "10 Des 2026 · 15:30 WIB",
    venue: "Stadion Arcamanik, Bandung",
    referee: "Ahmad Fauzi (C1 Nasional)",
    score: "2 - 1",
    letterNumber: "ST-WASIT/088/KOMWAS-JBR/XII/2026",
    hashSha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    signedAt: "10 Des 2026 17:35:12 WIB",
    incidentsCount: 4,
  },
  {
    id: "BAP-2026-SIL-04",
    matchTitle: "Bintang Timur U-15 vs UNI Bandung U-15",
    competition: "Liga Grassroots Asprov Jabar 2026",
    date: "06 Des 2026 · 08:30 WIB",
    venue: "Lapangan Siliwangi, Bandung",
    referee: "Budi Santoso (C2 Daerah)",
    score: "1 - 1",
    letterNumber: "ST-WASIT/082/KOMWAS-JBR/XII/2026",
    hashSha256: "7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069",
    signedAt: "06 Des 2026 10:20:44 WIB",
    incidentsCount: 2,
  },
];

const tabs = ["Semua", "Persetujuan", "Arsip BAP Resmi", "Undangan", "Pembayaran"];

function Page() {
  const [tab, setTab] = useState("Semua");
  const [done, setDone] = useState<string[]>([]);
  const [consentItem, setConsentItem] = useState<(typeof inbox)[number] | null>(null);
  const [selectedBAP, setSelectedBAP] = useState<BAPArchiveItem | null>(null);
  const [clauses, setClauses] = useState({ medical: false, media: false, safeguarding: false });
  const [guardianName, setGuardianName] = useState("");
  const [bapArchives, setBapArchives] = useState<BAPArchiveItem[]>(mockBAPArchives);
  const [consentAudit, setConsentAudit] = useState<Array<{ id: string; action: string; reason: string | null; evidence_hash: string; created_at: string }>>([]);
  const canSubmitConsent = clauses.medical && clauses.media && clauses.safeguarding && guardianName.trim().length > 2;

  useEffect(() => {
    void fetchInboxData().then((result) => {
      if (result.hasCloudData) {
        if (result.bapArchives.length > 0) setBapArchives(result.bapArchives);
        setConsentAudit(result.consentEntries);
      }
    });
  }, []);

  const openConsent = (item: (typeof inbox)[number]) => {
    setConsentItem(item);
    setClauses({ medical: false, media: false, safeguarding: false });
    setGuardianName("");
  };

  const approveConsent = async () => {
    if (!consentItem || !canSubmitConsent) return;
    try {
      await submitGuardianConsent({
        title: consentItem.title,
        guardianName: guardianName.trim(),
        medical: clauses.medical,
        media: clauses.media,
        safeguarding: clauses.safeguarding,
      });
      setDone((current) => [...current, consentItem.title]);
      setConsentItem(null);
      toast.success("Persetujuan wali tersimpan resmi dengan stempel waktu");
    } catch (error) {
      toast.error("Persetujuan belum tersimpan", { description: error instanceof Error ? error.message : "Coba kembali." });
    }
  };

  const handleDownloadBAP = (item: BAPArchiveItem) => {
    const text = `A-PSSI BERITA ACARA PERTANDINGAN (FORMULIR C-01)\nNomor SK Tugas: ${item.letterNumber}\nLaga: ${item.matchTitle}\nKompetisi: ${item.competition}\nWaktu: ${item.date}\nVenue: ${item.venue}\nWasit Utama: ${item.referee}\nSkor Akhir: ${item.score}\nTotal Insiden: ${item.incidentsCount}\nIntegritas Bukti (SHA-256): ${item.hashSha256}\nTanda Tangan Digital Sah: ${item.signedAt}`;
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Formulir_C01_${item.id}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("Salinan Formulir C-01 BAP berhasil diunduh");
  };

  const filtered = inbox.filter((item) => tab === "Semua" || item.kind === tab);

  return (
    <>
      <PageHeader
        title="Kotak Masuk & Log Pengarsipan"
        subtitle="Notifikasi, alur persetujuan perlindungan anak, dan arsip Berita Acara Pertandingan (BAP) resmi."
      />

      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {tabs.map((itemTab) => (
          <button
            key={itemTab}
            onClick={() => setTab(itemTab)}
            className={cn("shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors", tab === itemTab ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-secondary")}
          >
            {itemTab}
          </button>
        ))}
      </div>

      {tab === "Arsip BAP Resmi" ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-primary" />
              <div>
                <h3 className="text-sm font-semibold">Repositori Bukti Digital Berita Acara Pertandingan</h3>
                <p className="text-xs text-muted-foreground">Seluruh salinan ditandatangani secara kriptografis dan sah digunakan dalam audit PSSI.</p>
              </div>
            </div>
          </div>

          <div className="grid gap-4">
            {bapArchives.map((bap) => (
              <Panel key={bap.id} className="border-l-4 border-l-primary">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-primary">{bap.id}</span>
                      <Badge variant="outline">{bap.letterNumber}</Badge>
                      <Badge className="bg-success/15 text-success">Disahkan Digital</Badge>
                    </div>
                    <h3 className="font-display text-lg font-bold">{bap.matchTitle}</h3>
                    <p className="text-sm text-muted-foreground">{bap.competition} · Skor: <strong className="text-foreground">{bap.score}</strong></p>
                    <div className="grid gap-2 pt-2 text-xs text-muted-foreground sm:grid-cols-2">
                      <div><strong>Wasit:</strong> {bap.referee}</div>
                      <div><strong>Waktu & Tempat:</strong> {bap.venue}</div>
                      <div className="truncate font-mono text-[11px] sm:col-span-2"><strong>Fingerprint SHA-256:</strong> {bap.hashSha256}</div>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2 sm:flex-col sm:items-end">
                    <Button size="sm" variant="outline" onClick={() => setSelectedBAP(bap)} className="gap-1.5"><Eye className="h-4 w-4" /> Pratinjau BAP</Button>
                    <Button size="sm" onClick={() => handleDownloadBAP(bap)} className="gap-1.5"><Download className="h-4 w-4" /> Unduh Dokumen</Button>
                  </div>
                </div>
              </Panel>
            ))}
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={tab === "Semua" ? "Kotak Masuk Bersih" : `Tidak Ada Data Pada Kategori "${tab}"`}
          description={
            tab === "Semua"
              ? "Semua tugas, persetujuan wali, dan dokumen berita acara pertandingan Anda telah selesai diproses."
              : "Belum ada dokumen atau notifikasi aktif yang memerlukan tindakan Anda di kategori ini."
          }
          action={
            tab !== "Semua" ? (
              <Button variant="outline" size="sm" onClick={() => setTab("Semua")}>
                Lihat Semua Notifikasi
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="space-y-3">
          {filtered.map((item) => (
            <li key={item.title} className="rounded-xl border bg-card p-4 transition-all">
              <div className="text-xs font-semibold uppercase tracking-wide text-accent">{item.kind}</div>
              <div className="font-semibold">{item.title}</div>
              <div className="text-xs text-muted-foreground">{item.from} · {item.time}</div>
              {item.action && (
                done.includes(item.title) ? (
                  <div className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-success"><CheckCircle2 className="h-4 w-4" /> Tanggapan resmi telah tercatat di log audit</div>
                ) : (
                  <div className="mt-3 flex gap-2">
                    <button onClick={() => item.kind === "Persetujuan" ? openConsent(item) : (setDone((current) => [...current, item.title]), toast.success("Disetujui"))} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90">Setujui</button>
                    <button onClick={() => { setDone((current) => [...current, item.title]); toast("Ditolak"); }} className="rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-secondary">Tolak</button>
                  </div>
                )
              )}
            </li>
          ))}
        </ul>
      )}

      <Dialog open={Boolean(selectedBAP)} onOpenChange={(open) => { if (!open) setSelectedBAP(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <div className="flex items-center gap-2 text-primary"><FileCheck className="h-5 w-5" /><DialogTitle>Salinan Resmi Berita Acara Pertandingan (Formulir C-01)</DialogTitle></div>
            <DialogDescription>Dokumen pengesahan skor akhir, screening DSP, dan log kedisiplinan perangkat laga.</DialogDescription>
          </DialogHeader>
          {selectedBAP && (
            <div className="space-y-4">
              <div className="space-y-2 rounded-xl border bg-secondary/30 p-4 text-sm">
                <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground">Kompetisi</span><span className="font-semibold">{selectedBAP.competition}</span></div>
                <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground">Pertandingan</span><span className="font-semibold">{selectedBAP.matchTitle}</span></div>
                <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground">Skor Akhir</span><span className="font-display text-lg font-black text-primary">{selectedBAP.score}</span></div>
                <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground">Wasit Utama</span><span className="font-semibold">{selectedBAP.referee}</span></div>
                <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground">Nomor Surat Tugas</span><span className="font-mono text-xs">{selectedBAP.letterNumber}</span></div>
                <div className="flex justify-between pt-1"><span className="text-muted-foreground">Waktu Pengesahan</span><span className="text-xs">{selectedBAP.signedAt}</span></div>
              </div>
              <div className="rounded-lg border bg-muted/40 p-3 font-mono text-[11px] text-muted-foreground"><strong className="mb-1 block text-foreground">Integritas Kriptografi SHA-256</strong><span className="break-all">{selectedBAP.hashSha256}</span></div>
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setSelectedBAP(null)}>Tutup</Button>{selectedBAP && <Button onClick={() => handleDownloadBAP(selectedBAP)} className="gap-2"><Download className="h-4 w-4" /> Unduh Dokumen Resmi</Button>}</DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(consentItem)} onOpenChange={(open) => { if (!open) setConsentItem(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>Persetujuan Partisipasi &amp; Safeguarding Anak</DialogTitle><DialogDescription>Tinjau setiap klausul dan berikan persetujuan sebagai orang tua atau wali.</DialogDescription></DialogHeader>
          <div className="grid gap-3 rounded-lg border bg-secondary/30 p-4 text-sm sm:grid-cols-2">
            <div><span className="text-muted-foreground">Nama anak</span><div className="font-semibold">Rizky Pratama</div></div>
            <div><span className="text-muted-foreground">Klub</span><div className="font-semibold">SSB Garuda Muda U-15</div></div>
            <div className="sm:col-span-2"><span className="text-muted-foreground">Kegiatan</span><div className="font-semibold">{consentItem?.title.replace("Persetujuan wali: ", "")}</div></div>
          </div>
          <div className="space-y-3">
            <label className="flex cursor-pointer gap-3 rounded-lg border p-3 text-sm"><input type="checkbox" checked={clauses.medical} onChange={(event) => setClauses((current) => ({ ...current, medical: event.target.checked }))} className="mt-0.5 size-4 shrink-0 accent-primary" /><span><strong className="block">Izin Medis &amp; Tindakan Darurat</strong><span className="text-muted-foreground">Memberikan wewenang kepada tim medis pertandingan resmi PSSI/APSSI untuk tindakan medis darurat.</span></span></label>
            <label className="flex cursor-pointer gap-3 rounded-lg border p-3 text-sm"><input type="checkbox" checked={clauses.media} onChange={(event) => setClauses((current) => ({ ...current, media: event.target.checked }))} className="mt-0.5 size-4 shrink-0 accent-primary" /><span><strong className="block">Hak Siar &amp; Publikasi Dokumentasi</strong><span className="text-muted-foreground">Mengizinkan siaran langsung, foto laga, dan statistik anak untuk kompetisi dan radar scouting.</span></span></label>
            <label className="flex cursor-pointer gap-3 rounded-lg border p-3 text-sm"><input type="checkbox" checked={clauses.safeguarding} onChange={(event) => setClauses((current) => ({ ...current, safeguarding: event.target.checked }))} className="mt-0.5 size-4 shrink-0 accent-primary" /><span><strong className="block">Kepatuhan Protokol Perlindungan Anak</strong><span className="text-muted-foreground">Menyatakan memahami aturan perlindungan anak PSSI dan APSSI.</span></span></label>
          </div>
          <label className="grid gap-2 text-sm font-medium">Nama Lengkap Orang Tua / Wali Penandatangan<input value={guardianName} onChange={(event) => setGuardianName(event.target.value)} placeholder="Masukkan nama lengkap" className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" /></label>
          <DialogFooter><button onClick={() => setConsentItem(null)} className="rounded-md border px-4 py-2 text-sm font-semibold hover:bg-secondary">Batal</button><button onClick={approveConsent} disabled={!canSubmitConsent} className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">Tanda Tangani Secara Digital &amp; Setujui</button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

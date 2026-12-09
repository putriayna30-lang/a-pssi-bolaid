import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { QrCode, SearchX } from "lucide-react";
import { PublicShell } from "@/components/boladid/public-shell";
import { StatusBadge } from "@/components/boladid/ui-bits";
import { logos } from "@/components/boladid/brand";
import { ktaRecords } from "@/lib/boladid-data";

export const Route = createFileRoute("/verifikasi")({
  head: () => ({ meta: [{ title: "Verifikasi KTA — A-PSSI BoladID" }, { name: "description", content: "Periksa keabsahan Kartu Tanda Anggota digital pelatih APSSI." }, { property: "og:title", content: "Verifikasi KTA — A-PSSI BoladID" }, { property: "og:description", content: "Periksa keabsahan Kartu Tanda Anggota digital pelatih APSSI." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Page,
});

function Page() {
  const [q, setQ] = useState("");
  const [searched, setSearched] = useState<string | null>(null);
  const rec = searched ? ktaRecords[searched.trim().toUpperCase()] : undefined;
  return (
    <PublicShell>
      <div className="mx-auto max-w-2xl px-4 py-14">
        <img src={logos.apssi} alt="Logo APSSI" className="mx-auto h-20 w-20 object-contain" />
        <h1 className="mt-4 text-center font-display text-3xl font-black">Verifikasi KTA Pelatih</h1>
        <p className="mt-2 text-center text-muted-foreground">Masukkan nomor KTA atau pindai QR pada kartu digital.</p>
        <form onSubmit={(e) => { e.preventDefault(); setSearched(q); }} className="mt-8 flex gap-2">
          <input aria-label="Nomor KTA" value={q} onChange={(e) => setQ(e.target.value)} placeholder="KTA-APSSI-32-004812" className="min-w-0 flex-1 rounded-lg border bg-card px-4 py-3 font-mono text-sm outline-hidden focus:ring-3 focus:ring-ring/30" />
          <button className="rounded-lg bg-primary px-5 font-semibold text-primary-foreground">Periksa</button>
        </form>
        <button type="button" onClick={() => { setQ("KTA-APSSI-32-004812"); setSearched("KTA-APSSI-32-004812"); }} className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-accent"><QrCode className="h-4 w-4" /> Coba contoh nomor</button>

        {searched && (rec ? (
          <div className="mt-8 rounded-xl border bg-card p-6">
            <div className="flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Hasil verifikasi</span><StatusBadge status={rec.status} /></div>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <div><dt className="text-muted-foreground">Nama</dt><dd className="font-semibold">{rec.name}</dd></div>
              <div><dt className="text-muted-foreground">Nomor KTA</dt><dd className="font-mono">{rec.number}</dd></div>
              <div><dt className="text-muted-foreground">Lisensi</dt><dd className="font-semibold">{rec.license}</dd></div>
              <div><dt className="text-muted-foreground">Berlaku hingga</dt><dd className="font-semibold">{rec.validUntil}</dd></div>
            </dl>
            <p className="mt-4 text-xs text-muted-foreground">Hanya data yang diizinkan untuk publik yang ditampilkan.</p>
          </div>
        ) : (
          <div className="mt-8 flex items-center gap-3 rounded-xl border border-dashed bg-card p-6 text-sm text-muted-foreground"><SearchX className="h-5 w-5" /> KTA tidak ditemukan. Periksa kembali nomor yang dimasukkan.</div>
        ))}
      </div>
    </PublicShell>
  );
}

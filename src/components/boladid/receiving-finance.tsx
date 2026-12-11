import { useState } from "react";
import { Download, FileSearch, Landmark, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, ListSkeleton, PageHeader, Stat } from "./ui-bits";
import { receivingTotals, allowedReceivingCategories, type ReceivingRole } from "@/lib/finance-governance";
import type { Invoice, InvoiceCategory } from "@/lib/boladid-data";

const portals: Record<ReceivingRole, { title: string; subtitle: string }> = {
  apssi: { title: "Penerimaan & Rekonsiliasi APSSI", subtitle: "Penerimaan iuran KTA 38 DPD, dana pengembangan kepelatihan CPD, dan bukti setoran asosiasi." },
  pssi: { title: "Penerimaan & Rekonsiliasi PSSI", subtitle: "Penerimaan afiliasi SSB binaan Asprov, retribusi izin turnamen, dan administrasi kompetisi." },
  admin: { title: "Rekonsiliasi Keuangan Platform", subtitle: "Pengawasan menyeluruh arus kas ekosistem dan pemeriksaan integritas transaksi nasional." },
};

const categoryLabels: Record<InvoiceCategory, string> = {
  iuran: "Iuran Afiliasi SSB",
  kta: "Iuran KTA APSSI",
  lisensi: "Pendidikan & CPD Filanesia",
  kompetisi: "Registrasi & Rekomendasi Liga",
};

const currency = (value: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);

export function ReceivingFinance({ role, invoices, loading }: { role: ReceivingRole; invoices: Invoice[]; loading: boolean }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState<"all" | InvoiceCategory>("all");
  const [selected, setSelected] = useState<Invoice | null>(null);
  const allowedCategories = allowedReceivingCategories(role);
  const jurisdictionalInvoices = invoices.filter((invoice) => allowedCategories.includes(invoice.category));
  const totals = receivingTotals(jurisdictionalInvoices);
  const visible = jurisdictionalInvoices.filter((invoice) => {
    const matchesStatus = status === "all" || invoice.status === status;
    const matchesCategory = categoryFilter === "all" || invoice.category === categoryFilter;
    const matchesQuery = `${invoice.id} ${invoice.title}`.toLowerCase().includes(query.toLowerCase());
    return matchesStatus && matchesCategory && matchesQuery;
  });
  const portal = portals[role];

  const exportCsv = () => {
    const cell = (value: string | number) => `"${String(value).replace(/^[=+@-]/, "'$&").replaceAll('"', '""')}"`;
    const lines = [["ID", "Penerimaan", "Kategori", "Nominal", "Status", "Tanggal diterima", "Nomor bukti"], ...visible.map((row) => [row.id, row.title, categoryLabels[row.category], row.amount, row.status, row.paidAt ?? "", row.receiptNo ?? ""])];
    const url = URL.createObjectURL(new Blob(["\ufeff", lines.map((line) => line.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8;" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `penerimaan-${role}-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return <>
    <PageHeader title={portal.title} subtitle={portal.subtitle} actions={<Button variant="outline" disabled={loading || !visible.length} onClick={exportCsv}><Download className="mr-2 h-4 w-4" />Ekspor CSV</Button>} />
    <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Stat label="Penerimaan tercatat" value={loading ? "—" : currency(totals.received)} hint={`Kategori yurisdiksi: ${allowedCategories.map((category) => category.toUpperCase()).join(", ")}`} />
      <Stat label="Setoran belum diterima" value={loading ? "—" : currency(totals.outstanding)} hint="Menunggu settlement" />
      <Stat label="Setoran jatuh tempo" value={loading ? "—" : currency(totals.overdue)} hint="Perlu eskalasi wilayah" />
      <Stat label="Pencocokan bank" value="Belum tersedia" hint="Rekonsiliasi mutasi langsung belum aktif" />
    </div>
    <Tabs defaultValue="receipts">
      <TabsList className="mb-5 flex h-auto flex-wrap justify-start">
        <TabsTrigger value="receipts">Monitoring Penerimaan ({visible.length})</TabsTrigger>
        <TabsTrigger value="reconciliation">Rekonsiliasi Bank</TabsTrigger>
      </TabsList>
      <TabsContent value="receipts" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input aria-label="Cari penerimaan" placeholder="Cari nomor invoice atau judul penerimaan..." value={query} onChange={(event) => setQuery(event.target.value)} className="sm:flex-1" />
          {allowedCategories.length > 1 && <select aria-label="Kategori penerimaan" className="h-10 rounded-md border bg-background px-3 text-sm" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value as "all" | InvoiceCategory)}>
            <option value="all">Semua Kategori Kewenangan</option>{allowedCategories.map((category) => <option key={category} value={category}>{categoryLabels[category]}</option>)}
          </select>}
          <select aria-label="Status penerimaan" className="h-10 rounded-md border bg-background px-3 text-sm" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">Semua status</option><option value="paid">Diterima (Lunas)</option><option value="pending">Menunggu setoran</option><option value="overdue">Jatuh tempo</option>
          </select>
        </div>
        <div className="flex items-center gap-2 rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" /><span><strong>Kewenangan Khusus:</strong> Workspace {role.toUpperCase()} terisolasi hanya untuk kategori: {allowedCategories.map((category) => categoryLabels[category]).join(" & ")}.</span></div>
        {loading ? <ListSkeleton count={3} /> : visible.length ? <div className="overflow-x-auto border-y">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b text-muted-foreground"><tr><th className="py-3 pr-4">Penerimaan</th><th className="pr-4">Kategori</th><th className="pr-4">Nominal</th><th className="pr-4">Status Setoran</th><th className="py-3">Bukti</th></tr></thead>
            <tbody>{visible.map((invoice) => <tr key={invoice.id} className="border-b last:border-0 transition-colors hover:bg-muted/20">
              <td className="py-4 pr-4"><p className="font-semibold">{invoice.title}</p><p className="max-w-64 break-all text-xs text-muted-foreground">{invoice.id}</p></td>
              <td className="pr-4"><Badge variant="outline">{categoryLabels[invoice.category]}</Badge></td>
              <td className="whitespace-nowrap pr-4 font-semibold">{currency(invoice.amount)}</td>
              <td className="pr-4"><Badge variant={invoice.status === "paid" ? "default" : invoice.status === "overdue" ? "destructive" : "secondary"}>{invoice.status === "paid" ? "Diterima" : invoice.status === "overdue" ? "Jatuh Tempo" : "Menunggu Setoran"}</Badge></td>
              <td><Button variant="outline" size="sm" onClick={() => setSelected(invoice)}><FileSearch className="mr-2 h-4 w-4" />Periksa</Button></td>
            </tr>)}</tbody>
          </table>
        </div> : <EmptyState icon={Landmark} title="Belum ada catatan penerimaan" description={`Tidak ada setoran invoice kategori ${allowedCategories.map((category) => categoryLabels[category]).join(" / ")} yang sesuai filter.`} />}
      </TabsContent>
      <TabsContent value="reconciliation"><EmptyState icon={Landmark} title="Rekonsiliasi mutasi bank belum terhubung" description="Layanan host-to-host mutasi rekening koran bank belum diaktifkan. Verifikasi setoran dilakukan melalui kwitansi resmi yang tercatat di database Supabase." /></TabsContent>
    </Tabs>
    <Dialog open={Boolean(selected)} onOpenChange={(open) => { if (!open) setSelected(null); }}>
      <DialogContent><DialogHeader><DialogTitle>Rincian Penerimaan & Bukti Setoran</DialogTitle><DialogDescription className="break-all">{selected?.id}</DialogDescription></DialogHeader>{selected && <dl className="grid gap-3 text-sm"><div><dt className="text-muted-foreground">Judul Tagihan</dt><dd className="font-medium">{selected.title}</dd></div><div><dt className="text-muted-foreground">Kategori Kewenangan</dt><dd className="font-medium">{categoryLabels[selected.category]}</dd></div><div><dt className="text-muted-foreground">Nominal Penerimaan</dt><dd className="text-lg font-bold text-primary">{currency(selected.amount)}</dd></div><div><dt className="text-muted-foreground">Tanggal Pembayaran</dt><dd>{selected.paidAt ?? "Belum ada konfirmasi bayar"}</dd></div><div><dt className="text-muted-foreground">Nomor Kwitansi Resmi</dt><dd className="font-mono">{selected.receiptNo ?? "Belum terbit"}</dd></div><div><dt className="text-muted-foreground">Metode Pembayaran</dt><dd>{selected.paymentMethod ?? "Virtual Account / QRIS"}</dd></div></dl>}</DialogContent>
    </Dialog>
  </>;
}
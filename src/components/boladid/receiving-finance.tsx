import { useState } from "react";
import { Download, FileSearch, Landmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, ListSkeleton, PageHeader, Stat } from "./ui-bits";
import { receivingTotals, type ReceivingRole } from "@/lib/finance-governance";
import type { Invoice } from "@/lib/boladid-data";

const portals = {
  apssi: { title: "Penerimaan & Rekonsiliasi APSSI", subtitle: "Setoran KTA, pendidikan kepelatihan, dan bukti penerimaan asosiasi." },
  pssi: { title: "Penerimaan & Rekonsiliasi PSSI", subtitle: "Penerimaan federasi, afiliasi, dan administrasi kompetisi." },
  admin: { title: "Rekonsiliasi Keuangan Platform", subtitle: "Pengawasan penerimaan ekosistem dan pemeriksaan bukti transaksi." },
};
const categories = { iuran: "Iuran", kta: "KTA", lisensi: "Pendidikan & Lisensi", kompetisi: "Kompetisi" };
const currency = (value: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);

export function ReceivingFinance({ role, invoices, loading }: { role: ReceivingRole; invoices: Invoice[]; loading: boolean }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState<Invoice | null>(null);
  const totals = receivingTotals(invoices);
  const visible = invoices.filter((invoice) => (status === "all" || invoice.status === status)
    && `${invoice.id} ${invoice.title}`.toLowerCase().includes(query.toLowerCase()));
  const portal = portals[role];

  const exportCsv = () => {
    const cell = (value: string | number) => `"${String(value).replace(/^[=+@-]/, "'$&").replaceAll('"', '""')}"`;
    const lines = [["ID", "Penerimaan", "Kategori", "Nominal", "Status", "Tanggal diterima", "Nomor bukti"],
      ...visible.map((row) => [row.id, row.title, categories[row.category], row.amount, row.status, row.paidAt ?? "", row.receiptNo ?? ""])];
    const url = URL.createObjectURL(new Blob(["\ufeff", lines.map((line) => line.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8;" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `penerimaan-${role}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return <>
    <PageHeader title={portal.title} subtitle={portal.subtitle} actions={<Button variant="outline" disabled={loading || !visible.length} onClick={exportCsv}><Download className="mr-2 h-4 w-4" />Ekspor CSV</Button>} />
    <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Stat label="Penerimaan tercatat" value={loading ? "—" : currency(totals.received)} hint="Invoice berstatus lunas" />
      <Stat label="Setoran belum diterima" value={loading ? "—" : currency(totals.outstanding)} />
      <Stat label="Setoran jatuh tempo" value={loading ? "—" : currency(totals.overdue)} />
      <Stat label="Pencocokan bank" value="Belum tersedia" hint="Belum ada data mutasi bank" />
    </div>
    <Tabs defaultValue="receipts">
      <TabsList className="mb-5 flex h-auto flex-wrap justify-start">
        <TabsTrigger value="receipts">Monitoring Penerimaan</TabsTrigger>
        <TabsTrigger value="reconciliation">Rekonsiliasi</TabsTrigger>
      </TabsList>
      <TabsContent value="receipts" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input aria-label="Cari penerimaan" placeholder="Cari nomor atau judul penerimaan" value={query} onChange={(event) => setQuery(event.target.value)} />
          <select aria-label="Status penerimaan" className="h-10 rounded-md border bg-background px-3 text-sm" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">Semua status</option><option value="paid">Diterima</option><option value="pending">Menunggu setoran</option><option value="overdue">Jatuh tempo</option>
          </select>
        </div>
        <p className="text-xs text-muted-foreground">Cakupan: invoice yang dapat diakses akun ini. Status lunas belum berarti telah cocok dengan mutasi bank.</p>
        {loading ? <ListSkeleton count={3} /> : visible.length ? <div className="overflow-x-auto border-y">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b text-muted-foreground"><tr><th className="py-3 pr-4">Penerimaan</th><th className="pr-4">Kategori</th><th className="pr-4">Nominal</th><th className="pr-4">Status setoran</th><th className="py-3">Bukti</th></tr></thead>
            <tbody>{visible.map((invoice) => <tr key={invoice.id} className="border-b last:border-0">
              <td className="py-4 pr-4"><p className="font-semibold">{invoice.title}</p><p className="max-w-64 break-all text-xs text-muted-foreground">{invoice.id}</p></td>
              <td className="pr-4">{categories[invoice.category]}</td><td className="whitespace-nowrap pr-4 font-semibold">{currency(invoice.amount)}</td>
              <td className="pr-4"><Badge variant="outline">{invoice.status === "paid" ? "Diterima" : invoice.status === "overdue" ? "Jatuh tempo" : "Menunggu setoran"}</Badge></td>
              <td><Button variant="outline" size="sm" onClick={() => setSelected(invoice)}><FileSearch className="mr-2 h-4 w-4" />Periksa Rincian</Button></td>
            </tr>)}</tbody>
          </table>
        </div> : <EmptyState icon={Landmark} title="Belum ada penerimaan" description="Tidak ada invoice yang sesuai dengan cakupan akun dan filter ini." />}
      </TabsContent>
      <TabsContent value="reconciliation">
        <EmptyState icon={Landmark} title="Rekonsiliasi bank belum tersedia" description="Mutasi bank dan referensi penyetoran belum terhubung. Tidak ada perubahan status pembayaran dari halaman ini." />
      </TabsContent>
    </Tabs>
    <Dialog open={Boolean(selected)} onOpenChange={(open) => { if (!open) setSelected(null); }}>
      <DialogContent><DialogHeader><DialogTitle>Rincian Penerimaan</DialogTitle><DialogDescription className="break-all">{selected?.id}</DialogDescription></DialogHeader>
        {selected && <dl className="grid gap-3 text-sm">
          <div><dt className="text-muted-foreground">Penerimaan</dt><dd>{selected.title}</dd></div>
          <div><dt className="text-muted-foreground">Nominal</dt><dd className="font-semibold">{currency(selected.amount)}</dd></div>
          <div><dt className="text-muted-foreground">Tanggal penerimaan</dt><dd>{selected.paidAt ?? "Belum tercatat"}</dd></div>
          <div><dt className="text-muted-foreground">Nomor bukti</dt><dd>{selected.receiptNo ?? "Belum tersedia"}</dd></div>
          <div><dt className="text-muted-foreground">Pencocokan bank</dt><dd>Belum tersedia</dd></div>
        </dl>}
      </DialogContent>
    </Dialog>
  </>;
}
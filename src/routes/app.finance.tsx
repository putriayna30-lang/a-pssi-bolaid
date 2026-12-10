import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Check, CheckCircle2, Copy, CreditCard, Download, HeartPulse,
  Plus, QrCode, Receipt, Search, ShieldCheck, ShoppingCart,
  Star, FileSpreadsheet,
} from "lucide-react";
import { PageHeader, Panel, Stat } from "@/components/boladid/ui-bits";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  initialInvoices,
  marketplaceCatalog,
  initialActivePolicies,
  type Invoice,
  type InvoiceCategory,
  type MarketplaceCategory,
  type MarketplaceItem,
  type ActivePolicyOrOrder,
} from "@/lib/boladid-data";
import { cn } from "@/lib/utils";
import { fetchFinanceInvoices } from "@/lib/data-adapter";

export const Route = createFileRoute("/app/finance")({
  head: () => ({
    meta: [
      { title: "Keuangan, Asuransi & Logistik — A-PSSI BoladID" },
      { name: "description", content: "Pengelolaan iuran, asuransi atlet muda, marketplace ekosistem, dan kwitansi resmi." },
      { property: "og:title", content: "Keuangan, Asuransi & Logistik — A-PSSI BoladID" }, { property: "og:description", content: "Pengelolaan iuran, asuransi atlet muda, marketplace ekosistem, dan kwitansi resmi." }, { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Page,
});

const categoryLabels: Record<InvoiceCategory, string> = {
  iuran: "Iuran SSB",
  kta: "KTA APSSI",
  lisensi: "Edukasi & Lisensi",
  kompetisi: "Registrasi Liga",
};

const invoiceCategories: Array<{ id: "all" | InvoiceCategory; label: string }> = [
  { id: "all", label: "Semua Kategori" },
  { id: "iuran", label: "Iuran SSB" },
  { id: "kta", label: "KTA APSSI" },
  { id: "lisensi", label: "Lisensi & Edukasi" },
  { id: "kompetisi", label: "Biaya Kompetisi" },
];

const marketplaceCategories: Array<{ id: "all" | MarketplaceCategory; label: string }> = [
  { id: "all", label: "Semua Kategori" },
  { id: "asuransi", label: "Asuransi Cedera Atlet" },
  { id: "medis", label: "Medis & Ambulans" },
  { id: "logistik", label: "Bola & Perlengkapan" },
  { id: "venue", label: "Sewa Lapangan" },
];

type PaymentMethod = "qris" | "bca_va" | "mandiri_va" | "bri_va";

const paymentMethodLabels: Record<PaymentMethod, string> = {
  qris: "QRIS GPN Standar BI",
  bca_va: "BCA Virtual Account",
  mandiri_va: "Mandiri Virtual Account",
  bri_va: "BRI Virtual Account",
};

const virtualAccounts: Record<Exclude<PaymentMethod, "qris">, string> = {
  bca_va: "8801327308152011",
  mandiri_va: "8910827311029940",
  bri_va: "7012327308152011",
};

function formatIDR(value: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
}

function formatVA(value: string) {
  return value.replace(/\s/g, "").replace(/(.{4})/g, "$1 ").trim();
}

function Page() {
  const [activeTab, setActiveTab] = useState("invoices");
  const [invoices, setInvoices] = useState<Invoice[]>(initialInvoices);
  const [filterCategory, setFilterCategory] = useState<"all" | InvoiceCategory>("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [checkoutInvoice, setCheckoutInvoice] = useState<Invoice | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("qris");
  const [isCopied, setIsCopied] = useState(false);
  const [receiptInvoice, setReceiptInvoice] = useState<Invoice | null>(null);

  const [selectedMktCategory, setSelectedMktCategory] = useState<"all" | MarketplaceCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeItemDetail, setActiveItemDetail] = useState<MarketplaceItem | null>(null);
  const [orderModalItem, setOrderModalItem] = useState<MarketplaceItem | null>(null);
  const [orderBeneficiary, setOrderBeneficiary] = useState("Rizky Pratama (BID-3273-0815-2011)");
  const [orderDurationMonths, setOrderDurationMonths] = useState(6);
  const [orderQuantity, setOrderQuantity] = useState(1);

  const [policies, setPolicies] = useState<ActivePolicyOrOrder[]>(initialActivePolicies);
  const [claimModalPolicy, setClaimModalPolicy] = useState<ActivePolicyOrOrder | null>(null);
  const [claimDiagnosis, setClaimDiagnosis] = useState("");
  const [claimHospital, setClaimHospital] = useState("");
  const [claimAmount, setClaimAmount] = useState("");
  const [claimMatchBAP, setClaimMatchBAP] = useState("BAP-2026-ARC-01");

  useEffect(() => {
    void fetchFinanceInvoices().then((result) => {
      if (!result.hasCloudData) return;
      setInvoices((current) => result.invoices.map((row) => {
        const fallback = current.find((invoice) => invoice.id === row.id);
        return {
          id: row.id,
          title: row.title,
          category: row.category,
          amount: Number(row.amount),
          dueDate: new Date(row.due_date).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }),
          status: row.status === "paid" ? "paid" : row.status === "overdue" ? "overdue" : "pending",
          recipient: fallback?.recipient ?? "Akun terdaftar",
          biller: fallback?.biller ?? "Penyelenggara terdaftar",
          ...(row.paid_at ? { paidAt: new Date(row.paid_at).toLocaleString("id-ID") } : {}),
          ...(row.receipt_number ? { receiptNo: row.receipt_number } : {}),
          items: fallback?.items ?? [{ description: row.title, qty: 1, price: Number(row.amount) }],
        };
      }));
    });
  }, []);

  const filteredInvoices = invoices.filter((invoice) =>
    (filterCategory === "all" || invoice.category === filterCategory)
    && (filterStatus === "all" || invoice.status === filterStatus)
  );
  const pendingInvoices = invoices.filter((invoice) => invoice.status === "pending");
  const pendingTotal = pendingInvoices.reduce((total, invoice) => total + invoice.amount, 0);
  const paidTotal = invoices.filter((invoice) => invoice.status === "paid").reduce((total, invoice) => total + invoice.amount, 0);

  const filteredMarketplace = marketplaceCatalog.filter((item) => {
    if (selectedMktCategory !== "all" && item.category !== selectedMktCategory) return false;
    const query = searchQuery.trim().toLowerCase();
    return !query || item.name.toLowerCase().includes(query) || item.provider.toLowerCase().includes(query) || item.description.toLowerCase().includes(query);
  });

  const handleCopyVA = async () => {
    if (paymentMethod === "qris") return;
    try {
      await navigator.clipboard.writeText(virtualAccounts[paymentMethod]);
      setIsCopied(true);
      toast.success("Nomor Virtual Account disalin ke clipboard.");
      window.setTimeout(() => setIsCopied(false), 2000);
    } catch {
      toast.error("Nomor Virtual Account tidak dapat disalin.");
    }
  };

  const simulateSuccessPayment = () => {
    if (!checkoutInvoice) return;
    const now = new Date();
    const paidAt = `${now.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })} · ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")} WIB`;
    const receiptNo = `REC-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}-${Math.floor(1000 + Math.random() * 9000)}`;
    const paidInvoice: Invoice = { ...checkoutInvoice, status: "paid", paidAt, paymentMethod: paymentMethodLabels[paymentMethod], receiptNo };
    setInvoices((current) => current.map((invoice) => invoice.id === paidInvoice.id ? paidInvoice : invoice));
    setCheckoutInvoice(null);
    setReceiptInvoice(paidInvoice);
    toast.success("Pembayaran Berhasil Diverifikasi!", { description: `Tagihan ${paidInvoice.title} telah lunas.` });
  };

  const handleCreateOrder = () => {
    if (!orderModalItem) return;
    const calculatedTotal = orderModalItem.category === "asuransi"
      ? orderModalItem.price * orderDurationMonths
      : orderModalItem.price * orderQuantity;
    const beneficiaryName = orderBeneficiary.split(" (")[0] || orderBeneficiary;
    const footballIdMatch = orderBeneficiary.match(/\(([^)]+)\)/);
    const newOrder: ActivePolicyOrOrder = {
      id: `ORD-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      itemTitle: orderModalItem.name,
      category: orderModalItem.category,
      provider: orderModalItem.provider,
      beneficiaryName,
      footballId: footballIdMatch?.[1] || "ORG-32-004",
      policyOrOrderNumber: `POL-${Date.now().toString().slice(-8)}`,
      coverage: orderModalItem.coverageMax || "Paket Layanan Resmi Terverifikasi",
      premiumPaid: calculatedTotal,
      startDate: new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }),
      expiryDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }),
      status: "active",
    };
    setPolicies((current) => [newOrder, ...current]);
    setOrderModalItem(null);
    setActiveTab("policies");
    toast.success("Pesanan & Polis Berhasil Diterbitkan!", { description: `${orderModalItem.name} aktif untuk ${beneficiaryName}.` });
  };

  const handleFileClaim = () => {
    if (!claimModalPolicy || !claimDiagnosis.trim() || !claimAmount.trim()) {
      toast.error("Lengkapi diagnosis dan biaya klaim.");
      return;
    }
    const claimNumber = `CLM-2026-${Math.floor(100 + Math.random() * 900)}`;
    const parsedAmount = parseInt(claimAmount.replace(/\D/g, ""), 10) || 2500000;
    setPolicies((current) => current.map((policy) => policy.id === claimModalPolicy.id ? {
      ...policy,
      claimHistory: [{
        claimId: claimNumber,
        incidentDate: new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }),
        description: `${claimDiagnosis} (RS: ${claimHospital || "RS Ortopedi Mitra"}) · BAP ${claimMatchBAP}`,
        amountRequested: parsedAmount,
        amountApproved: Math.round(parsedAmount * 0.95),
        status: "in_review",
      }, ...(policy.claimHistory || [])],
    } : policy));
    setClaimModalPolicy(null);
    setClaimDiagnosis("");
    setClaimHospital("");
    setClaimAmount("");
    toast.success("Pengajuan Klaim Asuransi Dikirim!", { description: `Nomor Tiket: ${claimNumber}. Tim medis Asprov PSSI memverifikasi dokumen.` });
  };

  return (
    <>
      <PageHeader title="Pusat Keuangan, Asuransi & Logistik" subtitle="Iuran akademi, lisensi, perlindungan cedera, dan pemesanan layanan ekosistem." />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Tagihan Menunggu" value={formatIDR(pendingTotal)} hint={`${pendingInvoices.length} tagihan perlu diselesaikan`} />
        <Stat label="Total Terbayar" value={formatIDR(paidTotal)} hint="Kwitansi digital tersimpan resmi" />
        <Stat label="Atlet Terlindungi" value={`${policies.filter((policy) => policy.category === "asuransi" && policy.status === "active").length} Siswa`} hint="Jaminan medis aktif" />
        <Stat label="Standar Medis Matchday" value="100% Siaga" hint="Ambulans & AED terverifikasi" />
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4">
          <TabsTrigger value="invoices" className="gap-2"><Receipt className="h-4 w-4" />Tagihan & Pembayaran</TabsTrigger>
          <TabsTrigger value="marketplace" className="gap-2"><ShoppingCart className="h-4 w-4" />Marketplace Ekosistem</TabsTrigger>
          <TabsTrigger value="policies" className="gap-2"><ShieldCheck className="h-4 w-4" />Polis & Klaim</TabsTrigger>
          <TabsTrigger value="reports" className="gap-2"><FileSpreadsheet className="h-4 w-4" />Rekonsiliasi & Laporan</TabsTrigger>
        </TabsList>

        <TabsContent value="invoices" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter kategori tagihan">
              {invoiceCategories.map((category) => <button key={category.id} type="button" onClick={() => setFilterCategory(category.id)} className={cn("shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold", filterCategory === category.id ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>{category.label}</button>)}
            </div>
            <select aria-label="Filter status tagihan" value={filterStatus} onChange={(event) => setFilterStatus(event.target.value)} className="h-9 rounded-md border bg-background px-3 text-xs"><option value="all">Semua Status</option><option value="pending">Menunggu Pembayaran</option><option value="paid">Lunas</option><option value="overdue">Jatuh Tempo</option></select>
          </div>
          <div className="space-y-3">{filteredInvoices.map((invoice) => <Panel key={invoice.id} className="p-4"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div className="space-y-1.5"><div className="flex flex-wrap items-center gap-2"><span className="text-xs font-bold uppercase text-accent">{categoryLabels[invoice.category]}</span><span className="text-xs text-muted-foreground">#{invoice.id}</span><Badge variant={invoice.status === "paid" ? "secondary" : "outline"}>{invoice.status === "paid" ? "Lunas" : invoice.status === "overdue" ? "Jatuh Tempo" : "Menunggu Pembayaran"}</Badge></div><h3 className="text-lg font-bold">{invoice.title}</h3><p className="text-xs text-muted-foreground">Penerbit: <strong className="text-foreground">{invoice.biller}</strong> · Untuk: <strong className="text-foreground">{invoice.recipient}</strong> · Jatuh tempo: {invoice.dueDate}</p></div><div className="text-left sm:text-right"><div className="text-xl font-black">{formatIDR(invoice.amount)}</div>{invoice.status === "paid" ? <Button variant="outline" size="sm" className="mt-2 gap-1.5" onClick={() => setReceiptInvoice(invoice)}><Receipt className="h-3.5 w-3.5" />Lihat Kwitansi</Button> : <Button size="sm" className="mt-2 gap-1.5" onClick={() => setCheckoutInvoice(invoice)}><CreditCard className="h-3.5 w-3.5" />Bayar Sekarang</Button>}</div></div></Panel>)}</div>
        </TabsContent>

        <TabsContent value="marketplace" className="space-y-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex gap-2 overflow-x-auto pb-1">{marketplaceCategories.map((category) => <button key={category.id} type="button" onClick={() => setSelectedMktCategory(category.id)} className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold", selectedMktCategory === category.id ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>{category.label}</button>)}</div>
            <div className="relative w-full md:w-72"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Cari asuransi, ambulans, bola..." className="pl-9 text-xs" /></div>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{filteredMarketplace.map((item) => <article key={item.id} className={cn("relative flex flex-col justify-between rounded-xl border bg-card p-5", item.isPopular && "border-primary/50 ring-1 ring-primary/20")}>{item.isPopular && <span className="absolute -top-2.5 right-4 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold text-primary-foreground">Rekomendasi Utama</span>}<div><div className="flex items-center justify-between gap-2"><Badge variant="outline" className="border-accent/40 text-accent">{item.providerBadge}</Badge><div className="flex items-center gap-1 text-xs font-bold text-accent"><Star className="h-3.5 w-3.5" />{item.rating}<span className="font-normal text-muted-foreground">({item.reviewCount})</span></div></div><h3 className="mt-3 font-bold">{item.name}</h3><p className="mt-1 text-xs text-muted-foreground">Oleh: {item.provider}</p><p className="mt-2.5 line-clamp-2 text-xs text-muted-foreground">{item.description}</p>{item.coverageMax && <div className="mt-3 rounded-lg border border-primary/20 bg-primary/5 p-2.5 text-xs"><strong>Plafon Manfaat:</strong><p>{item.coverageMax}</p></div>}<ul className="mt-3 space-y-1.5 text-xs text-muted-foreground">{item.features.slice(0, 3).map((feature) => <li key={feature} className="flex gap-1.5"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /><span>{feature}</span></li>)}</ul></div><div className="mt-5 border-t pt-4"><div className="mb-3 flex items-baseline justify-between"><div><div className="text-[10px] uppercase text-muted-foreground">Biaya / Premi</div><div className="text-lg font-black">{formatIDR(item.price)}</div></div><span className="text-xs text-muted-foreground">{item.priceUnit}</span></div><div className="grid grid-cols-2 gap-2"><Button variant="outline" size="sm" onClick={() => setActiveItemDetail(item)}>Detail Info</Button><Button size="sm" onClick={() => { setOrderModalItem(item); setOrderQuantity(1); }}>Pesan Layanan</Button></div></div></article>)}</div>
        </TabsContent>

        <TabsContent value="policies" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold">Daftar Polis & Pesanan Aktif</h3><p className="text-xs text-muted-foreground">Perlindungan medis dan logistik tercatat pada ekosistem Football ID.</p></div><Button size="sm" onClick={() => setActiveTab("marketplace")} className="gap-1.5"><Plus className="h-4 w-4" />Tambah Polis / Pesanan</Button></div>
          <div className="space-y-4">{policies.map((policy) => <Panel key={policy.id} className="p-5"><div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between"><div className="space-y-2"><div className="flex flex-wrap items-center gap-2"><Badge>{policy.category === "asuransi" ? "Polis Asuransi" : "Pesanan Layanan"}</Badge><span className="font-mono text-xs font-bold">#{policy.policyOrOrderNumber}</span><Badge variant="outline">Aktif</Badge></div><h4 className="text-lg font-bold">{policy.itemTitle}</h4><p className="text-xs text-muted-foreground">Penyedia: <strong className="text-foreground">{policy.provider}</strong> · Tertanggung: <strong className="text-foreground">{policy.beneficiaryName}</strong> ({policy.footballId})</p><div className="rounded-lg bg-secondary/50 p-3 text-xs"><div>Cakupan: <strong>{policy.coverage}</strong></div><div className="mt-1 text-muted-foreground">Berlaku: {policy.startDate} s.d. {policy.expiryDate} · Total: {formatIDR(policy.premiumPaid)}</div></div></div><div className="flex flex-col items-start gap-2 md:items-end">{policy.category === "asuransi" ? <Button size="sm" onClick={() => setClaimModalPolicy(policy)} className="gap-1.5 bg-destructive text-destructive-foreground"><HeartPulse className="h-4 w-4" />Ajukan Klaim Cedera</Button> : <Badge variant="outline">Jadwal Terkonfirmasi</Badge>}<Button variant="outline" size="sm" onClick={() => toast.success("Sertifikat Polis Siap Diunduh", { description: `Dokumen #${policy.policyOrOrderNumber} digenerate.` })} className="gap-1.5"><Download className="h-3.5 w-3.5" />Unduh Polis Digital</Button></div></div>{policy.claimHistory && policy.claimHistory.length > 0 && <div className="mt-4 border-t pt-4"><h5 className="mb-2 text-xs font-bold uppercase text-muted-foreground">Riwayat Klaim Medis</h5><div className="space-y-2">{policy.claimHistory.map((claim) => <div key={claim.claimId} className="flex flex-wrap justify-between gap-3 rounded-lg border p-3 text-xs"><div><strong>#{claim.claimId}</strong><p className="mt-1 text-muted-foreground">{claim.description}</p></div><div className="text-right font-bold">{formatIDR(claim.amountApproved)}<div className="text-[10px] font-normal text-muted-foreground">Permintaan {formatIDR(claim.amountRequested)}</div></div></div>)}</div></div>}</Panel>)}</div>
        </TabsContent>

        <TabsContent value="reports" className="space-y-6">
          <Panel title="Ringkasan Arus Kas & Rekonsiliasi Otomatis"><p className="mb-4 text-xs text-muted-foreground">Pencocokan transaksi QRIS, Virtual Account, dan marketplace terhadap pembukuan PSSI.</p><div className="mb-6 grid gap-4 sm:grid-cols-3"><div className="rounded-lg border p-4"><div className="text-xs text-muted-foreground">Pemasukan Iuran & KTA</div><div className="mt-1 text-xl font-bold">{formatIDR(46750000)}</div><div className="text-[11px] text-success">100% Sesuai Mutasi Bank</div></div><div className="rounded-lg border p-4"><div className="text-xs text-muted-foreground">Premi Asuransi & Logistik</div><div className="mt-1 text-xl font-bold">{formatIDR(18500000)}</div><div className="text-[11px] text-primary">Tersalurkan ke Rekanan</div></div><div className="rounded-lg border p-4"><div className="text-xs text-muted-foreground">Klaim Medis Terbantu</div><div className="mt-1 text-xl font-bold">{formatIDR(3500000)}</div><div className="text-[11px] text-muted-foreground">1 Atlet Cedera Ditangani</div></div></div><div className="flex flex-wrap justify-between gap-3 border-t pt-4"><span className="text-xs text-muted-foreground">Terakhir direkonsiliasi: <strong>Hari ini · 17:00 WIB</strong></span><div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => toast.success("Laporan Rekonsiliasi CSV Berhasil Diekspor")}><FileSpreadsheet className="mr-1 h-4 w-4" />Ekspor CSV</Button><Button size="sm" onClick={() => toast.success("Laporan Audit Keuangan PDF Berhasil Digenerate")}><Download className="mr-1 h-4 w-4" />Unduh Laporan PDF</Button></div></div></Panel>
        </TabsContent>
      </Tabs>

      <Dialog open={Boolean(checkoutInvoice)} onOpenChange={(open) => !open && setCheckoutInvoice(null)}><DialogContent className="max-w-md"><DialogHeader><DialogTitle>Selesaikan Pembayaran</DialogTitle><DialogDescription>{checkoutInvoice?.title} (#{checkoutInvoice?.id})</DialogDescription></DialogHeader>{checkoutInvoice && <div className="space-y-4"><div className="rounded-lg bg-secondary/50 p-3"><div className="text-xs text-muted-foreground">Nominal Tagihan</div><div className="text-2xl font-black">{formatIDR(checkoutInvoice.amount)}</div></div><div><label className="text-xs font-bold uppercase text-muted-foreground">Pilih Metode Pembayaran</label><div className="mt-2 grid grid-cols-2 gap-2">{(["qris", "bca_va", "mandiri_va", "bri_va"] as PaymentMethod[]).map((method) => <button key={method} type="button" onClick={() => setPaymentMethod(method)} className={cn("flex items-center gap-2 rounded-lg border p-2.5 text-left text-xs font-semibold", paymentMethod === method ? "border-primary bg-primary/10 text-primary" : "bg-background")}>{method === "qris" ? <QrCode className="h-4 w-4" /> : <CreditCard className="h-4 w-4" />}{paymentMethodLabels[method]}</button>)}</div></div>{paymentMethod === "qris" ? <div className="flex flex-col items-center rounded-xl border p-4"><QrCode className="h-32 w-32" /><span className="text-xs text-muted-foreground">QRIS GPN Standar BI</span></div> : <div className="rounded-xl border p-4"><div className="text-xs text-muted-foreground">Nomor Virtual Account</div><div className="mt-1 flex justify-between"><span className="font-mono font-bold">{formatVA(virtualAccounts[paymentMethod])}</span><Button variant="ghost" size="sm" onClick={handleCopyVA}>{isCopied ? <Check className="mr-1 h-3.5 w-3.5" /> : <Copy className="mr-1 h-3.5 w-3.5" />}{isCopied ? "Tersalin" : "Salin"}</Button></div></div>}</div>}<DialogFooter><Button variant="outline" onClick={() => setCheckoutInvoice(null)}>Batal</Button><Button onClick={simulateSuccessPayment}>Simulasikan Pembayaran Sukses</Button></DialogFooter></DialogContent></Dialog>

      <Dialog open={Boolean(receiptInvoice)} onOpenChange={(open) => !open && setReceiptInvoice(null)}><DialogContent className="max-w-md"><DialogHeader><DialogTitle className="flex items-center gap-2 text-success"><CheckCircle2 className="h-5 w-5" />Kwitansi Pembayaran Resmi</DialogTitle><DialogDescription>Nomor Bukti: {receiptInvoice?.receiptNo}</DialogDescription></DialogHeader>{receiptInvoice && <div className="space-y-3 rounded-xl border p-4 text-xs"><div className="flex justify-between"><span>Status</span><Badge>LUNAS</Badge></div><div className="flex justify-between"><span>Tagihan</span><strong>{receiptInvoice.title}</strong></div><div className="flex justify-between"><span>Penerbit</span><strong>{receiptInvoice.biller}</strong></div><div className="flex justify-between"><span>Pembayar</span><strong>{receiptInvoice.recipient}</strong></div><div className="flex justify-between"><span>Waktu</span><strong>{receiptInvoice.paidAt}</strong></div><div className="flex justify-between"><span>Metode</span><strong>{receiptInvoice.paymentMethod}</strong></div><div className="flex justify-between border-t pt-2 text-sm"><span>Total Disetor</span><strong className="text-primary">{formatIDR(receiptInvoice.amount)}</strong></div></div>}<DialogFooter><Button className="w-full gap-2" onClick={() => { toast.success("Kwitansi PDF Berhasil Diunduh"); setReceiptInvoice(null); }}><Download className="h-4 w-4" />Unduh Kwitansi PDF</Button></DialogFooter></DialogContent></Dialog>

      <Dialog open={Boolean(activeItemDetail)} onOpenChange={(open) => !open && setActiveItemDetail(null)}><DialogContent className="max-w-lg"><DialogHeader><Badge variant="outline" className="w-fit text-accent">{activeItemDetail?.providerBadge}</Badge><DialogTitle>{activeItemDetail?.name}</DialogTitle><DialogDescription>Penyedia: {activeItemDetail?.provider}</DialogDescription></DialogHeader>{activeItemDetail && <div className="space-y-4 text-xs"><p className="text-muted-foreground">{activeItemDetail.description}</p>{activeItemDetail.coverageMax && <div className="rounded-lg border p-3"><strong>Plafon Santunan:</strong><div className="mt-1 font-bold">{activeItemDetail.coverageMax}</div></div>}<ul className="space-y-1.5">{activeItemDetail.features.map((feature) => <li key={feature} className="flex gap-2"><Check className="h-3.5 w-3.5 text-primary" />{feature}</li>)}</ul><div className="flex justify-between rounded-lg bg-secondary/50 p-3"><div><div className="text-[10px] text-muted-foreground">Biaya Registrasi</div><strong>{formatIDR(activeItemDetail.price)}</strong></div><span>{activeItemDetail.priceUnit}</span></div></div>}<DialogFooter><Button variant="outline" onClick={() => setActiveItemDetail(null)}>Tutup</Button><Button onClick={() => { const item = activeItemDetail; setActiveItemDetail(null); setOrderModalItem(item); }}>Lanjutkan Pemesanan</Button></DialogFooter></DialogContent></Dialog>

      <Dialog open={Boolean(orderModalItem)} onOpenChange={(open) => !open && setOrderModalItem(null)}><DialogContent className="max-w-md"><DialogHeader><DialogTitle>Formulir Pemesanan & Registrasi</DialogTitle><DialogDescription>{orderModalItem?.name}</DialogDescription></DialogHeader>{orderModalItem && <div className="space-y-4 text-xs"><div><label className="font-semibold">Nama Tertanggung / Tim</label><select value={orderBeneficiary} onChange={(event) => setOrderBeneficiary(event.target.value)} className="mt-1 h-9 w-full rounded-md border bg-background px-3"><option value="Rizky Pratama (BID-3273-0815-2011)">Rizky Pratama (BID-3273-0815-2011)</option><option value="Satria Pratama (BID-3273-1002-2016)">Satria Pratama (BID-3273-1002-2016)</option><option value="SSB Garuda Muda U-15 Elite (ORG-32-004)">SSB Garuda Muda U-15 Elite (Kolektif Tim)</option></select></div>{orderModalItem.category === "asuransi" ? <div><label className="font-semibold">Durasi Masa Pertanggungan</label><div className="mt-1 grid grid-cols-3 gap-2">{[{ m: 1, label: "1 Bulan" }, { m: 6, label: "6 Bulan" }, { m: 12, label: "1 Tahun" }].map((option) => <button key={option.m} type="button" onClick={() => setOrderDurationMonths(option.m)} className={cn("rounded-lg border p-2", orderDurationMonths === option.m ? "border-primary bg-primary/10 text-primary" : "bg-background")}>{option.label}</button>)}</div></div> : <div><label className="font-semibold">Jumlah Unit / Slot</label><Input type="number" min={1} max={20} value={orderQuantity} onChange={(event) => setOrderQuantity(Math.max(1, parseInt(event.target.value, 10) || 1))} className="mt-1 h-9" /></div>}<div className="rounded-lg bg-secondary/50 p-3"><div className="flex justify-between border-t pt-2 text-sm font-black text-primary"><span>Total Biaya</span><span>{formatIDR(orderModalItem.category === "asuransi" ? orderModalItem.price * orderDurationMonths : orderModalItem.price * orderQuantity)}</span></div></div><div className="flex gap-2 rounded-lg border border-primary/20 p-2.5 text-muted-foreground"><ShieldCheck className="h-4 w-4 shrink-0 text-primary" /><span>Data identitas diproses sesuai UU PDP No. 27/2022.</span></div></div>}<DialogFooter><Button variant="outline" onClick={() => setOrderModalItem(null)}>Batal</Button><Button onClick={handleCreateOrder}>Konfirmasi & Terbitkan</Button></DialogFooter></DialogContent></Dialog>

      <Dialog open={Boolean(claimModalPolicy)} onOpenChange={(open) => !open && setClaimModalPolicy(null)}><DialogContent className="max-w-md"><DialogHeader><DialogTitle className="flex items-center gap-2 text-destructive"><HeartPulse className="h-5 w-5" />Pengajuan Klaim Santunan Cedera</DialogTitle><DialogDescription>Polis #{claimModalPolicy?.policyOrOrderNumber} ({claimModalPolicy?.beneficiaryName})</DialogDescription></DialogHeader>{claimModalPolicy && <div className="space-y-3 text-xs"><label className="grid gap-1.5 font-semibold">Diagnosis Cedera Lapangan<Input value={claimDiagnosis} onChange={(event) => setClaimDiagnosis(event.target.value)} placeholder="Contoh: Robekan Ligamen ACL" /></label><label className="grid gap-1.5 font-semibold">Rumah Sakit / Klinik Rujukan<Input value={claimHospital} onChange={(event) => setClaimHospital(event.target.value)} placeholder="Contoh: RS Santo Borromeus Bandung" /></label><label className="grid gap-1.5 font-semibold">Estimasi Biaya Medis (Rp)<Input value={claimAmount} onChange={(event) => setClaimAmount(event.target.value)} placeholder="12500000" /></label><label className="grid gap-1.5 font-semibold">BAP Pertandingan<select value={claimMatchBAP} onChange={(event) => setClaimMatchBAP(event.target.value)} className="h-9 rounded-md border bg-background px-3"><option value="BAP-2026-ARC-01">BAP-2026-ARC-01</option><option value="BAP-2026-SIL-04">BAP-2026-SIL-04</option></select></label></div>}<DialogFooter><Button variant="outline" onClick={() => setClaimModalPolicy(null)}>Batal</Button><Button onClick={handleFileClaim} className="bg-destructive text-destructive-foreground">Kirim Berkas Klaim</Button></DialogFooter></DialogContent></Dialog>
    </>
  );
}

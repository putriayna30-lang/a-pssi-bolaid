import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Check, CheckCircle2, Copy, CreditCard, Download, HeartPulse,
  Plus, QrCode, Receipt, Search, ShieldCheck, ShoppingCart,
  Star, FileSpreadsheet, Send, Users, Building2, Trophy,
  Landmark, Wallet, AlertCircle,
} from "lucide-react";
import { PageHeader, Panel, Stat } from "@/components/boladid/ui-bits";
import { useRole } from "@/components/boladid/role-context";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  marketplaceCatalog,
  type Invoice,
  type InvoiceCategory,
  type MarketplaceCategory,
  type MarketplaceItem,
  type ActivePolicyOrOrder,
  type RoleKey,
} from "@/lib/boladid-data";
import { cn } from "@/lib/utils";
import { fetchFinanceInvoices, payInvoice } from "@/lib/data-adapter";
import { ReceivingFinance } from "@/components/boladid/receiving-finance";
import { isReceivingRole } from "@/lib/finance-governance";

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

const allowedMarketplaceCategoriesByRole: Partial<Record<RoleKey, MarketplaceCategory[]>> = {
  player: ["asuransi"],
  parent: ["asuransi"],
  coach: ["logistik"],
  academy: ["asuransi", "logistik", "venue"],
  competition: ["medis", "logistik"],
  admin: ["asuransi", "medis", "logistik", "venue"],
};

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

type FinanceTabId = "honor" | "transport_claim" | "bank_account" | "invoices" | "policies" | "receipts" | "salary" | "claims" | "student_fees" | "marketplace" | "matchday_costs" | "kta_dpd" | "cpd_fund" | "ssb_affiliations" | "permits_revenue" | "reports";
type FinanceTab = { id: FinanceTabId; label: string };

const financeTabsByRole: Partial<Record<RoleKey, FinanceTab[]>> = {
  referee: [
    { id: "honor", label: "Daftar Honor Laga" },
    { id: "transport_claim", label: "Klaim Transport & Akomodasi" },
    { id: "bank_account", label: "Rekening Pencairan & Pajak" },
  ],
  player: [
    { id: "invoices", label: "Tagihan Iuran Siswa" },
    { id: "policies", label: "Asuransi & Santunan Cedera" },
    { id: "receipts", label: "Kwitansi Pembayaran" },
  ],
  parent: [
    { id: "invoices", label: "Tagihan Iuran Siswa" },
    { id: "policies", label: "Asuransi & Santunan Cedera" },
    { id: "receipts", label: "Kwitansi Pembayaran" },
  ],
  coach: [
    { id: "invoices", label: "Tagihan Lisensi & KTA APSSI" },
    { id: "salary", label: "Slip Honor Pelatih" },
    { id: "claims", label: "Klaim Medis Lapangan" },
  ],
  academy: [
    { id: "invoices", label: "Tagihan Afiliasi & Akreditasi Organisasi" },
    { id: "student_fees", label: "Rekap Iuran Masuk Siswa" },
    { id: "marketplace", label: "Marketplace Ekosistem & Sewa Lapangan" },
    { id: "policies", label: "Polis Asuransi Kolektif Siswa" },
  ],
  competition: [
    { id: "invoices", label: "Pendaftaran Tim Turnamen" },
    { id: "matchday_costs", label: "Alokasi Honor Wasit & Medis" },
    { id: "marketplace", label: "Pemesanan Siaga Ambulans & AED" },
  ],
  admin: [
    { id: "reports", label: "Rekonsiliasi & Arus Kas Otomatis" },
    { id: "invoices", label: "Seluruh Tagihan Ekosistem" },
    { id: "marketplace", label: "Monitoring Transaksi Mitra" },
    { id: "policies", label: "Audit Polis & Klaim Nasional" },
  ],
  pssi: [
    { id: "ssb_affiliations", label: "Iuran Afiliasi SSB Asprov" },
    { id: "permits_revenue", label: "Retribusi Izin Turnamen" },
    { id: "reports", label: "Rekonsiliasi Kas & Audit" },
    { id: "invoices", label: "Seluruh Tagihan Ekosistem" },
  ],
  apssi: [
    { id: "kta_dpd", label: "Penerimaan KTA 38 DPD" },
    { id: "cpd_fund", label: "Pendapatan Workshop CPD" },
    { id: "invoices", label: "Kewajiban Organisasi APSSI" },
    { id: "reports", label: "Laporan Kas Asosiasi" },
  ],
};
const noFinanceTabs: FinanceTab[] = [];

const financeHeaders: Partial<Record<RoleKey, { title: string; subtitle: string }>> = {
  referee: {
    title: "Portal Honor Laga & Klaim Wasit",
    subtitle: "Rekapitulasi match fee penugasan resmi, status pencairan rekening, dan klaim biaya operasional pertandingan.",
  },
  player: {
    title: "Portal Iuran & Asuransi Atlet Muda",
    subtitle: "Pengelolaan iuran pembinaan bulanan SSB, polis perlindungan cedera atlet, dan kwitansi resmi.",
  },
  parent: {
    title: "Portal Iuran & Asuransi Atlet Muda",
    subtitle: "Pengelolaan iuran pembinaan bulanan SSB, polis perlindungan cedera atlet, dan kwitansi resmi.",
  },
  coach: {
    title: "Portal Finansial, Lisensi & Klaim Pelatih",
    subtitle: "Tagihan iuran KTA APSSI, biaya workshop CPD Filanesia, slip honor kepelatihan, dan santunan medis.",
  },
  academy: {
    title: "Pusat Keuangan SSB & Marketplace Ekosistem",
    subtitle: "Monitoring iuran siswa, kewajiban afiliasi tahunan Asprov, pengadaan logistik bola/lapangan, dan asuransi atlet.",
  },
  competition: {
    title: "Konsol Finansial Kompetisi & Matchday",
    subtitle: "Biaya pendaftaran tim turnamen, alokasi honor perangkat laga, tiket penonton, dan logistik medis.",
  },
  admin: {
    title: "Konsol Rekonsiliasi Kas & Audit Finansial PSSI",
    subtitle: "Monitoring arus kas total ekosistem, matching mutasi bank (QRIS & Virtual Account), dan audit pembukuan resmi.",
  },
  pssi: {
    title: "Konsol Kas Afiliasi & Rekomendasi Asprov PSSI",
    subtitle: "Penerimaan iuran tahunan SSB binaan, retribusi izin rekomendasi turnamen, dan audit transparansi match fee.",
  },
  apssi: {
    title: "Tata Kelola Keuangan Nasional APSSI",
    subtitle: "Penerimaan iuran KTA dari 38 DPD, dana pengembangan kepelatihan CPD, dan kas solidaritas pelatih nasional.",
  },
};

const coachSalaryData = [
  { id: "SLIP-2026-12", month: "Desember 2026", gross: 4500000, tax: 225000, net: 4275000, status: "siap_cair" },
  { id: "SLIP-2026-11", month: "November 2026", gross: 4500000, tax: 225000, net: 4275000, status: "lunas" },
];

const studentFeeData = [
  { name: "Rizky Pratama", ku: "KU-15 Elite", amount: 350000, status: "paid" },
  { name: "Satria Pratama", ku: "KU-10 Dasar", amount: 250000, status: "paid" },
  { name: "Dimas Anggara", ku: "KU-15 Elite", amount: 350000, status: "pending" },
  { name: "Fajar Nugraha", ku: "KU-12 Terampil", amount: 300000, status: "overdue" },
];

const matchdayBudgetAllocations = [
  { role: "Wasit Utama", budget: 1250000, status: "verified" },
  { role: "Asisten Wasit 1 & 2", budget: 1700000, status: "verified" },
  { role: "Pengawas Pertandingan", budget: 850000, status: "verified" },
  { role: "Paramedis Lapangan & Ambulans", budget: 1500000, status: "ready" },
];

const apssiDpdRevenue = [
  { region: "DPD APSSI Jawa Barat", coaches: 412, total: 20600000, status: "remitted" },
  { region: "DPD APSSI DKI Jakarta", coaches: 388, total: 19400000, status: "remitted" },
  { region: "DPD APSSI Jawa Tengah", coaches: 295, total: 14750000, status: "remitted" },
];

const pssiAffiliationData = [
  { ssb: "SSB Garuda Muda Bandung", star: "Bintang 3", fee: 1500000, status: "paid" },
  { ssb: "Saint Prima Bandung", star: "Bintang 2", fee: 1000000, status: "paid" },
  { ssb: "Bina Sentra Cirebon", star: "Bintang 3", fee: 1500000, status: "pending" },
];

const refereeHonorData = [
  { id: "HON-01", match: "Garuda Muda U-15 vs Saint Prima", date: "12 Des 2026", role: "Wasit Utama", venue: "Stadion Arcamanik", fee: 1250000, status: "siap_cair", stNumber: "ST-WASIT/088" },
  { id: "HON-02", match: "Bina Sentra U-15 vs UNI Bandung", date: "06 Des 2026", role: "Wasit Utama", venue: "Stadion Siliwangi", fee: 1250000, status: "lunas", stNumber: "ST-WASIT/074", paidAt: "08 Des 2026" },
  { id: "HON-03", match: "Saswco U-15 vs Terang Bangsa", date: "29 Nov 2026", role: "Asisten Wasit 1", venue: "Stadion Arcamanik", fee: 850000, status: "lunas", stNumber: "ST-WASIT/062", paidAt: "01 Des 2026" },
  { id: "HON-04", match: "Persib EPA U-16 vs Asiop U-16", date: "15 Des 2026", role: "Wasit Utama", venue: "Stadion GBLA", fee: 1500000, status: "menunggu_laga", stNumber: "ST-WASIT/095" },
];

function formatIDR(value: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
}

function formatVA(value: string) {
  return value.replace(/\s/g, "").replace(/(.{4})/g, "$1 ").trim();
}

function Page() {
  const { role } = useRole();
  const tabs = financeTabsByRole[role] ?? noFinanceTabs;
  const hasFinanceAccess = tabs.length > 0;
  const header = financeHeaders[role] ?? { title: "Akses Keuangan Tidak Tersedia", subtitle: "Peran ini tidak memiliki akses ke modul finansial." };
  const [activeTab, setActiveTab] = useState("invoices");
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loadedFinanceRole, setLoadedFinanceRole] = useState<RoleKey | null>(null);
  const [filterCategory, setFilterCategory] = useState<"all" | InvoiceCategory>("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [checkoutInvoice, setCheckoutInvoice] = useState<Invoice | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("qris");
  const [isCopied, setIsCopied] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [receiptInvoice, setReceiptInvoice] = useState<Invoice | null>(null);

  const [selectedMktCategory, setSelectedMktCategory] = useState<"all" | MarketplaceCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeItemDetail, setActiveItemDetail] = useState<MarketplaceItem | null>(null);
  const [orderModalItem, setOrderModalItem] = useState<MarketplaceItem | null>(null);
  const [orderBeneficiary, setOrderBeneficiary] = useState("Rizky Pratama (BID-3273-0815-2011)");
  const [orderDurationMonths, setOrderDurationMonths] = useState(6);
  const [orderQuantity, setOrderQuantity] = useState(1);

  const [policies, setPolicies] = useState<ActivePolicyOrOrder[]>([]);
  const [claimModalPolicy, setClaimModalPolicy] = useState<ActivePolicyOrOrder | null>(null);
  const [claimDiagnosis, setClaimDiagnosis] = useState("");
  const [claimHospital, setClaimHospital] = useState("");
  const [claimAmount, setClaimAmount] = useState("");
  const [claimMatchBAP, setClaimMatchBAP] = useState("BAP-2026-ARC-01");

  useEffect(() => {
    let active = true;
    setInvoices([]);
    setLoadedFinanceRole(null);
    void fetchFinanceInvoices(role).then((result) => {
      if (!active) return;
      setLoadedFinanceRole(role);
      if (!result.hasCloudData) return;
      setInvoices((current) => result.invoices.filter((row) => row.status !== "cancelled").map((row) => {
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
    return () => { active = false; };
  }, [role]);

  useEffect(() => {
    setActiveTab(tabs[0]?.id ?? "");
    setFilterCategory("all");
    setCheckoutInvoice(null);
    setReceiptInvoice(null);
  }, [role, tabs]);

  const allowedInvoiceCategories: InvoiceCategory[] = role === "player" || role === "parent"
    ? ["iuran"]
    : role === "coach"
      ? ["kta", "lisensi"]
      : role === "competition"
        ? ["kompetisi"]
        : role === "academy"
          ? ["iuran", "kompetisi"]
          : ["iuran", "kta", "lisensi", "kompetisi"];
  const visibleInvoiceCategories = invoiceCategories.filter((category) =>
    category.id === "all" || allowedInvoiceCategories.includes(category.id)
  );
  const roleInvoices = invoices.filter((invoice) => allowedInvoiceCategories.includes(invoice.category));
  const filteredInvoices = roleInvoices.filter((invoice) =>
    (filterCategory === "all" || invoice.category === filterCategory)
    && (filterStatus === "all" || invoice.status === filterStatus)
  );
  const pendingInvoices = roleInvoices.filter((invoice) => invoice.status === "pending");
  const pendingTotal = pendingInvoices.reduce((total, invoice) => total + invoice.amount, 0);
  const paidInvoices = roleInvoices.filter((invoice) => invoice.status === "paid");
  const paidTotal = paidInvoices.reduce((total, invoice) => total + invoice.amount, 0);
  const paidDuesAndLicenses = paidInvoices
    .filter((invoice) => invoice.category === "iuran" || invoice.category === "kta")
    .reduce((total, invoice) => total + invoice.amount, 0);

  const allowedMktCategories = allowedMarketplaceCategoriesByRole[role] ?? [];

  const visibleMarketplaceCategories = marketplaceCategories.filter((category) =>
    category.id === "all" || allowedMktCategories.includes(category.id as MarketplaceCategory)
  );

  const filteredMarketplace = marketplaceCatalog
    .filter((item) => allowedMktCategories.includes(item.category))
    .filter((item) => {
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

  const handleConfirmPayment = async () => {
    if (isReceivingRole(role) || !checkoutInvoice || isPaying) return;
    setIsPaying(true);
    try {
      const result = await payInvoice(checkoutInvoice.id, paymentMethodLabels[paymentMethod]);
      const now = new Date();
      const paidAtFormatted = `${now.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })} · ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")} WIB`;
      const paidInvoice: Invoice = {
        ...checkoutInvoice,
        status: "paid",
        paidAt: paidAtFormatted,
        paymentMethod: paymentMethodLabels[paymentMethod],
        receiptNo: result.receiptNumber,
      };

      setInvoices((current) => current.map((invoice) => invoice.id === paidInvoice.id ? paidInvoice : invoice));
      setCheckoutInvoice(null);
      setReceiptInvoice(paidInvoice);
      toast.success("Pembayaran Berhasil Diverifikasi!", {
        description: `Kwitansi #${result.receiptNumber} telah tersimpan di Supabase Cloud.`,
      });
    } catch (error) {
      toast.error("Gagal memproses pembayaran", {
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setIsPaying(false);
    }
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

  if (isReceivingRole(role)) {
    return <ReceivingFinance key={role} role={role} invoices={loadedFinanceRole === role ? invoices : []} loading={loadedFinanceRole !== role} />;
  }

  return (
    <>
      <PageHeader title={header.title} subtitle={header.subtitle} />

      {hasFinanceAccess && (
        <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {role === "referee" ? (
            <><Stat label="Honor Siap Cair" value="Rp 1.250.000" hint="1 laga terverifikasi ST" /><Stat label="Total Diterima" value="Rp 2.100.000" hint="Musim berjalan" /><Stat label="Laga Mendatang" value="1 laga" hint="Honor estimasi Rp 1.500.000" /><Stat label="Status Pajak" value="Terverifikasi" hint="PPh 21 aktif" /></>
          ) : role === "coach" ? (
            <><Stat label="Gaji Siap Cair" value="Rp 4.275.000" hint="Desember 2026" /><Stat label="Lisensi Aktif" value="B AFC" hint="Berlaku s.d. Nov 2028" /><Stat label="CPD Terpenuhi" value="25 / 30 Jam" hint="Workshop Filanesia" /><Stat label="Klaim Disetujui" value="100%" hint="Reimbursement medis" /></>
          ) : role === "academy" ? (
            <><Stat label="Kas Masuk Bulan Ini" value="Rp 14.850.000" hint="85% siswa lunas" /><Stat label="Iuran Tertagih" value="90%" hint="Rp 1.650.000 tertunggak" /><Stat label="Afiliasi Asprov" value="Lunas" hint="Musim 2026/2027" /><Stat label="Siswa Berasuransi" value="48 siswa" hint="Polis kolektif aktif" /></>
          ) : role === "competition" ? (
            <><Stat label="Kas Registrasi Tim" value="Rp 24.000.000" hint="16 tim terdaftar" /><Stat label="Honor Perangkat" value="Rp 3.800.000" hint="Wasit dan pengawas" /><Stat label="Kas Siaga Medis" value="Rp 1.500.000" hint="Ambulans matchday" /><Stat label="Tiket Laga" value="Rp 4.200.000" hint="Rekonsiliasi penjualan" /></>
          ) : (
            <><Stat label="Tagihan Menunggu" value={formatIDR(pendingTotal)} hint={`${pendingInvoices.length} tagihan perlu diselesaikan`} /><Stat label="Total Terbayar" value={formatIDR(paidTotal)} hint="Kwitansi digital tersimpan" /><Stat label="Status Asuransi" value="Aktif" hint="Jaminan medis atlet" /><Stat label="Kwitansi Tersimpan" value={`${paidInvoices.length} dokumen`} hint="Bukti pembayaran sah" /></>
          )}
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        {hasFinanceAccess ? <>
          <div className="overflow-x-auto pb-1">
            <TabsList className="inline-flex h-auto w-max min-w-full justify-start gap-1 rounded-lg bg-muted/50 p-1">
              {tabs.map((tab) => {
                const Icon = ({
                  honor: CreditCard,
                  transport_claim: ShoppingCart,
                  bank_account: ShieldCheck,
                  invoices: Receipt,
                  policies: ShieldCheck,
                  receipts: Receipt,
                  salary: CreditCard,
                  claims: HeartPulse,
                  student_fees: CreditCard,
                  marketplace: ShoppingCart,
                  matchday_costs: Trophy,
                  kta_dpd: Landmark,
                  cpd_fund: FileSpreadsheet,
                  ssb_affiliations: Building2,
                  permits_revenue: FileSpreadsheet,
                  reports: FileSpreadsheet,
                })[tab.id];
                return <TabsTrigger key={tab.id} value={tab.id} className="shrink-0 gap-2 whitespace-nowrap px-3 py-2 text-xs leading-tight"><Icon className="h-4 w-4 shrink-0" />{tab.label}</TabsTrigger>;
              })}
            </TabsList>
          </div>

        {tabs.some((tab) => tab.id === "invoices") && <TabsContent value="invoices" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter kategori tagihan">
              {visibleInvoiceCategories.map((category) => <button key={category.id} type="button" onClick={() => setFilterCategory(category.id)} className={cn("shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold", filterCategory === category.id ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>{category.label}</button>)}
            </div>
            <select aria-label="Filter status tagihan" value={filterStatus} onChange={(event) => setFilterStatus(event.target.value)} className="h-9 rounded-md border bg-background px-3 text-xs"><option value="all">Semua Status</option><option value="pending">Menunggu Pembayaran</option><option value="paid">Lunas</option><option value="overdue">Jatuh Tempo</option></select>
          </div>
          <div className="space-y-3">{filteredInvoices.map((invoice) => <Panel key={invoice.id} className="p-4"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div className="space-y-1.5"><div className="flex flex-wrap items-center gap-2"><span className="text-xs font-bold uppercase text-accent">{categoryLabels[invoice.category]}</span><span className="text-xs text-muted-foreground">#{invoice.id}</span><Badge variant={invoice.status === "paid" ? "secondary" : "outline"}>{invoice.status === "paid" ? "Lunas" : invoice.status === "overdue" ? "Jatuh Tempo" : "Menunggu Pembayaran"}</Badge></div><h3 className="text-lg font-bold">{invoice.title}</h3><p className="text-xs text-muted-foreground">Penerbit: <strong className="text-foreground">{invoice.biller}</strong> · Untuk: <strong className="text-foreground">{invoice.recipient}</strong> · Jatuh tempo: {invoice.dueDate}</p></div><div className="text-left sm:text-right"><div className="text-xl font-black">{formatIDR(invoice.amount)}</div>{invoice.status === "paid" ? <Button variant="outline" size="sm" className="mt-2 gap-1.5" onClick={() => setReceiptInvoice(invoice)}><Receipt className="h-3.5 w-3.5" />Lihat Kwitansi</Button> : <Button size="sm" className="mt-2 gap-1.5" onClick={() => setCheckoutInvoice(invoice)}><CreditCard className="h-3.5 w-3.5" />Bayar Sekarang</Button>}</div></div></Panel>)}</div>
        </TabsContent>}

        {tabs.some((tab) => tab.id === "marketplace") && <TabsContent value="marketplace" className="space-y-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <select
              aria-label="Filter kategori marketplace"
              className="h-10 rounded-md border bg-background px-3 text-sm"
              value={selectedMktCategory}
              onChange={(event) => setSelectedMktCategory(event.target.value as "all" | MarketplaceCategory)}
            >
              {visibleMarketplaceCategories.map((category) => (
                <option key={category.id} value={category.id}>{category.label}</option>
              ))}
            </select>
            <div className="relative w-full md:w-72"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Cari asuransi, ambulans, bola..." className="pl-9 text-xs" /></div>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{filteredMarketplace.map((item) => <article key={item.id} className={cn("relative flex flex-col justify-between rounded-xl border bg-card p-5", item.isPopular && "border-primary/50 ring-1 ring-primary/20")}>{item.isPopular && <span className="absolute -top-2.5 right-4 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold text-primary-foreground">Rekomendasi Utama</span>}<div><div className="flex items-center justify-between gap-2"><Badge variant="outline" className="border-accent/40 text-accent">{item.providerBadge}</Badge><div className="flex items-center gap-1 text-xs font-bold text-accent"><Star className="h-3.5 w-3.5" />{item.rating}<span className="font-normal text-muted-foreground">({item.reviewCount})</span></div></div><h3 className="mt-3 font-bold">{item.name}</h3><p className="mt-1 text-xs text-muted-foreground">Oleh: {item.provider}</p><p className="mt-2.5 line-clamp-2 text-xs text-muted-foreground">{item.description}</p>{item.coverageMax && <div className="mt-3 rounded-lg border border-primary/20 bg-primary/5 p-2.5 text-xs"><strong>Plafon Manfaat:</strong><p>{item.coverageMax}</p></div>}<ul className="mt-3 space-y-1.5 text-xs text-muted-foreground">{item.features.slice(0, 3).map((feature) => <li key={feature} className="flex gap-1.5"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /><span>{feature}</span></li>)}</ul></div><div className="mt-5 border-t pt-4"><div className="mb-3 flex items-baseline justify-between"><div><div className="text-[10px] uppercase text-muted-foreground">Biaya / Premi</div><div className="text-lg font-black">{formatIDR(item.price)}</div></div><span className="text-xs text-muted-foreground">{item.priceUnit}</span></div><div className="grid grid-cols-2 gap-2"><Button variant="outline" size="sm" onClick={() => setActiveItemDetail(item)}>Detail Info</Button><Button size="sm" onClick={() => { setOrderModalItem(item); setOrderQuantity(1); }}>Pesan Layanan</Button></div></div></article>)}</div>
        </TabsContent>}

        {tabs.some((tab) => tab.id === "policies") && <TabsContent value="policies" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold">Daftar Polis & Pesanan Aktif</h3><p className="text-xs text-muted-foreground">Perlindungan medis dan logistik tercatat pada ekosistem Football ID.</p></div>{tabs.some((tab) => tab.id === "marketplace") && <Button size="sm" onClick={() => setActiveTab("marketplace")} className="gap-1.5"><Plus className="h-4 w-4" />Tambah Polis / Pesanan</Button>}</div>
          <div className="space-y-4">{policies.map((policy) => <Panel key={policy.id} className="p-5"><div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between"><div className="space-y-2"><div className="flex flex-wrap items-center gap-2"><Badge>{policy.category === "asuransi" ? "Polis Asuransi" : "Pesanan Layanan"}</Badge><span className="font-mono text-xs font-bold">#{policy.policyOrOrderNumber}</span><Badge variant="outline">Aktif</Badge></div><h4 className="text-lg font-bold">{policy.itemTitle}</h4><p className="text-xs text-muted-foreground">Penyedia: <strong className="text-foreground">{policy.provider}</strong> · Tertanggung: <strong className="text-foreground">{policy.beneficiaryName}</strong> ({policy.footballId})</p><div className="rounded-lg bg-secondary/50 p-3 text-xs"><div>Cakupan: <strong>{policy.coverage}</strong></div><div className="mt-1 text-muted-foreground">Berlaku: {policy.startDate} s.d. {policy.expiryDate} · Total: {formatIDR(policy.premiumPaid)}</div></div></div><div className="flex flex-col items-start gap-2 md:items-end">{policy.category === "asuransi" ? <Button size="sm" onClick={() => setClaimModalPolicy(policy)} className="gap-1.5 bg-destructive text-destructive-foreground"><HeartPulse className="h-4 w-4" />Ajukan Klaim Cedera</Button> : <Badge variant="outline">Jadwal Terkonfirmasi</Badge>}<Button variant="outline" size="sm" onClick={() => toast.success("Sertifikat Polis Siap Diunduh", { description: `Dokumen #${policy.policyOrOrderNumber} digenerate.` })} className="gap-1.5"><Download className="h-3.5 w-3.5" />Unduh Polis Digital</Button></div></div>{policy.claimHistory && policy.claimHistory.length > 0 && <div className="mt-4 border-t pt-4"><h5 className="mb-2 text-xs font-bold uppercase text-muted-foreground">Riwayat Klaim Medis</h5><div className="space-y-2">{policy.claimHistory.map((claim) => <div key={claim.claimId} className="flex flex-wrap justify-between gap-3 rounded-lg border p-3 text-xs"><div><strong>#{claim.claimId}</strong><p className="mt-1 text-muted-foreground">{claim.description}</p></div><div className="text-right font-bold">{formatIDR(claim.amountApproved)}<div className="text-[10px] font-normal text-muted-foreground">Permintaan {formatIDR(claim.amountRequested)}</div></div></div>)}</div></div>}</Panel>)}</div>
        </TabsContent>}

        {tabs.some((tab) => tab.id === "reports") && <TabsContent value="reports" className="space-y-6">
          <Panel title="Ringkasan Arus Kas & Rekonsiliasi Otomatis"><p className="mb-4 text-xs text-muted-foreground">Ringkasan dihitung dari invoice yang dapat diakses akun ini; rekonsiliasi bank belum terhubung.</p><div className="mb-6 grid gap-4 sm:grid-cols-3"><div className="rounded-lg border p-4"><div className="text-xs text-muted-foreground">Pemasukan Iuran & KTA</div><div className="mt-1 text-xl font-bold">{formatIDR(paidDuesAndLicenses)}</div><div className="text-[11px] text-muted-foreground">Total invoice lunas</div></div><div className="rounded-lg border p-4"><div className="text-xs text-muted-foreground">Premi Asuransi & Logistik</div><div className="mt-1 text-xl font-bold">{formatIDR(0)}</div><div className="text-[11px] text-muted-foreground">Belum ada sumber transaksi</div></div><div className="rounded-lg border p-4"><div className="text-xs text-muted-foreground">Klaim Medis Terbantu</div><div className="mt-1 text-xl font-bold">{formatIDR(0)}</div><div className="text-[11px] text-muted-foreground">Belum ada sumber klaim</div></div></div><div className="flex flex-wrap justify-between gap-3 border-t pt-4"><span className="text-xs text-muted-foreground">Status rekonsiliasi: <strong>Belum tersedia</strong></span><div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => toast.success("Laporan Rekonsiliasi CSV Berhasil Diekspor")}><FileSpreadsheet className="mr-1 h-4 w-4" />Ekspor CSV</Button><Button size="sm" onClick={() => toast.success("Laporan Audit Keuangan PDF Berhasil Digenerate")}><Download className="mr-1 h-4 w-4" />Unduh Laporan PDF</Button></div></div></Panel>
        </TabsContent>}

        {tabs.some((tab) => tab.id === "honor") && <TabsContent value="honor" className="space-y-4">
          <Panel title="Rekapitulasi Honor Penugasan" subtitle="Rincian match fee dan status pembayaran per Surat Tugas.">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b text-xs text-muted-foreground"><tr><th className="pb-3 pr-4">Pertandingan</th><th className="pb-3 pr-4">Tanggal / Venue</th><th className="pb-3 pr-4">Penugasan</th><th className="pb-3 pr-4">Honor</th><th className="pb-3 pr-4">Status</th><th className="pb-3">Aksi</th></tr></thead>
                <tbody>{refereeHonorData.map((item) => <tr key={item.id} className="border-b last:border-0"><td className="py-3 pr-4"><strong>{item.match}</strong><div className="text-xs text-muted-foreground">{item.stNumber}</div></td><td className="py-3 pr-4">{item.date}<div className="text-xs text-muted-foreground">{item.venue}</div></td><td className="py-3 pr-4">{item.role}</td><td className="py-3 pr-4 font-semibold">{formatIDR(item.fee)}</td><td className="py-3 pr-4"><Badge variant={item.status === "lunas" ? "secondary" : "outline"}>{item.status === "siap_cair" ? "Siap Cair" : item.status === "lunas" ? `Lunas${item.paidAt ? ` · ${item.paidAt}` : ""}` : "Menunggu Laga"}</Badge></td><td className="py-3">{item.status === "siap_cair" ? <Button size="sm" variant="outline" onClick={() => toast.info("Pengajuan pencairan belum terhubung ke layanan honor.")}>Ajukan Pencairan Dana</Button> : <Button size="sm" variant="ghost" onClick={() => toast.info("Slip honor belum tersedia untuk diunduh.")}>Unduh Slip Honor</Button>}</td></tr>)}</tbody>
              </table>
            </div>
          </Panel>
        </TabsContent>}

        {tabs.some((tab) => tab.id === "transport_claim") && <TabsContent value="transport_claim">
          <Panel title="Klaim Transport & Akomodasi" subtitle="Lampirkan bukti perjalanan dan Surat Tugas pertandingan.">
            <form className="grid max-w-2xl gap-4 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); toast.info("Klaim belum dikirim karena layanan klaim belum tersedia."); }}>
              <label className="grid gap-1.5 text-sm font-medium">Nomor Surat Tugas<Input required placeholder="ST-WASIT/088" /></label>
              <label className="grid gap-1.5 text-sm font-medium">Biaya yang diklaim (Rp)<Input required type="number" min="1" placeholder="350000" /></label>
              <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">Nota atau tiket kereta<input required type="file" accept="image/*,.pdf" className="block w-full rounded-md border bg-background px-3 py-2 text-xs" /></label>
              <div className="sm:col-span-2"><Button type="submit">Ajukan Klaim</Button></div>
            </form>
          </Panel>
        </TabsContent>}

        {tabs.some((tab) => tab.id === "bank_account") && <TabsContent value="bank_account">
          <Panel title="Rekening Pencairan & Data Pajak" subtitle="Data penerima honor yang terdaftar untuk pencairan resmi.">
            <dl className="grid gap-4 sm:grid-cols-2"><div className="rounded-lg border p-4"><dt className="text-xs text-muted-foreground">Rekening Bank</dt><dd className="mt-1 font-semibold">BCA</dd><dd className="text-sm text-muted-foreground">a.n. Nama Wasit</dd></div><div className="rounded-lg border p-4"><dt className="text-xs text-muted-foreground">NPWP</dt><dd className="mt-1 font-semibold">Terverifikasi</dd><dd className="text-sm text-muted-foreground">Pemotongan PPh 21 resmi</dd></div></dl>
          </Panel>
        </TabsContent>}

        {tabs.some((tab) => tab.id === "receipts") && <TabsContent value="receipts" className="space-y-3">
          {paidInvoices.length ? paidInvoices.map((invoice) => <Panel key={invoice.id} className="p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><div className="text-xs text-muted-foreground">#{invoice.receiptNo || invoice.id}</div><h3 className="font-semibold">{invoice.title}</h3><div className="text-xs text-muted-foreground">{invoice.paidAt || "Tanggal tidak tersedia"}</div></div><div className="flex items-center gap-3"><strong>{formatIDR(invoice.amount)}</strong><Button size="sm" variant="outline" onClick={() => setReceiptInvoice(invoice)}><Receipt className="mr-1 h-4 w-4" />Lihat Kwitansi</Button></div></div></Panel>) : <Panel title="Belum ada kwitansi"><p className="text-sm text-muted-foreground">Kwitansi pembayaran yang tercatat untuk akun ini akan tampil di sini.</p></Panel>}
        </TabsContent>}

        {tabs.some((tab) => tab.id === "salary") && <TabsContent value="salary" className="space-y-3">
          {coachSalaryData.map((item) => <Panel key={item.id} className="p-4"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><div className="flex items-center gap-2"><strong>{item.month}</strong><Badge variant={item.status === "lunas" ? "secondary" : "outline"}>{item.status === "lunas" ? "Lunas" : "Siap Cair"}</Badge></div><p className="text-xs text-muted-foreground">Honor bruto {formatIDR(item.gross)} · PPh 21 {formatIDR(item.tax)}</p></div><div className="text-left sm:text-right"><div className="text-lg font-bold text-primary">{formatIDR(item.net)}</div><Button size="sm" variant="outline" className="mt-2 gap-1" onClick={() => toast.success("Slip gaji PDF siap diunduh", { description: item.id })}><Download className="h-4 w-4" />Unduh Slip & Potongan</Button></div></div></Panel>)}
        </TabsContent>}
        {tabs.some((tab) => tab.id === "claims") && <TabsContent value="claims">
          <Panel title="Klaim Reimbursement Medis / CPD" subtitle="Ajukan biaya sesi medis atau workshop kepelatihan mandiri.">
            <form className="grid max-w-2xl gap-4 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); toast.success("Pengajuan reimbursement terkirim."); }}>
              <label className="grid gap-1.5 text-sm font-medium">Jenis Pengeluaran<select className="h-9 rounded-md border bg-background px-3 text-xs"><option>Workshop Filanesia / CPD Mandiri</option><option>Fisioterapi Cedera Lapangan</option><option>Peralatan Khusus Pelatih</option></select></label>
              <label className="grid gap-1.5 text-sm font-medium">Nominal (Rp)<Input required type="number" min="1" placeholder="750000" /></label>
              <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">Nota / Sertifikat<input required type="file" accept="image/*,.pdf" className="block w-full rounded-md border bg-background px-3 py-2 text-xs" /></label>
              <div className="sm:col-span-2"><Button type="submit">Kirim Reimbursement</Button></div>
            </form>
          </Panel>
        </TabsContent>}

        {tabs.some((tab) => tab.id === "student_fees") && <TabsContent value="student_fees" className="space-y-4">
          <Panel title="Rekap Iuran Siswa Desember 2026" subtitle="Status SPP menurut kelompok usia."><div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead className="border-b text-xs text-muted-foreground"><tr><th className="pb-3">Nama Siswa</th><th className="pb-3">Kelompok Usia</th><th className="pb-3">Nominal</th><th className="pb-3">Status</th><th className="pb-3">Tindakan</th></tr></thead><tbody>{studentFeeData.map((row) => <tr key={row.name} className="border-b last:border-0"><td className="py-3 font-bold">{row.name}</td><td className="py-3">{row.ku}</td><td className="py-3">{formatIDR(row.amount)}</td><td className="py-3"><Badge variant={row.status === "paid" ? "secondary" : row.status === "overdue" ? "destructive" : "outline"}>{row.status === "paid" ? "Lunas" : row.status === "overdue" ? "Jatuh Tempo" : "Menunggu"}</Badge></td><td className="py-3">{row.status !== "paid" && <Button size="sm" variant="outline" className="gap-1" onClick={() => toast.success(`Reminder WhatsApp dikirim kepada wali ${row.name}.`)}><Send className="h-3.5 w-3.5" />Reminder WhatsApp</Button>}</td></tr>)}</tbody></table></div></Panel>
        </TabsContent>}

        {tabs.some((tab) => tab.id === "matchday_costs") && <TabsContent value="matchday_costs" className="space-y-3">
          <Panel title="Alokasi Honor & Logistik Matchday"><div className="space-y-3">{matchdayBudgetAllocations.map((item) => <div key={item.role} className="flex items-center justify-between rounded-lg border p-4"><div><strong>{item.role}</strong><p className="text-xs text-muted-foreground">Status alokasi: {item.status}</p></div><strong className="text-primary">{formatIDR(item.budget)}</strong></div>)}</div></Panel>
        </TabsContent>}

        {tabs.some((tab) => tab.id === "kta_dpd") && <TabsContent value="kta_dpd">
          <Panel title="Penerimaan KTA dari 38 DPD APSSI"><div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="border-b text-xs text-muted-foreground"><tr><th className="pb-3">DPD</th><th className="pb-3">Pelatih Aktif</th><th className="pb-3">Remitansi KTA</th><th className="pb-3">Status</th></tr></thead><tbody>{apssiDpdRevenue.map((row) => <tr key={row.region} className="border-b last:border-0"><td className="py-3 font-bold">{row.region}</td><td className="py-3">{row.coaches}</td><td className="py-3 font-semibold text-primary">{formatIDR(row.total)}</td><td className="py-3"><Badge variant="secondary">Tervalidasi</Badge></td></tr>)}</tbody></table></div></Panel>
        </TabsContent>}
        {tabs.some((tab) => tab.id === "cpd_fund") && <TabsContent value="cpd_fund"><Panel title="Kas CPD Workshop"><div className="grid gap-4 sm:grid-cols-3"><div className="rounded-lg border p-4"><p className="text-xs text-muted-foreground">Penerimaan Workshop</p><strong className="text-xl">{formatIDR(32500000)}</strong></div><div className="rounded-lg border p-4"><p className="text-xs text-muted-foreground">Honor Instruktur</p><strong className="text-xl">{formatIDR(14000000)}</strong></div><div className="rounded-lg border p-4"><p className="text-xs text-muted-foreground">Surplus Pendidikan</p><strong className="text-xl text-emerald-600">{formatIDR(18500000)}</strong></div></div></Panel></TabsContent>}

        {tabs.some((tab) => tab.id === "ssb_affiliations") && <TabsContent value="ssb_affiliations"><Panel title="Iuran Afiliasi SSB Asprov"><div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="border-b text-xs text-muted-foreground"><tr><th className="pb-3">Nama SSB</th><th className="pb-3">Akreditasi</th><th className="pb-3">Iuran Tahunan</th><th className="pb-3">Status</th></tr></thead><tbody>{pssiAffiliationData.map((row) => <tr key={row.ssb} className="border-b last:border-0"><td className="py-3 font-bold">{row.ssb}</td><td className="py-3"><Badge variant="outline">{row.star}</Badge></td><td className="py-3 font-semibold">{formatIDR(row.fee)}</td><td className="py-3"><Badge variant={row.status === "paid" ? "secondary" : "outline"}>{row.status === "paid" ? "Lunas" : "Menunggu"}</Badge></td></tr>)}</tbody></table></div></Panel></TabsContent>}
        {tabs.some((tab) => tab.id === "permits_revenue") && <TabsContent value="permits_revenue"><Panel title="Retribusi Izin Rekomendasi Turnamen"><div className="space-y-3"><div className="flex items-center justify-between rounded-lg border p-4"><div><strong>Bandung Youth Champions League 2026</strong><p className="text-xs text-muted-foreground">REK-PSSI-32-044</p></div><div className="text-right"><strong className="text-primary">{formatIDR(2500000)}</strong><div><Badge variant="secondary">Lunas</Badge></div></div></div><div className="flex items-center justify-between rounded-lg border p-4"><div><strong>Piala Soeratin Asprov Jabar U-15</strong><p className="text-xs text-muted-foreground">Kompetisi resmi internal</p></div><Badge variant="outline">Bebas Retribusi</Badge></div></div></Panel></TabsContent>}
        </> : <Panel title="Akses finansial tidak tersedia">
          <p className="text-sm text-muted-foreground">Pilih workspace dengan kewenangan finansial yang sesuai.</p>
        </Panel>}
      </Tabs>

      <Dialog open={Boolean(checkoutInvoice)} onOpenChange={(open) => !open && !isPaying && setCheckoutInvoice(null)}><DialogContent className="max-w-md"><DialogHeader><DialogTitle>Selesaikan Pembayaran</DialogTitle><DialogDescription>{checkoutInvoice?.title} (#{checkoutInvoice?.id})</DialogDescription></DialogHeader>{checkoutInvoice && <div className="space-y-4"><div className="rounded-lg bg-secondary/50 p-3"><div className="text-xs text-muted-foreground">Nominal Tagihan</div><div className="text-2xl font-black">{formatIDR(checkoutInvoice.amount)}</div></div><div><label className="text-xs font-bold uppercase text-muted-foreground">Pilih Metode Pembayaran</label><div className="mt-2 grid grid-cols-2 gap-2">{(["qris", "bca_va", "mandiri_va", "bri_va"] as PaymentMethod[]).map((method) => <button key={method} type="button" disabled={isPaying} onClick={() => setPaymentMethod(method)} className={cn("flex items-center gap-2 rounded-lg border p-2.5 text-left text-xs font-semibold", paymentMethod === method ? "border-primary bg-primary/10 text-primary" : "bg-background")}>{method === "qris" ? <QrCode className="h-4 w-4" /> : <CreditCard className="h-4 w-4" />}{paymentMethodLabels[method]}</button>)}</div></div>{paymentMethod === "qris" ? <div className="flex flex-col items-center rounded-xl border p-4"><QrCode className="h-32 w-32" /><span className="text-xs text-muted-foreground">QRIS GPN Standar BI</span></div> : <div className="rounded-xl border p-4"><div className="text-xs text-muted-foreground">Nomor Virtual Account</div><div className="mt-1 flex justify-between"><span className="font-mono font-bold">{formatVA(virtualAccounts[paymentMethod])}</span><Button variant="ghost" size="sm" disabled={isPaying} onClick={handleCopyVA}>{isCopied ? <Check className="mr-1 h-3.5 w-3.5" /> : <Copy className="mr-1 h-3.5 w-3.5" />}{isCopied ? "Tersalin" : "Salin"}</Button></div></div>}</div>}<DialogFooter><Button variant="outline" disabled={isPaying} onClick={() => setCheckoutInvoice(null)}>Batal</Button><Button disabled={isPaying} onClick={handleConfirmPayment}>{isPaying && <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />}{isPaying ? "Memproses..." : "Konfirmasi Pembayaran"}</Button></DialogFooter></DialogContent></Dialog>

      <Dialog open={Boolean(receiptInvoice)} onOpenChange={(open) => !open && setReceiptInvoice(null)}><DialogContent className="max-w-md"><DialogHeader><DialogTitle className="flex items-center gap-2 text-success"><CheckCircle2 className="h-5 w-5" />Kwitansi Pembayaran Resmi</DialogTitle><DialogDescription>Nomor Bukti: {receiptInvoice?.receiptNo}</DialogDescription></DialogHeader>{receiptInvoice && <div className="space-y-3 rounded-xl border p-4 text-xs"><div className="flex justify-between"><span>Status</span><Badge>LUNAS</Badge></div><div className="flex justify-between"><span>Tagihan</span><strong>{receiptInvoice.title}</strong></div><div className="flex justify-between"><span>Penerbit</span><strong>{receiptInvoice.biller}</strong></div><div className="flex justify-between"><span>Pembayar</span><strong>{receiptInvoice.recipient}</strong></div><div className="flex justify-between"><span>Waktu</span><strong>{receiptInvoice.paidAt}</strong></div><div className="flex justify-between"><span>Metode</span><strong>{receiptInvoice.paymentMethod}</strong></div><div className="flex justify-between border-t pt-2 text-sm"><span>Total Disetor</span><strong className="text-primary">{formatIDR(receiptInvoice.amount)}</strong></div></div>}<DialogFooter><Button className="w-full gap-2" onClick={() => { toast.success("Kwitansi PDF Berhasil Diunduh"); setReceiptInvoice(null); }}><Download className="h-4 w-4" />Unduh Kwitansi PDF</Button></DialogFooter></DialogContent></Dialog>

      <Dialog open={Boolean(activeItemDetail)} onOpenChange={(open) => !open && setActiveItemDetail(null)}><DialogContent className="max-w-lg"><DialogHeader><Badge variant="outline" className="w-fit text-accent">{activeItemDetail?.providerBadge}</Badge><DialogTitle>{activeItemDetail?.name}</DialogTitle><DialogDescription>Penyedia: {activeItemDetail?.provider}</DialogDescription></DialogHeader>{activeItemDetail && <div className="space-y-4 text-xs"><p className="text-muted-foreground">{activeItemDetail.description}</p>{activeItemDetail.coverageMax && <div className="rounded-lg border p-3"><strong>Plafon Santunan:</strong><div className="mt-1 font-bold">{activeItemDetail.coverageMax}</div></div>}<ul className="space-y-1.5">{activeItemDetail.features.map((feature) => <li key={feature} className="flex gap-2"><Check className="h-3.5 w-3.5 text-primary" />{feature}</li>)}</ul><div className="flex justify-between rounded-lg bg-secondary/50 p-3"><div><div className="text-[10px] text-muted-foreground">Biaya Registrasi</div><strong>{formatIDR(activeItemDetail.price)}</strong></div><span>{activeItemDetail.priceUnit}</span></div></div>}<DialogFooter><Button variant="outline" onClick={() => setActiveItemDetail(null)}>Tutup</Button><Button onClick={() => { const item = activeItemDetail; setActiveItemDetail(null); setOrderModalItem(item); }}>Lanjutkan Pemesanan</Button></DialogFooter></DialogContent></Dialog>

      <Dialog open={Boolean(orderModalItem)} onOpenChange={(open) => !open && setOrderModalItem(null)}><DialogContent className="max-w-md"><DialogHeader><DialogTitle>Formulir Pemesanan & Registrasi</DialogTitle><DialogDescription>{orderModalItem?.name}</DialogDescription></DialogHeader>{orderModalItem && <div className="space-y-4 text-xs"><div><label className="font-semibold">Nama Tertanggung / Tim</label><select value={orderBeneficiary} onChange={(event) => setOrderBeneficiary(event.target.value)} className="mt-1 h-9 w-full rounded-md border bg-background px-3"><option value="Rizky Pratama (BID-3273-0815-2011)">Rizky Pratama (BID-3273-0815-2011)</option><option value="Satria Pratama (BID-3273-1002-2016)">Satria Pratama (BID-3273-1002-2016)</option><option value="SSB Garuda Muda U-15 Elite (ORG-32-004)">SSB Garuda Muda U-15 Elite (Kolektif Tim)</option></select></div>{orderModalItem.category === "asuransi" ? <div><label className="font-semibold">Durasi Masa Pertanggungan</label><div className="mt-1 grid grid-cols-3 gap-2">{[{ m: 1, label: "1 Bulan" }, { m: 6, label: "6 Bulan" }, { m: 12, label: "1 Tahun" }].map((option) => <button key={option.m} type="button" onClick={() => setOrderDurationMonths(option.m)} className={cn("rounded-lg border p-2", orderDurationMonths === option.m ? "border-primary bg-primary/10 text-primary" : "bg-background")}>{option.label}</button>)}</div></div> : <div><label className="font-semibold">Jumlah Unit / Slot</label><Input type="number" min={1} max={20} value={orderQuantity} onChange={(event) => setOrderQuantity(Math.max(1, parseInt(event.target.value, 10) || 1))} className="mt-1 h-9" /></div>}<div className="rounded-lg bg-secondary/50 p-3"><div className="flex justify-between border-t pt-2 text-sm font-black text-primary"><span>Total Biaya</span><span>{formatIDR(orderModalItem.category === "asuransi" ? orderModalItem.price * orderDurationMonths : orderModalItem.price * orderQuantity)}</span></div></div><div className="flex gap-2 rounded-lg border border-primary/20 p-2.5 text-muted-foreground"><ShieldCheck className="h-4 w-4 shrink-0 text-primary" /><span>Data identitas diproses sesuai UU PDP No. 27/2022.</span></div></div>}<DialogFooter><Button variant="outline" onClick={() => setOrderModalItem(null)}>Batal</Button><Button onClick={handleCreateOrder}>Konfirmasi & Terbitkan</Button></DialogFooter></DialogContent></Dialog>

      <Dialog open={Boolean(claimModalPolicy)} onOpenChange={(open) => !open && setClaimModalPolicy(null)}><DialogContent className="max-w-md"><DialogHeader><DialogTitle className="flex items-center gap-2 text-destructive"><HeartPulse className="h-5 w-5" />Pengajuan Klaim Santunan Cedera</DialogTitle><DialogDescription>Polis #{claimModalPolicy?.policyOrOrderNumber} ({claimModalPolicy?.beneficiaryName})</DialogDescription></DialogHeader>{claimModalPolicy && <div className="space-y-3 text-xs"><label className="grid gap-1.5 font-semibold">Diagnosis Cedera Lapangan<Input value={claimDiagnosis} onChange={(event) => setClaimDiagnosis(event.target.value)} placeholder="Contoh: Robekan Ligamen ACL" /></label><label className="grid gap-1.5 font-semibold">Rumah Sakit / Klinik Rujukan<Input value={claimHospital} onChange={(event) => setClaimHospital(event.target.value)} placeholder="Contoh: RS Santo Borromeus Bandung" /></label><label className="grid gap-1.5 font-semibold">Estimasi Biaya Medis (Rp)<Input value={claimAmount} onChange={(event) => setClaimAmount(event.target.value)} placeholder="12500000" /></label><label className="grid gap-1.5 font-semibold">BAP Pertandingan<select value={claimMatchBAP} onChange={(event) => setClaimMatchBAP(event.target.value)} className="h-9 rounded-md border bg-background px-3"><option value="BAP-2026-ARC-01">BAP-2026-ARC-01</option><option value="BAP-2026-SIL-04">BAP-2026-SIL-04</option></select></label></div>}<DialogFooter><Button variant="outline" onClick={() => setClaimModalPolicy(null)}>Batal</Button><Button onClick={handleFileClaim} className="bg-destructive text-destructive-foreground">Kirim Berkas Klaim</Button></DialogFooter></DialogContent></Dialog>
    </>
  );
}

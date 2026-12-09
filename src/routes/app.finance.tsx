import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import {
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  Filter,
  QrCode,
  Receipt,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { PageHeader, Panel, Stat } from "@/components/boladid/ui-bits";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { initialInvoices, type Invoice, type InvoiceCategory } from "@/lib/boladid-data";
import { cn } from "@/lib/utils";

const meta = "Pengelolaan iuran SSB, lisensi KTA, biaya turnamen, dan kwitansi resmi lunas.";

export const Route = createFileRoute("/app/finance")({
  head: () => ({
    meta: [
      { title: "Keuangan & Tagihan — A-PSSI BoladID" },
      { name: "description", content: meta },
      { property: "og:title", content: "Keuangan & Tagihan — A-PSSI BoladID" },
      { property: "og:description", content: meta },
      { property: "og:type", content: "website" },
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

const categories: Array<{ id: "all" | InvoiceCategory; label: string }> = [
  { id: "all", label: "Semua Kategori" },
  { id: "iuran", label: "Iuran SSB" },
  { id: "kta", label: "KTA APSSI" },
  { id: "lisensi", label: "Lisensi & Edukasi" },
  { id: "kompetisi", label: "Biaya Kompetisi" },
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
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatVA(value: string) {
  return value
    .replace(/\s/g, "")
    .replace(/(.{4})/g, "$1 ")
    .trim();
}

function Page() {
  const [invoices, setInvoices] = useState<Invoice[]>(initialInvoices);
  const [filterCategory, setFilterCategory] = useState<"all" | InvoiceCategory>("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [checkoutInvoice, setCheckoutInvoice] = useState<Invoice | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("qris");
  const [isCopied, setIsCopied] = useState(false);
  const [receiptInvoice, setReceiptInvoice] = useState<Invoice | null>(null);

  const filteredList = invoices.filter((invoice) => {
    if (filterCategory !== "all" && invoice.category !== filterCategory) return false;
    if (filterStatus !== "all" && invoice.status !== filterStatus) return false;
    return true;
  });
  const pendingInvoices = invoices.filter((invoice) => invoice.status === "pending");
  const pendingTotal = pendingInvoices.reduce((total, invoice) => total + invoice.amount, 0);
  const paidTotal = invoices
    .filter((invoice) => invoice.status === "paid")
    .reduce((total, invoice) => total + invoice.amount, 0);

  const handleCopyVA = async () => {
    if (paymentMethod === "qris") return;
    try {
      await navigator.clipboard.writeText(virtualAccounts[paymentMethod]);
      setIsCopied(true);
      toast.success("Nomor Virtual Account disalin ke clipboard.");
      window.setTimeout(() => setIsCopied(false), 2000);
    } catch {
      toast.error("Nomor Virtual Account tidak dapat disalin. Silakan salin secara manual.");
    }
  };

  const simulateSuccessPayment = () => {
    if (!checkoutInvoice) return;
    const now = new Date();
    const paidAt = `${now.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })} · ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")} WIB`;
    const receiptNo = `REC-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}-${Math.floor(1000 + Math.random() * 9000)}`;
    const paidInvoice: Invoice = {
      ...checkoutInvoice,
      status: "paid",
      paidAt,
      paymentMethod: paymentMethodLabels[paymentMethod],
      receiptNo,
    };

    setInvoices((current) =>
      current.map((invoice) => (invoice.id === paidInvoice.id ? paidInvoice : invoice)),
    );
    setCheckoutInvoice(null);
    setReceiptInvoice(paidInvoice);
    toast.success("Pembayaran Berhasil Diverifikasi!", {
      description: `Tagihan ${paidInvoice.title} telah lunas. Kwitansi resmi diterbitkan.`,
    });
  };

  return (
    <>
      <PageHeader
        title="Pusat Keuangan & Tagihan"
        subtitle="Iuran pembinaan akademi, KTA pelatih, biaya turnamen resmi, dan kwitansi berstempel digital."
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Tagihan Menunggu"
          value={formatIDR(pendingTotal)}
          hint={`${pendingInvoices.length} tagihan aktif perlu diselesaikan`}
        />
        <Stat
          label="Total Terbayar (Musim Ini)"
          value={formatIDR(paidTotal)}
          hint="Kwitansi digital tersimpan resmi"
        />
        <Stat
          label="Jatuh Tempo Terdekat"
          value="15 Des 2026"
          hint="Iuran bulanan SSB Garuda Muda"
        />
        <Stat label="Akurasi Rekonsiliasi" value="100%" hint="Sinkronisasi transaksi prototipe" />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex gap-2 overflow-x-auto pb-1"
          role="group"
          aria-label="Filter kategori tagihan"
        >
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              aria-pressed={filterCategory === category.id}
              onClick={() => setFilterCategory(category.id)}
              className={cn(
                "shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                filterCategory === category.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground hover:bg-muted",
              )}
            >
              {category.label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-muted-foreground">
          <Filter className="h-4 w-4" />
          <span className="sr-only">Filter status tagihan</span>
          <select
            aria-label="Filter status tagihan"
            value={filterStatus}
            onChange={(event) => setFilterStatus(event.target.value)}
            className="rounded-lg border bg-card px-3 py-1.5 text-xs font-medium text-foreground outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="all">Semua Status</option>
            <option value="pending">Menunggu Pembayaran</option>
            <option value="paid">Lunas</option>
            <option value="overdue">Terlambat</option>
          </select>
        </label>
      </div>

      <Panel title={`Daftar Tagihan & Transaksi (${filteredList.length})`}>
        <div className="space-y-3">
          {filteredList.map((invoice) => (
            <article
              key={invoice.id}
              className="flex flex-col justify-between gap-4 rounded-lg border bg-card p-4 transition-colors hover:border-primary/40 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-muted-foreground">
                    {invoice.id}
                  </span>
                  <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[10px] font-semibold text-secondary-foreground">
                    {categoryLabels[invoice.category]}
                  </span>
                  {invoice.status === "paid" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-semibold text-success">
                      <Check className="h-3 w-3" /> Lunas
                    </span>
                  ) : invoice.status === "overdue" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-semibold text-destructive">
                      <Clock className="h-3 w-3" /> Terlambat · {invoice.dueDate}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-warning/20 px-2 py-0.5 text-[10px] font-semibold text-gold-foreground">
                      <Clock className="h-3 w-3" /> Jatuh tempo {invoice.dueDate}
                    </span>
                  )}
                </div>
                <h3 className="mt-1 font-display text-base font-bold text-foreground">
                  {invoice.title}
                </h3>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span>
                    Penerima:{" "}
                    <strong className="font-semibold text-foreground">{invoice.recipient}</strong>
                  </span>
                  <span>
                    Penerbit:{" "}
                    <strong className="font-semibold text-foreground">{invoice.biller}</strong>
                  </span>
                  {invoice.paidAt && (
                    <span>
                      Dibayar:{" "}
                      <strong className="font-semibold text-foreground">{invoice.paidAt}</strong>
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between gap-4 border-t pt-3 sm:justify-end sm:border-0 sm:pt-0">
                <div className="sm:text-right">
                  <div className="text-[10px] font-semibold uppercase text-muted-foreground">
                    Jumlah tagihan
                  </div>
                  <div className="font-mono text-lg font-black text-foreground">
                    {formatIDR(invoice.amount)}
                  </div>
                </div>
                {invoice.status === "paid" ? (
                  <button
                    type="button"
                    onClick={() => setReceiptInvoice(invoice)}
                    className="inline-flex items-center gap-1.5 rounded-lg border bg-secondary px-3.5 py-2 text-xs font-semibold text-secondary-foreground hover:bg-muted"
                  >
                    <Receipt className="h-3.5 w-3.5" /> Lihat Kwitansi
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod("qris");
                      setIsCopied(false);
                      setCheckoutInvoice(invoice);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-bold text-accent-foreground hover:bg-accent/90"
                  >
                    <CreditCard className="h-3.5 w-3.5" /> Bayar Sekarang
                  </button>
                )}
              </div>
            </article>
          ))}
          {filteredList.length === 0 && (
            <div className="py-12 text-center text-sm text-muted-foreground">
              Tidak ada tagihan yang sesuai dengan filter.
            </div>
          )}
        </div>
      </Panel>

      <Dialog
        open={Boolean(checkoutInvoice)}
        onOpenChange={(open) => {
          if (!open) setCheckoutInvoice(null);
        }}
      >
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
          {checkoutInvoice && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Wallet className="h-5 w-5 text-accent" />
                  Pembayaran Digital A-PSSI
                </DialogTitle>
                <DialogDescription>
                  Pilih kanal pembayaran untuk menyelesaikan tagihan ini.
                </DialogDescription>
              </DialogHeader>
              <div className="rounded-lg border bg-muted/40 p-3 text-xs">
                <div className="text-muted-foreground">Tagihan</div>
                <div className="text-sm font-semibold text-foreground">{checkoutInvoice.title}</div>
                <div className="mt-2 flex justify-between gap-3 border-t pt-2">
                  <span className="text-muted-foreground">Total pembayaran</span>
                  <strong className="font-mono text-base text-foreground">
                    {formatIDR(checkoutInvoice.amount)}
                  </strong>
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase text-muted-foreground">
                  Pilih kanal pembayaran
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ["qris", "QRIS Nasional", QrCode],
                      ["bca_va", "BCA Virtual Account", Building2],
                      ["mandiri_va", "Mandiri Virtual Account", Building2],
                      ["bri_va", "BRI Virtual Account", Building2],
                    ] as const
                  ).map(([method, label, Icon]) => (
                    <button
                      key={method}
                      type="button"
                      aria-pressed={paymentMethod === method}
                      onClick={() => {
                        setPaymentMethod(method);
                        setIsCopied(false);
                      }}
                      className={cn(
                        "flex min-h-11 items-center gap-2 rounded-lg border p-2.5 text-left text-xs font-semibold transition-colors",
                        paymentMethod === method
                          ? "border-primary bg-primary/10 text-primary ring-2 ring-primary/20"
                          : "bg-card hover:bg-secondary",
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              {paymentMethod === "qris" ? (
                <div className="rounded-lg border bg-card p-4 text-center">
                  <div className="text-xs font-semibold text-muted-foreground">
                    Pindai dengan aplikasi pembayaran yang mendukung QRIS.
                  </div>
                  <div className="mx-auto my-3 grid size-44 place-items-center rounded-lg border-2 border-foreground/20 bg-background p-2">
                    <div className="grid size-full place-items-center rounded bg-foreground text-background">
                      <div className="text-center font-mono text-xs">
                        <QrCode className="mx-auto h-20 w-20" />
                        <span className="font-bold">QRIS GPN</span>
                      </div>
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium text-warning">
                    <Clock className="h-3.5 w-3.5" />
                    Berlaku selama 14:59 menit
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border bg-card p-4">
                  <div className="text-xs text-muted-foreground">
                    Nomor Virtual Account {paymentMethodLabels[paymentMethod]}:
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 rounded-lg bg-muted p-2.5">
                    <span className="font-mono text-sm font-bold text-foreground sm:text-base">
                      {formatVA(virtualAccounts[paymentMethod])}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyVA()}
                      className="inline-flex shrink-0 items-center gap-1 rounded bg-background px-2.5 py-1.5 text-xs font-semibold shadow-xs hover:bg-card"
                    >
                      {isCopied ? (
                        <Check className="h-3.5 w-3.5 text-success" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {isCopied ? "Disalin" : "Salin"}
                    </button>
                  </div>
                  <ol className="mt-3 list-decimal space-y-1 pl-4 text-[11px] text-muted-foreground">
                    <li>Buka aplikasi m-banking atau ATM bank pilihan Anda.</li>
                    <li>Pilih menu transfer Virtual Account.</li>
                    <li>Masukkan nomor di atas dan pastikan nominal sesuai.</li>
                  </ol>
                </div>
              )}
              <DialogFooter className="flex-col gap-2 sm:flex-col sm:space-x-0">
                <button
                  type="button"
                  onClick={simulateSuccessPayment}
                  className="w-full rounded-lg bg-success py-2.5 text-sm font-bold text-primary-foreground hover:bg-success/90"
                >
                  Simulasikan Pembayaran Sukses (Sandbox)
                </button>
                <button
                  type="button"
                  onClick={() => setCheckoutInvoice(null)}
                  className="w-full rounded-lg border py-2 text-xs font-medium text-muted-foreground hover:bg-muted"
                >
                  Batalkan
                </button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(receiptInvoice)}
        onOpenChange={(open) => {
          if (!open) setReceiptInvoice(null);
        }}
      >
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
          {receiptInvoice && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-success" />
                  Kwitansi Pembayaran Resmi
                </DialogTitle>
                <DialogDescription>
                  Bukti transaksi elektronik pada prototipe A-PSSI BoladID.
                </DialogDescription>
              </DialogHeader>
              <div className="relative rounded-xl border-2 border-dashed bg-card p-4 text-xs sm:p-5">
                <div className="absolute right-4 top-4 rotate-12 rounded-md border-2 border-success/40 bg-success/10 px-2 py-1 font-mono text-[10px] font-black uppercase text-success sm:right-6 sm:top-6 sm:px-3 sm:text-xs">
                  Lunas · Terverifikasi
                </div>
                <div className="border-b pb-3 pr-32 sm:pr-40">
                  <div className="text-[10px] font-bold uppercase text-muted-foreground">
                    Nomor kwitansi
                  </div>
                  <div className="font-mono text-base font-bold text-foreground">
                    {receiptInvoice.receiptNo ?? "REC-TERBIT-SANDBOX"}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    ID tagihan: {receiptInvoice.id}
                  </div>
                </div>
                <dl className="my-3 grid grid-cols-2 gap-x-3 gap-y-2">
                  <div>
                    <dt className="text-muted-foreground">Diterima dari</dt>
                    <dd className="font-semibold text-foreground">{receiptInvoice.recipient}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Kanal pembayaran</dt>
                    <dd className="font-semibold text-foreground">
                      {receiptInvoice.paymentMethod ?? "QRIS GPN"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Waktu transaksi</dt>
                    <dd className="font-semibold text-foreground">
                      {receiptInvoice.paidAt ?? "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Penerima dana</dt>
                    <dd className="font-semibold text-foreground">{receiptInvoice.biller}</dd>
                  </div>
                </dl>
                <div className="rounded-lg border bg-muted/30 p-2.5">
                  <div className="border-b pb-1 font-semibold text-foreground">
                    Rincian pembayaran
                  </div>
                  <ul className="divide-y">
                    {receiptInvoice.items.map((item) => (
                      <li key={item.description} className="flex justify-between gap-3 py-1.5">
                        <span>
                          {item.description} (x{item.qty})
                        </span>
                        <span className="shrink-0 font-mono font-medium">
                          {formatIDR(item.price * item.qty)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-2 flex justify-between gap-3 border-t pt-2 font-bold">
                    <span>Total pembayaran lunas</span>
                    <span className="font-mono text-sm">{formatIDR(receiptInvoice.amount)}</span>
                  </div>
                </div>
                <div className="mt-4 text-center text-[10px] text-muted-foreground">
                  Kwitansi simulasi ini diterbitkan secara elektronik dan bukan bukti transaksi
                  perbankan nyata.
                </div>
              </div>
              <DialogFooter>
                <button
                  type="button"
                  onClick={() =>
                    toast.success("Kwitansi PDF siap diunduh pada prototipe.", {
                      description: `${receiptInvoice.receiptNo ?? "REC-TERBIT-SANDBOX"}.pdf`,
                    })
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  <Download className="h-4 w-4" />
                  Unduh Bukti Bayar (PDF)
                </button>
                <button
                  type="button"
                  onClick={() => setReceiptInvoice(null)}
                  className="rounded-lg border px-4 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted"
                >
                  Tutup
                </button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

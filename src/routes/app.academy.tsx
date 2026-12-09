import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import {
  Award,
  BadgeCheck,
  Building2,
  Calendar,
  CheckCircle2,
  FileCheck,
  FileText,
  Package,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel, Stat } from "@/components/boladid/ui-bits";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ssbAgeGroupsData,
  ssbInventoryData,
  ssbProfileData,
  ssbStaffData,
  type SSBAgeGroup,
  type SSBInventoryItem,
} from "@/lib/boladid-data";
import { cn } from "@/lib/utils";

const meta =
  "Manajemen legalitas, akreditasi PSSI, kelompok usia, inventaris, dan staf SSB Garuda Muda Bandung.";

export const Route = createFileRoute("/app/academy")({
  head: () => ({
    meta: [
      { title: "Pusat SSB & Akademi — A-PSSI BoladID" },
      { name: "description", content: meta },
      { property: "og:title", content: "Pusat SSB & Akademi — A-PSSI BoladID" },
      { property: "og:description", content: meta },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AcademyWorkspacePage,
});

type InventoryCategory = SSBInventoryItem["category"];

const inventoryCategories: InventoryCategory[] = [
  "Bola",
  "Perlengkapan Lapangan",
  "Medis & Safeguarding",
  "Teknologi",
];

function AcademyWorkspacePage() {
  const [activeTab, setActiveTab] = useState("legalitas");
  const [ageGroups] = useState<SSBAgeGroup[]>(ssbAgeGroupsData);
  const [inventory, setInventory] = useState<SSBInventoryItem[]>(ssbInventoryData);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [isAddItemModalOpen, setIsAddItemModalOpen] = useState(false);
  const [newItemName, setNewItemName] = useState("");
  const [newItemCategory, setNewItemCategory] = useState<InventoryCategory>("Bola");
  const [newItemQty, setNewItemQty] = useState("10");
  const [newItemUnit, setNewItemUnit] = useState("buah");
  const [newItemPic, setNewItemPic] = useState("Coach Dimas");

  const totalStudents = ageGroups.reduce((total, group) => total + group.activeStudents, 0);
  const totalCapacity = ageGroups.reduce((total, group) => total + group.maxCapacity, 0);
  const filteredInventory = inventory.filter((item) => {
    const query = searchTerm.trim().toLocaleLowerCase("id-ID");
    const matchesText =
      !query ||
      item.name.toLocaleLowerCase("id-ID").includes(query) ||
      item.category.toLocaleLowerCase("id-ID").includes(query);
    return matchesText && (categoryFilter === "all" || item.category === categoryFilter);
  });

  const handleAddItem = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const quantity = Number(newItemQty);
    if (!newItemName.trim() || !newItemPic.trim() || !Number.isInteger(quantity) || quantity < 1) {
      toast.error("Lengkapi nama barang, jumlah, dan penanggung jawab dengan benar.");
      return;
    }
    const item: SSBInventoryItem = {
      id: `INV-${Date.now().toString().slice(-4)}`,
      name: newItemName.trim(),
      category: newItemCategory,
      quantity,
      unit: newItemUnit.trim() || "unit",
      condition: "Baik",
      lastChecked: "Hari ini",
      pic: newItemPic.trim(),
    };
    setInventory((current) => [item, ...current]);
    setIsAddItemModalOpen(false);
    setNewItemName("");
    setNewItemQty("10");
    setNewItemPic("Coach Dimas");
    toast.success("Barang inventaris berhasil ditambahkan.");
  };

  const handleRequestUpgrade = () => {
    setIsUpgradeModalOpen(false);
    toast.success(
      "Permohonan Akreditasi Bintang 3 PSSI telah dikirim ke Tim Verifikator Asprov Jawa Barat.",
    );
  };

  const openAddItemDialog = () => {
    setNewItemName("");
    setNewItemCategory("Bola");
    setNewItemQty("10");
    setNewItemUnit("buah");
    setNewItemPic("Coach Dimas");
    setIsAddItemModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={ssbProfileData.name}
        subtitle={`${ssbProfileData.npsnOrRegNo} · ${ssbProfileData.association} · ${ssbProfileData.asprov}`}
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Badge
              variant="secondary"
              className="gap-1.5 border-warning/30 bg-warning/15 px-3 py-1.5 text-gold-foreground"
            >
              <Award className="h-4 w-4" />
              Akreditasi {ssbProfileData.accreditationLevel} PSSI
            </Badge>
            <Button size="sm" onClick={() => setIsUpgradeModalOpen(true)} className="gap-1.5">
              <Sparkles />
              Ajukan Bintang 3
            </Button>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Siswa Aktif"
          value={`${totalStudents} / ${totalCapacity}`}
          hint={`${Math.round((totalStudents / totalCapacity) * 100)}% kapasitas terisi`}
        />
        <Stat
          label="Kelompok Usia"
          value={String(ageGroups.length)}
          hint="KU-10, KU-12, KU-14, KU-16"
        />
        <Stat
          label="Skor Audit PSSI"
          value={`${ssbProfileData.accreditationScore}/100`}
          hint="Masa berlaku hingga 31 Des 2027"
        />
        <Stat
          label="Staf & Pelatih"
          value={String(ssbStaffData.length)}
          hint="Data lisensi dan Safeguarding"
        />
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-5">
        <TabsList className="grid h-auto w-full grid-cols-2 sm:grid-cols-4">
          <TabsTrigger value="legalitas" className="gap-2">
            <ShieldCheck className="h-4 w-4" />
            <span>Legalitas & Akreditasi</span>
          </TabsTrigger>
          <TabsTrigger value="kelompok-usia" className="gap-2">
            <Users className="h-4 w-4" />
            <span>Kelompok Usia ({ageGroups.length})</span>
          </TabsTrigger>
          <TabsTrigger value="inventaris" className="gap-2">
            <Package className="h-4 w-4" />
            <span>Inventaris & Sarana</span>
          </TabsTrigger>
          <TabsTrigger value="staf" className="gap-2">
            <BadgeCheck className="h-4 w-4" />
            <span>Staf & Lisensi</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="legalitas">
          <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
            <Panel title="Status Badan Hukum & Dokumen Resmi">
              <p className="mb-4 text-xs text-muted-foreground">
                Data legalitas organisasi, afiliasi Asprov, dan kepatuhan perlindungan pemain usia
                muda.
              </p>
              <div className="space-y-3">
                <LegalDocument
                  icon={FileCheck}
                  title="SK Kemenkumham RI"
                  detail={`Nomor: ${ssbProfileData.skKemenkumham.number} · Disahkan ${ssbProfileData.skKemenkumham.date}`}
                  verified={ssbProfileData.skKemenkumham.verified}
                  statusLabel="Terverifikasi"
                />
                <LegalDocument
                  icon={FileCheck}
                  title="Surat Rekomendasi Asprov PSSI"
                  detail={`Nomor: ${ssbProfileData.rekomendasiAsprov.number} · ${ssbProfileData.asprov}`}
                  verified={ssbProfileData.rekomendasiAsprov.verified}
                  statusLabel="Aktif"
                />
                <LegalDocument
                  icon={FileText}
                  title="NPWP Yayasan / Badan Pengelola"
                  detail={`Nomor: ${ssbProfileData.npwpYayasan.number}`}
                  verified={ssbProfileData.npwpYayasan.verified}
                  statusLabel="Valid"
                />
                <div className="flex items-start justify-between gap-3 rounded-lg border border-primary/20 bg-primary/5 p-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-4 w-4 text-primary" />
                      <span className="text-sm font-semibold">Pakta Perlindungan Anak PSSI</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Komitmen perlindungan pemain dari kekerasan, pelecehan, dan penelantaran.
                    </p>
                    <p className="text-xs font-medium text-primary">
                      {ssbProfileData.safeguardingPledge.signed
                        ? `Ditandatangani ${ssbProfileData.safeguardingPledge.signedDate}`
                        : "Belum ditandatangani"}
                    </p>
                  </div>
                  <Badge
                    variant={ssbProfileData.safeguardingPledge.signed ? "secondary" : "outline"}
                    className={
                      ssbProfileData.safeguardingPledge.signed
                        ? "shrink-0 border-success/20 bg-success/10 text-success"
                        : "shrink-0 text-muted-foreground"
                    }
                  >
                    {ssbProfileData.safeguardingPledge.signed ? "Dipatuhi" : "Perlu Tindakan"}
                  </Badge>
                </div>
              </div>
            </Panel>

            <Panel title="Indikator Akreditasi Bintang PSSI">
              <div className="mb-4 rounded-lg border bg-muted/30 p-4 text-center">
                <div className="text-3xl font-black text-foreground">
                  {ssbProfileData.accreditationScore}
                  <span className="text-lg text-muted-foreground"> / 100</span>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  Indeks Kepatuhan Standar SSB Indonesia
                </div>
                <Progress value={ssbProfileData.accreditationScore} className="mt-3 h-2" />
                <div className="mt-2 text-xs text-muted-foreground">
                  Akreditasi berlaku hingga {ssbProfileData.validUntil}
                </div>
              </div>
              <div className="space-y-3">
                <div className="text-xs font-semibold uppercase text-muted-foreground">
                  Checklist Kelayakan Filanesia
                </div>
                <ul className="space-y-3">
                  {ssbProfileData.checklist.map((item) => (
                    <li
                      key={item.item}
                      className="flex items-start justify-between gap-3 border-b pb-3 last:border-0 last:pb-0"
                    >
                      <div>
                        <div className="text-sm font-semibold">{item.item}</div>
                        <div className="text-xs text-muted-foreground">{item.standard}</div>
                      </div>
                      <Badge
                        variant={item.achieved ? "secondary" : "outline"}
                        className={cn(
                          "shrink-0",
                          item.achieved
                            ? "border-success/20 bg-success/10 text-success"
                            : "border-warning/30 bg-warning/15 text-gold-foreground",
                        )}
                      >
                        {item.achieved ? "Terpenuhi" : "Perlu Ditingkatkan"}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </div>
            </Panel>
          </div>
        </TabsContent>

        <TabsContent value="kelompok-usia">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold">Struktur Kelompok Usia Pembinaan</h2>
              <p className="text-xs text-muted-foreground">
                Jenjang latihan mengacu pada tahapan perkembangan Filanesia PSSI.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                toast.info("Penambahan kelompok usia memerlukan persetujuan Admin Akademi.")
              }
            >
              <Plus />
              Tambah Kelompok Usia
            </Button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {ageGroups.map((group) => {
              const capacity = Math.round((group.activeStudents / group.maxCapacity) * 100);
              return (
                <Panel
                  key={group.id}
                  title={`${group.ku} · ${group.name}`}
                  action={<Badge variant="secondary">Rasio {group.coachRatio}</Badge>}
                >
                  <div className="space-y-4">
                    <div>
                      <div className="mb-1.5 flex justify-between gap-3 text-xs">
                        <span className="text-muted-foreground">Kapasitas siswa</span>
                        <strong>
                          {group.activeStudents} dari {group.maxCapacity} siswa · {capacity}%
                        </strong>
                      </div>
                      <Progress value={capacity} className="h-2" />
                    </div>
                    <div className="grid gap-3 rounded-lg bg-muted/40 p-3 text-xs sm:grid-cols-2">
                      <div>
                        <div className="text-muted-foreground">Pelatih penanggung jawab</div>
                        <div className="font-semibold">{group.headCoach}</div>
                        <div className="mt-0.5 text-primary">{group.coachLicense}</div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">Lapangan latihan</div>
                        <div className="font-semibold">{group.homeGround}</div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs">
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <Calendar className="h-3.5 w-3.5" />
                        {group.trainingDays}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toast.info(`Menampilkan roster latihan ${group.ku}.`)}
                      >
                        Lihat Skuad
                      </Button>
                    </div>
                  </div>
                </Panel>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="inventaris">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  aria-label="Cari inventaris"
                  placeholder="Cari bola, rompi, tas medis..."
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  className="pl-9 text-xs"
                />
              </div>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger aria-label="Filter kategori inventaris" className="w-full sm:w-56">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Kategori</SelectItem>
                  {inventoryCategories.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button size="sm" onClick={openAddItemDialog}>
              <Plus />
              Catat Alat Baru
            </Button>
          </div>
          <Panel title={`Inventaris Sarana (${filteredInventory.length})`}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-xs">
                <thead className="border-b bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="p-3.5 font-medium">Nama Peralatan</th>
                    <th className="p-3.5 font-medium">Kategori</th>
                    <th className="p-3.5 font-medium">Jumlah</th>
                    <th className="p-3.5 font-medium">Kondisi</th>
                    <th className="p-3.5 font-medium">Pemeriksaan Terakhir</th>
                    <th className="p-3.5 font-medium">Penanggung Jawab</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredInventory.map((item) => (
                    <tr key={item.id} className="hover:bg-muted/30">
                      <td className="p-3.5 font-semibold">
                        <div>{item.name}</div>
                        <div className="text-[10px] font-normal text-muted-foreground">
                          {item.id}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <Badge variant="secondary">{item.category}</Badge>
                      </td>
                      <td className="p-3.5 font-bold">
                        {item.quantity} {item.unit}
                      </td>
                      <td className="p-3.5">
                        <Badge
                          variant="secondary"
                          className={cn(
                            item.condition === "Baik"
                              ? "border-success/20 bg-success/10 text-success"
                              : item.condition === "Perlu Perbaikan"
                                ? "border-warning/30 bg-warning/15 text-gold-foreground"
                                : "border-destructive/20 bg-destructive/10 text-destructive",
                          )}
                        >
                          {item.condition}
                        </Badge>
                      </td>
                      <td className="p-3.5 text-muted-foreground">{item.lastChecked}</td>
                      <td className="p-3.5">{item.pic}</td>
                    </tr>
                  ))}
                  {filteredInventory.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                        Inventaris tidak ditemukan.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="staf">
          <Panel title="Staf Pelatih & Tenaga Pendukung Akademi">
            <p className="mb-4 text-xs text-muted-foreground">
              Verifikasi lisensi kepelatihan, KTA APSSI, dan sertifikasi Perlindungan Anak.
            </p>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {ssbStaffData.map((staff) => (
                <article key={staff.id} className="space-y-3 rounded-lg border bg-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold">{staff.name}</h3>
                      <div className="mt-0.5 text-xs font-medium text-primary">{staff.role}</div>
                    </div>
                    <BadgeCheck className="h-4 w-4 shrink-0 text-success" />
                  </div>
                  <dl className="space-y-2 border-t pt-3 text-xs">
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">Lisensi</dt>
                      <dd className="text-right font-semibold">{staff.license}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">KTA / Registrasi</dt>
                      <dd className="break-all text-right font-mono">{staff.ktaApssi}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">Telepon</dt>
                      <dd className="font-medium">{staff.phone}</dd>
                    </div>
                  </dl>
                  <Badge
                    variant="secondary"
                    className={cn(
                      "border",
                      staff.safeguardingCertified
                        ? "border-success/20 bg-success/10 text-success"
                        : "border-warning/30 bg-warning/15 text-gold-foreground",
                    )}
                  >
                    {staff.safeguardingCertified
                      ? "Tersertifikasi Perlindungan Anak"
                      : "Sertifikasi Perlu Dilengkapi"}
                  </Badge>
                </article>
              ))}
            </div>
          </Panel>
        </TabsContent>
      </Tabs>

      <Dialog open={isUpgradeModalOpen} onOpenChange={setIsUpgradeModalOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Award className="h-5 w-5 text-accent" />
              Permohonan Akreditasi Bintang 3 PSSI
            </DialogTitle>
            <DialogDescription>
              Ajukan penilaian lanjutan untuk peningkatan standar pembinaan dan tata kelola SSB.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2 text-sm">
            <div className="rounded-lg border bg-muted/40 p-3">
              <div className="mb-2 font-semibold">Persyaratan peningkatan akreditasi</div>
              <ul className="list-disc space-y-1 pl-4 text-xs text-muted-foreground">
                <li>Memiliki minimal empat kelompok usia aktif dari KU-10 hingga KU-16.</li>
                <li>Direktur Teknik berkualifikasi minimal Lisensi A AFC atau Diploma Pro.</li>
                <li>Memiliki lapangan latihan standar dan fasilitas pendukung yang layak.</li>
                <li>Seluruh pelatih memiliki KTA APSSI yang masih berlaku.</li>
              </ul>
            </div>
            <p className="text-xs text-muted-foreground">
              Berkas legalitas, rekomendasi Asprov, kurikulum, dan safeguarding akan ditinjau
              verifikator sebelum keputusan akreditasi diterbitkan.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsUpgradeModalOpen(false)}>
              Batal
            </Button>
            <Button onClick={handleRequestUpgrade}>
              <CheckCircle2 />
              Kirim Permohonan Resmi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isAddItemModalOpen} onOpenChange={setIsAddItemModalOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <form onSubmit={handleAddItem}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Package className="h-5 w-5 text-primary" />
                Catat Barang Inventaris
              </DialogTitle>
              <DialogDescription>
                Tambahkan sarana latihan atau peralatan operasional untuk audit inventaris SSB.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <label className="grid gap-1.5 text-sm font-medium">
                Nama Perlengkapan
                <Input
                  required
                  value={newItemName}
                  onChange={(event) => setNewItemName(event.target.value)}
                  placeholder="Contoh: Bola Ukuran 4"
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm font-medium">
                  Kategori
                  <Select
                    value={newItemCategory}
                    onValueChange={(value) => {
                      const category = value as InventoryCategory;
                      setNewItemCategory(category);
                      setNewItemUnit(category === "Bola" ? "buah" : "unit");
                    }}
                  >
                    <SelectTrigger aria-label="Kategori barang">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {inventoryCategories.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  Jumlah
                  <Input
                    required
                    type="number"
                    min="1"
                    step="1"
                    inputMode="numeric"
                    value={newItemQty}
                    onChange={(event) => setNewItemQty(event.target.value)}
                  />
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm font-medium">
                  Satuan
                  <Input
                    required
                    value={newItemUnit}
                    onChange={(event) => setNewItemUnit(event.target.value)}
                    placeholder="buah, set, unit"
                  />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  Penanggung Jawab
                  <Input
                    required
                    value={newItemPic}
                    onChange={(event) => setNewItemPic(event.target.value)}
                    placeholder="Nama staf pengelola"
                  />
                </label>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsAddItemModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit">
                <Plus />
                Simpan Inventaris
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function LegalDocument({
  icon: Icon,
  title,
  detail,
  verified,
  statusLabel,
}: {
  icon: typeof FileCheck;
  title: string;
  detail: string;
  verified: boolean;
  statusLabel: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border p-4">
      <div className="min-w-0 space-y-1">
        <div className="flex items-center gap-2">
          <Icon className={cn("h-4 w-4", verified ? "text-success" : "text-warning")} />
          <span className="text-sm font-semibold">{title}</span>
        </div>
        <p className="text-xs text-muted-foreground">{detail}</p>
      </div>
      <Badge
        variant="secondary"
        className={cn(
          "shrink-0",
          verified
            ? "border-success/20 bg-success/10 text-success"
            : "border-warning/30 bg-warning/15 text-gold-foreground",
        )}
      >
        {verified ? statusLabel : "Perlu Verifikasi"}
      </Badge>
    </div>
  );
}

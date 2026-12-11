import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import {
  Award,
  BadgeCheck,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  FileCheck,
  FileSpreadsheet,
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
  ssbCurriculumsData,
  ssbInventoryData,
  ssbProfileData,
  ssbStaffData,
  ssbTransfersData,
  type SSBAgeGroup,
  type SSBCurriculumItem,
  type SSBInventoryItem,
  type SSBStudentTransfer,
  type SSBLegalProfile,
} from "@/lib/boladid-data";
import { fetchAcademyWorkspaceData, submitAcademyUpgradeRequest, submitStudentTransfer } from "@/lib/data-adapter";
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
  "Bola & Rompi",
  "Peralatan Taktis",
  "Medis & Keselamatan",
];

function AcademyWorkspacePage() {
  const [activeTab, setActiveTab] = useState("legalitas");
  const [profile, setProfile] = useState<SSBLegalProfile>(ssbProfileData);
  const [curriculums, setCurriculums] = useState<SSBCurriculumItem[]>(ssbCurriculumsData);
  const [hasCloudData, setHasCloudData] = useState(false);
  const [ageGroups, setAgeGroups] = useState<SSBAgeGroup[]>(ssbAgeGroupsData);
  const [inventory, setInventory] = useState<SSBInventoryItem[]>(ssbInventoryData);
  const [transfers, setTransfers] = useState<SSBStudentTransfer[]>(ssbTransfersData);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [isAddItemModalOpen, setIsAddItemModalOpen] = useState(false);
  const [selectedCurriculum, setSelectedCurriculum] = useState<SSBCurriculumItem | null>(null);
  const [newTransfer, setNewTransfer] = useState({
    playerName: "",
    footballId: "",
    ageGroup: "KU-14",
    type: "keluar" as "masuk" | "keluar",
    otherClub: "",
    reason: "",
    compensation: "Rp 5.000.000",
  });
  const [newItemName, setNewItemName] = useState("");
  const [newItemCategory, setNewItemCategory] = useState<InventoryCategory>("Bola & Rompi");
  const [newItemQty, setNewItemQty] = useState("10");
  const [newItemUnit, setNewItemUnit] = useState("Buah");
  const [newItemLocation, setNewItemLocation] = useState("Gudang Arcamanik");

  useEffect(() => {
    void fetchAcademyWorkspaceData().then((res) => {
      setProfile(res.profile);
      setCurriculums(res.curriculums);
      setAgeGroups(res.ageGroups);
      setHasCloudData(res.hasCloudData);
    }).catch(() => undefined);
  }, []);

  const totalStudents = ageGroups.reduce((total, group) => total + group.enrolled, 0);
  const totalCapacity = ageGroups.reduce((total, group) => total + group.capacity, 0);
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
    if (!newItemName.trim() || !newItemLocation.trim() || !Number.isInteger(quantity) || quantity < 1) {
      toast.error("Lengkapi nama barang, jumlah, dan penanggung jawab dengan benar.");
      return;
    }
    const item: SSBInventoryItem = {
      id: `INV-${Date.now().toString().slice(-4)}`,
      name: newItemName.trim(),
      category: newItemCategory,
      qty: quantity,
      unit: newItemUnit.trim() || "Unit",
      condition: "Baik",
      location: newItemLocation.trim(),
      lastChecked: "Hari ini",
    };
    setInventory((current) => [item, ...current]);
    setIsAddItemModalOpen(false);
    setNewItemName("");
    setNewItemQty("10");
    setNewItemLocation("Gudang Arcamanik");
    toast.success("Barang inventaris berhasil ditambahkan.");
  };

  const handleCreateTransfer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newTransfer.playerName.trim() || !newTransfer.otherClub.trim()) {
      toast.error("Lengkapi data pemain dan klub tujuan/asal.");
      return;
    }
    try {
      const request = await submitStudentTransfer({
        playerName: newTransfer.playerName.trim(),
        footballId: newTransfer.footballId.trim(),
        ageGroup: newTransfer.ageGroup,
        type: newTransfer.type,
        otherClub: newTransfer.otherClub.trim(),
        compensation: newTransfer.compensation.trim(),
        reason: newTransfer.reason.trim() || "Mutasi pembinaan sepak bola",
      });

      setTransfers((current) => [
        {
          id: request.id,
          playerName: newTransfer.playerName.trim(),
          footballId: newTransfer.footballId.trim() || "BID-3273-TBD",
          ageGroup: newTransfer.ageGroup,
          type: newTransfer.type,
          otherClub: newTransfer.otherClub.trim(),
          date: "Hari ini",
          status: "pending",
          guardianConsent: true,
          compensation: newTransfer.compensation,
          reason: newTransfer.reason.trim() || "Mutasi pembinaan sepak bola",
        },
        ...current,
      ]);

      setIsTransferModalOpen(false);
      setNewTransfer({
        playerName: "",
        footballId: "",
        ageGroup: "KU-14",
        type: "keluar",
        otherClub: "",
        reason: "",
        compensation: "Rp 5.000.000",
      });

      toast.success("Permohonan mutasi berhasil diterbitkan", {
        description: "Menunggu validasi surat rekomendasi dari Asprov PSSI Jawa Barat.",
      });
    } catch (error) {
      toast.error("Pengajuan mutasi belum tersimpan", {
        description: error instanceof Error ? error.message : "Database tidak tersedia.",
      });
    }
  };

  const handleRequestUpgrade = async () => {
    try {
      await submitAcademyUpgradeRequest();
      setIsUpgradeModalOpen(false);
      toast.success("Permohonan Akreditasi Bintang 3 PSSI telah dikirim ke Tim Verifikator Asprov Jawa Barat.");
    } catch (error) {
      toast.error("Pengajuan akreditasi belum tersimpan", { description: error instanceof Error ? error.message : "Database tidak tersedia." });
    }
  };

  const openAddItemDialog = () => {
    setNewItemName("");
    setNewItemCategory("Bola & Rompi");
    setNewItemQty("10");
    setNewItemUnit("Buah");
    setNewItemLocation("Gudang Arcamanik");
    setIsAddItemModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={profile.name}
        subtitle="Akademi Sepak Bola Terakreditasi PSSI · Bandung, Jawa Barat"
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Badge variant={hasCloudData ? "default" : "outline"} className={hasCloudData ? "gap-1.5 bg-emerald-600 px-3 py-1.5 text-white" : "gap-1.5 px-3 py-1.5 text-muted-foreground"}>
              {hasCloudData ? "🟢 Cloud Database Aktif" : "Mode Mock Lokal"}
            </Badge>
            <Badge
              variant="secondary"
              className="gap-1.5 border-warning/30 bg-warning/15 px-3 py-1.5 text-gold-foreground"
            >
              <Award className="h-4 w-4" />
              Akreditasi {profile.badgeLevel} PSSI
            </Badge>
            <Button size="sm" variant="outline" onClick={() => setIsTransferModalOpen(true)} className="gap-1.5">
              <FileSpreadsheet />
              Ajukan Mutasi Siswa
            </Button>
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
          value={`${profile.score}/100`}
          hint="Masa berlaku hingga 31 Des 2027"
        />
        <Stat
          label="Staf & Pelatih"
          value={String(ssbStaffData.length)}
          hint="Data lisensi dan Safeguarding"
        />
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-5">
        <TabsList className="grid h-auto w-full grid-cols-2 sm:grid-cols-5">
          <TabsTrigger value="legalitas" className="gap-2">
            <ShieldCheck className="h-4 w-4" />
            <span>Legalitas & Akreditasi</span>
          </TabsTrigger>
          <TabsTrigger value="kelompok-usia" className="gap-2">
            <Users className="h-4 w-4" />
            <span>Kelompok Usia ({ageGroups.length})</span>
          </TabsTrigger>
          <TabsTrigger value="mutasi" className="gap-2">
            <FileCheck className="h-4 w-4" />
            <span>Mutasi ({transfers.length})</span>
          </TabsTrigger>
          <TabsTrigger value="kurikulum" className="gap-2">
            <BookOpen className="h-4 w-4" />
            <span>Kurikulum Filanesia</span>
          </TabsTrigger>
          <TabsTrigger value="inventaris" className="gap-2">
            <Package className="h-4 w-4" />
            <span>Staf & Sarana</span>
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
                {profile.documents.slice(0, 3).map((document) => (
                  <LegalDocument
                    key={document.name}
                    icon={FileCheck}
                    title={document.name}
                    detail={`Nomor: ${document.number}`}
                    verified={document.status === "verified"}
                    statusLabel="Terverifikasi"
                  />
                ))}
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
                      {profile.safeguardingPact ? "Pakta aktif dan terverifikasi" : "Belum ditandatangani"}
                    </p>
                  </div>
                  <Badge
                    variant={profile.safeguardingPact ? "secondary" : "outline"}
                    className={profile.safeguardingPact
                      ? "shrink-0 border-success/20 bg-success/10 text-success"
                      : "shrink-0 text-muted-foreground"}
                  >
                    {profile.safeguardingPact ? "Dipatuhi" : "Perlu Tindakan"}
                  </Badge>
                </div>
              </div>
            </Panel>

            <Panel title="Indikator Akreditasi Bintang PSSI">
              <div className="mb-4 rounded-lg border bg-muted/30 p-4 text-center">
                <div className="text-3xl font-black text-foreground">
                  {profile.score}
                  <span className="text-lg text-muted-foreground"> / 100</span>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  Indeks Kepatuhan Standar SSB Indonesia
                </div>
                <Progress value={profile.score} className="mt-3 h-2" />
                <div className="mt-2 text-xs text-muted-foreground">
                  Akreditasi masa berlaku 31 Des 2027
                </div>
              </div>
              <div className="space-y-3">
                <div className="text-xs font-semibold uppercase text-muted-foreground">
                  Checklist Kelayakan Filanesia
                </div>
                <ul className="space-y-3">
                  {profile.documents.map((document) => (
                    <li
                      key={document.name}
                      className="flex items-start justify-between gap-3 border-b pb-3 last:border-0 last:pb-0"
                    >
                      <div>
                        <div className="text-sm font-semibold">{document.name}</div>
                        <div className="text-xs text-muted-foreground">Berlaku sampai {document.validUntil}</div>
                      </div>
                      <Badge
                        variant="secondary"
                        className="shrink-0 border-success/20 bg-success/10 text-success"
                      >
                        Terverifikasi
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
              const capacity = Math.round((group.enrolled / group.capacity) * 100);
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
                          {group.enrolled} dari {group.capacity} siswa · {capacity}%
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
                        {group.schedule}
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

        <TabsContent value="mutasi">
          <Panel title="Log Histori & Pengajuan Mutasi Siswa">
            <p className="mb-4 text-xs text-muted-foreground">
              Setiap perpindahan pemain muda wajib menyertakan surat persetujuan wali dan persetujuan Asprov asal.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="pb-3 font-medium">Pemain & ID</th>
                    <th className="pb-3 font-medium">Arah & Kelompok</th>
                    <th className="pb-3 font-medium">Klub Terkait</th>
                    <th className="pb-3 font-medium">Izin Wali</th>
                    <th className="pb-3 text-right font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {transfers.map((transfer) => (
                    <tr key={transfer.id}>
                      <td className="py-3"><div className="font-semibold">{transfer.playerName}</div><div className="font-mono text-xs text-muted-foreground">{transfer.footballId}</div></td>
                      <td className="py-3 text-xs">{transfer.type === "masuk" ? "Masuk" : "Keluar"} · {transfer.ageGroup}</td>
                      <td className="py-3 text-xs font-medium">{transfer.otherClub}</td>
                      <td className="py-3 text-xs text-success">{transfer.guardianConsent ? "Disetujui" : "Menunggu"}</td>
                      <td className="py-3 text-right"><Badge variant="secondary">{transfer.status === "verified" ? "Terverifikasi" : transfer.status === "pending" ? "Menunggu" : "Perlu Perbaikan"}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="kurikulum" className="space-y-6">
          <div className="grid gap-4 lg:grid-cols-2">
            {curriculums.map((curriculum) => (
              <Panel key={curriculum.id} title={curriculum.title}>
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{curriculum.ageCategory}</Badge>
                    <Badge className="bg-success/15 text-success">{curriculum.accreditationLevel}</Badge>
                    {curriculum.approvedByAsprov && <Badge variant="outline">Disetujui Asprov</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground">{curriculum.documentSummary}</p>
                  <dl className="grid grid-cols-3 gap-3 rounded-lg border bg-muted/30 p-3 text-xs">
                    <div><dt className="text-muted-foreground">Durasi</dt><dd className="mt-1 font-bold">{curriculum.durationWeeks} minggu</dd></div>
                    <div><dt className="text-muted-foreground">Sesi</dt><dd className="mt-1 font-bold">{curriculum.sessionsCount} sesi</dd></div>
                    <div><dt className="text-muted-foreground">Fokus</dt><dd className="mt-1 font-bold">{curriculum.focus}</dd></div>
                  </dl>
                  <Button variant="outline" onClick={() => setSelectedCurriculum(curriculum)} className="gap-2">
                    <FileText className="h-4 w-4" /> Lihat Silabus Lengkap (Viewer PDF)
                  </Button>
                </div>
              </Panel>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="inventaris" className="space-y-6">
          <Panel title="Staf Pelatih & Tenaga Pendukung Akademi">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {ssbStaffData.map((staff) => (
                <article key={staff.id} className="space-y-3 rounded-lg border bg-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div><h3 className="text-sm font-bold">{staff.name}</h3><div className="mt-0.5 text-xs font-medium text-primary">{staff.role}</div></div>
                    <BadgeCheck className="h-4 w-4 shrink-0 text-success" />
                  </div>
                  <dl className="space-y-2 border-t pt-3 text-xs">
                    <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Lisensi</dt><dd className="text-right font-semibold">{staff.license}</dd></div>
                    <div className="flex justify-between gap-2"><dt className="text-muted-foreground">KTA APSSI</dt><dd className="break-all text-right font-mono">{staff.ktaNumber}</dd></div>
                    <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Penugasan</dt><dd className="text-right font-medium">{staff.assignedKU}</dd></div>
                  </dl>
                  <Badge variant="secondary" className="border-success/20 bg-success/10 text-success">
                    {staff.safeguardingCertified ? "Safeguarding Tersertifikasi" : "Safeguarding Perlu Dilengkapi"}
                  </Badge>
                </article>
              ))}
            </div>
          </Panel>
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
                        {item.qty} {item.unit}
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
                      <td className="p-3.5">{item.location}</td>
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

      </Tabs>

      <Dialog open={selectedCurriculum !== null} onOpenChange={(open) => !open && setSelectedCurriculum(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedCurriculum?.title}</DialogTitle>
            <DialogDescription>{selectedCurriculum?.documentSummary}</DialogDescription>
          </DialogHeader>
          {selectedCurriculum && (
            <div className="space-y-3">
              {selectedCurriculum.phases.map((phase, index) => (
                <div key={phase.name} className="grid gap-3 rounded-lg border p-4 sm:grid-cols-[56px_1fr_70px]">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 font-bold text-primary">{index + 1}</div>
                  <div><div className="font-semibold">{phase.name}</div><p className="mt-1 text-xs text-muted-foreground">{phase.objective}</p></div>
                  <div className="text-right text-sm font-bold">{phase.minutes} menit</div>
                </div>
              ))}
            </div>
          )}
          <DialogFooter><Button onClick={() => setSelectedCurriculum(null)}>Tutup Viewer Silabus</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isTransferModalOpen} onOpenChange={setIsTransferModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-accent" />
              Penerbitan Berkas Mutasi Siswa
            </DialogTitle>
            <DialogDescription>Ajukan permohonan mutasi resmi ke sistem transfer A-PSSI.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateTransfer} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1.5 text-xs font-semibold">
                Jenis Mutasi
                <Select value={newTransfer.type} onValueChange={(value) => setNewTransfer({ ...newTransfer, type: value as "masuk" | "keluar" })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="keluar">Mutasi Keluar</SelectItem><SelectItem value="masuk">Mutasi Masuk</SelectItem></SelectContent>
                </Select>
              </label>
              <label className="grid gap-1.5 text-xs font-semibold">
                Kelompok Usia
                <Select value={newTransfer.ageGroup} onValueChange={(value) => setNewTransfer({ ...newTransfer, ageGroup: value })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["KU-10", "KU-12", "KU-14", "KU-16"].map((ku) => <SelectItem key={ku} value={ku}>{ku}</SelectItem>)}</SelectContent>
                </Select>
              </label>
            </div>
            <label className="grid gap-1.5 text-xs font-semibold">Nama Lengkap Pemain<Input required value={newTransfer.playerName} onChange={(event) => setNewTransfer({ ...newTransfer, playerName: event.target.value })} placeholder="Contoh: Arkan Maulana" /></label>
            <label className="grid gap-1.5 text-xs font-semibold">Football ID Pemain<Input value={newTransfer.footballId} onChange={(event) => setNewTransfer({ ...newTransfer, footballId: event.target.value })} placeholder="BID-3273-XXXX-2011" /></label>
            <label className="grid gap-1.5 text-xs font-semibold">Klub / Akademi Terkait<Input required value={newTransfer.otherClub} onChange={(event) => setNewTransfer({ ...newTransfer, otherClub: event.target.value })} placeholder="Contoh: Persib Bandung EPA U-14" /></label>
            <label className="grid gap-1.5 text-xs font-semibold">Kompensasi Pembinaan<Input value={newTransfer.compensation} onChange={(event) => setNewTransfer({ ...newTransfer, compensation: event.target.value })} /></label>
            <label className="grid gap-1.5 text-xs font-semibold">Alasan Mutasi<textarea rows={2} value={newTransfer.reason} onChange={(event) => setNewTransfer({ ...newTransfer, reason: event.target.value })} className="rounded-md border bg-background px-3 py-2 text-xs" placeholder="Tuliskan alasan pemindahan pemain..." /></label>
            <DialogFooter><Button type="button" variant="outline" onClick={() => setIsTransferModalOpen(false)}>Batal</Button><Button type="submit"><FileSpreadsheet />Terbitkan Permohonan Mutasi</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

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
                      setNewItemUnit(category === "Bola & Rompi" ? "buah" : "unit");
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
                  Lokasi Penyimpanan
                  <Input
                    required
                    value={newItemLocation}
                    onChange={(event) => setNewItemLocation(event.target.value)}
                    placeholder="Contoh: Gudang Lapangan Rak B"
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

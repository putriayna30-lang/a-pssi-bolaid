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
  LoaderCircle,
  Package,
  Pencil,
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
import { Checkbox } from "@/components/ui/checkbox";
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
  type SSBAgeGroup,
  type SSBCurriculumItem,
  type SSBInventoryItem,
  type SSBStudentTransfer,
  type SSBLegalProfile,
} from "@/lib/boladid-data";
import {
  fetchAcademyWorkspaceData,
  registerAcademyOrganization,
  submitAcademyUpgradeRequest,
  submitStudentTransfer,
  updateAcademyOrganizationProfile,
  type AcademyRegistrationDraft,
  type RegisterAcademyInput,
} from "@/lib/data-adapter";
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

const onboardingAgeCategories = ["KU-10", "KU-12", "KU-14", "KU-16", "KU-18"];

function AcademyOnboardingForm({
  isSubmitting,
  onSubmit,
  draft,
}: {
  isSubmitting: boolean;
  onSubmit: (formData: RegisterAcademyInput) => Promise<void>;
  draft: AcademyRegistrationDraft | null;
}) {
  const [legalName, setLegalName] = useState(draft?.legalName ?? "");
  const [city, setCity] = useState(draft?.city ?? "");
  const [province, setProvince] = useState(draft?.province ?? "");
  const [address, setAddress] = useState("");
  const [ageCategories, setAgeCategories] = useState<string[]>([]);
  const [safeguardingPact, setSafeguardingPact] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (ageCategories.length === 0) {
      toast.error("Pilih minimal satu kelompok usia yang dibina.");
      return;
    }
    if (!safeguardingPact) {
      toast.error("Persetujuan komitmen Filanesia dan perlindungan anak wajib diberikan.");
      return;
    }
    await onSubmit({ legalName, city, province, address, ageCategories, safeguardingPact });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <section className="flex items-start gap-4 rounded-lg border border-primary/20 bg-primary/5 p-5 sm:p-7">
        <div className="grid size-12 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
          <Building2 className="size-6" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-xl font-bold sm:text-2xl">Daftarkan SSB &amp; Akademi Sepak Bola Anda</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Daftarkan identitas lembaga untuk mengelola kelompok usia, kurikulum Filanesia, dan permohonan akreditasi resmi PSSI.
          </p>
        </div>
      </section>

      {draft?.legalName && (
        <div className="rounded-lg border border-accent/30 bg-accent/5 p-4 text-xs leading-relaxed text-muted-foreground">
          <span className="font-semibold text-primary">Informasi:</span> Data nama, kota, dan provinsi di bawah ini telah ditarik otomatis dari akun pendaftaran Anda. Anda dapat mengoreksinya sebelum menyimpan.
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6 rounded-lg border bg-card p-5 sm:p-7">
        <div className="space-y-4">
          <h2 className="text-base font-semibold">Identitas SSB / Akademi</h2>
          <label className="grid gap-1.5 text-sm font-medium">
            Nama Resmi SSB/Akademi
            <Input required maxLength={200} value={legalName} onChange={(event) => setLegalName(event.target.value)} placeholder="SSB Tunas Harapan Nusantara" />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-medium">
              Kota/Kabupaten
              <Input required value={city} onChange={(event) => setCity(event.target.value)} placeholder="Bandung" />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Provinsi
              <Input required value={province} onChange={(event) => setProvince(event.target.value)} placeholder="Jawa Barat" />
            </label>
          </div>
          <label className="grid gap-1.5 text-sm font-medium">
            Alamat Home Base / Lapangan Latihan
            <textarea
              rows={3}
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              className="rounded-md border bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="Nama lapangan dan alamat lengkap"
            />
          </label>
        </div>

        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold">Kelompok Usia (KU) yang Dibina</legend>
          <div className="flex flex-wrap gap-2">
            {onboardingAgeCategories.map((category) => {
              const selected = ageCategories.includes(category);
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setAgeCategories((current) => selected
                    ? current.filter((item) => item !== category)
                    : [...current, category])}
                  className={cn(
                    "min-h-11 min-w-20 rounded-md border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    selected ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted",
                  )}
                >
                  {category}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">Pilih minimal satu kelompok usia.</p>
        </fieldset>

        <label className="flex cursor-pointer items-start gap-3 rounded-md border p-4 text-sm leading-relaxed">
          <Checkbox checked={safeguardingPact} onCheckedChange={(checked) => setSafeguardingPact(checked === true)} className="mt-0.5" />
          <span>Bersedia mematuhi panduan pembinaan usia dini Filanesia dan perlindungan anak (safeguarding).</span>
        </label>

        <Button type="submit" disabled={isSubmitting} className="min-h-12 w-full gap-2 sm:w-auto">
          {isSubmitting ? <LoaderCircle className="size-4 animate-spin" /> : <Building2 className="size-4" />}
          {isSubmitting ? "Mendaftarkan SSB…" : "Daftarkan SSB Sekarang"}
        </Button>
      </form>
    </div>
  );
}

function AcademyWorkspacePage() {
  const [activeTab, setActiveTab] = useState("legalitas");
  const [profile, setProfile] = useState<SSBLegalProfile | null>(null);
  const [draft, setDraft] = useState<AcademyRegistrationDraft | null>(null);
  const [curriculums, setCurriculums] = useState<SSBCurriculumItem[]>([]);
  const [hasCloudData, setHasCloudData] = useState(false);
  const [ageGroups, setAgeGroups] = useState<SSBAgeGroup[]>([]);
  const [inventory, setInventory] = useState<SSBInventoryItem[]>([]);
  const [transfers, setTransfers] = useState<SSBStudentTransfer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEditOrgModalOpen, setIsEditOrgModalOpen] = useState(false);
  const [isUpdatingOrg, setIsUpdatingOrg] = useState(false);
  const [editLegalName, setEditLegalName] = useState("");
  const [editCity, setEditCity] = useState("");
  const [editProvince, setEditProvince] = useState("");
  const [editAddress, setEditAddress] = useState("");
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
    let active = true;
    void fetchAcademyWorkspaceData()
      .then((res) => {
        if (!active) return;
        setProfile(res.profile);
        setDraft(res.draft);
        setCurriculums(res.curriculums);
        setAgeGroups(res.ageGroups);
        setHasCloudData(res.hasCloudData);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, []);

  const handleRegisterAcademy = async (formData: RegisterAcademyInput) => {
    setIsSubmitting(true);
    try {
      await registerAcademyOrganization(formData);
      toast.success("SSB berhasil didaftarkan!", {
        description: "Ruang kerja telah disiapkan. Dokumen menunggu verifikasi Asprov PSSI.",
      });
      setIsLoading(true);
      const res = await fetchAcademyWorkspaceData();
      setProfile(res.profile);
      setDraft(res.draft);
      setCurriculums(res.curriculums);
      setAgeGroups(res.ageGroups);
      setHasCloudData(res.hasCloudData);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Pendaftaran gagal.");
    } finally {
      setIsSubmitting(false);
      setIsLoading(false);
    }
  };

  const handleUpdateOrganization = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const organizationId = profile?.organizationId ?? profile?.id;
    if (!organizationId) {
      toast.error("ID Organisasi tidak ditemukan.");
      return;
    }

    setIsUpdatingOrg(true);
    try {
      await updateAcademyOrganizationProfile({
        organizationId,
        legalName: editLegalName,
        city: editCity,
        province: editProvince,
        address: editAddress,
      });
      setProfile((current) => current ? {
        ...current,
        name: editLegalName.trim(),
        legalName: editLegalName.trim(),
        city: editCity.trim(),
        province: editProvince.trim(),
        address: editAddress.trim(),
      } : null);
      setIsEditOrgModalOpen(false);
      toast.success("Identitas SSB berhasil diperbarui.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memperbarui profil SSB.");
    } finally {
      setIsUpdatingOrg(false);
    }
  };

  const totalStudents = ageGroups.reduce((total, group) => total + group.enrolled, 0);
  const capacityIsAvailable = ageGroups.length > 0 && ageGroups.every((group) => group.capacity !== null && group.capacity > 0);
  const totalCapacity = capacityIsAvailable ? ageGroups.reduce((total, group) => total + (group.capacity ?? 0), 0) : null;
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
    setIsAddItemModalOpen(false);
    toast.error("Inventaris belum dapat disimpan karena sumber datanya belum tersedia.");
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

  if (isLoading) return <PageHeader title="Memuat ruang kerja akademi…" />;
  if (!profile) return <AcademyOnboardingForm isSubmitting={isSubmitting} onSubmit={handleRegisterAcademy} draft={draft} />;

  const openAddItemDialog = () => {
    toast.info("Pencatatan inventaris belum tersedia untuk organisasi ini.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={profile.name}
        subtitle={`${profile.address || [profile.city, profile.province].filter(Boolean).join(", ") || "Lokasi belum tercatat"} · ${profile.status === "verified" ? "Organisasi terverifikasi" : "Menunggu verifikasi"}`}
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setEditLegalName(profile.name ?? profile.legalName ?? "");
                setEditCity(profile.city ?? "");
                setEditProvince(profile.province ?? "");
                setEditAddress(profile.address ?? "");
                setIsEditOrgModalOpen(true);
              }}
              className="min-h-10 gap-1.5"
            >
              <Pencil className="h-4 w-4" />
              Koreksi Identitas SSB
            </Button>
            <Badge variant={hasCloudData ? "default" : "outline"} className={hasCloudData ? "gap-1.5 bg-emerald-600 px-3 py-1.5 text-white" : "gap-1.5 px-3 py-1.5 text-muted-foreground"}>
              {hasCloudData ? "Organisasi tertaut" : "Data cloud belum tersedia"}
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
          value={capacityIsAvailable ? `${totalStudents} / ${totalCapacity}` : String(totalStudents)}
          hint={capacityIsAvailable ? `${Math.round((totalStudents / (totalCapacity ?? 1)) * 100)}% kapasitas terisi` : "Kapasitas belum tercatat"}
        />
        <Stat
          label="Kelompok Usia"
          value={String(ageGroups.length)}
          hint={ageGroups.map((group) => group.ku).join(", ") || "Belum ada kelompok usia"}
        />
        <Stat
          label="Akreditasi PSSI"
          value={profile.badgeLevel}
          hint={profile.status === "verified" ? "Organisasi terverifikasi" : "Status verifikasi menunggu"}
        />
        <Stat
          label="Staf tercatat"
          value="—"
          hint="Sumber data staf belum tersedia"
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
                {profile.documents.length === 0 && <p className="text-sm text-muted-foreground">Belum ada dokumen hukum yang tercatat untuk organisasi ini.</p>}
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
                      {profile.safeguardingPact === null ? "Status pakta belum tercatat" : profile.safeguardingPact ? "Pakta aktif dan terverifikasi" : "Pakta belum terverifikasi"}
                    </p>
                  </div>
                  <Badge
                    variant={profile.safeguardingPact === true ? "secondary" : "outline"}
                    className={profile.safeguardingPact === true
                      ? "shrink-0 border-success/20 bg-success/10 text-success"
                      : "shrink-0 text-muted-foreground"}
                  >
                    {profile.safeguardingPact === null ? "Belum tercatat" : profile.safeguardingPact ? "Dipatuhi" : "Perlu Tindakan"}
                  </Badge>
                </div>
              </div>
            </Panel>

            <Panel title="Indikator Akreditasi Bintang PSSI">
              <div className="mb-4 rounded-lg border bg-muted/30 p-4 text-center">
                <div className="text-3xl font-black text-foreground">{profile.badgeLevel}</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  Tingkat akreditasi yang tercatat pada organisasi
                </div>
                <div className="mt-2 text-xs text-muted-foreground">
                  Skor audit dan masa berlaku belum tercatat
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
                  {profile.documents.length === 0 && <li className="text-sm text-muted-foreground">Belum ada dokumen kelayakan yang tercatat.</li>}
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
              const capacity = group.capacity && group.capacity > 0
                ? Math.round((group.enrolled / group.capacity) * 100)
                : null;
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
                          {capacity === null ? `${group.enrolled} siswa · kapasitas belum tercatat` : `${group.enrolled} dari ${group.capacity} siswa · ${capacity}%`}
                        </strong>
                      </div>
                      {capacity !== null && <Progress value={capacity} className="h-2" />}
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
                    <div><dt className="text-muted-foreground">Sesi</dt><dd className="mt-1 font-bold">{curriculum.sessionsCount ?? "Belum tercatat"}</dd></div>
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
            <p className="text-sm text-muted-foreground">Data staf dan sertifikasi belum tersedia pada sumber organisasi.</p>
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

      <Dialog open={isEditOrgModalOpen} onOpenChange={setIsEditOrgModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Koreksi Identitas SSB / Akademi</DialogTitle>
            <DialogDescription>
              Perbaiki nama resmi, domisili wilayah, atau alamat home base SSB Anda.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdateOrganization} className="space-y-4 pt-2">
            <label className="grid gap-1.5 text-sm font-medium">
              Nama Resmi SSB / Akademi
              <Input required maxLength={200} value={editLegalName} onChange={(event) => setEditLegalName(event.target.value)} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium">
                Kota / Kabupaten
                <Input required value={editCity} onChange={(event) => setEditCity(event.target.value)} />
              </label>
              <label className="grid gap-1.5 text-sm font-medium">
                Provinsi
                <Input required value={editProvince} onChange={(event) => setEditProvince(event.target.value)} />
              </label>
            </div>
            <label className="grid gap-1.5 text-sm font-medium">
              Alamat Home Base / Lapangan Latihan
              <textarea
                rows={3}
                value={editAddress}
                onChange={(event) => setEditAddress(event.target.value)}
                className="rounded-md border bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
                placeholder="Alamat lengkap lapangan latihan"
              />
            </label>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={() => setIsEditOrgModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isUpdatingOrg} className="min-h-11">
                {isUpdatingOrg ? "Menyimpan Perubahan…" : "Simpan Koreksi"}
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

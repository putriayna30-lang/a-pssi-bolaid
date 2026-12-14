import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Award,
  BadgeCheck,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck,
  FileSpreadsheet,
  FileText,
  LoaderCircle,
  Package,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  ArrowLeftRight,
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
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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
  getVerificationDocumentPreview,
  registerAcademyOrganization,
  submitSSBLegalVerification,
  submitSSBPlayerRegistration,
  createOrganizationAgeGroupTeam,
  linkIndependentPlayerToSSB,
  fetchOpenCompetitions,
  fetchAcademyCompetitionEntries,
  submitAcademyCompetitionEntry,
  withdrawAcademyCompetitionEntry,
  submitAcademyUpgradeRequest,
  submitStudentTransfer,
  submitPlayerMutation,
  recallPlayerLoan,
  fetchLoanOrganizationOptions,
  type LoanOrganizationOption,
  updateAcademyOrganizationProfile,
  type AcademyRegistrationDraft,
  type RegisterAcademyInput,
  type SSBDetailProfileInput,
  type SSBLegalDocumentType,
  type SSBPlayerDocumentType,
  type SSBPlayerRegistrationInput,
  type SSBRegisteredPlayer,
  type SSBVerificationDocument,
  type OpenCompetitionItem,
  type AcademyCompetitionEntry,
} from "@/lib/data-adapter";
import { calculateFilanesiaKU } from "@/lib/player-input";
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

function getPlayerNaturalKU(player: SSBRegisteredPlayer): string {
  const birthDate = player.dateOfBirth || player.birthDate;
  if (birthDate) {
    const calc = calculateFilanesiaKU(birthDate);
    if (calc?.recommendedKU) return calc.recommendedKU;
  }
  return player.ageCategory || "KU-12";
}

const positionLabels: Record<string, string> = {
  GK: "Kiper",
  DF: "Bek",
  MF: "Gelandang",
  FW: "Penyerang",
  Kiper: "Kiper",
  Bek: "Bek",
  Gelandang: "Gelandang",
  Penyerang: "Penyerang",
};

const onboardingAgeCategories = ["KU-10", "KU-12", "KU-14", "KU-16", "KU-18"];

const legalDocumentTypes: Array<{ type: SSBLegalDocumentType; label: string }> = [
  { type: "ahu", label: "SK Kemenkumham" },
  { type: "npwp", label: "NPWP Badan" },
  { type: "field_permit", label: "Izin Lapangan" },
  { type: "safeguarding", label: "Pakta Safeguarding" },
  { type: "asprov_recommendation", label: "Rekomendasi Askab/Askot" },
];

const playerDocumentTypes: Array<{ type: SSBPlayerDocumentType; label: string }> = [
  { type: "birth_certificate", label: "Akta Kelahiran / KIA" },
  { type: "family_card", label: "Kartu Keluarga" },
  { type: "school_record", label: "NISN / Rapor" },
  { type: "official_photo", label: "Pas Foto Resmi" },
];

const legalDocumentNames: Record<string, string> = Object.fromEntries(legalDocumentTypes.map(({ type, label }) => [type, label]));
const playerDocumentNames: Record<string, string> = Object.fromEntries(playerDocumentTypes.map(({ type, label }) => [type, label]));

function formatFileSize(size: number) {
  return size < 1024 * 1024 ? `${Math.max(1, Math.round(size / 1024))} KB` : `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function DocumentUploadField({
  label,
  file,
  onChange,
  disabled = false,
}: {
  label: string;
  file: File | null;
  onChange: (file: File | null) => void;
  disabled?: boolean;
}) {
  return (
    <label className="grid min-w-0 gap-1.5 text-xs font-medium">
      <span>{label}</span>
      <Input
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        disabled={disabled}
        onChange={(event) => onChange(event.target.files?.[0] ?? null)}
        className="h-auto min-h-11 cursor-pointer px-2 py-2 text-xs file:mr-2 file:rounded file:border-0 file:bg-secondary file:px-2 file:py-1 file:text-xs"
      />
      <span className="min-h-4 truncate text-[11px] font-normal text-muted-foreground">
        {file ? `${file.name} · ${formatFileSize(file.size)} · Dipilih ${new Date().toLocaleDateString("id-ID")}` : "PDF, JPG, atau PNG · Maks. 8 MB"}
      </span>
    </label>
  );
}
function legalDetailsFromProfile(profile: SSBLegalProfile | null): Omit<SSBDetailProfileInput, "legalDocuments"> {
  return {
    legalName: profile?.legalName ?? profile?.name ?? "",
    popularName: profile?.popularName ?? "",
    ahuNumber: profile?.ahuNumber ?? "",
    foundationNpwp: profile?.foundationNpwp ?? "",
    asprovAffiliationNumber: profile?.asprovAffiliationNumber ?? "",
    legalRepresentative: profile?.legalRepresentative ?? "",
    contactPhone: profile?.contactPhone ?? "",
    officialEmail: profile?.officialEmail ?? "",
    homebaseAddress: profile?.homebaseAddress ?? profile?.address ?? "",
  };
}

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
  const [activeTab, setActiveTab] = useState("kelompok-usia");
  const [profile, setProfile] = useState<SSBLegalProfile | null>(null);
  const [draft, setDraft] = useState<AcademyRegistrationDraft | null>(null);
  const [curriculums, setCurriculums] = useState<SSBCurriculumItem[]>([]);
  const [hasCloudData, setHasCloudData] = useState(false);
  const [ageGroups, setAgeGroups] = useState<Array<SSBAgeGroup & { players: SSBRegisteredPlayer[] }>>([]);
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
  const [selectedKuFilter, setSelectedKuFilter] = useState("all");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<"all" | "pending" | "verified" | "rejected">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [detailPlayer, setDetailPlayer] = useState<SSBRegisteredPlayer | null>(null);
  const [mutationPlayer, setMutationPlayer] = useState<SSBRegisteredPlayer | null>(null);
  const [loanOrganizationOptions, setLoanOrganizationOptions] = useState<LoanOrganizationOption[]>([]);
  const [mutationForm, setMutationForm] = useState({
    type: "transfer" as "transfer" | "release" | "loan",
    targetOrg: "",
    targetOrgId: "",
    reason: "",
    notes: "",
    loanStartDate: new Date().toISOString().split("T")[0],
    loanEndDate: "",
    loanType: "tournament_period" as "tournament_period" | "seasonal" | "development",
    competitionName: "",
    allowRecall: true,
  });
  const [recallPlayer, setRecallPlayer] = useState<SSBRegisteredPlayer | null>(null);
  const [recallReason, setRecallReason] = useState("");
  const [isSubmittingRecall, setIsSubmittingRecall] = useState(false);
  const [isSubmittingMutation, setIsSubmittingMutation] = useState(false);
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
  const [legalDetails, setLegalDetails] = useState<Omit<SSBDetailProfileInput, "legalDocuments">>(() => legalDetailsFromProfile(null));
  const [legalFiles, setLegalFiles] = useState<Partial<Record<SSBLegalDocumentType, File>>>({});
  const [isSubmittingLegal, setIsSubmittingLegal] = useState(false);
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [isAddTeamOpen, setIsAddTeamOpen] = useState(false);
  const [teamAgeCategory, setTeamAgeCategory] = useState("KU-10");
  const [teamName, setTeamName] = useState("");
  const [isCreatingTeam, setIsCreatingTeam] = useState(false);
  const [isLinkPlayerOpen, setIsLinkPlayerOpen] = useState(false);
  const [linkBid, setLinkBid] = useState("");
  const [linkTeamId, setLinkTeamId] = useState("");
  const [linkJersey, setLinkJersey] = useState<number>(10);
  const [linkPosition, setLinkPosition] = useState("Gelandang");
  const [isLinking, setIsLinking] = useState(false);
  const [openCompetitions, setOpenCompetitions] = useState<OpenCompetitionItem[]>([]);
  const [competitionEntries, setCompetitionEntries] = useState<AcademyCompetitionEntry[]>([]);
  const [isCompetitionDialogOpen, setIsCompetitionDialogOpen] = useState(false);
  const [selectedCompetition, setSelectedCompetition] = useState<OpenCompetitionItem | null>(null);
  const [competitionTeamId, setCompetitionTeamId] = useState("");
  const [isSubmittingCompetition, setIsSubmittingCompetition] = useState(false);
  const [playerRegistrationStep, setPlayerRegistrationStep] = useState(1);
  const [isSubmittingPlayer, setIsSubmittingPlayer] = useState(false);
  const [playerForm, setPlayerForm] = useState<Omit<SSBPlayerRegistrationInput, "documents">>({
    fullName: "",
    nik: "",
    nisn: "",
    birthPlace: "",
    birthDate: "",
    gender: "L",
    position: "Gelandang",
    preferredFoot: "Kanan",
    teamId: "",
    ku: "KU-10",
    jerseyNumber: 1,
  });
  const [playerFiles, setPlayerFiles] = useState<Partial<Record<SSBPlayerDocumentType, File>>>({});
  const calculatedAge = calculateFilanesiaKU(playerForm.birthDate);
  const selectedTeam = ageGroups.find((group) => group.id === playerForm.teamId);
  const kuRank = (ku: string) => ku === "KU-10" ? 0 : ku === "KU-12" ? 1 : ku === "KU-14" ? 2 : ku === "KU-16" ? 3 : ku === "KU-18" ? 4 : -1;
  const isPlayingDown = Boolean(calculatedAge && selectedTeam?.ku &&
    kuRank(selectedTeam.ku) >= 0 && kuRank(selectedTeam.ku) < kuRank(calculatedAge.recommendedKU));
  const missingCalculatedTeam = Boolean(calculatedAge?.isEligibleGrassroots &&
    !ageGroups.some((group) => group.ku === calculatedAge.recommendedKU));
  const [selectedSquad, setSelectedSquad] = useState<(SSBAgeGroup & { players: SSBRegisteredPlayer[] }) | null>(null);
  const [squadPhotoUrls, setSquadPhotoUrls] = useState<Record<string, string>>({});
  const [previewDocument, setPreviewDocument] = useState<{ name: string; url: string; contentType: string } | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.all([
      fetchAcademyWorkspaceData(),
      fetchOpenCompetitions(),
      fetchAcademyCompetitionEntries(),
      fetchLoanOrganizationOptions(),
    ])
      .then(([res, competitions, entries, organizations]) => {
        if (!active) return;
        setProfile(res.profile);
        setLegalDetails(legalDetailsFromProfile(res.profile));
        setDraft(res.draft);
        setCurriculums(res.curriculums);
        setAgeGroups(res.ageGroups);
        setHasCloudData(res.hasCloudData);
        setOpenCompetitions(competitions);
        setCompetitionEntries(entries);
        setLoanOrganizationOptions(organizations.filter((organization) => organization.id !== res.profile?.organizationId && organization.id !== res.profile?.id));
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
      setLegalDetails(legalDetailsFromProfile(res.profile));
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

  const refreshAcademyWorkspace = async () => {
    const [res, competitions, entries] = await Promise.all([
      fetchAcademyWorkspaceData(),
      fetchOpenCompetitions(),
      fetchAcademyCompetitionEntries(),
    ]);
    setProfile(res.profile);
    setLegalDetails(legalDetailsFromProfile(res.profile));
    setDraft(res.draft);
    setCurriculums(res.curriculums);
    setAgeGroups(res.ageGroups);
    setHasCloudData(res.hasCloudData);
    setOpenCompetitions(competitions);
    setCompetitionEntries(entries);
  };

  const allPlayers = ageGroups.flatMap((group) => group.players);
  const kuCategories = ["KU-10", "KU-12", "KU-14", "KU-16", "KU-18"];
  const kuCounts = kuCategories.reduce((acc, ku) => {
    acc[ku] = allPlayers.filter((player) => getPlayerNaturalKU(player) === ku).length;
    return acc;
  }, {} as Record<string, number>);
  const verifiedCount = allPlayers.filter((player) => player.verificationStatus === "verified").length;
  const pendingCount = allPlayers.filter((player) => player.verificationStatus === "pending").length;
  const rejectedCount = allPlayers.filter((player) => player.verificationStatus === "rejected").length;
  const filteredAllPlayers = allPlayers.filter((player) => {
    const query = searchQuery.trim().toLocaleLowerCase("id-ID");
    const playerKu = getPlayerNaturalKU(player);
    const matchesKu = selectedKuFilter === "all" || playerKu === selectedKuFilter;
    const matchesStatus = selectedStatusFilter === "all" || player.verificationStatus === selectedStatusFilter;
    const matchesSearch = !query
      || player.fullName.toLocaleLowerCase("id-ID").includes(query)
      || player.bidNumber.toLocaleLowerCase("id-ID").includes(query);
    return matchesKu && matchesStatus && matchesSearch;
  });

  const openMutationDialog = (player: SSBRegisteredPlayer, type: "transfer" | "release" | "loan" = "transfer") => {
    setMutationPlayer(player);
    setMutationForm({
      type,
      targetOrg: "",
      targetOrgId: "",
      reason: "",
      notes: "",
      loanStartDate: new Date().toISOString().split("T")[0],
      loanEndDate: "",
      loanType: "tournament_period",
      competitionName: "",
      allowRecall: true,
    });
  };

  const handleSubmitMutation = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!mutationPlayer) return;
    if (!mutationForm.reason.trim()) {
      toast.error("Alasan mutasi wajib diisi.");
      return;
    }
    if (mutationForm.type === "loan" && !mutationForm.targetOrgId) {
      toast.error("Organisasi peminjam wajib dipilih.");
      return;
    }
    if (mutationForm.type === "transfer" && !mutationForm.targetOrg.trim()) {
      toast.error("Nama klub atau SSB tujuan wajib diisi.");
      return;
    }
    if (mutationForm.type === "loan" && (!mutationForm.loanStartDate || !mutationForm.loanEndDate)) {
      toast.error("Tanggal mulai dan berakhir peminjaman wajib diisi.");
      return;
    }
    const loanStartDate = mutationForm.loanStartDate ?? "";
    const loanEndDate = mutationForm.loanEndDate ?? "";
    if (mutationForm.type === "loan" && loanEndDate < loanStartDate) {
      toast.error("Tanggal berakhir peminjaman tidak boleh mendahului tanggal mulai.");
      return;
    }
    setIsSubmittingMutation(true);
    try {
      const result = await submitPlayerMutation({
        rosterId: mutationPlayer.id,
        bidNumber: mutationPlayer.bidNumber,
        playerName: mutationPlayer.fullName,
        mutationType: mutationForm.type,
        ...(mutationForm.type !== "release" ? {
          targetOrganizationName: mutationForm.targetOrg,
          ...(mutationForm.type === "loan" ? { targetOrganizationId: mutationForm.targetOrgId } : {}),
        } : {}),
        reason: mutationForm.reason,
        notes: mutationForm.notes,
        ...(mutationForm.type === "loan" ? {
          loanStartDate: mutationForm.loanStartDate,
          loanEndDate: mutationForm.loanEndDate,
          loanType: mutationForm.loanType,
          competitionName: mutationForm.competitionName,
          allowRecall: mutationForm.allowRecall,
        } : {}),
      });
      if (!result.success) throw new Error(result.message);
      toast.success(result.message);
      setMutationPlayer(null);
      await refreshAcademyWorkspace();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Mutasi pemain gagal diproses.");
    } finally {
      setIsSubmittingMutation(false);
    }
  };

  const handleRecallLoan = async () => {
    if (!recallPlayer) return;
    if (!recallReason.trim()) {
      toast.error("Alasan recall wajib diisi.");
      return;
    }
    setIsSubmittingRecall(true);
    try {
      const result = await recallPlayerLoan({
        rosterId: recallPlayer.id,
        bidNumber: recallPlayer.bidNumber,
        playerName: recallPlayer.fullName,
        ...(recallPlayer.loanId ? { loanId: recallPlayer.loanId } : {}),
        reason: recallReason,
      });
      if (!result.success) throw new Error(result.message);
      toast.success(result.message);
      setRecallPlayer(null);
      setRecallReason("");
      await refreshAcademyWorkspace();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Recall pemain gagal diproses.");
    } finally {
      setIsSubmittingRecall(false);
    }
  };

  const openCompetitionRegistration = (competition: OpenCompetitionItem) => {
    const matchedTeam = ageGroups.find((group) => group.ku === competition.ageCategory);
    setSelectedCompetition(competition);
    setCompetitionTeamId(matchedTeam?.id ?? "");
    setIsCompetitionDialogOpen(true);
  };

  const handleSubmitCompetitionEntry = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedCompetition || !competitionTeamId) {
      toast.error("Pilih tim yang sesuai kelompok usia kompetisi.");
      return;
    }
    setIsSubmittingCompetition(true);
    try {
      const result = await submitAcademyCompetitionEntry({
        competitionId: selectedCompetition.id,
        teamId: competitionTeamId,
      });
      await refreshAcademyWorkspace();
      setIsCompetitionDialogOpen(false);
      toast.success("Pendaftaran kompetisi dikirim", {
        description: result.registrationNumber ? `Nomor registrasi ${result.registrationNumber}` : "Menunggu review penyelenggara.",
      });
    } catch (error) {
      toast.error("Pendaftaran kompetisi belum tersimpan", {
        description: error instanceof Error ? error.message : "Database tidak tersedia.",
      });
    } finally {
      setIsSubmittingCompetition(false);
    }
  };

  const handleWithdrawCompetitionEntry = async (entryId: string) => {
    try {
      await withdrawAcademyCompetitionEntry(entryId);
      await refreshAcademyWorkspace();
      toast.success("Pendaftaran kompetisi ditarik.");
    } catch (error) {
      toast.error("Pendaftaran belum dapat ditarik", {
        description: error instanceof Error ? error.message : "Database tidak tersedia.",
      });
    }
  };

  const handleLinkIndependentPlayer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!linkBid.trim() || !linkTeamId) {
      toast.error("Nomor BID dan Kelompok Usia wajib diisi.");
      return;
    }
    if (linkJersey < 1 || linkJersey > 99) {
      toast.error("Nomor punggung harus di antara 1 dan 99.");
      return;
    }
    setIsLinking(true);
    try {
      const result = await linkIndependentPlayerToSSB({
        bidNumber: linkBid,
        teamId: linkTeamId,
        jerseyNumber: linkJersey,
        position: linkPosition,
      });
      toast.success(result.message);
      setIsLinkPlayerOpen(false);
      setLinkBid("");
      setLinkTeamId("");
      setLinkJersey(10);
      setLinkPosition("Gelandang");
      await refreshAcademyWorkspace();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menautkan pemain.");
    } finally {
      setIsLinking(false);
    }
  };

  const handleCreateCalculatedTeam = async () => {
    if (!calculatedAge?.isEligibleGrassroots) return;
    setIsCreatingTeam(true);
    try {
      const team = await createOrganizationAgeGroupTeam({
        ageCategory: calculatedAge.recommendedKU,
      });
      await refreshAcademyWorkspace();
      setPlayerForm((current) => ({
        ...current,
        ku: calculatedAge.recommendedKU,
        teamId: team.id,
      }));
      toast.success(`Tim ${calculatedAge.recommendedKU} berhasil dibuat.`);
    } catch (error) {
      toast.error("Tim kelompok usia belum tersimpan", {
        description: error instanceof Error ? error.message : "Database tidak tersedia.",
      });
    } finally {
      setIsCreatingTeam(false);
    }
  };

  const handleCreateTeam = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsCreatingTeam(true);
    try {
      const name = teamName.trim();
      if (name) {
        await createOrganizationAgeGroupTeam({ ageCategory: teamAgeCategory, name });
      } else {
        await createOrganizationAgeGroupTeam({ ageCategory: teamAgeCategory });
      }
      await refreshAcademyWorkspace();
      setIsAddTeamOpen(false);
      setTeamName("");
      setTeamAgeCategory("KU-10");
      toast.success("Kelompok usia berhasil ditambahkan.");
    } catch (error) {
      toast.error("Kelompok usia belum tersimpan", {
        description: error instanceof Error ? error.message : "Database tidak tersedia.",
      });
    } finally {
      setIsCreatingTeam(false);
    }
  };

  const handleLegalVerificationSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmittingLegal(true);
    try {
      await submitSSBLegalVerification({
        ...legalDetails,
        legalDocuments: legalDocumentTypes.flatMap(({ type }) => legalFiles[type] ? [{ type, file: legalFiles[type]! }] : []),
      });
      await refreshAcademyWorkspace();
      setLegalFiles({});
      toast.success("Pengajuan keabsahan SSB terkirim", { description: "Berkas masuk ke antrean review ASPROV." });
    } catch (error) {
      toast.error("Pengajuan legal belum tersimpan", { description: error instanceof Error ? error.message : "Database tidak tersedia." });
    } finally {
      setIsSubmittingLegal(false);
    }
  };

  const openAddStudentDialog = () => {
    const firstTeam = ageGroups[0];
    setPlayerForm((current) => ({
      ...current,
      teamId: firstTeam?.id ?? "",
      ku: (firstTeam?.ku as SSBPlayerRegistrationInput["ku"] | undefined) ?? "KU-10",
    }));
    setPlayerFiles({});
    setPlayerRegistrationStep(1);
    setIsAddStudentOpen(true);
  };

  const handlePlayerRegistrationSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (playerRegistrationStep === 1) {
      if (!playerForm.fullName.trim() || !/^\d{16}$/.test(playerForm.nik) || !/^\d{10}$/.test(playerForm.nisn) || !playerForm.birthPlace.trim() || !playerForm.birthDate) {
        toast.error("Lengkapi biodata; NIK harus 16 digit dan NISN 10 digit.");
        return;
      }
      setPlayerRegistrationStep(2);
      return;
    }
    if (playerRegistrationStep === 2) {
      if (!playerForm.teamId || playerForm.jerseyNumber < 1 || playerForm.jerseyNumber > 99) {
        toast.error("Pilih kelompok usia dan nomor punggung 1–99.");
        return;
      }
      if (calculatedAge && !calculatedAge.isEligibleGrassroots) {
        toast.error("Pemain melewati batas usia Grassroots dan tidak dapat didaftarkan sebagai pemain SSB.");
        return;
      }
      if (isPlayingDown) {
        toast.error(`Anti playing down: pemain berusia ${calculatedAge?.age} tahun tidak dapat ditempatkan di bawah KU ${calculatedAge?.recommendedKU}.`);
        return;
      }
      setPlayerRegistrationStep(3);
      return;
    }

    setIsSubmittingPlayer(true);
    try {
      const request = await submitSSBPlayerRegistration({
        ...playerForm,
        documents: playerDocumentTypes.flatMap(({ type }) => playerFiles[type] ? [{ type, file: playerFiles[type]! }] : []),
      });
      await refreshAcademyWorkspace();
      setIsAddStudentOpen(false);
      setPlayerForm((current) => ({ ...current, fullName: "", nik: "", nisn: "", birthPlace: "", birthDate: "", jerseyNumber: 1 }));
      setPlayerFiles({});
      toast.success("Pemain didaftarkan", { description: `Football ID ${request.bidNumber} menunggu verifikasi.` });
    } catch (error) {
      toast.error("Pendaftaran pemain belum tersimpan", { description: error instanceof Error ? error.message : "Database tidak tersedia." });
    } finally {
      setIsSubmittingPlayer(false);
    }
  };

  const openSquad = (group: SSBAgeGroup & { players: SSBRegisteredPlayer[] }) => {
    setSelectedSquad(group);
    setSquadPhotoUrls({});
    void Promise.all(group.players.flatMap((player) => player.photoPath ? [
      getVerificationDocumentPreview(player.photoPath)
        .then((url) => [player.id, url] as const)
        .catch(() => null),
    ] : [])).then((photos) => {
      setSquadPhotoUrls(Object.fromEntries(photos.filter((photo): photo is readonly [string, string] => photo !== null)));
    });
  };

  const openDocumentPreview = async (document: SSBVerificationDocument) => {
    setIsLoadingPreview(true);
    try {
      const url = await getVerificationDocumentPreview(document.storagePath);
      setPreviewDocument({ name: document.name, url, contentType: document.contentType });
    } catch (error) {
      toast.error("Pratinjau dokumen tidak tersedia", { description: error instanceof Error ? error.message : "Akses berkas ditolak." });
    } finally {
      setIsLoadingPreview(false);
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
        subtitle={`${profile.address || [profile.city, profile.province].filter(Boolean).join(", ") || "Lokasi belum tercatat"} · ${profile.status === "verified" ? "Terverifikasi Resmi ASPROV" : profile.status === "pending" ? "Menunggu Verifikasi ASPROV" : profile.status === "revision" ? "Perlu Perbaikan" : profile.status === "rejected" ? "Pengajuan Ditolak" : "Belum Terverifikasi"}`}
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
            <Badge variant={hasCloudData ? "default" : "outline"} className={hasCloudData ? "gap-1.5 border-success/20 bg-success/10 px-3 py-1.5 text-success" : "gap-1.5 px-3 py-1.5 text-muted-foreground"}>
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
          label="Total Pemain"
          value={capacityIsAvailable ? `${totalStudents} / ${totalCapacity}` : String(totalStudents)}
          hint={capacityIsAvailable ? `${Math.round((totalStudents / (totalCapacity ?? 1)) * 100)}% kapasitas terisi` : "Kapasitas belum tercatat"}
        />
        <Stat
          label="KU Aktif"
          value={String(ageGroups.length)}
          hint={ageGroups.map((group) => group.ku).join(", ") || "Belum ada kelompok usia"}
        />
        <Stat
          label="Akreditasi PSSI"
          value={profile.badgeLevel}
          hint={profile.status === "verified" ? "Terverifikasi Resmi ASPROV" : profile.status === "pending" ? "Menunggu Verifikasi ASPROV" : profile.status === "revision" ? "Perlu perbaikan dokumen" : "Belum terverifikasi"}
        />
        <Stat
          label="Staf tercatat"
          value="—"
          hint="Sumber data staf belum tersedia"
        />
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-5">
        <div className="min-w-0 max-w-full overflow-x-auto p-1">
          <TabsList className="inline-flex h-auto w-max min-w-full justify-start gap-1 bg-muted/50 p-1">
            <TabsTrigger value="kelompok-usia" className="min-h-[48px] shrink-0 whitespace-nowrap gap-2 px-3 py-2.5 text-xs sm:text-sm">
              <Users className="h-4 w-4 shrink-0" />
              <span>Skuad & Kelompok Usia ({ageGroups.length})</span>
            </TabsTrigger>
            <TabsTrigger value="legalitas" className="min-h-[48px] shrink-0 whitespace-nowrap gap-2 px-3 py-2.5 text-xs sm:text-sm">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Legalitas & Akreditasi</span>
            </TabsTrigger>
            <TabsTrigger value="mutasi" className="min-h-[48px] shrink-0 whitespace-nowrap gap-2 px-3 py-2.5 text-xs sm:text-sm">
              <FileCheck className="h-4 w-4 shrink-0" />
              <span>Mutasi ({transfers.length})</span>
            </TabsTrigger>
            <TabsTrigger value="kompetisi" className="min-h-[48px] shrink-0 whitespace-nowrap gap-2 px-3 py-2.5 text-xs sm:text-sm">
              <Trophy className="h-4 w-4 shrink-0" />
              <span>Turnamen & Kompetisi ({competitionEntries.length})</span>
            </TabsTrigger>
            <TabsTrigger value="kurikulum" className="min-h-[48px] shrink-0 whitespace-nowrap gap-2 px-3 py-2.5 text-xs sm:text-sm">
              <BookOpen className="h-4 w-4 shrink-0" />
              <span>Kurikulum Filanesia</span>
            </TabsTrigger>
            <TabsTrigger value="inventaris" className="min-h-[48px] shrink-0 whitespace-nowrap gap-2 px-3 py-2.5 text-xs sm:text-sm">
              <Package className="h-4 w-4 shrink-0" />
              <span>Staf & Sarana</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="legalitas">
          <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
            <Panel title="Detail Legalitas & Pengajuan ASPROV">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b pb-4">
                <div>
                  <div className="text-xs font-medium text-muted-foreground">Status keabsahan lembaga</div>
                  <div className="mt-1 font-semibold">{profile.status === "verified" ? "Terverifikasi Resmi ASPROV" : profile.status === "pending" ? "Menunggu Verifikasi ASPROV" : profile.status === "revision" ? "Perlu Perbaikan" : profile.status === "rejected" ? "Pengajuan Ditolak" : "Belum Terverifikasi"}</div>
                </div>
                <Badge variant={profile.status === "verified" ? "default" : "secondary"}>{profile.status === "verified" ? "Resmi" : profile.status === "pending" ? "Menunggu" : profile.status === "revision" ? "Revisi" : profile.status === "rejected" ? "Ditolak" : "Belum diajukan"}</Badge>
              </div>
              <form onSubmit={handleLegalVerificationSubmit} className="space-y-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1.5 text-xs font-medium">Nama Resmi SSB<Input required value={legalDetails.legalName} onChange={(event) => setLegalDetails((current) => ({ ...current, legalName: event.target.value }))} /></label>
                  <label className="grid gap-1.5 text-xs font-medium">Nama Populer<Input required value={legalDetails.popularName} onChange={(event) => setLegalDetails((current) => ({ ...current, popularName: event.target.value }))} /></label>
                  <label className="grid gap-1.5 text-xs font-medium">Nomor SK Kemenkumham<Input required value={legalDetails.ahuNumber} onChange={(event) => setLegalDetails((current) => ({ ...current, ahuNumber: event.target.value }))} /></label>
                  <label className="grid gap-1.5 text-xs font-medium">NPWP Yayasan / Badan<Input required value={legalDetails.foundationNpwp} onChange={(event) => setLegalDetails((current) => ({ ...current, foundationNpwp: event.target.value }))} /></label>
                  <label className="grid gap-1.5 text-xs font-medium">Nomor Afiliasi Asprov<Input required value={legalDetails.asprovAffiliationNumber} onChange={(event) => setLegalDetails((current) => ({ ...current, asprovAffiliationNumber: event.target.value }))} /></label>
                  <label className="grid gap-1.5 text-xs font-medium">Ketua / Penanggung Jawab<Input required value={legalDetails.legalRepresentative} onChange={(event) => setLegalDetails((current) => ({ ...current, legalRepresentative: event.target.value }))} /></label>
                  <label className="grid gap-1.5 text-xs font-medium">Telepon / WhatsApp<Input required type="tel" value={legalDetails.contactPhone} onChange={(event) => setLegalDetails((current) => ({ ...current, contactPhone: event.target.value }))} /></label>
                  <label className="grid gap-1.5 text-xs font-medium">Email Resmi<Input required type="email" value={legalDetails.officialEmail} onChange={(event) => setLegalDetails((current) => ({ ...current, officialEmail: event.target.value }))} /></label>
                  <label className="grid gap-1.5 text-xs font-medium sm:col-span-2">Homebase / Alamat Lapangan<textarea required rows={2} value={legalDetails.homebaseAddress} onChange={(event) => setLegalDetails((current) => ({ ...current, homebaseAddress: event.target.value }))} className="rounded-md border bg-background px-3 py-2 text-sm font-normal" /></label>
                </div>
                <div>
                  <h3 className="mb-3 text-sm font-semibold">Dokumen keabsahan lembaga</h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {legalDocumentTypes.map(({ type, label }) => <DocumentUploadField key={type} label={label} file={legalFiles[type] ?? null} disabled={isSubmittingLegal} onChange={(file) => setLegalFiles((current) => ({ ...current, [type]: file ?? undefined }))} />)}
                  </div>
                </div>
                {profile.uploadedDocuments && profile.uploadedDocuments.length > 0 && <div className="space-y-2 border-t pt-4"><h3 className="text-sm font-semibold">Berkas tersimpan</h3>{profile.uploadedDocuments.map((document) => <div key={document.storagePath} className="flex flex-wrap items-center justify-between gap-2 text-xs"><span className="min-w-0 truncate">{legalDocumentNames[document.type] ?? document.name} · {document.name} · {formatFileSize(document.size)} · {new Date(document.uploadedAt).toLocaleDateString("id-ID")}</span><Button type="button" size="sm" variant="outline" disabled={isLoadingPreview} onClick={() => void openDocumentPreview(document)}><FileText className="mr-1 h-3.5 w-3.5" />Lihat</Button></div>)}</div>}
                <div className="flex justify-end border-t pt-4"><Button type="submit" disabled={isSubmittingLegal} className="min-h-11 gap-2">{isSubmittingLegal ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}{isSubmittingLegal ? "Mengirim Pengajuan…" : "Ajukan Verifikasi ke ASPROV"}</Button></div>
              </form>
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
                        {document.status === "verified" ? "Terverifikasi" : document.status === "revision" ? "Perlu revisi" : document.status === "rejected" ? "Ditolak" : "Menunggu"}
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
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={openAddStudentDialog} disabled={ageGroups.length === 0}><Plus />Tambah Pemain</Button>
              <Button variant="outline" size="sm" onClick={() => setIsLinkPlayerOpen(true)} disabled={ageGroups.length === 0}><Plus />Tautkan Pemain Mandiri (BID)</Button>
              <Button variant="outline" size="sm" onClick={() => setIsAddTeamOpen(true)}><Plus />Tambah Kelompok Usia</Button>
            </div>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
            {kuCategories.map((ku) => {
              const count = kuCounts[ku] ?? 0;
              const active = selectedKuFilter === ku;
              return (
                <button
                  key={ku}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedKuFilter(active ? "all" : ku)}
                  className={cn("rounded-lg border bg-card p-3 text-left transition-colors", active ? "border-primary bg-primary/10" : "border-border hover:bg-muted/40")}
                >
                  <div className="text-sm font-bold">{ku}</div>
                  <div className="mt-1 text-2xl font-bold">{count}</div>
                  <div className="text-[11px] text-muted-foreground">Pemain terdaftar</div>
                  <Badge variant="outline" className="mt-2 text-[10px]">{count < 11 ? "Perlu Penambahan" : "Skuad Terpenuhi"}</Badge>
                </button>
              );
            })}
          </div>

          {selectedKuFilter !== "all" && (
            <div className="mb-3 flex items-center justify-between rounded-lg border border-primary/20 bg-primary/5 px-3 py-2">
              <span className="text-xs text-muted-foreground">Filter aktif: <strong className="text-foreground">{selectedKuFilter}</strong></span>
              <Button variant="ghost" size="sm" onClick={() => setSelectedKuFilter("all")}>Tampilkan Semua</Button>
            </div>
          )}

          <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border bg-card p-3">
              <div className="text-xs text-muted-foreground">Total Siswa</div>
              <div className="mt-1 text-xl font-bold">{allPlayers.length}</div>
              <div className="text-[11px] text-muted-foreground">Terdaftar di SSB</div>
            </div>
            <div className="rounded-lg border border-success/30 bg-success/5 p-3">
              <div className="text-xs font-medium text-success">Terverifikasi Resmi</div>
              <div className="mt-1 text-xl font-bold text-success">{verifiedCount}</div>
              <div className="text-[11px] text-muted-foreground">Football ID aktif</div>
            </div>
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
              <div className="text-xs font-medium text-amber-600 dark:text-amber-400">Masih Diajukan</div>
              <div className="mt-1 text-xl font-bold text-amber-600 dark:text-amber-400">{pendingCount}</div>
              <div className="text-[11px] text-muted-foreground">Antrean ASPROV</div>
            </div>
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
              <div className="text-xs font-medium text-destructive">Perlu Perbaikan / Ditolak</div>
              <div className="mt-1 text-xl font-bold text-destructive">{rejectedCount}</div>
              <div className="text-[11px] text-muted-foreground">Cek catatan peninjau</div>
            </div>
          </div>

          <Panel title="Tabel Pemain Terpadu" action={
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <Input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Cari nama atau BID" className="h-9 pl-8 text-xs" />
              </div>
              <Select value={selectedKuFilter} onValueChange={setSelectedKuFilter}>
                <SelectTrigger className="h-9 w-28 text-xs"><SelectValue placeholder="Semua KU" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua KU</SelectItem>
                  {kuCategories.map((ku) => <SelectItem key={ku} value={ku}>{ku}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={selectedStatusFilter} onValueChange={(value) => setSelectedStatusFilter(value as "all" | "pending" | "verified" | "rejected")}>
                <SelectTrigger className="h-9 w-36 text-xs"><SelectValue placeholder="Semua Status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Status</SelectItem>
                  <SelectItem value="pending">Masih Diajukan</SelectItem>
                  <SelectItem value="verified">Terverifikasi</SelectItem>
                  <SelectItem value="rejected">Ditolak / Revisi</SelectItem>
                </SelectContent>
              </Select>
            </div>
          }>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>No Paspor (BID)</TableHead>
                  <TableHead>Nama & Usia</TableHead>
                  <TableHead>Posisi & Nomor</TableHead>
                  <TableHead>KU</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAllPlayers.map((player) => (
                  <TableRow key={player.id}>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Badge variant="outline" className="font-mono">{player.bidNumber}</Badge>
                        {player.verificationStatus === "verified" && <BadgeCheck className="h-4 w-4 text-success" />}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold">{player.fullName}</div>
                      <div className="text-xs text-muted-foreground">{player.age} th · {player.birthDate || "Tanggal lahir belum tercatat"}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{positionLabels[player.position as keyof typeof positionLabels] ?? player.position}</Badge>
                      <span className="ml-2 font-mono text-xs">#{player.jerseyNumber}</span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-semibold">
                        {getPlayerNaturalKU(player)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {player.rosterLoanStatus === "loaned_out" && (
                        <Badge variant="outline" className="mb-1 mr-1 border-blue-500/40 bg-blue-500/10 text-blue-600">Dipinjamkan</Badge>
                      )}
                      {player.verificationStatus === "verified" ? (
                        <Badge variant="secondary" className="gap-1 border-success/30 bg-success/10 text-[11px] font-medium text-success">
                          <CheckCircle2 className="h-3 w-3" />Terverifikasi
                        </Badge>
                      ) : player.verificationStatus === "rejected" ? (
                        <Badge variant="destructive" className="gap-1 text-[11px] font-medium">
                          <AlertCircle className="h-3 w-3" />Ditolak / Revisi
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="gap-1 border-amber-500/40 bg-amber-500/10 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                          <Clock className="h-3 w-3" />Masih Diajukan
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={() => setDetailPlayer(player)}>Lihat Detail</Button>
                        {player.rosterLoanStatus === "loaned_out" ? (
                          <Button variant="outline" size="sm" onClick={() => { setRecallPlayer(player); setRecallReason(""); }}>Tarik (Recall)</Button>
                        ) : (
                          <>
                            <Button size="sm" onClick={() => openMutationDialog(player, "loan")} className="gap-1.5"><ArrowLeftRight className="h-3.5 w-3.5" />Pinjamkan</Button>
                            <Button variant="outline" size="sm" onClick={() => openMutationDialog(player)}>Mutasi</Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredAllPlayers.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="h-24 text-center text-muted-foreground">Tidak ada pemain sesuai pencarian atau KU.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </Panel>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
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
                        onClick={() => openSquad(group)}
                      >
                        Lihat Skuad ({group.players.length})
                      </Button>
                    </div>
                  </div>
                </Panel>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="kompetisi" className="space-y-6">
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Turnamen yang Menerima Pendaftaran">
              {openCompetitions.length === 0 ? (
                <p className="py-4 text-sm text-muted-foreground">Belum ada turnamen yang membuka pendaftaran.</p>
              ) : (
                <div className="divide-y">
                  {openCompetitions.map((competition) => {
                    const matchingTeam = ageGroups.find((group) => group.ku === competition.ageCategory);
                    const existingEntry = competitionEntries.find((entry) => entry.competitionId === competition.id);
                    return (
                      <div key={competition.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <div className="font-semibold">{competition.name}</div>
                          <div className="text-xs text-muted-foreground">{competition.organizerName} · {competition.ageCategory} · {competition.primaryVenue || "Venue belum tercatat"}</div>
                          <div className="mt-1 text-xs text-muted-foreground">{competition.startDate}–{competition.endDate} · Biaya Rp {competition.registrationFee.toLocaleString("id-ID")}</div>
                        </div>
                        {existingEntry ? (
                          <Badge variant="outline">{existingEntry.status}</Badge>
                        ) : (
                          <Button size="sm" disabled={!matchingTeam} onClick={() => openCompetitionRegistration(competition)}>Daftarkan Tim</Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </Panel>
            <Panel title="Pendaftaran Tim Saya">
              {competitionEntries.length === 0 ? (
                <p className="py-4 text-sm text-muted-foreground">Belum ada tim SSB yang didaftarkan ke kompetisi.</p>
              ) : (
                <div className="divide-y">
                  {competitionEntries.map((entry) => (
                    <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div>
                        <div className="font-semibold">{entry.teamName} · {entry.ageCategory}</div>
                        <div className="font-mono text-xs text-muted-foreground">{entry.registrationNumber || "Nomor registrasi belum dibuat"}</div>
                        {entry.reviewNotes && <div className="mt-1 text-xs text-destructive">{entry.reviewNotes}</div>}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{entry.status}</Badge>
                        {entry.status !== "withdrawn" && entry.status !== "approved" && (
                          <Button size="sm" variant="outline" onClick={() => void handleWithdrawCompetitionEntry(entry.id)}>Tarik</Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Panel>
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

      <Dialog open={Boolean(detailPlayer)} onOpenChange={(open) => { if (!open) setDetailPlayer(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Profil Pemain</DialogTitle>
            <DialogDescription>Identitas dan riwayat verifikasi Football ID.</DialogDescription>
          </DialogHeader>
          {detailPlayer && (
            <div className="space-y-4">
              {detailPlayer.verificationStatus === "pending" && (
                <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0" />
                  <div><strong>Permohonan Sedang Ditinjau ASPROV:</strong> Berkas identitas (Akta, KK, NISN, Pas Foto) telah dikirimkan ke federasi. Nomor Football ID resmi akan aktif setelah verifikasi disetujui.</div>
                </div>
              )}
              <div className="flex items-center gap-3 rounded-lg border bg-muted/30 p-3">
                <div className="grid size-14 place-items-center rounded-full bg-primary/10 text-lg font-bold text-primary">
                  {detailPlayer.fullName.slice(0, 1)}
                </div>
                <div>
                  <div className="font-semibold">{detailPlayer.fullName}</div>
                  <Badge variant="outline" className="mt-1 font-mono">{detailPlayer.bidNumber}</Badge>
                </div>
              </div>
              <dl className="grid gap-3 rounded-lg border p-3 text-sm sm:grid-cols-2">
                <div><dt className="text-xs text-muted-foreground">NISN</dt><dd>Belum tercatat</dd></div>
                <div><dt className="text-xs text-muted-foreground">NIK</dt><dd>•••• •••• •••• ••••</dd></div>
                <div><dt className="text-xs text-muted-foreground">Tempat, tanggal lahir</dt><dd>{detailPlayer.birthDate || "Belum tercatat"}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Kaki dominan</dt><dd>Belum tercatat</dd></div>
                <div><dt className="text-xs text-muted-foreground">Tinggi / Berat</dt><dd>Belum tercatat</dd></div>
                <div><dt className="text-xs text-muted-foreground">Tim asal</dt><dd>{detailPlayer.teamName}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Kelompok Usia (KU)</dt><dd className="font-semibold">{getPlayerNaturalKU(detailPlayer)}</dd></div>
              </dl>
              <div>
                <div className="mb-2 text-xs font-semibold">Dokumen Pendukung</div>
                {detailPlayer.documents.length ? detailPlayer.documents.map((document) => (
                  <div key={document.storagePath} className="flex items-center justify-between border-b py-2 text-xs">
                    <span>{playerDocumentNames[document.type] ?? document.name}</span>
                    <Badge variant="outline">{document.status}</Badge>
                  </div>
                )) : <p className="text-xs text-muted-foreground">Belum ada dokumen pendukung yang tercatat.</p>}
              </div>
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setDetailPlayer(null)}>Tutup</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(mutationPlayer)} onOpenChange={(open) => { if (!open) setMutationPlayer(null); }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Mutasi Pemain</DialogTitle>
            <DialogDescription>Pelepasan atau perpindahan akan memperbarui status roster dan dicatat pada audit organisasi.</DialogDescription>
          </DialogHeader>
          {mutationPlayer && (
            <form onSubmit={handleSubmitMutation} className="space-y-4">
              <div className="rounded-lg border bg-muted/30 p-3 text-sm">
                <div className="font-semibold">{mutationPlayer.fullName}</div>
                <div className="mt-1 font-mono text-xs text-muted-foreground">{mutationPlayer.bidNumber}</div>
                <div className="mt-1 text-xs text-muted-foreground">Tim asal: {mutationPlayer.teamName}</div>
              </div>
              <div className="space-y-2">
                <Label>Tipe Mutasi</Label>
                <RadioGroup value={mutationForm.type} onValueChange={(value) => setMutationForm((current) => ({ ...current, type: value as "transfer" | "release" | "loan" }))}>
                  <div className="flex items-center space-x-2"><RadioGroupItem value="transfer" id="academy-transfer" /><Label htmlFor="academy-transfer">Transfer Permanen Antar-Klub/SSB</Label></div>
                  <div className="flex items-center space-x-2"><RadioGroupItem value="loan" id="academy-loan" /><Label htmlFor="academy-loan">Peminjaman Pemain Sementara (Player Loan)</Label></div>
                  <div className="flex items-center space-x-2"><RadioGroupItem value="release" id="academy-release" /><Label htmlFor="academy-release">Pelepasan Bebas / Keluar (Free Release)</Label></div>
                </RadioGroup>
              </div>
              {(mutationForm.type === "transfer" || mutationForm.type === "loan") && (
                <div className="grid gap-1.5">
                  <Label>{mutationForm.type === "loan" ? "SSB / Klub Peminjam" : "SSB / Klub Tujuan"}</Label>
                  {mutationForm.type === "loan" ? (
                    <Select value={mutationForm.targetOrgId} onValueChange={(value) => {
                      const selected = loanOrganizationOptions.find((organization) => organization.id === value);
                      setMutationForm((current) => ({ ...current, targetOrgId: value, targetOrg: selected?.name ?? "" }));
                    }}>
                      <SelectTrigger><SelectValue placeholder="Pilih organisasi terverifikasi" /></SelectTrigger>
                      <SelectContent>{loanOrganizationOptions.map((organization) => <SelectItem key={organization.id} value={organization.id}>{organization.name}</SelectItem>)}</SelectContent>
                    </Select>
                  ) : (
                    <Input value={mutationForm.targetOrg} onChange={(event) => setMutationForm((current) => ({ ...current, targetOrg: event.target.value }))} placeholder="Nama organisasi tujuan" required />
                  )}
                </div>
              )}
              {mutationForm.type === "loan" && (
                <div className="space-y-3 rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs">
                  <div className="font-semibold text-primary">Detail Peminjaman Sementara</div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="grid gap-1.5"><Label>Tanggal Mulai</Label><Input type="date" value={mutationForm.loanStartDate} onChange={(event) => setMutationForm((current) => ({ ...current, loanStartDate: event.target.value }))} /></div>
                    <div className="grid gap-1.5"><Label>Tanggal Berakhir</Label><Input type="date" required value={mutationForm.loanEndDate} onChange={(event) => setMutationForm((current) => ({ ...current, loanEndDate: event.target.value }))} /></div>
                  </div>
                  <div className="grid gap-1.5"><Label>Tujuan / Kompetisi Peminjaman</Label><Input value={mutationForm.competitionName} onChange={(event) => setMutationForm((current) => ({ ...current, competitionName: event.target.value }))} placeholder="Contoh: Piala Soeratin U-15 2026" /></div>
                  <div className="grid gap-1.5"><Label>Jenis Peminjaman</Label><Select value={mutationForm.loanType} onValueChange={(value) => setMutationForm((current) => ({ ...current, loanType: value as "tournament_period" | "seasonal" | "development" }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="tournament_period">Masa Turnamen</SelectItem><SelectItem value="seasonal">Musiman</SelectItem><SelectItem value="development">Pengembangan</SelectItem></SelectContent></Select></div>
                  <div className="flex items-center space-x-2 pt-1"><input type="checkbox" id="allow-recall" checked={mutationForm.allowRecall} onChange={(event) => setMutationForm((current) => ({ ...current, allowRecall: event.target.checked }))} className="h-4 w-4 rounded border-border accent-primary" /><Label htmlFor="allow-recall" className="text-xs font-normal">Sertakan Hak Penarikan Kembali (Recall Clause)</Label></div>
                </div>
              )}
              <div className="grid gap-1.5">
                <Label>Alasan Mutasi</Label>
                <Select value={mutationForm.reason} onValueChange={(value) => setMutationForm((current) => ({ ...current, reason: value }))}>
                  <SelectTrigger><SelectValue placeholder="Pilih alasan" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Pindah Domisili">Pindah Domisili</SelectItem>
                    <SelectItem value="Beasiswa EPA">Beasiswa EPA</SelectItem>
                    <SelectItem value="Rekomendasi Pelatih">Rekomendasi Pelatih</SelectItem>
                    <SelectItem value="Permintaan Pemain/Wali">Permintaan Pemain/Wali</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5"><Label>Catatan Tambahan</Label><Input value={mutationForm.notes} onChange={(event) => setMutationForm((current) => ({ ...current, notes: event.target.value }))} placeholder="Catatan opsional" /></div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setMutationPlayer(null)}>Batal</Button>
                <Button type="submit" disabled={isSubmittingMutation}>{isSubmittingMutation ? <LoaderCircle className="mr-1 h-4 w-4 animate-spin" /> : null}{isSubmittingMutation ? "Memproses…" : mutationForm.type === "loan" ? "Ajukan Peminjaman" : "Konfirmasi Mutasi"}</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(recallPlayer)} onOpenChange={(open) => { if (!open) setRecallPlayer(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Konfirmasi Recall Pemain</DialogTitle>
            <DialogDescription>Penarikan akan mengembalikan pemain ke roster utama dan mengubah status pinjaman menjadi recalled.</DialogDescription>
          </DialogHeader>
          {recallPlayer && (
            <div className="space-y-4">
              <div className="rounded-lg border bg-muted/30 p-3 text-sm"><div className="font-semibold">{recallPlayer.fullName}</div><div className="mt-1 font-mono text-xs text-muted-foreground">{recallPlayer.bidNumber}</div></div>
              <div className="grid gap-1.5"><Label>Alasan Recall</Label><Input value={recallReason} onChange={(event) => setRecallReason(event.target.value)} placeholder="Contoh: Masa turnamen selesai lebih cepat" /></div>
              <DialogFooter><Button variant="outline" onClick={() => setRecallPlayer(null)}>Batal</Button><Button onClick={() => void handleRecallLoan()} disabled={isSubmittingRecall}>{isSubmittingRecall ? "Memproses…" : "Konfirmasi Recall"}</Button></DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(selectedSquad)} onOpenChange={(open) => { if (!open) setSelectedSquad(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Skuad {selectedSquad?.ku} · {selectedSquad?.name}</DialogTitle>
            <DialogDescription>{selectedSquad?.players.length ?? 0} pemain aktif terdaftar pada kelompok usia ini.</DialogDescription>
          </DialogHeader>
          {selectedSquad?.players.length ? <ul className="divide-y">
            {selectedSquad.players.map((player) => <li key={player.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full bg-muted">
                {squadPhotoUrls[player.id] ? <img src={squadPhotoUrls[player.id]} alt={`Pas foto ${player.fullName}`} className="h-full w-full object-cover" /> : <div className="grid h-full w-full place-items-center text-sm font-bold text-muted-foreground">{player.fullName.slice(0, 1)}</div>}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{player.fullName}</h3><Badge variant={player.status === "verified" ? "default" : player.status === "pending" ? "secondary" : "destructive"}>{player.status === "verified" ? "Terverifikasi" : player.status === "pending" ? "Menunggu Verifikasi" : player.status === "revision" ? "Perlu Perbaikan" : "Ditolak"}</Badge></div>
                <p className="mt-1 text-xs text-muted-foreground">{player.position ?? "Posisi belum tercatat"} · No. {player.jerseyNumber ?? "—"} · {player.footballId}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {player.documents.map((document) => <Button key={document.storagePath} type="button" size="sm" variant="outline" disabled={isLoadingPreview} onClick={() => void openDocumentPreview(document)}><FileText className="mr-1 h-3.5 w-3.5" />{playerDocumentNames[document.type] ?? document.name}</Button>)}
                </div>
              </div>
            </li>)}
          </ul> : <p className="py-8 text-center text-sm text-muted-foreground">Belum ada pemain aktif pada kelompok usia ini.</p>}
          <DialogFooter><Button variant="outline" onClick={() => setSelectedSquad(null)}>Tutup</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isAddTeamOpen} onOpenChange={setIsAddTeamOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Tambah Kelompok Usia</DialogTitle>
            <DialogDescription>Buat tim pembinaan baru untuk organisasi akademi.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateTeam} className="space-y-4">
            <label className="grid gap-1.5 text-sm font-medium">
              Kategori Usia
              <Select value={teamAgeCategory} onValueChange={setTeamAgeCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["KU-10", "KU-12", "KU-14", "KU-16", "KU-18"].map((category) => (
                    <SelectItem key={category} value={category}>{category}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Nama Tim
              <Input value={teamName} onChange={(event) => setTeamName(event.target.value)} placeholder="Contoh: U-12 Garuda Sakti" />
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsAddTeamOpen(false)}>Batal</Button>
              <Button type="submit" disabled={isCreatingTeam}>
                {isCreatingTeam ? <LoaderCircle className="mr-1 h-4 w-4 animate-spin" /> : null}
                Tambahkan Tim
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isCompetitionDialogOpen} onOpenChange={setIsCompetitionDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Daftarkan Tim ke Kompetisi</DialogTitle>
            <DialogDescription>{selectedCompetition?.name} · {selectedCompetition?.ageCategory}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitCompetitionEntry} className="space-y-4">
            <label className="grid gap-1.5 text-sm font-medium">
              Tim Kelompok Usia
              <Select value={competitionTeamId} onValueChange={setCompetitionTeamId}>
                <SelectTrigger><SelectValue placeholder="Pilih tim" /></SelectTrigger>
                <SelectContent>
                  {ageGroups.filter((group) => group.ku === selectedCompetition?.ageCategory).map((group) => (
                    <SelectItem key={group.id} value={group.id}>{group.name} · {group.ku}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <p className="text-xs text-muted-foreground">Roster aktif akan disnapshot saat pendaftaran dikirim. Perubahan roster setelahnya tidak mengubah peserta yang sudah tercatat.</p>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCompetitionDialogOpen(false)}>Batal</Button>
              <Button type="submit" disabled={isSubmittingCompetition}>{isSubmittingCompetition ? "Mengirim…" : "Kirim Pendaftaran"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isLinkPlayerOpen} onOpenChange={setIsLinkPlayerOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Tautkan Pemain Mandiri (BID)</DialogTitle>
            <DialogDescription>Hubungkan pemain mandiri ber-Football ID ke kelompok usia SSB/Akademi.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleLinkIndependentPlayer} className="space-y-4">
            <label className="grid gap-1.5 text-sm font-medium">
              Nomor BID
              <Input required value={linkBid} onChange={(event) => setLinkBid(event.target.value)} placeholder="BID-3273-0081-2009" />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Kelompok Usia Tujuan
              <Select value={linkTeamId} onValueChange={setLinkTeamId}>
                <SelectTrigger><SelectValue placeholder="Pilih kelompok usia" /></SelectTrigger>
                <SelectContent>{ageGroups.map((group) => <SelectItem key={group.id} value={group.id}>{group.ku} · {group.name}</SelectItem>)}</SelectContent>
              </Select>
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium">
                Nomor Punggung
                <Input required type="number" min={1} max={99} value={linkJersey} onChange={(event) => setLinkJersey(Number(event.target.value))} />
              </label>
              <label className="grid gap-1.5 text-sm font-medium">
                Posisi
                <Select value={linkPosition} onValueChange={setLinkPosition}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Kiper">Kiper</SelectItem>
                    <SelectItem value="Bek">Bek</SelectItem>
                    <SelectItem value="Gelandang">Gelandang</SelectItem>
                    <SelectItem value="Penyerang">Penyerang</SelectItem>
                  </SelectContent>
                </Select>
              </label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsLinkPlayerOpen(false)}>Batal</Button>
              <Button type="submit" disabled={isLinking}>{isLinking ? "Menautkan…" : "Tautkan Pemain"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isAddStudentOpen} onOpenChange={setIsAddStudentOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Tambah Siswa / Pemain SSB</DialogTitle>
            <DialogDescription>Tahap {playerRegistrationStep} dari 3 · {playerRegistrationStep === 1 ? "Biodata siswa" : playerRegistrationStep === 2 ? "Parameter sepak bola" : "Dokumen verifikasi"}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-3 gap-1" aria-label="Tahap pendaftaran">
            {["Biodata", "Sepak Bola", "Dokumen"].map((step, index) => <div key={step} className={`border-b-2 pb-2 text-center text-xs ${playerRegistrationStep === index + 1 ? "border-primary font-semibold text-foreground" : "border-muted text-muted-foreground"}`}>{index + 1}. {step}</div>)}
          </div>
          <form onSubmit={handlePlayerRegistrationSubmit} className="space-y-4">
            {playerRegistrationStep === 1 && <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">Nama Lengkap Sesuai Akta<Input required maxLength={200} value={playerForm.fullName} onChange={(event) => setPlayerForm((current) => ({ ...current, fullName: event.target.value }))} /></label>
              <label className="grid gap-1.5 text-sm font-medium">NIK Siswa<Input required inputMode="numeric" maxLength={16} value={playerForm.nik} onChange={(event) => setPlayerForm((current) => ({ ...current, nik: event.target.value.replace(/\D/g, "").slice(0, 16) }))} /></label>
              <label className="grid gap-1.5 text-sm font-medium">NISN<Input required inputMode="numeric" maxLength={10} value={playerForm.nisn} onChange={(event) => setPlayerForm((current) => ({ ...current, nisn: event.target.value.replace(/\D/g, "").slice(0, 10) }))} /></label>
              <label className="grid gap-1.5 text-sm font-medium">Tempat Lahir<Input required value={playerForm.birthPlace} onChange={(event) => setPlayerForm((current) => ({ ...current, birthPlace: event.target.value }))} /></label>
              <label className="grid gap-1.5 text-sm font-medium">Tanggal Lahir<Input required type="date" value={playerForm.birthDate} onChange={(event) => { const birthDate = event.target.value; const calculated = calculateFilanesiaKU(birthDate); const matchedTeam = calculated?.isEligibleGrassroots ? ageGroups.find((group) => group.ku === calculated.recommendedKU) : undefined; setPlayerForm((current) => ({ ...current, birthDate, ku: calculated?.recommendedKU ?? current.ku, teamId: matchedTeam?.id ?? "" })); }} /></label>
              {calculatedAge && <div className="rounded-md border bg-accent/10 p-2.5 text-xs sm:col-span-2"><div className="font-semibold text-accent-foreground">Otomatis: {calculatedAge.recommendedKU} (Usia {calculatedAge.age} Tahun)</div><div className="text-muted-foreground">{calculatedAge.filanesiaPhase}</div></div>}
              <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">Jenis Kelamin<select value={playerForm.gender} onChange={(event) => setPlayerForm((current) => ({ ...current, gender: event.target.value as "L" | "P" }))} className="min-h-11 rounded-md border bg-background px-3 text-sm"><option value="L">Laki-laki</option><option value="P">Perempuan</option></select></label>
            </div>}
            {playerRegistrationStep === 2 && <div className="grid gap-3 sm:grid-cols-2">
              {missingCalculatedTeam && calculatedAge && <div className="sm:col-span-2"><Button type="button" variant="outline" size="sm" disabled={isCreatingTeam} onClick={() => void handleCreateCalculatedTeam()}><Plus className="mr-1.5 h-3.5 w-3.5" />Buat Tim {calculatedAge.recommendedKU} Sekarang</Button></div>}
              {isPlayingDown && calculatedAge && <p className="text-xs text-destructive sm:col-span-2">Anti playing down: KU pilihan berada di bawah KU rekomendasi {calculatedAge.recommendedKU} untuk usia {calculatedAge.age} tahun.</p>}
              {calculatedAge && !calculatedAge.isEligibleGrassroots && <p className="text-xs text-destructive sm:col-span-2">Pemain melewati batas usia Grassroots SSB (&gt;18 tahun).</p>}
              <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">KU Tujuan<select required value={playerForm.teamId} onChange={(event) => { const selected = ageGroups.find((group) => group.id === event.target.value); setPlayerForm((current) => ({ ...current, teamId: event.target.value, ku: (selected?.ku as SSBPlayerRegistrationInput["ku"] | undefined) ?? current.ku })); }} className="min-h-11 rounded-md border bg-background px-3 text-sm"><option value="">Pilih kelompok usia</option>{ageGroups.map((group) => <option key={group.id} value={group.id}>{group.ku} · {group.name}</option>)}</select></label>
              <label className="grid gap-1.5 text-sm font-medium">Posisi Utama<select value={playerForm.position} onChange={(event) => setPlayerForm((current) => ({ ...current, position: event.target.value as SSBPlayerRegistrationInput["position"] }))} className="min-h-11 rounded-md border bg-background px-3 text-sm"><option>Kiper</option><option>Bek</option><option>Gelandang</option><option>Penyerang</option></select></label>
              <label className="grid gap-1.5 text-sm font-medium">Kaki Dominan<select value={playerForm.preferredFoot} onChange={(event) => setPlayerForm((current) => ({ ...current, preferredFoot: event.target.value as SSBPlayerRegistrationInput["preferredFoot"] }))} className="min-h-11 rounded-md border bg-background px-3 text-sm"><option>Kanan</option><option>Kiri</option><option>Keduanya</option></select></label>
              <label className="grid gap-1.5 text-sm font-medium">Nomor Punggung<Input required type="number" min={1} max={99} value={playerForm.jerseyNumber} onChange={(event) => setPlayerForm((current) => ({ ...current, jerseyNumber: Number(event.target.value) }))} /></label>
            </div>}
            {playerRegistrationStep === 3 && <div className="grid gap-4 sm:grid-cols-2">
              {playerDocumentTypes.map(({ type, label }) => <DocumentUploadField key={type} label={label} file={playerFiles[type] ?? null} disabled={isSubmittingPlayer} onChange={(file) => setPlayerFiles((current) => ({ ...current, [type]: file ?? undefined }))} />)}
              <Badge variant={playerDocumentTypes.filter(({ type }) => Boolean(playerFiles[type])).length === 4 ? "secondary" : "outline"} className="w-fit sm:col-span-2">
                {playerDocumentTypes.filter(({ type }) => Boolean(playerFiles[type])).length}/4 Dokumen Terpilih
              </Badge>
              {playerDocumentTypes.filter(({ type }) => Boolean(playerFiles[type])).length < 4 && <p className="text-xs text-destructive sm:col-span-2">Lengkapi Akta/KIA, Kartu Keluarga, Rapor/NISN, dan Pas Foto sebelum mengirim.</p>}
              <p className="text-xs text-muted-foreground sm:col-span-2">NIK diproses menjadi hash untuk pencocokan identitas. Berkas hanya dapat dibuka oleh akademi dan reviewer berwenang.</p>
            </div>}
            <DialogFooter className="gap-2 sm:justify-between">
              <Button type="button" variant="outline" onClick={() => playerRegistrationStep === 1 ? setIsAddStudentOpen(false) : setPlayerRegistrationStep((step) => step - 1)}>{playerRegistrationStep === 1 ? "Batal" : "Kembali"}</Button>
              <Button type="submit" disabled={isSubmittingPlayer || (playerRegistrationStep === 2 && (ageGroups.length === 0 || isPlayingDown || Boolean(calculatedAge && !calculatedAge.isEligibleGrassroots))) || (playerRegistrationStep === 3 && playerDocumentTypes.filter(({ type }) => Boolean(playerFiles[type])).length < 4)}>{isSubmittingPlayer ? <LoaderCircle className="mr-1 h-4 w-4 animate-spin" /> : null}{playerRegistrationStep < 3 ? "Berikutnya" : isSubmittingPlayer ? "Mengirim…" : "Kirim Pendaftaran"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={previewDocument !== null} onOpenChange={(open) => { if (!open) setPreviewDocument(null); }}>
        <DialogContent className="max-h-[90vh] max-w-4xl">
          <DialogHeader><DialogTitle>{previewDocument?.name ?? "Pratinjau Dokumen"}</DialogTitle><DialogDescription>Pratinjau privat berlaku sementara.</DialogDescription></DialogHeader>
          {previewDocument?.contentType === "application/pdf" ? <iframe title={`Pratinjau ${previewDocument.name}`} src={previewDocument.url} className="h-[65vh] w-full rounded border" /> : previewDocument && <img src={previewDocument.url} alt={previewDocument.name} className="mx-auto max-h-[65vh] max-w-full object-contain" />}
          <DialogFooter><Button variant="outline" onClick={() => setPreviewDocument(null)}>Tutup</Button></DialogFooter>
        </DialogContent>
      </Dialog>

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


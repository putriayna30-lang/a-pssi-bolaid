import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowRightLeft,
  Building2,
  CheckCircle2,
  Clock,
  FileCheck2,
  Medal,
  PlusCircle,
  Search,
  ShieldCheck,
  Trophy,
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
  clubProfile,
  epaSquad,
  initialClubTransfers,
  type ClubTransferRecord,
  type ClubPlayer,
  type EPACategory,
} from "@/lib/boladid-data";
import { fetchClubWorkspaceData, submitClubTransfer } from "@/lib/data-adapter";
import { cn } from "@/lib/utils";

const meta = "Manajemen skuad Elite Pro Academy, kepatuhan homegrown, dan mutasi pemain dari SSB.";

export const Route = createFileRoute("/app/club")({
  head: () => ({
    meta: [
      { title: "Pusat Klub & Elite Pro Academy | BoladID" },
      { name: "description", content: meta },
      { property: "og:title", content: "Pusat Klub & Elite Pro Academy | BoladID" },
      { property: "og:description", content: meta },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ClubWorkspacePage,
});

const categoryFilters: Array<{ value: "ALL" | EPACategory; label: string }> = [
  { value: "ALL", label: "Semua" },
  { value: "U-16", label: "U-16" },
  { value: "U-18", label: "U-18" },
  { value: "U-20", label: "U-20" },
];

const positionLabels = { GK: "Kiper", DF: "Bek", MF: "Gelandang", FW: "Penyerang" };

function formatIDR(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function ClubWorkspacePage() {
  const [profile, setProfile] = useState(clubProfile);
  const [squad, setSquad] = useState<ClubPlayer[]>(epaSquad);
  const [hasCloudData, setHasCloudData] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<"ALL" | EPACategory>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [transfers, setTransfers] = useState<ClubTransferRecord[]>(initialClubTransfers);
  const [isTransferDialogOpen, setIsTransferDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    footballId: "",
    playerName: "",
    category: "U-16" as EPACategory,
    fromSsb: "",
    suratKeluarNo: "",
    compensation: "15000000",
  });

  useEffect(() => {
    void fetchClubWorkspaceData().then((res) => {
      setProfile(res.profile);
      setSquad(res.squad);
      setHasCloudData(res.hasCloudData);
    });
  }, []);

  const filteredSquad = squad.filter((player) => {
    const matchesCategory = selectedCategory === "ALL" || player.category === selectedCategory;
    const query = searchQuery.trim().toLocaleLowerCase("id-ID");
    const matchesSearch =
      !query ||
      player.name.toLocaleLowerCase("id-ID").includes(query) ||
      player.footballId.toLocaleLowerCase("id-ID").includes(query) ||
      player.originSsb.toLocaleLowerCase("id-ID").includes(query);
    return matchesCategory && matchesSearch;
  });

  const resetForm = () => {
    setFormData({
      footballId: "",
      playerName: "",
      category: "U-16",
      fromSsb: "",
      suratKeluarNo: "",
      compensation: "15000000",
    });
  };

  const handleCreateTransfer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const compensation = Number(formData.compensation);
    if (
      !formData.footballId.trim() ||
      !formData.playerName.trim() ||
      !formData.fromSsb.trim() ||
      !formData.suratKeluarNo.trim() ||
      !Number.isFinite(compensation) ||
      compensation < 0
    ) {
      toast.error("Mohon lengkapi data pemain, surat keluar, dan kompensasi yang valid.");
      return;
    }

    try {
      const request = await submitClubTransfer({
        playerName: formData.playerName.trim(),
        footballId: formData.footballId.trim(),
        category: formData.category,
        fromSsb: formData.fromSsb.trim(),
        compensation,
        suratKeluarNo: formData.suratKeluarNo.trim(),
      });

      const newRecord: ClubTransferRecord = {
        id: request.id,
        footballId: formData.footballId.trim(),
        playerName: formData.playerName.trim(),
        category: formData.category,
        fromSsb: formData.fromSsb.trim(),
        toClub: profile.name,
        requestDate: "Hari ini",
        trainingCompensation: compensation,
        status: "pending_apssi",
        suratKeluarNo: formData.suratKeluarNo.trim(),
      };

      setTransfers((current) => [newRecord, ...current]);
      setIsTransferDialogOpen(false);
      resetForm();
      toast.success("Pengajuan mutasi pemain berhasil dikirimkan ke verifikator APSSI & PSSI.", {
        description: `Pengajuan untuk ${newRecord.playerName} tercatat di registri transfer klub.`,
      });
    } catch (error) {
      toast.error("Pengajuan transfer belum tersimpan", {
        description: error instanceof Error ? error.message : "Database tidak tersedia.",
      });
    }
  };

  const activeTransfers = transfers.filter(
    (transfer) => transfer.status === "pending_apssi",
  ).length;
  const homegrownCount = squad.filter((player) => player.isHomegrown).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={profile.name}
        subtitle={`${profile.nickname} · ${profile.asprov} · ${profile.licenseGrade} · ${profile.homeGround}`}
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
          <Badge variant={hasCloudData ? "default" : "outline"} className={hasCloudData ? "gap-1.5 bg-emerald-600 px-3 py-1.5 text-white" : "gap-1.5 px-3 py-1.5 text-muted-foreground"}>
            {hasCloudData ? "Cloud EPA Aktif" : "Mode Mock Lokal"}
          </Badge>
          <Button
            onClick={() => setIsTransferDialogOpen(true)}
            className="bg-primary text-primary-foreground"
          >
            <PlusCircle />
            Ajukan Mutasi Pemain Masuk
          </Button>
          </div>
        }
      />

      <Dialog
        open={isTransferDialogOpen}
        onOpenChange={(open) => {
          setIsTransferDialogOpen(open);
          if (!open) resetForm();
        }}
      >
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
          <form onSubmit={handleCreateTransfer}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ArrowRightLeft className="h-5 w-5 text-primary" />
                Pengajuan Mutasi Pemain Masuk
              </DialogTitle>
              <DialogDescription>
                Lengkapi Football ID dan surat pelepasan resmi dari SSB pembina untuk memulai
                verifikasi mutasi.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-xs font-semibold uppercase text-muted-foreground">
                  Football ID Pemain
                  <Input
                    required
                    value={formData.footballId}
                    onChange={(event) =>
                      setFormData((current) => ({ ...current, footballId: event.target.value }))
                    }
                    placeholder="BID-3204-1120-2008"
                    className="font-mono text-sm normal-case text-foreground"
                  />
                </label>
                <label className="grid gap-1.5 text-xs font-semibold uppercase text-muted-foreground">
                  Kategori Usia EPA
                  <Select
                    value={formData.category}
                    onValueChange={(value) =>
                      setFormData((current) => ({ ...current, category: value as EPACategory }))
                    }
                  >
                    <SelectTrigger aria-label="Kategori usia EPA">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="U-16">EPA U-16</SelectItem>
                      <SelectItem value="U-18">EPA U-18</SelectItem>
                      <SelectItem value="U-20">EPA U-20</SelectItem>
                    </SelectContent>
                  </Select>
                </label>
              </div>
              <label className="grid gap-1.5 text-xs font-semibold uppercase text-muted-foreground">
                Nama Lengkap Pemain
                <Input
                  required
                  value={formData.playerName}
                  onChange={(event) =>
                    setFormData((current) => ({ ...current, playerName: event.target.value }))
                  }
                  placeholder="Nama calon pemain"
                  className="text-sm normal-case text-foreground"
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-xs font-semibold uppercase text-muted-foreground">
                  SSB Asal Pembina
                  <Input
                    required
                    value={formData.fromSsb}
                    onChange={(event) =>
                      setFormData((current) => ({ ...current, fromSsb: event.target.value }))
                    }
                    placeholder="Contoh: SSB Saswco Bandung"
                    className="text-sm normal-case text-foreground"
                  />
                </label>
                <label className="grid gap-1.5 text-xs font-semibold uppercase text-muted-foreground">
                  Nomor Surat Keluar SSB
                  <Input
                    required
                    value={formData.suratKeluarNo}
                    onChange={(event) =>
                      setFormData((current) => ({ ...current, suratKeluarNo: event.target.value }))
                    }
                    placeholder="SK/SSB/XII/2026/..."
                    className="font-mono text-xs normal-case text-foreground"
                  />
                </label>
              </div>
              <label className="grid gap-1.5 text-xs font-semibold uppercase text-muted-foreground">
                Kompensasi Latihan (Rupiah)
                <Input
                  required
                  type="number"
                  min="0"
                  step="1000"
                  inputMode="numeric"
                  value={formData.compensation}
                  onChange={(event) =>
                    setFormData((current) => ({ ...current, compensation: event.target.value }))
                  }
                  className="font-mono text-sm normal-case text-foreground"
                />
                <span className="font-normal normal-case text-muted-foreground">
                  Nilai kesepakatan kompensasi dicatat untuk proses verifikasi APSSI/PSSI.
                </span>
              </label>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsTransferDialogOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit">Kirim Pengajuan Mutasi</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Total Atlet EPA"
          value={String(profile.totalPlayers)}
          hint="Kelompok U-16, U-18, dan U-20"
        />
        <Stat
          label="Rasio Homegrown"
          value={profile.homegrownRatio}
          hint="Pemain binaan klub dan mitra SSB"
        />
        <Stat
          label="Mutasi Aktif"
          value={String(activeTransfers)}
          hint="Menunggu verifikasi APSSI/PSSI"
        />
        <Stat label="Lisensi Klub" value="Grade A" hint="PSSI Pro Club Licensing 2026" />
      </div>

      <Panel className="border-primary/20 bg-primary/5">
        <div className="grid gap-4 text-sm sm:grid-cols-2">
          <div className="flex items-start gap-3">
            <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div>
              <div className="text-xs font-medium text-muted-foreground">Kepala Akademi</div>
              <div className="font-semibold">{profile.headOfAcademy}</div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <div>
              <div className="text-xs font-medium text-muted-foreground">Markas Latihan</div>
              <div className="font-semibold">{profile.homeGround}</div>
            </div>
          </div>
        </div>
      </Panel>

      <Tabs defaultValue="squad" className="space-y-4">
        <TabsList className="grid h-auto w-full grid-cols-1 sm:grid-cols-3">
          <TabsTrigger value="squad" className="gap-2">
            <Users className="h-4 w-4" />
            Skuad EPA
          </TabsTrigger>
          <TabsTrigger value="transfers" className="gap-2">
            <ArrowRightLeft className="h-4 w-4" />
            Mutasi & Transfer ({transfers.length})
          </TabsTrigger>
          <TabsTrigger value="regulations" className="gap-2">
            <ShieldCheck className="h-4 w-4" />
            Regulasi Homegrown
          </TabsTrigger>
        </TabsList>

        <TabsContent value="squad">
          <Panel
            title="Manajemen Skuad Elite Pro Academy"
            action={
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-full sm:w-56">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    aria-label="Cari skuad EPA"
                    placeholder="Cari nama, ID, atau SSB"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    className="h-9 pl-8 text-xs"
                  />
                </div>
                <div
                  className="flex items-center gap-1 rounded-lg border bg-muted/30 p-1"
                  role="group"
                  aria-label="Filter kelompok usia"
                >
                  {categoryFilters.map((category) => (
                    <button
                      key={category.value}
                      type="button"
                      aria-pressed={selectedCategory === category.value}
                      onClick={() => setSelectedCategory(category.value)}
                      className={cn(
                        "rounded px-2.5 py-1.5 text-xs font-semibold transition-colors",
                        selectedCategory === category.value
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {category.label}
                    </button>
                  ))}
                </div>
              </div>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left text-xs">
                <thead>
                  <tr className="border-b bg-muted/40 text-muted-foreground">
                    <th className="px-3 py-2.5 font-medium">Pemain</th>
                    <th className="px-3 py-2.5 font-medium">Nomor & Posisi</th>
                    <th className="px-3 py-2.5 font-medium">Kategori</th>
                    <th className="px-3 py-2.5 font-medium">SSB Asal Pembina</th>
                    <th className="px-3 py-2.5 font-medium">Status Kontrak</th>
                    <th className="px-3 py-2.5 font-medium">Menit Bermain</th>
                    <th className="px-3 py-2.5 font-medium">Pembinaan</th>
                    <th className="px-3 py-2.5 font-medium">Status Pemain</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredSquad.map((player) => (
                    <tr key={player.id} className="transition-colors hover:bg-muted/30">
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                            {player.name
                              .split(" ")
                              .slice(0, 2)
                              .map((part) => part[0])
                              .join("")}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold text-foreground">{player.name}</div>
                            <div className="font-mono text-[10px] text-muted-foreground">
                              {player.footballId}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span className="font-mono font-bold">#{player.number}</span>
                        <span className="ml-2 text-muted-foreground">
                          {positionLabels[player.position]}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <Badge variant="outline">EPA {player.category}</Badge>
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">{player.originSsb}</td>
                      <td className="px-3 py-3">{player.contractType}</td>
                      <td className="px-3 py-3 font-mono">
                        {player.minutesPlayed}&apos;{" "}
                        <span className="text-[10px] text-muted-foreground">
                          ({player.matchesPlayed} laga)
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <Badge
                          variant={player.isHomegrown ? "secondary" : "outline"}
                          className={
                            player.isHomegrown
                              ? "border-success/20 bg-success/10 text-success"
                              : "text-muted-foreground"
                          }
                        >
                          {player.isHomegrown ? "Homegrown" : "Rekrutan"}
                        </Badge>
                      </td>
                      <td className="px-3 py-3">
                        {player.status === "active" && (
                          <Badge
                            variant="secondary"
                            className="border-success/20 bg-success/10 text-success"
                          >
                            Aktif
                          </Badge>
                        )}
                        {player.status === "injured" && (
                          <Badge
                            variant="secondary"
                            className="border-warning/30 bg-warning/15 text-gold-foreground"
                          >
                            Cedera
                          </Badge>
                        )}
                        {player.status === "called_national_team" && (
                          <Badge
                            variant="secondary"
                            className="border-accent/20 bg-accent/10 text-accent"
                          >
                            <Medal className="mr-1 h-3 w-3" />
                            Dipanggil Timnas
                          </Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredSquad.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-sm text-muted-foreground">
                        Tidak ada pemain yang sesuai dengan pencarian atau kelompok usia.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Data skuad memuat Football ID, asal pembinaan, status kontrak, serta rekam menit
              bermain.
            </p>
          </Panel>
        </TabsContent>

        <TabsContent value="transfers">
          <Panel
            title="Registri Mutasi Masuk dari SSB"
            action={
              <Badge variant="outline" className="font-mono">
                APB-CLB-005
              </Badge>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left text-xs">
                <thead>
                  <tr className="border-b bg-muted/40 text-muted-foreground">
                    <th className="px-3 py-2.5 font-medium">ID Pengajuan</th>
                    <th className="px-3 py-2.5 font-medium">Pemain & Football ID</th>
                    <th className="px-3 py-2.5 font-medium">Kelompok Usia</th>
                    <th className="px-3 py-2.5 font-medium">SSB Asal</th>
                    <th className="px-3 py-2.5 font-medium">Nomor Surat Keluar</th>
                    <th className="px-3 py-2.5 font-medium">Kompensasi Latihan</th>
                    <th className="px-3 py-2.5 font-medium">Verifikasi APSSI/PSSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {transfers.map((transfer) => (
                    <tr key={transfer.id} className="hover:bg-muted/30">
                      <td className="px-3 py-3 font-mono font-semibold text-primary">
                        {transfer.id}
                        <div className="mt-0.5 font-sans text-[10px] font-normal text-muted-foreground">
                          {transfer.requestDate}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-semibold">{transfer.playerName}</div>
                        <div className="font-mono text-[10px] text-muted-foreground">
                          {transfer.footballId}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <Badge variant="outline">{transfer.category}</Badge>
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">{transfer.fromSsb}</td>
                      <td className="px-3 py-3 font-mono text-[10px]">{transfer.suratKeluarNo}</td>
                      <td className="px-3 py-3 font-mono font-medium">
                        {formatIDR(transfer.trainingCompensation)}
                      </td>
                      <td className="px-3 py-3">
                        {transfer.status === "approved" && (
                          <Badge
                            variant="secondary"
                            className="border-success/20 bg-success/10 text-success"
                          >
                            <CheckCircle2 className="mr-1 h-3 w-3" />
                            Disetujui
                          </Badge>
                        )}
                        {transfer.status === "pending_apssi" && (
                          <Badge
                            variant="secondary"
                            className="border-warning/30 bg-warning/15 text-gold-foreground"
                          >
                            <Clock className="mr-1 h-3 w-3" />
                            Menunggu Validasi
                          </Badge>
                        )}
                        {transfer.status === "rejected" && (
                          <Badge variant="destructive">
                            <AlertCircle className="mr-1 h-3 w-3" />
                            Ditolak
                          </Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Kompensasi latihan dan surat pelepasan tercatat sebagai data pengajuan, menunggu
              verifikasi organisasi terkait.
            </p>
          </Panel>
        </TabsContent>

        <TabsContent value="regulations">
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Kepatuhan Kuota Pemain Homegrown">
              <div className="space-y-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
                    <span>Rasio pemain binaan lokal EPA</span>
                    <span className="font-mono text-success">
                      {profile.homegrownRatio} · Target 60%
                    </span>
                  </div>
                  <Progress value={74} className="mt-2 h-2" />
                  <p className="mt-2 text-xs text-muted-foreground">
                    Pemain homegrown memenuhi rasio minimum berdasarkan pemantauan lisensi klub
                    musim berjalan.
                  </p>
                </div>
                <div className="rounded-lg border bg-secondary/30 p-3">
                  <div className="flex items-start gap-2">
                    <Users className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <div className="text-sm font-semibold">
                        Minimal lima pemain binaan lokal di skuad utama
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Daftar contoh saat ini menunjukkan {homegrownCount} pemain homegrown;
                        pemenuhan akhir diverifikasi dari skuad utama terdaftar.
                      </p>
                    </div>
                  </div>
                  <Progress
                    value={Math.min((homegrownCount / 5) * 100, 100)}
                    className="mt-3 h-2"
                  />
                  <div className="mt-1 text-right text-xs font-semibold text-muted-foreground">
                    {homegrownCount} / 5 pemain contoh
                  </div>
                </div>
              </div>
            </Panel>
            <Panel title="Menit Bermain Pemain U-20 di Tim Senior">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-2xl font-bold text-primary">
                    540{" "}
                    <span className="text-sm font-medium text-muted-foreground">/ 450 menit</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Target monitoring pemain muda U-20 pada kompetisi senior.
                  </p>
                </div>
                <Badge variant="secondary" className="border-success/20 bg-success/10 text-success">
                  <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                  Target tercapai
                </Badge>
              </div>
              <Progress value={100} className="mt-4 h-2" />
              <div className="mt-4 rounded-lg border bg-secondary/30 p-3 text-xs text-muted-foreground">
                <div className="flex items-start gap-2">
                  <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <p>
                    Rekap menit bermain adalah simulasi monitoring regulasi. Verifikasi akhir
                    mengacu pada laporan pertandingan resmi.
                  </p>
                </div>
              </div>
            </Panel>
            <Panel title="Lisensi Pelatih Akademi" className="lg:col-span-2">
              <div className="grid gap-3 md:grid-cols-3">
                {[
                  {
                    role: "Direktur Akademi",
                    standard: "Minimal Lisensi A AFC",
                    license: "A AFC · Valid",
                  },
                  {
                    role: "Pelatih EPA U-18 & U-20",
                    standard: "Minimal Lisensi B AFC",
                    license: "B AFC · Valid",
                  },
                  {
                    role: "Pelatih EPA U-16",
                    standard: "Lisensi C AFC/PSSI",
                    license: "C AFC · Valid",
                  },
                ].map((item) => (
                  <div
                    key={item.role}
                    className="flex items-center justify-between gap-3 rounded-lg border p-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold">{item.role}</div>
                      <div className="mt-0.5 text-xs text-muted-foreground">{item.standard}</div>
                    </div>
                    <Badge
                      variant="secondary"
                      className="shrink-0 border-success/20 bg-success/10 text-success"
                    >
                      {item.license}
                    </Badge>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

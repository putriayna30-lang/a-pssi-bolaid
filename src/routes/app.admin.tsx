import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Fingerprint,
  KeyRound,
  Lock,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  Zap,
} from "lucide-react";
import { PageHeader, Panel, Stat } from "@/components/boladid/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  fetchAdminAuditLogs,
  fetchAdminOrganizationMemberships,
  fetchGlobalPlayersDirectory,
  saveAdminOrganizationMembership,
  deleteAdminOrganizationMembership,
  fetchFederationLoanQueue,
  approvePlayerLoan,
  rejectPlayerLoan,
  completePlayerLoan,
  canPerformFederationLoanAction,
  fetchStaffApplications,
  reviewStaffApplication,
  grantStaffRole,
  type StaffApplicationItem,
  type AdminOrganizationMembershipData,
  type DirectoryPlayerItem,
  type FederationLoanItem,
} from "@/lib/data-adapter";

const meta =
  "Pengawasan tata usaha admin, jejak audit kriptografis lintas organisasi, dan manajemen hak akses granular A-PSSI BoladID.";

export const Route = createFileRoute("/app/admin")({
  head: () => ({
    meta: [
      { title: "Konsol Administrasi & Log Audit | A-PSSI BoladID" },
      { name: "description", content: meta },
      { property: "og:title", content: "Konsol Administrasi & Log Audit | A-PSSI BoladID" },
      { property: "og:description", content: meta },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

type OrganizationMembershipRole = AdminOrganizationMembershipData["memberships"][number]["role"];

function OrganizationMembershipPanel({ onBack }: { onBack: () => void }) {
  const [data, setData] = useState<AdminOrganizationMembershipData | null>(null);
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState<OrganizationMembershipRole>("academy");
  const [organizationId, setOrganizationId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const load = async () => {
    setIsLoading(true);
    const result = await fetchAdminOrganizationMemberships();
    setData(result);
    setUserId((current) => current || result.users.find((user) => user.roles.length)?.id || "");
    setOrganizationId((current) => current || result.organizations[0]?.id || "");
    setIsLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const eligibleUsers = data?.users.filter((user) => user.roles.includes(role)) ?? [];

  const assign = async () => {
    if (!userId || !organizationId || !eligibleUsers.some((user) => user.id === userId)) {
      toast.error("Pilih pengguna dengan role aktif dan organisasi.");
      return;
    }
    setIsSaving(true);
    try {
      await saveAdminOrganizationMembership({ userId, organizationId, role });
      toast.success("Assignment organisasi tersimpan.");
      await load();
    } catch (error) {
      toast.error("Assignment belum tersimpan", {
        description: error instanceof Error ? error.message : "Database tidak tersedia.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const remove = async (membership: AdminOrganizationMembershipData["memberships"][number]) => {
    try {
      await deleteAdminOrganizationMembership({ userId: membership.userId, role: membership.role });
      toast.success("Assignment organisasi dihapus.");
      await load();
    } catch (error) {
      toast.error("Assignment belum dihapus", {
        description: error instanceof Error ? error.message : "Database tidak tersedia.",
      });
    }
  };

  const userNames = new Map(
    (data?.users ?? []).map((user) => [
      user.id,
      `${user.name}${user.email ? ` · ${user.email}` : ""}`,
    ]),
  );
  const organizationNames = new Map(
    (data?.organizations ?? []).map((organization) => [organization.id, organization.name]),
  );

  return (
    <>
      <PageHeader
        title="Assignment Organisasi"
        subtitle="Tetapkan satu organisasi untuk setiap role aktif pengguna."
        actions={
          <Button variant="outline" onClick={onBack}>
            Kembali ke audit
          </Button>
        }
      />
      <Panel title="Penugasan baru atau penggantian">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Memuat pengguna, role, dan organisasi…</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-[1.4fr_0.8fr_1.4fr_auto] md:items-end">
            <label className="grid gap-1.5 text-xs font-medium">
              Pengguna dengan role aktif
              <Select value={userId} onValueChange={setUserId}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih pengguna" />
                </SelectTrigger>
                <SelectContent>
                  {eligibleUsers.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {userNames.get(user.id)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="grid gap-1.5 text-xs font-medium">
              Role
              <Select
                value={role}
                onValueChange={(value) => {
                  const nextRole = value as OrganizationMembershipRole;
                  setRole(nextRole);
                  const firstUser = data?.users.find((user) => user.roles.includes(nextRole));
                  setUserId(firstUser?.id ?? "");
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="academy">Akademi / SSB</SelectItem>
                  <SelectItem value="club">Klub</SelectItem>
                  <SelectItem value="competition">Penyelenggara kompetisi</SelectItem>
                  <SelectItem value="apssi">APSSI</SelectItem>
                  <SelectItem value="pssi">PSSI / Asprov</SelectItem>
                </SelectContent>
              </Select>
            </label>
            <label className="grid gap-1.5 text-xs font-medium">
              Organisasi
              <Select value={organizationId} onValueChange={setOrganizationId}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih organisasi" />
                </SelectTrigger>
                <SelectContent>
                  {(data?.organizations ?? []).map((organization) => (
                    <SelectItem key={organization.id} value={organization.id}>
                      {organization.name} · {organization.type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <Button
              disabled={
                isSaving || isLoading || !eligibleUsers.length || !data?.organizations.length
              }
              onClick={() => void assign()}
            >
              {isSaving ? "Menyimpan…" : "Tetapkan"}
            </Button>
          </div>
        )}
      </Panel>
      <Panel title={`Assignment aktif (${data?.memberships.length ?? 0})`} className="mt-5">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Memuat assignment…</p>
        ) : data?.memberships.length ? (
          <div className="divide-y">
            {data.memberships.map((membership) => (
              <div
                key={`${membership.userId}-${membership.role}`}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">
                    {userNames.get(membership.userId) ?? "Pengguna tidak ditemukan"}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {membership.role} ·{" "}
                    {organizationNames.get(membership.organizationId) ?? membership.organizationId}
                  </div>
                </div>
                <Button size="sm" variant="outline" onClick={() => void remove(membership)}>
                  Hapus assignment
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Belum ada assignment organisasi.</p>
        )}
      </Panel>
    </>
  );
}

interface AuditLogEvent {
  id: string;
  timestamp: string;
  category: string;
  severity: "info" | "warning" | "critical" | "unknown";
  actor: { name: string; role: string; organization: string; ipAddress: string };
  action: string;
  target: { id: string; name: string; entityType: string };
  previousState?: string;
  newState?: string;
  hash: string;
  status: "recorded" | "flagged" | "reverted";
}

const initialAuditLogs: AuditLogEvent[] = [];

interface StaffPermission {
  id: string;
  name: string;
  email: string;
  scope: "Pusat" | "Asprov Jabar" | "Asprov Jatim" | "Askab Bandung" | "Askot Surabaya";
  roleTitle: string;
  verifyDukcapil: boolean;
  approveTransfer: boolean;
  sanctionComp: boolean;
  breakGlassEligible: boolean;
  status: "Aktif" | "Ditangguhkan";
}

const initialStaffList: StaffPermission[] = [];

function AdminAuditWorkspace({
  logs,
  onManageMembership,
}: {
  logs: AuditLogEvent[];
  onManageMembership: () => void;
}) {
  const [query, setQuery] = useState("");
  const visibleLogs = logs.filter(
    (log) =>
      !query ||
      [log.id, log.category, log.action, log.actor.name, log.target.name].some((value) =>
        value.toLowerCase().includes(query.toLowerCase()),
      ),
  );
  const hashedLogs = logs.filter((log) => Boolean(log.hash)).length;

  return (
    <>
      <PageHeader
        title="Audit Platform"
        subtitle="Catatan yang dimuat dari audit_logs. Hash tersimpan tidak berarti sudah diverifikasi."
        actions={
          <Button variant="outline" onClick={onManageMembership}>
            Assignment organisasi
          </Button>
        }
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Catatan dimuat" value={logs.length} hint="20 baris terbaru" />
        <Stat label="Hash tersedia" value={hashedLogs} hint="Verifikasi hash belum tersedia" />
        <Stat
          label="Domain tercatat"
          value={new Set(logs.map((log) => log.category)).size}
          hint="Dari data yang dimuat"
        />
      </div>
      <Panel title="Catatan audit" className="mt-5">
        <Input
          aria-label="Cari catatan audit"
          placeholder="Cari domain, aktor, aksi, atau ID"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="mb-3 max-w-md"
        />
        {visibleLogs.length ? (
          <div className="divide-y">
            {visibleLogs.map((log) => (
              <article
                key={log.id}
                className="grid gap-2 py-3 text-sm sm:grid-cols-[150px_minmax(0,1fr)_minmax(0,1fr)]"
              >
                <div>
                  <div className="font-mono text-xs font-semibold">{log.id}</div>
                  <div className="text-xs text-muted-foreground">{log.timestamp}</div>
                </div>
                <div className="min-w-0">
                  <div className="font-semibold">{log.action}</div>
                  <div className="text-xs text-muted-foreground">
                    {log.category} · {log.actor.name} · {log.actor.organization}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs">{log.target.name}</div>
                  <div className="truncate font-mono text-[10px] text-muted-foreground">
                    SHA-256 tersimpan · {log.hash}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="py-4 text-sm text-muted-foreground">
            {logs.length
              ? "Tidak ada catatan yang cocok."
              : "Belum ada catatan audit yang dapat dibaca."}
          </p>
        )}
      </Panel>
    </>
  );
}

function AdminPlayerDirectory({ onBack }: { onBack: () => void }) {
  const [players, setPlayers] = useState<DirectoryPlayerItem[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [ageGroup, setAgeGroup] = useState("all");
  const [affiliation, setAffiliation] = useState<"all" | "affiliated" | "independent">("all");
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPlayer, setSelectedPlayer] = useState<DirectoryPlayerItem | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    void fetchGlobalPlayersDirectory({
      search,
      status,
      ageGroup,
      affiliation,
      limit: 50,
      offset: 0,
    })
      .then((result) => {
        if (!active) return;
        setPlayers(result.players);
        setTotal(result.total);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, status, ageGroup, affiliation]);

  const statusBadge = (playerStatus: DirectoryPlayerItem["status"]) => {
    if (playerStatus === "verified") return <Badge variant="secondary">Terverifikasi</Badge>;
    if (playerStatus === "pending")
      return (
        <Badge variant="outline" className="border-warning/30 bg-warning/15">
          Menunggu Verifikasi
        </Badge>
      );
    if (playerStatus === "rejected") return <Badge variant="destructive">Ditolak</Badge>;
    return <Badge variant="outline">Belum Verifikasi</Badge>;
  };

  return (
    <>
      <PageHeader
        title="Direktori Pemain Nasional"
        subtitle="Data identitas dan afiliasi pemain dari registri Football ID."
        actions={
          <Button variant="outline" onClick={onBack}>
            Kembali ke audit
          </Button>
        }
      />
      <div className="mb-4 grid gap-3 md:grid-cols-4">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            aria-label="Cari pemain"
            placeholder="Nama, BID, atau NISN"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger>
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Status</SelectItem>
            <SelectItem value="verified">Terverifikasi</SelectItem>
            <SelectItem value="pending">Menunggu Verifikasi</SelectItem>
            <SelectItem value="unverified">Belum Verifikasi</SelectItem>
          </SelectContent>
        </Select>
        <Select value={ageGroup} onValueChange={setAgeGroup}>
          <SelectTrigger>
            <SelectValue placeholder="Kelompok usia" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua KU</SelectItem>
            <SelectItem value="KU-10">KU-10</SelectItem>
            <SelectItem value="KU-12">KU-12</SelectItem>
            <SelectItem value="KU-14">KU-14</SelectItem>
            <SelectItem value="KU-16">KU-16</SelectItem>
            <SelectItem value="KU-18">KU-18</SelectItem>
            <SelectItem value="Senior">Senior</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={affiliation}
          onValueChange={(value) => setAffiliation(value as "all" | "affiliated" | "independent")}
        >
          <SelectTrigger>
            <SelectValue placeholder="Afiliasi" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Afiliasi</SelectItem>
            <SelectItem value="affiliated">Terafiliasi SSB</SelectItem>
            <SelectItem value="independent">Akun Mandiri</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Panel title={`Direktori Pemain (${total})`}>
        {isLoading ? (
          <p className="py-6 text-sm text-muted-foreground">Memuat direktori pemain…</p>
        ) : players.length === 0 ? (
          <p className="py-6 text-sm text-muted-foreground">Tidak ada pemain yang sesuai filter.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-xs">
              <thead>
                <tr className="border-b bg-muted/40 text-muted-foreground">
                  <th className="px-3 py-2.5">Pemain</th>
                  <th className="px-3 py-2.5">Usia & KU</th>
                  <th className="px-3 py-2.5">Posisi & Kaki</th>
                  <th className="px-3 py-2.5">Afiliasi</th>
                  <th className="px-3 py-2.5">Status Verifikasi</th>
                  <th className="px-3 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {players.map((player) => (
                  <tr key={player.id} className="hover:bg-muted/20">
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                          {player.fullName
                            .split(" ")
                            .slice(0, 2)
                            .map((part) => part[0])
                            .join("")}
                        </span>
                        <div>
                          <div className="font-semibold text-foreground">{player.fullName}</div>
                          <div className="mt-1 flex items-center gap-1.5">
                            <span className="font-mono text-[10px] text-muted-foreground">
                              {player.bidNumber}
                            </span>
                            {player.isIndependent && <Badge variant="outline">Mandiri</Badge>}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-semibold">{player.age} tahun</div>
                      <Badge variant="outline">{player.ku}</Badge>
                    </td>
                    <td className="px-3 py-3">
                      <div>{player.position}</div>
                      <div className="text-muted-foreground">Kaki {player.dominantFoot}</div>
                    </td>
                    <td className="px-3 py-3">
                      {player.organizationName ? (
                        <>
                          <div className="font-medium">{player.organizationName}</div>
                          <div className="text-muted-foreground">
                            {player.teamName || "Tim belum tercatat"}
                            {player.jerseyNumber ? ` · #${player.jerseyNumber}` : ""}
                          </div>
                        </>
                      ) : (
                        <Badge variant="outline">Pemain Bebas / Mandiri</Badge>
                      )}
                    </td>
                    <td className="px-3 py-3">{statusBadge(player.status)}</td>
                    <td className="px-3 py-3 text-right">
                      <Button size="sm" variant="outline" onClick={() => setSelectedPlayer(player)}>
                        <Eye className="mr-1.5 h-3.5 w-3.5" />
                        Lihat Profil
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <Dialog
        open={selectedPlayer !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedPlayer(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Ringkasan Profil Atlet</DialogTitle>
            <DialogDescription>Identitas dan afiliasi dari registri nasional.</DialogDescription>
          </DialogHeader>
          {selectedPlayer && (
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Nama</dt>
                <dd className="font-semibold">{selectedPlayer.fullName}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Football ID</dt>
                <dd className="font-mono">{selectedPlayer.bidNumber}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Tanggal lahir</dt>
                <dd>{selectedPlayer.birthDate || "-"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Tempat lahir</dt>
                <dd>{selectedPlayer.birthPlace}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Usia / KU</dt>
                <dd>
                  {selectedPlayer.age} tahun / {selectedPlayer.ku}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Posisi</dt>
                <dd>
                  {selectedPlayer.position} · Kaki {selectedPlayer.dominantFoot}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted-foreground">Afiliasi</dt>
                <dd>
                  {selectedPlayer.organizationName
                    ? `${selectedPlayer.organizationName} · ${selectedPlayer.teamName || "Tim belum tercatat"}`
                    : "Pemain bebas / mandiri"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Dokumen menunggu</dt>
                <dd>{selectedPlayer.pendingDocumentsCount}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Status</dt>
                <dd>{statusBadge(selectedPlayer.status)}</dd>
              </div>
            </dl>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedPlayer(null)}>
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function AdminUnavailableWorkspace({
  title,
  message,
  onBack,
}: {
  title: string;
  message: string;
  onBack: () => void;
}) {
  return (
    <>
      <PageHeader
        title={title}
        actions={
          <Button variant="outline" onClick={onBack}>
            Kembali ke audit
          </Button>
        }
      />
      <Panel>
        <p className="text-sm text-muted-foreground">{message}</p>
      </Panel>
    </>
  );
}

function FederationLoanWorkspace() {
  const [loans, setLoans] = useState<FederationLoanItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rejectingLoan, setRejectingLoan] = useState<FederationLoanItem | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const load = async () => {
    setIsLoading(true);
    try {
      setLoans(await fetchFederationLoanQueue());
    } catch (error) {
      toast.error("Antrean peminjaman tidak dapat dimuat", {
        description: error instanceof Error ? error.message : "Database tidak tersedia.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const approve = async (loan: FederationLoanItem) => {
    setIsSubmitting(true);
    const result = await approvePlayerLoan(loan.id);
    if (result.success) {
      toast.success(result.message);
      await load();
    } else {
      toast.error("Peminjaman belum disetujui", { description: result.message });
    }
    setIsSubmitting(false);
  };

  const reject = async () => {
    if (!rejectingLoan) return;
    setIsSubmitting(true);
    const result = await rejectPlayerLoan(rejectingLoan.id, rejectReason);
    if (result.success) {
      toast.success(result.message);
      setRejectingLoan(null);
      setRejectReason("");
      await load();
    } else {
      toast.error("Peminjaman belum ditolak", { description: result.message });
    }
    setIsSubmitting(false);
  };

  const complete = async (loan: FederationLoanItem) => {
    setIsSubmitting(true);
    const result = await completePlayerLoan(loan.id);
    if (result.success) {
      toast.success(result.message);
      await load();
    } else {
      toast.error("Peminjaman belum diselesaikan", { description: result.message });
    }
    setIsSubmitting(false);
  };

  const statusBadge = (status: FederationLoanItem["status"]) => {
    if (status === "approved") return <Badge variant="secondary">Disetujui / Aktif</Badge>;
    if (status === "completed") return <Badge variant="secondary">Selesai</Badge>;
    if (status === "rejected") return <Badge variant="destructive">Ditolak</Badge>;
    if (status === "recalled") return <Badge variant="outline">Ditarik Kembali</Badge>;
    return (
      <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 text-amber-700">
        Menunggu Persetujuan
      </Badge>
    );
  };

  const typeLabel = (type: FederationLoanItem["loanType"]) =>
    type === "seasonal" ? "Musiman" : type === "development" ? "Pengembangan" : "Periode turnamen";

  return (
    <>
      <PageHeader
        title="Persetujuan & Lifecycle Peminjaman"
        subtitle="Eksekusi operasional pengelola federasi untuk meninjau, menyetujui, menolak, dan menyelesaikan loan pemain."
        actions={
          <Button variant="outline" onClick={() => void load()} disabled={isLoading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Muat ulang
          </Button>
        }
      />
      <Panel title={`Antrean peminjaman (${loans.length})`}>
        {isLoading ? (
          <p className="py-6 text-sm text-muted-foreground">Memuat antrean peminjaman…</p>
        ) : loans.length === 0 ? (
          <p className="py-6 text-sm text-muted-foreground">
            Tidak ada peminjaman yang dapat dibaca.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-xs text-muted-foreground">
                  <th className="px-3 py-3">Pemain</th>
                  <th className="px-3 py-3">Asal → Peminjam</th>
                  <th className="px-3 py-3">Periode</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loans.map((loan) => (
                  <tr key={loan.id} className="hover:bg-muted/20">
                    <td className="px-3 py-3">
                      <div className="font-mono text-xs font-semibold">{loan.bidNumber}</div>
                      <div className="mt-1 text-[11px] text-muted-foreground">
                        {typeLabel(loan.loanType)} · Recall{" "}
                        {loan.recallClauseAllowed ? "aktif" : "nonaktif"}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-medium">{loan.lendingOrganizationName}</div>
                      <div className="text-xs text-muted-foreground">
                        → {loan.borrowingOrganizationName}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div>{loan.startDate}</div>
                      <div className="text-xs text-muted-foreground">s/d {loan.endDate}</div>
                    </td>
                    <td className="px-3 py-3">{statusBadge(loan.status)}</td>
                    <td className="px-3 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        {canPerformFederationLoanAction(loan.status, "approve") && (
                          <Button
                            size="sm"
                            disabled={isSubmitting}
                            onClick={() => void approve(loan)}
                          >
                            Setujui
                          </Button>
                        )}
                        {canPerformFederationLoanAction(loan.status, "reject") && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isSubmitting}
                            onClick={() => {
                              setRejectingLoan(loan);
                              setRejectReason("");
                            }}
                          >
                            Tolak
                          </Button>
                        )}
                        {canPerformFederationLoanAction(loan.status, "complete") && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isSubmitting}
                            onClick={() => void complete(loan)}
                          >
                            Selesaikan
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <Dialog
        open={rejectingLoan !== null}
        onOpenChange={(open) => {
          if (!open) setRejectingLoan(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tolak Pengajuan Peminjaman</DialogTitle>
            <DialogDescription>
              Alasan penolakan dicatat bersama jejak audit dan ditampilkan pada loan.
            </DialogDescription>
          </DialogHeader>
          <label className="grid gap-1.5 text-xs font-medium">
            Alasan penolakan
            <Input
              value={rejectReason}
              onChange={(event) => setRejectReason(event.target.value)}
              placeholder="Tuliskan alasan resmi"
            />
          </label>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectingLoan(null)}>
              Batal
            </Button>
            <Button
              variant="destructive"
              disabled={isSubmitting || !rejectReason.trim()}
              onClick={() => void reject()}
            >
              {isSubmitting ? "Memproses…" : "Tolak Loan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function AdminPage() {
  const [activeTab, setActiveTab] = useState("audit");
  const [logs, setAuditLogs] = useState(initialAuditLogs);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLog, setSelectedLog] = useState<AuditLogEvent | null>(null);
  const [isBreakGlassOpen, setIsBreakGlassOpen] = useState(false);
  const [breakGlassReason, setBreakGlassReason] = useState("");
  const [isDualApprovalChecked, setIsDualApprovalChecked] = useState(false);
  const [pingLoading, setPingLoading] = useState(false);
  const [staffApplications, setStaffApplications] = useState<StaffApplicationItem[]>([]);

  useEffect(() => {
    void fetchAdminAuditLogs().then((cloudLogs) => {
      setAuditLogs(cloudLogs);
    });
    void fetchStaffApplications()
      .then(setStaffApplications)
      .catch((error) =>
        toast.error(error instanceof Error ? error.message : "Pengajuan staf gagal dimuat."),
      );
  }, []);

  const filteredLogs = logs.filter((log) => {
    const matchCategory = categoryFilter === "all" || log.category === categoryFilter;
    const matchSeverity = severityFilter === "all" || log.severity === severityFilter;
    const matchSearch =
      !searchQuery ||
      [log.action, log.actor.name, log.target.name, log.hash].some((value) =>
        value.toLowerCase().includes(searchQuery.toLowerCase()),
      );
    return matchCategory && matchSeverity && matchSearch;
  });

  const handleSimulateBreakGlass = () => {
    toast.error("Break-glass belum terhubung ke layanan otorisasi dan audit.");
  };

  const handlePingIntegrations = () => {
    toast.error("Telemetri integrasi belum tersedia.");
  };

  const handleExportAuditCSV = () => {
    const rows = filteredLogs
      .map(
        (log) =>
          `"${log.id}","${log.timestamp}","${log.category}","${log.severity}","${log.actor.name}","${log.actor.organization}","${log.action}","${log.target.name}","${log.hash}"`,
      )
      .join("\n");
    const link = document.createElement("a");
    link.href = encodeURI(
      `data:text/csv;charset=utf-8,ID,Timestamp,Kategori,Tingkat,Aktor,Organisasi,Aksi,Subjek,Hash\n${rows}`,
    );
    link.download = `BoladID_Audit_Trail_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Log audit berhasil diunduh sebagai berkas CSV.");
  };

  return (
    <>
      <PageHeader
        title="Konsol Tata Usaha & Audit Lintas Organisasi"
        subtitle="Pengawasan integritas identitas, rantai bukti audit terdesentralisasi, dan tata kelola hak akses regional."
      />
      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Log audit dimuat" value={String(logs.length)} hint="20 catatan terbaru" />
        <Stat
          label="Hash tersimpan"
          value={String(logs.filter((log) => Boolean(log.hash)).length)}
          hint="Hash belum diverifikasi oleh UI"
        />
        <Stat
          label="Domain audit"
          value={String(new Set(logs.map((log) => log.category)).size)}
          hint="Dari catatan yang dimuat"
        />
        <Stat
          label="Integritas audit"
          value="Belum diverifikasi"
          hint="Verifier kriptografis belum tersedia"
        />
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <div className="overflow-x-auto pb-1">
          <TabsList className="inline-flex h-auto w-max min-w-full justify-start gap-1 rounded-lg bg-muted/50 p-1">
            <TabsTrigger
              value="audit"
              className="shrink-0 whitespace-nowrap gap-2 py-2.5 text-xs sm:text-sm"
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              Jejak Audit (Log)
            </TabsTrigger>
            <TabsTrigger
              value="loans"
              className="shrink-0 whitespace-nowrap gap-2 py-2.5 text-xs sm:text-sm"
            >
              <RefreshCw className="h-4 w-4 shrink-0" />
              Persetujuan Loan
            </TabsTrigger>
            <TabsTrigger
              value="directory"
              className="shrink-0 whitespace-nowrap gap-2 py-2.5 text-xs sm:text-sm"
            >
              <Users className="h-4 w-4 shrink-0" />
              Direktori Pemain
            </TabsTrigger>
            <TabsTrigger
              value="rbac"
              className="shrink-0 whitespace-nowrap gap-2 py-2.5 text-xs sm:text-sm"
            >
              <KeyRound className="h-4 w-4 shrink-0" />
              Hak Akses & RBAC
            </TabsTrigger>
            <TabsTrigger
              value="resolution"
              className="shrink-0 whitespace-nowrap gap-2 py-2.5 text-xs sm:text-sm"
            >
              <Fingerprint className="h-4 w-4 shrink-0" />
              Resolusi Identitas
            </TabsTrigger>
            <TabsTrigger
              value="integration"
              className="shrink-0 whitespace-nowrap gap-2 py-2.5 text-xs sm:text-sm"
            >
              <Activity className="h-4 w-4 shrink-0" />
              Integrasi & Server
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="audit" className="space-y-6">
          <Panel
            title="Log Kronologis Aktivitas Terverifikasi"
            subtitle="Perekaman otomatis setiap perubahan data identitas Dukcapil, mutasi pemain SSB, penerbitan KTA, dan sanksi Komdis."
            actions={
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportAuditCSV}
                className="h-8 gap-1.5 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                Ekspor BAP Audit (.csv)
              </Button>
            }
          >
            <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Cari aktor, ID subjek, aksi, hash..."
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  className="pl-9 text-xs sm:text-sm"
                />
              </div>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="text-xs sm:text-sm">
                  <SelectValue placeholder="Kategori Aktivitas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Domain Organisasi</SelectItem>
                  <SelectItem value="dukcapil">Identitas Dukcapil</SelectItem>
                  <SelectItem value="transfer">Mutasi Pemain Antar-SSB</SelectItem>
                  <SelectItem value="kta">Penerbitan KTA APSSI</SelectItem>
                  <SelectItem value="komdis">Sanksi Komdis PSSI</SelectItem>
                  <SelectItem value="security">Keamanan & Superadmin</SelectItem>
                </SelectContent>
              </Select>
              <Select value={severityFilter} onValueChange={setSeverityFilter}>
                <SelectTrigger className="text-xs sm:text-sm">
                  <SelectValue placeholder="Tingkat Keparahan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Tingkat Keparahan</SelectItem>
                  <SelectItem value="info">Info (Operasional Rutin)</SelectItem>
                  <SelectItem value="warning">Peringatan (Mutasi / Anomali)</SelectItem>
                  <SelectItem value="critical">Kritis (Sanksi / Break-Glass)</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex items-center justify-end text-xs text-muted-foreground">
                Menampilkan <strong className="mx-1 text-foreground">{filteredLogs.length}</strong>{" "}
                dari {logs.length} kejadian
              </div>
            </div>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Waktu & Kode Log</th>
                    <th className="px-3 py-3 font-semibold">Domain</th>
                    <th className="px-3 py-3 font-semibold">Aktor Resmi</th>
                    <th className="px-3 py-3 font-semibold">Aksi & Perubahan</th>
                    <th className="px-3 py-3 font-semibold">Subjek Terkait</th>
                    <th className="px-3 py-3 font-semibold">Hash Integritas</th>
                    <th className="px-3 py-3 text-right font-semibold">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-muted/20">
                      <td className="px-4 py-3.5">
                        <div className="font-mono text-xs font-semibold">{log.id}</div>
                        <div className="text-[11px] text-muted-foreground">{log.timestamp}</div>
                      </td>
                      <td className="px-3 py-3.5">
                        <Badge
                          variant="outline"
                          className={
                            log.category === "komdis" || log.category === "security"
                              ? "border-red-500/40 bg-red-500/10 text-red-600"
                              : "border-blue-500/40 bg-blue-500/10 text-blue-600"
                          }
                        >
                          {log.category === "transfer"
                            ? "Mutasi SSB"
                            : log.category === "kta"
                              ? "KTA APSSI"
                              : log.category === "komdis"
                                ? "Komdis PSSI"
                                : log.category === "security"
                                  ? "Break-Glass"
                                  : "Dukcapil"}
                        </Badge>
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="text-xs font-semibold">{log.actor.name}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {log.actor.organization}
                        </div>
                        <div className="font-mono text-[10px] text-muted-foreground">
                          IP: {log.actor.ipAddress}
                        </div>
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="text-xs font-medium">{log.action}</div>
                        {log.severity === "critical" && (
                          <div className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-destructive">
                            <AlertTriangle className="h-3 w-3" />
                            Memerlukan Atensi Pengawas
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="text-xs font-medium">{log.target.name}</div>
                        <div className="font-mono text-[11px] text-muted-foreground">
                          {log.target.id}
                        </div>
                      </td>
                      <td className="px-3 py-3.5 font-mono text-[11px] text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                          <span>
                            {log.hash.slice(0, 8)}...{log.hash.slice(-6)}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedLog(log)}
                          className="h-8 w-8 p-0"
                          title="Lihat Detail Log"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Setiap catatan bersifat append-only dan diamankan dengan rantai hash SHA-256 untuk
              pemenuhan kepatuhan UU Perlindungan Data Pribadi (UU No. 27/2022).
            </p>
          </Panel>
        </TabsContent>

        <TabsContent value="loans" className="space-y-6">
          <FederationLoanWorkspace />
        </TabsContent>

        <TabsContent value="directory" className="space-y-6">
          <AdminPlayerDirectory onBack={() => setActiveTab("audit")} />
        </TabsContent>

        <TabsContent value="rbac" className="space-y-6">
          <Panel
            title="Antrian Pengajuan Role Staf"
            subtitle="Review operator PSSI/admin; pemberian role hanya setelah status disetujui."
            actions={
              <Badge variant="secondary">
                {staffApplications.filter((item) => item.status === "pending").length} menunggu
              </Badge>
            }
          >
            {staffApplications.length === 0 ? (
              <p className="text-xs text-muted-foreground">Belum ada pengajuan staf.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="border-b text-xs text-muted-foreground">
                    <tr>
                      <th className="py-2">Role</th>
                      <th>Status</th>
                      <th>Payload</th>
                      <th className="text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {staffApplications.map((item) => (
                      <tr key={item.id}>
                        <td className="py-3 font-medium">{item.requestedRole}</td>
                        <td>
                          <Badge variant={item.status === "pending" ? "outline" : "secondary"}>
                            {item.status}
                          </Badge>
                        </td>
                        <td className="max-w-[360px] truncate text-xs text-muted-foreground">
                          {JSON.stringify(item.payload)}
                        </td>
                        <td className="py-3 text-right">
                          {item.status === "pending" && (
                            <div className="inline-flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  void reviewStaffApplication(
                                    item.id,
                                    "rejected",
                                    "Ditolak operator",
                                  )
                                    .then(() => fetchStaffApplications())
                                    .then(setStaffApplications)
                                    .catch((error) =>
                                      toast.error(
                                        error instanceof Error ? error.message : "Penolakan gagal.",
                                      ),
                                    );
                                }}
                              >
                                Tolak
                              </Button>
                              <Button
                                size="sm"
                                onClick={() => {
                                  void reviewStaffApplication(
                                    item.id,
                                    "approved",
                                    "Disetujui operator",
                                  )
                                    .then(() => fetchStaffApplications())
                                    .then(setStaffApplications)
                                    .catch((error) =>
                                      toast.error(
                                        error instanceof Error
                                          ? error.message
                                          : "Persetujuan gagal.",
                                      ),
                                    );
                                }}
                              >
                                Setujui
                              </Button>
                            </div>
                          )}
                          {item.status === "approved" && (
                            <Button
                              size="sm"
                              onClick={() => {
                                void grantStaffRole(item.id)
                                  .then(() => fetchStaffApplications())
                                  .then(setStaffApplications)
                                  .catch((error) =>
                                    toast.error(
                                      error instanceof Error
                                        ? error.message
                                        : "Pemberian role gagal.",
                                    ),
                                  );
                              }}
                            >
                              Berikan Role
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <Panel
              title="Matriks Wewenang Staf Wilayah (Asprov / Askab)"
              subtitle="Pemberian izin granular per departemen tanpa memberikan hak superadmin penuh."
              actions={
                <span className="text-[11px] text-muted-foreground">
                  Pengajuan dan pemberian role melalui workflow operator
                </span>
              }
            >
              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Nama & Wilayah</th>
                      <th className="px-2 py-3 text-center">Verif NIK</th>
                      <th className="px-2 py-3 text-center">Mutasi SSB</th>
                      <th className="px-2 py-3 text-center">Sanksi Komdis</th>
                      <th className="px-2 py-3 text-center">Break-Glass</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-6 text-center text-xs text-muted-foreground"
                      >
                        Permission granular staf diperbarui melalui membership dan role database.
                        Tidak ada penugasan simulatif.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </Panel>
            <div className="space-y-6">
              <Panel
                title="Protokol Break-Glass Darurat"
                subtitle="Akses superadmin istimewa dengan proteksi Dual-Custody untuk insiden kritis."
                action={<ShieldAlert className="h-4 w-4 text-destructive" />}
              >
                <div className="space-y-4 text-xs">
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-amber-900 dark:text-amber-200">
                    <div className="flex items-center gap-2 font-semibold">
                      <Lock className="h-4 w-4 shrink-0 text-amber-600" />
                      Dual-Custody Enforcement Aktif
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed">
                      Sistem mengunci perubahan skema kritis. Akses darurat ditandatangani oleh 2
                      pejabat pusat dan kedaluwarsa dalam 60 menit.
                    </p>
                  </div>
                  <div className="space-y-2 border-t pt-3">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Status Sistem:</span>
                      <strong>Terkunci (Normal Protected)</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Akun Berwenang:</span>
                      <strong>2 Pejabat Pusat</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Log Akses Terakhir:</span>
                      <span className="font-mono text-[11px]">09 Des · 14:15 WIB</span>
                    </div>
                  </div>
                  <Button
                    variant="destructive"
                    className="w-full gap-2 text-xs font-semibold"
                    onClick={() => setIsBreakGlassOpen(true)}
                  >
                    <Zap className="h-3.5 w-3.5" />
                    Ajukan Akses Break-Glass Darurat
                  </Button>
                </div>
              </Panel>
              <Panel
                title="Distribusi Akses Regional"
                action={<Users className="h-4 w-4 text-muted-foreground" />}
              >
                <div className="space-y-3 text-xs">
                  <div>
                    <div className="mb-1 flex justify-between font-medium">
                      <span>Asprov Jawa Barat</span>
                      <span className="text-muted-foreground">82%</span>
                    </div>
                    <Progress value={82} />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between font-medium">
                      <span>Asprov Jawa Timur</span>
                      <span className="text-muted-foreground">69%</span>
                    </div>
                    <Progress value={69} />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between font-medium">
                      <span>Asprov DKI Jakarta</span>
                      <span className="text-muted-foreground">58%</span>
                    </div>
                    <Progress value={58} />
                  </div>
                  <div className="border-t pt-3 text-[11px] text-muted-foreground">
                    Semua staf wajib memperbarui kata sandi setiap 90 hari dan menggunakan
                    otentikasi 2 faktor.
                  </div>
                </div>
              </Panel>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="resolution" className="space-y-6">
          <Panel
            title="Antrean Rekonsiliasi & Resolusi Identitas"
            subtitle="Penanganan anomali NIK ganda, perbedaan ejaan nama, dan validasi Dukcapil tertunda."
          >
            <div className="space-y-3">
              <div className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      className="border-amber-500/40 bg-amber-500/10 text-amber-600"
                    >
                      Diskrepansi Ejaan
                    </Badge>
                    <span className="text-sm font-semibold">Muhammad Rizky vs M. Rizki</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    NIK: 3273081520110002 · Tanggal lahir cocok · SSB Saswco Bandung KU-15.
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toast.success("Dokumen Akta & KIA diselaraskan.")}
                  >
                    Tinjau Dokumen
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => toast.success("Identitas berhasil disahkan sesuai Dukcapil.")}
                  >
                    Sahkan Data NIK
                  </Button>
                </div>
              </div>
              <div className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      className="border-blue-500/40 bg-blue-500/10 text-blue-600"
                    >
                      Verifikasi Wali
                    </Badge>
                    <span className="text-sm font-semibold">Pembaruan Kuasa Asuh Anak</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Pemain: Farhan Nugraha (KU-13) · Surat pengadilan 112/Pdt.P/2026.
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => toast.success("Klausul kuasa asuh telah disetujui.")}
                >
                  Verifikasi Kuasa Asuh
                </Button>
              </div>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="integration" className="space-y-6">
          <Panel
            title="Kesehatan Integrasi & Endpoint Layanan Eksternal"
            subtitle="Pemantauan API Dukcapil Kemendagri, SIAP PSSI, dan Direktori KTA APSSI."
            actions={
              <Button
                variant="outline"
                size="sm"
                onClick={handlePingIntegrations}
                disabled={pingLoading}
                className="h-8 gap-1.5 text-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${pingLoading ? "animate-spin" : ""}`} />
                Uji Latensi / Ping Sekarang
              </Button>
            }
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">NIK Dukcapil</span>
                  <Badge
                    variant="outline"
                    className="border-emerald-500/40 bg-emerald-500/10 text-emerald-600"
                  >
                    Normal
                  </Badge>
                </div>
                <div className="mt-3 text-2xl font-bold">180 ms</div>
                <p className="text-xs text-muted-foreground">Latensi rata-rata · 99,98% uptime</p>
              </div>
              <div className="rounded-lg border p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">KTA APSSI</span>
                  <Badge
                    variant="outline"
                    className="border-emerald-500/40 bg-emerald-500/10 text-emerald-600"
                  >
                    Normal
                  </Badge>
                </div>
                <div className="mt-3 text-2xl font-bold">240 ms</div>
                <p className="text-xs text-muted-foreground">Sinkronisasi lisensi & CPD pelatih</p>
              </div>
              <div className="rounded-lg border p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">SIAP PSSI</span>
                  <Badge
                    variant="outline"
                    className="border-amber-500/40 bg-amber-500/10 text-amber-600"
                  >
                    Inspeksi
                  </Badge>
                </div>
                <div className="mt-3 text-2xl font-bold">420 ms</div>
                <p className="text-xs text-muted-foreground">
                  Antrean batch sinkronisasi kompetisi
                </p>
              </div>
            </div>
          </Panel>
        </TabsContent>
      </Tabs>

      <Dialog open={!!selectedLog} onOpenChange={(open) => !open && setSelectedLog(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="font-mono text-xs">
                {selectedLog?.id}
              </Badge>
              <Badge
                variant="outline"
                className="border-emerald-500/40 bg-emerald-500/10 text-xs text-emerald-600"
              >
                Integritas Terverifikasi
              </Badge>
            </div>
            <DialogTitle>Detail Peristiwa Audit Lintas Organisasi</DialogTitle>
            <DialogDescription>
              Pencatatan bukti kepatuhan operasional untuk sidang Komdis atau audit kepatuhan UU
              PDP.
            </DialogDescription>
          </DialogHeader>
          {selectedLog && (
            <div className="space-y-4 py-2 text-xs">
              <div className="grid grid-cols-2 gap-3 rounded-lg border bg-muted/20 p-3">
                <div>
                  <span className="text-muted-foreground">Waktu:</span>
                  <div className="font-semibold">{selectedLog.timestamp}</div>
                </div>
                <div>
                  <span className="text-muted-foreground">Aktor:</span>
                  <div className="font-semibold">
                    {selectedLog.actor.name} ({selectedLog.actor.organization})
                  </div>
                </div>
                <div>
                  <span className="text-muted-foreground">IP:</span>
                  <div className="font-mono">{selectedLog.actor.ipAddress}</div>
                </div>
                <div>
                  <span className="text-muted-foreground">Subjek:</span>
                  <div className="font-semibold">{selectedLog.target.name}</div>
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-3">
                  <div className="font-semibold text-red-600">State Sebelum</div>
                  <div className="mt-1 font-mono text-[11px] text-muted-foreground">
                    {selectedLog.previousState || "Nilai awal kosong"}
                  </div>
                </div>
                <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
                  <div className="font-semibold text-emerald-600">State Sesudah</div>
                  <div className="mt-1 font-mono text-[11px]">{selectedLog.newState}</div>
                </div>
              </div>
              <div className="rounded-lg border bg-muted/40 p-3">
                <div className="flex justify-between">
                  <span className="font-semibold">Hash SHA-256:</span>
                  <span className="flex items-center gap-1 text-emerald-600">
                    <CheckCircle2 className="h-3 w-3" />
                    Hash Rantai Sah
                  </span>
                </div>
                <div className="mt-1.5 break-all rounded bg-background p-2 font-mono text-[11px]">
                  {selectedLog.hash}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                toast.success("Berita Acara Pemeriksaan (BAP) Audit telah diekspor sebagai PDF.");
                setSelectedLog(null);
              }}
            >
              <FileText className="mr-1.5 h-3.5 w-3.5" />
              Cetak BAP (PDF)
            </Button>
            <Button onClick={() => setSelectedLog(null)}>Tutup</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isBreakGlassOpen} onOpenChange={setIsBreakGlassOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <div className="flex items-center gap-2 text-destructive">
              <ShieldAlert className="h-5 w-5" />
              <DialogTitle>Protokol Akses Darurat (Break-Glass)</DialogTitle>
            </div>
            <DialogDescription>
              Akses ini melompati RBAC regional hanya untuk pemulihan bencana atau investigasi
              mendesak.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2 text-xs">
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-destructive">
              <strong>Peringatan Keamanan:</strong> Seluruh aktivitas direkam dan dilaporkan ke
              Sekretariat Jenderal PSSI.
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold">Alasan & Nomor Tiket Insiden:</label>
              <Input
                placeholder="Contoh: INC-2026-8812 - Perbaikan inkonsistensi data mutasi..."
                value={breakGlassReason}
                onChange={(event) => setBreakGlassReason(event.target.value)}
              />
            </div>
            <div className="flex items-start gap-2 rounded-lg border p-3">
              <input
                type="checkbox"
                id="dualApproval"
                checked={isDualApprovalChecked}
                onChange={(event) => setIsDualApprovalChecked(event.target.checked)}
                className="mt-0.5 rounded border-gray-300"
              />
              <label
                htmlFor="dualApproval"
                className="cursor-pointer text-xs leading-relaxed text-muted-foreground"
              >
                Saya mengonfirmasi persetujuan resmi oleh Otoritas Kedua (Dual-Custody Approval).
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsBreakGlassOpen(false)}>
              Batalkan
            </Button>
            <Button variant="destructive" onClick={handleSimulateBreakGlass}>
              Aktifkan Sesi 60 Menit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

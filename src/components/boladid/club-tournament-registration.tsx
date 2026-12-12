import { useEffect, useState } from "react";
import { LoaderCircle, RefreshCw, Trophy } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/boladid/ui-bits";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  fetchClubCompetitionWorkspace,
  fetchOpenCompetitions,
  submitClubCompetitionEntry,
  withdrawClubCompetitionEntry,
  type AcademyCompetitionEntry,
  type ClubCompetitionWorkspace,
  type OpenCompetitionItem,
} from "@/lib/data-adapter";

const statusLabels: Record<AcademyCompetitionEntry["status"], string> = {
  draft: "Draft",
  submitted: "Menunggu review",
  revision: "Perlu perbaikan",
  approved: "Disetujui",
  rejected: "Ditolak",
  withdrawn: "Ditarik",
};

export function ClubTournamentRegistration() {
  const [competitions, setCompetitions] = useState<OpenCompetitionItem[]>([]);
  const [workspace, setWorkspace] = useState<ClubCompetitionWorkspace | null>(null);
  const [selectedCompetition, setSelectedCompetition] = useState<OpenCompetitionItem | null>(null);
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError("");
    void Promise.all([fetchOpenCompetitions(), fetchClubCompetitionWorkspace()])
      .then(([openRows, clubWorkspace]) => {
        if (!active) return;
        setCompetitions(openRows);
        setWorkspace(clubWorkspace);
      })
      .catch((cause) => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : "Data pendaftaran belum dapat dimuat.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const reload = () => setReloadKey((current) => current + 1);

  const openRegistration = (competition: OpenCompetitionItem) => {
    const team = workspace?.teams.find((item) => item.ageCategory === competition.ageCategory);
    setSelectedCompetition(competition);
    setSelectedTeamId(team?.id ?? "");
    setIsDialogOpen(true);
  };

  const submit = async () => {
    if (!selectedCompetition || !selectedTeamId) return;
    setIsSubmitting(true);
    try {
      const result = await submitClubCompetitionEntry({
        competitionId: selectedCompetition.id,
        teamId: selectedTeamId,
      });
      setIsDialogOpen(false);
      toast.success("Pendaftaran turnamen dikirim", {
        description: result.registrationNumber
          ? `Nomor registrasi ${result.registrationNumber}`
          : "Menunggu review penyelenggara.",
      });
      reload();
    } catch (cause) {
      toast.error("Pendaftaran belum tersimpan", {
        description: cause instanceof Error ? cause.message : "Database tidak tersedia.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const withdraw = async (entryId: string) => {
    try {
      await withdrawClubCompetitionEntry(entryId);
      toast.success("Pendaftaran turnamen ditarik.");
      reload();
    } catch (cause) {
      toast.error("Pendaftaran belum dapat ditarik", {
        description: cause instanceof Error ? cause.message : "Database tidak tersedia.",
      });
    }
  };

  return (
    <>
      <PageHeader
        title="Pendaftaran Turnamen Klub"
        subtitle="Jalur peserta untuk klub. Workspace EPA dan bursa transfer tidak termasuk dalam akses ini."
        actions={
          <Button variant="outline" size="sm" onClick={reload} disabled={isLoading}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Muat ulang
          </Button>
        }
      />
      {error ? (
        <Panel title="Data pendaftaran belum tersedia">
          <p className="text-sm text-destructive">{error}</p>
          <Button className="mt-4" variant="outline" onClick={reload}>
            Coba lagi
          </Button>
        </Panel>
      ) : isLoading ? (
        <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
          <LoaderCircle className="h-4 w-4 animate-spin" />
          Memuat data turnamen klub…
        </div>
      ) : (
        <div className="space-y-6">
          <Panel
            title="Turnamen yang Membuka Pendaftaran"
            action={<Trophy className="h-4 w-4 text-muted-foreground" />}
          >
            {competitions.length === 0 ? (
              <p className="py-3 text-sm text-muted-foreground">
                Belum ada turnamen terbuka untuk pendaftaran.
              </p>
            ) : (
              <ul className="divide-y">
                {competitions.map((competition) => {
                  const matchingTeams =
                    workspace?.teams.filter(
                      (team) => team.ageCategory === competition.ageCategory,
                    ) ?? [];
                  const entry = workspace?.entries.find(
                    (item) => item.competitionId === competition.id && item.status !== "withdrawn",
                  );
                  return (
                    <li
                      key={competition.id}
                      className="grid gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold">{competition.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {competition.organizerName} · {competition.ageCategory} ·{" "}
                          {competition.primaryVenue || "Venue belum tercatat"}
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                          {competition.startDate}–{competition.endDate} · Biaya Rp{" "}
                          {competition.registrationFee.toLocaleString("id-ID")}
                        </div>
                      </div>
                      {entry ? (
                        <Badge variant="outline">{statusLabels[entry.status]}</Badge>
                      ) : (
                        <Button
                          size="sm"
                          disabled={matchingTeams.length === 0}
                          onClick={() => openRegistration(competition)}
                        >
                          Daftarkan Tim
                        </Button>
                      )}
                      {matchingTeams.length === 0 && !entry && (
                        <p className="text-xs text-muted-foreground sm:col-span-2">
                          Organisasi belum memiliki tim {competition.ageCategory}.
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel title="Pendaftaran Klub Saya">
            {workspace?.entries.length ? (
              <ul className="divide-y">
                {workspace.entries.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div>
                      <div className="font-semibold">
                        {entry.teamName} · {entry.ageCategory}
                      </div>
                      <div className="font-mono text-xs text-muted-foreground">
                        {entry.registrationNumber || "Nomor registrasi belum dibuat"}
                      </div>
                      {entry.reviewNotes && (
                        <p className="mt-1 text-xs text-destructive">{entry.reviewNotes}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{statusLabels[entry.status]}</Badge>
                      {["draft", "submitted", "revision"].includes(entry.status) && (
                        <Button size="sm" variant="outline" onClick={() => void withdraw(entry.id)}>
                          Tarik
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-3 text-sm text-muted-foreground">
                Belum ada tim klub yang didaftarkan.
              </p>
            )}
          </Panel>
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Daftarkan Tim Klub</DialogTitle>
            <DialogDescription>
              {selectedCompetition?.name} · {selectedCompetition?.ageCategory}
            </DialogDescription>
          </DialogHeader>
          <label className="grid gap-1.5 text-sm font-medium">
            Tim yang didaftarkan
            <Select value={selectedTeamId} onValueChange={setSelectedTeamId}>
              <SelectTrigger>
                <SelectValue placeholder="Pilih tim" />
              </SelectTrigger>
              <SelectContent>
                {workspace?.teams
                  .filter((team) => team.ageCategory === selectedCompetition?.ageCategory)
                  .map((team) => (
                    <SelectItem key={team.id} value={team.id}>
                      {team.name} · {team.ageCategory}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </label>
          <p className="text-xs text-muted-foreground">
            Roster aktif disnapshot saat pengajuan. Kelayakan pemain mengikuti hasil screening
            penyelenggara.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Batal
            </Button>
            <Button onClick={() => void submit()} disabled={!selectedTeamId || isSubmitting}>
              {isSubmitting ? "Mengirim…" : "Kirim Pendaftaran"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

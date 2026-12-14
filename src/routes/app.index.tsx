import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import {
  Activity,
  AlertCircle,
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  MapPin,
  MessageSquareQuote,
  Navigation,
  QrCode,
  ShieldCheck,
  Shirt,
  Sparkles,
  Trophy,
  Upload,
  UserCheck,
  Users,
  ClipboardCheck,
} from "lucide-react";
import { toast } from "sonner";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { PageHeader, Panel, Stat, StatusBadge } from "@/components/boladid/ui-bits";
import { useRole } from "@/components/boladid/role-context";
import { useFieldResilience } from "@/components/boladid/field-resilience";
import {
  person,
  roles,
  roster,
  schedule,
  skills,
  type ChildRecord,
  type ConsentAuditItem,
  type RefereeAppointmentItem,
} from "@/lib/boladid-data";
import {
  fetchAcademyWorkspaceData,
  fetchAdminAuditLogs,
  fetchAdminOrganizationMemberships,
  fetchCompetitionWorkspaceData,
  fetchGuardianChildren,
  fetchGuardianConsentAudits,
  fetchGuardianPendingLoans,
  fetchPendingAuditReviewRequests,
  fetchPlayerDashboardData,
  fetchRefereeAppointmentsData,
  fetchScoutWorkspaceData,
  fetchTeamWorkspaceData,
  getVerificationDocumentPreview,
  mapPlayerProfile,
  submitGuardianConsent,
  submitPlayerAttendance,
  submitPlayerLoanGuardianConsent,
  submitReviewDecision,
  type AuditReviewRequest,
  type GuardianLoanItem,
  type PlayerWorkspaceData,
} from "@/lib/data-adapter";

export const Route = createFileRoute("/app/")({
  head: () => ({
    meta: [
      { title: "Beranda — A-PSSI BoladID" },
      { name: "description", content: "Dasbor workspace A-PSSI BoladID." },
      { property: "og:title", content: "Beranda — A-PSSI BoladID" },
      { property: "og:description", content: "Dasbor workspace A-PSSI BoladID." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Dashboard,
});

interface TrainingSession {
  id: string;
  day: string;
  dateStr: string;
  time: string;
  title: string;
  type: "Latihan" | "Pertandingan";
  place: string;
  address: string;
  gpsCoords: string;
  coach: string;
  focus: string;
  dresscode: string;
  mandatoryGear: string[];
  weather: string;
  drills: { time: string; activity: string; category: string }[];
  checkinCode: string;
  status: "Belum Check-in" | "Hadir" | "Izin";
}

const initialSessions: TrainingSession[] = [
  {
    id: "SES-2026-1210",
    day: "Hari ini",
    dateStr: "Kamis, 10 Des 2026",
    time: "15.30 - 17.30 WIB",
    title: "Latihan Taktik — Transisi Positif Filanesia",
    type: "Latihan",
    place: "Lap. Siliwangi, Bandung",
    address: "Jl. Lombok No. 10, Merdeka, Sumur Bandung",
    gpsCoords: "-6.9147, 107.6186",
    coach: "Coach Dimas Saputra (Lisensi B PSSI / KTA-APSSI-32-004812)",
    focus: "Sirkulasi cepat dan counter-pressing",
    dresscode: "Rompi Merah Latihan A-PSSI, Celana Pendek Hitam, Kaos Kaki Putih",
    mandatoryGear: [
      "Sepatu Pul FG",
      "Shin Guard Wajib",
      "Tumbler Air Minum 1.5L",
      "Buku Catatan Taktik",
    ],
    weather: "28°C Cerah Berawan",
    drills: [
      { time: "15.30 - 15.45", activity: "Pemanasan Dinamis & Rondo 4v2", category: "Pemanasan" },
      {
        time: "15.45 - 16.15",
        activity: "Sirkulasi Diamond & Ruang Antar Lini",
        category: "Teknik & Taktik",
      },
      {
        time: "16.15 - 17.00",
        activity: "Game Situasional 8v8 Transisi",
        category: "Game Realistis",
      },
      { time: "17.00 - 17.15", activity: "Cool-down dan Evaluasi Tim", category: "Penutup" },
    ],
    checkinCode: "SIL-815",
    status: "Belum Check-in",
  },
  {
    id: "SES-2026-1212",
    day: "Sab, 12 Des",
    dateStr: "Sabtu, 12 Des 2026",
    time: "08.00 - 10.30 WIB",
    title: "Liga Grassroots Jabar U-15 · vs Persib Junior",
    type: "Pertandingan",
    place: "Stadion Arcamanik, Bandung",
    address: "Jl. Pacuan Kuda No. 120, Arcamanik",
    gpsCoords: "-6.9112, 107.6743",
    coach: "Coach Dimas Saputra & Tim Analis",
    focus: "Pekan 8 Liga Resmi PSSI",
    dresscode: "Jersey Tanding Utama Putih-Biru, Shin Guard Resmi, Football ID",
    mandatoryGear: ["Sepatu Lapangan", "Peralatan Medis Personal", "QR / Kartu Football ID"],
    weather: "26°C Cerah",
    drills: [
      { time: "07.00 - 07.30", activity: "Screening DSP Digital", category: "Administrasi" },
      { time: "07.30 - 07.50", activity: "Pemanasan dan Briefing Strategi", category: "Aktivasi" },
      {
        time: "08.00 - 09.30",
        activity: "Pertandingan 2 x 35 Menit",
        category: "Pertandingan Resmi",
      },
    ],
    checkinCode: "ARC-120",
    status: "Belum Check-in",
  },
  {
    id: "SES-2026-1214",
    day: "Sen, 14 Des",
    dateStr: "Senin, 14 Des 2026",
    time: "15.30 - 17.00 WIB",
    title: "Latihan Fisik, Agility, & Daya Tahan Aerobik",
    type: "Latihan",
    place: "Lap. Siliwangi, Bandung",
    address: "Jl. Lombok No. 10, Merdeka, Sumur Bandung",
    gpsCoords: "-6.9147, 107.6186",
    coach: "Coach Hendra (Lisensi C)",
    focus: "Kelincahan dan daya tahan kardio",
    dresscode: "Kaos Latihan Abu-Abu, Celana Pendek Hitam",
    mandatoryGear: ["Sepatu Running", "Sepatu Pul FG", "Handuk Kecil", "Tumbler Isotonik"],
    weather: "29°C Berawan",
    drills: [
      {
        time: "15.30 - 15.50",
        activity: "Mobilitas Sendi & Aktivasi Otot Inti",
        category: "Pemanasan",
      },
      { time: "15.50 - 16.30", activity: "Agility Ladder & Shuttle Run", category: "Fisik" },
      { time: "16.30 - 17.00", activity: "Possession Fun Game", category: "Penutup" },
    ],
    checkinCode: "SIL-816",
    status: "Belum Check-in",
  },
];

function Schedule() {
  return (
    <Panel
      title="Jadwal mendatang"
      action={<CalendarDays className="h-4 w-4 text-muted-foreground" />}
    >
      <ul className="space-y-3">
        {schedule.map((item) => (
          <li key={item.title} className="grid grid-cols-[64px_minmax(0,1fr)] gap-3">
            <div className="rounded-lg bg-secondary py-2 text-center">
              <div className="text-[10px] font-semibold uppercase text-muted-foreground">
                {item.day}
              </div>
              <div className="font-display font-extrabold">{item.time}</div>
            </div>
            <div className="min-w-0">
              <div className="truncate font-semibold">{item.title}</div>
              <div className="text-xs text-muted-foreground">
                {item.type} · {item.place}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function ScheduleWidget({
  sessions,
  onOpenDetail,
}: {
  sessions: TrainingSession[];
  onOpenDetail: (session: TrainingSession) => void;
}) {
  return (
    <Panel
      title="Kalender & Jadwal Latihan"
      action={<CalendarDays className="h-4 w-4 text-muted-foreground" />}
    >
      <ul className="space-y-3">
        {sessions.map((session) => (
          <li
            key={session.id}
            onClick={() => onOpenDetail(session)}
            className="group flex cursor-pointer items-center justify-between rounded-lg border border-transparent p-2 transition-colors hover:border-border hover:bg-secondary/40"
          >
            <div className="grid grid-cols-[68px_minmax(0,1fr)] items-center gap-3">
              <div className="rounded-lg bg-secondary py-2 text-center">
                <div className="text-[10px] font-semibold uppercase text-muted-foreground">
                  {session.day}
                </div>
                <div className="font-display text-sm font-extrabold">
                  {session.time.split(" ")[0]}
                </div>
              </div>
              <div className="min-w-0">
                <div className="truncate font-semibold group-hover:text-primary">
                  {session.title}
                </div>
                <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                  <MapPin className="h-3 w-3" />
                  <span className="truncate">{session.place}</span>
                  <span
                    className={
                      session.status === "Hadir"
                        ? "text-success"
                        : session.status === "Izin"
                          ? "text-gold-foreground"
                          : ""
                    }
                  >
                    · {session.status}
                  </span>
                </div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function Skills() {
  return (
    <Panel title="Perkembangan">
      <div className="space-y-3">
        {skills.map((s) => (
          <div key={s.area}>
            <div className="mb-1 flex justify-between text-sm">
              <span>{s.area}</span>
              <span className="font-semibold">{s.value}</span>
            </div>
            <Progress value={s.value} />
          </div>
        ))}
      </div>
    </Panel>
  );
}

function PlayerHome() {
  const { queue, online, record } = useFieldResilience();
  const [workspace, setWorkspace] = useState<PlayerWorkspaceData | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = async () => {
    setError("");
    try {
      setWorkspace(await fetchPlayerDashboardData());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Data belum dapat dimuat.");
    }
  };
  useEffect(() => {
    void load();
  }, []);
  const profile = workspace ? mapPlayerProfile(workspace) : null;
  const save = async (sessionId: string, status: "hadir" | "izin" | "sakit") => {
    if (!profile || busy) return;
    if (!online) {
      if (
        record({
          sessionId,
          personId: profile.id,
          kind: status === "hadir" ? "checkin" : "leave",
          attendanceStatus: status,
          label: status === "hadir" ? "Presensi mandiri" : "Izin latihan",
        })
      )
        toast.success("Masuk antrean perangkat; belum tersimpan di Supabase.");
      else toast.error("Antrean belum tersimpan.");
      return;
    }
    setBusy(true);
    try {
      await submitPlayerAttendance({ sessionId, footballId: profile.id, status, offline: false });
      await load();
      toast.success("Presensi tersimpan di Supabase.");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Presensi belum tersimpan.");
    } finally {
      setBusy(false);
    }
  };
  if (error)
    return (
      <>
        <PageHeader title="Data pemain belum tersedia" />
        <p role="alert" className="mb-4 text-destructive">
          {error}
        </p>
        <Button onClick={() => void load()}>Coba kembali</Button>
      </>
    );
  if (!workspace) return <p role="status">Memuat data pemain…</p>;
  if (!profile)
    return (
      <>
        <PageHeader title={`Halo, ${workspace.profile?.full_name ?? "Pemain"}`} />
        <Panel title="Football ID belum terhubung">
          <p className="text-sm text-muted-foreground">
            Hubungi pengelola untuk melengkapi atau menghubungkan identitas pemain Anda.
          </p>
        </Panel>
      </>
    );
  const attended = workspace.attendance.filter((item) => item.status === "hadir").length;
  const latest = workspace.assessments[0];
  const index = latest
    ? (Number(latest.teknik) +
        Number(latest.taktik) +
        Number(latest.fisik) +
        Number(latest.mental) +
        Number(latest.sosial)) /
      5
    : null;
  return (
    <>
      <PageHeader
        title={`Halo, ${profile.name}!`}
        subtitle={`${profile.team} · ${profile.org}`}
        actions={
          <Link to="/app/football-id" className="text-sm font-semibold text-primary">
            Football ID Saya
          </Link>
        }
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label="Presensi hadir"
          value={attended}
          hint={`${workspace.attendance.length} catatan terakhir`}
        />
        <Stat label="Laga tim" value={workspace.matches.length} hint="Jadwal dan riwayat tim" />
        <Stat
          label="Indeks Filanesia"
          value={index === null ? "—" : index.toFixed(1)}
          hint={latest?.quarter ?? "Belum ada evaluasi"}
        />
      </div>
      <Panel title="Jadwal & Presensi Latihan" className="mt-6">
        {workspace.sessions.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">Belum ada sesi untuk tim Anda.</p>
        ) : (
          <ul className="divide-y">
            {workspace.sessions.map((session) => {
              const attendance = workspace.attendance.find(
                (item) => item.session_id === session.id,
              );
              const pending = queue.some(
                (item) =>
                  item.sessionId === session.id &&
                  item.personId === profile.id &&
                  item.status === "pending",
              );
              return (
                <li
                  key={session.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-4"
                >
                  <div className="min-w-0">
                    <div className="font-semibold">{session.title}</div>
                    <p className="text-sm text-muted-foreground">
                      {session.session_date} · {session.start_time.slice(0, 5)} ·{" "}
                      {session.duration_minutes} menit
                    </p>
                    <p className="text-sm text-muted-foreground">{session.venue}</p>
                    <p className="mt-1 text-xs text-primary">
                      {pending ? "Menunggu sinkronisasi" : (attendance?.status ?? "Belum tercatat")}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      disabled={busy || pending}
                      onClick={() => void save(session.id, "hadir")}
                    >
                      <UserCheck />
                      Catat Hadir
                    </Button>
                    <Button
                      variant="outline"
                      disabled={busy || pending}
                      onClick={() => void save(session.id, "izin")}
                    >
                      <FileText />
                      Izin
                    </Button>
                    <Button
                      variant="outline"
                      disabled={busy || pending}
                      onClick={() => void save(session.id, "sakit")}
                    >
                      Sakit
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
      <Panel title="Catatan Pelatih" className="mt-6">
        <p className="text-sm">{latest?.notes ?? "Belum ada catatan evaluasi."}</p>
        <Link
          to="/app/journey"
          className="mt-4 inline-flex items-center text-sm font-semibold text-primary"
        >
          Buka perjalanan pemain <ChevronRight className="h-4 w-4" />
        </Link>
      </Panel>
    </>
  );
}

function ParentHome() {
  const [kids, setKids] = useState<ChildRecord[]>([]);
  const [activeChildId, setActiveChildId] = useState("");
  const [isLoadingChildren, setIsLoadingChildren] = useState(true);
  const [isLinkChildOpen, setIsLinkChildOpen] = useState(false);
  const [isConsentOpen, setIsConsentOpen] = useState(false);
  const [linkName, setLinkName] = useState("");
  const [linkNik, setLinkNik] = useState("");
  const [linkNisn, setLinkNisn] = useState("");
  const [linkDoc, setLinkDoc] = useState("");
  const [consents, setConsents] = useState({ emergencyMedical: false, matchPhoto: false, verifiedScout: false, awayTrip: false });
  const [isAuditOpen, setIsAuditOpen] = useState(false);
  const [consentAudits, setConsentAudits] = useState<ConsentAuditItem[]>([]);
  const [isLoadingConsentAudits, setIsLoadingConsentAudits] = useState(true);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [revocationReason, setRevocationReason] = useState("");
  const [guardianLoans, setGuardianLoans] = useState<GuardianLoanItem[]>([]);
  const [isLoadingGuardianLoans, setIsLoadingGuardianLoans] = useState(true);
  const [isSubmittingGuardianLoan, setIsSubmittingGuardianLoan] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.all([fetchGuardianChildren(), fetchGuardianConsentAudits()])
      .then(([children, audits]) => {
        if (!active) return;
        setKids(children);
        setActiveChildId(children[0]?.id ?? "");
        setConsents(children[0]?.consents ?? { emergencyMedical: false, matchPhoto: false, verifiedScout: false, awayTrip: false });
        setConsentAudits(audits);
      })
      .catch((error) => {
        if (active) toast.error("Data anak/wali tidak dapat dimuat", { description: error instanceof Error ? error.message : "Database tidak tersedia." });
      })
      .finally(() => {
        if (active) {
          setIsLoadingChildren(false);
          setIsLoadingConsentAudits(false);
        }
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    void fetchGuardianPendingLoans()
      .then((loans) => {
        if (active) setGuardianLoans(loans);
      })
      .catch((error) => {
        if (active)
          toast.error("Antrean peminjaman wali tidak dapat dimuat", {
            description: error instanceof Error ? error.message : "Database tidak tersedia.",
          });
      })
      .finally(() => {
        if (active) setIsLoadingGuardianLoans(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const consentToGuardianLoan = async (loan: GuardianLoanItem) => {
    setIsSubmittingGuardianLoan(true);
    const result = await submitPlayerLoanGuardianConsent(loan.id);
    if (result.success) {
      toast.success(result.message);
      setGuardianLoans((current) => current.filter((item) => item.id !== loan.id));
    } else {
      toast.error("Persetujuan peminjaman belum tersimpan", { description: result.message });
    }
    setIsSubmittingGuardianLoan(false);
  };

  const activeChild = kids.find((kid) => kid.id === activeChildId) ?? kids[0];

  const selectChild = (childId: string) => {
    setActiveChildId(childId);
    const selected = kids.find((kid) => kid.id === childId);
    if (selected) setConsents(selected.consents);
  };

  const linkNewChild = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    toast.error("Tautan anak belum tersedia", {
      description: "Workflow tautan wali memerlukan verifikasi Dukcapil/SSB yang belum terhubung pada akun ini.",
    });
  };

  const saveConsents = async () => {
    if (!activeChild) return;
    try {
      await submitGuardianConsent({
        guardianshipId: activeChild.id,
        title: "Persetujuan safeguarding dan PDP profil anak",
        guardianName: "Wali akun terautentikasi",
        medical: consents.emergencyMedical,
        media: consents.matchPhoto,
        safeguarding: consents.verifiedScout,
      });
      setKids((current) => current.map((kid) => kid.id === activeChild.id ? { ...kid, consents } : kid));
      setIsConsentOpen(false);
      toast.success("Preferensi Safeguarding & PDP Disimpan", { description: "Persetujuan dicatat ke database dan audit consent." });
    } catch (error) {
      toast.error("Persetujuan belum tersimpan", { description: error instanceof Error ? error.message : "Database tidak tersedia." });
    }
  };

  const revokeConsent = (item: ConsentAuditItem) => {
    if (!revocationReason.trim()) {
      toast.error("Alasan pencabutan izin wajib diisi.");
      return;
    }
    toast.info("Pencabutan consent belum tersedia", {
      description: "Alur pencabutan database dan bukti audit belum terpasang; status lokal tidak diubah.",
    });
  };

  if (!activeChild) return <PageHeader title="Belum ada profil anak" />;

  return (
    <>
      <PageHeader
        title="Ruang Kerja Orang Tua / Wali"
        subtitle="Safeguarding anak & persetujuan konsensus terverifikasi"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => setIsLinkChildOpen(true)}
              className="min-h-11 gap-2"
            >
              <Users className="h-4 w-4" />
              Tautkan Anak Baru
            </Button>
            <Button
              variant="outline"
              onClick={() => setIsAuditOpen(true)}
              className="min-h-11 gap-2"
            >
              <ShieldCheck className="h-4 w-4 text-primary" />
              Audit & Penarikan Konsensus (UU PDP)
            </Button>
            <Button onClick={() => setIsConsentOpen(true)} className="min-h-11 gap-2">
              <ShieldCheck className="h-4 w-4 text-gold" />
              Pusat Konsensus
            </Button>
          </div>
        }
      />

      <Panel title="Pilih Anak Aktif" className="mb-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full sm:max-w-md">
            <Label>Profil Anak</Label>
            <Select value={activeChildId} onValueChange={selectChild}>
              <SelectTrigger className="mt-1.5 min-h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {kids.map((kid) => (
                  <SelectItem key={kid.id} value={kid.id}>
                    {kid.name} · {kid.team}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2 rounded-lg border px-3 py-2 text-xs">
            <ShieldCheck className="h-4 w-4 text-success" />
            {activeChild.verified ? "Identitas Terverifikasi" : "Menunggu Verifikasi"}
          </div>
        </div>
      </Panel>

      <div className="grid gap-4 md:grid-cols-2">
        {kids.map((kid) => (
          <button
            key={kid.id}
            type="button"
            onClick={() => selectChild(kid.id)}
            className="min-h-32 text-left"
          >
            <Panel
              className={
                activeChildId === kid.id
                  ? "border-primary/50 bg-primary/5"
                  : "hover:border-primary/30"
              }
            >
              <div className="flex items-center gap-3">
                <div className="grid h-12 w-12 place-items-center rounded-full bg-primary font-display font-bold text-gold">
                  {kid.name
                    .split(" ")
                    .map((word) => word[0])
                    .join("")
                    .slice(0, 2)}
                </div>
                <div className="min-w-0">
                  <div className="font-display font-bold">{kid.name}</div>
                  <div className="text-xs text-muted-foreground">{kid.team}</div>
                </div>
              </div>
              <div className="mt-4 text-sm">Kehadiran {kid.att === null ? "belum tersedia" : `${kid.att}%`}</div>
              {kid.att !== null && <Progress value={kid.att} className="mt-1" />}
              <div className="mt-3 flex items-center gap-1 text-xs text-muted-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                NIK & NISN {kid.verified ? "terverifikasi" : "menunggu review"}
              </div>
            </Panel>
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Schedule />
        <Panel
          title="Menunggu Persetujuan Peminjaman"
          action={
            <Link to="/app/inbox" className="text-sm font-semibold text-accent">
              Buka Inbox
            </Link>
          }
        >
          {isLoadingGuardianLoans ? (
            <p className="py-3 text-sm text-muted-foreground">Memuat antrean peminjaman…</p>
          ) : guardianLoans.length ? (
            <ul className="space-y-3 text-sm">
              {guardianLoans.map((loan) => (
                <li key={loan.id} className="rounded-lg border p-3">
                  <div className="font-semibold">{loan.borrowingOrganizationName}</div>
                  <div className="text-xs text-muted-foreground">
                    {loan.bidNumber} · {loan.lendingOrganizationName} →{" "}
                    {loan.borrowingOrganizationName} · {loan.startDate} s/d {loan.endDate}
                  </div>
                  <Button
                    className="mt-3"
                    size="sm"
                    disabled={isSubmittingGuardianLoan}
                    onClick={() => void consentToGuardianLoan(loan)}
                  >
                    Setujui Peminjaman
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-3 text-sm text-muted-foreground">
              Tidak ada peminjaman yang menunggu persetujuan wali.
            </p>
          )}
        </Panel>
      </div>

      <Dialog open={isLinkChildOpen} onOpenChange={setIsLinkChildOpen}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-primary" />
              Tautkan Profil Anak Baru
            </DialogTitle>
            <DialogDescription>
              Verifikasi identitas anak melalui data Dukcapil dan SSB sebelum akun terhubung.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={linkNewChild} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="linkName">Nama Lengkap Sesuai Akta</Label>
              <Input
                id="linkName"
                value={linkName}
                onChange={(event) => setLinkName(event.target.value)}
                placeholder="Contoh: Satria Pratama"
                required
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="linkNik">NIK Anak</Label>
                <Input
                  id="linkNik"
                  inputMode="numeric"
                  maxLength={16}
                  value={linkNik}
                  onChange={(event) => setLinkNik(event.target.value.replace(/\D/g, ""))}
                  placeholder="16 digit"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="linkNisn">NISN Anak</Label>
                <Input
                  id="linkNisn"
                  inputMode="numeric"
                  maxLength={10}
                  value={linkNisn}
                  onChange={(event) => setLinkNisn(event.target.value.replace(/\D/g, ""))}
                  placeholder="10 digit"
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>KK / Akta Kelahiran</Label>
              <button
                type="button"
                onClick={() => setLinkDoc("KK_Satria_Pratama.pdf")}
                className="flex min-h-11 w-full items-center justify-between rounded-md border border-dashed px-3 text-xs"
              >
                <span className="truncate text-muted-foreground">
                  {linkDoc || "Unggah PDF atau foto dokumen"}
                </span>
                <Upload className="h-4 w-4 shrink-0" />
              </button>
              <p className="text-[11px] text-muted-foreground">
                Unggah hanya dokumen milik anak. Berkas dienkripsi dan dilindungi UU PDP 27/2022.
              </p>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsLinkChildOpen(false)}>
                Batal
              </Button>
              <Button type="submit">Ajukan Verifikasi</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isConsentOpen} onOpenChange={setIsConsentOpen}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              Pusat Konsensus & Safeguarding
            </DialogTitle>
            <DialogDescription>
              Pengaturan persetujuan khusus untuk {activeChild.name}. Dapat ditinjau atau dicabut
              kapan saja.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {[
              {
                key: "emergencyMedical" as const,
                title: "Izin Medis Darurat",
                description:
                  "Memungkinkan tim medis memberikan pertolongan pertama dalam situasi darurat.",
                icon: AlertCircle,
              },
              {
                key: "matchPhoto" as const,
                title: "Hak Siar Dokumentasi Pertandingan",
                description:
                  "Memenuhi persetujuan publikasi foto/video laga untuk kanal resmi PSSI dan APSSI.",
                icon: Camera,
              },
              {
                key: "verifiedScout" as const,
                title: "Peninjauan Agen / Pemandu Bakat Terverifikasi",
                description:
                  "Memungkinkan agen dan pemandu bakat berlisensi mengakses data pembinaan terbatas.",
                icon: UserCheck,
              },
              {
                key: "awayTrip" as const,
                title: "Izin Laga Tandang Luar Kota",
                description:
                  "Mengizinkan perjalanan, akomodasi, dan pertandingan tandang yang disetujui SSB.",
                icon: MapPin,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.key}
                  className="flex items-start justify-between gap-4 rounded-lg border p-3.5"
                >
                  <div className="flex gap-3">
                    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                    <div>
                      <div className="text-sm font-semibold">{item.title}</div>
                      <div className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {item.description}
                      </div>
                    </div>
                  </div>
                  <Switch
                    checked={consents[item.key]}
                    onCheckedChange={(checked) =>
                      setConsents((current) => ({ ...current, [item.key]: checked }))
                    }
                    aria-label={item.title}
                  />
                </div>
              );
            })}
          </div>
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs text-muted-foreground">
            <strong className="text-primary">Standar perlindungan:</strong> Child Safeguarding PSSI,
            minimisasi data, hak akses terbatas, dan pemrosesan sesuai UU PDP 27/2022.
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsConsentOpen(false)}>
              Batal
            </Button>
            <Button onClick={saveConsents}>Simpan Persetujuan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isAuditOpen} onOpenChange={setIsAuditOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              Audit Persetujuan UU PDP
            </DialogTitle>
            <DialogDescription>
              Jejak pemberian dan pencabutan persetujuan bagi profil anak yang terhubung.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {consentAudits
              .filter((item) => item.childName === activeChild.name)
              .map((item) => (
                <div key={item.id} className="rounded-lg border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="font-semibold">{item.consentType}</div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        {item.id} · {item.guardianName}
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.status === "active" ? "bg-success/15 text-success" : "bg-destructive/10 text-destructive"}`}
                    >
                      {item.status === "active" ? "Aktif" : "Dicabut"}
                    </span>
                  </div>
                  <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="text-muted-foreground">Tanggal persetujuan</dt>
                      <dd className="mt-0.5 font-medium">{item.grantedDate}</dd>
                    </div>
                    {item.revokedDate && (
                      <div>
                        <dt className="text-muted-foreground">Tanggal pencabutan</dt>
                        <dd className="mt-0.5 font-medium">{item.revokedDate}</dd>
                      </div>
                    )}
                  </dl>
                  {item.revocationReason && (
                    <p className="mt-2 rounded-md bg-muted p-2 text-xs">
                      Alasan pencabutan: {item.revocationReason}
                    </p>
                  )}
                  <p className="mt-3 break-all font-mono text-[10px] text-muted-foreground">
                    {item.digitalFingerprint}
                  </p>
                  {item.status === "active" &&
                    (revokingId === item.id ? (
                      <div className="mt-3 space-y-2 border-t pt-3">
                        <p className="text-xs font-medium">
                          Apakah Anda yakin ingin mencabut izin hak siar media untuk anak ini? Foto
                          dan nama anak tidak akan lagi dimuat di galeri publik turnamen.
                        </p>
                        <Textarea
                          value={revocationReason}
                          onChange={(event) => setRevocationReason(event.target.value)}
                          placeholder="Tuliskan alasan pencabutan yang resmi"
                        />
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setRevokingId(null);
                              setRevocationReason("");
                            }}
                          >
                            Batalkan
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => revokeConsent(item)}
                          >
                            Cabut Izin
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-3 border-destructive text-destructive"
                        onClick={() => setRevokingId(item.id)}
                      >
                        Cabut Izin
                      </Button>
                    ))}
                </div>
              ))}
          </div>
          <DialogFooter>
            <Button onClick={() => setIsAuditOpen(false)}>Tutup Audit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function CoachHome() {
  const [workspace, setWorkspace] = useState<Awaited<
    ReturnType<typeof fetchTeamWorkspaceData>
  > | null>(null);

  useEffect(() => {
    let active = true;
    void fetchTeamWorkspaceData().then((result) => {
      if (active) setWorkspace(result);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <PageHeader
        title="Dasbor Pelatih"
        subtitle={
          workspace?.hasCloudData
            ? `${workspace.ageCategory} · ${workspace.teamName}`
            : "Ringkasan mengikuti tim yang ditugaskan ke akun ini."
        }
        actions={
          <Link
            to="/app/team"
            className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground"
          >
            Buka ruang tim
          </Link>
        }
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Pemain aktif" value={workspace ? (workspace.rosterCount ?? "—") : "…"} />
        <Stat
          label="Sesi mendatang"
          value={workspace ? (workspace.upcomingSessionCount ?? "—") : "…"}
        />
        <Stat label="Tim terhubung" value={workspace?.hasCloudData ? "1" : workspace ? "0" : "…"} />
      </div>
      <Panel
        title="Ruang kerja tim"
        className="mt-6"
        action={<Users className="h-4 w-4 text-muted-foreground" />}
      >
        <p className="text-sm text-muted-foreground">
          {workspace?.hasCloudData
            ? `${workspace.teamName} · ${workspace.ageCategory}`
            : workspace
              ? "Belum ada tim yang ditugaskan kepada akun pelatih ini."
              : "Memuat data tim…"}
        </p>
      </Panel>
    </>
  );
}

function AcademyHome() {
  const [workspace, setWorkspace] = useState<Awaited<
    ReturnType<typeof fetchAcademyWorkspaceData>
  > | null>(null);

  useEffect(() => {
    let active = true;
    void fetchAcademyWorkspaceData().then((result) => {
      if (active) setWorkspace(result);
    });
    return () => {
      active = false;
    };
  }, []);

  const playerCount = workspace?.ageGroups.reduce((total, group) => total + group.enrolled, 0) ?? 0;
  return (
    <>
      <PageHeader
        title={workspace?.profile?.name ?? "Beranda Akademi"}
        subtitle={workspace?.profile?.address || "Organisasi mengikuti assignment akun aktif."}
        actions={
          <Link
            to="/app/academy"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            Pusat SSB & Legalitas
          </Link>
        }
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Pemain aktif" value={workspace ? playerCount : "…"} />
        <Stat label="Kelompok usia" value={workspace ? workspace.ageGroups.length : "…"} />
        <Stat label="Kurikulum tersimpan" value={workspace ? workspace.curriculums.length : "…"} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Kelompok usia">
          {workspace?.ageGroups.length ? (
            <ul className="divide-y">
              {workspace.ageGroups.slice(0, 4).map((group) => (
                <li key={group.id} className="flex justify-between gap-3 py-3 text-sm">
                  <span>
                    {group.ku} · {group.name}
                  </span>
                  <span className="text-muted-foreground">{group.enrolled} pemain</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-3 text-sm text-muted-foreground">
              {workspace
                ? "Belum ada kelompok usia pada organisasi ini."
                : "Memuat data organisasi…"}
            </p>
          )}
        </Panel>
        <Panel title="Membership organisasi">
          <p className="text-sm text-muted-foreground">
            {workspace?.hasCloudData
              ? "Organisasi tertaut ke akun aktif."
              : workspace
                ? "Belum ada assignment organisasi."
                : "Memuat assignment…"}
          </p>
        </Panel>
      </div>
    </>
  );
}

function GovHome({ kind }: { kind: "apssi" | "pssi" }) {
  const [requests, setRequests] = useState<AuditReviewRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<AuditReviewRequest | null>(null);
  const [reviewNotes, setReviewNotes] = useState("");
  const [isDeciding, setIsDeciding] = useState(false);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  const refreshRequests = async () => {
    const items = await fetchPendingAuditReviewRequests(kind);
    setRequests(items);
  };

  const openDocument = async (storagePath: string) => {
    setIsPreviewLoading(true);
    try {
      const url = await getVerificationDocumentPreview(storagePath);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (error) {
      toast.error("Pratinjau dokumen tidak tersedia", {
        description: error instanceof Error ? error.message : "Akses berkas ditolak.",
      });
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const decideRequest = async (decision: "verified" | "revision" | "rejected") => {
    if (!selectedRequest) return;
    setIsDeciding(true);
    try {
      if (selectedRequest.requestType) {
        await submitReviewDecision({
          applicationId: selectedRequest.id,
          organizationId: selectedRequest.organizationId,
          reviewerRole: kind,
          applicantType: "organization",
          decision,
          notes: reviewNotes.trim(),
          updateOrganization: false,
          verificationRequestId: selectedRequest.id,
        });
      } else {
        await submitReviewDecision({
          applicationId: selectedRequest.id,
          organizationId: selectedRequest.organizationId,
          reviewerRole: kind,
          applicantType: "organization",
          decision,
          notes: reviewNotes.trim(),
          updateOrganization: false,
        });
      }
      toast.success(
        decision === "verified"
          ? "Verifikasi disetujui"
          : decision === "revision"
            ? "Permintaan perbaikan dikirim"
            : "Permohonan ditolak",
      );
      setSelectedRequest(null);
      setReviewNotes("");
      await refreshRequests();
    } catch (error) {
      toast.error("Keputusan belum tersimpan", {
        description: error instanceof Error ? error.message : "Database tidak tersedia.",
      });
    } finally {
      setIsDeciding(false);
    }
  };

  useEffect(() => {
    let active = true;
    void fetchPendingAuditReviewRequests(kind)
      .then((items) => {
        if (active) setRequests(items);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [kind]);

  return (
    <>
      <PageHeader
        title={kind === "apssi" ? "Dasbor APSSI" : "Dasbor PSSI / Asprov"}
        subtitle="Data mengikuti organisasi yang ditugaskan ke akun aktif."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              to="/app/review"
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              Antrian review
            </Link>
            <Link to="/app/admin" className="rounded-lg border px-4 py-2 text-sm font-semibold">
              Persetujuan loan
            </Link>
          </div>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Stat label="Permohonan menunggu" value={isLoading ? "…" : requests.length} />
        <Stat label="Cakupan" value="Assignment organisasi" />
      </div>
      <Panel
        title="Antrean Verifikasi Keabsahan & Pemain"
        className="mt-6"
        action={<ClipboardCheck className="h-4 w-4 text-muted-foreground" />}
      >
        {requests.length ? (
          <ul className="divide-y">
            {requests.slice(0, 5).map((request) => (
              <li
                key={request.id}
                className="grid gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
              >
                <div className="min-w-0">
                  <div className="truncate font-semibold">{request.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {request.type} · {request.region} · {request.submitted}
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <StatusBadge status={request.status} />
                  {request.documents?.length ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isPreviewLoading}
                      onClick={() => setSelectedRequest(request)}
                    >
                      Periksa Dokumen
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-3 text-sm text-muted-foreground">
            {isLoading
              ? "Memuat permohonan…"
              : "Belum ada permohonan untuk assignment organisasi akun ini."}
          </p>
        )}
      </Panel>

      <Dialog
        open={selectedRequest !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedRequest(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Pratinjau Dokumen Verifikasi</DialogTitle>
            <DialogDescription>
              {selectedRequest?.name} · {selectedRequest?.type}
            </DialogDescription>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4">
              <div className="grid gap-2 rounded-md border p-3 text-sm sm:grid-cols-2">
                <div>
                  <span className="text-muted-foreground">Pemohon:</span>{" "}
                  <span className="font-semibold">{selectedRequest.name}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Wilayah:</span> {selectedRequest.region}
                </div>
                <div>
                  <span className="text-muted-foreground">Jenis:</span> {selectedRequest.type}
                </div>
                <div>
                  <span className="text-muted-foreground">Diajukan:</span>{" "}
                  {selectedRequest.submitted}
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-semibold">Dokumen keabsahan</h3>
                {selectedRequest.documents?.length ? (
                  <ul className="divide-y rounded-md border">
                    {selectedRequest.documents.map((document) => (
                      <li
                        key={document.storagePath}
                        className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium">{document.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {document.status === "pending"
                              ? "Menunggu verifikasi"
                              : document.status}
                          </div>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isPreviewLoading}
                          onClick={() => void openDocument(document.storagePath)}
                        >
                          Buka Dokumen
                        </Button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Tidak ada dokumen pendukung pada permohonan ini.
                  </p>
                )}
              </div>
              <label className="grid gap-1.5 text-sm font-medium">
                Catatan verifikator
                <textarea
                  value={reviewNotes}
                  onChange={(event) => setReviewNotes(event.target.value)}
                  rows={3}
                  maxLength={2000}
                  className="rounded-md border bg-background px-3 py-2 text-sm font-normal"
                  placeholder="Catatan untuk pemohon"
                />
              </label>
              <DialogFooter className="grid gap-2 sm:grid-cols-3">
                <Button
                  type="button"
                  disabled={isDeciding}
                  onClick={() => void decideRequest("verified")}
                >
                  Setujui Verifikasi
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={isDeciding}
                  onClick={() => void decideRequest("revision")}
                >
                  Minta Perbaikan
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={isDeciding}
                  onClick={() => void decideRequest("rejected")}
                >
                  Tolak
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function RefereeHome() {
  const [appointments, setAppointments] = useState<RefereeAppointmentItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void fetchRefereeAppointmentsData()
      .then((result) => {
        if (active) setAppointments(result.appointments);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const nextAppointment = appointments[0];
  return (
    <>
      <PageHeader
        title="Dasbor Wasit"
        subtitle="Penugasan mengikuti akun wasit aktif."
        actions={
          <Link
            to="/app/referee"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            Buka lembar pertandingan
          </Link>
        }
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Penugasan" value={isLoading ? "…" : appointments.length} />
        <Stat
          label="Menunggu konfirmasi"
          value={
            isLoading
              ? "…"
              : appointments.filter((appointment) => appointment.status === "pending").length
          }
        />
        <Stat
          label="Sudah check-in"
          value={
            isLoading ? "…" : appointments.filter((appointment) => appointment.checkedIn).length
          }
        />
      </div>
      <Panel
        title="Penugasan terkini"
        className="mt-6"
        action={<ClipboardCheck className="h-4 w-4 text-muted-foreground" />}
      >
        {nextAppointment ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="font-display text-lg font-bold">{nextAppointment.match}</div>
              <div className="mt-1 text-sm text-muted-foreground">
                {nextAppointment.venue} · {nextAppointment.date} · {nextAppointment.kickoff}
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                {nextAppointment.competition} · {nextAppointment.letterNumber}
              </div>
            </div>
            <Link
              to="/app/referee"
              className="rounded-md border px-3 py-2 text-sm font-semibold hover:bg-secondary"
            >
              Kelola DSP
            </Link>
          </div>
        ) : (
          <p className="py-3 text-sm text-muted-foreground">
            {isLoading ? "Memuat penugasan…" : "Belum ada penugasan untuk akun ini."}
          </p>
        )}
      </Panel>
    </>
  );
}

function CompetitionHome() {
  const [workspace, setWorkspace] = useState<Awaited<
    ReturnType<typeof fetchCompetitionWorkspaceData>
  > | null>(null);

  useEffect(() => {
    let active = true;
    void fetchCompetitionWorkspaceData().then((result) => {
      if (active) setWorkspace(result);
    });
    return () => {
      active = false;
    };
  }, []);

  const upcomingMatches = workspace?.matches.filter((match) => match.status !== "completed") ?? [];
  return (
    <>
      <PageHeader
        title="Dasbor Penyelenggara"
        subtitle={workspace?.organizationName ?? "Organisasi mengikuti assignment akun aktif."}
        actions={
          <Link
            to="/app/competition"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            Pusat turnamen
          </Link>
        }
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat
          label="Kompetisi organisasi"
          value={workspace ? workspace.competitions.length : "…"}
        />
        <Stat label="Pertandingan terdaftar" value={workspace ? workspace.matches.length : "…"} />
        <Stat label="Jadwal belum selesai" value={workspace ? upcomingMatches.length : "…"} />
      </div>
      <Panel
        title="Jadwal organisasi"
        className="mt-6"
        action={<Trophy className="h-4 w-4 text-muted-foreground" />}
      >
        {upcomingMatches.length ? (
          <ul className="divide-y">
            {upcomingMatches.slice(0, 3).map((match) => (
              <li key={match.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <div className="font-semibold">
                    {match.homeTeam} vs {match.awayTeam}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {match.competitionName} · {new Date(match.date).toLocaleString("id-ID")} ·{" "}
                    {match.venue}
                  </div>
                </div>
                <span className="text-xs font-medium text-muted-foreground">{match.status}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-3 text-sm text-muted-foreground">
            {workspace
              ? "Belum ada kompetisi atau pertandingan untuk organisasi ini."
              : "Memuat jadwal organisasi…"}
          </p>
        )}
      </Panel>
    </>
  );
}

function ScoutHome() {
  const [workspace, setWorkspace] = useState<Awaited<
    ReturnType<typeof fetchScoutWorkspaceData>
  > | null>(null);

  useEffect(() => {
    let active = true;
    void fetchScoutWorkspaceData().then((result) => {
      if (active) setWorkspace(result);
    });
    return () => {
      active = false;
    };
  }, []);

  const latestObservation = workspace?.observations[0];
  return (
    <>
      <PageHeader
        title="Workspace Pemandu Bakat"
        subtitle="Observasi mengikuti akun scout aktif."
        actions={
          <Link
            to="/app/scout"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            Buka Talent Radar
          </Link>
        }
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Observasi tersimpan" value={workspace ? workspace.observations.length : "…"} />
        <Stat
          label="Jadwal pertandingan publik"
          value={workspace ? workspace.agenda.length : "…"}
        />
        <Stat
          label="Observasi final"
          value={
            workspace
              ? workspace.observations.filter((item) => item.status === "Finalized").length
              : "…"
          }
        />
      </div>
      <Panel
        title="Observasi terbaru"
        className="mt-6"
        action={<Users className="h-4 w-4 text-muted-foreground" />}
      >
        {latestObservation ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-semibold">{latestObservation.playerName}</div>
              <div className="text-xs text-muted-foreground">
                {latestObservation.matchEvent} · {latestObservation.date} ·{" "}
                {latestObservation.minutesObserved} menit
              </div>
            </div>
            <span className="text-sm font-medium">{latestObservation.recommendation}</span>
          </div>
        ) : (
          <p className="py-3 text-sm text-muted-foreground">
            {workspace ? "Belum ada observasi pada akun ini." : "Memuat observasi…"}
          </p>
        )}
      </Panel>
    </>
  );
}

function ClubHome() {
  return (
    <>
      <PageHeader
        title="Pendaftaran Turnamen Klub"
        subtitle="Akses klub dibatasi untuk mengikuti kompetisi. Workspace EPA dan bursa transfer tetap nonaktif."
        actions={
          <Link
            to="/app/tournament-registration"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            Lihat turnamen
          </Link>
        }
      />
      <Panel
        title="Peserta Kompetisi"
        className="mt-6"
        action={<Trophy className="h-4 w-4 text-muted-foreground" />}
      >
        <p className="text-sm text-muted-foreground">
          Pilih turnamen yang dibuka, daftarkan tim sesuai kelompok usia, lalu pantau status
          pengajuan dari halaman pendaftaran.
        </p>
        <Link
          to="/app/tournament-registration"
          className="mt-4 inline-flex rounded-md border px-3 py-2 text-sm font-semibold hover:bg-secondary"
        >
          Buka pendaftaran turnamen
        </Link>
      </Panel>
    </>
  );
}

function AdminHome() {
  const [membershipData, setMembershipData] = useState<Awaited<
    ReturnType<typeof fetchAdminOrganizationMemberships>
  > | null>(null);
  const [auditCount, setAuditCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    void fetchAdminOrganizationMemberships().then((result) => {
      if (active) setMembershipData(result);
    });
    void fetchAdminAuditLogs().then((logs) => {
      if (active) setAuditCount(logs.length);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <PageHeader
        title="Administrasi Platform"
        subtitle="Assignment organisasi dan jejak audit."
        actions={
          <Link
            to="/app/admin"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            Buka Konsol Admin
          </Link>
        }
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat
          label="Pengguna terdaftar"
          value={membershipData ? membershipData.users.length : "…"}
        />
        <Stat
          label="Assignment organisasi"
          value={membershipData ? membershipData.memberships.length : "…"}
        />
        <Stat label="Catatan audit dimuat" value={auditCount === null ? "…" : auditCount} />
      </div>
      <Panel
        title="Operasi administrasi"
        className="mt-6"
        action={<Activity className="h-4 w-4 text-muted-foreground" />}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm">
            <ShieldCheck className="h-4 w-4 text-primary" /> Kelola assignment role ke organisasi
          </div>
          <Link to="/app/admin" className="text-sm font-semibold text-accent">
            Buka panel RBAC
          </Link>
        </div>
      </Panel>
    </>
  );
}

function Dashboard() {
  const { role, isLoadingRoles } = useRole();
  if (isLoadingRoles) {
    return <p role="status" className="p-6 text-sm text-muted-foreground">Memuat konteks peran...</p>;
  }
  if (role === "parent") return <ParentHome />;
  if (role === "coach") return <CoachHome />;
  if (role === "academy") return <Navigate to="/app/academy" replace />;
  if (role === "apssi" || role === "pssi") return <GovHome kind={role} />;
  if (role === "referee") return <RefereeHome />;
  if (role === "competition") return <CompetitionHome />;
  if (role === "scout") return <ScoutHome />;
  if (role === "club") return <ClubHome />;
  if (role === "admin") return <AdminHome />;
  return <PlayerHome />;
}

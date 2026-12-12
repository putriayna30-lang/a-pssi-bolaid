import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Award, Barcode, ClipboardCheck, Clock, Flame, Plus, Save, Share2, Sparkles, UserPlus, Users, Zap } from "lucide-react";

import { FieldAttendanceScannerModal } from "@/components/boladid/field-attendance-scanner";
import { PageHeader, Panel, Stat } from "@/components/boladid/ui-bits";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { assignPlayerToTeamRoster, fetchTeamWorkspaceData, type TeamRosterPlayer } from "@/lib/data-adapter";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/team")({
  head: () => ({
    meta: [
      { title: "Ruang Kerja Pelatih & Filanesia — A-PSSI BoladID" },
      { name: "description", content: "Perencana sesi latihan 90 menit Filanesia, papan taktik interaktif, dan absensi tim." },
      { property: "og:title", content: "Ruang Kerja Pelatih & Filanesia — A-PSSI BoladID" },
      { property: "og:description", content: "Perencana sesi latihan 90 menit Filanesia, papan taktik interaktif, dan absensi tim." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Page,
});

type Mark = "hadir" | "izin" | "absen";
type Dimension = "teknik" | "taktik" | "fisik" | "mental" | "sosial";
type FilanesiaReport = Record<Dimension, number> & { note: string; target: string };

type PhaseCategory = "Pemanasan" | "Inti 1" | "Inti 2 (Game)" | "Refleksi";
interface TrainingPhase {
  id: string;
  name: string;
  category: PhaseCategory;
  durationMinutes: number;
  objective: string;
  drillName: string;
  description: string;
  equipment: string[];
  coachingPoints: string[];
}

interface TacticalSlot {
  id: string;
  positionCode: string;
  positionLabel: string;
  topPercent: number;
  leftPercent: number;
  playerId: string | null;
  playerRoleDesc: string;
}

type MatchFormat = "5v5" | "7v7" | "9v9" | "11v11";

interface FormationProfile {
  id: string;
  name: string;
  format: MatchFormat;
  ageCategory: string;
  philosophy: string;
  attackingFocus: string;
  defendingFocus: string;
  slots: TacticalSlot[];
}

const dimensions: Array<{ key: Dimension; label: string; details: string }> = [
  { key: "teknik", label: "Teknik", details: "Passing, sentuhan pertama, dribel, penyelesaian akhir" },
  { key: "taktik", label: "Taktik", details: "Pemindaian sebelum menerima bola, posisi, transisi" },
  { key: "fisik", label: "Fisik", details: "Kecepatan, kelincahan, daya tahan" },
  { key: "mental", label: "Mental", details: "Fokus, keberanian berduel, pantang menyerah" },
  { key: "sosial", label: "Sosial", details: "Komunikasi lapangan, respek kepada wasit dan rekan" },
];

const initialReport: FilanesiaReport = { teknik: 78, taktik: 72, fisik: 70, mental: 80, sosial: 85, note: "", target: "" };

const initialPhases: TrainingPhase[] = [
  { id: "f1", name: "Fase 1: Pemanasan & Rondo Dinamis", category: "Pemanasan", durationMinutes: 15, objective: "Aktivasi neuromuskular dan kecepatan sirkulasi bola", drillName: "Rondo 4v2 Sentuhan Cepat", description: "Grid 10x10 meter. Empat pemain luar mempertahankan bola maksimal dua sentuhan.", equipment: ["8 Bola No. 5", "12 Marker", "Rompi 2 Warna"], coachingPoints: ["Orientasi tubuh terbuka sebelum bola tiba", "Scanning bahu setiap 3 detik", "Komunikasi vokal jelas"] },
  { id: "f2", name: "Fase 2: Latihan Inti I", category: "Inti 1", durationMinutes: 25, objective: "Build-up dari belakang melawan blok tengah", drillName: "Sirkulasi 3 Bek + 2 Gelandang Poros", description: "Mengalirkan bola dari kiper ke gelandang melalui rotasi bek sayap.", equipment: ["10 Cone", "3 Manekin", "Kamera Perekam Veo"], coachingPoints: ["Jarak antarpemain 12–15 meter", "Umpan front foot", "Dukungan segitiga"] },
  { id: "f3", name: "Fase 3: Latihan Inti II", category: "Inti 2 (Game)", durationMinutes: 35, objective: "Simulasi pertandingan dengan batas area", drillName: "SSG 8v8 Lapangan Dipersempit", description: "Lapangan 60x45 meter. Setelah merebut bola, tembakan harus dilakukan dalam lima detik.", equipment: ["2 Gawang Bergerak", "Bola Resmi", "Papan Skor"], coachingPoints: ["Counter-press saat kehilangan bola", "Eksploitasi celah", "Komunikasi vertikal"] },
  { id: "f4", name: "Fase 4: Refleksi & Pendinginan", category: "Refleksi", durationMinutes: 15, objective: "Penurunan detak jantung dan refleksi kognitif", drillName: "Jogging, Statis Stretching & Circle Feedback", description: "Pelatih memancing pertanyaan untuk mengevaluasi momen tembus pertahanan lawan.", equipment: ["Tas P3K", "Papan Klip Taktik"], coachingPoints: ["Hidrasi cukup", "Evaluasi antarpemain", "Catat RPE ke Paspor"] },
];

const formationsCatalog: FormationProfile[] = [
  {
    id: "5-diamond", name: "1-2-1 Diamond", format: "5v5", ageCategory: "KU-8 & KU-9",
    philosophy: "Sentuhan bola, duel 1v1, dan keberanian menembak.", attackingFocus: "Poros tengah, sayap melebar, dan transisi dua sentuhan.", defendingFocus: "Tutup jalur tembak dan turun kompak ke belakang garis bola.",
    slots: [
      { id: "5-1", positionCode: "GK", positionLabel: "Kiper", topPercent: 86, leftPercent: 50, playerId: null, playerRoleDesc: "Kiper Aktif" },
      { id: "5-2", positionCode: "CB", positionLabel: "Bek Sentral", topPercent: 66, leftPercent: 50, playerId: null, playerRoleDesc: "Penyapu & Umpan Pertama" },
      { id: "5-3", positionCode: "LMF", positionLabel: "Sayap Kiri", topPercent: 44, leftPercent: 22, playerId: null, playerRoleDesc: "Dribbler & Umpan Silang" },
      { id: "5-4", positionCode: "RMF", positionLabel: "Sayap Kanan", topPercent: 44, leftPercent: 78, playerId: null, playerRoleDesc: "Dribbler & Umpan Silang" },
      { id: "5-5", positionCode: "CF", positionLabel: "Penyerang", topPercent: 20, leftPercent: 50, playerId: null, playerRoleDesc: "Finisher & Target" },
    ],
  },
  {
    id: "5-box", name: "2-2 Kotak", format: "5v5", ageCategory: "KU-8 & KU-9",
    philosophy: "Keseimbangan dua bek dan dua penyerang untuk rotasi posisi dasar.", attackingFocus: "Penyerang bertukar posisi dan membuka kanal samping.", defendingFocus: "Bek saling meng-cover dan menjaga dua garis horizontal.",
    slots: [
      { id: "5b-1", positionCode: "GK", positionLabel: "Kiper", topPercent: 86, leftPercent: 50, playerId: null, playerRoleDesc: "Kiper" },
      { id: "5b-2", positionCode: "LCB", positionLabel: "Bek Kiri", topPercent: 64, leftPercent: 32, playerId: null, playerRoleDesc: "Bek" },
      { id: "5b-3", positionCode: "RCB", positionLabel: "Bek Kanan", topPercent: 64, leftPercent: 68, playerId: null, playerRoleDesc: "Bek" },
      { id: "5b-4", positionCode: "LF", positionLabel: "Depan Kiri", topPercent: 24, leftPercent: 32, playerId: null, playerRoleDesc: "Penyerang" },
      { id: "5b-5", positionCode: "RF", positionLabel: "Depan Kanan", topPercent: 24, leftPercent: 68, playerId: null, playerRoleDesc: "Penyerang" },
    ],
  },
  {
    id: "7-pyramid", name: "2-3-1 Standar Filanesia", format: "7v7", ageCategory: "KU-10 & KU-11",
    philosophy: "Segitiga konstan antara bek, poros tengah, dan sayap.", attackingFocus: "Gelandang tengah menjadi dirigen, sayap bergerak vertikal.", defendingFocus: "Poros melindungi bek dan semua lini turun kompak saat ditekan.",
    slots: [
      { id: "7-1", positionCode: "GK", positionLabel: "Kiper", topPercent: 86, leftPercent: 50, playerId: null, playerRoleDesc: "Sweeper Keeper" },
      { id: "7-2", positionCode: "LCB", positionLabel: "Bek Tengah L", topPercent: 68, leftPercent: 34, playerId: null, playerRoleDesc: "Bek Sirkulasi" },
      { id: "7-3", positionCode: "RCB", positionLabel: "Bek Tengah R", topPercent: 68, leftPercent: 66, playerId: null, playerRoleDesc: "Bek Sirkulasi" },
      { id: "7-4", positionCode: "LM", positionLabel: "Sayap Kiri", topPercent: 44, leftPercent: 18, playerId: null, playerRoleDesc: "Flank Runner" },
      { id: "7-5", positionCode: "CMF", positionLabel: "Poros Tengah", topPercent: 46, leftPercent: 50, playerId: null, playerRoleDesc: "Playmaker Sentral" },
      { id: "7-6", positionCode: "RM", positionLabel: "Sayap Kanan", topPercent: 44, leftPercent: 82, playerId: null, playerRoleDesc: "Flank Runner" },
      { id: "7-7", positionCode: "CF", positionLabel: "Ujung Tombak", topPercent: 18, leftPercent: 50, playerId: null, playerRoleDesc: "Finisher" },
    ],
  },
  {
    id: "7-pyramid-alt", name: "3-2-1 Piramida", format: "7v7", ageCategory: "KU-10 & KU-11",
    philosophy: "Stabilitas tiga bek dan counter-attack cepat.", attackingFocus: "Bek sayap overlap bergantian dan gelandang menahan tempo.", defendingFocus: "Tiga bek menjaga zona kotak penalti secara rapat.",
    slots: [
      { id: "7p-1", positionCode: "GK", positionLabel: "Kiper", topPercent: 86, leftPercent: 50, playerId: null, playerRoleDesc: "Kiper" },
      { id: "7p-2", positionCode: "LB", positionLabel: "Bek Kiri", topPercent: 68, leftPercent: 22, playerId: null, playerRoleDesc: "Bek Sayap" },
      { id: "7p-3", positionCode: "CB", positionLabel: "Bek Sentral", topPercent: 72, leftPercent: 50, playerId: null, playerRoleDesc: "Palang Pintu" },
      { id: "7p-4", positionCode: "RB", positionLabel: "Bek Kanan", topPercent: 68, leftPercent: 78, playerId: null, playerRoleDesc: "Bek Sayap" },
      { id: "7p-5", positionCode: "LCM", positionLabel: "Gelandang L", topPercent: 46, leftPercent: 36, playerId: null, playerRoleDesc: "Box-to-box" },
      { id: "7p-6", positionCode: "RCM", positionLabel: "Gelandang R", topPercent: 46, leftPercent: 64, playerId: null, playerRoleDesc: "Penyeimbang" },
      { id: "7p-7", positionCode: "CF", positionLabel: "Penyerang", topPercent: 18, leftPercent: 50, playerId: null, playerRoleDesc: "Target Man" },
    ],
  },
  {
    id: "9-323", name: "3-2-3 Transisi", format: "9v9", ageCategory: "KU-12 & KU-13",
    philosophy: "Jembatan menuju lapangan penuh dengan pressing garis tinggi.", attackingFocus: "Trisula penyerang membentangkan pertahanan lawan.", defendingFocus: "Blok tengah mengunci poros lawan dan menutup jalur umpan.",
    slots: [
      { id: "9-1", positionCode: "GK", positionLabel: "Kiper", topPercent: 86, leftPercent: 50, playerId: null, playerRoleDesc: "Sweeper Keeper" },
      { id: "9-2", positionCode: "LCB", positionLabel: "Bek Kiri", topPercent: 72, leftPercent: 24, playerId: null, playerRoleDesc: "Wide Stopper" },
      { id: "9-3", positionCode: "CB", positionLabel: "Bek Sentral", topPercent: 74, leftPercent: 50, playerId: null, playerRoleDesc: "Komando" },
      { id: "9-4", positionCode: "RCB", positionLabel: "Bek Kanan", topPercent: 72, leftPercent: 76, playerId: null, playerRoleDesc: "Wide Stopper" },
      { id: "9-5", positionCode: "DM", positionLabel: "Gelandang Bertahan", topPercent: 52, leftPercent: 38, playerId: null, playerRoleDesc: "Anchor" },
      { id: "9-6", positionCode: "AM", positionLabel: "Gelandang Serang", topPercent: 44, leftPercent: 62, playerId: null, playerRoleDesc: "Playmaker" },
      { id: "9-7", positionCode: "LW", positionLabel: "Sayap Kiri", topPercent: 22, leftPercent: 20, playerId: null, playerRoleDesc: "Winger" },
      { id: "9-8", positionCode: "CF", positionLabel: "Penyerang Tengah", topPercent: 16, leftPercent: 50, playerId: null, playerRoleDesc: "Finisher" },
      { id: "9-9", positionCode: "RW", positionLabel: "Sayap Kanan", topPercent: 22, leftPercent: 80, playerId: null, playerRoleDesc: "Inside Forward" },
    ],
  },
  {
    id: "9-332", name: "3-3-2 Penguasaan", format: "9v9", ageCategory: "KU-12 & KU-13",
    philosophy: "Dominasi sentral melalui trio gelandang dan duet penyerang.", attackingFocus: "Sirkulasi horizontal lalu umpan terobosan ke duet striker.", defendingFocus: "Trio gelandang memotong jalur umpan langsung lawan.",
    slots: [
      { id: "9c-1", positionCode: "GK", positionLabel: "Kiper", topPercent: 86, leftPercent: 50, playerId: null, playerRoleDesc: "Kiper" },
      { id: "9c-2", positionCode: "LCB", positionLabel: "Bek Kiri", topPercent: 72, leftPercent: 24, playerId: null, playerRoleDesc: "Bek" },
      { id: "9c-3", positionCode: "CB", positionLabel: "Bek Tengah", topPercent: 74, leftPercent: 50, playerId: null, playerRoleDesc: "Bek" },
      { id: "9c-4", positionCode: "RCB", positionLabel: "Bek Kanan", topPercent: 72, leftPercent: 76, playerId: null, playerRoleDesc: "Bek" },
      { id: "9c-5", positionCode: "LM", positionLabel: "Gelandang Kiri", topPercent: 48, leftPercent: 20, playerId: null, playerRoleDesc: "Gelandang Sisi" },
      { id: "9c-6", positionCode: "CM", positionLabel: "Gelandang Tengah", topPercent: 50, leftPercent: 50, playerId: null, playerRoleDesc: "Dirigen" },
      { id: "9c-7", positionCode: "RM", positionLabel: "Gelandang Kanan", topPercent: 48, leftPercent: 80, playerId: null, playerRoleDesc: "Gelandang Sisi" },
      { id: "9c-8", positionCode: "CF1", positionLabel: "Striker 1", topPercent: 18, leftPercent: 38, playerId: null, playerRoleDesc: "Target Man" },
      { id: "9c-9", positionCode: "CF2", positionLabel: "Striker 2", topPercent: 18, leftPercent: 62, playerId: null, playerRoleDesc: "Second Striker" },
    ],
  },
  {
    id: "11-433", name: "4-3-3 Filanesia", format: "11v11", ageCategory: "KU-14+",
    philosophy: "Penguasaan bola progresif, rotasi gelandang, dan tusukan sayap.", attackingFocus: "Fullback overlap saat winger memotong ke kotak penalti.", defendingFocus: "Blok dua dan pressing lima detik pertama setelah kehilangan bola.",
    slots: [
      { id: "11-1", positionCode: "GK", positionLabel: "Kiper", topPercent: 86, leftPercent: 50, playerId: null, playerRoleDesc: "Sweeper Keeper" },
      { id: "11-2", positionCode: "RB", positionLabel: "Bek Kanan", topPercent: 68, leftPercent: 85, playerId: null, playerRoleDesc: "Attacking Fullback" },
      { id: "11-3", positionCode: "CB", positionLabel: "Bek Tengah R", topPercent: 72, leftPercent: 62, playerId: null, playerRoleDesc: "Ball-Playing Defender" },
      { id: "11-4", positionCode: "CB", positionLabel: "Bek Tengah L", topPercent: 72, leftPercent: 38, playerId: null, playerRoleDesc: "Stopper Fisik" },
      { id: "11-5", positionCode: "LB", positionLabel: "Bek Kiri", topPercent: 68, leftPercent: 15, playerId: null, playerRoleDesc: "Inverted Fullback" },
      { id: "11-6", positionCode: "DMF", positionLabel: "Gelandang Bertahan", topPercent: 52, leftPercent: 50, playerId: null, playerRoleDesc: "Anchor / Holding" },
      { id: "11-7", positionCode: "CMF", positionLabel: "Gelandang Tengah R", topPercent: 40, leftPercent: 68, playerId: null, playerRoleDesc: "Box-to-Box" },
      { id: "11-8", positionCode: "AMF", positionLabel: "Gelandang Serang L", topPercent: 38, leftPercent: 32, playerId: null, playerRoleDesc: "Advanced Playmaker" },
      { id: "11-9", positionCode: "RWF", positionLabel: "Sayap Kanan", topPercent: 18, leftPercent: 82, playerId: null, playerRoleDesc: "Inside Forward" },
      { id: "11-10", positionCode: "CF", positionLabel: "Penyerang Tengah", topPercent: 14, leftPercent: 50, playerId: null, playerRoleDesc: "Poacher / Target" },
      { id: "11-11", positionCode: "LWF", positionLabel: "Sayap Kiri", topPercent: 18, leftPercent: 18, playerId: null, playerRoleDesc: "Winger" },
    ],
  },
  {
    id: "11-4231", name: "4-2-3-1 Keseimbangan", format: "11v11", ageCategory: "KU-14+",
    philosophy: "Double pivot untuk stabilitas dan nomor 10 sebagai pengatur serangan.", attackingFocus: "Nomor 10 mengeksploitasi ruang di belakang gelandang lawan.", defendingFocus: "Dua poros menutup koridor sentral dan umpan vertikal.",
    slots: [
      { id: "11b-1", positionCode: "GK", positionLabel: "Kiper", topPercent: 86, leftPercent: 50, playerId: null, playerRoleDesc: "Kiper" },
      { id: "11b-2", positionCode: "RB", positionLabel: "Bek Kanan", topPercent: 68, leftPercent: 85, playerId: null, playerRoleDesc: "Wingback" },
      { id: "11b-3", positionCode: "CB", positionLabel: "Bek Tengah R", topPercent: 72, leftPercent: 62, playerId: null, playerRoleDesc: "Cover" },
      { id: "11b-4", positionCode: "CB", positionLabel: "Bek Tengah L", topPercent: 72, leftPercent: 38, playerId: null, playerRoleDesc: "Stopper" },
      { id: "11b-5", positionCode: "LB", positionLabel: "Bek Kiri", topPercent: 68, leftPercent: 15, playerId: null, playerRoleDesc: "Wingback" },
      { id: "11b-6", positionCode: "DMF", positionLabel: "Poros 1", topPercent: 54, leftPercent: 62, playerId: null, playerRoleDesc: "Ball Winner" },
      { id: "11b-7", positionCode: "DMF", positionLabel: "Poros 2", topPercent: 54, leftPercent: 38, playerId: null, playerRoleDesc: "Deep Playmaker" },
      { id: "11b-8", positionCode: "RAM", positionLabel: "Gelandang Kanan", topPercent: 34, leftPercent: 78, playerId: null, playerRoleDesc: "Wide Attacker" },
      { id: "11b-9", positionCode: "CAM", positionLabel: "Playmaker", topPercent: 30, leftPercent: 50, playerId: null, playerRoleDesc: "Nomor 10" },
      { id: "11b-10", positionCode: "LAM", positionLabel: "Gelandang Kiri", topPercent: 34, leftPercent: 22, playerId: null, playerRoleDesc: "Wide Attacker" },
      { id: "11b-11", positionCode: "CF", positionLabel: "Ujung Tombak", topPercent: 14, leftPercent: 50, playerId: null, playerRoleDesc: "Target Man" },
    ],
  },
];

function Page() {
  const [workspaceData, setWorkspaceData] = useState<Awaited<ReturnType<typeof fetchTeamWorkspaceData>> | null>(null);
  const [activeTab, setActiveTab] = useState("tactics");
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const [isBarcodeScannerOpen, setIsBarcodeScannerOpen] = useState(false);
  const [isAddRosterOpen, setIsAddRosterOpen] = useState(false);
  const [rosterBidNumber, setRosterBidNumber] = useState("");
  const [rosterJerseyNumber, setRosterJerseyNumber] = useState(1);
  const [rosterPosition, setRosterPosition] = useState("Gelandang");
  const [isAddingRoster, setIsAddingRoster] = useState(false);
  const [evaluatingPlayer, setEvaluatingPlayer] = useState<TeamRosterPlayer | null>(null);
  const [filanesia, setFilanesia] = useState<FilanesiaReport>(initialReport);
  const [phases, setPhases] = useState<TrainingPhase[]>(initialPhases);
  const [isAddPhaseOpen, setIsAddPhaseOpen] = useState(false);
  const [newPhase, setNewPhase] = useState<Partial<TrainingPhase>>({ name: "Drill Tambahan", category: "Inti 1", durationMinutes: 15, drillName: "", objective: "", description: "" });
  const [selectedFormat, setSelectedFormat] = useState<MatchFormat>("11v11");
  const [selectedFormationId, setSelectedFormationId] = useState("11-433");
  const availableFormations = formationsCatalog.filter((formation) => formation.format === selectedFormat);
  const currentFormation = formationsCatalog.find((formation) => formation.id === selectedFormationId) ?? formationsCatalog[0]!;
  const playerRoster = workspaceData?.roster ?? [];
  const getAssignedPlayerName = (playerId: string | null) =>
    playerRoster.find((player) => player.id === playerId)?.name ?? (playerId ? "Pemain tidak lagi aktif" : "Belum dipilih");
  const [activeSlot, setActiveSlot] = useState<TacticalSlot | null>(null);
  const [tacticalSlots, setTacticalSlots] = useState<TacticalSlot[]>(currentFormation.slots);
  const [attackingNote, setAttackingNote] = useState(currentFormation.attackingFocus);
  const [defendingNote, setDefendingNote] = useState(currentFormation.defendingFocus);

  const refreshTeamWorkspace = async () => {
    const data = await fetchTeamWorkspaceData();
    setWorkspaceData(data);
  };

  useEffect(() => {
    let isMounted = true;
    void fetchTeamWorkspaceData().then((data) => {
      if (isMounted) setWorkspaceData(data);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleAddRosterPlayer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!workspaceData?.teamId) {
      toast.error("Tim pelatih belum terhubung.");
      return;
    }
    if (!rosterBidNumber.trim() || rosterJerseyNumber < 1 || rosterJerseyNumber > 99) {
      toast.error("Lengkapi Football ID dan nomor punggung 1–99.");
      return;
    }
    setIsAddingRoster(true);
    try {
      await assignPlayerToTeamRoster({
        teamId: workspaceData.teamId,
        bidNumber: rosterBidNumber,
        jerseyNumber: rosterJerseyNumber,
        position: rosterPosition,
      });
      await refreshTeamWorkspace();
      setIsAddRosterOpen(false);
      setRosterBidNumber("");
      setRosterJerseyNumber(1);
      setRosterPosition("Gelandang");
      toast.success("Pemain berhasil ditambahkan ke skuad tim");
    } catch (error) {
      toast.error("Pemain belum dapat ditambahkan", {
        description: error instanceof Error ? error.message : "Database tidak tersedia.",
      });
    } finally {
      setIsAddingRoster(false);
    }
  };
  const countHadir = Object.values(marks).filter((mark) => mark === "hadir").length;
  const totalDuration = phases.reduce((total, phase) => total + phase.durationMinutes, 0);

  const handleFormatChange = (format: MatchFormat) => {
    setSelectedFormat(format);
    const firstFormation = formationsCatalog.find((formation) => formation.format === format);
    if (!firstFormation) return;
    setSelectedFormationId(firstFormation.id);
    setTacticalSlots(firstFormation.slots);
    setAttackingNote(firstFormation.attackingFocus);
    setDefendingNote(firstFormation.defendingFocus);
    setActiveSlot(null);
    toast.info(`Format dialihkan ke ${format} (${firstFormation.ageCategory})`);
  };

  const handleFormationChange = (formationId: string) => {
    const formation = formationsCatalog.find((item) => item.id === formationId);
    if (!formation) return;
    setSelectedFormationId(formation.id);
    setTacticalSlots(formation.slots);
    setAttackingNote(formation.attackingFocus);
    setDefendingNote(formation.defendingFocus);
    setActiveSlot(null);
    toast.info(`Formasi diubah ke ${formation.name}`);
  };

  const handleAssignPlayer = (playerId: string) => {
    if (!activeSlot) return;
    const assignedPlayerId = playerId || null;
    const assignedPlayer = playerRoster.find((player) => player.id === assignedPlayerId);
    setTacticalSlots((current) => current.map((slot) => slot.id === activeSlot.id ? { ...slot, playerId: assignedPlayerId } : slot));
    setActiveSlot((current) => current ? { ...current, playerId: assignedPlayerId } : null);
    if (assignedPlayer) toast.success(`${assignedPlayer.name} ditempatkan pada posisi ${activeSlot.positionCode}`);
  };

  const handleSavePlanner = () => toast.success("Rencana Sesi Filanesia Berhasil Diterbitkan!", { description: "Jadwal dan drill tersinkronisasi ke Paspor Digital Pemain dan Wali." });

  const submitPhase = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newPhase.drillName?.trim()) { toast.error("Nama drill wajib diisi"); return; }
    const category = newPhase.category ?? "Inti 1";
    const phaseToAdd: TrainingPhase = {
      id: `f-${Date.now()}`,
      name: `Drill Tambahan: ${newPhase.drillName.trim()}`,
      category,
      durationMinutes: Number(newPhase.durationMinutes) || 15,
      objective: newPhase.objective?.trim() || "Penyempurnaan taktis Filanesia",
      drillName: newPhase.drillName.trim(),
      description: newPhase.description?.trim() || "Latihan adaptasi lapangan.",
      equipment: ["Marker", "Bola No. 5", "Rompi"],
      coachingPoints: ["Komunikasi aktif", "Disiplin posisi", "Kecepatan eksekusi"],
    };
    setPhases((current) => [...current, phaseToAdd]);
    setIsAddPhaseOpen(false);
    setNewPhase({ name: "Drill Tambahan", category: "Inti 1", durationMinutes: 15, drillName: "", objective: "", description: "" });
    toast.success("Drill berhasil ditambahkan ke rencana sesi.");
  };

  return (
    <>
      <PageHeader title="Ruang Kerja Pelatih & Filanesia" subtitle={`${workspaceData?.ageCategory ? `${workspaceData.ageCategory} · ` : ""}${workspaceData?.teamName ?? "Memuat tim..."}`} actions={<div className="flex flex-wrap items-center gap-2">{workspaceData ? <Badge variant={workspaceData.hasCloudData ? "default" : "outline"}>{workspaceData.hasCloudData ? "Tersinkron Cloud" : "Tim belum terhubung"}</Badge> : <Badge variant="outline">Memuat status...</Badge>}<Button onClick={() => setIsBarcodeScannerOpen(true)} className="gap-2 bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"><Barcode className="h-4 w-4" /> Presensi Barcode Lapangan</Button><Button variant="outline" size="sm" onClick={() => toast.info("Lembar Taktik & Jadwal diekspor")}><Share2 className="mr-1.5 h-4 w-4" />Ekspor Lembar Sesi</Button><Button size="sm" onClick={handleSavePlanner}><Save className="mr-1.5 h-4 w-4" />Simpan & Sinkronisasi</Button></div>} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Pemain Aktif" value={workspaceData?.rosterCount ?? "—"} hint={workspaceData?.ageCategory || "Roster tim"} />
        <Stat label="Durasi Sesi Hari Ini" value={`${totalDuration} Menit`} hint="Fase Standar PSSI" />
        <Stat label="Beban Sesi (RPE)" value="7.5 / 10" hint="Intensitas Transisi" />
        <Stat label="Format Pertandingan" value={selectedFormat} hint={`${currentFormation.name} · ${tacticalSlots.length} pemain`} />
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-6 space-y-6">
        <TabsList className="grid h-auto w-full max-w-2xl grid-cols-1 sm:grid-cols-3"><TabsTrigger value="planner" className="min-h-11 gap-1.5"><Clock className="h-4 w-4 text-accent" />Perencana Sesi</TabsTrigger><TabsTrigger value="tactics" className="min-h-11 gap-1.5"><Zap className="h-4 w-4 text-primary" />Papan Taktik</TabsTrigger><TabsTrigger value="roster" className="min-h-11 gap-1.5"><Users className="h-4 w-4 text-success" />Roster & Presensi</TabsTrigger></TabsList>

        <TabsContent value="planner" className="space-y-6">
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-primary/20 bg-primary/5 p-4 sm:flex-row sm:items-center"><div className="flex items-center gap-3"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground"><Flame className="h-5 w-5" /></div><div><h3 className="font-semibold">Menembus Pertahanan Rendah & Transisi Kilat</h3><p className="text-xs text-muted-foreground">Fase Development U-13 s.d U-16 · Target: dua peluang gol dari sayap per 15 menit</p></div></div><div className="flex flex-wrap gap-2"><Badge variant="outline" className="border-primary text-primary">Standar PSSI 90 Menit</Badge><Button size="sm" variant="outline" onClick={() => setIsAddPhaseOpen(true)}><Plus className="mr-1 h-4 w-4" />Tambah Drill</Button></div></div>
          <div className="grid gap-4 lg:grid-cols-2">{phases.map((phase) => (
            <Panel key={phase.id} title={phase.name}>
              <div className="mb-3 flex items-center justify-between gap-3"><Badge variant="secondary">{phase.category}</Badge><span className="text-xs font-bold text-muted-foreground">{phase.durationMinutes} Menit</span></div>
              <div className="space-y-3 text-sm"><div><span className="text-xs font-bold uppercase text-muted-foreground">Tujuan Latihan</span><p className="mt-1 font-medium">{phase.objective}</p></div><div><span className="text-xs font-bold uppercase text-muted-foreground">Drill</span><p className="mt-1">{phase.drillName}</p></div><div className="rounded-lg border bg-secondary/30 p-3 text-xs text-muted-foreground"><strong className="text-foreground">Deskripsi:</strong> {phase.description}</div><div><span className="text-xs font-bold uppercase text-muted-foreground">Poin Kepelatihan</span><ul className="mt-1.5 space-y-1">{phase.coachingPoints.map((point) => <li key={point} className="text-xs">• {point}</li>)}</ul></div><div className="flex flex-wrap gap-1.5 border-t pt-3">{phase.equipment.map((equipment) => <Badge key={equipment} variant="secondary">{equipment}</Badge>)}</div></div>
            </Panel>
          ))}</div>
        </TabsContent>

        <TabsContent value="tactics" className="space-y-6">
          <div className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-lg font-bold">Papan Formasi & Instruksi Taktikal</h3>
              <p className="mt-1 text-xs text-muted-foreground">Pilih format lapangan, formasi, pemain, dan peran taktis individual.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(["5v5", "7v7", "9v9", "11v11"] as MatchFormat[]).map((format) => (
                  <Button key={format} size="sm" variant={selectedFormat === format ? "default" : "outline"} onClick={() => handleFormatChange(format)}>{format}</Button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-bold uppercase text-muted-foreground">Formasi {selectedFormat}</p>
              <div className="flex flex-wrap gap-2">
                {availableFormations.map((formation) => (
                  <Button key={formation.id} size="sm" variant={selectedFormationId === formation.id ? "secondary" : "outline"} onClick={() => handleFormationChange(formation.id)}>{formation.name}</Button>
                ))}
              </div>
            </div>
          </div>
          <div className="grid gap-6 lg:grid-cols-12"><div className="lg:col-span-8"><Panel title={`${currentFormation.name} · ${selectedFormat}`} subtitle={`${currentFormation.ageCategory} — ${currentFormation.philosophy}`}><div className="relative mx-auto aspect-[3/4] max-w-lg overflow-hidden rounded-xl border-4 border-primary-foreground/20 bg-success shadow-lg"><svg className="absolute inset-0 h-full w-full fill-none stroke-primary-foreground/50" viewBox="0 0 400 520" aria-label="Lapangan taktik"><rect x="20" y="20" width="360" height="480" strokeWidth="2.5" /><line x1="20" y1="260" x2="380" y2="260" strokeWidth="2" /><circle cx="200" cy="260" r="50" strokeWidth="2" /><circle cx="200" cy="260" r="2.5" fill="currentColor" /><rect x="90" y="20" width="220" height="85" strokeWidth="2" /><rect x="90" y="415" width="220" height="85" strokeWidth="2" /></svg>{tacticalSlots.map((slot) => { const isSelected = activeSlot?.id === slot.id; return <button key={slot.id} type="button" onClick={() => setActiveSlot(slot)} style={{ top: `${slot.topPercent}%`, left: `${slot.leftPercent}%` }} className={cn("absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center transition-transform", isSelected && "z-20 scale-110")}><span className={cn("grid h-10 w-10 place-items-center rounded-full border-2 border-primary-foreground text-xs font-bold shadow", isSelected ? "bg-accent text-accent-foreground" : slot.positionCode === "GK" ? "bg-gold text-gold-foreground" : "bg-primary text-primary-foreground")}>{slot.positionCode}</span><span className="mt-1 rounded bg-foreground px-1.5 py-0.5 text-[10px] font-semibold text-background">{getAssignedPlayerName(slot.playerId).split(" ")[0]}</span></button>; })}</div></Panel></div>
            <div className="space-y-4 lg:col-span-4"><Panel title="Detail Penempatan Slot">{activeSlot ? <div className="space-y-4"><div className="rounded-lg border bg-accent/10 p-3"><Badge className="bg-accent text-accent-foreground">{activeSlot.positionCode}</Badge><h4 className="mt-2 font-bold">{getAssignedPlayerName(activeSlot.playerId)}</h4><p className="text-xs text-muted-foreground">{activeSlot.positionLabel} · {activeSlot.playerRoleDesc}</p></div><label className="grid gap-2 text-xs font-bold uppercase text-muted-foreground">Ganti Pemain dari Skuad<select className="min-h-11 w-full rounded-md border bg-background px-3 py-2 text-sm normal-case text-foreground" value={activeSlot.playerId ?? ""} onChange={(event) => handleAssignPlayer(event.target.value)}><option value="">Belum dipilih</option>{playerRoster.map((player) => <option key={player.id} value={player.id}>{player.name} ({player.position ?? "Posisi belum tercatat"})</option>)}</select></label></div> : <p className="p-6 text-center text-xs text-muted-foreground">Klik posisi di lapangan untuk melihat atau mengganti pemain.</p>}</Panel>
              <Panel title="Prinsip 3 Momen Filanesia"><div className="space-y-3 text-xs"><div><span className="font-bold text-primary">Saat Menguasai Bola</span><Textarea value={attackingNote} onChange={(event) => setAttackingNote(event.target.value)} rows={2} className="mt-1" /></div><div><span className="font-bold text-destructive">Saat Kehilangan Bola</span><Textarea value={defendingNote} onChange={(event) => setDefendingNote(event.target.value)} rows={2} className="mt-1" /></div><div><span className="font-bold text-accent">Transisi Cepat</span><p className="mt-1 text-muted-foreground">Eksploitasi ruang belakang dalam lima sampai tujuh detik setelah merebut bola.</p></div></div></Panel></div>
          </div>
        </TabsContent>

        <TabsContent value="roster">
          <Panel title={`Absensi Sesi Latihan · ${countHadir}/${playerRoster.length} Hadir`} actions={<div className="flex items-center gap-2"><Button size="sm" variant="outline" onClick={() => setIsAddRosterOpen(true)}><UserPlus className="mr-1 h-3.5 w-3.5" />Tambah ke Skuad</Button><Button size="sm" onClick={() => setIsBarcodeScannerOpen(true)}><Barcode className="mr-1 h-3.5 w-3.5" />Catat ke Database</Button></div>}>
            {workspaceData?.rosterError ? <p role="alert" className="text-sm text-destructive">Gagal memuat roster: {workspaceData.rosterError}</p> : !workspaceData ? <p className="text-sm text-muted-foreground">Memuat roster...</p> : !workspaceData.hasCloudData ? <p className="text-sm text-muted-foreground">Belum ada tim yang ditugaskan ke akun pelatih ini.</p> : playerRoster.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada pemain aktif terdaftar pada tim ini.</p> : <ul className="divide-y">{playerRoster.map((player) => <li key={player.id} className="grid gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"><div><div className="font-semibold">{player.name}</div><div className="text-xs text-muted-foreground">No. punggung: {player.jerseyNumber ?? "—"} · Posisi: {player.position ?? "Belum tercatat"}</div></div><div className="flex flex-wrap gap-1.5">{(["hadir", "izin", "absen"] as Mark[]).map((mark) => <button key={mark} type="button" onClick={() => setMarks((current) => ({ ...current, [player.id]: mark }))} className={cn("min-h-11 rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize", marks[player.id] === mark && (mark === "hadir" ? "border-success bg-success text-primary-foreground" : mark === "izin" ? "border-warning bg-warning text-gold-foreground" : "border-destructive bg-destructive text-destructive-foreground"))}>{mark}</button>)}<Button variant="outline" size="sm" onClick={() => { setEvaluatingPlayer(player); setFilanesia(initialReport); }}><ClipboardCheck className="mr-1 h-3.5 w-3.5" />Beri Rapor</Button></div></li>)}</ul>}
          </Panel>
        </TabsContent>
      </Tabs>

      <Dialog open={Boolean(evaluatingPlayer)} onOpenChange={(open) => { if (!open) setEvaluatingPlayer(null); }}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl"><DialogHeader><DialogTitle className="flex items-center gap-2"><Award className="h-5 w-5 text-accent" />Evaluasi Filanesia — {evaluatingPlayer?.name}</DialogTitle><DialogDescription>Penilaian lima pilar Filanesia pada skala 1–100.</DialogDescription></DialogHeader><div className="space-y-5">{dimensions.map(({ key, label, details }) => <label key={key} className="block space-y-2"><span className="flex items-center justify-between text-sm font-semibold"><span>{label}<span className="mt-0.5 block text-xs font-normal text-muted-foreground">{details}</span></span><span className="text-accent">{filanesia[key]}/100</span></span><input type="range" min="1" max="100" value={filanesia[key]} onChange={(event) => setFilanesia((current) => ({ ...current, [key]: Number(event.target.value) }))} aria-label={`Nilai ${label}`} className="w-full accent-primary" /></label>)}<label className="grid gap-2 text-sm font-medium">Catatan Kualitatif Pelatih<Textarea value={filanesia.note} onChange={(event) => setFilanesia((current) => ({ ...current, note: event.target.value }))} rows={3} /></label><label className="grid gap-2 text-sm font-medium">Target Perkembangan Mingguan<Input value={filanesia.target} onChange={(event) => setFilanesia((current) => ({ ...current, target: event.target.value }))} placeholder="Contoh: Pemindaian 3x sebelum menerima bola" /></label></div><DialogFooter><Button variant="outline" onClick={() => setEvaluatingPlayer(null)}>Batal</Button><Button onClick={() => { toast.success("Rapor Filanesia Berhasil Disimpan", { description: `Penilaian untuk ${evaluatingPlayer?.name} tersinkronisasi ke Paspor Digital Pemain.` }); setEvaluatingPlayer(null); }}>Simpan ke Paspor Digital Pemain</Button></DialogFooter></DialogContent></Dialog>

      <Dialog open={isAddPhaseOpen} onOpenChange={setIsAddPhaseOpen}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md"><DialogHeader><DialogTitle className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-accent" />Tambah Drill Latihan</DialogTitle><DialogDescription>Tambahkan latihan ke rencana sesi 90 menit.</DialogDescription></DialogHeader><form onSubmit={submitPhase} className="space-y-4"><label className="grid gap-2 text-xs font-bold uppercase text-muted-foreground">Kategori<select value={newPhase.category} onChange={(event) => setNewPhase((current) => ({ ...current, category: event.target.value as PhaseCategory }))} className="min-h-11 rounded-md border bg-background px-3 py-2 text-sm normal-case text-foreground"><option value="Pemanasan">Pemanasan</option><option value="Inti 1">Latihan Inti 1</option><option value="Inti 2 (Game)">Game Aplikasi</option><option value="Refleksi">Refleksi</option></select></label><label className="grid gap-2 text-xs font-bold uppercase text-muted-foreground">Nama Drill<Input value={newPhase.drillName ?? ""} onChange={(event) => setNewPhase((current) => ({ ...current, drillName: event.target.value }))} /></label><label className="grid gap-2 text-xs font-bold uppercase text-muted-foreground">Tujuan Taktis<Input value={newPhase.objective ?? ""} onChange={(event) => setNewPhase((current) => ({ ...current, objective: event.target.value }))} /></label><label className="grid gap-2 text-xs font-bold uppercase text-muted-foreground">Deskripsi<Textarea value={newPhase.description ?? ""} onChange={(event) => setNewPhase((current) => ({ ...current, description: event.target.value }))} rows={3} /></label><DialogFooter><Button type="button" variant="outline" onClick={() => setIsAddPhaseOpen(false)}>Batal</Button><Button type="submit">Tambahkan ke Rencana</Button></DialogFooter></form></DialogContent></Dialog>

      <Dialog open={isAddRosterOpen} onOpenChange={setIsAddRosterOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Tambah Pemain ke Skuad</DialogTitle>
            <DialogDescription>Daftarkan Football ID ke tim pelatih aktif.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddRosterPlayer} className="space-y-4">
            <label className="grid gap-1.5 text-sm font-medium">
              Football ID (BID)
              <Input value={rosterBidNumber} onChange={(event) => setRosterBidNumber(event.target.value)} placeholder="BID-3273-0081-2009" />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium">
                Nomor Punggung
                <Input type="number" min={1} max={99} value={rosterJerseyNumber} onChange={(event) => setRosterJerseyNumber(Number(event.target.value))} />
              </label>
              <label className="grid gap-1.5 text-sm font-medium">
                Posisi
                <select value={rosterPosition} onChange={(event) => setRosterPosition(event.target.value)} className="min-h-11 rounded-md border bg-background px-3 text-sm">
                  <option>Kiper</option>
                  <option>Bek</option>
                  <option>Gelandang</option>
                  <option>Penyerang</option>
                </select>
              </label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsAddRosterOpen(false)}>Batal</Button>
              <Button type="submit" disabled={isAddingRoster}>{isAddingRoster ? "Menambahkan…" : "Tambahkan ke Skuad"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <FieldAttendanceScannerModal
        open={isBarcodeScannerOpen}
        onOpenChange={setIsBarcodeScannerOpen}
        sessionTitle="Latihan Taktikal U-15 · Lap. Siliwangi"
        onAttendanceSync={(records) => setMarks(records)}
      />
    </>
  );
}

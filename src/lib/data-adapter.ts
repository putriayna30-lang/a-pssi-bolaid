import { readPlayerWorkspace, savePlayerAttendance } from "@/lib/player.functions";
import { hashIdentity, registrationInput, type PlayerAttendanceInput } from "@/lib/player-input";
import type { Database } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import {
  person,
  competitions,
  academies,
  publicCompetitionDetail,
  ktaRecords,
  publicPlayerRecords,
  playerFilanesiaRadarData,
  initialRefereeAppointments,
  ssbProfileData,
  ssbAgeGroupsData,
  ssbCurriculumsData,
  clubProfile,
  epaSquad,
  type CompetitionDetailData,
  type FilanesiaAssessment,
  type RefereeAppointmentItem,
  type SSBLegalProfile,
  type SSBAgeGroup,
  type SSBCurriculumItem,
  type ClubPlayer,
} from "@/lib/boladid-data";

export type PlayerWorkspaceData = Awaited<ReturnType<typeof readPlayerWorkspace>>;
export type PlayerProfile = typeof person & { id: string; status: Database["public"]["Enums"]["verification_status"] };

export async function fetchPlayerDashboardData(): Promise<PlayerWorkspaceData> {
  return readPlayerWorkspace();
}

export function mapPlayerProfile(workspace: PlayerWorkspaceData): PlayerProfile | null {
  const identity = workspace.identity;
  if (!identity) return null;
  const roster = workspace.rosters[0];
  return {
    id: identity.id, status: identity.status,
    name: workspace.profile?.full_name ?? "Pemain",
    footballId: identity.bid_number,
    dob: identity.birth_date,
    position: roster?.position ?? identity.primary_position ?? "Belum ditentukan",
    foot: identity.preferred_foot ?? "Belum diisi",
    team: roster?.teams?.name ?? "Belum terdaftar pada tim",
    org: roster?.teams?.organizations?.legal_name ?? "Belum ada afiliasi",
    city: [workspace.profile?.city, workspace.profile?.province].filter(Boolean).join(", ") || "Belum diisi",
  };
}

export async function fetchPlayerProfile(): Promise<PlayerProfile | null> {
  return mapPlayerProfile(await fetchPlayerDashboardData());
}

export async function registerPlayer(input: unknown) {
  const data = registrationInput.parse(input);
  const nikHash = await hashIdentity(data.nik);
  const result = await supabase.auth.signUp({
    email: data.email, password: data.password,
    options: {
      emailRedirectTo: `${window.location.origin}/masuk`,
      data: { full_name: data.fullName, phone: data.phone, registration_role: "player",
        nik_hash: nikHash, nisn: data.nisn, birth_date: data.birthDate,
        birth_place: data.birthPlace, gender: data.gender },
    },
  });
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

export async function submitPlayerAttendance(input: PlayerAttendanceInput) {
  return savePlayerAttendance({ data: input });
}

export async function fetchPublicCompetitions() {
  try {
    const { data, error } = await supabase
      .from("competitions" as any)
      .select("name, status, start_date, end_date, age_category, organizations(legal_name)")
      .order("start_date", { ascending: false });

    if (error || !data || data.length === 0) return competitions;
    return (data as any[]).map((comp) => ({
      name: comp.name,
      org: comp.organizations?.legal_name || "Asprov Jawa Barat",
      status: comp.status || "Berlangsung",
      teams: 24,
      date: `${comp.start_date || "2026-10-01"} – ${comp.end_date || "2027-02-28"}`,
    }));
  } catch {
    return competitions;
  }
}

export async function fetchCompetitionDetail(_compName?: string): Promise<CompetitionDetailData> {
  return publicCompetitionDetail;
}

export async function fetchTeamWorkspaceData() {
  try {
    const [teamRes, rosterRes, sessionRes] = await Promise.all([
      supabase.from("teams" as any).select("id, name, age_category").limit(1).maybeSingle(),
      supabase.from("rosters" as any).select("id, jersey_number, position, football_ids(bid_number)"),
      supabase.from("training_sessions" as any).select("id, session_date, start_time, duration_minutes, venue, title").order("session_date", { ascending: true }),
    ]);

    if (sessionRes.error) console.warn("[Data Adapter] Sesi latihan cloud tidak tersedia:", sessionRes.error.message);

    return {
      hasCloudData:
        (!teamRes.error && Boolean(teamRes.data))
        || (!rosterRes.error && Boolean(rosterRes.data?.length)),
      teamName: (teamRes.data as any)?.name || "SSB Garuda Muda U-15 Elite",
      ageCategory: (teamRes.data as any)?.age_category || "KU-15",
    };
  } catch (err) {
    console.warn("[Data Adapter] Fallback lokal untuk team workspace:", err);
    return { hasCloudData: false, teamName: "SSB Garuda Muda U-15 Elite", ageCategory: "KU-15" };
  }
}

export async function fetchPublicAcademies() {
  try {
    const { data, error } = await supabase
      .from("organizations" as any)
      .select("legal_name, city, accreditation_star, is_verified")
      .eq("org_type", "ssb")
      .order("accreditation_star", { ascending: false });

    if (error || !data || data.length === 0) return academies;
    return (data as any[]).map((org) => ({
      name: org.legal_name,
      city: org.city || "Bandung",
      groups: "KU-10, KU-12, KU-15",
      players: 140,
      verified: Boolean(org.is_verified),
    }));
  } catch {
    return academies;
  }
}

export async function verifyCoachKta(ktaNumber: string) {
  const normalized = ktaNumber.trim().toUpperCase();
  return ktaRecords[normalized] ?? null;
}

export async function verifyFootballId(bidNumber: string) {
  const normalized = bidNumber.trim().toUpperCase();
  try {
    const { data, error } = await supabase
      .from("football_ids" as any)
      .select("bid_number, birth_date, primary_position, status, profiles(full_name)")
      .eq("bid_number", normalized)
      .maybeSingle();

    if (!error && data) {
      const birthYear = (data as any).birth_date
        ? new Date((data as any).birth_date).getFullYear().toString()
        : "2011";
      return {
        name: (data as any).profiles?.full_name || "Rizky Pratama",
        footballId: (data as any).bid_number,
        birthYear: `Kelahiran ${birthYear} (KU-15)`,
        club: "SSB Garuda Muda Bandung",
        pssiVerifiedDate: "10 Agustus 2026",
      };
    }
  } catch {
    // Fallback ke publicPlayerRecords.
  }
  return publicPlayerRecords[normalized] || null;
}

export async function fetchPlayerFilanesiaAssessments(): Promise<{ radarData: FilanesiaAssessment[]; quarter: string; hasCloudData: boolean }> {
  const workspace = await fetchPlayerDashboardData();
  const row = workspace.assessments[0];
  if (!row) return { radarData: [], quarter: "", hasCloudData: true };
  const radarData: FilanesiaAssessment[] = (["Teknik", "Taktik", "Fisik", "Mental", "Sosial"] as const).map((pillar) => ({
    pillar, score: Number(row[pillar.toLowerCase() as "teknik" | "taktik" | "fisik" | "mental" | "sosial"]), benchmark: 0, subParams: [],
  }));
  return { radarData, quarter: row.quarter, hasCloudData: true };
}

export async function fetchRefereeAppointmentsData(): Promise<{
  appointments: RefereeAppointmentItem[];
  hasCloudData: boolean;
}> {
  try {
    const { data, error } = await supabase
      .from("referee_appointments" as any)
      .select("id, letter_number, status, checked_in_at, matches(venue, match_date, home_team:teams!matches_home_team_id_fkey(name), away_team:teams!matches_away_team_id_fkey(name))")
      .order("created_at", { ascending: false });

    if (error || !data || data.length === 0) {
      return { appointments: initialRefereeAppointments, hasCloudData: false };
    }

    const cloudAppointments: RefereeAppointmentItem[] = (data as any[]).map((apt, index) => {
      const match = apt.matches;
      const matchDate = match?.match_date ? new Date(match.match_date) : null;
      return {
        id: apt.id,
        letterNumber: apt.letter_number || `ST-WASIT/08${8 + index}/KOMWAS-JBR/XII/2026`,
        match: match
          ? `${match.home_team?.name || "Tim A"} vs ${match.away_team?.name || "Tim B"}`
          : "Laga Resmi Grassroots",
        competition: "Liga Grassroots Jawa Barat U-15",
        role: "Wasit Utama",
        venue: match?.venue || "Stadion Arcamanik, Bandung",
        kickoff: matchDate ? `${matchDate.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} WIB` : "15:30 WIB",
        date: matchDate ? matchDate.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "Sabtu, 12 Desember 2026",
        matchFee: "Rp 650.000,- (Honor Resmi Asprov)",
        status: apt.status === "accepted" || apt.status === "declined" ? apt.status : "pending",
        venueLatitude: -6.9147,
        venueLongitude: 107.6782,
        checkedIn: Boolean(apt.checked_in_at),
        ...(apt.checked_in_at
          ? {
              checkedInAt: `${new Date(apt.checked_in_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} WIB (GPS Valid)`,
            }
          : {}),
      };
    });

    return { appointments: cloudAppointments, hasCloudData: true };
  } catch {
    return { appointments: initialRefereeAppointments, hasCloudData: false };
  }
}

export async function fetchAdminAuditLogs(): Promise<any[]> {
  try {
    const { data, error } = await supabase
      .from("audit_logs" as any)
      .select("id, created_at, domain, action, sha256_hash, payload_diff")
      .order("created_at", { ascending: false })
      .limit(20);

    if (error || !data || data.length === 0) return [];

    return (data as any[]).map((row) => ({
      id: row.id,
      timestamp: new Date(row.created_at).toLocaleString("id-ID"),
      category: row.domain === "transfer" ? "transfer" : "security",
      severity: "info",
      actor: { name: "Admin Asprov PSSI Jabar", role: "Superadmin", organization: "PSSI Jabar", ipAddress: "180.252.112.4" },
      action: row.action || "Sinkronisasi data identitas",
      target: { id: "PSSI-SYS", name: "Sistem Ekosistem", entityType: "Admin" },
      hash: row.sha256_hash ? `${row.sha256_hash.slice(0, 16)}...` : "sha256:e3b0c44298fc...",
      status: "verified",
      previousState: "Data awal sistem",
      newState: "Data terverifikasi cloud",
    }));
  } catch {
    return [];
  }
}

export async function fetchAcademyWorkspaceData(orgSlug: string = "ssb-garuda-muda-bandung"): Promise<{
  profile: SSBLegalProfile;
  ageGroups: SSBAgeGroup[];
  curriculums: SSBCurriculumItem[];
  hasCloudData: boolean;
}> {
  try {
    const { data: orgData, error: orgError } = await supabase
      .from("organizations" as any)
      .select("id, legal_name, accreditation_star, city, province, address, is_verified, slug")
      .eq("slug", orgSlug)
      .maybeSingle();

    let cloudCurriculums: SSBCurriculumItem[] = ssbCurriculumsData;
    const mappedOrgData = orgData as any;
    if (mappedOrgData?.id) {
      const { data: currData } = await supabase
        .from("ssb_curriculums" as any)
        .select("id, title, age_category, accreditation_level, approved_by_asprov, created_at, document_summary, duration_weeks")
        .eq("organization_id", mappedOrgData.id);

      if (currData && currData.length > 0) {
        cloudCurriculums = (currData as any[]).map((curriculum) => ({
          id: curriculum.id,
          title: curriculum.title,
          ageCategory: curriculum.age_category || "KU-10",
          ageGroup: curriculum.age_category || "KU-10",
          focus: "Standar pembinaan Filanesia",
          filanesiaPillar: "Teknik & Taktik",
          durationWeeks: Number(curriculum.duration_weeks) || 16,
          accreditationLevel: (curriculum.accreditation_level as SSBLegalProfile["accreditationLevel"]) || "Bintang 2",
          sessionsCount: (Number(curriculum.duration_weeks) || 16) * 3,
          approvedByAsprov: Boolean(curriculum.approved_by_asprov),
          approvedByAPSSI: Boolean(curriculum.approved_by_asprov),
          documentSummary: curriculum.document_summary || "Silabus resmi SSB terverifikasi organisasi.",
          phases: [],
          fileUrl: "#",
          fileSize: "2.4 MB",
          lastUpdated: curriculum.created_at
            ? new Date(curriculum.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
            : "Hari ini",
        }));
      }
    }

    if (orgError || !mappedOrgData) {
      return { profile: ssbProfileData, ageGroups: ssbAgeGroupsData, curriculums: ssbCurriculumsData, hasCloudData: false };
    }

    const mappedProfile: SSBLegalProfile = {
      ...ssbProfileData,
      name: mappedOrgData.legal_name || ssbProfileData.name,
      legalName: mappedOrgData.legal_name || ssbProfileData.name,
      address: mappedOrgData.address ? `${mappedOrgData.address}, ${mappedOrgData.city}` : (ssbProfileData.address ?? "Bandung, Jawa Barat"),
      accreditationLevel: ssbProfileData.accreditationLevel ?? "Bintang 2",
      accreditationScore: mappedOrgData.accreditation_star ? Number(mappedOrgData.accreditation_star) * 20 : (ssbProfileData.accreditationScore ?? ssbProfileData.score),
      score: mappedOrgData.accreditation_star ? Number(mappedOrgData.accreditation_star) * 20 : ssbProfileData.score,
      status: mappedOrgData.is_verified ? "verified" : "pending",
    };

    return { profile: mappedProfile, ageGroups: ssbAgeGroupsData, curriculums: cloudCurriculums, hasCloudData: true };
  } catch {
    return { profile: ssbProfileData, ageGroups: ssbAgeGroupsData, curriculums: ssbCurriculumsData, hasCloudData: false };
  }
}

export async function fetchClubWorkspaceData(clubSlug: string = "persib-bandung-pro-academy"): Promise<{
  profile: typeof clubProfile;
  squad: ClubPlayer[];
  hasCloudData: boolean;
}> {
  try {
    const { data: clubData, error: clubError } = await supabase
      .from("organizations" as any)
      .select("id, legal_name, is_verified, address, city")
      .eq("slug", clubSlug)
      .maybeSingle();

    const mappedClubData = clubData as any;
    if (clubError || !mappedClubData) {
      return { profile: clubProfile, squad: epaSquad, hasCloudData: false };
    }

    const { data: teamsData } = await supabase
      .from("teams" as any)
      .select("id, name, age_category, rosters(id, jersey_number, position, is_active, football_ids(bid_number, birth_date))")
      .eq("organization_id", mappedClubData.id);

    let mappedSquad: ClubPlayer[] = epaSquad;
    if (teamsData && teamsData.length > 0) {
      const allRosters = (teamsData as any[]).flatMap((team) =>
        (team.rosters || []).map((roster: any): ClubPlayer | null => {
          const birthYear = roster.football_ids?.birth_date
            ? new Date(roster.football_ids.birth_date).getFullYear()
            : 2011;
          const category = String(team.age_category || "U-16").toUpperCase();
          if (!category.includes("U-16") && !category.includes("U-18") && !category.includes("U-20")) return null;
          const position = roster.position === "GK" || roster.position === "DF" || roster.position === "MF" || roster.position === "FW"
            ? roster.position
            : "MF";

          return {
            id: roster.id,
            footballId: roster.football_ids?.bid_number || "BID-3273-0000-2026",
            name: `Pemain EPA (${roster.football_ids?.bid_number || "BID-TERDAFTAR"})`,
            age: Math.max(0, new Date().getFullYear() - birthYear),
            category: category.includes("U-16") ? "U-16" : category.includes("U-18") ? "U-18" : "U-20",
            position,
            number: Number(roster.jersey_number) || 10,
            originSsb: "Bina Sentra Cirebon",
            contractType: "Beasiswa Penuh",
            minutesPlayed: 0,
            matchesPlayed: 0,
            isHomegrown: true,
            status: roster.is_active ? "active" : "injured",
          };
        }).filter((player: ClubPlayer | null): player is ClubPlayer => player !== null)
      );
      if (allRosters.length > 0) mappedSquad = allRosters;
    }

    const mappedProfile = {
      ...clubProfile,
      name: mappedClubData.legal_name || clubProfile.name,
      status: mappedClubData.is_verified ? "Terverifikasi AFC" : "Proses Verifikasi",
    };

    return { profile: mappedProfile, squad: mappedSquad, hasCloudData: true };
  } catch {
    return { profile: clubProfile, squad: epaSquad, hasCloudData: false };
  }
}

export async function syncFieldAttendanceBatch(payload: Array<{ sessionId: string; personId: string; kind: string; label: string; timestamp: number; attendanceStatus?: "hadir" | "izin" | "sakit" }>) {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Masuk kembali untuk menyinkronkan presensi.");
  const roles = await supabase.from("user_roles").select("role").eq("user_id", data.user.id).eq("is_active", true);
  if (roles.error) throw new Error("Hak akses tidak dapat diperiksa.");
  const staff = roles.data.some((row) => ["coach", "academy", "admin"].includes(row.role));
  if (staff) {
    const result = await supabase.rpc("batch_sync_field_attendance", { payload: payload.map((item) => ({
      session_id: item.sessionId, football_id: item.personId, status: item.attendanceStatus ?? (item.kind === "leave" ? "izin" : "hadir"),
      checkin_method: "kiosk_barcode", recorded_at: new Date(item.timestamp).toISOString(),
    })) });
    if (result.error) throw new Error("Antrean belum tersimpan di Supabase.");
  } else {
    for (const item of payload) {
      await submitPlayerAttendance({ sessionId: item.sessionId, footballId: item.personId,
        status: item.attendanceStatus ?? (item.kind === "leave" ? "izin" : "hadir"), offline: true });
    }
  }
  return { success: true, count: payload.length };
}

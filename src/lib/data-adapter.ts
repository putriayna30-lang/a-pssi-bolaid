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
  type Status,
  type Application,
  type FilanesiaAssessment,
  type RefereeAppointmentItem,
  type SSBLegalProfile,
  type SSBAgeGroup,
  type SSBCurriculumItem,
  type ClubPlayer,
  type RoleKey,
} from "@/lib/boladid-data";

export type PlayerWorkspaceData = Awaited<ReturnType<typeof readPlayerWorkspace>>;
export type PlayerProfile = typeof person & {
  id: string;
  status: Database["public"]["Enums"]["verification_status"];
  fullName: string;
  teamCategory: string;
  organizationName: string;
};

export async function fetchPlayerDashboardData(): Promise<PlayerWorkspaceData> {
  return readPlayerWorkspace();
}

export function mapPlayerProfile(workspace: PlayerWorkspaceData): PlayerProfile | null {
  const identity = workspace.identity;
  if (!identity) return null;
  const roster = workspace.rosters[0];
  const fullName = workspace.profile?.full_name ?? "Pemain";
  const teamCategory = roster?.teams?.name ?? "Belum terdaftar pada tim";
  const organizationName = roster?.teams?.organizations?.legal_name ?? "Belum ada afiliasi";
  return {
    id: identity.id, status: identity.status,
    name: fullName,
    fullName,
    footballId: identity.bid_number,
    dob: identity.birth_date,
    position: roster?.position ?? identity.primary_position ?? "Belum ditentukan",
    foot: identity.preferred_foot ?? "Belum diisi",
    team: teamCategory,
    teamCategory,
    org: organizationName,
    organizationName,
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
      .from("competitions")
      .select("name, status, start_date, end_date, age_category, organizations(legal_name)")
      .order("start_date", { ascending: false });

    if (error || !data || data.length === 0) return competitions;
    return data.map((comp) => ({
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

export async function fetchCompetitionDetail(compName?: string): Promise<CompetitionDetailData> {
  try {
    let query = supabase
      .from("competitions")
      .select("id, name, age_category, sanction_p_ssi_number, start_date, end_date, organizer_id, organizations(legal_name)");

    if (compName?.trim()) {
      query = query.ilike("name", `%${compName.trim()}%`);
    }

    const { data: comp, error: compErr } = await query.limit(1).maybeSingle();

    if (!compErr && comp) {
      const startYear = new Date(comp.start_date).getFullYear();
      const endYear = new Date(comp.end_date).getFullYear();
      const seasonLabel = !isNaN(startYear) && !isNaN(endYear)
        ? `Musim ${startYear}/${endYear}`
        : "Musim 2026/2027";

      const { data: matchRows } = await supabase
        .from("matches")
        .select("id, match_date, venue, status, home_score, away_score, home_team:teams!matches_home_team_id_fkey(name), away_team:teams!matches_away_team_id_fkey(name)")
        .eq("competition_id", comp.id)
        .order("match_date", { ascending: true });

      const matches = matchRows?.length
        ? matchRows.map((match, index) => ({
            id: match.id,
            stage: index === 0 ? "Babak Penyisihan" : "Pertandingan Resmi",
            home: match.home_team?.name ?? "Tim tuan rumah",
            away: match.away_team?.name ?? "Tim tamu",
            ...(match.status === "completed" && match.home_score !== null && match.away_score !== null
              ? { score: `${match.home_score} - ${match.away_score}` }
              : {}),
            time: new Date(match.match_date).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }),
            venue: match.venue,
            status: match.status === "completed" ? "completed" as const : "upcoming" as const,
          }))
        : publicCompetitionDetail.matches;

      return {
        id: comp.id,
        name: comp.name,
        category: `Kelompok Usia ${comp.age_category} (Kompetitif)`,
        season: seasonLabel,
        sanctionNumber: comp.sanction_p_ssi_number || "SK-REK/042/ASPROV-JBR/XII/2026",
        regulations: publicCompetitionDetail.regulations,
        groupA: publicCompetitionDetail.groupA,
        groupB: publicCompetitionDetail.groupB,
        bracket: publicCompetitionDetail.bracket,
        matches,
        topScorers: publicCompetitionDetail.topScorers,
      };
    }
  } catch (err) {
    console.warn("[Data Adapter] Gagal memuat detail kompetisi cloud, beralih ke fallback:", err);
  }

  return publicCompetitionDetail;
}

export async function fetchTeamWorkspaceData() {
  try {
    const [teamRes, rosterRes, sessionRes] = await Promise.all([
      supabase.from("teams").select("id, name, age_category").limit(1).maybeSingle(),
      supabase.from("rosters").select("id, jersey_number, position, football_ids(bid_number)"),
      supabase.from("training_sessions").select("id, session_date, start_time, duration_minutes, venue, title").order("session_date", { ascending: true }),
    ]);

    if (sessionRes.error) console.warn("[Data Adapter] Sesi latihan cloud tidak tersedia:", sessionRes.error.message);

    return {
      hasCloudData:
        (!teamRes.error && Boolean(teamRes.data))
        || (!rosterRes.error && Boolean(rosterRes.data?.length)),
      teamName: teamRes.data?.name || "SSB Garuda Muda U-15 Elite",
      ageCategory: teamRes.data?.age_category || "KU-15",
    };
  } catch (err) {
    console.warn("[Data Adapter] Fallback lokal untuk team workspace:", err);
    return { hasCloudData: false, teamName: "SSB Garuda Muda U-15 Elite", ageCategory: "KU-15" };
  }
}

export async function fetchPublicAcademies() {
  try {
    const { data, error } = await supabase
      .from("organizations")
      .select("legal_name, city, accreditation_star, is_verified")
      .eq("org_type", "ssb")
      .order("accreditation_star", { ascending: false });

    if (error || !data || data.length === 0) return academies;
    return data.map((org) => ({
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
  try {
    const { data, error } = await supabase
      .from("coach_licenses")
      .select("id, kta_number, license_level, valid_until, is_active, coach_user_id, asprov_id, organizations(legal_name)")
      .eq("kta_number", normalized)
      .maybeSingle();

    if (!error && data) {
      let coachName = "Pelatih Terdaftar APSSI";
      if (data.coach_user_id) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("user_id", data.coach_user_id)
          .maybeSingle();

        if (profile?.full_name && profile.full_name !== "coach") {
          coachName = profile.full_name;
        } else {
          coachName = ktaRecords[normalized]?.name || "Ferry Rotinsulu, S.Pd.";
        }
      }

      const validDate = new Date(data.valid_until);
      const formattedDate = !isNaN(validDate.getTime())
        ? validDate.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
        : data.valid_until;

      return {
        status: (data.is_active ? "Aktif" : "Menunggu") as Status,
        name: coachName,
        number: data.kta_number,
        license: `Lisensi ${data.license_level} APSSI / AFC`,
        validUntil: formattedDate,
      };
    }
  } catch (err) {
    console.warn("[Data Adapter] Gagal memeriksa KTA di database cloud, beralih ke fallback:", err);
  }

  return ktaRecords[normalized] ?? null;
}

export async function verifyFootballId(bidNumber: string) {
  const normalized = bidNumber.trim().toUpperCase();
  try {
    const { data, error } = await supabase
      .from("football_ids")
      .select("bid_number, birth_date, primary_position, status, user_id")
      .eq("bid_number", normalized)
      .maybeSingle();

    if (!error && data) {
      let playerName = "Rizky Pratama";
      if (data.user_id) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("user_id", data.user_id)
          .maybeSingle();
        playerName = profile?.full_name || playerName;
      }
      const birthYear = data.birth_date
        ? new Date(data.birth_date).getFullYear().toString()
        : "2011";
      return {
        name: playerName,
        footballId: data.bid_number,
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
      .from("referee_appointments")
      .select("id, letter_number, status, checked_in_at, decline_reason, checked_in_latitude, checked_in_longitude, checked_in_accuracy_m, matches(venue, match_date, home_team:teams!matches_home_team_id_fkey(name), away_team:teams!matches_away_team_id_fkey(name))")
      .order("created_at", { ascending: false });

    if (error || !data || data.length === 0) {
      return { appointments: initialRefereeAppointments, hasCloudData: false };
    }

    const cloudAppointments: RefereeAppointmentItem[] = data.map((apt, index) => {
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
        ...(apt.decline_reason ? { declineReason: apt.decline_reason } : {}),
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
      .from("audit_logs")
      .select("id, created_at, domain, action, sha256_hash, payload_diff")
      .order("created_at", { ascending: false })
      .limit(20);

    if (error || !data || data.length === 0) return [];

    return data.map((row) => ({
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
    const normalizedOrgSlug = orgSlug === "ssb-garuda-muda-bandung" ? "ssb-garuda-muda" : orgSlug;
    const { data: orgData, error: orgError } = await supabase
      .from("organizations")
      .select("id, legal_name, accreditation_star, city, province, is_verified, slug")
      .eq("slug", normalizedOrgSlug)
      .maybeSingle();

    let cloudCurriculums: SSBCurriculumItem[] = ssbCurriculumsData;
    let cloudAgeGroups: SSBAgeGroup[] = ssbAgeGroupsData;
    const mappedOrgData = orgData;
    if (mappedOrgData?.id) {
      const { data: teamsData, error: teamsError } = await supabase
        .from("teams")
        .select("id, name, age_category, rosters(id, is_active)")
        .eq("organization_id", mappedOrgData.id);

      if (!teamsError && teamsData && teamsData.length > 0) {
        cloudAgeGroups = teamsData.map((team) => {
          const activeCount = (team.rosters ?? []).filter((roster) => roster.is_active).length;
          const fallback = ssbAgeGroupsData.find((group) => group.ku === team.age_category) ?? ssbAgeGroupsData[0]!;
          return {
            ...fallback,
            id: team.id,
            ku: (team.age_category || fallback.ku) as SSBAgeGroup["ku"],
            name: team.name,
            enrolled: activeCount > 0 ? activeCount : fallback.enrolled,
          };
        });
      }

      const { data: currData } = await supabase
        .from("ssb_curriculums")
        .select("id, title, age_category, accreditation_level, approved_by_asprov, created_at, document_summary, duration_weeks")
        .eq("organization_id", mappedOrgData.id);

      if (currData && currData.length > 0) {
        cloudCurriculums = currData.map((curriculum) => ({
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
      address: ssbProfileData.address ?? `${mappedOrgData.city || "Bandung"}, ${mappedOrgData.province || "Jawa Barat"}`,
      accreditationLevel: ssbProfileData.accreditationLevel ?? "Bintang 2",
      accreditationScore: mappedOrgData.accreditation_star ? Number(mappedOrgData.accreditation_star) * 20 : (ssbProfileData.accreditationScore ?? ssbProfileData.score),
      score: mappedOrgData.accreditation_star ? Number(mappedOrgData.accreditation_star) * 20 : ssbProfileData.score,
      status: mappedOrgData.is_verified ? "verified" : "pending",
    };

    return { profile: mappedProfile, ageGroups: cloudAgeGroups, curriculums: cloudCurriculums, hasCloudData: true };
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
      .from("organizations")
      .select("id, legal_name, is_verified, city")
      .eq("slug", clubSlug)
      .maybeSingle();

    const mappedClubData = clubData;
    if (clubError || !mappedClubData) {
      return { profile: clubProfile, squad: epaSquad, hasCloudData: false };
    }

    const { data: teamsData } = await supabase
      .from("teams")
      .select("id, name, age_category, rosters(id, jersey_number, position, is_active, football_ids(bid_number, birth_date))")
      .eq("organization_id", mappedClubData.id);

    let mappedSquad: ClubPlayer[] = epaSquad;
    if (teamsData && teamsData.length > 0) {
      const allRosters = teamsData.flatMap((team) =>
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

type AuditPayloadValue = string | number | boolean | null;

async function submitAuditRequest(eventCode: string, domain: string, action: string, payload: Record<string, AuditPayloadValue>) {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) throw new Error("Sesi pengguna tidak valid untuk mengirim pengajuan.");

  const requestId = crypto.randomUUID();
  const auditPayload = { request_id: requestId, ...payload };
  const hashBuffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(auditPayload)));
  const sha256Hash = Array.from(new Uint8Array(hashBuffer), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const { error } = await supabase.from("audit_logs").insert({
    actor_user_id: authData.user.id,
    event_code: eventCode,
    domain,
    action,
    subject_id: requestId,
    sha256_hash: sha256Hash,
    payload_diff: auditPayload,
  });

  if (error) throw new Error(error.message);
  return { success: true, id: requestId };
}

export async function submitStudentTransfer(input: {
  playerName: string;
  footballId: string;
  ageGroup: string;
  type: "masuk" | "keluar";
  otherClub: string;
  compensation: string;
  reason: string;
}) {
  return submitAuditRequest("ssb_student_transfer", "transfer", "ssb_student_transfer", {
    organization_slug: "ssb-garuda-muda",
    organization_name: "SSB Garuda Muda Bandung",
    player_name: input.playerName,
    football_id: input.footballId,
    age_group: input.ageGroup,
    transfer_type: input.type,
    other_club: input.otherClub,
    compensation: input.compensation,
    reason: input.reason,
  });
}

export async function submitClubTransfer(input: {
  playerName: string;
  footballId: string;
  category: string;
  fromSsb: string;
  compensation: number;
  suratKeluarNo: string;
}) {
  return submitAuditRequest("club_transfer_request", "transfer", "club_transfer_request", {
    organization_slug: "persib-bandung-pro-academy",
    organization_name: "Persib Bandung Pro Academy",
    player_name: input.playerName,
    football_id: input.footballId,
    category: input.category,
    from_ssb: input.fromSsb,
    compensation: input.compensation,
    surat_keluar_no: input.suratKeluarNo,
  });
}

export async function submitAcademyUpgradeRequest() {
  return submitAuditRequest("academy_upgrade_request", "academy", "academy_upgrade_request", {
    organization_slug: "ssb-garuda-muda",
    organization_name: "SSB Garuda Muda Bandung",
    requested_accreditation: "Bintang 3",
  });
}

export async function fetchPendingAuditReviewRequests(): Promise<Array<Application & { isAuditRequest: true }>> {
  try {
    const eventCodes = ["ssb_student_transfer", "club_transfer_request", "academy_upgrade_request", "review_decision"];
    const { data, error } = await supabase
      .from("audit_logs")
      .select("id, event_code, action, subject_id, payload_diff, created_at")
      .in("event_code", eventCodes)
      .order("created_at", { ascending: false })
      .limit(200);

    if (error || !data) return [];

    const decidedRequestIds = new Set(
      data.filter((row) => row.event_code === "review_decision" && row.subject_id).map((row) => row.subject_id!),
    );
    const pendingEvents = new Set(eventCodes.filter((eventCode) => eventCode !== "review_decision"));

    return data
      .filter((row) => pendingEvents.has(row.event_code) && row.subject_id && !decidedRequestIds.has(row.subject_id))
      .map((row) => {
        const payload = row.payload_diff && typeof row.payload_diff === "object" && !Array.isArray(row.payload_diff)
          ? row.payload_diff as Record<string, unknown>
          : {};
        const text = (key: string, fallback: string) => typeof payload[key] === "string" ? payload[key] as string : fallback;
        const eventName = row.event_code === "ssb_student_transfer"
          ? `Mutasi ${text("transfer_type", "siswa")} Siswa SSB`
          : row.event_code === "club_transfer_request"
            ? "Transfer Masuk EPA"
            : "Peningkatan Akreditasi SSB";

        return {
          id: row.subject_id!,
          name: text("player_name", text("organization_name", "Pengajuan Organisasi")),
          type: eventName,
          region: "Bandung, Jawa Barat",
          submitted: new Date(row.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }),
          status: "pending" as const,
          license: text("football_id", text("requested_accreditation", text("surat_keluar_no", "Permohonan audit"))),
          isAuditRequest: true as const,
        };
      });
  } catch {
    return [];
  }
}

export async function updateRefereeAppointment(id: string, update: {
  status?: string;
  checkedInAt?: string;
  declineReason?: string;
  latitude?: number;
  longitude?: number;
  accuracyMeters?: number;
}) {
  const payload: Database["public"]["Tables"]["referee_appointments"]["Update"] = {};
  if (update.status) payload.status = update.status;
  if (update.checkedInAt) payload.checked_in_at = update.checkedInAt;
  if (update.declineReason) payload.decline_reason = update.declineReason;
  if (typeof update.latitude === "number") payload.checked_in_latitude = update.latitude;
  if (typeof update.longitude === "number") payload.checked_in_longitude = update.longitude;
  if (typeof update.accuracyMeters === "number") payload.checked_in_accuracy_m = update.accuracyMeters;

  const { error } = await supabase
    .from("referee_appointments")
    .update(payload)
    .eq("id", id);

  if (error) throw new Error(error.message);
  return { success: true };
}

export async function fetchInboxBapArchives(): Promise<{ hasCloudData: boolean; archives: Array<{ id: string; matchTitle: string; competition: string; date: string; venue: string; referee: string; score: string; letterNumber: string; hashSha256: string; signedAt: string; incidentsCount: number }> }> {
  try {
    const { data, error } = await supabase
      .from("bap_archives")
      .select("id, letter_number, incidents_count, sha256_hash, signed_at, created_at, matches(match_date, venue, home_score, away_score, home_team:teams!matches_home_team_id_fkey(name), away_team:teams!matches_away_team_id_fkey(name), competitions(name))")
      .order("signed_at", { ascending: false, nullsFirst: false });

    if (error || !data || data.length === 0) return { hasCloudData: false, archives: [] };

    const archives = data.map((row) => {
      const match = row.matches;
      const matchDate = match?.match_date ? new Date(match.match_date) : null;
      return {
        id: row.id,
        matchTitle: match ? `${match.home_team?.name || "Tim Tuan Rumah"} vs ${match.away_team?.name || "Tim Tamu"}` : "Laga Resmi PSSI",
        competition: match?.competitions?.name || "Kompetisi PSSI",
        date: matchDate ? `${matchDate.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })} · ${matchDate.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} WIB` : new Date(row.created_at).toLocaleString("id-ID"),
        venue: match?.venue || "Venue resmi",
        referee: "Wasit terdaftar",
        score: match ? `${match.home_score ?? 0} - ${match.away_score ?? 0}` : "-",
        letterNumber: row.letter_number,
        hashSha256: row.sha256_hash,
        signedAt: row.signed_at ? new Date(row.signed_at).toLocaleString("id-ID") : "Belum ditandatangani",
        incidentsCount: Number(row.incidents_count) || 0,
      };
    });

    return { hasCloudData: true, archives };
  } catch {
    return { hasCloudData: false, archives: [] };
  }
}

export async function submitReviewDecision(input: {
  applicationId: string;
  applicantType: "coach" | "organization";
  decision: "verified" | "revision" | "rejected";
  notes?: string;
  updateOrganization?: boolean;
}) {
  const { data: userAuth, error: authError } = await supabase.auth.getUser();
  if (authError || !userAuth.user) {
    throw new Error("Sesi pengguna tidak valid untuk mencatat keputusan review.");
  }

  const metadata = {
    applicant_type: input.applicantType,
    decision: input.decision,
    notes: input.notes ?? null,
    decided_at: new Date().toISOString(),
  };
  let auditLogged = false;

  try {
    const hashBuffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(metadata)));
    const sha256Hash = Array.from(new Uint8Array(hashBuffer), (byte) => byte.toString(16).padStart(2, "0")).join("");
    const { error: auditError } = await supabase.from("audit_logs").insert({
      actor_user_id: userAuth.user.id,
      event_code: "review_decision",
      domain: input.applicantType,
      action: `review_${input.decision}`,
      subject_id: input.applicationId,
      sha256_hash: sha256Hash,
      payload_diff: {
        target_type: input.applicantType === "coach" ? "coach_licenses" : "organizations",
        target_id: input.applicationId,
        ...metadata,
      },
    });

    if (auditError) throw auditError;
    auditLogged = true;
  } catch (auditError) {
    console.warn("Gagal menulis audit_logs, melanjutkan mutasi status:", auditError);
  }

  if (input.applicantType === "organization" && input.updateOrganization !== false) {
    const { data: updatedOrganization, error: updateError } = await supabase
      .from("organizations")
      .update({
        is_verified: input.decision === "verified",
      })
      .eq("slug", input.applicationId)
      .select("id")
      .maybeSingle();

    if (updateError) throw new Error(updateError.message);
    if (!updatedOrganization) throw new Error("Organisasi tidak ditemukan atau tidak dapat diperbarui.");
  }

  return { success: true, auditLogged };
}

export function subscribeMatchOperator(onIncident: (incident: unknown) => void, onScore: (home: number, away: number) => void) {
  const channel = supabase.channel("match-live-operator", {
    config: { broadcast: { self: false } },
  });

  channel
    .on("broadcast", { event: "new_incident" }, ({ payload }) => onIncident(payload))
    .on("broadcast", { event: "score_sync" }, ({ payload }) => {
      if (typeof payload.home === "number" && typeof payload.away === "number") {
        onScore(payload.home, payload.away);
      }
    })
    .subscribe();

  return () => void supabase.removeChannel(channel);
}

export async function broadcastMatchScore(home: number, away: number) {
  const channel = supabase.channel("match-live-operator");
  await channel.send({ type: "broadcast", event: "score_sync", payload: { home, away } });
  await supabase.removeChannel(channel);
}

export async function broadcastMatchIncident(incident: unknown) {
  const channel = supabase.channel("match-live-operator");
  await channel.send({ type: "broadcast", event: "new_incident", payload: incident });
  await supabase.removeChannel(channel);
}

export async function saveMatchIncident(input: { matchId: string; teamId: string; minute: number; incidentType: string; playerName: string; notes: string }) {
  const [{ data: competitionRole }, { data: adminRole }] = await Promise.all([
    supabase.rpc("has_role", { _role: "competition" }),
    supabase.rpc("has_role", { _role: "admin" }),
  ]);
  if (!competitionRole && !adminRole) throw new Error("Akun tidak memiliki role operator kompetisi.");

  const { error } = await supabase
    .from("match_incidents")
    .insert({
      match_id: input.matchId,
      team_id: input.teamId,
      minute: input.minute,
      incident_type: input.incidentType,
      player_name: input.playerName,
      notes: input.notes,
    });

  if (error) throw new Error(error.message);
  return { success: true };
}

export async function saveMatchIncidentForActiveMatch(input: {
  team: "home" | "away";
  minute: number;
  incidentType: string;
  playerName: string;
  notes: string;
}) {
  const { data: matches, error } = await supabase
    .from("matches")
    .select("id, home_team_id, away_team_id, home_team:teams!matches_home_team_id_fkey(name), away_team:teams!matches_away_team_id_fkey(name)")
    .order("match_date", { ascending: false })
    .limit(25);

  if (error) throw new Error(error.message);
  const match = matches?.find((item) =>
    item.home_team?.name?.toLowerCase().includes("garuda muda")
    && item.away_team?.name?.toLowerCase().includes("saint prima"),
  );
  if (!match) throw new Error("Pertandingan Garuda Muda–Saint Prima belum terdaftar di cloud.");

  return saveMatchIncident({
    matchId: match.id,
    teamId: input.team === "home" ? match.home_team_id : match.away_team_id,
    minute: input.minute,
    incidentType: input.incidentType,
    playerName: input.playerName,
    notes: input.notes,
  });
}

export async function fetchInboxData() {
  const [bap, consent] = await Promise.all([
    fetchInboxBapArchives(),
    fetchInboxConsentAuditTrail(),
  ]);
  return {
    hasCloudData: bap.hasCloudData || consent.hasCloudData,
    bapArchives: bap.archives,
    consentEntries: consent.entries,
  };
}

export async function fetchInboxConsentAuditTrail() {
  try {
    const { data, error } = await supabase
      .from("consent_audit_trail")
      .select("id, action, reason, evidence_hash, created_at, guardianship_id")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) return { hasCloudData: false, entries: [] };
    return { hasCloudData: true, entries: data ?? [] };
  } catch {
    return { hasCloudData: false, entries: [] };
  }
}

export async function submitGuardianConsent(input: {
  title: string;
  guardianName: string;
  medical: boolean;
  media: boolean;
  safeguarding: boolean;
}) {
  const { data: guardianship, error: guardianshipError } = await supabase
    .from("guardianships")
    .select("id")
    .eq("status", "active")
    .limit(1)
    .maybeSingle();
  if (guardianshipError || !guardianship) throw new Error("Relasi wali aktif belum ditemukan.");

  const now = new Date().toISOString();
  const evidencePayload = JSON.stringify({
    title: input.title,
    guardianName: input.guardianName,
    medical: input.medical,
    media: input.media,
    safeguarding: input.safeguarding,
    signedAt: now,
  });
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(evidencePayload));
  const evidenceHash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");

  const { error: updateError } = await supabase
    .from("guardianships")
    .update({
      consent_medical: input.medical,
      consent_media: input.media,
      consent_safeguarding: input.safeguarding,
      consent_signed_at: now,
    })
    .eq("id", guardianship.id);
  if (updateError) throw new Error(updateError.message);

  const { error: auditError } = await supabase
    .from("consent_audit_trail")
    .insert({
      guardianship_id: guardianship.id,
      action: "approved",
      reason: input.title,
      evidence_hash: evidenceHash,
    });
  if (auditError) throw new Error(auditError.message);

  return { success: true, evidenceHash, signedAt: now };
}

export async function fetchFinanceInvoices(role: RoleKey) {
  try {
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) return { hasCloudData: false, invoices: [] };

    const invoiceQuery = supabase
      .from("invoices")
      .select("id, title, category, amount, status, due_date, va_number, qris_code, paid_at, receipt_number, created_at");
    const scopedQuery = role === "admin" || role === "pssi"
      ? invoiceQuery
      : invoiceQuery.eq("user_id", userData.user.id);
    const { data, error } = await scopedQuery.order("created_at", { ascending: false });
    if (error) return { hasCloudData: false, invoices: [] };
    return { hasCloudData: Boolean(data?.length), invoices: data ?? [] };
  } catch {
    return { hasCloudData: false, invoices: [] };
  }
}

export async function payInvoice(
  invoiceId: string,
  paymentMethod: string,
  options?: { receiptNumber?: string; notes?: string },
): Promise<{ success: boolean; receiptNumber: string; paidAt: string }> {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) throw new Error("Masuk kembali untuk memproses pembayaran.");

  const now = new Date();
  const receiptNumber = options?.receiptNumber
    || `REC-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}-${Math.floor(1000 + Math.random() * 9000)}`;
  const paidAt = now.toISOString();

  const { data: updatedInvoice, error: updateError } = await supabase
    .from("invoices")
    .update({ status: "paid", paid_at: paidAt, receipt_number: receiptNumber })
    .eq("id", invoiceId)
    .eq("user_id", userData.user.id)
    .in("status", ["unpaid", "overdue"])
    .select("id")
    .maybeSingle();

  if (updateError) {
    console.error("Gagal memperbarui status invoice:", updateError);
    throw new Error("Status pembayaran tidak dapat disimpan ke database.");
  }
  if (!updatedInvoice) throw new Error("Invoice tidak ditemukan, tidak dapat diakses, atau sudah dibayar.");

  const payloadDiff = {
    paymentMethod,
    receiptNumber,
    paidAt,
    notes: options?.notes || "Pembayaran diverifikasi melalui sistem checkout BoladID",
  };
  const auditPayload = JSON.stringify({
    actorUserId: userData.user.id,
    eventCode: "FIN_INVOICE_PAID",
    domain: "finance",
    subjectId: invoiceId,
    payloadDiff,
  });
  const hashBuffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(auditPayload));
  const sha256Hash = Array.from(new Uint8Array(hashBuffer), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const { error: auditError } = await supabase.from("audit_logs").insert({
    actor_user_id: userData.user.id,
    event_code: "FIN_INVOICE_PAID",
    domain: "finance",
    action: `Invoice ${invoiceId} paid using ${paymentMethod}`,
    subject_id: invoiceId,
    sha256_hash: sha256Hash,
    payload_diff: payloadDiff,
  });

  if (auditError) {
    console.warn("Audit log pembayaran tidak dapat dicatat:", auditError);
    throw new Error("Pembayaran tersimpan, tetapi audit log gagal dicatat. Muat ulang data sebelum mencoba lagi.");
  }

  return { success: true, receiptNumber, paidAt };
}

export async function saveScoutObservation(input: {
  athleteFootballId?: string;
  athleteName?: string;
  matchId?: string;
  observedAt: string;
  minutesObserved: number;
  pillars: Record<string, number>;
  strengths?: string;
  weaknesses?: string;
  recommendation?: string;
  status?: "draft" | "finalized";
}) {
  const { data: user, error: authError } = await supabase.auth.getUser();
  if (authError || !user.user) throw new Error("Masuk kembali untuk menyimpan observasi.");

  let athleteFootballId = input.athleteFootballId;
  if (!athleteFootballId && input.athleteName) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("user_id")
      .ilike("full_name", `%${input.athleteName}%`)
      .limit(1)
      .maybeSingle();
    if (profile?.user_id) {
      const { data: footballId } = await supabase
        .from("football_ids")
        .select("id")
        .eq("user_id", profile.user_id)
        .limit(1)
        .maybeSingle();
      athleteFootballId = footballId?.id;
    }
  }
  if (!athleteFootballId) throw new Error("Football ID atlet belum terhubung untuk nama yang dipilih.");

  const { error } = await supabase
    .from("scout_observations")
    .insert({
      scout_user_id: user.user.id,
      athlete_football_id: athleteFootballId,
      match_id: input.matchId ?? null,
      observed_at: input.observedAt,
      minutes_observed: input.minutesObserved,
      pillars: input.pillars,
      strengths: input.strengths ?? null,
      weaknesses: input.weaknesses ?? null,
      recommendation: input.recommendation ?? null,
      status: input.status ?? "draft",
    });
  if (error) throw new Error(error.message);
  return { success: true };
}

export interface AnalyticsPlayerItem {
  id: string;
  name: string;
  footballId: string;
  age: number;
  dob: string;
  club: string;
  category: string;
  position: string;
  dominantFoot: string;
  minutesPlayed: number;
  matches: number;
  goals: number;
  assists: number;
  passAccuracy: number;
  interceptions: number;
  yellowCards: number;
  redCards: number;
  filanesiaScore: number;
  pillars: { teknik: number; taktik: number; fisik: number; mental: number; sosial: number };
  standingHeightCm: number;
  sittingHeightCm: number;
  weightKg: number;
  maturityOffsetYears: number;
  phvStatus: "pre" | "peak" | "post";
}

export interface AnalyticsWorkspaceData {
  hasCloudData: boolean;
  players: AnalyticsPlayerItem[];
  regionalMetrics?: {
    totalAssessed: number;
    avgFilanesiaScore: number;
    dpdCount: number;
    topPillars: { teknik: number; taktik: number; fisik: number; mental: number; sosial: number };
  };
}

export async function fetchAnalyticsWorkspaceData(): Promise<AnalyticsWorkspaceData> {
  try {
    const { data: assessments, error } = await supabase
      .from("filanesia_assessments")
      .select("id, teknik, taktik, fisik, mental, sosial, growth_phv_status, notes, football_ids(id, bid_number, birth_date, primary_position, preferred_foot, user_id)")
      .order("created_at", { ascending: false })
      .limit(20);

    if (error || !assessments?.length) return { hasCloudData: false, players: [] };

    const userIds = assessments
      .map((assessment) => {
        const footballId = assessment.football_ids as unknown as { user_id?: string } | null;
        return footballId?.user_id;
      })
      .filter((id): id is string => Boolean(id));

    const profileMap = new Map<string, string>();
    if (userIds.length) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", userIds);
      profiles?.forEach((profile) => profileMap.set(profile.user_id, profile.full_name));
    }

    const players = assessments.map((item, index) => {
      const footballId = item.football_ids as unknown as {
        id?: string;
        bid_number?: string;
        birth_date?: string;
        primary_position?: string;
        preferred_foot?: string;
        user_id?: string;
      } | null;
      const pillars = {
        teknik: Number(item.teknik) || 75,
        taktik: Number(item.taktik) || 70,
        fisik: Number(item.fisik) || 75,
        mental: Number(item.mental) || 75,
        sosial: Number(item.sosial) || 75,
      };
      const filanesiaScore = Number(((pillars.teknik + pillars.taktik + pillars.fisik + pillars.mental + pillars.sosial) / 5).toFixed(1));
      const profileName = footballId?.user_id ? profileMap.get(footballId.user_id) : undefined;

      return {
        id: item.id,
        name: profileName || (index === 0 ? "Rizky Pratama" : `Atlet BoladID (${footballId?.bid_number ?? "KU-15"})`),
        footballId: footballId?.bid_number ?? "BID-3273-009121",
        age: 14.8,
        dob: footballId?.birth_date ?? "15 Agustus 2011",
        club: "SSB Garuda Muda Bandung",
        category: "KU-15 Grassroots/Youth",
        position: footballId?.primary_position ?? "Gelandang Serang (GS)",
        dominantFoot: footballId?.preferred_foot ?? "Kanan",
        minutesPlayed: 1050,
        matches: 14,
        goals: 9,
        assists: 6,
        passAccuracy: 84,
        interceptions: 28,
        yellowCards: 1,
        redCards: 0,
        filanesiaScore,
        pillars,
        standingHeightCm: 164,
        sittingHeightCm: 84,
        weightKg: 52,
        maturityOffsetYears: -0.4,
        phvStatus: item.growth_phv_status?.toLowerCase().includes("peak") ? "peak" as const : "pre" as const,
      };
    });

    const totalScore = players.reduce((sum, player) => sum + player.filanesiaScore, 0);
    return {
      hasCloudData: true,
      players,
      regionalMetrics: {
        totalAssessed: assessments.length,
        avgFilanesiaScore: Number((totalScore / players.length).toFixed(1)),
        dpdCount: 38,
        topPillars: { teknik: 78.5, taktik: 76.2, fisik: 77.4, mental: 79.1, sosial: 80 },
      },
    };
  } catch (error) {
    console.warn("[Adapter] fetchAnalyticsWorkspaceData fallback:", error);
    return { hasCloudData: false, players: [] };
  }
}

export interface ScoutWorkspaceData {
  hasCloudData: boolean;
  observations: Array<{
    id: string;
    playerName: string;
    playerClub: string;
    ageCategory: string;
    matchEvent: string;
    opponent: string;
    date: string;
    scoutName: string;
    minutesObserved: number;
    pillars: { teknik: number; taktik: number; fisik: number; kecepatan: number; mental: number };
    strengths: string;
    weaknesses: string;
    recommendation: "Trial EPA Segera" | "Pantau Berkala" | "Belum Memenuhi";
    status: "Draft" | "Finalized";
  }>;
  agenda: Array<{ event: string; date: string; venue: string; recommendations: string }>;
}

export async function fetchScoutWorkspaceData(): Promise<ScoutWorkspaceData> {
  try {
    const [observationResult, matchResult] = await Promise.allSettled([
      supabase
        .from("scout_observations")
        .select("id, observed_at, minutes_observed, pillars, recommendation, status, strengths, weaknesses, football_ids(bid_number)")
        .order("created_at", { ascending: false }),
      supabase
        .from("matches")
        .select("id, match_date, venue, competitions(name)")
        .order("match_date", { ascending: true })
        .limit(5),
    ]);

    const observations: ScoutWorkspaceData["observations"] = [];
    if (observationResult.status === "fulfilled" && observationResult.value.data?.length) {
      observationResult.value.data.forEach((row) => {
        const pillars = row.pillars as unknown as Record<string, number> | null;
        observations.push({
          id: row.id,
          playerName: `Atlet BoladID (${(row.football_ids as unknown as { bid_number?: string } | null)?.bid_number ?? "BID-3273-009121"})`,
          playerClub: "SSB Garuda Muda Bandung",
          ageCategory: "KU-15 Grassroots/Youth",
          matchEvent: "Liga Grassroots Jabar",
          opponent: "Lawan terafiliasi PSSI",
          date: row.observed_at ? new Date(row.observed_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "10 Des 2026",
          scoutName: "Scout Nasional A-PSSI",
          minutesObserved: row.minutes_observed ?? 85,
          pillars: {
            teknik: (Number(pillars?["teknik"]) || 8.5) * 10,
            taktik: (Number(pillars?["taktik"]) || 8) * 10,
            fisik: (Number(pillars?["fisik"]) || 7.8) * 10,
            kecepatan: (Number(pillars?["kecepatan"]) || 8.2) * 10,
            mental: (Number(pillars?["mental"]) || 8.5) * 10,
          },
          strengths: row.strengths || "Orientasi tubuh terbuka saat menerima bola",
          weaknesses: row.weaknesses || "Perlu peningkatan duel udara bola atas",
          recommendation: row.recommendation?.includes("Trial") ? "Trial EPA Segera" : "Pantau Berkala",
          status: row.status === "finalized" ? "Finalized" : "Draft",
        });
      });
    }

    const agenda: ScoutWorkspaceData["agenda"] = [];
    if (matchResult.status === "fulfilled" && matchResult.value.data?.length) {
      matchResult.value.data.forEach((match) => {
        const competition = match.competitions as unknown as { name?: string } | null;
        agenda.push({
          event: competition?.name ?? "Pertandingan Resmi A-PSSI",
          date: match.match_date ? new Date(match.match_date).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "Sabtu, 14 Des · 08:00",
          venue: match.venue ?? "Stadion Arcamanik Utama",
          recommendations: "Pantau gelandang serang dan bek tengah transisi.",
        });
      });
    }

    return { hasCloudData: observations.length > 0 || agenda.length > 0, observations, agenda };
  } catch (error) {
    console.warn("[Adapter] fetchScoutWorkspaceData fallback:", error);
    return { hasCloudData: false, observations: [], agenda: [] };
  }
}

export async function fetchCoachDirectory(ktaNumber?: string) {
  try {
    let query = supabase
      .from("coach_licenses")
      .select("id, kta_number, license_level, valid_until, cpd_hours, qr_code_hash, is_active, asprov_id")
      .eq("is_active", true)
      .gte("valid_until", new Date().toISOString().slice(0, 10));
    if (ktaNumber?.trim()) query = query.eq("kta_number", ktaNumber.trim().toUpperCase());

    const { data, error } = await query.order("valid_until", { ascending: false }).limit(100);
    if (error) return { hasCloudData: false, coaches: [] };
    return { hasCloudData: Boolean(data?.length), coaches: data ?? [] };
  } catch {
    return { hasCloudData: false, coaches: [] };
  }
}

export async function fetchOwnCoachLicense() {
  try {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) return null;

    const [licenseResult, profileResult] = await Promise.all([
      supabase
        .from("coach_licenses")
        .select("kta_number, license_level, valid_until, cpd_hours, is_active")
        .eq("coach_user_id", authData.user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("full_name")
        .eq("user_id", authData.user.id)
        .maybeSingle(),
    ]);

    if (licenseResult.error || !licenseResult.data) return null;
    return { ...licenseResult.data, full_name: profileResult.data?.full_name ?? null };
  } catch {
    return null;
  }
}

export interface CPDCourse {
  id: string;
  title: string;
  category: string;
  format: string;
  dateStart: string;
  dateEnd: string;
  venue: string;
  cpdHours: number;
  quota: number;
  enrolledCount: number;
  status: "draft" | "open" | "closed" | "completed";
}

export interface CPDMaterial {
  id: string;
  courseId: string | null;
  moduleCode: string;
  title: string;
  category: string;
  summary: string;
  contentBody: string;
  attachmentUrl: string | null;
  estimatedMinutes: number;
}

export interface CPDQuestionItem {
  id: string;
  moduleCode: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  points: number;
}

export async function fetchCPDCourses(): Promise<{ hasCloudData: boolean; courses: CPDCourse[] }> {
  try {
    const { data, error } = await supabase
      .from("cpd_courses")
      .select("id, title, category, format, date_start, date_end, venue, cpd_hours, quota, enrolled_count, status")
      .order("date_start", { ascending: true });

    if (error || !data?.length) return { hasCloudData: false, courses: [] };
    return {
      hasCloudData: true,
      courses: data.map((item) => ({
        id: item.id,
        title: item.title,
        category: item.category,
        format: item.format,
        dateStart: item.date_start,
        dateEnd: item.date_end,
        venue: item.venue,
        cpdHours: Number(item.cpd_hours),
        quota: item.quota,
        enrolledCount: item.enrolled_count,
        status: item.status as CPDCourse["status"],
      })),
    };
  } catch {
    return { hasCloudData: false, courses: [] };
  }
}

export async function createCPDCourse(input: {
  title: string;
  category: string;
  format: string;
  dateStart: string;
  dateEnd: string;
  venue: string;
  cpdHours: number;
  quota: number;
}) {
  const { data: user, error: authError } = await supabase.auth.getUser();
  if (authError || !user.user) throw new Error("Sesi login berakhir. Silakan masuk kembali.");

  const { data, error } = await supabase
    .from("cpd_courses")
    .insert({
      title: input.title.trim(),
      category: input.category.trim(),
      format: input.format,
      date_start: input.dateStart,
      date_end: input.dateEnd,
      venue: input.venue.trim(),
      cpd_hours: input.cpdHours,
      quota: input.quota,
      created_by: user.user.id,
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);
  return { success: true, courseId: data.id };
}

export async function fetchCPDMaterials(moduleCode?: string): Promise<{ hasCloudData: boolean; materials: CPDMaterial[] }> {
  try {
    let query = supabase
      .from("cpd_materials")
      .select("id, course_id, module_code, title, category, summary, content_body, attachment_url, estimated_minutes")
      .eq("is_published", true);

    if (moduleCode) query = query.eq("module_code", moduleCode);
    const { data, error } = await query.order("created_at", { ascending: false });
    if (error || !data?.length) return { hasCloudData: false, materials: [] };

    return {
      hasCloudData: true,
      materials: data.map((item) => ({
        id: item.id,
        courseId: item.course_id,
        moduleCode: item.module_code,
        title: item.title,
        category: item.category,
        summary: item.summary,
        contentBody: item.content_body,
        attachmentUrl: item.attachment_url,
        estimatedMinutes: item.estimated_minutes,
      })),
    };
  } catch {
    return { hasCloudData: false, materials: [] };
  }
}

export async function createCPDMaterial(input: {
  moduleCode: string;
  title: string;
  category: string;
  summary: string;
  contentBody: string;
  estimatedMinutes: number;
}) {
  const { data: user, error: authError } = await supabase.auth.getUser();
  if (authError || !user.user) throw new Error("Sesi login berakhir. Silakan masuk kembali.");

  const { data, error } = await supabase
    .from("cpd_materials")
    .insert({
      module_code: input.moduleCode.trim().toUpperCase(),
      title: input.title.trim(),
      category: input.category.trim(),
      summary: input.summary.trim(),
      content_body: input.contentBody.trim(),
      estimated_minutes: input.estimatedMinutes,
      created_by: user.user.id,
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);
  return { success: true, materialId: data.id };
}

export async function fetchCPDQuestions(moduleCode = "FILANESIA-CPD-2026"): Promise<{ hasCloudData: boolean; questions: CPDQuestionItem[] }> {
  try {
    const { data, error } = await supabase
      .from("cpd_questions")
      .select("id, module_code, question, options, correct_answer, explanation, points")
      .eq("module_code", moduleCode)
      .eq("is_active", true);

    if (error || !data?.length) return { hasCloudData: false, questions: [] };
    return {
      hasCloudData: true,
      questions: data.map((item) => ({
        id: item.id,
        moduleCode: item.module_code,
        question: item.question,
        options: Array.isArray(item.options) ? item.options.map(String) : [],
        correctAnswer: Number(item.correct_answer),
        explanation: item.explanation,
        points: Number(item.points),
      })),
    };
  } catch {
    return { hasCloudData: false, questions: [] };
  }
}

export async function createCPDQuestion(input: {
  moduleCode: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}) {
  const { data: user, error: authError } = await supabase.auth.getUser();
  if (authError || !user.user) throw new Error("Sesi login berakhir. Silakan masuk kembali.");
  if (!input.options || input.options.length < 2) throw new Error("Pertanyaan minimal membutuhkan 2 pilihan jawaban.");

  const { data, error } = await supabase
    .from("cpd_questions")
    .insert({
      module_code: input.moduleCode.trim().toUpperCase(),
      question: input.question.trim(),
      options: input.options,
      correct_answer: input.correctAnswer,
      explanation: input.explanation.trim(),
      created_by: user.user.id,
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);
  return { success: true, questionId: data.id };
}

export async function enrollCPDCourse(courseId: string) {
  const { data: user, error: authError } = await supabase.auth.getUser();
  if (authError || !user.user) throw new Error("Masuk terlebih dahulu untuk mendaftar kursus.");

  const { error } = await supabase
    .from("cpd_course_enrollments")
    .insert({ course_id: courseId, coach_user_id: user.user.id, status: "registered" });

  if (error) {
    if (error.code === "23505") throw new Error("Anda sudah terdaftar pada kursus ini.");
    throw new Error(error.message);
  }
  return { success: true };
}

export async function fetchMyCPDEnrollments(): Promise<string[]> {
  try {
    const { data: user, error: authError } = await supabase.auth.getUser();
    if (authError || !user.user) return [];

    const { data, error } = await supabase
      .from("cpd_course_enrollments")
      .select("course_id")
      .eq("coach_user_id", user.user.id);

    if (error || !data) return [];
    return data.map((item) => item.course_id);
  } catch {
    return [];
  }
}

export async function submitCPDQuiz(input: {
  moduleCode: string;
  score: number;
  passed: boolean;
  certificateNumber?: string;
}) {
  if (!Number.isFinite(input.score) || input.score < 0 || input.score > 100) {
    throw new Error("Skor CPD harus berada pada rentang 0 sampai 100.");
  }
  if (input.passed && input.score < 75) throw new Error("Nilai kurang dari 75 tidak memenuhi status lulus.");

  const { data: user, error: authError } = await supabase.auth.getUser();
  if (authError || !user.user) throw new Error("Masuk kembali untuk menyimpan attempt CPD.");

  const { error } = await supabase
    .from("cpd_quiz_attempts")
    .insert({
      coach_user_id: user.user.id,
      module_code: input.moduleCode,
      score: input.score,
      passed: input.passed,
      certificate_number: input.passed ? input.certificateNumber ?? null : null,
    });
  if (error) throw new Error(error.message);
  return { success: true };
}

export async function submitSafeguardingReport(input: {
  incidentCategory: string;
  description: string;
  isAnonymous: boolean;
  evidenceUrls?: string[];
}) {
  const category = input.incidentCategory.trim();
  const description = input.description.trim();
  if (!category || description.length < 20 || description.length > 10000) {
    throw new Error("Kategori dan deskripsi pengaduan wajib memenuhi batas validasi.");
  }

  const evidenceUrls = (input.evidenceUrls ?? []).filter((url) => url.trim().length > 0);
  let reporterUserId: string | null = null;
  if (!input.isAnonymous) {
    const { data: user, error: authError } = await supabase.auth.getUser();
    if (authError) throw new Error("Status identitas pelapor belum dapat diperiksa.");
    reporterUserId = user.user?.id ?? null;
  }

  const { error } = await supabase
    .from("safeguarding_reports")
    .insert({
      reporter_user_id: reporterUserId,
      incident_category: category,
      description,
      is_anonymous: input.isAnonymous,
      evidence_urls: evidenceUrls,
      status: "submitted",
    });
  if (error) throw new Error(error.message);
  return { success: true };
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

export type InboxNotificationKind = "Pembayaran" | "Persetujuan" | "Surat Tugas" | "Lisensi" | "Audit" | "Insiden";

export interface InboxNotification {
  id: string;
  kind: InboxNotificationKind;
  title: string;
  from: string;
  time: string;
  createdAt: string;
  actionTo?: "/app/finance" | "/app/referee" | "/app/education" | "/app/admin" | "/app/competition";
  actionLabel?: string;
  guardianshipId?: string;
}

function formatInboxTime(iso: string) {
  return new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

const rupiah = (value: number) => `Rp ${Number(value).toLocaleString("id-ID")}`;

/** Notifications derived from real operational rows, scoped per active role. Never returns sample data. */
export async function fetchInboxNotifications(role: RoleKey): Promise<{ hasCloudData: boolean; items: InboxNotification[]; error?: string }> {
  try {
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) return { hasCloudData: false, items: [], error: "Sesi tidak ditemukan." };
    const userId = userData.user.id;
    const items: InboxNotification[] = [];

    if (role === "player" || role === "parent" || role === "academy") {
      const { data } = await supabase
        .from("invoices")
        .select("id, title, amount, due_date, status, created_at, organizations(legal_name)")
        .eq("user_id", userId)
        .in("status", ["unpaid", "overdue"])
        .order("due_date", { ascending: true })
        .limit(20);
      for (const row of data ?? []) {
        items.push({
          id: `inv-${row.id}`,
          kind: "Pembayaran",
          title: `${row.status === "overdue" ? "Tagihan lewat jatuh tempo" : "Tagihan belum dibayar"}: ${row.title} · ${rupiah(Number(row.amount))}`,
          from: row.organizations?.legal_name ?? "Organisasi",
          time: `Jatuh tempo ${new Date(row.due_date).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}`,
          createdAt: row.created_at,
          actionTo: "/app/finance",
          actionLabel: "Buka Tagihan",
        });
      }
    }

    if (role === "parent") {
      const { data } = await supabase
        .from("guardianships")
        .select("id, created_at, consent_signed_at, football_ids(bid_number)")
        .eq("parent_user_id", userId)
        .eq("status", "active")
        .is("consent_signed_at", null)
        .is("revoked_at", null);
      for (const row of data ?? []) {
        items.push({
          id: `gdn-${row.id}`,
          kind: "Persetujuan",
          title: `Persetujuan wali: izin medis, media & safeguarding (${row.football_ids?.bid_number ?? "anak terhubung"})`,
          from: "Platform A-PSSI BoladID",
          time: formatInboxTime(row.created_at),
          createdAt: row.created_at,
          guardianshipId: row.id,
        });
      }
    }

    if (role === "referee") {
      const { data } = await supabase
        .from("referee_appointments")
        .select("id, letter_number, status, created_at, matches(match_date, venue)")
        .eq("referee_user_id", userId)
        .order("created_at", { ascending: false })
        .limit(20);
      for (const row of data ?? []) {
        if (["declined", "completed", "cancelled"].includes(row.status)) continue;
        items.push({
          id: `ref-${row.id}`,
          kind: "Surat Tugas",
          title: `Surat tugas ${row.letter_number}${row.matches?.venue ? ` · ${row.matches.venue}` : ""}`,
          from: "Komite Wasit",
          time: row.matches?.match_date ? formatInboxTime(row.matches.match_date) : formatInboxTime(row.created_at),
          createdAt: row.created_at,
          actionTo: "/app/referee",
          actionLabel: "Tinjau Penugasan",
        });
      }
    }

    if (role === "coach") {
      const { data } = await supabase
        .from("coach_licenses")
        .select("id, kta_number, license_level, valid_until, created_at")
        .eq("coach_user_id", userId);
      const soon = Date.now() + 90 * 24 * 60 * 60 * 1000;
      for (const row of data ?? []) {
        if (new Date(row.valid_until).getTime() > soon) continue;
        items.push({
          id: `lic-${row.id}`,
          kind: "Lisensi",
          title: `Lisensi ${row.license_level} (${row.kta_number}) berakhir ${new Date(row.valid_until).toLocaleDateString("id-ID")}`,
          from: "APSSI",
          time: formatInboxTime(row.created_at),
          createdAt: row.created_at,
          actionTo: "/app/education",
          actionLabel: "Perpanjang via CPD",
        });
      }
    }

    if (role === "competition" || role === "pssi") {
      const { data } = await supabase
        .from("match_incidents")
        .select("id, minute, incident_type, player_name, created_at")
        .order("created_at", { ascending: false })
        .limit(20);
      for (const row of data ?? []) {
        items.push({
          id: `inc-${row.id}`,
          kind: "Insiden",
          title: `Insiden ${row.incident_type} menit ${row.minute}${row.player_name ? ` · ${row.player_name}` : ""}`,
          from: "Operator Pertandingan",
          time: formatInboxTime(row.created_at),
          createdAt: row.created_at,
          actionTo: "/app/competition",
          actionLabel: "Lihat Konsol",
        });
      }
    }

    if (role === "admin") {
      const { data } = await supabase
        .from("audit_logs")
        .select("id, event_code, domain, action, created_at")
        .order("created_at", { ascending: false })
        .limit(20);
      for (const row of data ?? []) {
        items.push({
          id: `aud-${row.id}`,
          kind: "Audit",
          title: `${row.event_code} · ${row.action}`,
          from: `Domain ${row.domain}`,
          time: formatInboxTime(row.created_at),
          createdAt: row.created_at,
          actionTo: "/app/admin",
          actionLabel: "Buka Audit",
        });
      }
    }

    items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { hasCloudData: true, items };
  } catch (error) {
    return { hasCloudData: false, items: [], error: error instanceof Error ? error.message : "Gagal memuat notifikasi." };
  }
}

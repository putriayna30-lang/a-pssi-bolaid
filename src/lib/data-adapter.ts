import { readPlayerWorkspace, savePlayerAttendance } from "@/lib/player.functions";
import {
  calculateFilanesiaKU,
  hashIdentity,
  parentRegistrationInput,
  registrationInput,
  type PlayerAttendanceInput,
  type RegistrableRole,
} from "@/lib/player-input";
import type { Database, Json } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import {
  person,
  playerFilanesiaRadarData,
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
  type EPACategory,
  type RoleKey,
  type ChildRecord,
  type ConsentAuditItem,
} from "@/lib/boladid-data";

type OrganizationWorkspaceRole = Extract<
  RoleKey,
  "academy" | "club" | "competition" | "apssi" | "pssi"
>;
type OrganizationWorkspace = Pick<
  Database["public"]["Tables"]["organizations"]["Row"],
  | "id"
  | "slug"
  | "legal_name"
  | "org_type"
  | "accreditation_star"
  | "city"
  | "province"
  | "is_verified"
  | "address"
  | "safeguarding_pact"
>;

export interface RegisterAcademyInput {
  legalName: string;
  city: string;
  province: string;
  address?: string;
  ageCategories: string[];
  safeguardingPact: boolean;
}

export async function registerAcademyOrganization(input: RegisterAcademyInput): Promise<{
  organizationId: string;
  slug: string;
  legalName: string;
}> {
  const { data, error } = await supabase.rpc("register_academy_organization", {
    _legal_name: input.legalName.trim(),
    _city: input.city.trim(),
    _province: input.province.trim(),
    _address: input.address?.trim() || "",
    _age_categories: input.ageCategories,
    _safeguarding_pact: input.safeguardingPact,
  });

  if (error) {
    throw new Error(error.message || "Gagal mendaftarkan organisasi SSB baru.");
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Respons pendaftaran organisasi SSB tidak valid.");
  }

  const organizationId = data["organization_id"];
  const slug = data["slug"];
  const legalName = data["legal_name"];
  if (
    typeof organizationId !== "string" ||
    typeof slug !== "string" ||
    typeof legalName !== "string"
  ) {
    throw new Error("Respons pendaftaran organisasi SSB tidak lengkap.");
  }

  return {
    organizationId,
    slug,
    legalName,
  };
}

export async function fetchAuthenticatedRoleContext(): Promise<{
  roles: RoleKey[];
  fullName: string | null;
  email: string | null;
  verified: boolean;
  error: string | null;
}> {
  try {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      return {
        roles: [],
        fullName: null,
        email: null,
        verified: false,
        error: authError?.message ?? "Sesi pengguna tidak tersedia.",
      };
    }

    const [roleResult, profileResult] = await Promise.all([
      supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", authData.user.id)
        .eq("is_active", true),
      supabase.from("profiles").select("full_name").eq("user_id", authData.user.id).maybeSingle(),
    ]);

    if (roleResult.error || profileResult.error) {
      return {
        roles: [],
        fullName: null,
        email: authData.user.email ?? null,
        verified: false,
        error:
          roleResult.error?.message ??
          profileResult.error?.message ??
          "Role pengguna tidak dapat diverifikasi.",
      };
    }

    const roles = (roleResult.data ?? [])
      .map((row) => row.role as RoleKey)
      .filter((role, index, values) => values.indexOf(role) === index);

    const fullName =
      typeof profileResult.data?.full_name === "string" && profileResult.data.full_name.trim()
        ? profileResult.data.full_name.trim()
        : null;

    return {
      roles,
      fullName,
      email: authData.user.email ?? null,
      verified: true,
      error: null,
    };
  } catch (cause) {
    return {
      roles: [],
      fullName: null,
      email: null,
      verified: false,
      error: cause instanceof Error ? cause.message : "Role pengguna tidak dapat diverifikasi.",
    };
  }
}

async function fetchOrganizationWorkspace(role: OrganizationWorkspaceRole): Promise<{
  userId: string;
  organization: OrganizationWorkspace;
} | null> {
  try {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) return null;

    const { data: activeRole, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", authData.user.id)
      .eq("role", role)
      .eq("is_active", true)
      .maybeSingle();
    if (roleError || !activeRole) return null;

    const { data: membership, error: membershipError } = await supabase
      .from("organization_memberships")
      .select("organization_id")
      .eq("user_id", authData.user.id)
      .eq("role", role)
      .maybeSingle();
    if (membershipError || !membership) return null;

    const { data: organization, error: organizationError } = await supabase
      .from("organizations")
      .select(
        "id, slug, legal_name, org_type, accreditation_star, city, province, is_verified, address, safeguarding_pact",
      )
      .eq("id", membership.organization_id)
      .maybeSingle();
    if (organizationError || !organization) return null;

    return { userId: authData.user.id, organization };
  } catch {
    return null;
  }
}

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
    id: identity.id,
    status: identity.status,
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
    city:
      [workspace.profile?.city, workspace.profile?.province].filter(Boolean).join(", ") ||
      "Belum diisi",
  };
}

export async function fetchPlayerProfile(): Promise<PlayerProfile | null> {
  return mapPlayerProfile(await fetchPlayerDashboardData());
}

export async function registerAccount(role: RegistrableRole, input: Record<string, unknown>) {
  if (role !== "player" && role !== "parent") {
    throw new Error("Pendaftaran role staf hanya dapat dilakukan melalui persetujuan operator.");
  }
  const credentials = registrationInput.pick({ email: true, password: true }).parse(input);
  let metadata: Record<string, unknown>;

  switch (role) {
    case "player": {
      const data = registrationInput.parse(input);
      metadata = {
        full_name: data.fullName,
        phone: data.phone,
        registration_role: role,
        nik_hash: await hashIdentity(data.nik),
        nisn: data.nisn,
        birth_date: data.birthDate,
        birth_place: data.birthPlace,
        gender: data.gender,
      };
      break;
    }
    case "parent": {
      const data = parentRegistrationInput.parse(input);
      metadata = {
        full_name: data.fullName,
        phone: data.phone,
        registration_role: role,
        guardian_nik_hash: await hashIdentity(data.nik),
        relationship: data.relationship,
      };
      break;
    }
    default:
      throw new Error("Peran pendaftaran tidak didukung.");
  }

  const result = await supabase.auth.signUp({
    email: credentials.email,
    password: credentials.password,
    options: {
      emailRedirectTo: `${window.location.origin}/masuk`,
      data: metadata,
    },
  });
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

export async function registerPlayer(input: unknown) {
  return registerAccount("player", input as Record<string, unknown>);
}

export async function submitCoachStaffApplication(payload: Record<string, unknown>) {
  const { data, error } = await supabase.rpc("submit_coach_application", { p_payload: payload });
  if (error) throw new Error(error.message);
  return data;
}

export async function submitSSBStaffApplication(
  payload: Record<string, unknown>,
  organizationId?: string,
) {
  const { data, error } = await supabase.rpc("submit_ssb_application", {
    p_payload: payload,
    p_organization_id: organizationId ?? null,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function submitRefereeStaffApplication(payload: Record<string, unknown>) {
  const { data, error } = await supabase.rpc("submit_referee_application", { p_payload: payload });
  if (error) throw new Error(error.message);
  return data;
}

export async function submitOrganizerStaffApplication(
  payload: Record<string, unknown>,
  organizationId?: string,
) {
  const { data, error } = await supabase.rpc("submit_organizer_application", {
    p_payload: payload,
    p_organization_id: organizationId ?? null,
  });
  if (error) throw new Error(error.message);
  return data;
}

export interface StaffApplicationItem {
  id: string;
  applicantUserId: string;
  requestedRole: string;
  status: string;
  organizationId: string | null;
  payload: Record<string, unknown>;
  reviewNotes: string | null;
  createdAt: string;
}

export async function fetchStaffApplications(): Promise<StaffApplicationItem[]> {
  const { data, error } = await supabase
    .from("staff_applications")
    .select(
      "id, applicant_user_id, requested_role, status, organization_id, payload, review_notes, created_at",
    )
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({
    id: row.id,
    applicantUserId: row.applicant_user_id,
    requestedRole: row.requested_role,
    status: row.status,
    organizationId: row.organization_id,
    payload:
      typeof row.payload === "object" && row.payload !== null
        ? (row.payload as Record<string, unknown>)
        : {},
    reviewNotes: row.review_notes,
    createdAt: row.created_at,
  }));
}

export async function reviewStaffApplication(
  applicationId: string,
  decision: "approved" | "rejected",
  reviewNotes?: string,
) {
  const { data, error } = await supabase.rpc("approve_staff_application", {
    p_application_id: applicationId,
    p_decision: decision,
    p_review_notes: reviewNotes ?? null,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function grantStaffRole(applicationId: string) {
  const { data, error } = await supabase.rpc("grant_staff_role", {
    p_application_id: applicationId,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function submitPlayerAttendance(input: PlayerAttendanceInput) {
  return savePlayerAttendance({ data: input });
}

export interface PublicCompetition {
  name: string;
  org: string;
  status: string;
  teams: number | null;
  date: string;
}

export interface PublicAcademy {
  name: string;
  city: string;
  groups: string;
  players: number | null;
  verified: boolean;
}

export interface OpenCompetitionItem {
  id: string;
  name: string;
  organizerName: string;
  ageCategory: string;
  status: string;
  registrationStatus: string;
  startDate: string;
  endDate: string;
  registrationOpenAt: string | null;
  registrationCloseAt: string | null;
  registrationFee: number;
  format: string | null;
  teamCapacity: number | null;
  primaryVenue: string | null;
  secondaryVenue: string | null;
}

export interface AcademyCompetitionEntry {
  id: string;
  competitionId: string;
  teamId: string;
  teamName: string;
  ageCategory: string;
  registrationNumber: string | null;
  status: "draft" | "submitted" | "revision" | "approved" | "rejected" | "withdrawn";
  reviewNotes: string | null;
  submittedAt: string | null;
}

export interface CompetitionRegistrationTeam {
  id: string;
  name: string;
  ageCategory: string;
}

export interface ClubCompetitionWorkspace {
  teams: CompetitionRegistrationTeam[];
  entries: AcademyCompetitionEntry[];
}

export interface CreateCompetitionInput {
  name: string;
  ageCategory: string;
  startDate: string;
  endDate: string;
  registrationOpenAt?: string;
  registrationCloseAt?: string;
  format?: string;
  teamCapacity?: number;
  registrationFee?: number;
  halfDurationMinutes?: number;
  ballSize?: string;
  substitutionRule?: string;
  primaryVenue?: string;
  secondaryVenue?: string;
}

function nullableRpcArgument<T>(value: T | null | undefined): T {
  return (value ?? null) as T;
}

export async function createCompetition(
  input: CreateCompetitionInput,
): Promise<{ id: string; name: string }> {
  const { data, error } = await supabase.rpc("create_competition", {
    _name: input.name.trim(),
    _age_category: input.ageCategory,
    _start_date: input.startDate,
    _end_date: input.endDate,
    _registration_open_at: nullableRpcArgument(input.registrationOpenAt),
    _registration_close_at: nullableRpcArgument(input.registrationCloseAt),
    _format: nullableRpcArgument(input.format),
    _team_capacity: nullableRpcArgument(input.teamCapacity),
    _registration_fee: input.registrationFee ?? 0,
    _half_duration_minutes: nullableRpcArgument(input.halfDurationMinutes),
    _ball_size: nullableRpcArgument(input.ballSize),
    _substitution_rule: nullableRpcArgument(input.substitutionRule),
    _primary_venue: nullableRpcArgument(input.primaryVenue),
    _secondary_venue: nullableRpcArgument(input.secondaryVenue),
  });
  if (error) throw new Error(error.message);
  const result = data ? toJsonObject(data as Json) : {};
  const competitionId = result["competition_id"];
  if (typeof competitionId !== "string")
    throw new Error("Database tidak mengembalikan ID draf kompetisi.");
  return {
    id: competitionId,
    name: typeof result["name"] === "string" ? result["name"] : input.name,
  };
}

export interface CompetitionReviewItem {
  id: string;
  name: string;
  ageCategory: string;
  startDate: string;
  endDate: string;
  organizerName: string;
}

export async function fetchPendingCompetitionReviews(): Promise<CompetitionReviewItem[]> {
  const { data, error } = await supabase
    .from("competitions")
    .select("id, name, age_category, start_date, end_date, organizations(legal_name)")
    .eq("status", "draft")
    .eq("is_published", false)
    .order("created_at", { ascending: true });
  if (error || !data) return [];

  return data.map((row) => ({
    id: row.id,
    name: row.name,
    ageCategory: row.age_category,
    startDate: row.start_date,
    endDate: row.end_date,
    organizerName: row.organizations?.legal_name ?? "Penyelenggara belum tercatat",
  }));
}

export async function reviewCompetition(input: {
  competitionId: string;
  decision: "approved" | "revision" | "rejected";
  notes: string;
}) {
  const reviewClient = supabase as unknown as {
    rpc: (
      functionName: "review_competition",
      args: { p_competition_id: string; p_decision: string; p_notes: string },
    ) => PromiseLike<{ data: Json | null; error: { message: string } | null }>;
  };
  const { data, error } = await reviewClient.rpc("review_competition", {
    p_competition_id: input.competitionId,
    p_decision: input.decision,
    p_notes: input.notes.trim(),
  });
  if (error) throw new Error(error.message);
  const result = data ? toJsonObject(data) : {};
  if (result["competition_id"] !== input.competitionId || result["decision"] !== input.decision) {
    throw new Error("Konfirmasi keputusan kompetisi tidak valid.");
  }
  return { success: true };
}

export async function fetchOpenCompetitions(): Promise<OpenCompetitionItem[]> {
  const { data, error } = await supabase
    .from("competitions")
    .select(
      "id, name, age_category, status, registration_status, start_date, end_date, registration_open_at, registration_close_at, registration_fee, format, team_capacity, primary_venue, secondary_venue, organizations(legal_name)",
    )
    .eq("is_published", true)
    .eq("registration_status", "open")
    .order("start_date", { ascending: true });
  if (error || !data) return [];
  return data.map((competition) => {
    const organization = competition.organizations as unknown as { legal_name?: string } | null;
    return {
      id: competition.id,
      name: competition.name,
      organizerName: organization?.legal_name ?? "Penyelenggara belum tercatat",
      ageCategory: competition.age_category,
      status: competition.status,
      registrationStatus: competition.registration_status,
      startDate: competition.start_date,
      endDate: competition.end_date,
      registrationOpenAt: competition.registration_open_at,
      registrationCloseAt: competition.registration_close_at,
      registrationFee: Number(competition.registration_fee || 0),
      format: competition.format,
      teamCapacity: competition.team_capacity,
      primaryVenue: competition.primary_venue,
      secondaryVenue: competition.secondary_venue,
    };
  });
}

export async function fetchAcademyCompetitionEntries(): Promise<AcademyCompetitionEntry[]> {
  const workspace = await fetchOrganizationWorkspace("academy");
  if (!workspace) return [];
  const { data, error } = await supabase
    .from("competition_team_entries")
    .select(
      "id, competition_id, team_id, age_category, registration_number, status, review_notes, submitted_at, teams(name)",
    )
    .eq("organization_id", workspace.organization.id)
    .order("submitted_at", { ascending: false, nullsFirst: false });
  if (error || !data) return [];
  return data.map((entry) => {
    const team = entry.teams as unknown as { name?: string } | null;
    const status = entry.status as AcademyCompetitionEntry["status"];
    return {
      id: entry.id,
      competitionId: entry.competition_id,
      teamId: entry.team_id,
      teamName: team?.name ?? "Tim belum tercatat",
      ageCategory: entry.age_category,
      registrationNumber: entry.registration_number,
      status,
      reviewNotes: entry.review_notes,
      submittedAt: entry.submitted_at,
    };
  });
}

export async function fetchClubCompetitionWorkspace(): Promise<ClubCompetitionWorkspace> {
  const workspace = await fetchOrganizationWorkspace("club");
  if (!workspace) {
    throw new Error("Akun klub belum terhubung ke organisasi klub.");
  }

  const [teamsResult, entriesResult] = await Promise.all([
    supabase
      .from("teams")
      .select("id, name, age_category")
      .eq("organization_id", workspace.organization.id)
      .order("age_category", { ascending: true }),
    supabase
      .from("competition_team_entries")
      .select(
        "id, competition_id, team_id, age_category, registration_number, status, review_notes, submitted_at, teams(name)",
      )
      .eq("organization_id", workspace.organization.id)
      .order("submitted_at", { ascending: false, nullsFirst: false }),
  ]);

  if (teamsResult.error || entriesResult.error) {
    throw new Error(
      teamsResult.error?.message ??
        entriesResult.error?.message ??
        "Data pendaftaran klub belum dapat dimuat.",
    );
  }

  return {
    teams: (teamsResult.data ?? []).map((team) => ({
      id: team.id,
      name: team.name,
      ageCategory: team.age_category,
    })),
    entries: (entriesResult.data ?? []).map((entry) => {
      const team = entry.teams as unknown as { name?: string } | null;
      return {
        id: entry.id,
        competitionId: entry.competition_id,
        teamId: entry.team_id,
        teamName: team?.name ?? "Tim belum tercatat",
        ageCategory: entry.age_category,
        registrationNumber: entry.registration_number,
        status: entry.status as AcademyCompetitionEntry["status"],
        reviewNotes: entry.review_notes,
        submittedAt: entry.submitted_at,
      };
    }),
  };
}

export async function submitAcademyCompetitionEntry(input: {
  competitionId: string;
  teamId: string;
}): Promise<{ entryId: string; registrationNumber: string }> {
  const { data, error } = await supabase.rpc("submit_academy_competition_entry", {
    _competition_id: input.competitionId,
    _team_id: input.teamId,
  });
  if (error) throw new Error(error.message);
  const result = data ? toJsonObject(data as Json) : {};
  return {
    entryId: typeof result["entry_id"] === "string" ? result["entry_id"] : "",
    registrationNumber:
      typeof result["registration_number"] === "string" ? result["registration_number"] : "",
  };
}

export async function submitClubCompetitionEntry(input: {
  competitionId: string;
  teamId: string;
}): Promise<{ entryId: string; registrationNumber: string }> {
  const { data, error } = await supabase.rpc("submit_academy_competition_entry", {
    _competition_id: input.competitionId,
    _team_id: input.teamId,
  });
  if (error) throw new Error(error.message);
  const result = data ? toJsonObject(data as Json) : {};
  return {
    entryId: typeof result["entry_id"] === "string" ? result["entry_id"] : "",
    registrationNumber:
      typeof result["registration_number"] === "string" ? result["registration_number"] : "",
  };
}

export async function withdrawClubCompetitionEntry(entryId: string): Promise<void> {
  const { error } = await supabase.rpc("withdraw_competition_entry", { _entry_id: entryId });
  if (error) throw new Error(error.message);
}

export async function withdrawAcademyCompetitionEntry(entryId: string): Promise<void> {
  const { error } = await supabase.rpc("withdraw_competition_entry", { _entry_id: entryId });
  if (error) throw new Error(error.message);
}

export async function fetchPublicCompetitions(): Promise<PublicCompetition[]> {
  try {
    const { data, error } = await supabase.rpc("get_public_competitions");

    if (error || !data) return [];
    return data.map((competition) => {
      return {
        name: competition.name,
        org: competition.organizer_name,
        status: competition.status || "Status belum diumumkan",
        teams: Number(competition.teams),
        date:
          competition.start_date && competition.end_date
            ? `${competition.start_date} – ${competition.end_date}`
            : competition.start_date || competition.end_date || "Jadwal belum ditetapkan",
      };
    });
  } catch {
    return [];
  }
}

export interface CompetitionWorkspaceMatch {
  id: string;
  competitionName: string;
  date: string;
  venue: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: number | null;
  awayScore: number | null;
  status: string;
}

export interface CompetitionWorkspaceData {
  hasCloudData: boolean;
  organizationName: string | null;
  competitions: Array<{
    id: string;
    name: string;
    category: string;
    status: string;
    startDate: string;
    endDate: string;
  }>;
  matches: CompetitionWorkspaceMatch[];
}

export async function fetchCompetitionWorkspaceData(): Promise<CompetitionWorkspaceData> {
  const emptyWorkspace: CompetitionWorkspaceData = {
    hasCloudData: false,
    organizationName: null,
    competitions: [],
    matches: [],
  };

  try {
    const workspace = await fetchOrganizationWorkspace("competition");
    if (!workspace) return emptyWorkspace;

    const { data, error } = await supabase
      .from("competitions")
      .select(
        "id, name, age_category, status, start_date, end_date, matches(id, match_date, venue, status, home_score, away_score, home_team:teams!matches_home_team_id_fkey(name), away_team:teams!matches_away_team_id_fkey(name))",
      )
      .eq("organizer_id", workspace.organization.id)
      .order("start_date", { ascending: true });
    if (error || !data)
      return {
        ...emptyWorkspace,
        hasCloudData: true,
        organizationName: workspace.organization.legal_name,
      };

    const competitions = data.map((competition) => ({
      id: competition.id,
      name: competition.name,
      category: competition.age_category,
      status: competition.status,
      startDate: competition.start_date,
      endDate: competition.end_date,
    }));
    const matches: CompetitionWorkspaceMatch[] = data.flatMap((competition) =>
      (competition.matches ?? []).map((match) => ({
        id: match.id,
        competitionName: competition.name,
        date: match.match_date,
        venue: match.venue,
        homeTeam: match.home_team?.name ?? "Tim belum tercatat",
        awayTeam: match.away_team?.name ?? "Tim belum tercatat",
        homeScore: match.home_score,
        awayScore: match.away_score,
        status: match.status,
      })),
    );

    return {
      hasCloudData: true,
      organizationName: workspace.organization.legal_name,
      competitions,
      matches,
    };
  } catch {
    return emptyWorkspace;
  }
}

export async function fetchCompetitionDetail(
  compName?: string,
): Promise<CompetitionDetailData | null> {
  try {
    let query = supabase
      .from("competitions")
      .select(
        "id, name, age_category, sanction_p_ssi_number, start_date, end_date, organizer_id, organizations(legal_name)",
      );

    if (compName?.trim()) {
      query = query.ilike("name", `%${compName.trim()}%`);
    }

    const { data: comp, error: compErr } = await query.limit(1).maybeSingle();

    if (!compErr && comp) {
      const startYear = comp.start_date ? new Date(comp.start_date).getFullYear() : NaN;
      const endYear = comp.end_date ? new Date(comp.end_date).getFullYear() : NaN;
      const seasonLabel =
        !isNaN(startYear) && !isNaN(endYear)
          ? `Musim ${startYear}/${endYear}`
          : "Musim belum ditetapkan";

      const { data: matchRows, error: matchError } = await supabase
        .from("matches")
        .select(
          "id, match_date, venue, status, home_score, away_score, home_team:teams!matches_home_team_id_fkey(name), away_team:teams!matches_away_team_id_fkey(name)",
        )
        .eq("competition_id", comp.id)
        .order("match_date", { ascending: true });
      if (matchError) throw matchError;

      const matches = (matchRows ?? []).map((match) => ({
        id: match.id,
        stage: "Pertandingan",
        home: match.home_team?.name ?? "Tim tuan rumah",
        away: match.away_team?.name ?? "Tim tamu",
        ...(match.status === "completed" && match.home_score !== null && match.away_score !== null
          ? { score: `${match.home_score} - ${match.away_score}` }
          : {}),
        time: new Date(match.match_date).toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        venue: match.venue,
        status: match.status === "completed" ? ("completed" as const) : ("upcoming" as const),
      }));

      return {
        id: comp.id,
        name: comp.name,
        category: `Kelompok Usia ${comp.age_category} (Kompetitif)`,
        season: seasonLabel,
        sanctionNumber: comp.sanction_p_ssi_number || "Nomor sanksi belum tercatat",
        regulations: {
          duration: "Belum tercatat",
          ballSize: "Belum tercatat",
          substitutions: "Belum tercatat",
          venue: "Belum tercatat",
        },
        groupA: [],
        groupB: [],
        bracket: {
          semifinal1: {
            home: "Belum tersedia",
            away: "Belum tersedia",
            score: "-",
            status: "Belum tersedia",
          },
          semifinal2: {
            home: "Belum tersedia",
            away: "Belum tersedia",
            score: "-",
            status: "Belum tersedia",
          },
          final: {
            home: "Belum tersedia",
            away: "Belum tersedia",
            score: "-",
            status: "Belum tersedia",
          },
        },
        matches,
        topScorers: [],
      };
    }
  } catch (err) {
    console.warn("[Data Adapter] Gagal memuat detail kompetisi dari Supabase:", err);
  }

  return null;
}

export interface TeamRosterPlayer {
  id: string;
  footballId: string;
  name: string;
  jerseyNumber: number | null;
  position: string | null;
}

export interface PlayerMutationInput {
  rosterId: string;
  bidNumber: string;
  playerName: string;
  mutationType: "transfer" | "release" | "loan";
  targetOrganizationName?: string;
  targetOrganizationId?: string;
  reason: string;
  notes?: string;
  loanStartDate?: string;
  loanEndDate?: string;
  loanType?: "tournament_period" | "seasonal" | "development";
  competitionName?: string;
  allowRecall?: boolean;
}

export interface RecallPlayerLoanInput {
  rosterId: string;
  bidNumber: string;
  playerName: string;
  loanId?: string;
  reason: string;
}

export async function submitPlayerMutation(
  input: PlayerMutationInput,
): Promise<{ success: boolean; message: string }> {
  try {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) throw new Error("Sesi pengguna tidak valid.");

    if (input.mutationType === "loan") {
      if (!input.targetOrganizationId) throw new Error("Organisasi peminjam wajib dipilih.");
      if (!input.loanStartDate || !input.loanEndDate)
        throw new Error("Tanggal mulai dan berakhir peminjaman wajib diisi.");
      if (input.loanEndDate < input.loanStartDate)
        throw new Error("Tanggal berakhir peminjaman tidak boleh mendahului tanggal mulai.");

      const payloadDiff = {
        roster_id: input.rosterId,
        bid_number: input.bidNumber,
        player_name: input.playerName,
        mutation_type: "loan",
        target_organization_id: input.targetOrganizationId,
        target_organization: input.targetOrganizationName || "Organisasi tujuan",
        reason: input.reason,
        notes: input.notes || "",
        loan_start_date: input.loanStartDate,
        loan_end_date: input.loanEndDate,
        loan_type: input.loanType || "tournament_period",
        allow_recall: input.allowRecall ?? true,
        timestamp: new Date().toISOString(),
      };
      const hashBuffer = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(JSON.stringify(payloadDiff)),
      );
      const sha256Hash = Array.from(new Uint8Array(hashBuffer), (byte) =>
        byte.toString(16).padStart(2, "0"),
      ).join("");

      const rpcSubmitLoan = supabase.rpc as unknown as (
        fn: "submit_player_loan",
        args: Record<string, unknown>,
      ) => Promise<{ data: unknown; error: { message: string } | null }>;
      const { data, error } = await rpcSubmitLoan("submit_player_loan", {
        p_roster_id: input.rosterId,
        p_borrowing_organization_id: input.targetOrganizationId,
        p_start_date: input.loanStartDate,
        p_end_date: input.loanEndDate,
        p_loan_type: input.loanType || "tournament_period",
        p_allow_recall: input.allowRecall ?? true,
        p_reason: input.reason,
        p_notes: input.notes || "",
        p_sha256_hash: sha256Hash,
      });
      if (error) throw new Error(error.message);

      const result = data as unknown as { status?: string; loan_id?: string } | null;
      return {
        success: true,
        message: `Pengajuan peminjaman ${input.playerName} ke ${input.targetOrganizationName || "organisasi tujuan"} s/d ${input.loanEndDate} berhasil dibuat dan menunggu persetujuan.${result?.loan_id ? ` ID: ${result.loan_id}` : ""}`,
      };
    }

    const { error: rosterError } = await supabase
      .from("rosters")
      .update({ is_active: false, roster_status: "permanent" } as never)
      .eq("id", input.rosterId);
    if (rosterError) throw new Error(`Gagal memperbarui status roster: ${rosterError.message}`);

    const timestamp = new Date().toISOString();
    const payloadDiff = {
      roster_id: input.rosterId,
      bid_number: input.bidNumber,
      player_name: input.playerName,
      mutation_type: input.mutationType,
      target_organization: input.targetOrganizationName || "Bebas",
      reason: input.reason,
      notes: input.notes || "",
      timestamp,
    };
    const hashBuffer = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(JSON.stringify(payloadDiff)),
    );
    const sha256Hash = Array.from(new Uint8Array(hashBuffer), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");

    const { error: auditError } = await supabase.from("audit_logs").insert({
      actor_user_id: authData.user.id,
      event_code:
        input.mutationType === "transfer" ? "PLAYER_TRANSFER_INITIATED" : "PLAYER_RELEASED",
      domain: "mutation",
      action: input.mutationType,
      subject_id: input.rosterId,
      sha256_hash: sha256Hash,
      payload_diff: payloadDiff,
    });
    if (auditError)
      throw new Error(
        `Status roster diperbarui, tetapi audit log gagal dicatat: ${auditError.message}`,
      );

    return {
      success: true,
      message: `Pemain ${input.playerName} (${input.bidNumber}) berhasil ${input.mutationType === "transfer" ? "dimutasi ke " + (input.targetOrganizationName || "klub tujuan") : "dilepas (free release)"}.`,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Terjadi kesalahan saat memproses mutasi pemain.",
    };
  }
}

export interface DirectoryPlayerItem {
  id: string;
  bidNumber: string;
  fullName: string;
  birthDate: string;
  birthPlace: string;
  age: number;
  ku: string;
  position: string;
  dominantFoot: string;
  status: "verified" | "pending" | "unverified" | "rejected";
  isIndependent: boolean;
  teamId?: string | null;
  teamName?: string | null;
  organizationName?: string | null;
  jerseyNumber?: number | null;
  avatarUrl?: string | null;
  pendingDocumentsCount: number;
}

export interface GlobalPlayersDirectoryFilter {
  search?: string;
  status?: string;
  ageGroup?: string;
  affiliation?: "all" | "affiliated" | "independent";
  limit?: number;
  offset?: number;
}

export async function fetchGlobalPlayersDirectory(
  filter: GlobalPlayersDirectoryFilter = {},
): Promise<{ players: DirectoryPlayerItem[]; total: number }> {
  const { data, error } = await supabase.rpc("get_global_players_directory", {
    _search: filter.search || "",
    _status_filter: filter.status || "all",
    _age_group_filter: filter.ageGroup || "all",
    _affiliation_filter: filter.affiliation || "all",
    _limit: filter.limit ?? 50,
    _offset: filter.offset ?? 0,
  });

  if (error || !Array.isArray(data) || data.length === 0) {
    return { players: [], total: 0 };
  }

  const players: DirectoryPlayerItem[] = data.flatMap((rowValue) => {
    const row = toJsonObject(rowValue as Json);
    const statusValue =
      typeof row["verification_status"] === "string" ? row["verification_status"] : "pending";
    const status: DirectoryPlayerItem["status"] =
      statusValue === "verified" ||
      statusValue === "pending" ||
      statusValue === "unverified" ||
      statusValue === "rejected"
        ? statusValue
        : "pending";

    return [
      {
        id: typeof row["football_id_id"] === "string" ? row["football_id_id"] : "",
        bidNumber: typeof row["bid_number"] === "string" ? row["bid_number"] : "",
        fullName: typeof row["full_name"] === "string" ? row["full_name"] : "Pemain Belum Dinamai",
        birthDate: typeof row["birth_date"] === "string" ? row["birth_date"] : "",
        birthPlace:
          typeof row["birth_place"] === "string" && row["birth_place"] ? row["birth_place"] : "-",
        age:
          typeof row["calculated_age"] === "number"
            ? row["calculated_age"]
            : Number(row["calculated_age"] || 0),
        ku: typeof row["calculated_ku"] === "string" ? row["calculated_ku"] : "KU-12",
        position:
          typeof row["player_position"] === "string"
            ? row["player_position"]
            : typeof row["position"] === "string"
              ? row["position"]
              : "Pemain",
        dominantFoot: typeof row["dominant_foot"] === "string" ? row["dominant_foot"] : "Kanan",
        status,
        isIndependent: Boolean(row["is_independent"]),
        teamId: typeof row["current_team_id"] === "string" ? row["current_team_id"] : null,
        teamName: typeof row["current_team_name"] === "string" ? row["current_team_name"] : null,
        organizationName:
          typeof row["current_organization_name"] === "string"
            ? row["current_organization_name"]
            : null,
        jerseyNumber:
          typeof row["jersey_number"] === "number"
            ? row["jersey_number"]
            : Number(row["jersey_number"] || 0) || null,
        avatarUrl: typeof row["avatar_url"] === "string" ? row["avatar_url"] : null,
        pendingDocumentsCount:
          typeof row["pending_documents_count"] === "number"
            ? row["pending_documents_count"]
            : Number(row["pending_documents_count"] || 0),
      },
    ];
  });

  const firstRow = toJsonObject(data[0] as Json);
  const total =
    typeof firstRow["total_count"] === "number"
      ? firstRow["total_count"]
      : Number(firstRow["total_count"] || players.length);
  return { players, total };
}

export async function linkIndependentPlayerToSSB(input: {
  bidNumber: string;
  teamId: string;
  jerseyNumber: number;
  position?: string;
}): Promise<{ success: boolean; message: string }> {
  const { data, error } = await supabase.rpc("link_independent_player_to_ssb", {
    _bid_number: input.bidNumber.trim().toUpperCase(),
    _team_id: input.teamId,
    _jersey_number: input.jerseyNumber,
    _position: input.position || "Pemain",
  });

  if (error) {
    throw new Error(error.message || "Gagal menghubungkan pemain mandiri ke tim.");
  }

  const result = data ? toJsonObject(data as Json) : {};
  return {
    success: true,
    message:
      typeof result["message"] === "string" ? result["message"] : "Pemain berhasil dihubungkan.",
  };
}

export async function fetchTeamWorkspaceData() {
  const emptyWorkspace = {
    hasCloudData: false,
    teamId: "",
    teamName: "Tim belum terhubung",
    ageCategory: "",
    rosterCount: null as number | null,
    roster: [] as TeamRosterPlayer[],
    rosterError: null as string | null,
    upcomingSessionCount: null as number | null,
  };

  try {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError) return { ...emptyWorkspace, rosterError: authError.message };
    if (!authData.user) return emptyWorkspace;

    const { data: team, error: teamError } = await supabase
      .from("teams")
      .select("id, name, age_category")
      .eq("head_coach_id", authData.user.id)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (teamError) return { ...emptyWorkspace, rosterError: teamError.message };
    if (!team) return emptyWorkspace;

    const [rosterResult, sessionResult] = await Promise.all([
      supabase
        .from("rosters")
        .select("id, football_id, jersey_number, position, football_ids(bid_number, user_id)")
        .eq("team_id", team.id)
        .eq("is_active", true)
        .order("jersey_number", { ascending: true, nullsFirst: false }),
      supabase
        .from("training_sessions")
        .select("id")
        .eq("team_id", team.id)
        .eq("coach_id", authData.user.id)
        .gte("session_date", new Date().toISOString().slice(0, 10)),
    ]);

    const rosterRows = rosterResult.data ?? [];
    const footballIds = rosterRows.map(
      (row) =>
        row.football_ids as unknown as { bid_number?: string; user_id?: string | null } | null,
    );
    const profileUserIds = [
      ...new Set(
        footballIds
          .map((footballId) => footballId?.user_id)
          .filter((id): id is string => Boolean(id)),
      ),
    ];
    const { data: profiles } = profileUserIds.length
      ? await supabase.from("profiles").select("user_id, full_name").in("user_id", profileUserIds)
      : { data: [] };
    const profileNames = new Map(
      (profiles ?? []).map((profile) => [profile.user_id, profile.full_name]),
    );
    const roster: TeamRosterPlayer[] = rosterRows.map((row, index) => {
      const footballId = footballIds[index];
      return {
        id: row.id,
        footballId: footballId?.bid_number ?? "",
        name:
          (footballId?.user_id && profileNames.get(footballId.user_id)) ||
          (footballId?.bid_number ? `Football ID ${footballId.bid_number}` : "Pemain terdaftar"),
        jerseyNumber: row.jersey_number,
        position: row.position,
      };
    });

    return {
      hasCloudData: true,
      teamId: team.id,
      teamName: team.name,
      ageCategory: team.age_category,
      rosterCount: rosterResult.error ? null : roster.length,
      roster: rosterResult.error ? [] : roster,
      rosterError: rosterResult.error?.message ?? null,
      upcomingSessionCount: sessionResult.error ? null : (sessionResult.data?.length ?? 0),
    };
  } catch (err) {
    console.warn("[Data Adapter] Gagal memuat coach workspace:", err);
    return {
      ...emptyWorkspace,
      rosterError: err instanceof Error ? err.message : "Gagal memuat roster tim.",
    };
  }
}

export async function fetchPublicAcademies(): Promise<PublicAcademy[]> {
  try {
    const { data, error } = await supabase
      .from("organizations")
      .select("legal_name, city, accreditation_star, is_verified")
      .eq("org_type", "ssb")
      .order("accreditation_star", { ascending: false });

    if (error || !data) return [];
    return data.map((org) => ({
      name: org.legal_name,
      city: org.city || "Lokasi belum tercatat",
      groups: "Kelompok usia belum tercatat",
      players: null,
      verified: Boolean(org.is_verified),
    }));
  } catch {
    return [];
  }
}

export async function verifyCoachKta(ktaNumber: string) {
  const normalized = ktaNumber.trim().toUpperCase();
  try {
    const { data, error } = await supabase
      .from("coach_licenses")
      .select(
        "id, kta_number, license_level, valid_until, is_active, coach_user_id, asprov_id, organizations(legal_name)",
      )
      .eq("kta_number", normalized)
      .maybeSingle();

    if (error) throw new Error("Verifikasi KTA sementara tidak tersedia.");
    if (data) {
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
          coachName = "Nama tidak dipublikasikan";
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
  } catch {
    throw new Error("Verifikasi KTA sementara tidak tersedia.");
  }

  return null;
}

export async function verifyFootballId(bidNumber: string) {
  const normalized = bidNumber.trim().toUpperCase();
  try {
    const publicClient = supabase as unknown as {
      rpc: (
        functionName: "verify_public_football_id",
        args: { p_bid_number: string },
      ) => PromiseLike<{
        data: Array<{
          bid_number: string;
          status: Database["public"]["Enums"]["verification_status"];
        }> | null;
        error: { message: string } | null;
      }>;
    };
    const { data, error } = await publicClient.rpc("verify_public_football_id", {
      p_bid_number: normalized,
    });

    if (error) throw new Error("Verifikasi Football ID sementara tidak tersedia.");
    const identity = data?.[0];
    if (identity) return { footballId: identity.bid_number, status: identity.status };
  } catch {
    throw new Error("Verifikasi Football ID sementara tidak tersedia.");
  }
  return null;
}

export async function fetchPlayerFilanesiaAssessments(): Promise<{
  radarData: FilanesiaAssessment[];
  quarter: string;
  hasCloudData: boolean;
}> {
  const workspace = await fetchPlayerDashboardData();
  const row = workspace.assessments[0];
  if (!row) return { radarData: [], quarter: "", hasCloudData: true };
  const radarData: FilanesiaAssessment[] = (
    ["Teknik", "Taktik", "Fisik", "Mental", "Sosial"] as const
  ).map((pillar) => ({
    pillar,
    score: Number(row[pillar.toLowerCase() as "teknik" | "taktik" | "fisik" | "mental" | "sosial"]),
    benchmark: 0,
    subParams: [],
  }));
  return { radarData, quarter: row.quarter, hasCloudData: true };
}

export async function fetchRefereeAppointmentsData(): Promise<{
  appointments: RefereeAppointmentItem[];
  hasCloudData: boolean;
}> {
  try {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) return { appointments: [], hasCloudData: false };

    const { data, error } = await supabase
      .from("referee_appointments")
      .select(
        "id, letter_number, status, checked_in_at, decline_reason, checked_in_latitude, checked_in_longitude, checked_in_accuracy_m, matches(venue, match_date, competitions(name), home_team:teams!matches_home_team_id_fkey(name), away_team:teams!matches_away_team_id_fkey(name))",
      )
      .eq("referee_user_id", authData.user.id)
      .order("created_at", { ascending: false });

    if (error || !data || data.length === 0) {
      return { appointments: [], hasCloudData: false };
    }

    const cloudAppointments: RefereeAppointmentItem[] = data.map((apt) => {
      const match = apt.matches;
      const matchDate = match?.match_date ? new Date(match.match_date) : null;
      const competition = match?.competitions as unknown as { name?: string } | null;
      return {
        id: apt.id,
        letterNumber: apt.letter_number,
        match: match
          ? `${match.home_team?.name || "Tim belum tercatat"} vs ${match.away_team?.name || "Tim belum tercatat"}`
          : "Pertandingan belum tersedia",
        competition: competition?.name || "Kompetisi belum tercatat",
        role: "Wasit Utama",
        venue: match?.venue || "Venue belum tercatat",
        kickoff: matchDate
          ? `${matchDate.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} WIB`
          : "Waktu belum tercatat",
        date: matchDate
          ? matchDate.toLocaleDateString("id-ID", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })
          : "Tanggal belum ditetapkan",
        matchFee: "Honor belum tercatat",
        status: apt.status === "accepted" || apt.status === "declined" ? apt.status : "pending",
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
    return { appointments: [], hasCloudData: false };
  }
}

export async function fetchAdminAuditLogs(): Promise<any[]> {
  try {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) return [];

    const { data: adminRole, error: roleError } = await supabase
      .from("user_roles")
      .select("user_id")
      .eq("user_id", authData.user.id)
      .eq("role", "admin")
      .eq("is_active", true)
      .maybeSingle();
    if (roleError || !adminRole) return [];

    const { data, error } = await supabase
      .from("audit_logs")
      .select(
        "id, actor_user_id, created_at, domain, event_code, action, subject_id, sha256_hash, payload_diff",
      )
      .order("created_at", { ascending: false })
      .limit(20);

    if (error || !data || data.length === 0) return [];

    const actorIds = [
      ...new Set(data.map((row) => row.actor_user_id).filter((id): id is string => Boolean(id))),
    ];
    const { data: profiles } = actorIds.length
      ? await supabase.from("profiles").select("user_id, full_name").in("user_id", actorIds)
      : { data: [] };
    const actorNames = new Map(
      (profiles ?? []).map((profile) => [profile.user_id, profile.full_name]),
    );

    return data.map((row) => {
      const payload =
        row.payload_diff && typeof row.payload_diff === "object" && !Array.isArray(row.payload_diff)
          ? (row.payload_diff as Record<string, unknown>)
          : {};
      const text = (key: string, fallback: string) =>
        typeof payload[key] === "string" ? (payload[key] as string) : fallback;
      return {
        id: row.id,
        timestamp: new Date(row.created_at).toLocaleString("id-ID"),
        category: row.domain,
        severity: "unknown",
        actor: {
          name: row.actor_user_id
            ? (actorNames.get(row.actor_user_id) ?? "Nama belum tercatat")
            : "Sistem",
          role: "Role tidak tercatat",
          organization: text("organization_name", "Organisasi belum tercatat"),
          ipAddress: "Tidak dicatat",
        },
        action: row.action,
        target: {
          id: row.subject_id ?? row.id,
          name: text("player_name", text("organization_name", row.event_code)),
          entityType: row.domain,
        },
        hash: row.sha256_hash,
        status: "recorded",
      };
    });
  } catch {
    return [];
  }
}

export interface AdminOrganizationMembershipData {
  users: Array<{ id: string; name: string; email: string; roles: OrganizationWorkspaceRole[] }>;
  organizations: Array<{ id: string; name: string; slug: string; type: string }>;
  memberships: Array<{
    userId: string;
    organizationId: string;
    role: OrganizationWorkspaceRole;
    createdAt: string;
  }>;
}

export async function fetchAdminOrganizationMemberships(): Promise<AdminOrganizationMembershipData> {
  const emptyData: AdminOrganizationMembershipData = {
    users: [],
    organizations: [],
    memberships: [],
  };

  try {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) return emptyData;
    const { data: adminRole, error: roleError } = await supabase
      .from("user_roles")
      .select("user_id")
      .eq("user_id", authData.user.id)
      .eq("role", "admin")
      .eq("is_active", true)
      .maybeSingle();
    if (roleError || !adminRole) return emptyData;

    const [profileResult, organizationResult, roleResult, membershipResult] = await Promise.all([
      supabase
        .from("profiles")
        .select("user_id, full_name, email")
        .order("full_name", { ascending: true }),
      supabase
        .from("organizations")
        .select("id, legal_name, slug, org_type")
        .order("legal_name", { ascending: true }),
      supabase.from("user_roles").select("user_id, role").eq("is_active", true),
      supabase
        .from("organization_memberships")
        .select("user_id, organization_id, role, created_at"),
    ]);
    if (
      profileResult.error ||
      organizationResult.error ||
      roleResult.error ||
      membershipResult.error
    )
      return emptyData;

    const allowedRoles = new Set<OrganizationWorkspaceRole>([
      "academy",
      "club",
      "competition",
      "apssi",
      "pssi",
    ]);
    const roleMap = new Map<string, OrganizationWorkspaceRole[]>();
    for (const row of roleResult.data ?? []) {
      if (!allowedRoles.has(row.role as OrganizationWorkspaceRole)) continue;
      const current = roleMap.get(row.user_id) ?? [];
      current.push(row.role as OrganizationWorkspaceRole);
      roleMap.set(row.user_id, current);
    }

    return {
      users: (profileResult.data ?? []).map((profile) => ({
        id: profile.user_id,
        name: profile.full_name,
        email: profile.email ?? "",
        roles: roleMap.get(profile.user_id) ?? [],
      })),
      organizations: (organizationResult.data ?? []).map((organization) => ({
        id: organization.id,
        name: organization.legal_name,
        slug: organization.slug,
        type: organization.org_type,
      })),
      memberships: (membershipResult.data ?? []).map((membership) => ({
        userId: membership.user_id,
        organizationId: membership.organization_id,
        role: membership.role as OrganizationWorkspaceRole,
        createdAt: membership.created_at,
      })),
    };
  } catch {
    return emptyData;
  }
}

export async function saveAdminOrganizationMembership(input: {
  userId: string;
  organizationId: string;
  role: OrganizationWorkspaceRole;
}) {
  const { error } = await supabase
    .from("organization_memberships")
    .upsert(
      { user_id: input.userId, organization_id: input.organizationId, role: input.role },
      { onConflict: "user_id,role" },
    );
  if (error) throw new Error(error.message);
  return { success: true };
}

export async function deleteAdminOrganizationMembership(input: {
  userId: string;
  role: OrganizationWorkspaceRole;
}) {
  const { error } = await supabase
    .from("organization_memberships")
    .delete()
    .eq("user_id", input.userId)
    .eq("role", input.role);
  if (error) throw new Error(error.message);
  return { success: true };
}

export interface AcademyRegistrationDraft {
  legalName: string;
  city: string;
  province: string;
}

export type SSBPlayerDocumentType =
  "birth_certificate" | "family_card" | "school_record" | "official_photo";
export type SSBLegalDocumentType =
  "ahu" | "npwp" | "field_permit" | "safeguarding" | "asprov_recommendation";
export type SSBReviewCategory = "ssb_legal" | "player" | "other";

export interface SSBRegistrationDocumentInput<TType extends string> {
  type: TType;
  file: File;
}

export interface SSBVerificationDocument {
  type: string;
  name: string;
  fileName: string;
  size: number;
  contentType: string;
  storagePath: string;
  status: Status;
  uploadedAt: string;
}

export interface SSBPlayerRegistrationInput {
  fullName: string;
  nik: string;
  nisn: string;
  birthPlace: string;
  birthDate: string;
  gender: "L" | "P";
  position: "Kiper" | "Bek" | "Gelandang" | "Penyerang";
  preferredFoot: "Kanan" | "Kiri" | "Keduanya";
  teamId: string;
  ku: "KU-10" | "KU-12" | "KU-14" | "KU-16" | "KU-18";
  jerseyNumber: number;
  documents: Array<SSBRegistrationDocumentInput<SSBPlayerDocumentType>>;
}

export interface SSBDetailProfileInput {
  legalName: string;
  popularName: string;
  ahuNumber: string;
  foundationNpwp: string;
  asprovAffiliationNumber: string;
  legalRepresentative: string;
  contactPhone: string;
  officialEmail: string;
  homebaseAddress: string;
  legalDocuments: Array<SSBRegistrationDocumentInput<SSBLegalDocumentType>>;
}

export interface SSBRegisteredPlayer {
  id: string;
  footballId: string;
  bidNumber: string;
  fullName: string;
  dateOfBirth: string;
  birthDate: string;
  age: number;
  gender: string;
  jerseyNumber: number | string;
  position: string;
  ageCategory: string;
  teamName: string;
  teamAgeCategory: string;
  verificationStatus: "verified" | "pending" | "rejected";
  status: Database["public"]["Enums"]["verification_status"];
  rosterStatus: "active" | "transferred" | "released" | "loaned_in" | "loaned_out";
  rosterLoanStatus?: "permanent" | "loaned_in" | "loaned_out";
  loanId?: string | undefined;
  loanTargetOrg?: string | undefined;
  loanEndDate?: string | undefined;
  photoPath: string | null;
  documents: SSBVerificationDocument[];
}

export interface LoanOrganizationOption {
  id: string;
  name: string;
  type: "academy" | "club" | "competition" | "apssi" | "pssi" | string;
}

export type FederationLoanStatus =
  "pending_guardian" | "pending_asprov" | "approved" | "recalled" | "completed" | "rejected";

export interface FederationLoanItem {
  id: string;
  footballId: string;
  bidNumber: string;
  lendingOrganizationId: string;
  lendingOrganizationName: string;
  borrowingOrganizationId: string;
  borrowingOrganizationName: string;
  startDate: string;
  endDate: string;
  loanType: "tournament_period" | "seasonal" | "development";
  recallClauseAllowed: boolean;
  status: FederationLoanStatus;
  notes: string | null;
  updatedAt: string;
}

export function canPerformFederationLoanAction(
  status: FederationLoanStatus,
  action: "approve" | "reject" | "complete",
): boolean {
  if (action === "approve") return status === "pending_asprov";
  if (action === "reject") return status === "pending_guardian" || status === "pending_asprov";
  return status === "approved";
}

export interface GuardianLoanItem {
  id: string;
  bidNumber: string;
  lendingOrganizationName: string;
  borrowingOrganizationName: string;
  startDate: string;
  endDate: string;
  loanType: "tournament_period" | "seasonal" | "development";
  status: "pending_guardian";
}

export async function fetchGuardianChildren(): Promise<ChildRecord[]> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return [];

  const { data: guardianships, error: guardianError } = await supabase
    .from("guardianships")
    .select(
      "id, player_id, consent_medical, consent_media, consent_safeguarding, status, consent_signed_at",
    )
    .eq("parent_user_id", authData.user.id)
    .eq("status", "active");
  if (guardianError) throw new Error(guardianError.message);

  const playerIds = Array.from(
    new Set((guardianships ?? []).map((row) => row.player_id).filter(Boolean)),
  );
  if (!playerIds.length) return [];

  const [footballResult, profileResult, rosterResult] = await Promise.all([
    supabase
      .from("football_ids")
      .select("id, bid_number, birth_date, status, user_id")
      .in("id", playerIds),
    supabase.from("profiles").select("user_id, full_name"),
    supabase
      .from("rosters")
      .select("football_id, is_active, teams(name, organizations(legal_name))")
      .in("football_id", playerIds)
      .eq("is_active", true),
  ]);
  if (footballResult.error) throw new Error(footballResult.error.message);

  const footballById = new Map(
    (footballResult.data ?? []).map((football) => [football.id, football]),
  );
  const profileNames = new Map(
    (profileResult.data ?? []).map((profile) => [profile.user_id, profile.full_name]),
  );
  const rosterByFootballId = new Map(
    (rosterResult.data ?? []).map((roster) => [roster.football_id, roster]),
  );

  return (guardianships ?? []).flatMap((guardianship) => {
    const football = footballById.get(guardianship.player_id);
    if (!football) return [];
    const roster = rosterByFootballId.get(guardianship.player_id) as unknown as
      | {
          teams?: { name?: string; organizations?: { legal_name?: string } } | null;
        }
      | undefined;
    const teamName =
      roster?.teams?.organizations?.legal_name ?? roster?.teams?.name ?? "Tim belum tercatat";
    const category = football.birth_date
      ? `BID lahir ${football.birth_date}`
      : "Kelompok usia belum tercatat";

    return [
      {
        id: guardianship.id,
        name:
          (football.user_id && profileNames.get(football.user_id)) ||
          `Pemain ${football.bid_number}`,
        footballId: football.bid_number,
        category,
        team: teamName,
        dob: football.birth_date || "Tanggal lahir belum tercatat",
        att: null,
        verified: football.status === "verified",
        consents: {
          emergencyMedical: guardianship.consent_medical,
          matchPhoto: guardianship.consent_media,
          verifiedScout: guardianship.consent_safeguarding,
          awayTrip: false,
        },
      },
    ];
  });
}

export async function fetchGuardianConsentAudits(): Promise<ConsentAuditItem[]> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return [];

  const { data: children, error: childrenError } = await supabase
    .from("guardianships")
    .select("id, player_id")
    .eq("parent_user_id", authData.user.id)
    .eq("status", "active");
  if (childrenError) throw new Error(childrenError.message);

  const guardianshipIds = (children ?? []).map((child) => child.id);
  const playerIds = (children ?? []).map((child) => child.player_id);
  if (!guardianshipIds.length) return [];

  const [auditResult, footballResult] = await Promise.all([
    supabase
      .from("consent_audit_trail")
      .select("id, action, reason, evidence_hash, created_at, guardianship_id")
      .in("guardianship_id", guardianshipIds)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase.from("football_ids").select("id, bid_number").in("id", playerIds),
  ]);
  if (auditResult.error) throw new Error(auditResult.error.message);

  const playerByGuardianship = new Map(
    (children ?? []).map((child) => [child.id, child.player_id]),
  );
  const bidByPlayer = new Map(
    (footballResult.data ?? []).map((football) => [football.id, football.bid_number]),
  );

  return (auditResult.data ?? []).map((audit) => {
    const playerId = playerByGuardianship.get(audit.guardianship_id);
    return {
      id: audit.id,
      childName: playerId
        ? `Football ID ${bidByPlayer.get(playerId) ?? playerId}`
        : "Anak belum terhubung",
      consentType: audit.reason || audit.action,
      grantedDate: new Date(audit.created_at).toLocaleString("id-ID"),
      guardianName: "Wali akun terautentikasi",
      status: audit.action === "revoked" ? "revoked" : "active",
      digitalFingerprint: audit.evidence_hash,
    };
  });
}

export async function fetchGuardianPendingLoans(): Promise<GuardianLoanItem[]> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return [];

  const { data: guardianships, error: guardianError } = await supabase
    .from("guardianships")
    .select("player_id")
    .eq("parent_user_id", authData.user.id)
    .eq("status", "active");
  if (guardianError) throw new Error(guardianError.message);

  const footballIds = Array.from(
    new Set((guardianships ?? []).map((guardianship) => guardianship.player_id).filter(Boolean)),
  );
  if (!footballIds.length) return [];

  const { data: loans, error: loanError } = await supabase
    .from("player_loans")
    .select(
      "id, football_id, lending_organization_id, borrowing_organization_id, start_date, end_date, loan_type",
    )
    .in("football_id", footballIds)
    .eq("status", "pending_guardian")
    .order("updated_at", { ascending: false });
  if (loanError) throw new Error(loanError.message);

  const rows = (loans ?? []) as unknown as Array<{
    id: string;
    football_id: string;
    lending_organization_id: string;
    borrowing_organization_id: string;
    start_date: string;
    end_date: string;
    loan_type: GuardianLoanItem["loanType"];
  }>;
  if (!rows.length) return [];

  const [footballResult, organizationResult] = await Promise.all([
    supabase
      .from("football_ids")
      .select("id, bid_number")
      .in(
        "id",
        rows.map((row) => row.football_id),
      ),
    supabase
      .from("organizations")
      .select("id, legal_name")
      .in(
        "id",
        Array.from(
          new Set(
            rows.flatMap((row) => [row.lending_organization_id, row.borrowing_organization_id]),
          ),
        ),
      ),
  ]);
  if (footballResult.error) throw new Error(footballResult.error.message);
  if (organizationResult.error) throw new Error(organizationResult.error.message);

  const bidNumbers = new Map(
    (footballResult.data ?? []).map((football) => [football.id, football.bid_number]),
  );
  const organizationNames = new Map(
    (organizationResult.data ?? []).map((organization) => [
      organization.id,
      organization.legal_name,
    ]),
  );

  return rows.map((row) => ({
    id: row.id,
    bidNumber: bidNumbers.get(row.football_id) ?? "BID belum tersedia",
    lendingOrganizationName:
      organizationNames.get(row.lending_organization_id) ?? "Organisasi asal",
    borrowingOrganizationName:
      organizationNames.get(row.borrowing_organization_id) ?? "Organisasi peminjam",
    startDate: row.start_date,
    endDate: row.end_date,
    loanType: row.loan_type,
    status: "pending_guardian",
  }));
}

export async function fetchLoanOrganizationOptions(): Promise<LoanOrganizationOption[]> {
  const { data, error } = await supabase
    .from("organizations")
    .select("id, legal_name, org_type")
    .in("org_type", ["academy", "club"])
    .eq("is_verified", true)
    .order("legal_name", { ascending: true });
  if (error) return [];
  return (data ?? []).map((organization) => ({
    id: organization.id,
    name: organization.legal_name,
    type: organization.org_type,
  }));
}

export async function fetchFederationLoanQueue(): Promise<FederationLoanItem[]> {
  const { data: loans, error: loanError } = await supabase
    .from("player_loans")
    .select(
      "id, football_id, lending_organization_id, borrowing_organization_id, start_date, end_date, loan_type, recall_clause_allowed, status, notes, updated_at",
    )
    .in("status", [
      "pending_guardian",
      "pending_asprov",
      "approved",
      "recalled",
      "completed",
      "rejected",
    ])
    .order("updated_at", { ascending: false })
    .limit(100);
  if (loanError) throw new Error(loanError.message);

  const rows = (loans ?? []) as unknown as Array<{
    id: string;
    football_id: string;
    lending_organization_id: string;
    borrowing_organization_id: string;
    start_date: string;
    end_date: string;
    loan_type: FederationLoanItem["loanType"];
    recall_clause_allowed: boolean;
    status: FederationLoanStatus;
    notes: string | null;
    updated_at: string;
  }>;
  if (!rows.length) return [];

  const organizationIds = Array.from(
    new Set(rows.flatMap((row) => [row.lending_organization_id, row.borrowing_organization_id])),
  );
  const footballIds = Array.from(new Set(rows.map((row) => row.football_id)));
  const [organizationsResult, footballResult] = await Promise.all([
    supabase.from("organizations").select("id, legal_name").in("id", organizationIds),
    supabase.from("football_ids").select("id, bid_number").in("id", footballIds),
  ]);
  if (organizationsResult.error) throw new Error(organizationsResult.error.message);
  if (footballResult.error) throw new Error(footballResult.error.message);

  const organizationNames = new Map(
    (organizationsResult.data ?? []).map((organization) => [
      organization.id,
      organization.legal_name,
    ]),
  );
  const bidNumbers = new Map(
    (footballResult.data ?? []).map((football) => [football.id, football.bid_number]),
  );

  return rows.map((row) => ({
    id: row.id,
    footballId: row.football_id,
    bidNumber: bidNumbers.get(row.football_id) ?? "BID belum tersedia",
    lendingOrganizationId: row.lending_organization_id,
    lendingOrganizationName:
      organizationNames.get(row.lending_organization_id) ?? "Organisasi asal",
    borrowingOrganizationId: row.borrowing_organization_id,
    borrowingOrganizationName:
      organizationNames.get(row.borrowing_organization_id) ?? "Organisasi peminjam",
    startDate: row.start_date,
    endDate: row.end_date,
    loanType: row.loan_type,
    recallClauseAllowed: row.recall_clause_allowed,
    status: row.status,
    notes: row.notes,
    updatedAt: row.updated_at,
  }));
}

export async function submitPlayerLoanGuardianConsent(
  loanId: string,
  reason = "",
): Promise<{ success: boolean; message: string }> {
  const rpcConsent = supabase.rpc as unknown as (
    fn: "submit_player_loan_guardian_consent",
    args: { p_loan_id: string; p_reason: string },
  ) => Promise<{ data: unknown; error: { message: string } | null }>;
  const { error } = await rpcConsent("submit_player_loan_guardian_consent", {
    p_loan_id: loanId,
    p_reason: reason.trim(),
  });
  if (error) return { success: false, message: error.message };
  return {
    success: true,
    message: "Persetujuan wali dicatat; peminjaman menunggu tinjauan PSSI/APSSI.",
  };
}

export async function approvePlayerLoan(
  loanId: string,
): Promise<{ success: boolean; message: string }> {
  const rpcApproveLoan = supabase.rpc as unknown as (
    fn: "approve_player_loan",
    args: { p_loan_id: string },
  ) => Promise<{ data: unknown; error: { message: string } | null }>;
  const { error } = await rpcApproveLoan("approve_player_loan", { p_loan_id: loanId });
  if (error) return { success: false, message: error.message };
  return {
    success: true,
    message: "Peminjaman pemain berhasil disetujui dan kedua roster telah diperbarui.",
  };
}

export async function rejectPlayerLoan(
  loanId: string,
  reason: string,
): Promise<{ success: boolean; message: string }> {
  if (!reason.trim()) return { success: false, message: "Alasan penolakan wajib diisi." };
  const rpcRejectLoan = supabase.rpc as unknown as (
    fn: "reject_player_loan",
    args: { p_loan_id: string; p_reason: string },
  ) => Promise<{ data: unknown; error: { message: string } | null }>;
  const { error } = await rpcRejectLoan("reject_player_loan", {
    p_loan_id: loanId,
    p_reason: reason.trim(),
  });
  if (error) return { success: false, message: error.message };
  return { success: true, message: "Pengajuan peminjaman ditolak dan dicatat dalam audit." };
}

export async function completePlayerLoan(
  loanId: string,
): Promise<{ success: boolean; message: string }> {
  const rpcCompleteLoan = supabase.rpc as unknown as (
    fn: "complete_player_loan",
    args: { p_loan_id: string },
  ) => Promise<{ data: unknown; error: { message: string } | null }>;
  const { error } = await rpcCompleteLoan("complete_player_loan", { p_loan_id: loanId });
  if (error) return { success: false, message: error.message };
  return { success: true, message: "Peminjaman selesai; pemain dikembalikan ke roster asal." };
}

export async function recallPlayerLoan(
  input: RecallPlayerLoanInput,
): Promise<{ success: boolean; message: string }> {
  try {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) throw new Error("Sesi pengguna tidak valid.");

    if (!input.loanId) throw new Error("Loan ID wajib tersedia untuk melakukan recall.");

    const { error: recallError } = await supabase.rpc("recall_player_loan", {
      p_loan_id: input.loanId,
      p_reason: input.reason,
    });
    if (recallError) throw new Error(recallError.message);

    const timestamp = new Date().toISOString();
    const payloadDiff = {
      roster_id: input.rosterId,
      bid_number: input.bidNumber,
      player_name: input.playerName,
      action: "recall",
      reason: input.reason,
      timestamp,
    };
    const hashBuffer = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(JSON.stringify(payloadDiff)),
    );
    const sha256Hash = Array.from(new Uint8Array(hashBuffer), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");

    return {
      success: true,
      message: `Pemain ${input.playerName} (${input.bidNumber}) berhasil ditarik kembali (recall) ke skuad utama.`,
    };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Gagal memproses penarikan pemain.",
    };
  }
}

export interface AuditReviewRequest extends Application {
  isAuditRequest: true;
  organizationId: string;
  category: SSBReviewCategory;
  createdAt: string;
  requestType?: "ssb_legal_verification_request" | "player_verification_request";
  requestPayload?: Record<string, unknown>;
  documents?: SSBVerificationDocument[];
  reviewNotes?: string | null;
}

const verificationBucket = "ssb-verification-documents";
const maxVerificationFileSize = 8 * 1024 * 1024;
const allowedVerificationMimeTypes = new Set(["application/pdf", "image/jpeg", "image/png"]);

function toJsonObject(value: Json): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function toVerificationDocuments(value: Json): SSBVerificationDocument[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const document = item as Record<string, unknown>;
    if (
      typeof document["type"] !== "string" ||
      typeof document["name"] !== "string" ||
      typeof document["file_name"] !== "string" ||
      typeof document["size"] !== "number" ||
      typeof document["content_type"] !== "string" ||
      typeof document["storage_path"] !== "string" ||
      typeof document["uploaded_at"] !== "string"
    )
      return [];
    const status = document["status"];
    return [
      {
        type: document["type"],
        name: document["name"],
        fileName: document["file_name"],
        size: document["size"],
        contentType: document["content_type"],
        storagePath: document["storage_path"],
        status:
          status === "verified" || status === "revision" || status === "rejected"
            ? status
            : "pending",
        uploadedAt: document["uploaded_at"],
      },
    ];
  });
}

function makeDocumentHash(value: unknown): Promise<string> {
  return crypto.subtle
    .digest("SHA-256", new TextEncoder().encode(JSON.stringify(value)))
    .then((buffer) =>
      Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, "0")).join(""),
    );
}

async function uploadVerificationDocuments<TType extends string>(
  organizationId: string,
  requestId: string,
  documents: Array<SSBRegistrationDocumentInput<TType>>,
  requiredTypes: readonly TType[],
): Promise<SSBVerificationDocument[]> {
  const documentTypes = new Set(documents.map((document) => document.type));
  if (
    requiredTypes.some((type) => !documentTypes.has(type)) ||
    documents.length !== requiredTypes.length
  ) {
    throw new Error("Pilih semua dokumen wajib sebelum mengirim pengajuan.");
  }

  for (const { file } of documents) {
    if (
      !file.size ||
      file.size > maxVerificationFileSize ||
      !allowedVerificationMimeTypes.has(file.type)
    ) {
      throw new Error("Berkas harus berupa PDF, JPG, atau PNG dengan ukuran maksimal 8 MB.");
    }
  }

  const uploadedPaths: string[] = [];
  try {
    const storedDocuments: SSBVerificationDocument[] = [];
    for (const { type, file } of documents) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-120) || "document";
      const storagePath = `${organizationId}/${requestId}/${type}-${crypto.randomUUID()}-${safeName}`;
      const { error } = await supabase.storage.from(verificationBucket).upload(storagePath, file, {
        cacheControl: "3600",
        contentType: file.type,
        upsert: false,
      });
      if (error) throw new Error(error.message);
      uploadedPaths.push(storagePath);
      storedDocuments.push({
        type,
        name: file.name,
        fileName: file.name,
        size: file.size,
        contentType: file.type,
        storagePath,
        status: "pending",
        uploadedAt: new Date().toISOString(),
      });
    }
    return storedDocuments;
  } catch (error) {
    if (uploadedPaths.length) await supabase.storage.from(verificationBucket).remove(uploadedPaths);
    throw error;
  }
}

export async function getVerificationDocumentPreview(storagePath: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(verificationBucket)
    .createSignedUrl(storagePath, 60);
  if (error || !data?.signedUrl)
    throw new Error(error?.message ?? "Pratinjau dokumen tidak tersedia.");
  return data.signedUrl;
}

export async function submitSSBLegalVerification(
  input: SSBDetailProfileInput,
): Promise<{ requestId: string }> {
  const workspace = await fetchOrganizationWorkspace("academy");
  if (!workspace) throw new Error("Organisasi akademi belum ditautkan ke akun ini.");

  const payload = {
    legal_name: input.legalName.trim(),
    popular_name: input.popularName.trim(),
    ahu_number: input.ahuNumber.trim(),
    foundation_npwp: input.foundationNpwp.trim(),
    asprov_affiliation_number: input.asprovAffiliationNumber.trim(),
    legal_representative: input.legalRepresentative.trim(),
    contact_phone: input.contactPhone.trim(),
    official_email: input.officialEmail.trim(),
    homebase_address: input.homebaseAddress.trim(),
  };
  if (Object.values(payload).some((value) => !value)) {
    throw new Error("Lengkapi semua biodata legal SSB sebelum mengajukan verifikasi.");
  }

  const requestId = crypto.randomUUID();
  const documents = await uploadVerificationDocuments(
    workspace.organization.id,
    requestId,
    input.legalDocuments,
    ["ahu", "npwp", "field_permit", "safeguarding", "asprov_recommendation"],
  );
  try {
    const sha256Hash = await makeDocumentHash({ requestId, payload, documents });
    const { error } = await supabase.rpc("submit_ssb_legal_verification", {
      _request_id: requestId,
      _payload: payload as Json,
      _documents: documents as unknown as Json,
      _sha256_hash: sha256Hash,
    });
    if (error) throw new Error(error.message);
    return { requestId };
  } catch (error) {
    await supabase.storage
      .from(verificationBucket)
      .remove(documents.map((document) => document.storagePath));
    throw error;
  }
}

export interface CreateTeamInput {
  ageCategory: string;
  name?: string;
}

export async function createOrganizationAgeGroupTeam(
  input: CreateTeamInput,
): Promise<{ id: string; name: string }> {
  const { data, error } = await supabase.rpc("create_organization_team", {
    _age_category: input.ageCategory,
    _team_name: input.name ?? `Tim ${input.ageCategory}`,
  });
  if (error) throw new Error(error.message);
  const result = toJsonObject(data);
  return {
    id: typeof result["id"] === "string" ? result["id"] : "",
    name: typeof result["name"] === "string" ? result["name"] : input.ageCategory,
  };
}

export interface AssignPlayerRosterInput {
  teamId: string;
  bidNumber: string;
  jerseyNumber: number;
  position: string;
}

export async function assignPlayerToTeamRoster(input: AssignPlayerRosterInput): Promise<{
  rosterId: string;
  bidNumber: string;
}> {
  const { data, error } = await supabase.rpc("assign_player_to_team_roster", {
    _team_id: input.teamId,
    _bid_number: input.bidNumber.trim(),
    _jersey_number: input.jerseyNumber,
    _position: input.position,
  });
  if (error) throw new Error(error.message);
  const result = toJsonObject(data);
  return {
    rosterId: typeof result["roster_id"] === "string" ? result["roster_id"] : "",
    bidNumber: typeof result["bid_number"] === "string" ? result["bid_number"] : input.bidNumber,
  };
}

export async function submitSSBPlayerRegistration(input: SSBPlayerRegistrationInput): Promise<{
  requestId: string;
  footballId: string;
  bidNumber: string;
}> {
  if (input.documents.length < 4) {
    throw new Error(
      "Lengkapi 4 dokumen verifikasi: Akta/KIA, Kartu Keluarga, Rapor/NISN, dan Pas Foto.",
    );
  }
  const workspace = await fetchOrganizationWorkspace("academy");
  if (!workspace) throw new Error("Organisasi akademi belum ditautkan ke akun ini.");
  if (!/^\d{16}$/.test(input.nik) || !/^\d{10}$/.test(input.nisn)) {
    throw new Error("NIK harus 16 digit dan NISN harus 10 digit.");
  }

  const requestId = crypto.randomUUID();
  const payload = {
    full_name: input.fullName.trim(),
    nik_last4: input.nik.slice(-4),
    nisn: input.nisn,
    birth_place: input.birthPlace.trim(),
    birth_date: input.birthDate,
    gender: input.gender,
    position: input.position,
    preferred_foot: input.preferredFoot,
    ku: input.ku,
    jersey_number: input.jerseyNumber,
  };
  if (!payload.full_name || !payload.birth_place || !input.teamId) {
    throw new Error("Lengkapi biodata pemain dan pilih kelompok usia.");
  }

  const nikHash = await hashIdentity(input.nik);
  const documents = await uploadVerificationDocuments(
    workspace.organization.id,
    requestId,
    input.documents,
    ["birth_certificate", "family_card", "school_record", "official_photo"],
  );
  try {
    const sha256Hash = await makeDocumentHash({ requestId, payload, documents, nikHash });
    const { data, error } = await supabase.rpc("submit_ssb_player_registration", {
      _request_id: requestId,
      _team_id: input.teamId,
      _nik_hash: nikHash,
      _payload: payload as Json,
      _documents: documents as unknown as Json,
      _sha256_hash: sha256Hash,
    });
    if (error) throw new Error(error.message);
    const result = toJsonObject(data);
    if (
      typeof result["request_id"] !== "string" ||
      typeof result["football_id"] !== "string" ||
      typeof result["bid_number"] !== "string"
    )
      throw new Error("Respons pendaftaran pemain tidak lengkap.");
    return {
      requestId: result["request_id"],
      footballId: result["football_id"],
      bidNumber: result["bid_number"],
    };
  } catch (error) {
    await supabase.storage
      .from(verificationBucket)
      .remove(documents.map((document) => document.storagePath));
    throw error;
  }
}

export async function fetchAcademyWorkspaceData(): Promise<{
  profile: SSBLegalProfile | null;
  ageGroups: Array<SSBAgeGroup & { players: SSBRegisteredPlayer[] }>;
  curriculums: SSBCurriculumItem[];
  hasCloudData: boolean;
  draft: AcademyRegistrationDraft | null;
}> {
  const emptyWorkspace: {
    profile: SSBLegalProfile | null;
    ageGroups: Array<SSBAgeGroup & { players: SSBRegisteredPlayer[] }>;
    curriculums: SSBCurriculumItem[];
    hasCloudData: boolean;
    draft: AcademyRegistrationDraft | null;
  } = { profile: null, ageGroups: [], curriculums: [], hasCloudData: false, draft: null };

  try {
    const workspace = await fetchOrganizationWorkspace("academy");
    if (!workspace) {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) return emptyWorkspace;
      const metadata = authData.user.user_metadata ?? {};
      return {
        ...emptyWorkspace,
        draft: {
          legalName: typeof metadata["org_name"] === "string" ? metadata["org_name"] : "",
          city: typeof metadata["city"] === "string" ? metadata["city"] : "",
          province: typeof metadata["province"] === "string" ? metadata["province"] : "",
        },
      };
    }
    const { organization } = workspace;
    const [teamsResult, curriculumResult, requestsResult] = await Promise.all([
      supabase
        .from("teams")
        .select(
          "id, name, age_category, rosters(id, is_active, loan_id, roster_status, jersey_number, position, football_ids(id, bid_number, status, birth_date, gender))",
        )
        .eq("organization_id", organization.id),
      supabase
        .from("ssb_curriculums")
        .select(
          "id, title, age_category, accreditation_level, approved_by_asprov, created_at, document_summary, duration_weeks",
        )
        .eq("organization_id", organization.id),
      supabase
        .from("verification_requests")
        .select(
          "id, football_id, request_type, status, request_payload, documents, created_at, review_notes",
        )
        .eq("organization_id", organization.id)
        .order("created_at", { ascending: false })
        .limit(500),
    ]);

    if (teamsResult.error)
      console.warn(
        "[Data Adapter] Kelompok usia akademi tidak tersedia:",
        teamsResult.error.message,
      );
    if (curriculumResult.error)
      console.warn(
        "[Data Adapter] Kurikulum akademi tidak tersedia:",
        curriculumResult.error.message,
      );
    if (requestsResult.error)
      console.warn(
        "[Data Adapter] Pengajuan verifikasi akademi tidak tersedia:",
        requestsResult.error.message,
      );

    const requests = requestsResult.data ?? [];
    const latestPlayerRequests = new Map<string, (typeof requests)[number]>();
    for (const request of requests) {
      if (request.request_type === "player_verification_request") {
        if (request.football_id && !latestPlayerRequests.has(request.football_id)) {
          latestPlayerRequests.set(request.football_id, request);
        }
      }
    }

    const processedFootballIds = new Set<string>();
    const ageGroups: Array<SSBAgeGroup & { players: SSBRegisteredPlayer[] }> = await Promise.all(
      (teamsResult.data ?? []).map(async (team) => {
        const teamRosters = (team.rosters ?? []).filter((roster) => roster.is_active);
        const players = await Promise.all(
          teamRosters
            .flatMap((roster) => {
              const identity = roster.football_ids;
              if (!identity) return [];
              processedFootballIds.add(identity.id);
              if (identity.bid_number) processedFootballIds.add(identity.bid_number);
              return [
                async (): Promise<SSBRegisteredPlayer> => {
                  const request = latestPlayerRequests.get(identity.id);
                  const payload = request ? toJsonObject(request.request_payload) : {};
                  const documents = request ? toVerificationDocuments(request.documents) : [];
                  const photoDocument = documents.find(
                    (document) => document.type === "official_photo",
                  );
                  const birthDate =
                    identity.birth_date ||
                    (typeof payload["birth_date"] === "string" ? payload["birth_date"] : "");
                  const birth = birthDate ? new Date(`${birthDate}T00:00:00`) : null;
                  const calculatedAge = birthDate ? calculateFilanesiaKU(birthDate) : null;
                  const age =
                    calculatedAge?.age ??
                    (birth && !Number.isNaN(birth.getTime())
                      ? Math.max(0, new Date().getUTCFullYear() - birth.getUTCFullYear())
                      : 0);
                  const resolvedKu =
                    calculatedAge?.recommendedKU ?? (team.age_category as string) ?? "KU-12";
                  const rawRoster = roster as unknown as {
                    loan_id?: string | null;
                    roster_status?: "permanent" | "loaned_in" | "loaned_out";
                  };
                  const rawStatus = request?.status ?? identity.status;
                  const verificationStatus =
                    rawStatus === "verified"
                      ? "verified"
                      : rawStatus === "rejected" || rawStatus === "revision"
                        ? "rejected"
                        : "pending";
                  return {
                    id: roster.id ?? "",
                    footballId: identity.bid_number ?? "",
                    bidNumber: identity.bid_number ?? "",
                    fullName:
                      typeof payload["full_name"] === "string" && payload["full_name"].trim()
                        ? payload["full_name"].trim()
                        : `Football ID ${identity.bid_number}`,
                    dateOfBirth: birthDate,
                    birthDate,
                    age,
                    gender:
                      identity.gender ??
                      (typeof payload["gender"] === "string" ? payload["gender"] : "L"),
                    jerseyNumber:
                      roster.jersey_number ??
                      (typeof payload["jersey_number"] === "number"
                        ? payload["jersey_number"]
                        : "-"),
                    position:
                      roster.position ||
                      (typeof payload["position"] === "string" ? payload["position"] : "Pemain"),
                    ageCategory: resolvedKu,
                    teamName: team.name,
                    teamAgeCategory: team.age_category,
                    verificationStatus,
                    status: rawStatus,
                    rosterStatus:
                      rawRoster.roster_status === "loaned_out"
                        ? "loaned_out"
                        : rawRoster.roster_status === "loaned_in"
                          ? "loaned_in"
                          : "active",
                    rosterLoanStatus: rawRoster.roster_status ?? "permanent",
                    ...(rawRoster.loan_id ? { loanId: rawRoster.loan_id } : {}),
                    photoPath: photoDocument?.storagePath ?? null,
                    documents,
                  };
                },
              ];
            })
            .map((loadPlayer) => loadPlayer()),
        );

        return {
          id: team.id,
          ku: team.age_category as SSBAgeGroup["ku"],
          name: team.name,
          headCoach: "Belum tercatat",
          coachLicense: "Belum tercatat",
          coachKta: "Belum tercatat",
          enrolled: teamRosters.length,
          capacity: null,
          coachRatio: "Belum tercatat",
          homeGround: "Belum tercatat",
          schedule: "Belum tercatat",
          players,
        };
      }),
    );

    for (const request of requests) {
      if (
        request.request_type === "player_verification_request" &&
        request.status === "pending" &&
        request.football_id &&
        !processedFootballIds.has(request.football_id)
      ) {
        const payload = toJsonObject(request.request_payload);
        const documents = toVerificationDocuments(request.documents);
        const photoDocument = documents.find((document) => document.type === "official_photo");
        const birthDate = typeof payload["birth_date"] === "string" ? payload["birth_date"] : "";
        const calculatedAge = birthDate ? calculateFilanesiaKU(birthDate) : null;
        const resolvedKu =
          calculatedAge?.recommendedKU ??
          (typeof payload["ku"] === "string" ? payload["ku"] : "KU-12");
        const unlinkedPlayer: SSBRegisteredPlayer = {
          id: request.id,
          footballId:
            typeof payload["bid_number"] === "string" ? payload["bid_number"] : "PENDING-ASPROV",
          bidNumber:
            typeof payload["bid_number"] === "string" ? payload["bid_number"] : "PENDING-ASPROV",
          fullName:
            typeof payload["full_name"] === "string" && payload["full_name"].trim()
              ? payload["full_name"].trim()
              : "Siswa Pengajuan Baru",
          dateOfBirth: birthDate,
          birthDate,
          age: calculatedAge?.age ?? 0,
          gender: typeof payload["gender"] === "string" ? payload["gender"] : "L",
          jerseyNumber:
            typeof payload["jersey_number"] === "number" ? payload["jersey_number"] : "-",
          position: typeof payload["position"] === "string" ? payload["position"] : "Pemain",
          ageCategory: resolvedKu,
          teamName: "Menunggu Penempatan",
          teamAgeCategory: resolvedKu,
          verificationStatus: "pending",
          status: "pending",
          rosterStatus: "active",
          photoPath: photoDocument?.storagePath ?? null,
          documents,
        };

        const targetGroup = ageGroups.find((group) => group.ku === resolvedKu) ?? ageGroups[0];
        if (targetGroup) {
          targetGroup.players.push(unlinkedPlayer);
          targetGroup.enrolled += 1;
        }
      }
    }

    const curriculums: SSBCurriculumItem[] = (curriculumResult.data ?? []).map((curriculum) => ({
      id: curriculum.id,
      title: curriculum.title,
      ageCategory: curriculum.age_category,
      ageGroup: curriculum.age_category,
      focus: "Belum tercatat",
      durationWeeks: curriculum.duration_weeks,
      accreditationLevel: ["Bintang 1", "Bintang 2", "Bintang 3"].includes(
        curriculum.accreditation_level,
      )
        ? (curriculum.accreditation_level as SSBCurriculumItem["accreditationLevel"])
        : "Belum tercatat",
      sessionsCount: null,
      approvedByAsprov: curriculum.approved_by_asprov,
      documentSummary: curriculum.document_summary || "Belum tercatat",
      phases: [],
      lastUpdated: new Date(curriculum.created_at).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    }));

    const starCount = organization.accreditation_star;
    const badgeLevel: SSBLegalProfile["badgeLevel"] =
      starCount === 1 || starCount === 2 || starCount === 3
        ? `Bintang ${starCount}`
        : "Belum tercatat";
    const latestLegalRequest = requests.find(
      (request) => request.request_type === "ssb_legal_verification_request",
    );
    const legalPayload = latestLegalRequest ? toJsonObject(latestLegalRequest.request_payload) : {};
    const legalDocuments = latestLegalRequest
      ? toVerificationDocuments(latestLegalRequest.documents)
      : [];
    const legalStatus: SSBLegalProfile["status"] = organization.is_verified
      ? "verified"
      : latestLegalRequest?.status === "pending" ||
          latestLegalRequest?.status === "revision" ||
          latestLegalRequest?.status === "rejected"
        ? latestLegalRequest.status
        : "not_submitted";
    const mappedProfile: SSBLegalProfile = {
      id: organization.id,
      organizationId: organization.id,
      name: organization.legal_name,
      legalName: organization.legal_name,
      city: organization.city,
      province: organization.province,
      affiliationNumber: organization.slug,
      accreditationLevel: badgeLevel,
      accreditationScore: null,
      address: organization.address ?? "",
      status: legalStatus,
      popularName:
        typeof legalPayload["popular_name"] === "string" ? legalPayload["popular_name"] : "",
      ahuNumber: typeof legalPayload["ahu_number"] === "string" ? legalPayload["ahu_number"] : "",
      foundationNpwp:
        typeof legalPayload["foundation_npwp"] === "string" ? legalPayload["foundation_npwp"] : "",
      asprovAffiliationNumber:
        typeof legalPayload["asprov_affiliation_number"] === "string"
          ? legalPayload["asprov_affiliation_number"]
          : "",
      legalRepresentative:
        typeof legalPayload["legal_representative"] === "string"
          ? legalPayload["legal_representative"]
          : "",
      contactPhone:
        typeof legalPayload["contact_phone"] === "string" ? legalPayload["contact_phone"] : "",
      officialEmail:
        typeof legalPayload["official_email"] === "string" ? legalPayload["official_email"] : "",
      homebaseAddress:
        typeof legalPayload["homebase_address"] === "string"
          ? legalPayload["homebase_address"]
          : (organization.address ?? ""),
      badgeLevel,
      score: null,
      skKemenkumham:
        typeof legalPayload["ahu_number"] === "string"
          ? legalPayload["ahu_number"]
          : "Belum tercatat",
      npwp:
        typeof legalPayload["foundation_npwp"] === "string"
          ? legalPayload["foundation_npwp"]
          : "Belum tercatat",
      asprovRec:
        typeof legalPayload["asprov_affiliation_number"] === "string"
          ? legalPayload["asprov_affiliation_number"]
          : "Belum tercatat",
      safeguardingPact: organization.safeguarding_pact,
      uploadedDocuments: legalDocuments,
      documents: legalDocuments.map((document) => ({
        name: document.name,
        number: document.status === "verified" ? "Terverifikasi" : "Menunggu verifikasi",
        status:
          document.status === "verified" ||
          document.status === "revision" ||
          document.status === "rejected"
            ? document.status
            : "pending",
        validUntil: "Belum tercatat",
      })),
    };

    return { profile: mappedProfile, ageGroups, curriculums, hasCloudData: true, draft: null };
  } catch {
    return emptyWorkspace;
  }
}

export async function updateAcademyOrganizationProfile(input: {
  organizationId: string;
  legalName: string;
  city: string;
  province: string;
  address: string;
}): Promise<{ success: boolean }> {
  if (!input.organizationId) {
    throw new Error("ID Organisasi tidak valid.");
  }

  const legalName = input.legalName.trim();
  const city = input.city.trim();
  const province = input.province.trim();
  if (!legalName || !city || !province) {
    throw new Error("Nama resmi, kota, dan provinsi wajib diisi.");
  }

  const { data, error } = await supabase
    .from("organizations")
    .update({
      legal_name: legalName,
      city,
      province,
      address: input.address.trim() || null,
    })
    .eq("id", input.organizationId)
    .select("id")
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error("Organisasi tidak ditemukan atau akses ditolak.");
  return { success: true };
}

export interface ClubWorkspaceProfile {
  id: string;
  name: string;
  city: string;
  isVerified: boolean;
}

export interface ClubTeamOption {
  id: string;
  category: EPACategory;
}

export async function fetchClubWorkspaceData(): Promise<{
  profile: ClubWorkspaceProfile | null;
  squad: ClubPlayer[];
  teams: ClubTeamOption[];
  hasCloudData: boolean;
}> {
  const emptyWorkspace = {
    profile: null,
    squad: [],
    teams: [] as ClubTeamOption[],
    hasCloudData: false,
  };

  try {
    const workspace = await fetchOrganizationWorkspace("club");
    if (!workspace) return emptyWorkspace;
    const { organization } = workspace;
    const profile: ClubWorkspaceProfile = {
      id: organization.id,
      name: organization.legal_name,
      city: [organization.city, organization.province].filter(Boolean).join(", "),
      isVerified: organization.is_verified,
    };

    const { data: teamsData, error: teamsError } = await supabase
      .from("teams")
      .select(
        "id, age_category, rosters(id, jersey_number, position, is_active, loan_id, roster_status, football_ids(bid_number, user_id))",
      )
      .eq("organization_id", organization.id);
    if (teamsError || !teamsData) return { profile, squad: [], teams: [], hasCloudData: true };

    const rosterRows = teamsData.flatMap((team) =>
      (team.rosters ?? []).flatMap((roster) => {
        const category = team.age_category.toUpperCase();
        if (category !== "U-16" && category !== "U-18" && category !== "U-20") return [];
        const footballId = roster.football_ids as unknown as {
          bid_number?: string;
          user_id?: string | null;
        } | null;
        return [{ teamCategory: category as ClubPlayer["category"], roster, footballId }];
      }),
    );
    const profileUserIds = [
      ...new Set(
        rosterRows.map((row) => row.footballId?.user_id).filter((id): id is string => Boolean(id)),
      ),
    ];
    const { data: profiles } = profileUserIds.length
      ? await supabase.from("profiles").select("user_id, full_name").in("user_id", profileUserIds)
      : { data: [] };
    const profileNames = new Map((profiles ?? []).map((row) => [row.user_id, row.full_name]));

    const squad: ClubPlayer[] = rosterRows.map(({ teamCategory, roster, footballId }) => {
      const loanRoster = roster as unknown as {
        loan_id?: string | null;
        roster_status?: "permanent" | "loaned_in" | "loaned_out";
      };
      return {
        id: roster.id,
        footballId: footballId?.bid_number ?? "Football ID belum tercatat",
        name:
          (footballId?.user_id && profileNames.get(footballId.user_id)) ||
          (footballId?.bid_number ? `Football ID ${footballId.bid_number}` : "Pemain terdaftar"),
        age: null,
        category: teamCategory,
        position: roster.position || "Posisi belum tercatat",
        number: roster.jersey_number,
        originSsb: "Belum tercatat",
        contractType: "Belum tercatat",
        minutesPlayed: null,
        matchesPlayed: null,
        isHomegrown: null,
        status: roster.is_active ? "active" : "inactive",
        rosterLoanStatus: loanRoster.roster_status ?? "permanent",
        ...(loanRoster.loan_id ? { loanId: loanRoster.loan_id } : {}),
      };
    });

    const teams = teamsData.flatMap((team) => {
      const category = team.age_category.toUpperCase();
      return category === "U-16" || category === "U-18" || category === "U-20"
        ? [{ id: team.id, category: category as EPACategory }]
        : [];
    });
    return { profile, squad, teams, hasCloudData: true };
  } catch {
    return emptyWorkspace;
  }
}

type AuditPayloadValue = string | number | boolean | null;

async function submitAuditRequest(
  eventCode: string,
  domain: string,
  action: string,
  payload: Record<string, AuditPayloadValue>,
) {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user)
    throw new Error("Sesi pengguna tidak valid untuk mengirim pengajuan.");

  const requestId = crypto.randomUUID();
  const auditPayload = { request_id: requestId, ...payload };
  const hashBuffer = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify(auditPayload)),
  );
  const sha256Hash = Array.from(new Uint8Array(hashBuffer), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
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
  const workspace = await fetchOrganizationWorkspace("academy");
  if (!workspace) throw new Error("Organisasi akademi belum ditautkan ke akun ini.");

  return submitAuditRequest("ssb_student_transfer", "transfer", "ssb_student_transfer", {
    organization_id: workspace.organization.id,
    organization_slug: workspace.organization.slug,
    organization_name: workspace.organization.legal_name,
    organization_city: workspace.organization.city,
    organization_province: workspace.organization.province,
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
  const workspace = await fetchOrganizationWorkspace("club");
  if (!workspace) throw new Error("Organisasi klub belum ditautkan ke akun ini.");

  return submitAuditRequest("club_transfer_request", "transfer", "club_transfer_request", {
    organization_id: workspace.organization.id,
    organization_slug: workspace.organization.slug,
    organization_name: workspace.organization.legal_name,
    organization_city: workspace.organization.city,
    organization_province: workspace.organization.province,
    player_name: input.playerName,
    football_id: input.footballId,
    category: input.category,
    from_ssb: input.fromSsb,
    compensation: input.compensation,
    surat_keluar_no: input.suratKeluarNo,
  });
}

export async function submitAcademyUpgradeRequest() {
  const workspace = await fetchOrganizationWorkspace("academy");
  if (!workspace) throw new Error("Organisasi akademi belum ditautkan ke akun ini.");

  return submitAuditRequest("academy_upgrade_request", "academy", "academy_upgrade_request", {
    organization_id: workspace.organization.id,
    organization_slug: workspace.organization.slug,
    organization_name: workspace.organization.legal_name,
    organization_city: workspace.organization.city,
    organization_province: workspace.organization.province,
    requested_accreditation: "Bintang 3",
  });
}

export async function fetchPendingAuditReviewRequests(
  role: Extract<RoleKey, "apssi" | "pssi" | "admin">,
): Promise<AuditReviewRequest[]> {
  try {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) return [];
    const { data: activeRole, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", authData.user.id)
      .eq("role", role)
      .eq("is_active", true)
      .maybeSingle();
    if (roleError || !activeRole) return [];

    let organizationId: string | null = null;
    if (role === "apssi") {
      const workspace = await fetchOrganizationWorkspace(role);
      if (!workspace) return [];
      organizationId = workspace.organization.id;
    }
    const eventCodes = [
      "ssb_student_transfer",
      "club_transfer_request",
      "academy_upgrade_request",
      "review_decision",
    ];
    const [auditResult, verificationResult] = await Promise.all([
      supabase
        .from("audit_logs")
        .select("id, event_code, action, subject_id, payload_diff, created_at")
        .in("event_code", eventCodes)
        .order("created_at", { ascending: false })
        .limit(200),
      supabase
        .from("verification_requests")
        .select(
          "id, organization_id, football_id, request_type, status, request_payload, documents, created_at, review_notes, organizations(legal_name, city, province), football_ids(bid_number)",
        )
        .in("request_type", ["ssb_legal_verification_request", "player_verification_request"])
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(200),
    ]);

    if (auditResult.error)
      console.warn("[Data Adapter] Audit request lama tidak tersedia:", auditResult.error.message);
    if (verificationResult.error)
      console.warn(
        "[Data Adapter] Request verifikasi tidak tersedia:",
        verificationResult.error.message,
      );

    const pendingEvents = new Set(
      eventCodes.filter((eventCode) => eventCode !== "review_decision"),
    );
    const rows = (auditResult.data ?? []).flatMap((row) => {
      const payload =
        row.payload_diff && typeof row.payload_diff === "object" && !Array.isArray(row.payload_diff)
          ? (row.payload_diff as Record<string, unknown>)
          : {};
      return role === "pssi" || payload["organization_id"] === organizationId
        ? [{ row, payload }]
        : [];
    });
    const decidedRequestIds = new Set(
      rows
        .filter(({ row }) => row.event_code === "review_decision" && row.subject_id)
        .map(({ row }) => row.subject_id!),
    );

    const legacyRequests: AuditReviewRequest[] = rows
      .filter(
        ({ row }) =>
          pendingEvents.has(row.event_code) &&
          row.subject_id &&
          !decidedRequestIds.has(row.subject_id),
      )
      .map(({ row, payload }) => {
        const text = (key: string, fallback: string) =>
          typeof payload[key] === "string" ? (payload[key] as string) : fallback;
        const eventName =
          row.event_code === "ssb_student_transfer"
            ? `Mutasi ${text("transfer_type", "siswa")} Siswa SSB`
            : row.event_code === "club_transfer_request"
              ? "Transfer Masuk EPA"
              : "Peningkatan Akreditasi SSB";

        return {
          id: row.subject_id!,
          name: text("player_name", text("organization_name", "Pengajuan Organisasi")),
          type: eventName,
          region:
            [text("organization_city", ""), text("organization_province", "")]
              .filter(Boolean)
              .join(", ") || "Wilayah belum tercatat",
          submitted: new Date(row.created_at).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
          status: "pending" as const,
          license: text(
            "football_id",
            text("requested_accreditation", text("surat_keluar_no", "Permohonan audit")),
          ),
          isAuditRequest: true as const,
          category: "other" as const,
          createdAt: row.created_at,
          organizationId:
            typeof payload["organization_id"] === "string" ? payload["organization_id"] : "",
        };
      });

    const verificationRequests: AuditReviewRequest[] = (verificationResult.data ?? []).map(
      (row) => {
        const payload = toJsonObject(row.request_payload);
        const isLegalRequest = row.request_type === "ssb_legal_verification_request";
        const organization = row.organizations;
        const player = row.football_ids;
        return {
          id: row.id,
          name:
            typeof payload["full_name"] === "string"
              ? payload["full_name"]
              : typeof payload["legal_name"] === "string"
                ? payload["legal_name"]
                : (organization?.legal_name ?? "Pengajuan SSB"),
          type: isLegalRequest ? "Keabsahan Legal SSB" : "Verifikasi Pemain SSB",
          region:
            [organization?.city, organization?.province].filter(Boolean).join(", ") ||
            "Wilayah belum tercatat",
          submitted: new Date(row.created_at).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
          status: row.status,
          license: player?.bid_number ?? "Berkas verifikasi SSB",
          isAuditRequest: true,
          organizationId: row.organization_id,
          category: isLegalRequest ? "ssb_legal" : "player",
          createdAt: row.created_at,
          requestType: isLegalRequest
            ? "ssb_legal_verification_request"
            : "player_verification_request",
          requestPayload: payload,
          documents: toVerificationDocuments(row.documents),
          reviewNotes: row.review_notes,
        };
      },
    );

    return [...legacyRequests, ...verificationRequests].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
  } catch {
    return [];
  }
}

export async function updateRefereeAppointment(
  id: string,
  update: {
    status?: string;
    declineReason?: string;
    latitude?: number;
    longitude?: number;
    accuracyMeters?: number;
  },
) {
  if (typeof update.latitude === "number" && typeof update.longitude === "number") {
    const { error } = await supabase.rpc("check_in_referee_appointment", {
      p_appointment_id: id,
      p_latitude: update.latitude,
      p_longitude: update.longitude,
      p_accuracy_m: update.accuracyMeters ?? 0,
    });
    if (error) throw new Error(error.message);
    return { success: true };
  }

  if (
    update.status === "accepted" ||
    update.status === "declined" ||
    update.status === "cancelled"
  ) {
    const payload: Database["public"]["Tables"]["referee_appointments"]["Update"] = {
      status: update.status,
    };
    if (update.status === "declined") payload.decline_reason = update.declineReason;

    const { error } = await supabase.from("referee_appointments").update(payload).eq("id", id);
    if (error) throw new Error(error.message);
    return { success: true };
  }

  throw new Error("Tindakan penugasan wasit tidak didukung.");
}

export async function fetchInboxBapArchives(): Promise<{
  hasCloudData: boolean;
  archives: Array<{
    id: string;
    matchTitle: string;
    competition: string;
    date: string;
    venue: string;
    referee: string;
    score: string;
    letterNumber: string;
    hashSha256: string;
    signedAt: string;
    incidentsCount: number;
  }>;
}> {
  try {
    const { data, error } = await supabase
      .from("bap_archives")
      .select(
        "id, letter_number, incidents_count, sha256_hash, signed_at, created_at, matches(match_date, venue, home_score, away_score, home_team:teams!matches_home_team_id_fkey(name), away_team:teams!matches_away_team_id_fkey(name), competitions(name))",
      )
      .order("signed_at", { ascending: false, nullsFirst: false });

    if (error || !data || data.length === 0) return { hasCloudData: false, archives: [] };

    const archives = data.map((row) => {
      const match = row.matches;
      const matchDate = match?.match_date ? new Date(match.match_date) : null;
      return {
        id: row.id,
        matchTitle: match
          ? `${match.home_team?.name || "Tim Tuan Rumah"} vs ${match.away_team?.name || "Tim Tamu"}`
          : "Laga Resmi PSSI",
        competition: match?.competitions?.name || "Kompetisi PSSI",
        date: matchDate
          ? `${matchDate.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })} · ${matchDate.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} WIB`
          : new Date(row.created_at).toLocaleString("id-ID"),
        venue: match?.venue || "Venue resmi",
        referee: "Wasit terdaftar",
        score: match ? `${match.home_score ?? 0} - ${match.away_score ?? 0}` : "-",
        letterNumber: row.letter_number,
        hashSha256: row.sha256_hash,
        signedAt: row.signed_at
          ? new Date(row.signed_at).toLocaleString("id-ID")
          : "Belum ditandatangani",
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
  organizationId: string;
  reviewerRole: Extract<RoleKey, "apssi" | "pssi" | "admin">;
  applicantType: "coach" | "organization";
  decision: "verified" | "revision" | "rejected";
  notes?: string;
  updateOrganization?: boolean;
  verificationRequestId?: string;
}) {
  if (input.verificationRequestId) {
    const sha256Hash = await makeDocumentHash({
      request_id: input.verificationRequestId,
      decision: input.decision,
      notes: input.notes ?? null,
      decided_at: new Date().toISOString(),
    });
    const { error } = await supabase.rpc("decide_ssb_verification_request", {
      _request_id: input.verificationRequestId,
      _decision: input.decision,
      _notes: input.notes ?? "",
      _sha256_hash: sha256Hash,
    });
    if (error) throw new Error(error.message);
    return { success: true, auditLogged: true };
  }

  if (input.reviewerRole === "admin") {
    throw new Error("Review admin memerlukan permohonan verifikasi resmi.");
  }

  const { data: userAuth, error: authError } = await supabase.auth.getUser();
  if (authError || !userAuth.user) {
    throw new Error("Sesi pengguna tidak valid untuk mencatat keputusan review.");
  }

  if (input.reviewerRole === "pssi") {
    const { data: activeRole, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userAuth.user.id)
      .eq("role", "pssi")
      .eq("is_active", true)
      .maybeSingle();
    if (roleError || !activeRole)
      throw new Error("Role PSSI aktif diperlukan untuk memproses permohonan.");
  } else {
    const workspace = await fetchOrganizationWorkspace(input.reviewerRole);
    if (!workspace || workspace.organization.id !== input.organizationId) {
      throw new Error("Organisasi review tidak sesuai dengan assignment akun ini.");
    }
  }

  const metadata = {
    applicant_type: input.applicantType,
    decision: input.decision,
    notes: input.notes ?? null,
    decided_at: new Date().toISOString(),
  };
  let auditLogged = false;

  try {
    const hashBuffer = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(JSON.stringify(metadata)),
    );
    const sha256Hash = Array.from(new Uint8Array(hashBuffer), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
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
        organization_id: input.organizationId,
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
    if (!updatedOrganization)
      throw new Error("Organisasi tidak ditemukan atau tidak dapat diperbarui.");
  }

  return { success: true, auditLogged };
}

export function subscribeMatchOperator(
  matchId: string,
  onIncident: (incident: unknown) => void,
  onScore: (home: number, away: number) => void,
) {
  if (!matchId) return () => {};
  const channel = supabase.channel(`match-live:${matchId}`, {
    config: { broadcast: { self: false }, private: true },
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

export async function broadcastMatchScore(matchId: string, home: number, away: number) {
  if (!matchId) throw new Error("ID pertandingan aktif belum tersedia.");
  const channel = supabase.channel(`match-live:${matchId}`, { config: { private: true } });
  await channel.send({ type: "broadcast", event: "score_sync", payload: { home, away } });
  await supabase.removeChannel(channel);
}

export async function broadcastMatchIncident(matchId: string, incident: unknown) {
  if (!matchId) throw new Error("ID pertandingan aktif belum tersedia.");
  const channel = supabase.channel(`match-live:${matchId}`, { config: { private: true } });
  await channel.send({ type: "broadcast", event: "new_incident", payload: incident });
  await supabase.removeChannel(channel);
}

export async function saveMatchIncident(input: {
  matchId: string;
  teamId: string;
  minute: number;
  incidentType: string;
  playerName: string;
  notes: string;
}) {
  const [{ data: competitionRole }, { data: adminRole }] = await Promise.all([
    supabase.rpc("has_role", { _role: "competition" }),
    supabase.rpc("has_role", { _role: "admin" }),
  ]);
  if (!competitionRole && !adminRole)
    throw new Error("Akun tidak memiliki role operator kompetisi.");

  const { error } = await supabase.from("match_incidents").insert({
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

export async function fetchActiveMatchId(): Promise<string | null> {
  const { data, error } = await supabase
    .from("matches")
    .select(
      "id, home_team:teams!matches_home_team_id_fkey(name), away_team:teams!matches_away_team_id_fkey(name)",
    )
    .order("match_date", { ascending: false })
    .limit(25);
  if (error || !data) return null;
  const match = data.find(
    (item) =>
      item.home_team?.name?.toLowerCase().includes("garuda muda") &&
      item.away_team?.name?.toLowerCase().includes("saint prima"),
  );
  return match?.id ?? null;
}

export async function saveMatchIncidentForActiveMatch(input: {
  team: "home" | "away";
  minute: number;
  incidentType: string;
  playerName: string;
  notes: string;
}) {
  const { data: matches, error: matchError } = await supabase
    .from("matches")
    .select(
      "id, home_team_id, away_team_id, home_team:teams!matches_home_team_id_fkey(name), away_team:teams!matches_away_team_id_fkey(name)",
    )
    .order("match_date", { ascending: false })
    .limit(25);

  if (matchError) throw new Error(matchError.message);
  const match = matches?.find(
    (item) =>
      item.home_team?.name?.toLowerCase().includes("garuda muda") &&
      item.away_team?.name?.toLowerCase().includes("saint prima"),
  );
  if (!match) throw new Error("Pertandingan Garuda Muda–Saint Prima belum terdaftar di cloud.");

  const incidentClient = supabase as unknown as {
    rpc: (
      functionName: "record_match_incident",
      args: {
        p_match_id: string;
        p_team_id: string;
        p_minute: number;
        p_incident_type: string;
        p_player_name: string;
        p_notes: string;
      },
    ) => PromiseLike<{ data: Json | null; error: { message: string } | null }>;
  };
  const { data, error: rpcError } = await incidentClient.rpc("record_match_incident", {
    p_match_id: match.id,
    p_team_id: input.team === "home" ? match.home_team_id : match.away_team_id,
    p_minute: input.minute,
    p_incident_type: input.incidentType,
    p_player_name: input.playerName,
    p_notes: input.notes,
  });
  if (rpcError) throw new Error(rpcError.message);
  return { success: true, result: data };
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
  guardianshipId: string;
  title: string;
  guardianName: string;
  medical: boolean;
  media: boolean;
  safeguarding: boolean;
}) {
  const consentClient = supabase as unknown as {
    rpc: (
      functionName: "submit_guardian_consent",
      args: {
        p_guardianship_id: string;
        p_title: string;
        p_guardian_name: string;
        p_medical: boolean;
        p_media: boolean;
        p_safeguarding: boolean;
      },
    ) => PromiseLike<{
      data: { success?: boolean; evidence_hash?: string; signed_at?: string } | null;
      error: { message: string } | null;
    }>;
  };
  const { data, error } = await consentClient.rpc("submit_guardian_consent", {
    p_guardianship_id: input.guardianshipId,
    p_title: input.title.trim(),
    p_guardian_name: input.guardianName.trim(),
    p_medical: input.medical,
    p_media: input.media,
    p_safeguarding: input.safeguarding,
  });

  if (error) throw new Error(error.message || "Persetujuan wali belum tersimpan.");
  if (!data?.success || !data.evidence_hash || !data.signed_at) {
    throw new Error("Konfirmasi penyimpanan persetujuan wali tidak valid.");
  }
  return { success: true, evidenceHash: data.evidence_hash, signedAt: data.signed_at };
}

export async function fetchFinanceInvoices(role: RoleKey) {
  try {
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) return { hasCloudData: false, invoices: [] };

    const invoiceQuery = supabase
      .from("invoices")
      .select(
        "id, title, category, amount, status, due_date, va_number, qris_code, paid_at, receipt_number, created_at",
      );
    const scopedQuery =
      role === "admin" || role === "pssi"
        ? invoiceQuery
        : invoiceQuery.eq("user_id", userData.user.id);
    const { data, error } = await scopedQuery.order("created_at", { ascending: false });
    if (error) return { hasCloudData: false, invoices: [] };
    return { hasCloudData: Boolean(data?.length), invoices: data ?? [] };
  } catch {
    return { hasCloudData: false, invoices: [] };
  }
}

export async function saveScoutNote(input: {
  athleteName: string;
  note: string;
  status?: "draft" | "shared" | "archived";
}) {
  const { data: user, error: authError } = await supabase.auth.getUser();
  if (authError || !user.user) throw new Error("Masuk kembali untuk menyimpan catatan scout.");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("user_id")
    .eq("full_name", input.athleteName)
    .limit(1)
    .maybeSingle();
  if (profileError) throw new Error(profileError.message);

  const { data: footballId, error: footballError } = await supabase
    .from("football_ids")
    .select("id")
    .eq("user_id", profile?.user_id ?? "")
    .limit(1)
    .maybeSingle();
  if (footballError) throw new Error(footballError.message);
  if (!footballId?.id)
    throw new Error("Football ID atlet belum terhubung untuk nama yang dipilih.");

  const scoutNotesClient = supabase as unknown as {
    from: (table: "scout_notes") => {
      insert: (row: {
        scout_user_id: string;
        athlete_football_id: string;
        note: string;
        status: "draft" | "shared" | "archived";
      }) => {
        select: (columns: "id") => {
          maybeSingle: () => PromiseLike<{
            data: { id: string } | null;
            error: { message: string } | null;
          }>;
        };
      };
    };
  };
  const { data, error } = await scoutNotesClient
    .from("scout_notes")
    .insert({
      scout_user_id: user.user.id,
      athlete_football_id: footballId.id,
      note: input.note.trim(),
      status: input.status ?? "draft",
    })
    .select("id")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data?.id) throw new Error("Catatan tersimpan tetapi ID hasil insert tidak diterima.");
  return { success: true, noteId: data.id };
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
      .eq("full_name", input.athleteName)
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
  if (!athleteFootballId)
    throw new Error("Football ID atlet belum terhubung untuk nama yang dipilih.");

  const { data, error } = await supabase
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
    })
    .select("id")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (data === null || typeof data.id !== "string") {
    throw new Error("Observasi tersimpan tetapi ID hasil insert tidak diterima.");
  }
  return { success: true, observationId: data.id };
}

export interface AnalyticsPlayerItem {
  id: string;
  name: string;
  footballId: string;
  position: string;
  quarter: string;
  assessedAt: string;
  filanesiaScore: number;
  pillars: { teknik: number; taktik: number; fisik: number; mental: number; sosial: number };
}

export interface AnalyticsWorkspaceData {
  hasCloudData: boolean;
  players: AnalyticsPlayerItem[];
  regionalMetrics?: {
    totalAssessed: number;
    avgFilanesiaScore: number;
    topPillars: { teknik: number; taktik: number; fisik: number; mental: number; sosial: number };
  };
}

export async function fetchAnalyticsWorkspaceData(): Promise<AnalyticsWorkspaceData> {
  try {
    const { data: assessments, error } = await supabase
      .from("filanesia_assessments")
      .select(
        "id, quarter, created_at, teknik, taktik, fisik, mental, sosial, football_ids(id, bid_number, primary_position, user_id)",
      )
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

    const players = assessments.map((item) => {
      const footballId = item.football_ids as unknown as {
        id?: string;
        bid_number?: string;
        primary_position?: string;
        user_id?: string;
      } | null;
      const pillars = {
        teknik: Number(item.teknik),
        taktik: Number(item.taktik),
        fisik: Number(item.fisik),
        mental: Number(item.mental),
        sosial: Number(item.sosial),
      };
      const filanesiaScore = Number(
        (
          (pillars.teknik + pillars.taktik + pillars.fisik + pillars.mental + pillars.sosial) /
          5
        ).toFixed(1),
      );
      const profileName = footballId?.user_id ? profileMap.get(footballId.user_id) : undefined;

      return {
        id: item.id,
        name: profileName || "Nama belum tersedia",
        footballId: footballId?.bid_number ?? "",
        position: footballId?.primary_position ?? "Belum tercatat",
        quarter: item.quarter,
        assessedAt: item.created_at,
        filanesiaScore,
        pillars,
      };
    });

    const totalScore = players.reduce((sum, player) => sum + player.filanesiaScore, 0);
    const topPillars = {
      teknik: Number(
        (players.reduce((sum, player) => sum + player.pillars.teknik, 0) / players.length).toFixed(
          1,
        ),
      ),
      taktik: Number(
        (players.reduce((sum, player) => sum + player.pillars.taktik, 0) / players.length).toFixed(
          1,
        ),
      ),
      fisik: Number(
        (players.reduce((sum, player) => sum + player.pillars.fisik, 0) / players.length).toFixed(
          1,
        ),
      ),
      mental: Number(
        (players.reduce((sum, player) => sum + player.pillars.mental, 0) / players.length).toFixed(
          1,
        ),
      ),
      sosial: Number(
        (players.reduce((sum, player) => sum + player.pillars.sosial, 0) / players.length).toFixed(
          1,
        ),
      ),
    };
    return {
      hasCloudData: true,
      players,
      regionalMetrics: {
        totalAssessed: assessments.length,
        avgFilanesiaScore: Number((totalScore / players.length).toFixed(1)),
        topPillars,
      },
    };
  } catch (error) {
    console.warn("[Adapter] fetchAnalyticsWorkspaceData fallback:", error);
    return { hasCloudData: false, players: [] };
  }
}

export interface ScoutProspectItem {
  name: string;
  footballId: string;
  club: string;
  age: number | null;
  position: string;
  foot: string;
  region: string;
  status: "verified" | "pending" | "unverified";
}

export async function fetchScoutProspects(): Promise<ScoutProspectItem[]> {
  const { data: footballIds, error: footballError } = await supabase
    .from("football_ids")
    .select(
      "id, bid_number, birth_date, primary_position, preferred_foot, birth_place, status, user_id",
    )
    .order("created_at", { ascending: false })
    .limit(100);
  if (footballError) throw new Error(footballError.message);

  const rows = footballIds ?? [];
  if (!rows.length) return [];

  const userIds = rows.map((row) => row.user_id).filter((id): id is string => Boolean(id));
  const [profileResult, rosterResult] = await Promise.all([
    userIds.length
      ? supabase
          .from("profiles")
          .select("user_id, full_name, city, province")
          .in("user_id", userIds)
      : Promise.resolve({ data: null, error: null }),
    supabase
      .from("rosters")
      .select("football_id, teams(name, organizations(legal_name, city, province))")
      .in(
        "football_id",
        rows.map((row) => row.id),
      )
      .eq("is_active", true),
  ]);
  if (profileResult.error) throw new Error(profileResult.error.message);
  if (rosterResult.error) throw new Error(rosterResult.error.message);

  const profiles = new Map((profileResult.data ?? []).map((profile) => [profile.user_id, profile]));
  const rosterByFootball = new Map(
    (rosterResult.data ?? []).map((roster) => [roster.football_id, roster]),
  );

  return rows.map((row) => {
    const profile = row.user_id ? profiles.get(row.user_id) : undefined;
    const roster = rosterByFootball.get(row.id) as unknown as
      | {
          teams?: {
            name?: string;
            organizations?: { legal_name?: string; city?: string; province?: string };
          } | null;
        }
      | undefined;
    const organization = roster?.teams?.organizations;
    const age = row.birth_date
      ? Math.max(
          0,
          Math.floor(
            (Date.now() - new Date(row.birth_date).getTime()) / (365.25 * 24 * 60 * 60 * 1000),
          ),
        )
      : null;

    return {
      name: profile?.full_name || `Football ID ${row.bid_number}`,
      footballId: row.bid_number,
      club: organization?.legal_name || roster?.teams?.name || "Afiliasi belum tercatat",
      age,
      position: row.primary_position || "Posisi belum tercatat",
      foot: row.preferred_foot || "Belum tercatat",
      region:
        [organization?.city || profile?.city, organization?.province || profile?.province]
          .filter(Boolean)
          .join(", ") ||
        row.birth_place ||
        "Wilayah belum tercatat",
      status:
        row.status === "verified"
          ? "verified"
          : row.status === "pending"
            ? "pending"
            : "unverified",
    };
  });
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
    recommendation:
      "Trial EPA Segera" | "Pantau Berkala" | "Belum Memenuhi" | "Belum direkomendasikan";
    status: "Draft" | "Finalized";
  }>;
  agenda: Array<{ event: string; date: string; venue: string; recommendations: string }>;
}

export async function fetchScoutWorkspaceData(): Promise<ScoutWorkspaceData> {
  try {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) return { hasCloudData: false, observations: [], agenda: [] };

    const [observationResult, matchResult] = await Promise.allSettled([
      supabase
        .from("scout_observations")
        .select(
          "id, observed_at, minutes_observed, pillars, recommendation, status, strengths, weaknesses, football_ids(bid_number), matches(competitions(name))",
        )
        .eq("scout_user_id", authData.user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("matches")
        .select("id, match_date, venue, competitions(name)")
        .gte("match_date", new Date().toISOString())
        .order("match_date", { ascending: true })
        .limit(5),
    ]);

    const observations: ScoutWorkspaceData["observations"] = [];
    if (observationResult.status === "fulfilled" && observationResult.value.data?.length) {
      observationResult.value.data.forEach((row) => {
        const pillars = row.pillars as unknown as Record<string, number> | null;
        const footballId = row.football_ids as unknown as { bid_number?: string } | null;
        const match = row.matches as unknown as { competitions?: { name?: string } | null } | null;
        observations.push({
          id: row.id,
          playerName: footballId?.bid_number
            ? `Football ID ${footballId.bid_number}`
            : "Atlet terhubung",
          playerClub: "Afiliasi belum tercatat",
          ageCategory: "Kelompok usia belum tercatat",
          matchEvent: match?.competitions?.name ?? "Pertandingan belum ditautkan",
          opponent: "Lawan belum tercatat",
          date: row.observed_at
            ? new Date(row.observed_at).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : "Tanggal belum tercatat",
          scoutName: "Akun scout aktif",
          minutesObserved: row.minutes_observed,
          pillars: {
            teknik: Number(pillars?.["teknik"] ?? 0),
            taktik: Number(pillars?.["taktik"] ?? 0),
            fisik: Number(pillars?.["fisik"] ?? 0),
            kecepatan: Number(pillars?.["kecepatan"] ?? 0),
            mental: Number(pillars?.["mental"] ?? 0),
          },
          strengths: row.strengths || "Belum dicatat",
          weaknesses: row.weaknesses || "Belum dicatat",
          recommendation: row.recommendation?.includes("Trial")
            ? "Trial EPA Segera"
            : row.recommendation?.includes("Pantau")
              ? "Pantau Berkala"
              : row.recommendation
                ? "Belum Memenuhi"
                : "Belum direkomendasikan",
          status: row.status === "finalized" ? "Finalized" : "Draft",
        });
      });
    }

    const agenda: ScoutWorkspaceData["agenda"] = [];
    if (matchResult.status === "fulfilled" && matchResult.value.data?.length) {
      matchResult.value.data.forEach((match) => {
        const competition = match.competitions as unknown as { name?: string } | null;
        agenda.push({
          event: competition?.name ?? "Kompetisi belum tercatat",
          date: new Date(match.match_date).toLocaleDateString("id-ID", {
            weekday: "short",
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
          }),
          venue: match.venue,
          recommendations: "Jadwal pertandingan publik.",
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
      .select(
        "id, kta_number, license_level, valid_until, cpd_hours, qr_code_hash, is_active, asprov_id",
      )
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
      supabase.from("profiles").select("full_name").eq("user_id", authData.user.id).maybeSingle(),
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
      .select(
        "id, title, category, format, date_start, date_end, venue, cpd_hours, quota, enrolled_count, status",
      )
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

export async function fetchCPDMaterials(
  moduleCode?: string,
): Promise<{ hasCloudData: boolean; materials: CPDMaterial[] }> {
  try {
    let query = supabase
      .from("cpd_materials")
      .select(
        "id, course_id, module_code, title, category, summary, content_body, attachment_url, estimated_minutes",
      )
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

export async function fetchCPDQuestions(
  moduleCode = "FILANESIA-CPD-2026",
): Promise<{ hasCloudData: boolean; questions: CPDQuestionItem[] }> {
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
  if (!input.options || input.options.length < 2)
    throw new Error("Pertanyaan minimal membutuhkan 2 pilihan jawaban.");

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
  if (input.passed && input.score < 75)
    throw new Error("Nilai kurang dari 75 tidak memenuhi status lulus.");

  const { data: user, error: authError } = await supabase.auth.getUser();
  if (authError || !user.user) throw new Error("Masuk kembali untuk menyimpan attempt CPD.");

  const { error } = await supabase.from("cpd_quiz_attempts").insert({
    coach_user_id: user.user.id,
    module_code: input.moduleCode,
    score: input.score,
    passed: input.passed,
    certificate_number: input.passed ? (input.certificateNumber ?? null) : null,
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

  const { error } = await supabase.from("safeguarding_reports").insert({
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

export async function syncFieldAttendanceBatch(
  payload: Array<{
    sessionId: string;
    personId: string;
    kind: string;
    label: string;
    timestamp: number;
    attendanceStatus?: "hadir" | "izin" | "sakit";
  }>,
) {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Masuk kembali untuk menyinkronkan presensi.");
  const roles = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", data.user.id)
    .eq("is_active", true);
  if (roles.error) throw new Error("Hak akses tidak dapat diperiksa.");
  const staff = roles.data.some((row) => ["coach", "academy", "admin"].includes(row.role));
  if (staff) {
    const result = await supabase.rpc("batch_sync_field_attendance", {
      payload: payload.map((item) => ({
        session_id: item.sessionId,
        football_id: item.personId,
        status: item.attendanceStatus ?? (item.kind === "leave" ? "izin" : "hadir"),
        checkin_method: "kiosk_barcode",
        recorded_at: new Date(item.timestamp).toISOString(),
      })),
    });
    if (result.error) throw new Error("Antrean belum tersimpan di Supabase.");
  } else {
    for (const item of payload) {
      await submitPlayerAttendance({
        sessionId: item.sessionId,
        footballId: item.personId,
        status: item.attendanceStatus ?? (item.kind === "leave" ? "izin" : "hadir"),
        offline: true,
      });
    }
  }
  return { success: true, count: payload.length };
}

export type InboxNotificationKind =
  "Pembayaran" | "Persetujuan" | "Surat Tugas" | "Lisensi" | "Audit" | "Insiden";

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
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const rupiah = (value: number) => `Rp ${Number(value).toLocaleString("id-ID")}`;

/** Notifications derived from real operational rows, scoped per active role. Never returns sample data. */
export async function fetchInboxNotifications(
  role: RoleKey,
): Promise<{ hasCloudData: boolean; items: InboxNotification[]; error?: string }> {
  try {
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user)
      return { hasCloudData: false, items: [], error: "Sesi tidak ditemukan." };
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
          time: row.matches?.match_date
            ? formatInboxTime(row.matches.match_date)
            : formatInboxTime(row.created_at),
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
    return {
      hasCloudData: false,
      items: [],
      error: error instanceof Error ? error.message : "Gagal memuat notifikasi.",
    };
  }
}

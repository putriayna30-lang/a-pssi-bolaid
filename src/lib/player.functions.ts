import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { attendanceInput } from "@/lib/player-input";

export const readPlayerWorkspace = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const [profileResult, identityResult] = await Promise.all([
      db.from("profiles").select("full_name,city,province").eq("user_id", context.userId).maybeSingle(),
      db.from("football_ids").select("id,bid_number,birth_date,primary_position,preferred_foot,status").eq("user_id", context.userId).order("created_at").limit(1).maybeSingle(),
    ]);
    if (profileResult.error || identityResult.error) throw new Error("Data pemain belum dapat dimuat. Coba kembali.");
    const identity = identityResult.data;
    if (!identity) return { profile: profileResult.data, identity: null, rosters: [], sessions: [], attendance: [], assessments: [], matches: [] };
    const rosterResult = await db.from("rosters").select("team_id,jersey_number,position,teams(name,organizations(legal_name))").eq("football_id", identity.id).eq("is_active", true).limit(50);
    if (rosterResult.error) throw new Error("Afiliasi pemain belum dapat dimuat.");
    const rosters = rosterResult.data ?? [];
    const teamIds = rosters.map((row) => row.team_id);
    const [sessionsResult, attendanceResult, assessmentResult, matchesResult] = await Promise.all([
      teamIds.length ? db.from("training_sessions").select("id,title,venue,session_date,start_time,duration_minutes,team_id").in("team_id", teamIds).order("session_date", { ascending: false }).limit(50) : Promise.resolve({ data: [], error: null }),
      db.from("attendance_logs").select("session_id,status,recorded_at").eq("football_id", identity.id).order("recorded_at", { ascending: false }).limit(100),
      db.from("filanesia_assessments").select("quarter,teknik,taktik,fisik,mental,sosial,notes,created_at").eq("football_id", identity.id).order("created_at", { ascending: false }).limit(20),
      teamIds.length ? db.from("matches").select("id,venue,match_date,home_score,away_score,status,home_team:teams!matches_home_team_id_fkey(name),away_team:teams!matches_away_team_id_fkey(name)").or(`home_team_id.in.(${teamIds.join(",")}),away_team_id.in.(${teamIds.join(",")})`).order("match_date", { ascending: false }).limit(50) : Promise.resolve({ data: [], error: null }),
    ]);
    if (sessionsResult.error || attendanceResult.error || assessmentResult.error || matchesResult.error) throw new Error("Riwayat pemain belum dapat dimuat. Coba kembali.");
    return { profile: profileResult.data, identity, rosters, sessions: sessionsResult.data ?? [], attendance: attendanceResult.data ?? [], assessments: assessmentResult.data ?? [], matches: matchesResult.data ?? [] };
  });

export const savePlayerAttendance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => attendanceInput.parse(input))
  .handler(async ({ context, data }) => {
    const { data: id, error } = await context.supabase.rpc("submit_own_attendance", {
      p_session_id: data.sessionId, p_football_id: data.footballId, p_status: data.status, p_offline: data.offline,
    });
    if (error) throw new Error("Presensi belum tersimpan. Pastikan Anda terdaftar pada sesi tim dan check-in pada hari latihan.");
    return { id, success: true };
  });
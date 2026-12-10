-- ==============================================================================
-- 1. SECURITY LINTER FIXES: Revoke RPC access for internal trigger functions
-- ==============================================================================

DO $$
BEGIN
  IF to_regprocedure('public.prevent_audit_mutation()') IS NOT NULL THEN
    EXECUTE 'REVOKE EXECUTE ON FUNCTION public.prevent_audit_mutation() FROM public';
    EXECUTE 'REVOKE EXECUTE ON FUNCTION public.prevent_audit_mutation() FROM anon';
    EXECUTE 'REVOKE EXECUTE ON FUNCTION public.prevent_audit_mutation() FROM authenticated';
  END IF;

  IF to_regprocedure('public.rls_auto_enable()') IS NOT NULL THEN
    EXECUTE 'REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM public';
    EXECUTE 'REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM anon';
    EXECUTE 'REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM authenticated';
  END IF;
END
$$;

-- ==============================================================================
-- 2. PERFORMANCE ADVISORY: Foreign-key covering indexes
-- ==============================================================================

-- Presensi Lapangan
CREATE INDEX IF NOT EXISTS idx_attendance_logs_football_id ON public.attendance_logs(football_id);
CREATE INDEX IF NOT EXISTS idx_attendance_logs_session_id ON public.attendance_logs(session_id);

-- Log Audit
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_user_id ON public.audit_logs(actor_user_id);

-- Arsip BAP Pertandingan
CREATE INDEX IF NOT EXISTS idx_bap_archives_match_id ON public.bap_archives(match_id);
CREATE INDEX IF NOT EXISTS idx_bap_archives_referee_id ON public.bap_archives(referee_id);

-- Organisasi & Kompetisi
CREATE INDEX IF NOT EXISTS idx_competitions_organizer_id ON public.competitions(organizer_id);
CREATE INDEX IF NOT EXISTS idx_teams_organization_id ON public.teams(organization_id);
CREATE INDEX IF NOT EXISTS idx_teams_head_coach_id ON public.teams(head_coach_id);

-- Safeguarding & Wali
CREATE INDEX IF NOT EXISTS idx_guardianships_parent_user_id ON public.guardianships(parent_user_id);
CREATE INDEX IF NOT EXISTS idx_guardianships_player_id ON public.guardianships(player_id);
CREATE INDEX IF NOT EXISTS idx_consent_audit_trail_guardianship_id ON public.consent_audit_trail(guardianship_id);

-- Filanesia & Evaluasi
CREATE INDEX IF NOT EXISTS idx_filanesia_assessments_football_id ON public.filanesia_assessments(football_id);
CREATE INDEX IF NOT EXISTS idx_filanesia_assessments_evaluator_id ON public.filanesia_assessments(evaluator_id);

-- Identitas Pemain & RBAC
CREATE INDEX IF NOT EXISTS idx_football_ids_user_id ON public.football_ids(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON public.profiles(user_id);

-- Pertandingan & Insiden Live
CREATE INDEX IF NOT EXISTS idx_matches_competition_id ON public.matches(competition_id);
CREATE INDEX IF NOT EXISTS idx_matches_home_team_id ON public.matches(home_team_id);
CREATE INDEX IF NOT EXISTS idx_matches_away_team_id ON public.matches(away_team_id);
CREATE INDEX IF NOT EXISTS idx_match_incidents_match_id ON public.match_incidents(match_id);
CREATE INDEX IF NOT EXISTS idx_match_incidents_team_id ON public.match_incidents(team_id);
CREATE INDEX IF NOT EXISTS idx_match_incidents_player_id ON public.match_incidents(player_id);
CREATE INDEX IF NOT EXISTS idx_match_incidents_sub_in_player_id ON public.match_incidents(sub_in_player_id);

-- Penugasan Wasit
CREATE INDEX IF NOT EXISTS idx_referee_appointments_match_id ON public.referee_appointments(match_id);
CREATE INDEX IF NOT EXISTS idx_referee_appointments_referee_user_id ON public.referee_appointments(referee_user_id);

-- Skuad & Roster Tim
CREATE INDEX IF NOT EXISTS idx_rosters_team_id ON public.rosters(team_id);
CREATE INDEX IF NOT EXISTS idx_rosters_football_id ON public.rosters(football_id);

-- Sesi Latihan & Silabus SSB
CREATE INDEX IF NOT EXISTS idx_training_sessions_team_id ON public.training_sessions(team_id);
CREATE INDEX IF NOT EXISTS idx_training_sessions_coach_id ON public.training_sessions(coach_id);
CREATE INDEX IF NOT EXISTS idx_ssb_curriculums_organization_id ON public.ssb_curriculums(organization_id);

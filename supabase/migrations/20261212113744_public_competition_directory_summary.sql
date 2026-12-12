BEGIN;

CREATE OR REPLACE FUNCTION public.get_public_competitions()
RETURNS TABLE (
	id UUID,
	name TEXT,
	status TEXT,
	start_date DATE,
	end_date DATE,
	age_category TEXT,
	organizer_name TEXT,
	teams BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
	SELECT
		competition.id,
		competition.name::TEXT,
		competition.status::TEXT,
		competition.start_date,
		competition.end_date,
		competition.age_category::TEXT,
		COALESCE(organization.legal_name, 'Penyelenggara belum tercatat')::TEXT,
		COUNT(entry.id) FILTER (WHERE entry.status IN ('approved', 'submitted'))
	FROM public.competitions AS competition
	LEFT JOIN public.organizations AS organization
		ON organization.id = competition.organizer_id
	LEFT JOIN public.competition_team_entries AS entry
		ON entry.competition_id = competition.id
	WHERE competition.is_published IS TRUE
	GROUP BY competition.id, organization.legal_name
	ORDER BY competition.start_date DESC;
$$;

REVOKE ALL ON FUNCTION public.get_public_competitions() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_competitions() TO anon, authenticated;

COMMIT;

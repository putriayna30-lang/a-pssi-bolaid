BEGIN;

REVOKE INSERT, UPDATE, DELETE ON public.competition_team_entries FROM authenticated;
GRANT SELECT ON public.competition_team_entries TO authenticated;

DROP POLICY IF EXISTS "Org entries insert by owner" ON public.competition_team_entries;
DROP POLICY IF EXISTS "Org entries update by owner and competition reviewers" ON public.competition_team_entries;

CREATE OR REPLACE FUNCTION public.enforce_competition_entry_status_transition()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
	IF OLD.status IS DISTINCT FROM NEW.status AND NOT (
		(OLD.status = 'draft' AND NEW.status IN ('submitted', 'withdrawn'))
		OR (OLD.status = 'revision' AND NEW.status IN ('submitted', 'withdrawn'))
		OR (OLD.status = 'withdrawn' AND NEW.status = 'submitted')
		OR (OLD.status = 'submitted' AND NEW.status IN ('approved', 'revision', 'rejected', 'withdrawn'))
	) THEN
		RAISE EXCEPTION 'Transisi status pendaftaran kompetisi tidak diizinkan.'
			USING ERRCODE = '22023';
	END IF;

	RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_competition_entry_status_transition() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS competition_entry_status_transition ON public.competition_team_entries;
CREATE TRIGGER competition_entry_status_transition
	BEFORE UPDATE OF status ON public.competition_team_entries
	FOR EACH ROW
	EXECUTE FUNCTION public.enforce_competition_entry_status_transition();

CREATE OR REPLACE FUNCTION public.validate_competition_entry_registration()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
	competition_row public.competitions%ROWTYPE;
	team_age_category TEXT;
	active_entry_count BIGINT;
BEGIN
	SELECT * INTO competition_row
	FROM public.competitions
	WHERE id = NEW.competition_id
	FOR UPDATE;

	IF NOT FOUND OR NOT competition_row.is_published OR competition_row.registration_status <> 'open' THEN
		RAISE EXCEPTION 'Pendaftaran kompetisi belum dibuka.' USING ERRCODE = 'P0001';
	END IF;

	IF competition_row.registration_open_at IS NOT NULL AND now() < competition_row.registration_open_at THEN
		RAISE EXCEPTION 'Pendaftaran kompetisi belum dimulai.' USING ERRCODE = 'P0001';
	END IF;

	IF competition_row.registration_close_at IS NOT NULL AND now() > competition_row.registration_close_at THEN
		RAISE EXCEPTION 'Waktu pendaftaran kompetisi telah berakhir.' USING ERRCODE = 'P0001';
	END IF;

	SELECT age_category INTO team_age_category
	FROM public.teams
	WHERE id = NEW.team_id
		AND organization_id = NEW.organization_id;

	IF team_age_category IS NULL OR team_age_category <> competition_row.age_category THEN
		RAISE EXCEPTION 'Kelompok usia tim tidak sesuai dengan kompetisi.' USING ERRCODE = '22023';
	END IF;

	IF competition_row.team_capacity IS NOT NULL THEN
		SELECT count(*) INTO active_entry_count
		FROM public.competition_team_entries
		WHERE competition_id = NEW.competition_id
			AND team_id <> NEW.team_id
			AND status IN ('submitted', 'revision', 'approved');

		IF active_entry_count >= competition_row.team_capacity THEN
			RAISE EXCEPTION 'Kapasitas peserta kompetisi telah terpenuhi.' USING ERRCODE = 'P0001';
		END IF;
	END IF;

	RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.validate_competition_entry_registration() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS competition_entry_registration_guard ON public.competition_team_entries;
CREATE TRIGGER competition_entry_registration_guard
	BEFORE INSERT ON public.competition_team_entries
	FOR EACH ROW
	EXECUTE FUNCTION public.validate_competition_entry_registration();

COMMIT;

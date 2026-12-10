CREATE OR REPLACE FUNCTION public.initialize_boladid_account() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m jsonb := NEW.raw_user_meta_data; h text; d date;
BEGIN
 INSERT INTO public.profiles(user_id,full_name,email,phone) VALUES(NEW.id,coalesce(nullif(trim(m->>'full_name'),''),split_part(NEW.email,'@',1),'Pengguna'),NEW.email,nullif(m->>'phone','')) ON CONFLICT(user_id) DO NOTHING;
 IF m->>'registration_role' = 'player' THEN
  INSERT INTO public.user_roles(user_id,role,is_active) VALUES(NEW.id,'player',true) ON CONFLICT(user_id,role) DO NOTHING;
  h := m->>'nik_hash';
  IF h ~ '^[a-f0-9]{64}$' AND m->>'birth_date' ~ '^\d{4}-\d{2}-\d{2}$' THEN
   d := (m->>'birth_date')::date;
   IF d >= DATE '1900-01-01' AND d <= CURRENT_DATE AND length(trim(coalesce(m->>'birth_place',''))) BETWEEN 1 AND 200 AND m->>'gender' IN ('L','P') THEN
    INSERT INTO public.football_ids(user_id,bid_number,nik_hash,nisn,birth_date,birth_place,gender,status)
    VALUES(NEW.id,'BID-'||upper(replace(gen_random_uuid()::text,'-','')),h,nullif(m->>'nisn',''),d,trim(m->>'birth_place'),m->>'gender','pending');
   END IF;
  END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.initialize_boladid_account() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS initialize_boladid_account ON auth.users;
CREATE TRIGGER initialize_boladid_account AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.initialize_boladid_account();
INSERT INTO public.profiles(user_id,full_name,email,phone)
SELECT id,coalesce(nullif(trim(raw_user_meta_data->>'full_name'),''),split_part(email,'@',1),'Pengguna'),email,nullif(raw_user_meta_data->>'phone','') FROM auth.users ON CONFLICT(user_id) DO NOTHING;
GRANT SELECT ON public.football_ids TO authenticated;
CREATE POLICY "Players read their pending identity" ON public.football_ids FOR SELECT TO authenticated USING(user_id = (SELECT auth.uid()));
CREATE INDEX IF NOT EXISTS football_ids_owner_idx ON public.football_ids(user_id);
CREATE OR REPLACE FUNCTION public.submit_own_attendance(p_session_id uuid,p_football_id uuid,p_status public.attendance_status,p_offline boolean DEFAULT false) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE result uuid; caller uuid := (SELECT auth.uid()); session_day date;
BEGIN
 IF caller IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.football_ids WHERE id=p_football_id AND user_id=caller) THEN RAISE EXCEPTION 'Identity does not belong to caller'; END IF;
 SELECT session_date INTO session_day FROM public.training_sessions s WHERE s.id=p_session_id AND EXISTS(SELECT 1 FROM public.rosters r WHERE r.team_id=s.team_id AND r.football_id=p_football_id AND r.is_active);
 IF session_day IS NULL THEN RAISE EXCEPTION 'Active roster required'; END IF;
 IF p_status NOT IN ('hadir','izin','sakit') THEN RAISE EXCEPTION 'Unsupported self attendance status'; END IF;
 IF p_status='hadir' AND NOT p_offline AND session_day <> (now() AT TIME ZONE 'Asia/Jakarta')::date THEN RAISE EXCEPTION 'Attendance is only available on session day'; END IF;
 INSERT INTO public.attendance_logs(session_id,football_id,status,checkin_method,synced_from_offline)
 VALUES(p_session_id,p_football_id,p_status,'self_report',p_offline)
 ON CONFLICT(session_id,football_id) DO UPDATE SET status=EXCLUDED.status,recorded_at=now(),checkin_method='self_report',synced_from_offline=EXCLUDED.synced_from_offline RETURNING id INTO result;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.submit_own_attendance(uuid,uuid,public.attendance_status,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.submit_own_attendance(uuid,uuid,public.attendance_status,boolean) TO authenticated;

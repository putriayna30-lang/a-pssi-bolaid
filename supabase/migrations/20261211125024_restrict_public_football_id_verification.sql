DROP POLICY IF EXISTS "Public can verify masked BID" ON public.football_ids;
REVOKE SELECT ON TABLE public.football_ids FROM anon;

CREATE OR REPLACE FUNCTION public.verify_public_football_id(p_bid_number text)
RETURNS TABLE (bid_number text, status public.verification_status)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
	SELECT identity.bid_number, identity.status
	FROM public.football_ids AS identity
	WHERE pg_catalog.upper(pg_catalog.btrim(identity.bid_number)) = pg_catalog.upper(pg_catalog.btrim(p_bid_number))
		AND identity.status = 'verified'::public.verification_status
	LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.verify_public_football_id(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.verify_public_football_id(text) TO anon, authenticated;

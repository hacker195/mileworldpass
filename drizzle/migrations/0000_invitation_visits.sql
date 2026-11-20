CREATE TABLE public.invitation_visits (
 id uuid PRIMARY KEY,
 guest_name text NOT NULL,
 access_code text NOT NULL,
 visited_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.invitation_visits TO service_role;
REVOKE ALL ON public.invitation_visits FROM anon, authenticated;
ALTER TABLE public.invitation_visits ENABLE ROW LEVEL SECURITY;
CREATE INDEX invitation_visits_guest_time_idx ON public.invitation_visits (guest_name, visited_at DESC);
CREATE FUNCTION public.invitation_visit_stats()
RETURNS TABLE(guest_name text, visits bigint, last_visit timestamptz)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public
AS $$ SELECT guest_name, count(*), max(visited_at) FROM public.invitation_visits GROUP BY guest_name $$;
REVOKE ALL ON FUNCTION public.invitation_visit_stats() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.invitation_visit_stats() TO service_role;
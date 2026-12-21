CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
 AND (_user_id = (SELECT auth.uid()) OR coalesce((SELECT auth.role()) = 'service_role', false));
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
CREATE TABLE public.payment_notification_keys (
 reference text PRIMARY KEY,
 token uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.payment_notification_keys TO service_role;
REVOKE ALL ON public.payment_notification_keys FROM anon, authenticated;
ALTER TABLE public.payment_notification_keys ENABLE ROW LEVEL SECURITY;
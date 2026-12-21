ALTER FUNCTION public.has_role(uuid, public.app_role) SECURITY INVOKER;
DO $$
DECLARE
 target record;
 old_sub text := current_setting('request.jwt.claim.sub', true);
 old_role text := current_setting('request.jwt.claim.role', true);
 old_claims text := current_setting('request.jwt.claims', true);
BEGIN
 SELECT user_id, role INTO target FROM public.user_roles LIMIT 1;
 IF FOUND THEN
  PERFORM set_config('request.jwt.claim.sub', target.user_id::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub',target.user_id,'role','authenticated')::text,true);
  IF public.has_role(target.user_id,target.role) IS DISTINCT FROM true THEN RAISE EXCEPTION 'Own role check failed'; END IF;
  PERFORM set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
  PERFORM set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',true);
  IF public.has_role(target.user_id,target.role) IS DISTINCT FROM false THEN RAISE EXCEPTION 'Other account privacy check failed'; END IF;
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claim.role', 'service_role', true);
  PERFORM set_config('request.jwt.claims', '{"role":"service_role"}',true);
  IF public.has_role(target.user_id,target.role) IS DISTINCT FROM true THEN RAISE EXCEPTION 'Internal role check failed'; END IF;
 END IF;
 PERFORM set_config('request.jwt.claim.sub',coalesce(old_sub,''),true);
 PERFORM set_config('request.jwt.claim.role',coalesce(old_role,''),true);
 PERFORM set_config('request.jwt.claims',coalesce(old_claims,'{}'),true);
END $$;
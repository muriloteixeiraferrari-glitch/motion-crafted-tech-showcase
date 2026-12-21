CREATE TABLE public.whatsapp_consent_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 bag_id uuid NOT NULL UNIQUE REFERENCES public.shopping_bags(id) ON DELETE CASCADE,
 phone text NOT NULL,
 allowed boolean NOT NULL,
 expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 minutes'),
 confirmed_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.whatsapp_consent_requests TO service_role;
REVOKE ALL ON public.whatsapp_consent_requests FROM anon, authenticated;
ALTER TABLE public.whatsapp_consent_requests ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.confirm_whatsapp_consent(p_event uuid)
RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE ev public.whatsapp_webhook_events; msg record; req public.whatsapp_consent_requests; body text; code text; action text; count_applied integer := 0;
BEGIN
 SELECT * INTO ev FROM public.whatsapp_webhook_events WHERE id=p_event AND event='whatsapp.message' AND processed_at IS NOT NULL;
 IF NOT FOUND THEN RETURN 0; END IF;
 FOR msg IN SELECT m.* FROM public.whatsapp_inbound_messages m JOIN jsonb_array_elements(coalesce(ev.payload#>'{entry,0,changes,0,value,messages}','[]'::jsonb)) j ON m.id=j->>'id' LOOP
  body := upper(trim(msg.payload#>>'{text,body}'));
  IF body IS NULL OR body !~ '^UNNIXA (AUTORIZAR|PARAR) [0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$' THEN CONTINUE; END IF;
  action := split_part(body,' ',2); code := split_part(body,' ',3);
  SELECT * INTO req FROM public.whatsapp_consent_requests WHERE id=code::uuid AND phone=msg.phone AND allowed=(action='AUTORIZAR') AND confirmed_at IS NULL AND expires_at>now() AND created_at<=msg.received_at FOR UPDATE;
  IF NOT FOUND THEN CONTINUE; END IF;
  INSERT INTO public.whatsapp_contacts(phone,opted_in_at,opted_out_at) VALUES(req.phone,CASE WHEN req.allowed THEN now() ELSE NULL END,CASE WHEN NOT req.allowed THEN now() ELSE NULL END)
  ON CONFLICT(phone) DO UPDATE SET opted_in_at=CASE WHEN req.allowed THEN now() ELSE whatsapp_contacts.opted_in_at END,opted_out_at=CASE WHEN NOT req.allowed THEN now() ELSE whatsapp_contacts.opted_out_at END,updated_at=now();
  UPDATE public.shopping_bags SET whatsapp_phone=CASE WHEN req.allowed THEN req.phone ELSE NULL END,whatsapp_reminder_at=CASE WHEN req.allowed AND jsonb_array_length(items)>0 THEN now()+interval '8 hours' ELSE NULL END WHERE id=req.bag_id;
  IF NOT req.allowed THEN UPDATE public.shopping_bags SET whatsapp_reminder_at=NULL WHERE whatsapp_phone=req.phone; END IF;
  UPDATE public.orders SET whatsapp_notifications=req.allowed WHERE bag_id=req.bag_id AND customer_phone=req.phone;
  UPDATE public.whatsapp_consent_requests SET confirmed_at=now() WHERE id=req.id;
  count_applied := count_applied+1;
 END LOOP;
 RETURN count_applied;
END $$;
REVOKE EXECUTE ON FUNCTION public.confirm_whatsapp_consent(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_whatsapp_consent(uuid) TO service_role;
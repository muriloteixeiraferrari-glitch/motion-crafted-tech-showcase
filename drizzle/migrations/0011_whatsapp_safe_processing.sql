CREATE TABLE public.whatsapp_bot_settings (id boolean PRIMARY KEY DEFAULT true CHECK(id), enabled boolean NOT NULL DEFAULT false, account_blocked boolean NOT NULL DEFAULT false, account_event text, updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.whatsapp_bot_settings TO authenticated;
GRANT ALL ON public.whatsapp_bot_settings TO service_role;
ALTER TABLE public.whatsapp_bot_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin reads WhatsApp settings" ON public.whatsapp_bot_settings FOR SELECT TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()),'admin')));
INSERT INTO public.whatsapp_bot_settings(id) VALUES (true);
ALTER TABLE public.whatsapp_inbound_messages ADD COLUMN next_retry_at timestamptz NOT NULL DEFAULT now();
CREATE TABLE public.whatsapp_status_callbacks (delivery_id text NOT NULL, status_index integer NOT NULL, provider_id text NOT NULL, status text NOT NULL, provider_at timestamptz, payload jsonb NOT NULL, processed_at timestamptz, PRIMARY KEY(delivery_id,status_index));
CREATE INDEX whatsapp_status_match ON public.whatsapp_status_callbacks(provider_id) WHERE processed_at IS NULL;
GRANT SELECT ON public.whatsapp_status_callbacks TO authenticated;
GRANT ALL ON public.whatsapp_status_callbacks TO service_role;
ALTER TABLE public.whatsapp_status_callbacks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin reads WhatsApp statuses" ON public.whatsapp_status_callbacks FOR SELECT TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()),'admin')));
CREATE FUNCTION public.reconcile_whatsapp_statuses(p_id text) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE msg public.whatsapp_outbound_messages; cb record; count_applied integer:=0; current_rank integer; incoming_rank integer;
BEGIN
 SELECT * INTO msg FROM public.whatsapp_outbound_messages WHERE provider_message_id=p_id FOR UPDATE;
 IF NOT FOUND THEN RETURN 0; END IF;
 FOR cb IN SELECT * FROM public.whatsapp_status_callbacks WHERE provider_id=p_id AND processed_at IS NULL ORDER BY provider_at NULLS LAST,delivery_id,status_index FOR UPDATE LOOP
 current_rank:=CASE msg.status WHEN 'sent' THEN 2 WHEN 'delivered' THEN 3 WHEN 'read' THEN 4 ELSE 1 END;
 incoming_rank:=CASE cb.status WHEN 'sent' THEN 2 WHEN 'delivered' THEN 3 WHEN 'read' THEN 4 ELSE 1 END;
 UPDATE public.whatsapp_outbound_messages SET
 status=CASE WHEN cb.status='failed' AND current_rank<3 THEN 'failed' WHEN incoming_rank>current_rank THEN cb.status ELSE status END,
 sent_at=CASE WHEN cb.status='sent' THEN coalesce(sent_at,cb.provider_at) ELSE sent_at END,
 delivered_at=CASE WHEN cb.status='delivered' THEN coalesce(delivered_at,cb.provider_at) ELSE delivered_at END,
 read_at=CASE WHEN cb.status='read' THEN coalesce(read_at,cb.provider_at) ELSE read_at END,
 failed_at=CASE WHEN cb.status='failed' THEN coalesce(failed_at,cb.provider_at) ELSE failed_at END,
 error=CASE WHEN cb.payload ? 'errors' THEN left((cb.payload->'errors')::text,1000) ELSE error END,
 status_history=status_history || jsonb_build_array(jsonb_build_object('delivery_id',cb.delivery_id,'status',cb.status,'provider_timestamp',cb.provider_at,'payload',cb.payload))
 WHERE id=msg.id RETURNING * INTO msg;
 UPDATE public.whatsapp_status_callbacks SET processed_at=now() WHERE delivery_id=cb.delivery_id AND status_index=cb.status_index;
 count_applied:=count_applied+1;
 END LOOP;
 RETURN count_applied;
END $$;
REVOKE ALL ON FUNCTION public.reconcile_whatsapp_statuses(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.reconcile_whatsapp_statuses(text) TO service_role;
CREATE FUNCTION public.process_whatsapp_inbox(p_event uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE ev public.whatsapp_webhook_events; val jsonb; item jsonb; idx integer:=0; normalized text; contact_phone text;
BEGIN
 SELECT * INTO ev FROM public.whatsapp_webhook_events WHERE id=p_event FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Event missing'; END IF;
 IF ev.processed_at IS NOT NULL THEN RETURN true; END IF;
 val:=ev.payload#>'{entry,0,changes,0,value}';
 IF ev.event='whatsapp.status' THEN
 FOR item IN SELECT value FROM jsonb_array_elements(coalesce(val->'statuses','[]'::jsonb)) LOOP
 IF item->>'status' IN ('sent','delivered','read','failed') AND length(item->>'id')>0 THEN
 INSERT INTO public.whatsapp_status_callbacks(delivery_id,status_index,provider_id,status,provider_at,payload) VALUES(ev.delivery_id,idx,item->>'id',item->>'status',CASE WHEN (item->>'timestamp') ~ '^[0-9]{1,11}$' THEN to_timestamp((item->>'timestamp')::bigint) ELSE NULL END,item) ON CONFLICT DO NOTHING;
 PERFORM public.reconcile_whatsapp_statuses(item->>'id');
 END IF;
 idx:=idx+1;
 END LOOP;
 ELSIF ev.event='whatsapp.message' THEN
 FOR item IN SELECT value FROM jsonb_array_elements(coalesce(val->'messages','[]'::jsonb)) LOOP
 contact_phone:=item->>'from';
 IF contact_phone ~ '^[0-9]{10,15}$' AND length(item->>'id')>0 THEN
 INSERT INTO public.whatsapp_inbound_messages(id,phone,payload) VALUES(item->>'id',contact_phone,item) ON CONFLICT DO NOTHING;
 normalized:=lower(trim(item#>>'{text,body}'));
 IF normalized IN ('sair','parar','cancelar mensagens','não quero mensagens','nao quero mensagens') THEN
 INSERT INTO public.whatsapp_contacts(phone,opted_out_at) VALUES(contact_phone,now()) ON CONFLICT(phone) DO UPDATE SET opted_out_at=now(),updated_at=now();
 UPDATE public.shopping_bags SET whatsapp_reminder_at=NULL WHERE whatsapp_phone=contact_phone;
 END IF;
 END IF;
 END LOOP;
 ELSIF ev.event='whatsapp.account_update' THEN
 IF val->>'event' IN ('PARTNER_REMOVED','PARTNER_APP_UNINSTALLED','ACCOUNT_OFFBOARDED') OR (val->>'event'='DISABLED_UPDATE' AND val#>>'{ban_info,waba_ban_state}'='DISABLE') OR (val->>'event'='ACCOUNT_DELETED' AND regexp_replace(val->>'phone_number','[^0-9]','','g')='573219409706') THEN
 UPDATE public.whatsapp_bot_settings SET account_blocked=true,account_event=val->>'event',updated_at=now();
 ELSIF val->>'event'='ACCOUNT_RECONNECTED' THEN
 UPDATE public.whatsapp_bot_settings SET account_blocked=false,account_event=NULL,updated_at=now();
 END IF;
 END IF;
 UPDATE public.whatsapp_webhook_events SET processed_at=now(),processing_error=NULL WHERE id=p_event;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.process_whatsapp_inbox(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.process_whatsapp_inbox(uuid) TO service_role;
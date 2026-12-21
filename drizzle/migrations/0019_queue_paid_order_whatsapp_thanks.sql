CREATE OR REPLACE FUNCTION public.queue_paid_order_whatsapp_thanks() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE q public.delivery_quotes; recipient text; estimate text; params jsonb; body jsonb;
BEGIN
 IF NEW.status <> 'paid' OR NEW.paid_at IS NULL OR NEW.cancelled_at IS NOT NULL OR NEW.refund_recorded_at IS NOT NULL OR NEW.archived_at IS NOT NULL OR NOT COALESCE(NEW.whatsapp_notifications,false) THEN RETURN NEW; END IF;
 IF TG_OP = 'UPDATE' THEN IF OLD.status = 'paid' THEN RETURN NEW; END IF; END IF;
 recipient := regexp_replace(NEW.customer_phone,'[^0-9]','','g');
 IF length(recipient) IN (10,11) AND NEW.customer_phone NOT LIKE '+%' THEN recipient := '55'||recipient; END IF;
 IF recipient IS NULL OR recipient !~ '^[0-9]{10,15}$' OR NOT EXISTS(SELECT 1 FROM public.whatsapp_contacts c WHERE c.phone=recipient AND c.opted_in_at IS NOT NULL AND (c.opted_out_at IS NULL OR c.opted_in_at>c.opted_out_at)) THEN RETURN NEW; END IF;
 SELECT * INTO q FROM public.delivery_quotes WHERE id=NEW.quote_id;
 IF q.shipping_service_id='unnixa-pickup' OR q.shipping_service='Retirada pessoal' THEN estimate := 'retirada pessoal, com local e horário a combinar pelo WhatsApp';
 ELSIF q.min_business_days > 0 AND q.max_business_days >= q.min_business_days THEN estimate := format('prazo estimado de %s a %s dias úteis após a postagem pela transportadora',q.min_business_days,q.max_business_days);
 ELSE estimate := 'a previsão ainda não está disponível; avisaremos quando houver uma atualização da transportadora'; END IF;
 params := jsonb_build_array(jsonb_build_object('type','text','text',left(NEW.customer_name,200)),jsonb_build_object('type','text','text',NEW.order_code),jsonb_build_object('type','text','text',estimate));
 body := jsonb_build_object('messaging_product','whatsapp','to',recipient,'type','template','template',jsonb_build_object('name','unnixa_pedido_confirmado','language',jsonb_build_object('code','pt_BR'),'components',jsonb_build_array(jsonb_build_object('type','body','parameters',params))));
 INSERT INTO public.whatsapp_outbound_messages(dedupe_key,phone,kind,payload) VALUES('thanks:'||NEW.id,recipient,'purchase_thanks',body) ON CONFLICT(dedupe_key) DO NOTHING;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.queue_paid_order_whatsapp_thanks() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.queue_paid_order_whatsapp_thanks() TO service_role;
CREATE TRIGGER queue_paid_order_whatsapp_thanks AFTER INSERT OR UPDATE OF status ON public.orders FOR EACH ROW EXECUTE FUNCTION public.queue_paid_order_whatsapp_thanks();
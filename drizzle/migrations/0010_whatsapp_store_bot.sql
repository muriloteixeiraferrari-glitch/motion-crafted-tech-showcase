CREATE TABLE public.whatsapp_contacts (
  phone text PRIMARY KEY CHECK (phone ~ '^[0-9]{10,15}$'),
  opted_in_at timestamptz,
  opted_out_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.whatsapp_contacts TO authenticated;
GRANT ALL ON public.whatsapp_contacts TO service_role;
ALTER TABLE public.whatsapp_contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Lojista consulta contatos WhatsApp" ON public.whatsapp_contacts FOR SELECT TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

ALTER TABLE public.shopping_bags
  ADD COLUMN whatsapp_phone text CHECK (whatsapp_phone IS NULL OR whatsapp_phone ~ '^[0-9]{10,15}$'),
  ADD COLUMN whatsapp_reminder_at timestamptz,
  ADD COLUMN whatsapp_reminded_at timestamptz;
CREATE INDEX shopping_bags_whatsapp_reminder_idx ON public.shopping_bags (whatsapp_reminder_at) WHERE whatsapp_phone IS NOT NULL AND whatsapp_reminded_at IS NULL;

ALTER TABLE public.orders
  ADD COLUMN whatsapp_notifications boolean NOT NULL DEFAULT false;

CREATE TABLE public.whatsapp_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  delivery_id text NOT NULL UNIQUE,
  event text NOT NULL,
  payload jsonb NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  processing_error text,
  next_retry_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.whatsapp_webhook_events TO authenticated;
GRANT ALL ON public.whatsapp_webhook_events TO service_role;
ALTER TABLE public.whatsapp_webhook_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Lojista consulta recebimentos WhatsApp" ON public.whatsapp_webhook_events FOR SELECT TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE INDEX whatsapp_webhook_pending_idx ON public.whatsapp_webhook_events (next_retry_at, received_at) WHERE processed_at IS NULL;

CREATE TABLE public.whatsapp_inbound_messages (
  id text PRIMARY KEY,
  phone text NOT NULL,
  payload jsonb NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  reply_status text NOT NULL DEFAULT 'pending' CHECK (reply_status IN ('pending', 'sending', 'accepted', 'failed', 'skipped')),
  reply_error text,
  reply_provider_message_id text
);
GRANT SELECT ON public.whatsapp_inbound_messages TO authenticated;
GRANT ALL ON public.whatsapp_inbound_messages TO service_role;
ALTER TABLE public.whatsapp_inbound_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Lojista consulta mensagens WhatsApp" ON public.whatsapp_inbound_messages FOR SELECT TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE INDEX whatsapp_inbound_pending_idx ON public.whatsapp_inbound_messages (received_at) WHERE reply_status IN ('pending', 'failed');

CREATE TABLE public.whatsapp_outbound_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dedupe_key text NOT NULL UNIQUE,
  phone text NOT NULL,
  kind text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  provider_message_id text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'sent', 'delivered', 'read', 'failed', 'skipped')),
  status_history jsonb NOT NULL DEFAULT '[]'::jsonb,
  error text,
  attempts integer NOT NULL DEFAULT 0,
  next_retry_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  accepted_at timestamptz,
  sent_at timestamptz,
  delivered_at timestamptz,
  read_at timestamptz,
  failed_at timestamptz
);
GRANT SELECT ON public.whatsapp_outbound_messages TO authenticated;
GRANT ALL ON public.whatsapp_outbound_messages TO service_role;
ALTER TABLE public.whatsapp_outbound_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Lojista consulta envios WhatsApp" ON public.whatsapp_outbound_messages FOR SELECT TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE INDEX whatsapp_outbound_provider_idx ON public.whatsapp_outbound_messages (provider_message_id) WHERE provider_message_id IS NOT NULL;
CREATE INDEX whatsapp_outbound_retry_idx ON public.whatsapp_outbound_messages (next_retry_at) WHERE status IN ('pending', 'failed');
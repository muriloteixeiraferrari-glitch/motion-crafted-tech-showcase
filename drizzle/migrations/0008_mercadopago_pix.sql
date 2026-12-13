ALTER TABLE public.orders
  ADD COLUMN customer_email text,
  ADD COLUMN mp_payment_id text,
  ADD COLUMN mp_payment_status text,
  ADD COLUMN mp_qr_code text,
  ADD COLUMN mp_qr_base64 text,
  ADD COLUMN mp_expires_at timestamptz,
  ADD COLUMN mp_refund_id text,
  ADD COLUMN mp_error text;
CREATE UNIQUE INDEX orders_mp_payment_id_key ON public.orders (mp_payment_id) WHERE mp_payment_id IS NOT NULL;
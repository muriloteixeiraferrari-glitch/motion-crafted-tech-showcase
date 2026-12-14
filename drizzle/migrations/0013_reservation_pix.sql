ALTER TABLE public.reservations ALTER COLUMN status SET DEFAULT 'awaiting_payment',
  ADD COLUMN paid_at timestamptz, ADD COLUMN mp_payment_id text, ADD COLUMN mp_payment_status text,
  ADD COLUMN mp_qr_code text, ADD COLUMN mp_qr_base64 text, ADD COLUMN mp_error text;
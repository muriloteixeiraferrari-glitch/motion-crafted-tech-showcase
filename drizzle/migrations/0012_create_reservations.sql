CREATE TABLE public.reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id text NOT NULL,
  product_name text NOT NULL,
  unit_price_cents integer NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  customer_name text NOT NULL,
  customer_phone text NOT NULL,
  customer_email text,
  customer_document text,
  postal_code text NOT NULL,
  street text NOT NULL,
  street_number text NOT NULL,
  complement text,
  neighborhood text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  status text NOT NULL DEFAULT 'reserved',
  notified_at timestamptz,
  shipping_cart_id text,
  shipping_error text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;
CREATE INDEX reservations_created_idx ON public.reservations (created_at DESC);
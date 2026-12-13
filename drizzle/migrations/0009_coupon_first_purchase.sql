ALTER TABLE public.coupons ADD COLUMN first_purchase_only boolean NOT NULL DEFAULT false;
UPDATE public.coupons SET first_purchase_only = true WHERE code = 'BEMVINDO10';
CREATE INDEX IF NOT EXISTS orders_customer_document_idx ON public.orders (customer_document);
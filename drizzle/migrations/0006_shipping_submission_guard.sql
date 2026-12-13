ALTER TABLE public.orders ADD COLUMN shipping_submission_state text NOT NULL DEFAULT 'idle';
UPDATE public.orders SET shipping_submission_state='accepted' WHERE shipping_cart_id IS NOT NULL;
CREATE INDEX orders_shipping_submission_idx ON public.orders(shipping_submission_state) WHERE shipping_cart_id IS NULL;
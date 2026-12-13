ALTER TABLE public.orders ADD COLUMN archived_at timestamptz;
CREATE INDEX orders_archive_created_idx ON public.orders(archived_at,created_at DESC);
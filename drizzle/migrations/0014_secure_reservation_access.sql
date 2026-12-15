ALTER TABLE public.reservations ADD COLUMN bag_id uuid REFERENCES public.shopping_bags(id);
CREATE INDEX reservations_bag_idx ON public.reservations (bag_id, created_at DESC);
GRANT ALL ON public.reservations TO service_role;
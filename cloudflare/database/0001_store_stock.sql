-- Applies only to the store's own Supabase project, never to Lovable Cloud.
-- on_hand is what the merchant counted; applied is the sales total at that moment, so only later sales reduce it.
CREATE TABLE public.store_stock (
  product_id text PRIMARY KEY,
  on_hand integer NOT NULL CHECK (on_hand >= 0),
  applied bigint NOT NULL DEFAULT 0 CHECK (applied >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.store_stock ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.store_stock FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.store_stock TO service_role;

-- Shares the lock of create_stock_order, so a count never races a purchase.
CREATE FUNCTION public.record_store_stock(p_product text, p_quantity integer) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_quantity IS NULL OR p_quantity < 0 OR p_quantity > 100000 THEN RAISE EXCEPTION 'INVALID_QUANTITY'; END IF;
  PERFORM pg_advisory_xact_lock(918273645);
  INSERT INTO public.store_stock(product_id, on_hand, applied)
  VALUES (p_product, p_quantity, coalesce((public.excel_sales_totals()->>p_product)::bigint, 0))
  ON CONFLICT (product_id) DO UPDATE SET on_hand = excluded.on_hand, applied = excluded.applied, updated_at = now();
  INSERT INTO public.product_availability(product_id, sold_out) VALUES (p_product, p_quantity = 0)
  ON CONFLICT (product_id) DO UPDATE SET sold_out = excluded.sold_out;
END $$;
REVOKE ALL ON FUNCTION public.record_store_stock(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_store_stock(text, integer) TO service_role;

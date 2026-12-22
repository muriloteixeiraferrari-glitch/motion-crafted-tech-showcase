CREATE OR REPLACE FUNCTION public.excel_stock_available(p_stock jsonb, p_applied jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_totals jsonb; v_result jsonb := '{}'; v_key text; v_value jsonb; v_pending bigint; v_remaining bigint;
BEGIN
 v_totals := public.excel_sales_totals();
 FOR v_key,v_value IN SELECT * FROM jsonb_each(p_stock) LOOP
  SELECT COALESCE(sum(i.quantity),0) INTO v_pending
  FROM order_items i
  JOIN orders o ON o.id=i.order_id
  WHERE i.product_id=v_key
   AND o.status IN ('awaiting_payment','payment_reported')
   AND o.cancelled_at IS NULL
   AND o.refund_recorded_at IS NULL
   AND (
    o.status = 'payment_reported'
    OR COALESCE(o.mp_expires_at, o.created_at + interval '24 hours') > clock_timestamp()
   );
  v_remaining := greatest(0,(v_value#>>'{}')::bigint - v_pending - greatest(0,COALESCE((v_totals->>v_key)::bigint,0)-COALESCE((p_applied->>v_key)::bigint,0)));
  v_result := v_result || jsonb_build_object(v_key,v_remaining);
 END LOOP;
 RETURN v_result;
END $$;

COMMENT ON FUNCTION public.excel_stock_available(jsonb,jsonb) IS 'Awaiting-payment orders hold stock until the Pix expires (24 hours after creation when no expiry is stored); payment-reported orders remain held for merchant review.';
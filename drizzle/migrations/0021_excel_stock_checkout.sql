CREATE FUNCTION public.excel_stock_available(p_stock jsonb, p_applied jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_totals jsonb; v_result jsonb := '{}'; v_key text; v_value jsonb; v_pending bigint; v_remaining bigint;
BEGIN
 v_totals := public.excel_sales_totals();
 FOR v_key,v_value IN SELECT * FROM jsonb_each(p_stock) LOOP
  SELECT COALESCE(sum(i.quantity),0) INTO v_pending FROM order_items i JOIN orders o ON o.id=i.order_id WHERE i.product_id=v_key AND o.status IN ('awaiting_payment','payment_reported') AND o.cancelled_at IS NULL AND o.refund_recorded_at IS NULL;
  v_remaining := greatest(0,(v_value#>>'{}')::bigint - v_pending - greatest(0,COALESCE((v_totals->>v_key)::bigint,0)-COALESCE((p_applied->>v_key)::bigint,0)));
  v_result := v_result || jsonb_build_object(v_key,v_remaining);
 END LOOP;
 RETURN v_result;
END $$;
REVOKE ALL ON FUNCTION public.excel_stock_available(jsonb,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.excel_stock_available(jsonb,jsonb) TO service_role;
CREATE FUNCTION public.create_stock_order(p_order jsonb,p_items jsonb,p_stock jsonb,p_applied jsonb,p_checked_at timestamptz) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_available jsonb; v_item record; v_id uuid;
BEGIN
 PERFORM pg_advisory_xact_lock(918273645);
 IF p_checked_at IS NULL OR p_checked_at < clock_timestamp()-interval '60 seconds' OR p_checked_at > clock_timestamp()+interval '5 seconds' THEN RAISE EXCEPTION 'STOCK_UNAVAILABLE'; END IF;
 IF jsonb_array_length(p_items)=0 THEN RAISE EXCEPTION 'STOCK_UNAVAILABLE'; END IF;
 v_available := public.excel_stock_available(p_stock,p_applied);
 FOR v_item IN SELECT product_id, max(product_name) product_name, sum(quantity) quantity FROM jsonb_to_recordset(p_items) AS x(product_id text, product_name text, quantity integer) GROUP BY product_id LOOP
  IF v_item.quantity IS NULL OR v_item.quantity<=0 OR NOT v_available ? v_item.product_id THEN RAISE EXCEPTION 'STOCK_UNAVAILABLE'; END IF;
  IF v_item.quantity>(v_available->>v_item.product_id)::bigint THEN RETURN jsonb_build_object('error','STOCK_LIMIT','product',v_item.product_name,'available',(v_available->>v_item.product_id)::bigint); END IF;
 END LOOP;
 INSERT INTO orders(order_code,quote_id,bag_id,user_id,customer_name,customer_phone,customer_document,customer_email,whatsapp_notifications,subtotal_cents,shipping_cents,total_cents,coupon_code,discount_cents)
 VALUES(p_order->>'order_code',(p_order->>'quote_id')::uuid,(p_order->>'bag_id')::uuid,(p_order->>'user_id')::uuid,p_order->>'customer_name',p_order->>'customer_phone',p_order->>'customer_document',p_order->>'customer_email',COALESCE((p_order->>'whatsapp_notifications')::boolean,false),(p_order->>'subtotal_cents')::integer,(p_order->>'shipping_cents')::integer,(p_order->>'total_cents')::integer,p_order->>'coupon_code',(p_order->>'discount_cents')::integer) RETURNING id INTO v_id;
 INSERT INTO order_items(order_id,product_id,product_name,unit_price_cents,quantity,line_total_cents)
 SELECT v_id,product_id,product_name,unit_price_cents,quantity,line_total_cents FROM jsonb_to_recordset(p_items) AS x(product_id text,product_name text,unit_price_cents integer,quantity integer,line_total_cents integer);
 RETURN jsonb_build_object('id',v_id,'order_code',p_order->>'order_code');
END $$;
REVOKE ALL ON FUNCTION public.create_stock_order(jsonb,jsonb,jsonb,jsonb,timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.create_stock_order(jsonb,jsonb,jsonb,jsonb,timestamptz) TO service_role;
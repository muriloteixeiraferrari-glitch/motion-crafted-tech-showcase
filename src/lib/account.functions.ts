import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type MyOrder = { id: string; orderCode: string; status: string; totalCents: number; createdAt: string; cancellationRequestedAt: string | null; cancelledAt: string | null; refundRecordedAt: string | null; shippingStatus: string | null; trackingCode: string | null; trackingCheckedAt: string | null; items: Array<{ name: string; quantity: number }> };

export const getMyOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<MyOrder[]> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("orders")
      .select("id, order_code, status, total_cents, created_at, cancellation_requested_at, cancelled_at, refund_recorded_at, shipping_status, tracking_code, tracking_checked_at, order_items(product_name, quantity)")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) { console.error("My orders failed", error); throw new Error("Não foi possível carregar seus pedidos."); }
    return data.map((o) => ({ id: o.id, orderCode: o.order_code, status: o.status, totalCents: o.total_cents, createdAt: o.created_at, cancellationRequestedAt: o.cancellation_requested_at, cancelledAt: o.cancelled_at, refundRecordedAt: o.refund_recorded_at, shippingStatus: o.shipping_status, trackingCode: o.tracking_code, trackingCheckedAt: o.tracking_checked_at, items: o.order_items.map((i) => ({ name: i.product_name, quantity: i.quantity })) }));
  });

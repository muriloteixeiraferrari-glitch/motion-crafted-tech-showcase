import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type MyOrder = { id: string; orderCode: string; status: string; totalCents: number; createdAt: string; items: Array<{ name: string; quantity: number }> };

export const getMyOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<MyOrder[]> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("orders")
      .select("id, order_code, status, total_cents, created_at, order_items(product_name, quantity)")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) { console.error("My orders failed", error); return []; }
    return data.map((o) => ({ id: o.id, orderCode: o.order_code, status: o.status, totalCents: o.total_cents, createdAt: o.created_at, items: o.order_items.map((i) => ({ name: i.product_name, quantity: i.quantity })) }));
  });

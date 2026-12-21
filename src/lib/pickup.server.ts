import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { formatAddress, isPickupQuote, pickupWhatsAppUrl } from "./checkout";

/** Only the private bag's settled, non-reversed pickup order can disclose a handoff URL. */
export async function readPickupPayment(db: SupabaseClient<Database>, bagId: string, orderId: string) {
  const { data: order, error } = await db.from("orders").select("status, paid_at, cancelled_at, refund_recorded_at, order_code, customer_name, customer_phone, total_cents, delivery_quotes(street, street_number, complement, neighborhood, city, state, postal_code, shipping_service_id), order_items(product_name, quantity)").eq("id", orderId).eq("bag_id", bagId).maybeSingle();
  if (error) throw new Error("Não foi possível conferir o pagamento.");
  if (!order) return { status: null, pickupWhatsAppUrl: null, orderCode: null, totalCents: null };
  const quote = order.delivery_quotes;
  const url = order.status === "paid" && order.paid_at && !order.cancelled_at && !order.refund_recorded_at && quote && isPickupQuote(quote)
    ? pickupWhatsAppUrl({ orderCode: order.order_code, customerName: order.customer_name, customerPhone: order.customer_phone, totalCents: order.total_cents, formattedAddress: formatAddress(quote), items: order.order_items.map(item => ({ name: item.product_name, quantity: item.quantity })) }) : null;
  return { status: order.status, pickupWhatsAppUrl: url, orderCode: order.order_code, totalCents: order.total_cents };
}
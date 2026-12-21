import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { checkOrderPayment, checkReservationPayment } from "./mercadopago.server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function notificationToken(url: URL): string | null {
  const tokens = url.searchParams.getAll("token");
  const token = tokens[0];
  return tokens.length === 1 && token && UUID.test(token) ? token : null;
}

export async function processPaymentNotification(db: SupabaseClient<Database>, url: URL): Promise<void> {
  const token = notificationToken(url);
  if (!token) return;
  const { data, error } = await db.from("payment_notification_keys").select("reference").eq("token", token).maybeSingle();
  if (error) throw new Error("Não foi possível conferir a notificação.");
  if (!data) return;
  // Resolve only the stored reference, never data.id, id or a caller-supplied reference.
  if (UUID.test(data.reference)) await checkOrderPayment(db, data.reference);
  else if (data.reference.startsWith("res-") && UUID.test(data.reference.slice(4))) {
    await checkReservationPayment(db, data.reference.slice(4));
  }
}
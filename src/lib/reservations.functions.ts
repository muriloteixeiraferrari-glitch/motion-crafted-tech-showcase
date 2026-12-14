import { z } from "zod";
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { comingSoonById, reservationActionSchema, reservationSchema } from "./coming-soon";

export const createReservation = createServerFn({ method: "POST" }).inputValidator((input: unknown) => reservationSchema.parse(input)).handler(async ({ data }) => {
  const product = comingSoonById(data.productId)!;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: row, error } = await supabaseAdmin.from("reservations").insert({
    product_id: product.id, product_name: product.name, unit_price_cents: product.priceCents, quantity: data.quantity,
    customer_name: data.customerName, customer_phone: data.customerPhone.replace(/\D/g, ""), customer_email: data.customerEmail, customer_document: data.customerDocument,
    postal_code: data.postalCode, street: data.street, street_number: data.streetNumber, complement: data.complement || null, neighborhood: data.neighborhood, city: data.city, state: data.state,
  }).select("id").single();
  if (error || !row) { console.error("Reservation insert failed", error?.message); return { ok: false as const, error: "Não foi possível reservar agora. Tente novamente." }; }
  const { createPixForReservation } = await import("./mercadopago.server");
  const pix = await createPixForReservation(supabaseAdmin, { id: row.id, total_cents: product.priceCents * data.quantity, product_name: product.name, customer_email: data.customerEmail, customer_name: data.customerName, customer_document: data.customerDocument });
  if (!pix) return { ok: false as const, error: "Não consegui gerar o Pix agora. Tente novamente em instantes." };
  return { ok: true as const, reservationId: row.id, totalCents: product.priceCents * data.quantity, ...pix };
});

export const getReservationStatus = createServerFn({ method: "POST" }).inputValidator((input: unknown) => z.object({ reservationId: z.string().uuid() }).parse(input)).handler(async ({ data }) => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { checkReservationPayment } = await import("./mercadopago.server");
  await checkReservationPayment(supabaseAdmin, data.reservationId).catch(() => undefined);
  const { data: row } = await supabaseAdmin.from("reservations").select("status").eq("id", data.reservationId).maybeSingle();
  return { paid: !!row && row.status !== "awaiting_payment" && row.status !== "cancelled" };
});

export const getReservations = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: allowed, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (roleError || !allowed) throw new Error("Acesso exclusivo do lojista.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("reservations").select("*").not("status", "in", "(cancelled,awaiting_payment)").order("created_at", { ascending: false }).limit(200);
  if (error) throw new Error("Não foi possível carregar as reservas.");
  return data;
});

export const actOnReservation = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => reservationActionSchema.parse(input)).handler(async ({ context, data }) => {
  const { data: allowed, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (roleError || !allowed) throw new Error("Acesso exclusivo do lojista.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  if (data.action === "create_label") {
    const { sendReservationToShippingCart } = await import("./melhor-envio.server");
    const result = await sendReservationToShippingCart(supabaseAdmin, data.reservationId);
    if (!result.ok) throw new Error(result.error);
    return { ok: true };
  }
  const changes = data.action === "cancel" ? { status: "cancelled" } : { status: "notified", notified_at: new Date().toISOString() };
  const { error } = await supabaseAdmin.from("reservations").update(changes).eq("id", data.reservationId).is("shipping_cart_id", null);
  if (error) throw new Error("Não foi possível atualizar a reserva.");
  return { ok: true };
});

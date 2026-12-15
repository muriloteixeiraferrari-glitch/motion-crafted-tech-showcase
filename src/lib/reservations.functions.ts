import { z } from "zod";
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { comingSoonById, reservationActionSchema, reservationSchema, reservationPaid } from "./coming-soon";

export const createReservation = createServerFn({ method: "POST" }).inputValidator((input: unknown) => reservationSchema.parse(input)).handler(async ({ data }) => {
  const product = comingSoonById(data.productId);
  if (!product) throw new Error("Produto inválido.");
  const { currentBag } = await import("./bag.server");
  const bag = await currentBag();
  const db = bag.db;
  // A retry of the same form resumes the same private reservation and charge.
  const { data: existing, error: readError } = await db.from("reservations").select("*").eq("id", data.requestId).maybeSingle();
  if (readError) throw new Error("Não foi possível consultar sua reserva.");
  if (existing && existing.bag_id !== bag.id) throw new Error("Reserva indisponível para este acesso.");
  let row = existing;
  if (!row) {
    const { data: saved, error } = await db.from("reservations").insert({
      id: data.requestId, bag_id: bag.id, product_id: product.id, product_name: product.name, unit_price_cents: product.priceCents, quantity: data.quantity,
      customer_name: data.customerName, customer_phone: data.customerPhone.replace(/\D/g, ""), customer_email: data.customerEmail, customer_document: data.customerDocument,
      postal_code: data.postalCode, street: data.street, street_number: data.streetNumber, complement: data.complement || null, neighborhood: data.neighborhood, city: data.city, state: data.state, whatsapp_consent: data.whatsappConsent,
    }).select("*").single();
    if (error || !saved) { console.error("Reservation insert failed", error?.message); return { ok: false as const, error: "Não foi possível reservar agora. Tente novamente." }; }
    row = saved;
  }
  const { createPixForReservation } = await import("./mercadopago.server");
  const pix = row.mp_qr_code && row.mp_qr_base64 ? { qrCode: row.mp_qr_code, qrBase64: row.mp_qr_base64, expiresAt: new Date(Date.parse(row.created_at) + 24 * 3600000).toISOString() } : await createPixForReservation(db, { id: row.id, total_cents: row.unit_price_cents * row.quantity, product_name: row.product_name, customer_email: row.customer_email!, customer_name: row.customer_name, customer_document: row.customer_document! });
  if (!pix) return { ok: false as const, error: "Não consegui gerar o Pix agora. Tente novamente em instantes." };
  return { ok: true as const, reservationId: row.id, totalCents: row.unit_price_cents * row.quantity, ...pix };
});

export const getReservationStatus = createServerFn({ method: "POST" }).inputValidator((input: unknown) => z.object({ reservationId: z.string().uuid() }).parse(input)).handler(async ({ data }) => {
  const { currentBag } = await import("./bag.server");
  const bag = await currentBag();
  const { data: before, error } = await bag.db.from("reservations").select("id").eq("id", data.reservationId).eq("bag_id", bag.id).maybeSingle();
  if (error || !before) throw new Error("Reserva indisponível para este acesso.");
  const { checkReservationPayment } = await import("./mercadopago.server");
  await checkReservationPayment(bag.db, before.id);
  const { data: row } = await bag.db.from("reservations").select("paid_at, mp_payment_status").eq("id", before.id).eq("bag_id", bag.id).single();
  return { paid: !!row && reservationPaid(row) };
});

export const getReservations = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => z.object({ page: z.number().int().min(0).default(0) }).parse(input ?? {})).handler(async ({ context, data: input }) => {
  const { data: allowed, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (roleError || !allowed) throw new Error("Acesso exclusivo do lojista.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const rows = [];
  const start = input.page * 25;
  while (rows.length < 26) {
    const { data, error } = await supabaseAdmin.from("reservations").select("id,product_id,product_name,quantity,unit_price_cents,customer_name,customer_phone,customer_email,postal_code,street,street_number,complement,neighborhood,city,state,status,paid_at,mp_payment_status,shipping_cart_id,shipping_error,arrived_at,notified_at,whatsapp_consent,created_at").order("created_at", { ascending: false }).order("id", { ascending: false }).range(start + rows.length, start + 25);
    if (error) throw new Error("Não foi possível carregar as reservas.");
    if (!data?.length) break;
    rows.push(...data);
  }
  return { rows: rows.slice(0, 25), hasMore: rows.length > 25 };
});

export const actOnReservation = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => reservationActionSchema.parse(input)).handler(async ({ context, data }) => {
  const { data: allowed, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (roleError || !allowed) throw new Error("Acesso exclusivo do lojista.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: r, error: readError } = await supabaseAdmin.from("reservations").select("*").eq("id", data.reservationId).single();
  if (readError || !r) throw new Error("Reserva não encontrada.");
  if (data.action === "cancel") throw new Error("Reserva paga: a devolução precisa ser conferida no Mercado Pago antes de cancelar. Nenhum dinheiro foi devolvido.");
  if (!reservationPaid(r) || r.status === "cancelled") throw new Error("O Pix desta reserva ainda não está confirmado.");
  if (data.action === "create_label") {
    const { sendReservationToShippingCart } = await import("./melhor-envio.server");
    const result = await sendReservationToShippingCart(supabaseAdmin, r.id);
    if (!result.ok) throw new Error(result.error);
    return { ok: true };
  }
  if (data.action === "mark_notified" && (!r.arrived_at || !r.whatsapp_consent)) throw new Error("Confirme a chegada e a autorização do cliente antes de registrar o aviso.");
  const changes = data.action === "mark_arrived" ? { status: "ready", arrived_at: new Date().toISOString() } : { status: "notified", notified_at: new Date().toISOString() };
  const { data: changed, error } = await supabaseAdmin.from("reservations").update(changes).eq("id", r.id).eq("status", r.status).is("shipping_cart_id", null).select("id");
  if (error || !changed?.length) throw new Error("A reserva mudou. Atualize e tente novamente.");
  return { ok: true };
});

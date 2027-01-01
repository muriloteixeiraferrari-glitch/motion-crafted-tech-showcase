import { z } from "zod";
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { canUpdateReservationProgress, deleteReservationSchema, reservationActionSchema, reservationPaid } from "./coming-soon";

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

export const deleteReservation = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => deleteReservationSchema.parse(input)).handler(async ({ context, data }) => {
  const { data: allowed, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (roleError || !allowed) throw new Error("Acesso exclusivo do lojista.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: gone, error } = await supabaseAdmin.from("reservations").delete().eq("id", data.reservationId).select("id");
  if (error || !gone?.length) throw new Error("Não foi possível excluir a reserva. Atualize e tente novamente.");
  return { ok: true };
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
  if (!canUpdateReservationProgress(r, data.action)) throw new Error("Esta etapa não pode alterar o estado atual da reserva. Confira o envio no Melhor Envio.");
  if (data.action === "mark_notified" && (!r.arrived_at || !r.whatsapp_consent)) throw new Error("Confirme a chegada e a autorização do cliente antes de registrar o aviso.");
  const changes = data.action === "mark_arrived" ? { status: "ready", arrived_at: new Date().toISOString() } : { status: "notified", notified_at: new Date().toISOString() };
  const { data: changed, error } = await supabaseAdmin.from("reservations").update(changes).eq("id", r.id).eq("status", r.status).eq("mp_payment_status", "approved").not("paid_at", "is", null).is("shipping_cart_id", null).select("id");
  if (error || !changed?.length) throw new Error("A reserva mudou. Atualize e tente novamente.");
  return { ok: true };
});

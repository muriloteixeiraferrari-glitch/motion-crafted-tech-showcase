import { z } from "zod";
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { adminActionSchema, cancellationSchema, canRequestCancellation, operationChanges } from "./operations";
import { isPickupQuote } from "./checkout";

export const getStoreAccess = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  return !error && data === true;
});

export const getStoreOrders = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => z.object({ archived: z.boolean().optional() }).parse(input ?? {})).handler(async ({ context, data: input }) => {
  const { data: allowed, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (roleError || !allowed) throw new Error("Acesso exclusivo do lojista.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  let query = supabaseAdmin.from("orders").select("id, archived_at, order_code, customer_name, customer_phone, total_cents, status, created_at, paid_at, payment_reported_at, cancellation_requested_at, cancellation_reason, cancelled_at, refund_recorded_at, shipping_cart_id, shipping_cart_error, mp_payment_id, mp_payment_status, mp_error, shipping_submission_state, tracking_code, shipping_status, tracking_checked_at, tracking_error, delivery_quotes(street, street_number, complement, neighborhood, city, state, postal_code, shipping_carrier, shipping_service), order_items(product_name, quantity), order_events(kind, created_at)").order("created_at", { ascending: false }).limit(100);
  query = input.archived ? query.not("archived_at", "is", null) : query.is("archived_at", null);
  const { data, error } = await query;
  if (error) throw new Error("Não foi possível carregar os pedidos.");
  return data;
});

export const actOnOrder = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input: unknown) => adminActionSchema.parse(input)).handler(async ({ context, data }) => {
  const { data: allowed, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (roleError || !allowed) throw new Error("Acesso exclusivo do lojista.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: order, error } = await supabaseAdmin.from("orders").select("*, delivery_quotes(shipping_service_id)").eq("id", data.orderId).single();
  if (error || !order) throw new Error("Pedido não encontrado.");
  if (data.action === "retry_shipping" && isPickupQuote(order.delivery_quotes)) throw new Error("Este pedido é de retirada pessoal, sem transportadora.");
  if (data.action === "retry_shipping" && !["idle", "failed"].includes(order.shipping_submission_state)) throw new Error("A tentativa anterior está em andamento ou teve resultado incerto. Confira o carrinho do Melhor Envio; o reenvio está bloqueado para evitar duplicação.");
  const mpRefund = data.action === "record_refund" && !!order.mp_payment_id && order.mp_payment_status === "approved";
  const changes = operationChanges(order, data.action, new Date().toISOString(), context.userId);
  if (data.action === "delete") {
    for (const table of ["order_events", "order_items"] as const) {
      const { error: childError } = await supabaseAdmin.from(table).delete().eq("order_id", order.id);
      if (childError) throw new Error("Não foi possível apagar o pedido.");
    }
    const { data: gone, error: deleteError } = await supabaseAdmin.from("orders").delete().eq("id", order.id).not("archived_at", "is", null).select("id");
    if (deleteError || !gone?.length) throw new Error("Não foi possível apagar o pedido.");
    return { ok: true };
  }
  if (mpRefund && order.mp_payment_id) {
    const { refundOrder } = await import("./mercadopago.server");
    try { await refundOrder(supabaseAdmin, { id: order.id, mp_payment_id: order.mp_payment_id }); }
    catch { throw new Error("O Mercado Pago não fez a devolução. Confira o saldo e a situação do pagamento no Mercado Pago e tente novamente."); }
    return { ok: true };
  }
  if (changes) {
    let update = supabaseAdmin.from("orders").update(changes).eq("id", order.id).eq("status", order.status);
    update = order.cancellation_requested_at ? update.eq("cancellation_requested_at", order.cancellation_requested_at) : update.is("cancellation_requested_at", null);
    update = order.refund_recorded_at ? update.eq("refund_recorded_at", order.refund_recorded_at) : update.is("refund_recorded_at", null);
    update = order.archived_at ? update.eq("archived_at", order.archived_at) : update.is("archived_at", null);
    const { data: changed, error: writeError } = await update.select("id");
    if (writeError || !changed?.length) throw new Error("O pedido mudou. Atualize antes de tentar novamente.");
  }
  if (data.action === "confirm_payment" || data.action === "retry_shipping") {
    if (data.action === "confirm_payment") {
      const { notifyMerchantSale } = await import('./merchant-sales.server');
      await notifyMerchantSale(supabaseAdmin, order.id).catch(error => console.error('Aviso de venda não concluído', error));
      const { sendPurchaseThanks } = await import('./whatsapp.server');
      await sendPurchaseThanks(supabaseAdmin, order.id).catch(error => console.error('Agradecimento pendente para recuperação', error));
    }
    const { sendOrderToShippingCart } = await import("./melhor-envio.server");
    await sendOrderToShippingCart(supabaseAdmin, order.id);
  }
  return { ok: true };
});

export const requestCancellation = createServerFn({ method: "POST" }).inputValidator((input: unknown) => cancellationSchema.parse(input)).handler(async ({ data }) => {
  const { currentBag } = await import("./bag.server");
  const bag = await currentBag();
  const { buyerUserId } = await import("./account.server");
  const userId = await buyerUserId(bag.db);
  const { data: order, error } = await bag.db.from("orders").select("id, bag_id, user_id, status, cancellation_requested_at, cancelled_at").eq("id", data.orderId).maybeSingle();
  if (error || !order || !(order.bag_id === bag.id || (userId && order.user_id === userId))) throw new Error("Pedido não encontrado para este acesso.");
  if (!canRequestCancellation(order)) throw new Error("Este pedido já tem cancelamento solicitado ou concluído.");
  const { data: updated, error: writeError } = await bag.db.from("orders").update({ cancellation_requested_at: new Date().toISOString(), cancellation_reason: data.reason }).eq("id", order.id).is("cancellation_requested_at", null).is("cancelled_at", null).select("id");
  if (writeError || !updated?.length) throw new Error("Não foi possível solicitar o cancelamento. Atualize e tente novamente.");
  return { ok: true };
});

export const syncStoreTracking = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: allowed, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (error || !allowed) throw new Error("Acesso exclusivo do lojista.");
  const { syncTracking } = await import("./tracking.server");
  return syncTracking();
});
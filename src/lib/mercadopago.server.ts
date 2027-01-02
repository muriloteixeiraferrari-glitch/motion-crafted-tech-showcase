import type { SupabaseClient } from "@supabase/supabase-js";
import { getRequestHeader } from "@tanstack/react-start/server";
import type { Database } from "@/integrations/supabase/types";
import { mercadoPagoApi, storeOrigin } from "./providers.server";
import { isReversal, paymentSettlesOrder, type MpPayment } from "./mercadopago";

const PROJECT = "ed2591b8-2022-4cb6-9586-f30b6ba58c47";
type Db = SupabaseClient<Database>;

export class MercadoPagoError extends Error {}

async function mercadopago(path: string, init: { method?: string; body?: unknown; idempotencyKey?: string } = {}) {
  const api = mercadoPagoApi();
  if (!api) throw new MercadoPagoError("Mercado Pago não está conectado.");
  const response = await fetch(`${api.baseUrl}/${path}`, {
    method: init.method ?? "GET",
    signal: AbortSignal.timeout(10000),
    headers: {
      ...api.headers, "Content-Type": "application/json",
      ...(init.idempotencyKey ? { "X-Idempotency-Key": init.idempotencyKey } : {}),
    },
    ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  });
  const text = await response.text();
  if (!response.ok) {
    console.error(`Mercado Pago ${path} failed [${response.status}]: ${text.slice(0, 500)}`);
    throw new MercadoPagoError(`Mercado Pago [${response.status}]: ${text.slice(0, 300)}`);
  }
  return JSON.parse(text) as unknown;
}

async function notificationUrl(db: Db, reference: string): Promise<string> {
  // A private capability binds the callback to a reference selected by this server.
  const { error } = await db.from("payment_notification_keys").upsert({ reference }, { onConflict: "reference", ignoreDuplicates: true });
  if (error) throw new MercadoPagoError("Não foi possível preparar a confirmação do pagamento.");
  const { data, error: readError } = await db.from("payment_notification_keys").select("token").eq("reference", reference).single();
  if (readError || !data) throw new MercadoPagoError("Não foi possível preparar a confirmação do pagamento.");
  const own = storeOrigin();
  if (own) return `${own}/api/public/mercadopago-webhook?token=${encodeURIComponent(data.token)}`;
  const host = getRequestHeader("host") ?? "";
  const preview = host.includes("id-preview--") || host.startsWith("localhost") || host.includes("-dev.lovable.app");
  return `https://project--${PROJECT}${preview ? "-dev" : ""}.lovable.app/api/public/mercadopago-webhook?token=${encodeURIComponent(data.token)}`;
}

const STORE_HOSTS = ["unnixa.com.br", "www.unnixa.com.br", "motion-crafted-tech-showcase.lovable.app"];

/** Where Mercado Pago sends the buyer back: the browser's origin only when it is the store's own https host. */
export function returnOrigin(origin: string | undefined): string {
  try {
    const url = new URL(origin ?? "");
    if (url.protocol === "https:" && (STORE_HOSTS.includes(url.hostname) || url.origin === storeOrigin())) return url.origin;
  } catch { /* fall through */ }
  return "https://unnixa.com.br";
}

/** Checkout Pro preference for card payments (credit and debit). Charges nothing until the buyer pays. */
export async function createCardCheckout(order: { id: string; order_code: string; total_cents: number; customer_email: string | null }, origin: string | undefined): Promise<string> {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const back = `${returnOrigin(origin)}/?pagamento_pedido=${encodeURIComponent(order.order_code)}`;
  const preference = (await mercadopago("checkout/preferences", {
    method: "POST",
    body: {
      items: [{ id: order.order_code, title: `Unnixa pedido ${order.order_code}`, quantity: 1, unit_price: order.total_cents / 100, currency_id: "BRL" }],
      external_reference: order.id,
      notification_url: await notificationUrl(db, order.id),
      back_urls: { success: back, pending: back, failure: back },
      auto_return: "approved",
      statement_descriptor: "UNNIXA",
      ...(order.customer_email ? { payer: { email: order.customer_email } } : {}),
      payment_methods: { excluded_payment_types: [{ id: "ticket" }, { id: "atm" }], installments: 12 },
    },
  })) as { init_point?: string };
  if (!preference.init_point) throw new MercadoPagoError("Checkout sem link");
  return preference.init_point;
}

type PixResult = { qrCode: string; qrBase64: string; expiresAt: string } | null;

/** Creates the order's Pix in Mercado Pago once; never throws — on failure the static Pix stays available. */
export async function createPixForOrder(db: Db, order: { id: string; order_code: string; total_cents: number; customer_email: string; customer_name: string; customer_document: string | null }): Promise<PixResult> {
  try {
    const expires = new Date(Date.now() + 24 * 3600 * 1000);
    const [first, ...rest] = order.customer_name.trim().split(/\s+/);
    const payment = (await mercadopago("v1/payments", {
      method: "POST",
      idempotencyKey: `pix-${order.id}-1`,
      body: {
        transaction_amount: order.total_cents / 100,
        payment_method_id: "pix",
        description: `Unnixa pedido ${order.order_code}`,
        external_reference: order.id,
        notification_url: await notificationUrl(db, order.id),
        date_of_expiration: expires.toISOString().replace("Z", "-00:00").replace(/\.\d+-/, ".000-"),
        payer: { email: order.customer_email, first_name: first ?? "", last_name: rest.join(" "), ...(order.customer_document ? { identification: { type: "CPF", number: order.customer_document } } : {}) },
      },
    })) as MpPayment & { point_of_interaction?: { transaction_data?: { qr_code?: string; qr_code_base64?: string } } };
    const data = payment.point_of_interaction?.transaction_data;
    if (!data?.qr_code || !data.qr_code_base64) throw new MercadoPagoError("Pix sem QR Code");
    await db.from("orders").update({ mp_payment_id: String(payment.id), mp_payment_status: payment.status ?? null, mp_qr_code: data.qr_code, mp_qr_base64: data.qr_code_base64, mp_expires_at: expires.toISOString(), mp_error: null }).eq("id", order.id);
    return { qrCode: data.qr_code, qrBase64: data.qr_code_base64, expiresAt: expires.toISOString() };
  } catch (error) {
    await db.from("orders").update({ mp_error: (error instanceof Error ? error.message : "Falha no Mercado Pago").slice(0, 500) }).eq("id", order.id);
    return null;
  }
}

/** Confirms or reverses an order from the payment Mercado Pago reports. Safe to call repeatedly. */
export async function confirmPayment(db: Db, paymentId: string): Promise<"paid" | "ignored" | "reversed"> {
  const payment = (await mercadopago(`v1/payments/${paymentId}`)) as MpPayment;
  return applyPayment(db, payment);
}

async function applyPayment(db: Db, payment: MpPayment): Promise<"paid" | "ignored" | "reversed"> {
  if (payment.external_reference?.startsWith("res-")) return applyReservationPayment(db, payment);
  const orderId = payment.external_reference;
  if (!orderId || !/^[0-9a-f-]{36}$/.test(orderId)) return "ignored";
  const { data: order, error } = await db.from("orders").select("id, bag_id, total_cents, status, mp_payment_id, refund_recorded_at").eq("id", orderId).maybeSingle();
  if (error) throw error;
  if (!order) return "ignored";
  const id = String(payment.id);
  if (isReversal(payment.status)) {
    if (order.mp_payment_id !== id) return "ignored";
    await db.from("orders").update({ mp_payment_status: payment.status ?? null, refund_recorded_at: order.refund_recorded_at ?? new Date().toISOString() }).eq("id", order.id);
    return "reversed";
  }
  if (order.mp_payment_id === id && payment.status) await db.from("orders").update({ mp_payment_status: payment.status }).eq("id", order.id);
  if (!paymentSettlesOrder(payment, order)) return "ignored";
  const { data: changed, error: writeError } = await db.from("orders")
    .update({ status: "paid", paid_at: new Date().toISOString(), mp_payment_id: id, mp_payment_status: "approved" })
    .eq("id", order.id).in("status", ["awaiting_payment", "payment_reported"]).is("cancelled_at", null).select("id");
  if (writeError) throw writeError;
  if (changed?.length) {
    const { notifyMerchantSale } = await import('./merchant-sales.server');
    await notifyMerchantSale(db, order.id).catch(error => console.error('Aviso de venda não concluído', error));
    const { sendPurchaseThanks } = await import('./whatsapp.server');
    await sendPurchaseThanks(db, order.id).catch(error => console.error('Agradecimento pendente para recuperação', error));
    if (order.bag_id) {
      const { error: reminderError } = await db.from("shopping_bags").update({ whatsapp_reminder_at: null }).eq("id", order.bag_id);
      if (reminderError) throw reminderError;
    }
    const { sendOrderToShippingCart } = await import("./melhor-envio.server");
    await sendOrderToShippingCart(db, order.id);
  }
  return "paid";
}

/** Return path: looks up the order's payments by reference, for buyers who never trigger a notification. */
export async function checkOrderPayment(db: Db, orderId: string): Promise<void> {
  const result = (await mercadopago(`v1/payments/search?external_reference=${orderId}&sort=date_created&criteria=desc`)) as { results?: MpPayment[] };
  for (const payment of result.results ?? []) {
    if ((await applyPayment(db, payment)) === "paid") return;
  }
}

/** Refunds the full approved payment (Pix or card) of a cancelled order. */
export async function refundOrder(db: Db, order: { id: string; mp_payment_id: string }): Promise<void> {
  const refund = (await mercadopago(`v1/payments/${order.mp_payment_id}/refunds`, { method: "POST", body: {}, idempotencyKey: `refund-${order.id}-1` })) as { id?: number | string };
  await db.from("orders").update({ mp_refund_id: refund.id ? String(refund.id) : null, mp_payment_status: "refunded", refund_recorded_at: new Date().toISOString() }).eq("id", order.id);
}

/** Scheduled safety net for lost notifications. */
export async function reconcilePendingPayments(db: Db): Promise<number> {
  const { data } = await db.from("orders").select("id").in("status", ["awaiting_payment", "payment_reported"]).is("cancelled_at", null).gt("created_at", new Date(Date.now() - 3 * 86400000).toISOString()).limit(50);
  for (const row of data ?? []) await checkOrderPayment(db, row.id).catch(() => undefined);
  return data?.length ?? 0;
}

/** Reservation Pix: external_reference "res-<id>", idempotency key res-pix-<id>-1; paid only by an approved BRL payment of the exact total. */
export async function createPixForReservation(db: Db, r: { id: string; total_cents: number; product_name: string; customer_email: string; customer_name: string; customer_document: string }): Promise<PixResult> {
  try {
    const expires = new Date(Date.now() + 24 * 3600 * 1000);
    const [first, ...rest] = r.customer_name.trim().split(/\s+/);
    const payment = (await mercadopago("v1/payments", { method: "POST", idempotencyKey: `res-pix-${r.id}-1`, body: {
      transaction_amount: r.total_cents / 100, payment_method_id: "pix", description: `Unnixa reserva ${r.product_name}`,
      external_reference: `res-${r.id}`, notification_url: await notificationUrl(db, `res-${r.id}`),
      date_of_expiration: expires.toISOString().replace("Z", "-00:00").replace(/\.\d+-/, ".000-"),
      payer: { email: r.customer_email, first_name: first ?? "", last_name: rest.join(" "), identification: { type: "CPF", number: r.customer_document } },
    } })) as MpPayment & { point_of_interaction?: { transaction_data?: { qr_code?: string; qr_code_base64?: string } } };
    const data = payment.point_of_interaction?.transaction_data;
    if (!data?.qr_code || !data.qr_code_base64) throw new MercadoPagoError("Pix sem QR Code");
    await db.from("reservations").update({ mp_payment_id: String(payment.id), mp_payment_status: payment.status ?? null, mp_qr_code: data.qr_code, mp_qr_base64: data.qr_code_base64, mp_error: null }).eq("id", r.id);
    return { qrCode: data.qr_code, qrBase64: data.qr_code_base64, expiresAt: expires.toISOString() };
  } catch (error) {
    await db.from("reservations").update({ mp_error: (error instanceof Error ? error.message : "Falha no Mercado Pago").slice(0, 500) }).eq("id", r.id);
    return null;
  }
}

async function applyReservationPayment(db: Db, payment: MpPayment): Promise<"paid" | "ignored" | "reversed"> {
  const id = payment.external_reference!.slice(4);
  if (!/^[0-9a-f-]{36}$/.test(id)) return "ignored";
  const { data: r } = await db.from("reservations").select("id, unit_price_cents, quantity, status, mp_payment_id").eq("id", id).maybeSingle();
  if (!r) return "ignored";
  if (isReversal(payment.status)) {
    if (r.mp_payment_id === String(payment.id)) await db.from("reservations").update({ mp_payment_status: payment.status ?? null }).eq("id", id);
    return "reversed";
  }
  if (!paymentSettlesOrder(payment, { id: `res-${r.id}`, total_cents: r.unit_price_cents * r.quantity })) return "ignored";
  const { data: changed, error: writeError } = await db.from("reservations").update({ status: "reserved", paid_at: new Date().toISOString(), mp_payment_id: String(payment.id), mp_payment_status: "approved" }).eq("id", id).eq("status", "awaiting_payment").select('id');
  if (writeError) throw writeError;
  if (changed?.length) {
    const { notifyMerchantSale } = await import('./merchant-sales.server');
    await notifyMerchantSale(db, id, 'reservation').catch(error => console.error('Aviso de reserva não concluído', error));
  }
  return "paid";
}

export async function checkReservationPayment(db: Db, id: string): Promise<void> {
  const result = (await mercadopago(`v1/payments/search?external_reference=res-${id}&sort=date_created&criteria=desc`)) as { results?: MpPayment[] };
  for (const payment of result.results ?? []) if ((await applyReservationPayment(db, payment)) === "paid") return;
}

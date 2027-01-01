import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { shippingPackages, ORIGIN_POSTAL_CODE, carrierOptions as carrierOptionsFrom } from "./shipping";
import { canShipReservation } from "./coming-soon";
import { canSubmitShipping } from "./operations";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/udc_melhor_envio";

type MeResponse = {
  name?: string; email?: string; document?: string;
  phone?: { phone?: string };
  address?: { postal_code?: string; address?: string; number?: string; complement?: string | null; district?: string; city?: { city?: string; state?: { state_abbr?: string } } };
};

class ShippingResponseError extends Error {}

export async function callMelhorEnvio(path: string, init: { method: string; body?: unknown }) {
  const key = process.env["UDC_MELHOR_ENVIO_API_KEY"];
  const lovableKey = process.env["LOVABLE_API_KEY"];
  if (!key || !lovableKey) throw new Error("Melhor Envio não está conectado.");
  const response = await fetch(`${GATEWAY_URL}${path}`, {
    method: init.method,
    signal: AbortSignal.timeout(8000),
    headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": key, "Content-Type": "application/json", Accept: "application/json", "User-Agent": "Unnixa (muriloteixeiraferrari@gmail.com)" },
    ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  });
  const text = await response.text();
  if (!response.ok) throw new ShippingResponseError(`Melhor Envio [${response.status}]: ${text.slice(0, 500)}`);
  return JSON.parse(text) as unknown;
}

/**
 * Puts a confirmed paid order into the store's Melhor Envio cart with sender data read from the
 * linked account, so the owner only pays and prints. Never throws: failures are saved on the order.
 */
export async function sendOrderToShippingCart(db: SupabaseClient<Database>, orderId: string): Promise<void> {
  let claimed = false;
  let submitting = false;
  try {
    const { data: order, error } = await db.from("orders")
      .select("order_code, status, cancellation_requested_at, cancelled_at, customer_name, customer_phone, customer_document, shipping_cart_id, shipping_submission_state, delivery_quotes(postal_code, street, street_number, complement, neighborhood, city, state, shipping_service_id), order_items(product_id, product_name, quantity, unit_price_cents)")
      .eq("id", orderId).single();
    if (error || !order) throw new Error("Pedido não encontrado");
    if (!canSubmitShipping(order)) return;
    const { data: claim, error: claimError } = await db.from("orders").update({ shipping_submission_state: "sending" }).eq("id", orderId).is("shipping_cart_id", null).is("cancellation_requested_at", null).is("cancelled_at", null).eq("status", "paid").in("shipping_submission_state", ["idle", "failed"]).select("id");
    if (claimError) throw new Error("Não foi possível reservar o envio.");
    if (!claim?.length) return;
    claimed = true;
    const quote = order.delivery_quotes;
    if (!quote?.shipping_service_id) throw new Error("Pedido sem transportadora escolhida");
    if (!order.customer_document) throw new Error("Pedido sem CPF do cliente");

    const me = (await callMelhorEnvio("/api/v2/me", { method: "GET" })) as MeResponse;
    const from = me.address;
    if (!from || !me.document) throw new Error("Conta do Melhor Envio sem endereço ou CPF do remetente");

    const items = order.order_items;
    const volumes = items.flatMap((item) => {
      const pack = shippingPackages[item.product_id];
      if (!pack) throw new Error(`Medidas não cadastradas para ${item.product_id}`);
      return Array.from({ length: item.quantity }, () => ({ height: pack.height, width: pack.width, length: pack.length, weight: pack.weight }));
    });
    const insurance = items.reduce((sum, item) => sum + item.unit_price_cents * item.quantity, 0) / 100;

    submitting = true;
    const cart = (await callMelhorEnvio("/api/v2/me/cart", {
      method: "POST",
      body: {
        service: Number(quote.shipping_service_id),
        from: {
          name: me.name ?? "Unnixa", phone: me.phone?.phone ?? "", email: me.email ?? "", document: me.document,
          address: from.address ?? "", number: from.number ?? "", complement: from.complement ?? "", district: from.district ?? "",
          city: from.city?.city ?? "", state_abbr: from.city?.state?.state_abbr ?? "", country_id: "BR", postal_code: from.postal_code ?? "",
        },
        to: {
          name: order.customer_name, phone: order.customer_phone.replace(/\D/g, ""), document: order.customer_document,
          address: quote.street, number: quote.street_number, complement: quote.complement ?? "", district: quote.neighborhood,
          city: quote.city, state_abbr: quote.state, country_id: "BR", postal_code: quote.postal_code.replace(/\D/g, ""),
        },
        products: items.map((item) => ({ name: item.product_name, quantity: item.quantity, unitary_value: item.unit_price_cents / 100 })),
        volumes,
        options: { insurance_value: insurance, receipt: false, own_hand: false, reverse: false, non_commercial: true, tags: [{ tag: order.order_code }] },
      },
    })) as { id?: string };
    if (!cart.id) throw new Error("Melhor Envio não devolveu o código do envio");
    const { error: saveError } = await db.from("orders").update({ shipping_cart_id: cart.id, shipping_cart_error: null, shipping_submission_state: "accepted" }).eq("id", orderId);
    if (saveError) throw new Error("Melhor Envio aceitou, mas não foi possível salvar o código. Confira o carrinho antes de qualquer nova tentativa.");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    console.error("Melhor Envio cart failed", orderId, message);
    if (claimed) {
      const uncertain = submitting && !(error instanceof ShippingResponseError);
      const { error: saveError } = await db.from("orders").update({ shipping_submission_state: uncertain ? "unknown" : "failed", shipping_cart_error: `${uncertain ? "Resultado incerto: confira o carrinho do Melhor Envio; não vamos reenviar automaticamente. " : ""}${message}`.slice(0, 1000) }).eq("id", orderId);
      if (saveError) console.error("Shipping failure storage failed", orderId, saveError);
    }
  }
}

/** Puts an arrived reservation into the Melhor Envio cart using the cheapest real quote. Claims first; never retries an unknown outcome. */
export async function sendReservationToShippingCart(db: SupabaseClient<Database>, id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const { data: r } = await db.from("reservations").select("*").eq("id", id).maybeSingle();
  if (!r) return { ok: false, error: "Reserva não encontrada." };
  if (r.shipping_cart_id || r.status === "label_sending") return { ok: false, error: "Esta reserva já foi enviada ao Melhor Envio. Confira o carrinho de lá." };
  if (!canShipReservation(r)) return { ok: false, error: "Confirme o pagamento e a chegada antes de preparar o envio." };
  const pack = shippingPackages[r.product_id];
  if (!pack) return { ok: false, error: "Ainda faltam o peso e as medidas do pacote deste produto. Me passe esses dados no chat para liberar a etiqueta." };
  if (!r.customer_document) return { ok: false, error: "Reserva sem CPF do cliente." };
  const { data: claim } = await db.from("reservations").update({ status: "label_sending" }).eq("id", id).is("shipping_cart_id", null).in("status", ["ready", "notified", "label_failed"]).select("id");
  if (!claim?.length) return { ok: false, error: "A reserva mudou. Atualize a página." };
  let submitting = false;
  try {
    const volumes = Array.from({ length: r.quantity }, () => ({ ...pack }));
    const quotes = carrierOptionsFrom(await callMelhorEnvio("/api/v2/me/shipment/calculate", { method: "POST", body: { from: { postal_code: ORIGIN_POSTAL_CODE }, to: { postal_code: r.postal_code.replace(/\D/g, "") }, products: [{ id: r.product_id, ...pack, insurance_value: r.unit_price_cents / 100, quantity: r.quantity }], options: { receipt: false, own_hand: false } } }));
    const service = quotes[0];
    if (!service) throw new ShippingResponseError("Nenhuma transportadora disponível para este CEP.");
    const me = (await callMelhorEnvio("/api/v2/me", { method: "GET" })) as MeResponse;
    const from = me.address;
    if (!from || !me.document) throw new ShippingResponseError("Conta do Melhor Envio sem endereço ou CPF do remetente");
    submitting = true;
    const cart = (await callMelhorEnvio("/api/v2/me/cart", { method: "POST", body: {
      service: Number(service.serviceId),
      from: { name: me.name ?? "Unnixa", phone: me.phone?.phone ?? "", email: me.email ?? "", document: me.document, address: from.address ?? "", number: from.number ?? "", complement: from.complement ?? "", district: from.district ?? "", city: from.city?.city ?? "", state_abbr: from.city?.state?.state_abbr ?? "", country_id: "BR", postal_code: from.postal_code ?? "" },
      to: { name: r.customer_name, phone: r.customer_phone, email: r.customer_email ?? "", document: r.customer_document, address: r.street, number: r.street_number, complement: r.complement ?? "", district: r.neighborhood, city: r.city, state_abbr: r.state, country_id: "BR", postal_code: r.postal_code.replace(/\D/g, "") },
      products: [{ name: r.product_name, quantity: r.quantity, unitary_value: r.unit_price_cents / 100 }], volumes,
      options: { insurance_value: (r.unit_price_cents * r.quantity) / 100, receipt: false, own_hand: false, reverse: false, non_commercial: true, tags: [{ tag: `RES-${r.id.slice(0, 8)}` }] },
    } })) as { id?: string };
    if (!cart.id) throw new Error("Melhor Envio não devolveu o código do envio");
    const { error: saveError } = await db.from("reservations").update({ shipping_cart_id: cart.id, shipping_error: null, status: "label_created" }).eq("id", id);
    if (saveError) throw new Error("Envio aceito mas não salvo: confira o carrinho antes de repetir.");
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    const uncertain = submitting && !(error instanceof ShippingResponseError);
    await db.from("reservations").update({ status: uncertain ? "label_unknown" : "label_failed", shipping_error: message.slice(0, 1000) }).eq("id", id);
    return { ok: false, error: uncertain ? "Resultado incerto: confira o carrinho do Melhor Envio antes de tentar de novo." : `O Melhor Envio recusou: ${message.slice(0, 200)}` };
  }
}

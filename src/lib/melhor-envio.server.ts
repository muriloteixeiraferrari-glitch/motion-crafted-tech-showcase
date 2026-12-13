import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { shippingPackages } from "./shipping";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/udc_melhor_envio";

type MeResponse = {
  name?: string; email?: string; document?: string;
  phone?: { phone?: string };
  address?: { postal_code?: string; address?: string; number?: string; complement?: string | null; district?: string; city?: { city?: string; state?: { state_abbr?: string } } };
};

async function call(path: string, init: { method: string; body?: unknown }) {
  const key = process.env["UDC_MELHOR_ENVIO_API_KEY"];
  const lovableKey = process.env["LOVABLE_API_KEY"];
  if (!key || !lovableKey) throw new Error("Melhor Envio não está conectado.");
  const response = await fetch(`${GATEWAY_URL}${path}`, {
    method: init.method,
    headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": key, "Content-Type": "application/json", Accept: "application/json", "User-Agent": "Unnixa (muriloteixeiraferrari@gmail.com)" },
    ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`Melhor Envio [${response.status}]: ${text.slice(0, 500)}`);
  return JSON.parse(text) as unknown;
}

/**
 * Puts a reported order into the store's Melhor Envio cart with sender data read from the
 * linked account, so the owner only pays and prints. Never throws: failures are saved on the order.
 */
export async function sendOrderToShippingCart(db: SupabaseClient<Database>, orderId: string): Promise<void> {
  try {
    const { data: order, error } = await db.from("orders")
      .select("order_code, customer_name, customer_phone, customer_document, shipping_cart_id, delivery_quotes(postal_code, street, street_number, complement, neighborhood, city, state, shipping_service_id), order_items(product_id, product_name, quantity, unit_price_cents)")
      .eq("id", orderId).single();
    if (error || !order) throw new Error("Pedido não encontrado");
    if (order.shipping_cart_id) return;
    const quote = order.delivery_quotes;
    if (!quote?.shipping_service_id) throw new Error("Pedido sem transportadora escolhida");
    if (!order.customer_document) throw new Error("Pedido sem CPF do cliente");

    const me = (await call("/api/v2/me", { method: "GET" })) as MeResponse;
    const from = me.address;
    if (!from || !me.document) throw new Error("Conta do Melhor Envio sem endereço ou CPF do remetente");

    const items = order.order_items;
    const volumes = items.flatMap((item) => {
      const pack = shippingPackages[item.product_id];
      if (!pack) throw new Error(`Medidas não cadastradas para ${item.product_id}`);
      return Array.from({ length: item.quantity }, () => ({ height: pack.height, width: pack.width, length: pack.length, weight: pack.weight }));
    });
    const insurance = items.reduce((sum, item) => sum + item.unit_price_cents * item.quantity, 0) / 100;

    const cart = (await call("/api/v2/me/cart", {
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
    await db.from("orders").update({ shipping_cart_id: cart.id, shipping_cart_error: null }).eq("id", orderId);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    console.error("Melhor Envio cart failed", orderId, message);
    await db.from("orders").update({ shipping_cart_error: message.slice(0, 1000) }).eq("id", orderId);
  }
}

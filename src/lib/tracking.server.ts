import { parseTracking } from "./operations";

export async function syncTracking() {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const { data: orders, error } = await db.from("orders").select("id, shipping_cart_id, shipping_status").not("shipping_cart_id", "is", null).is("cancelled_at", null).or("shipping_status.is.null,shipping_status.neq.delivered").order("tracking_checked_at", { ascending: true, nullsFirst: true }).limit(50);
  if (error) throw new Error("Não foi possível consultar os envios pendentes.");
  if (!orders.length) return { checked: 0 };
  const key = process.env["UDC_MELHOR_ENVIO_API_KEY"], lovableKey = process.env["LOVABLE_API_KEY"];
  if (!key || !lovableKey) throw new Error("Melhor Envio não está conectado.");
  const now = new Date().toISOString();
  try {
    const response = await fetch("https://connector-gateway.lovable.dev/udc_melhor_envio/api/v2/me/shipment/tracking", {
      method: "POST", signal: AbortSignal.timeout(2500),
      headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": key, "Content-Type": "application/json", "User-Agent": "Unnixa (muriloteixeiraferrari@gmail.com)" },
      body: JSON.stringify({ orders: orders.map((o) => o.shipping_cart_id) }),
    });
    if (!response.ok) { const body = await response.text(); console.error("Tracking provider error", response.status, body); throw new Error(`Melhor Envio indisponível (${response.status}).`); }
    const rows = parseTracking(await response.json());
    for (const order of orders) {
      const row = rows.find((r) => r.id === order.shipping_cart_id);
      const { error: writeError } = await db.from("orders").update({ tracking_checked_at: now, tracking_error: row ? null : "A etiqueta ainda não retornou informações de rastreio.", ...(row ? { shipping_status: row.status, ...(row.tracking ? { tracking_code: row.tracking } : {}) } : {}) }).eq("id", order.id);
      if (writeError) throw new Error("Falha ao salvar acompanhamento.");
    }
    return { checked: orders.length };
  } catch (failure) {
    const message = failure instanceof Error ? failure.message : "Não foi possível atualizar o rastreio.";
    const { error: writeError } = await db.from("orders").update({ tracking_checked_at: now, tracking_error: message }).in("id", orders.map((o) => o.id));
    if (writeError) console.error("Tracking error storage failed", writeError);
    throw failure;
  }
}
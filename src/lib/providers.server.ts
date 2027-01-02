/**
 * How server code reaches Mercado Pago. With the store's own token the call goes straight to the provider;
 * otherwise it goes through the Lovable connector gateway. Returns null when neither is configured.
 */
export function mercadoPagoApi(): { baseUrl: string; headers: Record<string, string> } | null {
  const token = process.env["MERCADOPAGO_ACCESS_TOKEN"];
  if (token) return { baseUrl: "https://api.mercadopago.com", headers: { Authorization: `Bearer ${token}` } };
  const key = process.env["MERCADOPAGO_CONNECTION_KEY"], lovableKey = process.env["LOVABLE_API_KEY"];
  if (!key || !lovableKey) return null;
  return { baseUrl: "https://connector-gateway.lovable.dev/mercadopago", headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": key } };
}

/** The store's own https origin outside Lovable (for example the Cloudflare address), from server configuration only. */
export function storeOrigin(): string | null {
  const value = process.env["STORE_ORIGIN"];
  if (!value) return null;
  const url = new URL(value);
  if (url.protocol !== "https:") throw new Error("STORE_ORIGIN precisa usar https.");
  return url.origin;
}

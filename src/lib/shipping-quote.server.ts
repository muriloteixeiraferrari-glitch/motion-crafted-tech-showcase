import { productById } from "./catalog";
import type { BagItem } from "./bag";
import { callMelhorEnvio } from "./melhor-envio.server";
import { carrierOptions, ORIGIN_POSTAL_CODE, shippingPackages } from "./shipping";

export type CarrierQuotes = { ok: true; options: ReturnType<typeof carrierOptions> } | { ok: false; error: string };

/** Live Melhor Envio prices for these items and CEP. Stores nothing. */
export async function quoteCarriers(items: BagItem[], postalCode: string): Promise<CarrierQuotes> {
  // Colors of one product share the same package, so they are quoted together.
  const units = new Map<string, number>();
  for (const item of items) units.set(item.productId, (units.get(item.productId) ?? 0) + item.quantity);
  const products: Array<Record<string, string | number>> = [];
  for (const [productId, quantity] of units) {
    const product = productById(productId);
    const measurements = shippingPackages[productId];
    if (!product || !measurements) return { ok: false, error: "As medidas de envio de um produto da sacola ainda não foram cadastradas. Escolha retirada pessoal ou fale com a loja." };
    products.push({ id: product.id, ...measurements, insurance_value: product.priceCents / 100, quantity });
  }
  let options: ReturnType<typeof carrierOptions>;
  try {
    options = carrierOptions(await callMelhorEnvio("/api/v2/me/shipment/calculate", {
      method: "POST",
      body: { from: { postal_code: ORIGIN_POSTAL_CODE }, to: { postal_code: postalCode.replace(/\D/g, "") }, products, options: { receipt: false, own_hand: false } },
    }));
  } catch (error) {
    console.error("Melhor Envio quote failed", error instanceof Error ? error.message : "unknown");
    return { ok: false, error: "Não foi possível consultar o Melhor Envio agora. Tente novamente ou fale com a loja." };
  }
  return options.length ? { ok: true, options } : { ok: false, error: "Nenhuma transportadora disponível para este CEP e pacote. Fale com a loja." };
}

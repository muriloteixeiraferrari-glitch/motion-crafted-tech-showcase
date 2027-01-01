import { afterEach, describe, expect, it, vi } from "vitest";
import { suggestionsFor } from "@/lib/suggestions";
import { allProducts } from "@/lib/catalog";
import { deliveryQuoteSchema, postalCodeEstimateSchema } from "@/lib/checkout";
import { quoteCarriers } from "@/lib/shipping-quote.server";

function provider(response: () => Response) {
  vi.stubEnv("UDC_MELHOR_ENVIO_API_KEY", "k");
  vi.stubEnv("LOVABLE_API_KEY", "k");
  const mock = vi.fn(async (_url: string, _init: RequestInit) => response());
  vi.stubGlobal("fetch", mock);
  return mock;
}
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("Sugestões da sacola", () => {
  it("nunca sugere item esgotado, repetido ou que exija cor", () => {
    for (const { id } of allProducts) {
      const list = suggestionsFor([id], (other) => other === "altomex-4-em-1");
      expect(list.length).toBeLessThanOrEqual(2);
      for (const item of list) {
        expect([id, "altomex-4-em-1"]).not.toContain(item.id);
        expect(item.colors).toBeUndefined();
      }
    }
    expect(suggestionsFor([], () => false)).toEqual([]);
  });
});

describe("Casa ou apartamento", () => {
  const address = { customerName: "Cliente Teste", customerPhone: "11999999999", customerDocument: "52998224725", customerEmail: "cliente@example.com", postalCode: "01310-100", street: "Avenida Paulista", streetNumber: "1000", complement: "", neighborhood: "Bela Vista", city: "São Paulo", state: "SP" };
  const ok = (extra: object) => deliveryQuoteSchema.safeParse({ ...address, ...extra }).success;
  it("exige o apartamento somente na entrega em apartamento", () => {
    expect(ok({ homeType: "apartment" })).toBe(false);
    expect(ok({ homeType: "apartment", complement: "   " })).toBe(false);
    expect(ok({ homeType: "apartment", complement: "Apto 32, Bloco B" })).toBe(true);
    expect(ok({ homeType: "house" })).toBe(true);
    expect(ok({ homeType: "apartment", deliveryMethod: "pickup" })).toBe(true);
  });
});

describe("Frete só com CEP", () => {
  it("aceita somente um CEP válido e descarta qualquer dado a mais", () => {
    expect(postalCodeEstimateSchema.parse({ postalCode: "01310-100", customerName: "x" })).toEqual({ postalCode: "01310-100" });
    expect(postalCodeEstimateSchema.safeParse({ postalCode: "123" }).success).toBe(false);
  });
  it("cota as medidas reais, somando cores do mesmo produto", async () => {
    const mock = provider(() => new Response(JSON.stringify([{ id: 1, name: "PAC", price: "21.50", delivery_time: 6, company: { name: "Correios" } }, { id: 2, name: "X", error: "indisponível" }])));
    const result = await quoteCarriers([{ productId: "fone-inova-tws", color: "Preto", quantity: 1 }, { productId: "fone-inova-tws", color: "Rosa", quantity: 2 }], "01310-100");
    expect(result).toEqual({ ok: true, options: [expect.objectContaining({ priceCents: 2150, minBusinessDays: 6 })] });
    const body = JSON.parse(String(mock.mock.calls[0]![1].body));
    expect(body.to.postal_code).toBe("01310100");
    expect(body.products).toEqual([expect.objectContaining({ id: "fone-inova-tws", quantity: 3, weight: 0.075 })]);
  });
  it("não inventa preço quando o Melhor Envio falha", async () => {
    provider(() => new Response("erro", { status: 500 }));
    expect((await quoteCarriers([{ productId: "altomex-4-em-1", quantity: 1 }], "01310100")).ok).toBe(false);
  });
});

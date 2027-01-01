import { describe, expect, it } from "vitest";
import { pickHero } from "@/lib/hero-product";
import { assertColors } from "@/lib/catalog";

const without = (...ids: string[]) => (id: string) => ids.includes(id);

describe("Produto em destaque na abertura", () => {
  it("mostra o fone quando disponível, sempre com uma cor válida para a sacola", () => {
    const options = pickHero(without())!.options;
    expect(options[0]?.color).toBe("Preto");
    expect(() => assertColors(options.map((o) => ({ productId: o.product.id, color: o.color })))).not.toThrow();
  });
  it("troca para os carregadores quando o fone esgota", () => {
    expect(pickHero(without("fone-inova-tws"))!.options.map((o) => o.label)).toEqual(["USB-C", "Lightning"]);
  });
  it("nunca oferece um produto esgotado", () => {
    expect(pickHero(without("fone-inova-tws", "carregador-hmaston-y61-3"))!.options.map((o) => o.label)).toEqual(["Lightning"]);
    expect(pickHero(() => true)).toBeNull();
  });
});

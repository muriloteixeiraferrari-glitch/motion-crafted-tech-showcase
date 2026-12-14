import { describe, expect, it } from "vitest";
import { sanitizeRecommendations } from "@/lib/recommend";
import { cableProduct } from "@/lib/cable";

describe("sanitizeRecommendations", () => {
  it("drops products that are not in the catalog and duplicates", () => {
    const out = sanitizeRecommendations([
      { productId: "inventado", reason: "x" },
      { productId: cableProduct.id, reason: "ok" },
      { productId: cableProduct.id, reason: "dup" },
    ]);
    expect(out).toEqual([{ productId: cableProduct.id, reason: "ok" }]);
  });
  it("returns nothing for malformed output", () => {
    expect(sanitizeRecommendations("lixo")).toEqual([]);
  });
});

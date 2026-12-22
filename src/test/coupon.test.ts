import { describe, expect, it } from "vitest";
import { couponCodeSchema, discountFor } from "@/lib/coupon";
import { createOrderSchema } from "@/lib/checkout";

const now = new Date("2026-12-13T00:00:00Z");
const base = { code: "X", active: true, expires_at: null };

describe("cupons", () => {
  it("porcentagem desconta só dos produtos", () => { expect(discountFor({ ...base, kind: "percent", value: 10 }, 5000, now)).toBe(500); });
  it("valor fixo nunca passa do valor dos produtos", () => { expect(discountFor({ ...base, kind: "fixed", value: 9000 }, 5000, now)).toBe(5000); });
  it("cupom inativo ou vencido não vale", () => {
    expect(discountFor({ ...base, active: false, kind: "fixed", value: 100 }, 5000, now)).toBeNull();
    expect(discountFor({ ...base, expires_at: "2026-12-01T00:00:00Z", kind: "fixed", value: 100 }, 5000, now)).toBeNull();
  });
  it("só aceita um cupom por compra", () => {
    const order = { customerName: "Ana Silva", customerPhone: "16999990000", customerDocument: "529.982.247-25", customerEmail: "ana@example.com", quoteId: "00000000-0000-4000-8000-000000000000", items: [{ productId: "a", quantity: 1 }] };
    expect(createOrderSchema.safeParse({ ...order, couponCode: "A" + "B" }).success).toBe(true);
    expect(createOrderSchema.safeParse({ ...order, couponCode: ["AB", "CD"] }).success).toBe(false);
  });
  it("normaliza o código", () => { expect(couponCodeSchema.parse(" bemvindo10 ")).toBe("BEMVINDO10"); });
  it("NATAL10 vale até o fim de 31 de dezembro de 2026 em Brasília", () => {
    const natal = { ...base, code: "NATAL10", kind: "percent", value: 10, expires_at: "2027-01-01T03:00:00Z" };
    expect(discountFor(natal, 2490, new Date("2026-12-13T05:30:00Z"))).toBe(249);
    expect(discountFor(natal, 2490, new Date("2027-01-01T02:59:59Z"))).toBe(249);
    expect(discountFor(natal, 2490, new Date("2027-01-01T03:00:00Z"))).toBeNull();
  });
  it("BEMVINDO10 continua sem prazo de vencimento", () => {
    expect(discountFor({ ...base, code: "BEMVINDO10", kind: "percent", value: 10 }, 2490, new Date("2027-02-01T00:00:00Z"))).toBe(249);
  });
  it("GYM15 desconta 15% dos produtos e não tem prazo", () => {
    const gym = { ...base, code: "GYM15", kind: "percent", value: 15, expires_at: null };
    expect(discountFor(gym, 6990, new Date("2026-12-22T00:00:00Z"))).toBe(1049);
    expect(discountFor(gym, 6990, new Date("2027-06-01T00:00:00Z"))).toBe(1049);
  });
});

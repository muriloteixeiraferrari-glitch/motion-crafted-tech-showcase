import { describe, expect, it } from "vitest";
import { couponBlockReason, type BuyerOrder } from "@/lib/coupon";

const now = new Date("2026-12-20T12:00:00Z");
const order = (o: Partial<BuyerOrder>): BuyerOrder => ({ coupon_code: null, status: "paid", cancelled_at: null, created_at: "2026-12-15T12:00:00Z", ...o });
const bemvindo = { code: "BEMVINDO10", first_purchase_only: true };
const natal = { code: "NATAL10", first_purchase_only: false };

describe("coupon use per buyer", () => {
  it("BEMVINDO10 only on the first purchase", () => {
    expect(couponBlockReason(bemvindo, [], now)).toBeNull();
    expect(couponBlockReason(bemvindo, [order({})], now)).not.toBeNull();
    expect(couponBlockReason(bemvindo, [order({ status: "awaiting_payment", created_at: "2026-12-10T00:00:00Z" })], now)).toBeNull();
  });
  it("NATAL10 only once per buyer", () => {
    expect(couponBlockReason(natal, [order({})], now)).toBeNull();
    expect(couponBlockReason(natal, [order({ coupon_code: "NATAL10" })], now)).not.toBeNull();
  });
  it("a cancelled order gives the coupon back", () => {
    expect(couponBlockReason(natal, [order({ coupon_code: "NATAL10", status: "cancelled", cancelled_at: "2026-12-16T00:00:00Z" })], now)).toBeNull();
  });
});

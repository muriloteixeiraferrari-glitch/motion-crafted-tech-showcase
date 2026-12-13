import { describe, expect, it } from "vitest";
import { isReversal, notificationPaymentId, paymentSettlesOrder } from "@/lib/mercadopago";

const order = { id: "11111111-1111-4111-8111-111111111111", total_cents: 3526 };
describe("Mercado Pago payment rules", () => {
  it("settles only an approved BRL payment of the exact total for this order", () => {
    const ok = { id: 1, status: "approved", currency_id: "BRL", transaction_amount: 35.26, external_reference: order.id };
    expect(paymentSettlesOrder(ok, order)).toBe(true);
    expect(paymentSettlesOrder({ ...ok, status: "pending" }, order)).toBe(false);
    expect(paymentSettlesOrder({ ...ok, transaction_amount: 1 }, order)).toBe(false);
    expect(paymentSettlesOrder({ ...ok, currency_id: "USD" }, order)).toBe(false);
    expect(paymentSettlesOrder({ ...ok, external_reference: "other" }, order)).toBe(false);
  });
  it("reads only numeric payment ids from notifications", () => {
    expect(notificationPaymentId(new URL("https://x/h?type=payment&data.id=123"))).toBe("123");
    expect(notificationPaymentId(new URL("https://x/h?topic=payment&id=456"))).toBe("456");
    expect(notificationPaymentId(new URL("https://x/h?type=payment&data.id=../users"))).toBeNull();
    expect(notificationPaymentId(new URL("https://x/h?topic=merchant_order&id=9"))).toBeNull();
  });
  it("treats refunds and chargebacks as reversals", () => {
    expect(isReversal("refunded")).toBe(true);
    expect(isReversal("charged_back")).toBe(true);
    expect(isReversal("approved")).toBe(false);
  });
});

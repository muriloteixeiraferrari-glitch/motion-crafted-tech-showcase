import { describe, expect, it } from "vitest";
import { operationChanges, canRequestCancellation, parseTracking, adminActionSchema, canSubmitShipping } from "@/lib/operations";
const order = { status: "payment_reported", paid_at: null, cancellation_requested_at: null, cancelled_at: null, refund_recorded_at: null };
describe("Operação segura sem Mercado Pago", () => {
  it("exige confirmação explícita do lojista", () => {
    expect(adminActionSchema.safeParse({ orderId: "003fefe3-f3d9-4991-ad8a-6738f0040809", action: "confirm_payment", acknowledged: false }).success).toBe(false);
    expect(operationChanges(order, "confirm_payment", "now", "owner")).toEqual({ status: "paid", paid_at: "now", payment_confirmed_by: "owner" });
  });
  it("bloqueia confirmação se há pedido de cancelamento", () => {
    expect(() => operationChanges({ ...order, cancellation_requested_at: "now" }, "confirm_payment", "now", "owner")).toThrow();
  });
  it("lojista cancela diretamente sem solicitação prévia", () => {
    expect(operationChanges(order, "cancel", "now", "owner")).toEqual({ status: "cancelled", cancelled_at: "now" });
    expect(() => operationChanges({ ...order, cancelled_at: "before" }, "cancel", "now", "owner")).toThrow();
  });
  it("arquivamento e restauração não alteram pagamento ou cancelam a compra", () => {
    expect(operationChanges(order, "archive", "now", "owner")).toEqual({ archived_at: "now" });
    expect(operationChanges({ ...order, archived_at: "before" }, "restore", "now", "owner")).toEqual({ archived_at: null });
    expect(() => operationChanges({ ...order, archived_at: "before" }, "archive", "now", "owner")).toThrow();
    expect(() => operationChanges(order, "restore", "now", "owner")).toThrow();
  });
  it("cancelamento não registra devolução automática", () => {
    expect(operationChanges({ ...order, cancellation_requested_at: "now" }, "cancel", "now", "owner")).toEqual({ status: "cancelled", cancelled_at: "now" });
  });
  it("registra devolução manual somente após cancelamento, sem duplicar", () => {
    expect(() => operationChanges(order, "record_refund", "now", "owner")).toThrow();
    expect(operationChanges({ ...order, cancelled_at: "before" }, "record_refund", "now", "owner")).toEqual({ refund_recorded_at: "now" });
    expect(() => operationChanges({ ...order, cancelled_at: "before", refund_recorded_at: "before" }, "record_refund", "now", "owner")).toThrow();
  });
  it("não repete solicitação nem envia pedido cancelado", () => {
    expect(canRequestCancellation(order)).toBe(true);
    expect(canRequestCancellation({ ...order, cancellation_requested_at: "now" })).toBe(false);
    expect(() => operationChanges({ ...order, cancelled_at: "now" }, "retry_shipping", "now", "owner")).toThrow();
  });
  it("só aceita estados e códigos efetivamente retornados pelo provedor", () => {
    expect(parseTracking({ label: { id: "label", status: "posted", tracking: "BR123" } })).toEqual([{ id: "label", status: "posted", tracking: "BR123" }]);
    expect(parseTracking([])).toEqual([]);
    expect(parseTracking([{ id: "label" }])).toEqual([]);
  });
  it("não duplica envios em andamento, aceitos ou com resultado incerto", () => {
    const shipping = { ...order, status: "paid", shipping_cart_id: null, shipping_submission_state: "idle" };
    expect(canSubmitShipping(shipping)).toBe(true);
    expect(canSubmitShipping({ ...shipping, shipping_submission_state: "failed" })).toBe(true);
    for (const state of ["sending", "accepted", "unknown"]) expect(canSubmitShipping({ ...shipping, shipping_submission_state: state })).toBe(false);
    expect(canSubmitShipping({ ...shipping, shipping_cart_id: "existing" })).toBe(false);
    expect(canSubmitShipping({ ...shipping, cancellation_requested_at: "now" })).toBe(false);
    expect(canSubmitShipping({ ...shipping, status: "awaiting_payment" })).toBe(false);
    expect(canSubmitShipping({ ...shipping, status: "payment_reported" })).toBe(false);
    expect(() => operationChanges(order, "retry_shipping", "now", "owner")).toThrow();
    expect(operationChanges({ ...order, status: "paid" }, "retry_shipping", "now", "owner")).toBeNull();
  });
});
import { operationChanges as oc } from "@/lib/operations";
describe("apagar pedido", () => {
  const base = { status: "awaiting_payment", paid_at: null, cancellation_requested_at: null, cancelled_at: null, refund_recorded_at: null };
  it("exige arquivar antes", () => { expect(() => oc({ ...base, archived_at: null }, "delete", "t", "a")).toThrow(); });
  it("permite apagar arquivado", () => { expect(oc({ ...base, archived_at: "x" }, "delete", "t", "a")).toBeNull(); });
});

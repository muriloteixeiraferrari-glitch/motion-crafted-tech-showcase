import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { deliveryQuoteSchema, PICKUP_SERVICE_ID } from "@/lib/checkout";
import { readPickupPayment } from "@/lib/pickup.server";
import { sendOrderToShippingCart } from "@/lib/melhor-envio.server";

const quote = { street: "Rua do cliente", street_number: "10", complement: null, neighborhood: "Centro", city: "Franca", state: "SP", postal_code: "14403118", shipping_service_id: PICKUP_SERVICE_ID };
const order = { status: "paid", paid_at: "2026-12-21", cancelled_at: null, refund_recorded_at: null, order_code: "NEX-PICKUP", customer_name: "Cliente Teste", customer_phone: "16999999999", total_cents: 2490, delivery_quotes: quote, order_items: [{ product_name: "Altomex 4 em 1", quantity: 1 }] };
function mockDb(data: unknown) {
  const q = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), maybeSingle: vi.fn().mockResolvedValue({ data, error: null }), single: vi.fn().mockResolvedValue({ data, error: null }), update: vi.fn() };
  return { q, db: { from: vi.fn().mockReturnValue(q) } as unknown as SupabaseClient<Database> };
}
describe("Retirada pessoal", () => {
  it("preserva a escolha e não aceita preços enviados pelo cliente", () => {
    const parsed = deliveryQuoteSchema.parse({ customerName: "Cliente Teste", customerPhone: "16999999999", customerDocument: "52998224725", customerEmail: "teste@example.com", postalCode: "14403118", street: "Rua Teste", streetNumber: "10", complement: "", neighborhood: "Centro", city: "Franca", state: "SP", deliveryMethod: "pickup", priceCents: -100 });
    expect(parsed.deliveryMethod).toBe("pickup"); expect(parsed).not.toHaveProperty("priceCents");
  });
  it("retorna mensagem apenas ao pedido confirmado da sacola privada", async () => {
    const { db, q } = mockDb(order); const result = await readPickupPayment(db, "bag-owner", "order-id");
    expect(q.eq).toHaveBeenCalledWith("bag_id", "bag-owner");
    const url = new URL(result.pickupWhatsAppUrl!);
    expect(url.pathname).toBe("/573219409706");
    expect(url.searchParams.get("text")).toContain("Cliente Teste");
    expect(url.searchParams.get("text")).toContain("Rua do cliente, 10");
    expect(url.searchParams.get("text")).toContain("1x Altomex 4 em 1");
    expect(url.searchParams.get("text")).toContain("R$ 24,90");
    expect(url.searchParams.get("text")).toContain("confirme o local e o horário");
  });
  it.each([null, { ...order, status: "payment_reported", paid_at: null }, { ...order, status: "awaiting_payment" }, { ...order, cancelled_at: "2026-12-21" }, { ...order, refund_recorded_at: "2026-12-21" }, { ...order, delivery_quotes: { ...quote, shipping_service_id: "1" } }])("não abre WhatsApp como pago para estado inelegível %#", async data => {
    const { db } = mockDb(data); expect((await readPickupPayment(db, "bag", "order")).pickupWhatsAppUrl).toBeNull();
  });
  it("nunca prepara etiqueta de transportadora para retirada, mesmo paga", async () => {
    const { db, q } = mockDb({ ...order, cancellation_requested_at: null, shipping_cart_id: null, shipping_submission_state: "idle" });
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    try { await sendOrderToShippingCart(db, "order"); expect(fetch).not.toHaveBeenCalled(); expect(q.update).not.toHaveBeenCalled(); }
    finally { vi.unstubAllGlobals(); }
  });
});
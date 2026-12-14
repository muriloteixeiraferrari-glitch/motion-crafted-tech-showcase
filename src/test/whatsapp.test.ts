import { describe, expect, it } from "vitest";
import { cartCouponAt, cartReminderAt, CART_REMINDER_DELAY_MS, isOptOutText, marketingAllowed, nextDeliveryStatus, normalizeWhatsAppPhone, orderReply, providerTimestamp } from "@/lib/whatsapp";

describe("Robô do WhatsApp", () => {
  it("agenda o único lembrete para 8 horas depois", () => {
    expect(CART_REMINDER_DELAY_MS).toBe(8 * 60 * 60 * 1000);
    expect(cartReminderAt(new Date("2026-12-14T12:00:00Z"))).toBe("2026-12-14T20:00:00.000Z");
  });
  it("mostra NATAL10 somente dentro do prazo", () => {
    expect(cartCouponAt(new Date("2026-12-31T23:00:00-03:00"))).toBe("NATAL10");
    expect(cartCouponAt(new Date("2027-01-01T00:00:00-03:00"))).toBeNull();
  });
  it("aceita telefone brasileiro com DDD e mantém código internacional", () => {
    expect(normalizeWhatsAppPhone("(16) 99285-2287")).toBe("5516992852287");
    expect(normalizeWhatsAppPhone("+57 321 9409706")).toBe("573219409706");
    expect(normalizeWhatsAppPhone("123")).toBeNull();
  });
  it("não envia marketing sem autorização ou depois de SAIR", () => {
    expect(marketingAllowed(null)).toBe(false);
    expect(marketingAllowed({ opted_in_at: "2026-12-14T00:00:00Z", opted_out_at: null })).toBe(true);
    expect(marketingAllowed({ opted_in_at: "2026-12-14T00:00:00Z", opted_out_at: "2026-12-14T01:00:00Z" })).toBe(false);
    expect(isOptOutText(" SAÍR ".replace("Í", "I"))).toBe(true);
    expect(isOptOutText("quero comprar")).toBe(false);
  });
  it("não deixa uma atualização antiga substituir entregue ou lido", () => {
    expect(nextDeliveryStatus("delivered", "sent")).toBe("delivered");
    expect(nextDeliveryStatus("sent", "read")).toBe("read");
  });
  it("informa somente a situação e o rastreio realmente gravados", () => {
    const reply = orderReply({ order_code: "NEX-ABC", status: "paid", shipping_status: "posted", tracking_code: "AB123", cancelled_at: null });
    expect(reply).toContain("Postado");
    expect(reply).toContain("AB123");
    expect(reply).not.toContain("São Paulo");
    expect(orderReply(null)).toContain("Não encontrei um pedido");
  });
  it("preserva o horário informado pelo WhatsApp", () => {
    expect(providerTimestamp("1767225600")).toBe("2026-01-01T00:00:00.000Z");
  });
});

import { describe, expect, it } from "vitest";
import { bagFingerprint, changeBag, type BagItem } from "@/lib/bag";
import { subtotalFor } from "@/lib/catalog";
import { availableProducts } from "@/lib/products";
import { carrierOptions, ORIGIN_POSTAL_CODE, shippingPackages } from "@/lib/shipping";
import { orderWhatsAppUrl, paymentReportFor, type CreatedOrder } from "@/lib/checkout";
const id = "altomex-4-em-1";
describe("Sacola e frete real", () => {
  it("records only a buyer report, not a confirmed payment", () => {
    expect(paymentReportFor("awaiting_payment", "2026-12-13T03:00:00Z")).toEqual({ status: "payment_reported", payment_reported_at: "2026-12-13T03:00:00Z" });
    expect(paymentReportFor("paid", "2026-12-13T03:00:00Z")).toBeNull();
  });
  it("adds a cable and combines repeated additions into quantities", () => {
    const first = changeBag([], { action: "add", productId: id });
    expect(changeBag(first, { action: "add", productId: id })).toEqual([{ productId: id, quantity: 2 }]);
    expect(subtotalFor([{ productId: id, quantity: 2 }])).toBe(7980);
  });
  it("adds all six arrived products to the regular bag at their catalog prices", () => {
    const items = availableProducts.reduce<BagItem[]>((bag, product) => changeBag(bag, { action: "add", productId: product.id }), []);
    expect(items).toHaveLength(6);
    expect(subtotalFor(items)).toBe(availableProducts.reduce((total, product) => total + product.priceCents, 0));
  });
  it("uses the six product prices confirmed by Murilo on 21/12/2026", () => {
    expect(availableProducts.map((product) => ({ id: product.id, priceCents: product.priceCents }))).toEqual([
      { id: "fone-inova-tws", priceCents: 6990 },
      { id: "caixa-som-inova", priceCents: 8990 },
      { id: "cabo-hmaston-lightning", priceCents: 2290 },
      { id: "cabo-hmaston-tipo-c", priceCents: 2290 },
      { id: "carregador-hmaston-y61-3", priceCents: 2990 },
      { id: "carregador-hmaston-y61-2", priceCents: 2990 },
    ]);
    expect(subtotalFor(availableProducts.map((product) => ({ productId: product.id, quantity: 1 })))).toBe(26540);
  });
  it("removes an item when its quantity reaches zero", () => {
    expect(changeBag([{ productId: id, quantity: 1 }], { action: "set", productId: id, quantity: 0 })).toEqual([]);
  });
  it("invalidates a quote when the quantity changes", () => {
    expect(bagFingerprint([{ productId: id, quantity: 1 }])).not.toBe(bagFingerprint([{ productId: id, quantity: 2 }]));
  });
  it("uses the confirmed origin and packed dimensions", () => {
    expect(ORIGIN_POSTAL_CODE).toBe("14403118");
    expect(shippingPackages[id]).toEqual({ weight: 0.121, height: 2.5, length: 22, width: 18 });
  });
  it("uses the packed measurements confirmed for the earphones and both H'Maston cables", () => {
    expect(shippingPackages["fone-inova-tws"]).toEqual({ weight: 0.075, height: 5, length: 18, width: 15 });
    expect(shippingPackages["cabo-hmaston-lightning"]).toEqual({ weight: 0.033, height: 3, length: 18, width: 15 });
    expect(shippingPackages["cabo-hmaston-tipo-c"]).toEqual({ weight: 0.033, height: 3, length: 18, width: 15 });
  });
  it("uses the packed measurements confirmed for the Inova speaker", () => {
    expect(shippingPackages["caixa-som-inova"]).toEqual({ weight: 0.248, height: 5, length: 16, width: 10.5 });
  });
  it("uses the confirmed packed measurements for both H'Maston chargers", () => {
    expect(shippingPackages["carregador-hmaston-y61-3"]).toEqual({ weight: 0.1, height: 3, length: 18, width: 15 });
    expect(shippingPackages["carregador-hmaston-y61-2"]).toEqual({ weight: 0.1, height: 3, length: 18, width: 15 });
  });
  it("provides confirmed packed measurements for every directly purchased product", () => {
    for (const product of availableProducts) expect(shippingPackages[product.id]).toBeDefined();
  });
  it("uses carrier price and range and excludes unavailable services", () => {
    const options = carrierOptions([{ id: 1, name: "PAC", error: "Transportadora não atende este trecho." }, { id: 2, name: "SEDEX", price: "12.00", custom_price: "9.94", delivery_range: { min: 2, max: 5 }, custom_delivery_range: { min: 1, max: 4 }, company: { name: "Correios" } }]);
    expect(options).toEqual([{ serviceId: "2", service: "SEDEX", carrier: "Correios", priceCents: 994, minBusinessDays: 1, maxBusinessDays: 4 }]);
  });
  it("never turns an absent carrier price into free shipping", () => {
    expect(carrierOptions([{ id: 2, name: "SEDEX", delivery_time: 3 }])).toEqual([]);
  });
  it("prepares the order and address for the confirmed WhatsApp", () => {
    const order: CreatedOrder = { orderId: "test", orderCode: "NEX123", customerName: "Cliente de teste", customerPhone: "11999999999", formattedAddress: "Rua de teste, 10, São Paulo-SP", subtotalCents: 2490, shippingCents: 994, couponCode: null, discountCents: 0, totalCents: 3484, shippingService: "Correios SEDEX", minBusinessDays: 1, maxBusinessDays: 4, items: [{ productId: id, name: "Altomex 4 em 1", quantity: 1, unitPriceCents: 2490 }], mercadoPago: null };
    const url = new URL(orderWhatsAppUrl(order));
    expect(url.pathname).toBe("/5516992852287");
    expect(url.searchParams.get("text")).toContain(order.formattedAddress);
    expect(url.searchParams.get("text")).toContain("Total: R$ 34,84");
  });
});

import { isValidCpf } from "@/lib/checkout";
describe("CPF do cliente", () => {
  it("aceita CPF válido com ou sem pontuação", () => {
    expect(isValidCpf("529.982.247-25")).toBe(true);
    expect(isValidCpf("52998224725")).toBe(true);
  });
  it("recusa CPF com dígito errado ou repetido", () => {
    expect(isValidCpf("529.982.247-24")).toBe(false);
    expect(isValidCpf("111.111.111-11")).toBe(false);
  });
});

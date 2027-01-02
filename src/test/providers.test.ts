import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { mercadoPagoApi, storeOrigin } from "@/lib/providers.server";

beforeEach(() => { for (const name of ["MERCADOPAGO_ACCESS_TOKEN", "MERCADOPAGO_CONNECTION_KEY", "LOVABLE_API_KEY", "STORE_ORIGIN"]) vi.stubEnv(name, ""); });
afterEach(() => vi.unstubAllEnvs());

it("calls Mercado Pago directly when the store has its own token", () => {
  vi.stubEnv("MERCADOPAGO_ACCESS_TOKEN", "own"); vi.stubEnv("MERCADOPAGO_CONNECTION_KEY", "k"); vi.stubEnv("LOVABLE_API_KEY", "l");
  expect(mercadoPagoApi()).toEqual({ baseUrl: "https://api.mercadopago.com", headers: { Authorization: "Bearer own" } });
});
it("keeps using the gateway without an own token", () => {
  vi.stubEnv("MERCADOPAGO_CONNECTION_KEY", "k"); vi.stubEnv("LOVABLE_API_KEY", "l");
  expect(mercadoPagoApi()).toEqual({ baseUrl: "https://connector-gateway.lovable.dev/mercadopago", headers: { Authorization: "Bearer l", "X-Connection-Api-Key": "k" } });
});
it("reports Mercado Pago as not configured", () => { expect(mercadoPagoApi()).toBeNull(); });
it("accepts only an https store origin", () => {
  expect(storeOrigin()).toBeNull();
  vi.stubEnv("STORE_ORIGIN", "https://loja.example/x"); expect(storeOrigin()).toBe("https://loja.example");
  vi.stubEnv("STORE_ORIGIN", "http://loja.example"); expect(() => storeOrigin()).toThrow();
});

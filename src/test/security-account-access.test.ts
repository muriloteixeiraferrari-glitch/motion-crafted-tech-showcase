// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveCoupon } from "@/lib/coupon.server";
import { getRecommendations } from "@/lib/recommend.functions";
import { checkCoupon } from "@/lib/checkout.functions";
import { subtotalFor } from "@/lib/catalog";

const state = vi.hoisted(() => ({ header: "", claims: vi.fn(), recommend: vi.fn(), bag: vi.fn() }));
vi.mock("@tanstack/react-start/server", () => ({ getRequest: () => new Request("https://example.test", { headers: state.header ? { authorization: state.header } : {} }) }));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ auth: { getClaims: state.claims } }) }));
vi.mock("@/lib/availability.server", () => ({ readAvailability: async () => ({ "altomex-4-em-1": false, "fone-inova-tws": true, "caixa-som-inova": true }) }));
vi.mock("@/lib/recommend.server", () => ({ recommendProducts: state.recommend }));
vi.mock("@/lib/bag.server", () => ({ currentBag: state.bag }));
// Execute the declared server middleware, validator and handler without making external calls.
vi.mock("@tanstack/react-start", () => ({
  createMiddleware: () => ({ server: (fn: any) => fn }),
  createServerFn: () => {
    let middleware: any[] = [], parse = (v: any) => v;
    const builder = {
      middleware: (m: any[]) => { middleware = m; return builder; },
      inputValidator: (p: any) => { parse = p; return builder; },
      handler: (handler: any) => async ({ data }: any) => {
        const run = (index: number, context: any): any => index < middleware.length
          ? middleware[index]({ next: ({ context: addition }: any) => run(index + 1, { ...context, ...addition }) })
          : handler({ data: parse(data), context });
        return run(0, {});
      },
    };
    return builder;
  },
}));
function db(orders: unknown[] = []) {
  const coupon = { code: "BEMVINDO10", kind: "percent", value: 10, active: true, expires_at: null, first_purchase_only: true };
  const q = { select: vi.fn(() => q), eq: vi.fn(() => q), maybeSingle: vi.fn(async () => ({ data: coupon })), then: (resolve: any) => Promise.resolve({ data: orders, error: null }).then(resolve) };
  const from = vi.fn(() => q);
  return { client: { from } as unknown as SupabaseClient<any>, from, q };
}
beforeEach(() => {
  vi.clearAllMocks(); state.header = "";
  vi.stubEnv("SUPABASE_URL", "https://example.test"); vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  state.claims.mockResolvedValue({ data: { claims: { sub: "own-account" } }, error: null });
  state.recommend.mockResolvedValue({ message: "ok", recommendations: [] });
});
it("não usa IA paga sem conta", async () => {
  await expect(getRecommendations({ data: { need: "cabo longo", lang: "pt" } })).rejects.toThrow("Unauthorized");
  expect(state.recommend).not.toHaveBeenCalled();
});
it("não usa IA com sessão inválida", async () => {
  state.header = "Bearer invalid.token.value"; state.claims.mockResolvedValue({ data: null, error: new Error("invalid") });
  await expect(getRecommendations({ data: { need: "cabo longo", lang: "pt" } })).rejects.toThrow("Unauthorized");
  expect(state.recommend).not.toHaveBeenCalled();
});
it("permite recomendação com conta verificada", async () => {
  state.header = "Bearer valid.test.token";
  await getRecommendations({ data: { need: "cabo longo", lang: "pt" } });
  expect(state.recommend).toHaveBeenCalledWith("cabo longo", "pt", expect.any(Set));
});
it("consulta de cupom sem conta não lê sacola ou histórico", async () => {
  await expect(checkCoupon({ data: { code: "BEMVINDO10" } })).rejects.toThrow("Unauthorized");
  expect(state.bag).not.toHaveBeenCalled();
});
it("validação final recusa cupom de visitante antes de consultar dados", async () => {
  const d = db();
  expect(await resolveCoupon(d.client, "BEMVINDO10", 2490, { userId: null })).toEqual({ ok: false, error: "Entre na sua conta para usar um cupom." });
  expect(d.from).not.toHaveBeenCalled();
});
it("CPF informado não muda o histórico consultado nem o desconto", async () => {
  state.header = "Bearer valid.test.token";
  const d = db(); state.bag.mockResolvedValue({ db: d.client, items: [{ productId: "altomex-4-em-1", quantity: 1 }] });
  // Extra document input must be discarded by the validator.
  const input = { code: "BEMVINDO10", customerDocument: "document-of-another-person" };
  const result = await checkCoupon({ data: input });
  // The discount is 10% of the bag's products, whatever their current price is.
  expect(result).toEqual({ ok: true, code: "BEMVINDO10", discountCents: Math.round(subtotalFor([{ productId: "altomex-4-em-1", quantity: 1 }]) * 0.1) });
  expect(d.q.eq).toHaveBeenCalledWith("user_id", "own-account");
  expect(d.q.eq).not.toHaveBeenCalledWith("customer_document", expect.anything());
});
it("uso anterior da própria conta continua bloqueando cupom", async () => {
  const d = db([{ coupon_code: "BEMVINDO10", status: "paid", cancelled_at: null, created_at: "2026-12-20T00:00:00Z" }]);
  expect((await resolveCoupon(d.client, "BEMVINDO10", 2490, { userId: "own-account" })).ok).toBe(false);
});

it("não recomenda produto marcado como esgotado pelo administrador", async () => {
  state.header = "Bearer valid.test.token";
  state.recommend.mockResolvedValue({ message: "ok", recommendations: [{ productId: "fone-inova-tws", reason: "Teste" }, { productId: "altomex-4-em-1", reason: "Teste" }] });
  const result = await getRecommendations({ data: { need: "fone ou cabo", lang: "pt" } });
  expect(result.recommendations).toEqual([{ productId: "altomex-4-em-1", reason: "Teste" }]);
});

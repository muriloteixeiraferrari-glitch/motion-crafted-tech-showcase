// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
import { actOnReservation } from "@/lib/reservations.functions";
import { canShipReservation } from "@/lib/coming-soon";

const state = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn(), update: vi.fn(), eq: vi.fn(), not: vi.fn(), single: vi.fn(), select: vi.fn(), ship: vi.fn() }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: state.from } }));
vi.mock("@/lib/melhor-envio.server", () => ({ sendReservationToShippingCart: state.ship }));
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => {
  let parse = (input: unknown): unknown => input;
  const builder = {
    middleware: () => builder,
    inputValidator: (validator: typeof parse) => { parse = validator; return builder; },
    handler: (handler: (input: unknown) => unknown) => ({ data }: { data: unknown }) => handler({ data: parse(data), context: { userId: "merchant", supabase: { rpc: state.rpc } } }),
  };
  return builder;
} }));
const id = "003fefe3-f3d9-4991-ad8a-6738f0040809";
const row = (status: string, shipping_cart_id: string | null = null) => ({ id, status, shipping_cart_id, paid_at: "2026-12-21", mp_payment_status: "approved", arrived_at: "2026-12-22", whatsapp_consent: true });
beforeEach(() => {
  vi.resetAllMocks();
  state.rpc.mockResolvedValue({ data: true, error: null });
  let writing = false;
  const q = { select: state.select, eq: state.eq, not: state.not, is: vi.fn().mockReturnThis(), single: state.single, update: state.update };
  state.from.mockReturnValue(q);
  state.select.mockImplementation(() => writing ? Promise.resolve({ data: [{ id }], error: null }) : q);
  state.eq.mockReturnValue(q); state.not.mockReturnValue(q);
  state.update.mockImplementation(() => { writing = true; return q; });
  state.single.mockResolvedValue({ data: row("reserved"), error: null });
});
it.each(["label_unknown", "label_sending", "label_created"].flatMap(status => [
  { status, action: "mark_arrived" as const }, { status, action: "mark_notified" as const },
]))("bloqueia $action em $status, sem reiniciar o envio", async ({ status, action }) => {
  const reservation = row(status);
  state.single.mockResolvedValue({ data: reservation, error: null });
  await expect(actOnReservation({ data: { reservationId: id, action } })).rejects.toThrow("estado atual");
  expect(state.update).not.toHaveBeenCalled(); expect(state.ship).not.toHaveBeenCalled();
  expect(canShipReservation(reservation)).toBe(false);
});
it.each(["mark_arrived", "mark_notified"] as const)("não reabre reserva com carrinho existente por %s", async action => {
  state.single.mockResolvedValue({ data: row(action === "mark_arrived" ? "reserved" : "ready", "cart"), error: null });
  await expect(actOnReservation({ data: { reservationId: id, action } })).rejects.toThrow("estado atual");
  expect(state.update).not.toHaveBeenCalled();
});
it.each(["ready", "notified", "label_failed"])("não repete a chegada em %s", async status => {
  state.single.mockResolvedValue({ data: row(status), error: null });
  await expect(actOnReservation({ data: { reservationId: id, action: "mark_arrived" } })).rejects.toThrow("estado atual");
  expect(state.update).not.toHaveBeenCalled();
});
it.each([{ status: "reserved", action: "mark_arrived" as const, next: "ready" }, { status: "ready", action: "mark_notified" as const, next: "notified" }])("preserva etapa válida $action", async ({ status, action, next }) => {
  state.single.mockResolvedValue({ data: row(status), error: null });
  await expect(actOnReservation({ data: { reservationId: id, action } })).resolves.toEqual({ ok: true });
  expect(state.update).toHaveBeenCalledWith(expect.objectContaining({ status: next }));
  expect(state.eq).toHaveBeenCalledWith("status", status);
  expect(state.eq).toHaveBeenCalledWith("mp_payment_status", "approved");
  expect(state.not).toHaveBeenCalledWith("paid_at", "is", null);
});
it("recusa mudança concorrente em vez de anunciar sucesso", async () => {
  state.select.mockImplementation(() => state.update.mock.calls.length ? Promise.resolve({ data: [], error: null }) : state.from.mock.results[0]?.value);
  await expect(actOnReservation({ data: { reservationId: id, action: "mark_arrived" } })).rejects.toThrow("A reserva mudou");
});
it("recusa não administrador antes de ler a reserva", async () => {
  state.rpc.mockResolvedValue({ data: false, error: null });
  await expect(actOnReservation({ data: { reservationId: id, action: "mark_arrived" } })).rejects.toThrow("Acesso exclusivo");
  expect(state.from).not.toHaveBeenCalled();
});
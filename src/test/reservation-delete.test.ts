// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
import { deleteReservationSchema } from "@/lib/coming-soon";
import { deleteReservation } from "@/lib/reservations.functions";

const state = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn(), remove: vi.fn(), eq: vi.fn(), select: vi.fn() }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: state.from } }));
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
beforeEach(() => {
  vi.resetAllMocks();
  state.rpc.mockResolvedValue({ data: true, error: null });
  state.from.mockReturnValue({ delete: state.remove });
  state.remove.mockReturnValue({ eq: state.eq });
  state.eq.mockReturnValue({ select: state.select });
  state.select.mockResolvedValue({ data: [{ id }], error: null });
});
it("exige confirmação explícita para apagar uma reserva", () => {
  for (const acknowledged of [false, undefined]) expect(deleteReservationSchema.safeParse({ reservationId: id, acknowledged }).success).toBe(false);
  expect(deleteReservationSchema.safeParse({ reservationId: id, acknowledged: true }).success).toBe(true);
});
it("recusa quem não é administrador antes de acessar reservas", async () => {
  state.rpc.mockResolvedValue({ data: false, error: null });
  await expect(deleteReservation({ data: { reservationId: id, acknowledged: true } })).rejects.toThrow("Acesso exclusivo do lojista.");
  expect(state.from).not.toHaveBeenCalled();
});
it("exclui somente o registro escolhido, sem alterar produtos ou pagamentos", async () => {
  await expect(deleteReservation({ data: { reservationId: id, acknowledged: true } })).resolves.toEqual({ ok: true });
  expect(state.rpc).toHaveBeenCalledWith("has_role", { _user_id: "merchant", _role: "admin" });
  expect(state.from).toHaveBeenCalledTimes(1);
  expect(state.from).toHaveBeenCalledWith("reservations");
  expect(state.eq).toHaveBeenCalledWith("id", id);
});
it("não informa sucesso quando o registro não foi excluído", async () => {
  state.select.mockResolvedValue({ data: [], error: null });
  await expect(deleteReservation({ data: { reservationId: id, acknowledged: true } })).rejects.toThrow("Não foi possível excluir a reserva");
});
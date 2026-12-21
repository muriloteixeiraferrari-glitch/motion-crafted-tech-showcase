import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

vi.mock("@/lib/mercadopago.server", () => ({ checkOrderPayment: vi.fn(), checkReservationPayment: vi.fn() }));
import { checkOrderPayment, checkReservationPayment } from "@/lib/mercadopago.server";
import { processPaymentNotification } from "@/lib/mercadopago-webhook.server";

const token = "11111111-1111-4111-8111-111111111111";
const reference = "22222222-2222-4222-8222-222222222222";
function database(storedReference: string | null) {
  const query = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), maybeSingle: vi.fn().mockResolvedValue({ data: storedReference ? { reference: storedReference } : null, error: null }) };
  const from = vi.fn().mockReturnValue(query);
  return { db: { from } as unknown as SupabaseClient<Database>, from, query };
}
describe("Notificações privadas de pagamento", () => {
  beforeEach(() => vi.clearAllMocks());
  it("não consulta pagamentos nem dados sem uma credencial válida", async () => {
    const { db, from } = database(reference);
    for (const suffix of ["?type=payment&data.id=123", "?token=invalid", `?token=${token}&token=${token}`]) {
      await processPaymentNotification(db, new URL(`https://store.test/webhook${suffix}`));
    }
    expect(from).not.toHaveBeenCalled();
    expect(checkOrderPayment).not.toHaveBeenCalled();
  });
  it("não consulta o Mercado Pago para uma credencial desconhecida", async () => {
    const { db } = database(null);
    await processPaymentNotification(db, new URL(`https://store.test/webhook?token=${token}&data.id=999`));
    expect(checkOrderPayment).not.toHaveBeenCalled();
    expect(checkReservationPayment).not.toHaveBeenCalled();
  });
  it("usa apenas o pedido armazenado, ignorando o pagamento e a referência do solicitante", async () => {
    const { db, query } = database(reference);
    await processPaymentNotification(db, new URL(`https://store.test/webhook?token=${token}&data.id=999&reference=other`));
    expect(query.eq).toHaveBeenCalledWith("token", token);
    expect(checkOrderPayment).toHaveBeenCalledExactlyOnceWith(db, reference);
    expect(checkReservationPayment).not.toHaveBeenCalled();
  });
  it("vincula a confirmação de reservas à referência privada armazenada", async () => {
    const { db } = database(`res-${reference}`);
    await processPaymentNotification(db, new URL(`https://store.test/webhook?token=${token}&id=999`));
    expect(checkReservationPayment).toHaveBeenCalledExactlyOnceWith(db, reference);
    expect(checkOrderPayment).not.toHaveBeenCalled();
  });
});
import { z } from "zod";
import { isPickupQuote } from "./checkout";

export const orderStatusLabel: Record<string, string> = {
  awaiting_payment: "Aguardando Pix", payment_reported: "Pix informado — conferir no banco",
  paid: "Pix confirmado pela loja", cancelled: "Pedido cancelado",
};
export const shippingStatusLabel: Record<string, string> = {
  pending: "Etiqueta aguardando pagamento", paid: "Etiqueta paga", released: "Etiqueta liberada",
  generated: "Etiqueta gerada", posted: "Postado", delivered: "Entregue",
  undelivered: "Entrega não concluída", suspended: "Envio suspenso", canceled: "Envio cancelado", cancelled: "Envio cancelado", expired: "Etiqueta expirada",
};
export const adminActionSchema = z.object({
  orderId: z.string().uuid(), action: z.enum(["confirm_payment", "cancel", "record_refund", "retry_shipping", "archive", "restore", "delete"]),
  acknowledged: z.literal(true),
});
type OrderState = { status: string; paid_at: string | null; cancellation_requested_at: string | null; cancelled_at: string | null; refund_recorded_at: string | null; archived_at?: string | null };
export function operationChanges(order: OrderState, action: z.infer<typeof adminActionSchema>["action"], now: string, actor: string) {
  if (action === "delete") {
    if (!order.archived_at) throw new Error("Arquive o pedido antes de apagá-lo.");
    return null;
  }
  if (action === "archive") {
    if (order.archived_at) throw new Error("Este pedido já está arquivado.");
    return { archived_at: now };
  }
  if (action === "restore") {
    if (!order.archived_at) throw new Error("Este pedido não está arquivado.");
    return { archived_at: null };
  }
  if (action === "confirm_payment") {
    if (order.cancelled_at || order.cancellation_requested_at || !["awaiting_payment", "payment_reported"].includes(order.status)) throw new Error("Este pedido não pode ter o Pix confirmado agora.");
    return { status: "paid", paid_at: now, payment_confirmed_by: actor };
  }
  if (action === "cancel") {
    if (order.cancelled_at || order.status === "cancelled") throw new Error("Este pedido já está cancelado.");
    return { status: "cancelled", cancelled_at: now };
  }
  if (action === "record_refund") {
    if (!order.cancelled_at || order.refund_recorded_at) throw new Error("A devolução só pode ser registrada uma vez, após o cancelamento.");
    return { refund_recorded_at: now };
  }
  if (order.cancelled_at || order.cancellation_requested_at || order.status !== "paid") throw new Error("Confirme o pagamento antes de preparar o envio.");
  return null;
}
export function canRequestCancellation(order: { status: string; cancellation_requested_at: string | null; cancelled_at: string | null }) {
  return order.status !== "cancelled" && !order.cancelled_at && !order.cancellation_requested_at;
}

const trackingRow = z.object({ id: z.string(), status: z.string(), tracking: z.string().nullable().optional() });
export function parseTracking(payload: unknown) {
  const values = Array.isArray(payload) ? payload : payload && typeof payload === "object" ? Object.values(payload) : [];
  return values.flatMap((value) => { const parsed = trackingRow.safeParse(value); return parsed.success ? [parsed.data] : []; });
}
export const cancellationSchema = z.object({ orderId: z.string().uuid(), reason: z.string().trim().min(5, "Descreva o motivo em pelo menos 5 caracteres.").max(500) });

export function canSubmitShipping(order: { status: string; cancelled_at: string | null; cancellation_requested_at: string | null; shipping_cart_id: string | null; shipping_submission_state: string; delivery_quotes?: { shipping_service_id?: string | null; shipping_service?: string | null } | null }) {
  return !isPickupQuote(order.delivery_quotes) && !order.cancelled_at && !order.cancellation_requested_at && !order.shipping_cart_id && order.status === "paid" && ["idle", "failed"].includes(order.shipping_submission_state);
}
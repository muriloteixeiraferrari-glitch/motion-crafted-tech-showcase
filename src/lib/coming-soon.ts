import { z } from "zod";

export const reservationActionSchema = z.object({ reservationId: z.string().uuid(), action: z.enum(["mark_arrived", "mark_notified", "create_label", "cancel"]) });
export const deleteReservationSchema = z.object({ reservationId: z.string().uuid(), acknowledged: z.literal(true) });

/** Arrival message the owner sends on WhatsApp for an existing reservation. */
export function arrivalMessage(name: string, product: string) {
  return `Oi, ${name.split(" ")[0]}! Aqui é da Unnixa. O seu ${product} que você reservou chegou! 🎉 Vamos combinar o frete e o envio para o seu endereço?`;
}

export function reservationPaid(reservation: { paid_at: string | null; mp_payment_status: string | null }) {
  return !!reservation.paid_at && reservation.mp_payment_status === "approved";
}

export function canShipReservation(reservation: { paid_at: string | null; mp_payment_status: string | null; status: string; shipping_cart_id: string | null }) {
  return reservationPaid(reservation) && ["ready", "notified", "label_failed"].includes(reservation.status) && !reservation.shipping_cart_id;
}

/** Progress controls cannot reset a claimed, accepted or uncertain shipment. */
export function canUpdateReservationProgress(reservation: { status: string; shipping_cart_id: string | null }, action: "mark_arrived" | "mark_notified") {
  if (reservation.shipping_cart_id) return false;
  return action === "mark_arrived" ? reservation.status === "reserved" : ["ready", "notified", "label_failed"].includes(reservation.status);
}

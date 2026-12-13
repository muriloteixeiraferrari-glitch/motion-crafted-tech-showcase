/** Rules for trusting a Mercado Pago payment; kept pure so they are tested. */
export type MpPayment = {
  id: number | string;
  status?: string;
  currency_id?: string;
  transaction_amount?: number;
  external_reference?: string | null;
  live_mode?: boolean;
};

/** An order is paid only by an approved BRL payment of exactly its total. */
export function paymentSettlesOrder(payment: MpPayment, order: { id: string; total_cents: number }): boolean {
  return payment.status === "approved"
    && payment.currency_id === "BRL"
    && payment.external_reference === order.id
    && Math.round((payment.transaction_amount ?? -1) * 100) === order.total_cents;
}

/** Payment ids from unsigned notifications go into a request path: digits only. */
export function notificationPaymentId(url: URL): string | null {
  const type = url.searchParams.get("type") ?? url.searchParams.get("topic");
  if (type !== "payment") return null;
  const id = url.searchParams.get("data.id") ?? url.searchParams.get("id");
  return id && /^\d{1,20}$/.test(id) ? id : null;
}

export function isReversal(status: string | undefined): boolean {
  return status === "refunded" || status === "charged_back";
}

import { z } from "zod";

/** One coupon per purchase: the checkout accepts a single code string, never a list. */
export const couponCodeSchema = z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{2,30}$/);

export type CouponRow = { code: string; kind: string; value: number; active: boolean; expires_at: string | null };

/** Discount on products only (never on shipping), capped at the product subtotal. Null when the coupon can't be used. */
export function discountFor(coupon: CouponRow, subtotalCents: number, now: Date): number | null {
  if (!coupon.active) return null;
  if (coupon.expires_at && new Date(coupon.expires_at) <= now) return null;
  const raw = coupon.kind === "percent" ? Math.round((subtotalCents * Math.min(coupon.value, 100)) / 100) : coupon.kind === "fixed" ? coupon.value : 0;
  if (raw <= 0) return null;
  return Math.min(raw, subtotalCents);
}

export type BuyerOrder = { coupon_code: string | null; status: string; cancelled_at: string | null; created_at: string };

/** An order counts as a purchase once its payment was reported or confirmed. */
const isPurchase = (o: BuyerOrder) => !o.cancelled_at && ["paid", "payment_reported"].includes(o.status);
/** An unpaid order holds its coupon for 24 h (the Pix validity), then releases it. */
const holdsCoupon = (o: BuyerOrder, now: Date) => !o.cancelled_at && o.status !== "cancelled" && (isPurchase(o) || now.getTime() - new Date(o.created_at).getTime() < 24 * 3600 * 1000);

/** Each coupon once per buyer; first-purchase coupons only before any purchase. Null means allowed. */
export function couponBlockReason(coupon: { code: string; first_purchase_only: boolean }, orders: BuyerOrder[], now: Date): string | null {
  if (orders.some((o) => o.coupon_code === coupon.code && holdsCoupon(o, now))) return "Você já usou esse cupom. Cada cupom vale uma vez por pessoa.";
  if (coupon.first_purchase_only && orders.some(isPurchase)) return "Esse cupom vale só na primeira compra.";
  return null;
}

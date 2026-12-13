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

import type { SupabaseClient } from "@supabase/supabase-js";
import { couponBlockReason, discountFor, type BuyerOrder } from "./coupon";

export type CouponResult = { ok: true; code: string; discountCents: number } | { ok: false; error: string };

/** Coupon history is scoped only to the verified account, never to a submitted document. */
export async function resolveCoupon(admin: SupabaseClient<any>, code: string, subtotalCents: number, buyer: { userId: string | null }): Promise<CouponResult> {
  if (!buyer.userId) return { ok: false, error: "Entre na sua conta para usar um cupom." };
  const invalid = { ok: false as const, error: "Esse cupom não é válido ou já expirou." };
  const { data } = await admin.from("coupons").select("code, kind, value, active, expires_at, first_purchase_only").eq("code", code).maybeSingle();
  if (!data) return invalid;
  const now = new Date();
  const discountCents = discountFor(data, subtotalCents, now);
  if (discountCents === null) return invalid;
  {
    const { data: orders, error } = await admin.from("orders").select("coupon_code, status, cancelled_at, created_at").eq("user_id", buyer.userId);
    if (error) return { ok: false, error: "Não consegui conferir o cupom agora. Tente novamente." };
    const reason = couponBlockReason(data, (orders ?? []) as BuyerOrder[], now);
    if (reason) return { ok: false, error: reason };
  }
  return { ok: true, code: data.code, discountCents };
}

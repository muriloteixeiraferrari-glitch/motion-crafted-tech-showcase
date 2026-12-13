import type { SupabaseClient } from "@supabase/supabase-js";
import { discountFor } from "./coupon";

export async function resolveCoupon(admin: SupabaseClient<any>, code: string, subtotalCents: number): Promise<{ code: string; discountCents: number } | null> {
  const { data } = await admin.from("coupons").select("code, kind, value, active, expires_at").eq("code", code).maybeSingle();
  if (!data) return null;
  const discountCents = discountFor(data, subtotalCents, new Date());
  return discountCents === null ? null : { code: data.code, discountCents };
}

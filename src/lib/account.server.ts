import { getRequestHeader } from "@tanstack/react-start/server";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Returns the signed-in buyer's id when the request carries a valid session, otherwise null. */
export async function buyerUserId(admin: SupabaseClient<any>): Promise<string | null> {
  const header = getRequestHeader("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  return error || !data.user ? null : data.user.id;
}

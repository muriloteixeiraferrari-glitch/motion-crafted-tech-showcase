import { getCookie, setCookie, setResponseHeader } from "@tanstack/react-start/server";
import { bagItemsSchema } from "./bag";

export async function currentBag() {
  setResponseHeader("Cache-Control", "private, no-store");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const token = getCookie("nexora-bag");
  if (token && /^[a-f0-9-]{36}$/i.test(token)) {
    const { data, error } = await supabaseAdmin.from("shopping_bags").select("id, items").eq("id", token).maybeSingle();
    if (error) throw error;
    if (data) return { id: data.id, items: bagItemsSchema.parse(data.items), db: supabaseAdmin };
  }
  const id = crypto.randomUUID();
  const { error } = await supabaseAdmin.from("shopping_bags").insert({ id });
  if (error) throw error;
  setCookie("nexora-bag", id, { httpOnly: true, secure: true, sameSite: "none", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return { id, items: [], db: supabaseAdmin };
}

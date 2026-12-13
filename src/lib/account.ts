import { z } from "zod";

export const profileSchema = z.object({
  full_name: z.string().trim().max(100),
  phone: z.string().trim().max(20),
  postal_code: z.string().trim().max(9),
  street: z.string().trim().max(120),
  street_number: z.string().trim().max(15),
  complement: z.string().trim().max(100),
  neighborhood: z.string().trim().max(100),
  city: z.string().trim().max(100),
  state: z.string().trim().max(2),
});
export type Profile = z.infer<typeof profileSchema>;

/** A signed-in buyer's order is linked to them; a guest order stays unlinked. */
export function orderOwnerFor(userId: string | null): { user_id: string | null } {
  return { user_id: userId };
}

/** Fill only the checkout fields the buyer left empty with their saved profile. */
export function prefillAddress<T extends Record<string, string>>(current: T, profile: Profile): T {
  const map: Record<string, string> = {
    customerName: profile.full_name, customerPhone: profile.phone, postalCode: profile.postal_code,
    street: profile.street, streetNumber: profile.street_number, complement: profile.complement,
    neighborhood: profile.neighborhood, city: profile.city, state: profile.state,
  };
  const next: Record<string, string> = { ...current };
  for (const key of Object.keys(next)) {
    const saved = map[key];
    if (!next[key] && saved) next[key] = saved;
  }
  return next as T;
}

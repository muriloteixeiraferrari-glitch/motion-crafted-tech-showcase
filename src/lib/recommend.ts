import { z } from "zod";
import { allProducts } from "@/lib/catalog";

export const recommendInput = z.object({
  need: z.string().trim().min(3).max(500),
  lang: z.enum(["pt", "en", "es"]).default("pt"),
});

export type Recommendation = { productId: string; reason: string };
export type RecommendResult = { recommendations: Recommendation[]; message: string; error?: string };

/** Keep only products that really exist in the catalog, without duplicates, max 3. */
export function sanitizeRecommendations(raw: unknown, soldOutIds?: Set<string>): Recommendation[] {
  const parsed = z
    .array(z.object({ productId: z.string(), reason: z.string() }))
    .safeParse(raw);
  if (!parsed.success) return [];
  const ids = new Set(allProducts.filter((p) => soldOutIds ? !soldOutIds.has(p.id) : !p.soldOut).map((p) => p.id));
  const seen = new Set<string>();
  return parsed.data
    .filter((r) => ids.has(r.productId) && !seen.has(r.productId) && seen.add(r.productId))
    .slice(0, 3)
    .map((r) => ({ productId: r.productId, reason: r.reason.slice(0, 400) }));
}

import { createServerFn } from "@tanstack/react-start";
import { recommendInput } from "@/lib/recommend";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getRecommendations = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => recommendInput.parse(d))
  .handler(async ({ data }) => {
    const { recommendProducts } = await import("./recommend.server");
    const { readAvailability } = await import("./availability.server");
    const { isSoldOut } = await import("./availability");
    const availability = await readAvailability();
    const { allProducts } = await import("./catalog");
    const blocked = new Set(allProducts.filter(product => isSoldOut(product.id, availability)).map(product => product.id));
    const result = await recommendProducts(data.need, data.lang, blocked);
    return { ...result, recommendations: result.recommendations.filter(item => !isSoldOut(item.productId, availability)) };
  });

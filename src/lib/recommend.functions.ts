import { createServerFn } from "@tanstack/react-start";
import { recommendInput } from "@/lib/recommend";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getRecommendations = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => recommendInput.parse(d))
  .handler(async ({ data }) => {
    const { recommendProducts } = await import("./recommend.server");
    return recommendProducts(data.need, data.lang);
  });

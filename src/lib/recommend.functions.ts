import { createServerFn } from "@tanstack/react-start";
import { recommendInput } from "@/lib/recommend";
import { recommendProducts } from "@/lib/recommend.server";

export const getRecommendations = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => recommendInput.parse(d))
  .handler(async ({ data }) => recommendProducts(data.need, data.lang));

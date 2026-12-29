import { z } from "zod";
import { assertColors, assertPurchasable, productById } from "@/lib/catalog";

const productIdSchema = z.string().min(1).max(80);
const colorSchema = z.string().min(1).max(20).optional();

export const bagItemsSchema = z.array(z.object({ productId: productIdSchema, quantity: z.number().int().min(1).max(10), color: colorSchema })).max(20);
export type BagItem = z.infer<typeof bagItemsSchema>[number];
export const bagChangeSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("add"), productId: productIdSchema, color: colorSchema }),
  z.object({ action: z.literal("set"), productId: productIdSchema, color: colorSchema, quantity: z.number().int().min(0).max(10) }),
  z.object({ action: z.literal("clear") }),
]);
import { assertAvailable, type Availability } from "./availability";

/** Each color of a product is its own line in the bag. */
export function sameLine(a: { productId: string; color?: string | undefined }, b: { productId: string; color?: string | undefined }): boolean {
  return a.productId === b.productId && a.color === b.color;
}

export function changeBag(items: BagItem[], change: z.infer<typeof bagChangeSchema>, availability?: Availability): BagItem[] {
  if (change.action === "clear") return [];
  if (!productById(change.productId)) throw new Error("Produto não encontrado");
  const current = items.find((item) => sameLine(item, change));
  const quantity = change.action === "add" ? Math.min(10, (current?.quantity ?? 0) + 1) : change.quantity;
  if (quantity > 0) {
    assertColors([change]);
    if (availability) assertAvailable([{ productId: change.productId }], availability);
    else assertPurchasable([{ productId: change.productId }]);
  }
  const rest = items.filter((item) => !sameLine(item, change));
  return quantity === 0 ? rest : [...rest, { productId: change.productId, quantity, ...(change.color ? { color: change.color } : {}) }];
}
export function bagFingerprint(items: BagItem[]): string {
  return JSON.stringify(items
    .map(({ productId, quantity, color }) => ({ productId, quantity, ...(color ? { color } : {}) }))
    .sort((a, b) => a.productId.localeCompare(b.productId) || (a.color ?? "").localeCompare(b.color ?? "")));
}

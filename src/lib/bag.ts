import { z } from "zod";
import { assertPurchasable, productById } from "@/lib/catalog";

export const bagItemsSchema = z.array(z.object({ productId: z.string().min(1).max(80), quantity: z.number().int().min(1).max(10) })).max(20);
export type BagItem = z.infer<typeof bagItemsSchema>[number];
export const bagChangeSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("add"), productId: z.string().min(1).max(80) }),
  z.object({ action: z.literal("set"), productId: z.string().min(1).max(80), quantity: z.number().int().min(0).max(10) }),
  z.object({ action: z.literal("clear") }),
]);
import { assertAvailable, type Availability } from "./availability";
export function changeBag(items: BagItem[], change: z.infer<typeof bagChangeSchema>, availability?: Availability): BagItem[] {
  if (change.action === "clear") return [];
  if (!productById(change.productId)) throw new Error("Produto não encontrado");
  const current = items.find((item) => item.productId === change.productId);
  const quantity = change.action === "add" ? Math.min(10, (current?.quantity ?? 0) + 1) : change.quantity;
  if (quantity > 0) {
    if (availability) assertAvailable([{ productId: change.productId }], availability);
    else assertPurchasable([{ productId: change.productId }]);
  }
  const rest = items.filter((item) => item.productId !== change.productId);
  return quantity === 0 ? rest : [...rest, { productId: change.productId, quantity }];
}
export function bagFingerprint(items: BagItem[]): string {
  return JSON.stringify([...items].sort((a, b) => a.productId.localeCompare(b.productId)));
}

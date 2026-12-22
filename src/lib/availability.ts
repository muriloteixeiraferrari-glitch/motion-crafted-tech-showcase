import { z } from 'zod';
import { productById } from './catalog';
export type Availability = Record<string, boolean>;
export const availabilityChangeSchema = z.object({ productId: z.string().refine(id => !!productById(id), 'Produto não encontrado'), soldOut: z.boolean() });
export function isSoldOut(id: string, availability: Availability): boolean { return availability[id] ?? true; }
export function assertAvailable(items: Array<{productId: string}>, availability: Availability): void {
  for (const item of items) {
    const product = productById(item.productId);
    if (!product) throw new Error('Produto não encontrado');
    if (isSoldOut(item.productId, availability)) throw new Error(`${product.name}: esgotado. Remova o produto da sacola para continuar.`);
  }
}

import { z } from 'zod';
import { allProducts, productById } from './catalog';

export const stockChangeSchema = z.object({
  productId: z.string().refine(id => !!productById(id), 'Produto não encontrado'),
  quantity: z.number().int().min(0).max(100000),
});
const rowsSchema = z.array(z.object({ product_id: z.string(), on_hand: z.number().int().nonnegative(), applied: z.number().int().nonnegative() }));
/** Products the merchant has not counted yet stay at zero, so they cannot be sold by accident. */
export function stockSnapshot(rows: unknown) {
  const stock: Record<string, number> = Object.fromEntries(allProducts.map(product => [product.id, 0]));
  const applied: Record<string, number> = {};
  for (const row of rowsSchema.parse(rows)) { stock[row.product_id] = row.on_hand; applied[row.product_id] = row.applied; }
  return { stock, applied };
}

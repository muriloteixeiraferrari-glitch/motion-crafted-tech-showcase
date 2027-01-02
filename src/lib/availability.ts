import { z } from 'zod';
import { productById } from './catalog';
export type Availability = Record<string, boolean>;
export const availabilityChangeSchema = z.object({ productId: z.string().refine(id => !!productById(id), 'Produto não encontrado'), soldOut: z.boolean() });
export function isSoldOut(id: string, availability: Availability): boolean { return availability[id] ?? true; }
/** Só para exibição: sem resposta do banco, a loja abre com tudo esgotado em vez de travar. Sacola e pagamento leem o estoque real. */
export async function availabilityForDisplay(read: () => Promise<Availability>, timeoutMs = 4000): Promise<Availability> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([read(), new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('Tempo esgotado ao consultar o estoque')), timeoutMs); })]);
  } catch (error) {
    console.error('Estoque indisponível; produtos exibidos como esgotados.', error);
    return {};
  } finally {
    clearTimeout(timer);
  }
}
export function assertAvailable(items: Array<{productId: string}>, availability: Availability): void {
  for (const item of items) {
    const product = productById(item.productId);
    if (!product) throw new Error('Produto não encontrado');
    if (isSoldOut(item.productId, availability)) throw new Error(`${product.name}: esgotado. Remova o produto da sacola para continuar.`);
  }
}

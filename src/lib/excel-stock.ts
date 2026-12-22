import { excelProducts } from './excel-sales';
import { productById } from './catalog';

export function parseExcelStock(values: unknown[][]): Record<string, number> {
  if (values[0]?.[0] !== 'NOME PRODUTO' || values[0]?.[3] !== 'ESTOQUE ATUAL') throw new Error('Organização do estoque mudou');
  const stock: Record<string, number> = {};
  for (const product of excelProducts) {
    const matches = values.slice(1).filter(row => row[0] === product.name);
    const value = matches[0]?.[3];
    if (matches.length !== 1 || typeof value !== 'number' || !Number.isSafeInteger(value)) throw new Error('Saldo de estoque inválido');
    stock[product.id] = Math.max(0, value);
  }
  return stock;
}
export function stockLimitMessage(name: string, available: number) {
  return available === 0 ? `${name}: sem unidades disponíveis no estoque. Remova o produto para continuar.` : `${name}: só há ${available} ${available === 1 ? 'unidade disponível' : 'unidades disponíveis'}. Diminua a quantidade para continuar.`;
}
export function assertStock(items: Array<{productId: string; quantity: number}>, stock: Record<string, number>) {
  const quantities: Record<string, number> = {};
  for (const item of items) quantities[item.productId] = (quantities[item.productId] ?? 0) + item.quantity;
  for (const [id, quantity] of Object.entries(quantities)) {
    const available = stock[id];
    if (available === undefined) throw new Error('Não foi possível confirmar o estoque. Tente novamente antes de pagar.');
    if (quantity > available) throw new Error(stockLimitMessage(productById(id)?.name ?? 'Produto', available));
  }
}

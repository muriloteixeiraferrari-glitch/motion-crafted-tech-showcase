import { z } from 'zod';

export const excelProducts = [
  { id: 'cabo-hmaston-lightning', name: 'CABO LIGHTNING', row: 2 },
  { id: 'cabo-hmaston-tipo-c', name: 'CABO USB-C', row: 3 },
  { id: 'carregador-hmaston-y61-2', name: 'COMBO LIGHTNING', row: 4 },
  { id: 'carregador-hmaston-y61-3', name: 'COMBO USB-C', row: 5 },
  { id: 'caixa-som-inova', name: 'CAIXA DE SOM INOVA', row: 6 },
  { id: 'fone-inova-tws', name: 'FONE INOVA', row: 7 },
  { id: 'altomex-4-em-1', name: 'CABO 4 EM 1 - 1,80M', row: 8 },
] as const;
export const totalsSchema = z.record(z.string(), z.number().int().nonnegative());
export const planSchema = z.object({ totals: totalsSchema, changes: z.array(z.object({
  row: z.number().int().min(2).max(8), name: z.string(), before: z.number().int().nonnegative(), target: z.number().int().nonnegative(),
})) });
export type SalesPlan = z.infer<typeof planSchema>;
export function quantity(value: unknown): number {
  if (value === '' || value === null) return 0;
  return z.number().int().nonnegative().parse(value);
}
export function salesPlan(values: unknown[][], formulas: unknown[][], previous: Record<string, number>, totals: Record<string, number>): SalesPlan {
  if (Object.keys(totals).some(id => !excelProducts.some(p => p.id === id))) throw new Error('Produto sem correspondência na planilha');
  const changes: SalesPlan['changes'] = [];
  for (const product of excelProducts) {
    const cells = values[product.row - 2];
    if (cells?.[0] !== product.name) throw new Error('A organização da aba VENDAS mudou; atualização pausada');
    const delta = (totals[product.id] ?? 0) - (previous[product.id] ?? 0);
    if (!delta) continue;
    const formula = formulas[product.row - 2]?.[1];
    if (typeof formula === 'string' && formula.startsWith('=')) throw new Error('Quantidade contém fórmula; atualização pausada');
    const before = quantity(cells[1]);
    const target = before + delta;
    if (target < 0) throw new Error('Quantidade conflitante; atualização pausada');
    changes.push({ row: product.row, name: product.name, before, target });
  }
  return { totals, changes };
}
export function needsSalesWrite(change: SalesPlan['changes'][number], name: unknown, value: unknown): boolean {
  if (name !== change.name) throw new Error('Produto movido; atualização pausada');
  const current = quantity(value);
  if (current === change.target) return false;
  if (current !== change.before) throw new Error('Edição manual durante atualização; dados preservados');
  return true;
}
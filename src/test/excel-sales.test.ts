import { describe, expect, it, vi } from 'vitest';
import { excelProducts, needsSalesWrite, salesPlan } from '@/lib/excel-sales';
import { applySalesPlan } from '@/lib/excel-sales.server';

const rows = () => [...excelProducts.map(p => [p.name, p.row === 8 ? 1 : '']), ['CABO 4 EM 1 AMARELO', 2]];
describe('PLANILHA COMPRAS', () => {
  it('soma somente vendas novas sem reimportar a venda antiga', () => {
    const values = rows();
    const plan = salesPlan(values, values, {}, { 'altomex-4-em-1': 2 });
    expect(plan.changes).toEqual([{ row: 8, name: 'CABO 4 EM 1 - 1,80M', before: 1, target: 3 }]);
    expect(values[7]).toEqual(['CABO 4 EM 1 AMARELO', 2]);
  });
  it('não repete vendas já sincronizadas', () => {
    const values = rows();
    expect(salesPlan(values, values, { 'altomex-4-em-1': 2 }, { 'altomex-4-em-1': 2 }).changes).toEqual([]);
  });
  it('preserva vendas manuais acrescentadas entre atualizações', () => {
    const values = rows(); values[6] = ['CABO 4 EM 1 - 1,80M', 5];
    expect(salesPlan(values, values, { 'altomex-4-em-1': 2 }, { 'altomex-4-em-1': 3 }).changes[0]?.target).toBe(6);
  });
  it('preserva edição manual conflitante e fórmula', () => {
    const values = rows(); const plan = salesPlan(values, values, {}, { 'altomex-4-em-1': 2 });
    expect(() => needsSalesWrite(plan.changes[0]!, 'CABO 4 EM 1 - 1,80M', 4)).toThrow('Edição manual');
    const formulas = rows(); formulas[6] = ['CABO 4 EM 1 - 1,80M', '=SUM(A1:A3)'];
    expect(() => salesPlan(values, formulas, {}, { 'altomex-4-em-1': 1 })).toThrow('fórmula');
  });
  it('recupera resposta perdida sem repetir a alteração e só escreve a quantidade', async () => {
    const values = rows(); const plan = salesPlan(values, values, {}, { 'altomex-4-em-1': 2 });
    let current = 1;
    const request = vi.fn(async (_path: string, method?: string, body?: unknown) => {
      if (method === 'PATCH') { current = (body as {values:number[][]}).values[0]![0]!; throw new Error('Resposta perdida'); }
      return { values: [['CABO 4 EM 1 - 1,80M', current]], formulas: [['CABO 4 EM 1 - 1,80M', current]] };
    });
    await expect(applySalesPlan(plan, request)).rejects.toThrow('Resposta perdida');
    await applySalesPlan(plan, request);
    expect(request.mock.calls.filter(call => call[1] === 'PATCH')).toHaveLength(1);
    expect(request.mock.calls.find(call => call[1] === 'PATCH')?.[0]).toContain("range(address='C8')");
    expect(current).toBe(3);
  });
});
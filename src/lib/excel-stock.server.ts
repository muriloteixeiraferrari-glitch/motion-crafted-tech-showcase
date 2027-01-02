import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { excelRequest, workbookPath } from './excel-sales.server';
import { totalsSchema } from './excel-sales';
import { assertStock, parseExcelStock } from './excel-stock';
import { z } from 'zod';
import { readStoreStock, usesStoreStock } from './store-stock.server';
type Db = SupabaseClient<Database>;
export async function readExcelStock(db: Db) {
  if (usesStoreStock()) {
    try { return await readStoreStock(db); }
    catch (error) { console.error('Consulta de estoque não concluída', error); throw new Error('Não foi possível confirmar o estoque. Tente novamente antes de pagar.'); }
  }
  try {
    // Read the applied baseline BEFORE Excel: concurrent sales sync may only make this conservative, never overstate availability.
    const { data, error } = await db.from('excel_sales_sync').select('applied_totals').eq('id', true).single();
    if (error || !data) throw error ?? new Error('Controle de vendas indisponível');
    const applied = totalsSchema.parse(data.applied_totals);
    const range = z.object({values: z.array(z.array(z.unknown()))}).parse(await excelRequest(`${workbookPath.replace('/VENDAS', '/ESTOQUE')}/range(address='A1:D9')?$select=values`));
    return { stock: parseExcelStock(range.values), applied, checkedAt: new Date().toISOString() };
  } catch (error) {
    console.error('Consulta de estoque não concluída', error);
    throw new Error('Não foi possível confirmar o estoque no Excel. Tente novamente antes de pagar.');
  }
}
export async function checkExcelStock(db: Db, items: Array<{productId:string;quantity:number}>) {
  const snapshot = await readExcelStock(db);
  const result = await db.rpc('excel_stock_available', {p_stock:snapshot.stock,p_applied:snapshot.applied});
  if (result.error) throw new Error('Não foi possível confirmar o estoque. Tente novamente antes de pagar.');
  assertStock(items, totalsSchema.parse(result.data));
  return snapshot;
}

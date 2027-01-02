import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { totalsSchema } from './excel-sales';
import { stockSnapshot } from './store-stock';

/** STOCK_SOURCE=store keeps stock in the store's own database; anything else keeps the Excel workbook. */
export const usesStoreStock = () => process.env['STOCK_SOURCE'] === 'store';
// store_stock exists only in the store's own Supabase project, so the generated Lovable types do not list it.
const untyped = (db: SupabaseClient<Database>) => db as unknown as SupabaseClient;

export async function readStoreStock(db: SupabaseClient<Database>) {
  const { data, error } = await untyped(db).from('store_stock').select('product_id,on_hand,applied');
  if (error) throw error;
  return { ...stockSnapshot(data), checkedAt: new Date().toISOString() };
}
export async function availableStoreStock(db: SupabaseClient<Database>) {
  const snapshot = await readStoreStock(db);
  const { data, error } = await db.rpc('excel_stock_available', { p_stock: snapshot.stock, p_applied: snapshot.applied });
  if (error) throw error;
  return totalsSchema.parse(data);
}
export async function recordStoreStock(db: SupabaseClient<Database>, productId: string, quantity: number) {
  const { error } = await untyped(db).rpc('record_store_stock', { p_product: productId, p_quantity: quantity });
  if (error) throw error;
}

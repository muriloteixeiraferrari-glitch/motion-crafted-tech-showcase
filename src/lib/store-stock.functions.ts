import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { stockChangeSchema } from './store-stock';

/** Returns null while stock still comes from Excel, so the merchant panel stays hidden. */
export const getStoreStock = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: allowed, error } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
  if (error || allowed !== true) throw new Error('Acesso exclusivo do lojista.');
  const { usesStoreStock, availableStoreStock } = await import('./store-stock.server');
  if (!usesStoreStock()) return null;
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  return availableStoreStock(supabaseAdmin);
});
export const setStoreStock = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => stockChangeSchema.parse(input))
  .handler(async ({ context, data }) => {
    const { data: allowed, error } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    if (error || allowed !== true) throw new Error('Acesso exclusivo do lojista.');
    const { usesStoreStock, recordStoreStock } = await import('./store-stock.server');
    if (!usesStoreStock()) throw new Error('O estoque desta loja ainda é controlado pelo Excel.');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    try { await recordStoreStock(supabaseAdmin, data.productId, data.quantity); }
    catch (cause) { console.error('Estoque não salvo', cause); throw new Error('Não foi possível salvar o estoque. Tente novamente.'); }
    return { ok: true };
  });

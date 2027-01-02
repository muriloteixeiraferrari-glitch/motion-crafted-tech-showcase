import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { availabilityChangeSchema, availabilityForDisplay } from './availability';
export const getProductAvailability = createServerFn({ method: 'GET' }).handler(async () => {
  const { readAvailability } = await import('./availability.server');
  return availabilityForDisplay(() => readAvailability());
});
export const setProductAvailability = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => availabilityChangeSchema.parse(input))
  .handler(async ({ context, data }) => {
    const { data: allowed, error: roleError } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    if (roleError || allowed !== true) throw new Error('Acesso exclusivo do lojista.');
    const { data: rows, error } = await context.supabase.from('product_availability').update({ sold_out: data.soldOut }).eq('product_id', data.productId).select('product_id');
    if (error || !rows?.length) throw new Error('Não foi possível alterar a disponibilidade. Tente novamente.');
    return { ok: true };
  });

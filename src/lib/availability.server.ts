import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import type { Availability } from './availability';
export async function readAvailability(db?: SupabaseClient<Database>): Promise<Availability> {
  const key = process.env['SUPABASE_PUBLISHABLE_KEY']!;
  const client = db ?? createClient<Database>(process.env['SUPABASE_URL']!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
      headers.set('apikey', key);
      return fetch(input, { ...init, headers });
    } },
  });
  const { data, error } = await client.from('product_availability').select('product_id,sold_out');
  if (error) throw new Error('Não foi possível consultar a disponibilidade dos produtos. Tente novamente.');
  return Object.fromEntries(data.map(row => [row.product_id, row.sold_out]));
}

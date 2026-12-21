import { afterEach, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { sendOrderToShippingCart } from '@/lib/melhor-envio.server';
afterEach(()=>vi.unstubAllGlobals());
it('não consulta nem envia ao Melhor Envio um pagamento apenas informado',async()=>{
 const q={select:vi.fn().mockReturnThis(),eq:vi.fn().mockReturnThis(),single:vi.fn().mockResolvedValue({data:{status:'payment_reported',cancelled_at:null,cancellation_requested_at:null,shipping_cart_id:null,shipping_submission_state:'idle'},error:null}),update:vi.fn()};
 const db={from:vi.fn().mockReturnValue(q)} as unknown as SupabaseClient<Database>;
 const fetch=vi.fn();vi.stubGlobal('fetch',fetch);
 await sendOrderToShippingCart(db,'order');
 expect(fetch).not.toHaveBeenCalled();expect(q.update).not.toHaveBeenCalled();
});
it('reconfere o pagamento confirmado ao reservar o envio, evitando uma corrida',async()=>{
 let claimed=false;
 const q={select:vi.fn().mockImplementation(()=>claimed?Promise.resolve({data:[],error:null}):q),eq:vi.fn().mockReturnThis(),is:vi.fn().mockReturnThis(),in:vi.fn().mockReturnThis(),single:vi.fn().mockResolvedValue({data:{status:'paid',cancelled_at:null,cancellation_requested_at:null,shipping_cart_id:null,shipping_submission_state:'idle'},error:null}),update:vi.fn().mockImplementation(()=>{claimed=true;return q;})};
 const db={from:vi.fn().mockReturnValue(q)} as unknown as SupabaseClient<Database>;
 const fetch=vi.fn();vi.stubGlobal('fetch',fetch);
 await sendOrderToShippingCart(db,'order');
 expect(q.eq).toHaveBeenCalledWith('status','paid');expect(fetch).not.toHaveBeenCalled();
});
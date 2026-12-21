import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { whatsappConsentMessage } from './whatsapp';
type Db = SupabaseClient<Database>;

export async function requestWhatsAppConsent(db: Db, bagId: string, phone: string, allowed: boolean) {
 const requestId=crypto.randomUUID();
 const now=new Date();
 const {error}=await db.from('whatsapp_consent_requests').upsert({id:requestId,bag_id:bagId,phone,allowed,created_at:now.toISOString(),expires_at:new Date(now.getTime()+30*60*1000).toISOString(),confirmed_at:null},{onConflict:'bag_id'});
 if(error)throw new Error('Não foi possível solicitar a confirmação.');
 return {requestId,phone,allowed,confirmationUrl:`https://wa.me/573219409706?text=${encodeURIComponent(whatsappConsentMessage(requestId,allowed))}`};
}

export async function readWhatsAppConsentStatus(db: Db, bagId: string, requestId: string) {
 const {data,error}=await db.from('whatsapp_consent_requests').select('confirmed_at,expires_at,allowed').eq('id',requestId).eq('bag_id',bagId).maybeSingle();
 if(error)throw new Error('Não foi possível conferir a confirmação.');
 return {confirmed:!!data?.confirmed_at,expired:!!data&&!data.confirmed_at&&Date.parse(data.expires_at)<=Date.now(),allowed:data?.confirmed_at?data.allowed:null};
}
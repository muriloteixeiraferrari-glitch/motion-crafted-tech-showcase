import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { normalizeWhatsAppPhone } from './whatsapp';
export const saveWhatsAppConsent = createServerFn({method:'POST'})
.inputValidator((value:unknown)=>z.object({phone:z.string().max(25).refine(v=>!!normalizeWhatsAppPhone(v),'Informe o WhatsApp com DDD.'),allowed:z.boolean()}).parse(value))
.handler(async({data})=>{
 const {currentBag}=await import('./bag.server');const bag=await currentBag();
 const {requestWhatsAppConsent}=await import('./whatsapp-consent.server');
 return requestWhatsAppConsent(bag.db,bag.id,normalizeWhatsAppPhone(data.phone)!,data.allowed);
});
export const getWhatsAppConsentStatus=createServerFn({method:'POST'})
.inputValidator((value:unknown)=>z.object({requestId:z.string().uuid()}).parse(value))
.handler(async({data})=>{
 const {currentBag}=await import('./bag.server');const bag=await currentBag();
 const {readWhatsAppConsentStatus}=await import('./whatsapp-consent.server');
 return readWhatsAppConsentStatus(bag.db,bag.id,data.requestId);
});
export const getWhatsAppPanel=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const {data:allowed,error}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(error||!allowed)throw new Error('Acesso exclusivo do lojista.');
 const {supabaseAdmin:db}=await import('@/integrations/supabase/client.server');
 const [settings,messages,inbox]=await Promise.all([db.from('whatsapp_bot_settings').select('*').single(),db.from('whatsapp_outbound_messages').select('id,kind,status,error,created_at').order('created_at',{ascending:false}).limit(10),db.from('whatsapp_webhook_events').select('id',{count:'exact',head:true}).in('event',['whatsapp.message','whatsapp.status']).not('processed_at','is',null)]);
 for(const result of [settings,messages,inbox])if(result.error)throw result.error;
 return {settings:settings.data,messages:messages.data??[],received:inbox.count??0};
});
export const setWhatsAppBot=createServerFn({method:'POST'}).middleware([requireSupabaseAuth])
.inputValidator((v:unknown)=>z.object({enabled:z.boolean(),acknowledged:z.literal(true)}).parse(v)).handler(async({context,data})=>{
 const {data:allowed,error}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(error||!allowed)throw new Error('Acesso exclusivo do lojista.');
 const {supabaseAdmin:db}=await import('@/integrations/supabase/client.server');
 if(data.enabled){
 const {whatsappProvider}=await import('./whatsapp.server');
 const [number,templates,inbox,settings]=await Promise.all([whatsappProvider('/phone_number?fields=display_phone_number'),whatsappProvider('/message_templates?fields=name,status,language&limit=100'),db.from('whatsapp_webhook_events').select('id',{count:'exact',head:true}).in('event',['whatsapp.message','whatsapp.status']).not('processed_at','is',null),db.from('whatsapp_bot_settings').select('account_blocked').single()]);
 if(inbox.error||settings.error)throw inbox.error??settings.error;
 if(normalizeWhatsAppPhone(number.display_phone_number??'')!=='573219409706')throw new Error('Confira o número Business conectado antes de ativar.');
 if(!inbox.count)throw new Error('Publique e envie uma mensagem de teste ao número Business. Ainda não recebemos uma mensagem verificada nesta loja.');
 if(settings.data?.account_blocked)throw new Error('O WhatsApp interrompeu a conexão. Confira o Business antes de ativar.');
 if(!['unnixa_rastreio','unnixa_sacola','unnixa_volte','unnixa_pedido_confirmado'].every(name=>templates.data?.some(t=>t.name===name&&t.status==='APPROVED'&&t.language==='pt_BR')))throw new Error('Os quatro modelos, incluindo o agradecimento do pedido, precisam estar aprovados pelo Meta antes de ativar.');
 }
 const {error:writeError}=await db.from('whatsapp_bot_settings').update({enabled:data.enabled,updated_at:new Date().toISOString()}).eq('id',true);if(writeError)throw writeError;
 return {enabled:data.enabled};
});

export const retryMerchantWhatsApp = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const {data:allowed,error}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});
 if(error||!allowed)throw new Error('Acesso exclusivo do lojista.');
 const {supabaseAdmin:db}=await import('@/integrations/supabase/client.server');
 const {recoverMerchantWhatsApp}=await import('./whatsapp.server');
 return recoverMerchantWhatsApp(db);
});

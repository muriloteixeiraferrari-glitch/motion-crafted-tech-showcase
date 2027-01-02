import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, Json } from '@/integrations/supabase/types';
import { bagItemsSchema } from './bag';
import { itemName,productById, subtotalFor } from './catalog';
import { shippingStatusLabel } from './operations';
import { MERCHANT_PHONE, MERCHANT_SALE_TEMPLATE, merchantSaleEligible, merchantWhatsAppParameters, type MerchantSale } from './merchant-sales';
import { cartCouponAt, isOptOutText, marketingAllowed, normalizeWhatsAppPhone, orderReply, INACTIVE_CUSTOMER_DELAY_MS, canSendCartReminder, canSendInactiveReminder, isWhatsAppConsentMessage } from './whatsapp';
type Db = SupabaseClient<Database>;
type Outbound = Database['public']['Tables']['whatsapp_outbound_messages']['Row'];
const GATEWAY = 'https://connector-gateway.lovable.dev/whatsapp';
export const toJson = (value: unknown): NonNullable<Json> => { const parsed: Json = JSON.parse(JSON.stringify(value)); if (parsed === null) throw new Error("Payload vazio"); return parsed; };
function checked(result: {error: unknown}) { if (result.error) throw result.error; }
export async function botEnabled(db: Db) {
 const {data,error}=await db.from('whatsapp_bot_settings').select('enabled, account_blocked').eq('id',true).single();
 checked({error}); return !!data?.enabled && !data.account_blocked;
}
export async function whatsappProvider(path: string, body?: Json) {
 const key=process.env['WHATSAPP_API_KEY'], auth=process.env['LOVABLE_API_KEY'];
 if(!key || !auth) throw new Error('WhatsApp Business não está conectado.');
 const response=await fetch(`${GATEWAY}${path}`,{method:body?'POST':'GET',signal:AbortSignal.timeout(1400),headers:{Authorization:`Bearer ${auth}`,'X-Connection-Api-Key':key,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
 const text=await response.text();
 if(!response.ok) {console.error(`WhatsApp [${response.status}]: ${text}`); throw new Error(`WhatsApp [${response.status}]: ${text.slice(0,500)}`);}
 return JSON.parse(text) as {messages?:Array<{id:string}>;data?:Array<{name:string;status:string;language:string}>;display_phone_number?:string};
}
export async function processWebhookEvent(db: Db,id:string) {
 const result=await db.rpc('process_whatsapp_inbox',{p_event:id});
 if(result.error) {checked(await db.from('whatsapp_webhook_events').update({processing_error:'Falha no processamento; nova tentativa horária.',next_retry_at:new Date(Date.now()+3600000).toISOString()}).eq('id',id));throw result.error;}
 const confirmation=await db.rpc('confirm_whatsapp_consent',{p_event:id});
 if(confirmation.error){checked(await db.from('whatsapp_webhook_events').update({processed_at:null,processing_error:'Falha na confirmação; nova tentativa horária.',next_retry_at:new Date(Date.now()+3600000).toISOString()}).eq('id',id));throw confirmation.error;}
 return result.data;
}
async function consent(db:Db,phone:string) {
 const {data,error}=await db.from('whatsapp_contacts').select('opted_in_at,opted_out_at').eq('phone',phone).maybeSingle();checked({error});return marketingAllowed(data);
}
export async function queueTrackingUpdates(db:Db) {
 const {data,error}=await db.from('orders').select('id,order_code,customer_phone,shipping_status,tracking_code').eq('whatsapp_notifications',true).eq('status','paid').is('cancelled_at',null).is('archived_at',null).not('shipping_status','is',null).order('tracking_checked_at',{ascending:false}).limit(30);checked({error});
 for(const o of data??[]) {
 const phone=normalizeWhatsAppPhone(o.customer_phone); if(!phone || !o.shipping_status || !await consent(db,phone)) continue;
 await queue(db,`tracking:${o.id}:${o.shipping_status}`,phone,'tracking','unnixa_rastreio',[o.order_code,shippingStatusLabel[o.shipping_status]??o.shipping_status,o.tracking_code??'Ainda não disponível']);
 }
}
async function queue(db:Db,key:string,phone:string,kind:string,name:string,parameters:string[]) {
 checked(await db.from('whatsapp_outbound_messages').upsert({dedupe_key:key,phone,kind,payload:toJson({messaging_product:'whatsapp',to:phone,type:'template',template:{name,language:{code:'pt_BR'},...(parameters.length?{components:[{type:'body',parameters:parameters.map(text=>({type:'text',text:text.slice(0,1000)}))}]}:{})}})},{onConflict:'dedupe_key',ignoreDuplicates:true}));
}
export async function processCartReminders(db:Db) {
 const now=new Date();
 const {data,error}=await db.from('shopping_bags').select('id,items,whatsapp_phone,whatsapp_reminder_at').is('whatsapp_reminded_at',null).lte('whatsapp_reminder_at',now.toISOString()).order('whatsapp_reminder_at').limit(10);checked({error});
 for(const bag of data??[]) {
 const phone=bag.whatsapp_phone; const coupon=cartCouponAt(now); const items=bagItemsSchema.parse(bag.items);
 const {data:paid,error:paidError}=await db.from('orders').select('id').eq('bag_id',bag.id).eq('status','paid').is('cancelled_at',null).limit(1);checked({error:paidError});
 if(!phone||!coupon||!items.length||paid?.length||!await consent(db,phone)) {checked(await db.from('shopping_bags').update({whatsapp_reminder_at:null}).eq('id',bag.id));continue;}
 const {resolveCoupon}=await import('./coupon.server');
 const {data:buyer,error:buyerError}=await db.from('orders').select('user_id').eq('bag_id',bag.id).order('created_at',{ascending:false}).limit(1).maybeSingle();checked({error:buyerError});
 // Skip coupon marketing when known purchase evidence says the buyer cannot use it.
 const offer=await resolveCoupon(db,coupon,subtotalFor(items),{userId:buyer?.user_id??null});
 if(!offer.ok) {checked(await db.from('shopping_bags').update({whatsapp_reminder_at:null}).eq('id',bag.id));continue;}
 await queue(db,`cart:${bag.id}:1`,phone,'cart_reminder','unnixa_sacola',[items.map(i=>{const p=productById(i.productId);return `${i.quantity}x ${p?itemName(p,i.color):'produto'}`}).join(', '),coupon]);
 }
}
async function queueInactive(db:Db) {
 const cutoff=new Date(Date.now()-INACTIVE_CUSTOMER_DELAY_MS).toISOString();
 const {data,error}=await db.from('orders').select('id,customer_phone,paid_at').eq('status','paid').eq('whatsapp_notifications',true).is('cancelled_at',null).lte('paid_at',cutoff).order('paid_at',{ascending:false}).limit(15);checked({error});
 for(const order of data??[]) {
 const phone=normalizeWhatsAppPhone(order.customer_phone);if(!phone||!await consent(db,phone))continue;
 const {data:newer,error:e}=await db.from('orders').select('id,customer_phone').eq('status','paid').in('customer_phone',[phone,phone.startsWith('55')?phone.slice(2):phone]).gt('paid_at',order.paid_at??cutoff).is('cancelled_at',null).limit(1);checked({error:e});
 if(newer?.some(o=>normalizeWhatsAppPhone(o.customer_phone)===phone))continue;
 await queue(db,`inactive:${order.id}`,phone,'inactive','unnixa_volte',[]);
 }
}
async function queueReply(db:Db,messageId?:string) {
 let query=db.from('whatsapp_inbound_messages').select('*').eq('reply_status','pending');
 if(messageId)query=query.eq('id',messageId);else query=query.lte('next_retry_at',new Date().toISOString());
 const {data,error}=await query.order('next_retry_at').limit(1);checked({error});
 const message=data?.[0];if(!message)return;
 // Replies cannot reopen the 24-hour customer service window.
 if(Date.parse(message.received_at)<Date.now()-23*3600000) {checked(await db.from('whatsapp_inbound_messages').update({reply_status:'skipped',reply_error:'Janela de resposta encerrada.'}).eq('id',message.id));return;}
 const payload=message.payload as {text?:{body?:string}};
 let text:string;
 if(isOptOutText(payload.text?.body??'')) text='Tudo bem. Os avisos e lembretes automáticos da Unnixa foram interrompidos neste número. Para voltar, autorize novamente na loja.';
 else if(isWhatsAppConsentMessage(payload.text?.body??'')) {
 const {data:request,error:requestError}=await db.from('whatsapp_consent_requests').select('allowed,confirmed_at').eq('id',(payload.text?.body??'').trim().split(' ')[2]??'').eq('phone',message.phone).maybeSingle();checked({error:requestError});
 text=request?.confirmed_at?(request.allowed?'Número confirmado. Sua autorização para avisos e lembretes da Unnixa foi salva. Responda SAIR para parar.':'Número confirmado. Os avisos e lembretes automáticos foram interrompidos.'):'Não foi possível confirmar. Volte à loja e gere uma nova solicitação usando este mesmo número.';
 } else {
 // Restrict lookup to normalized variants of this verified inbound phone, never a supplied order code.
 const phones=[message.phone, message.phone.startsWith('55')?message.phone.slice(2):message.phone];
 const {data:orders,error:e}=await db.from('orders').select('order_code,status,shipping_status,tracking_code,cancelled_at').in('customer_phone',phones).order('created_at',{ascending:false}).limit(1);checked({error:e});
 text=orderReply(orders?.[0]??null);
 }
 checked(await db.from('whatsapp_outbound_messages').upsert({dedupe_key:`reply:${message.id}`,phone:message.phone,kind:'reply',payload:toJson({messaging_product:'whatsapp',to:message.phone,type:'text',text:{body:text,preview_url:false}})},{onConflict:'dedupe_key',ignoreDuplicates:true}));
 checked(await db.from('whatsapp_inbound_messages').update({next_retry_at:new Date(Date.now()+3600000).toISOString()}).eq('id',message.id));
}
async function eligible(db:Db,row:Outbound) {
 if(row.kind==='merchant_sale') {
   if(row.phone!==MERCHANT_PHONE)return false;
   const {data:contact,error:contactError}=await db.from('whatsapp_contacts').select('opted_in_at,opted_out_at').eq('phone',row.phone).maybeSingle();checked({error:contactError});
   // Owner explicitly requested these notices; SAIR still stops them.
   if(contact?.opted_out_at && (!contact.opted_in_at || contact.opted_out_at>=contact.opted_in_at))return false;
   const [,kind,id]=row.dedupe_key.split(':');
   if(kind==='order') {
     const {data,error}=await db.from('orders').select('status,paid_at,cancelled_at,refund_recorded_at,archived_at').eq('id',id??'').maybeSingle();checked({error});
     return !!data&&merchantSaleEligible(data,'order');
   }
   if(kind==='reservation') {
     const {data,error}=await db.from('reservations').select('status,paid_at,mp_payment_status').eq('id',id??'').maybeSingle();checked({error});
     return !!data&&merchantSaleEligible(data,'reservation');
   }
   return false;
 }
 if(row.kind==='reply') {
 const {data,error}=await db.from('whatsapp_inbound_messages').select('received_at').eq('id',row.dedupe_key.slice(6)).single();checked({error});return !!data&&Date.parse(data.received_at)>Date.now()-23*3600000;
 }
 if(!await consent(db,row.phone))return false;
 if(row.kind==='cart_reminder') {
 const bagId=row.dedupe_key.split(':')[1]??'';
 const {data:bag,error}=await db.from('shopping_bags').select('items,whatsapp_reminder_at,whatsapp_reminded_at').eq('id',bagId).maybeSingle();checked({error});
 const {data:orders,error:e}=await db.from('orders').select('id').eq('bag_id',bagId).eq('status','paid').is('cancelled_at',null).limit(1);checked({error:e});
 return !!bag&&canSendCartReminder({reminderAt:bag.whatsapp_reminder_at,remindedAt:bag.whatsapp_reminded_at,quantity:bagItemsSchema.parse(bag.items).length,hasPaidOrder:!!orders?.length},new Date())&&!!cartCouponAt(new Date());
 }
 const id=row.dedupe_key.split(':')[1]??'';
 const {data:o,error}=await db.from('orders').select('status,paid_at,cancelled_at,refund_recorded_at,archived_at,whatsapp_notifications,shipping_status').eq('id',id).maybeSingle();checked({error});
 if(row.kind==='purchase_thanks' && (!o?.paid_at || o.refund_recorded_at || o.archived_at))return false;
 if(row.kind==='inactive') {
 const {data:latest,error:latestError}=await db.from('orders').select('id,paid_at').eq('status','paid').in('customer_phone',[row.phone,row.phone.startsWith('55')?row.phone.slice(2):row.phone]).is('cancelled_at',null).order('paid_at',{ascending:false}).limit(1);checked({error:latestError});
 if(!canSendInactiveReminder({latestOrderId:latest?.[0]?.id??null,queuedOrderId:id,paidAt:latest?.[0]?.paid_at??null},new Date()))return false;
 }
 return !!o&&o.status==='paid'&&!o.cancelled_at&&o.whatsapp_notifications&&(row.kind!=='tracking'||o.shipping_status===row.dedupe_key.split(':')[2]);
}
async function dispatch(db:Db,row:Outbound) {
 // Never replay provider-accepted work or an unresolved claim, even if a caller loaded stale work.
 if(row.provider_message_id || (row.status!=='pending' && !(row.status==='failed' && row.next_retry_at)))return;
 if(!await eligible(db,row)) {checked(await db.from('whatsapp_outbound_messages').update({status:'skipped',next_retry_at:null}).eq('id',row.id));return;}
 if(row.kind!=='reply') {
 const templates=await whatsappProvider('/message_templates?fields=name,status,language&limit=100');
 const template=(row.payload as {template?:{name?:string}}).template?.name;
 if(!templates.data?.some(t=>t.name===template&&t.status==='APPROVED'&&t.language==='pt_BR')) {checked(await db.from('whatsapp_outbound_messages').update({next_retry_at:new Date(Date.now()+86400000).toISOString(),error:'Modelo aguardando aprovação do Meta.'}).eq('id',row.id));return;}
 }
 // Persist an unresolved claim BEFORE network I/O: only one caller can send, and a crashed worker never blindly resends.
 const {data:claim,error}=await db.from('whatsapp_outbound_messages').update({status:'failed',error:'Resultado incerto; envio reservado, conferir antes de reenviar.',next_retry_at:null,attempts:row.attempts+1}).eq('id',row.id).eq('status',row.status).eq('attempts',row.attempts).select('id');checked({error});if(!claim?.length)return;
 let result:Awaited<ReturnType<typeof whatsappProvider>>;
 try {result=await whatsappProvider('/messages',row.payload);} catch(e) {
 const msg=e instanceof Error?e.message:'Resultado incerto';
 // Explicit provider rejection is retryable; transport/timeouts remain unresolved to prevent duplicate sends.
 const rejected=/WhatsApp \[4\d\d\]/.test(msg);
 checked(await db.from('whatsapp_outbound_messages').update({error:msg,status:'failed',failed_at:new Date().toISOString(),next_retry_at:rejected&&row.attempts<2?new Date(Date.now()+86400000).toISOString():null}).eq('id',row.id));return;
 }
 const providerId=result.messages?.[0]?.id;
 if(!providerId) {checked(await db.from('whatsapp_outbound_messages').update({error:'Resultado incerto: resposta sem identificador.'}).eq('id',row.id));return;}
 checked(await db.from('whatsapp_outbound_messages').update({provider_message_id:providerId,status:'accepted',accepted_at:new Date().toISOString(),error:null}).eq('id',row.id));
 checked(await db.rpc('reconcile_whatsapp_statuses',{p_id:providerId}));
 if(row.kind==='reply')checked(await db.from('whatsapp_inbound_messages').update({reply_status:'accepted',reply_provider_message_id:providerId}).eq('id',row.dedupe_key.slice(6)));
 if(row.kind==='cart_reminder')checked(await db.from('shopping_bags').update({whatsapp_reminded_at:new Date().toISOString(),whatsapp_reminder_at:null}).eq('id',row.dedupe_key.split(':')[1]??''));
}
export async function recoverWhatsApp(db:Db) {
 const {data,error}=await db.from('whatsapp_webhook_events').select('id').is('processed_at',null).lte('next_retry_at',new Date().toISOString()).order('next_retry_at').limit(3);checked({error});
 for(const ev of data??[])await processWebhookEvent(db,ev.id).catch(e=>console.error('WhatsApp recovery',e));
 if(!await botEnabled(db))return {enabled:false,events:data?.length??0};
 const {data:messages,error:e}=await db.from('whatsapp_outbound_messages').select('*').is('provider_message_id',null).or('status.eq.pending,and(status.eq.failed,next_retry_at.not.is.null)').or(`next_retry_at.is.null,next_retry_at.lte.${new Date().toISOString()}`).order('created_at').limit(1);checked({error:e});
 const row=messages?.[0];if(row)await dispatch(db,row);
 // Dispatch durable work before preparing slow reminders; they must not starve pending sale notices.
 await queueReply(db);
 await processCartReminders(db);
 await queueInactive(db);
 await queueTrackingUpdates(db);
 return {enabled:true,events:data?.length??0};
}
export async function replyToInbound(db:Db,messageId:string) {
 if(!await botEnabled(db))return;
 await queueReply(db,messageId);
 const {data,error}=await db.from('whatsapp_outbound_messages').select('*').eq('dedupe_key',`reply:${messageId}`).eq('status','pending').maybeSingle();checked({error});if(data)await dispatch(db,data);
}
/** The order trigger persists this work atomically; failures remain recoverable by the hourly job. */
export async function sendPurchaseThanks(db:Db,orderId:string) {
 if(!await botEnabled(db))return;
 const {data,error}=await db.from('whatsapp_outbound_messages').select('*').eq('dedupe_key',`thanks:${orderId}`).eq('status','pending').maybeSingle();checked({error});
 if(data)await dispatch(db,data);
}
/** Shares the signed inbox, atomic send claim and hourly recovery; never switches the bot on. */
export async function sendMerchantSaleWhatsApp(db:Db,sale:MerchantSale) {
 const key=`merchant:${sale.kind}:${sale.id}`;
 await queue(db,key,MERCHANT_PHONE,'merchant_sale',MERCHANT_SALE_TEMPLATE,merchantWhatsAppParameters(sale));
 if(!await botEnabled(db))return;
 const {data,error}=await db.from('whatsapp_outbound_messages').select('*').eq('dedupe_key',key).eq('status','pending').maybeSingle();checked({error});
 if(data)await dispatch(db,data);
}

/** Recover only a known-unsent owner notice; never retry an ambiguous send. */
export async function recoverMerchantWhatsApp(db:Db) {
 if(!await botEnabled(db))throw new Error('Ative o robô para enviar avisos de venda.');
 const {data,error}=await db.from('whatsapp_outbound_messages').select('*').eq('kind','merchant_sale').eq('status','pending').is('provider_message_id',null).order('created_at').limit(1);checked({error});
 const row=data?.[0];if(!row)return {message:'Não há avisos de venda aguardando envio. Avisos já aceitos ou com resultado incerto não são reenviados.'};
 await dispatch(db,row);
 const result=await db.from('whatsapp_outbound_messages').select('status').eq('id',row.id).single();checked(result);
 return {message:result.data?.status==='accepted'?'Aviso aceito pelo WhatsApp. A entrega será atualizada em Últimos avisos.':result.data?.status==='skipped'?'Este aviso não pode mais ser enviado; confira o estado da venda.':'O aviso ainda não foi enviado. Confira os modelos e a conexão.'};
}

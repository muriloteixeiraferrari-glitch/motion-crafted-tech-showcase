import { createFileRoute } from '@tanstack/react-router';
import { verifyWebhookRequest } from '@lovable.dev/webhooks-js';
export const Route=createFileRoute('/api/public/whatsapp/webhook')({
  staticData: { sitemap: false },server:{handlers:{POST:async({request})=>{
 const key=process.env['WHATSAPP_API_KEY'];if(!key)return new Response('Configuration unavailable',{status:503});
 const delivery=request.headers.get('x-lovable-delivery')?.trim(),event=request.headers.get('x-lovable-event')?.trim();
 if(!delivery||!event||delivery.length>200||event.length>200)return new Response('Missing headers',{status:400});
 let payload:unknown;
 try {({payload}=await verifyWebhookRequest({req:request,secret:key,maxBodyBytes:4*1024*1024}));}catch{return new Response('Unauthorized',{status:401});}
 try {
 const {supabaseAdmin:db}=await import('@/integrations/supabase/client.server');
 const {toJson,processWebhookEvent}=await import('@/lib/whatsapp.server');
 const {error}=await db.from('whatsapp_webhook_events').upsert({delivery_id:delivery,event,payload:toJson(payload)},{onConflict:'delivery_id',ignoreDuplicates:true});if(error)throw error;
 const {data,error:readError}=await db.from('whatsapp_webhook_events').select('id,processed_at').eq('delivery_id',delivery).single();if(readError)throw readError;
 if(!data.processed_at)await processWebhookEvent(db,data.id);
 if(event==='whatsapp.message'){
 const messages=(payload as {entry?:Array<{changes?:Array<{value?:{messages?:Array<{id:string}>}}>} >}).entry?.[0]?.changes?.[0]?.value?.messages;
 if(messages?.[0]) {const {replyToInbound}=await import('@/lib/whatsapp.server');await replyToInbound(db,messages[0].id).catch(error=>console.error('WhatsApp reply pending for recovery',error));}
 }
 return new Response('ok');
 }catch(error){console.error('WhatsApp durable receipt failed',error);return new Response('retry',{status:503});}
}}}});

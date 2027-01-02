// @vitest-environment node
import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { sendPurchaseThanks } from '@/lib/whatsapp.server';

let enabled=true, approved=true, consent=true;
let templateName='unnixa_pedido_confirmado';
let order={status:'paid',paid_at:'2026-12-21T00:00:00Z',cancelled_at:null as string|null,refund_recorded_at:null as string|null,archived_at:null as string|null,whatsapp_notifications:true,shipping_status:null};
const writes=vi.fn(),rpc=vi.fn();
function client(){
 return {rpc,from:(table:string)=>{
  let update=false;
  const row={id:'message',dedupe_key:'thanks:order',kind:'purchase_thanks',phone:'5516999990000',status:'pending',attempts:0,payload:{template:{name:templateName}}};
  const result=()=>({error:null,data:table==='whatsapp_bot_settings'?{enabled,account_blocked:false}:table==='whatsapp_contacts'?{opted_in_at:consent?'2026-12-21T00:00:00Z':null,opted_out_at:null}:table==='orders'?order:update?[{id:'message'}]:row});
  const q={select:vi.fn().mockImplementation(()=>q),eq:vi.fn().mockImplementation(()=>q),update:vi.fn().mockImplementation((value:unknown)=>{update=true;writes(value);return q;}),single:vi.fn().mockImplementation(async()=>result()),maybeSingle:vi.fn().mockImplementation(async()=>result()),then:(resolve:(v:unknown)=>unknown)=>Promise.resolve(result()).then(resolve)};
  return q;
 }} as unknown as SupabaseClient<Database>;
}
let provider:ReturnType<typeof vi.fn>;
beforeEach(()=>{
 enabled=true;approved=true;consent=true;order={status:'paid',paid_at:'2026-12-21T00:00:00Z',cancelled_at:null,refund_recorded_at:null,archived_at:null,whatsapp_notifications:true,shipping_status:null};
 templateName='unnixa_pedido_confirmado';
 writes.mockReset();rpc.mockReset().mockResolvedValue({error:null});
 vi.stubEnv('WHATSAPP_API_KEY','test-only');vi.stubEnv('LOVABLE_API_KEY','test-only');
 provider=vi.fn(async(url:string)=>new Response(JSON.stringify(url.includes('/message_templates')?{data:[{name:templateName,language:'pt_BR',status:approved?'APPROVED':'PENDING'}]}:{messages:[{id:'provider-id'}]})));
 vi.stubGlobal('fetch',provider);
});
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
it('preserva o robô desligado sem chamar o WhatsApp',async()=>{
 enabled=false;await sendPurchaseThanks(client(),'order');expect(provider).not.toHaveBeenCalled();
});
it('aguarda aprovação do modelo e conserva o aviso para recuperação',async()=>{
 approved=false;await sendPurchaseThanks(client(),'order');expect(provider).toHaveBeenCalledTimes(1);
 expect(writes).toHaveBeenCalledWith(expect.objectContaining({next_retry_at:expect.any(String),error:'Modelo aguardando aprovação do Meta.'}));
});
it('grava aceite com identificador e concilia callbacks sem confundir aceite com entrega',async()=>{
 await sendPurchaseThanks(client(),'order');expect(provider).toHaveBeenCalledTimes(2);
 expect(writes).toHaveBeenCalledWith(expect.objectContaining({status:'accepted',provider_message_id:'provider-id'}));
 expect(rpc).toHaveBeenCalledWith('reconcile_whatsapp_statuses',{p_id:'provider-id'});
});
it('confere novamente a autorização antes do envio',async()=>{
 consent=false;await sendPurchaseThanks(client(),'order');expect(provider).not.toHaveBeenCalled();
 expect(writes).toHaveBeenCalledWith({status:'skipped',next_retry_at:null});
});
it.each(['cancelled_at','refund_recorded_at','archived_at'] as const)('não envia se %s surgir depois da confirmação',async(field)=>{
 order[field]='2026-12-21T01:00:00Z';await sendPurchaseThanks(client(),'order');expect(provider).not.toHaveBeenCalled();
});
it('não envia se a confirmação foi revertida',async()=>{
 order.status='awaiting_payment';await sendPurchaseThanks(client(),'order');expect(provider).not.toHaveBeenCalled();
});
it('novo agradecimento de retirada aguarda aprovação sem enviar nem reservar tentativa',async()=>{
 templateName='unnixa_retirada_obrigado_v2';approved=false;
 await sendPurchaseThanks(client(),'order');
 expect(provider).toHaveBeenCalledTimes(1);
 expect(writes).not.toHaveBeenCalledWith(expect.objectContaining({attempts:expect.any(Number)}));
});
it('envia o modelo de retirada aprovado e concilia a mesma mensagem',async()=>{
 templateName='unnixa_retirada_obrigado_v2';
 await sendPurchaseThanks(client(),'order');
 expect(provider).toHaveBeenCalledWith(expect.stringContaining('/messages'),expect.objectContaining({body:expect.stringContaining(templateName)}));
 expect(rpc).toHaveBeenCalledWith('reconcile_whatsapp_statuses',{p_id:'provider-id'});
});
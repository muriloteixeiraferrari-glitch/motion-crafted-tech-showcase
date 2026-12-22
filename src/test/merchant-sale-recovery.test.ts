// @vitest-environment node
import { afterEach,expect,it,vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { recoverMerchantWhatsApp } from '@/lib/whatsapp.server';
import { MERCHANT_PHONE,MERCHANT_SALE_TEMPLATE } from '@/lib/merchant-sales';
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
it('recupera um aviso pendente, salva aceitação e não repete o envio',async()=>{
 let state='pending';const calls:string[]=[];
 vi.stubEnv('WHATSAPP_API_KEY','test-only');vi.stubEnv('LOVABLE_API_KEY','test-only');
 vi.stubGlobal('fetch',vi.fn(async(url:string)=>{calls.push(url);return new Response(JSON.stringify(url.includes('/message_templates')?{data:[{name:MERCHANT_SALE_TEMPLATE,status:'APPROVED',language:'pt_BR'}]}:{messages:[{id:'verified-provider-id'}]}));}));
 const db={rpc:vi.fn(async()=>({error:null})),from:(table:string)=>{
  let listed=false,updating=false;
  const row=()=>({id:'notice',phone:MERCHANT_PHONE,kind:'merchant_sale',dedupe_key:'merchant:order:order',status:state,attempts:0,payload:{template:{name:MERCHANT_SALE_TEMPLATE}}});
  const result=()=>({error:null,data:table==='whatsapp_bot_settings'?{enabled:true,account_blocked:false}:table==='whatsapp_contacts'?null:table==='orders'?{status:'paid',paid_at:'2026-12-22',cancelled_at:null}:updating?[{id:'notice'}]:listed?state==='pending'?[row()]:[]:row()});
  const q={select:()=>q,eq:()=>q,is:()=>q,order:()=>q,limit:()=>{listed=true;return q;},update:(value:{status?:string})=>{updating=true;if(value.status)state=value.status;return q;},single:async()=>result(),maybeSingle:async()=>result(),then:(resolve:(v:unknown)=>unknown)=>Promise.resolve(result()).then(resolve)};return q;
 }} as unknown as SupabaseClient<Database>;
 expect((await recoverMerchantWhatsApp(db)).message).toContain('aceito');
 expect(state).toBe('accepted');expect(db.rpc).toHaveBeenCalledWith('reconcile_whatsapp_statuses',{p_id:'verified-provider-id'});
 expect((await recoverMerchantWhatsApp(db)).message).toContain('Não há');
 expect(calls.filter(url=>url.endsWith('/messages'))).toHaveLength(1);
});

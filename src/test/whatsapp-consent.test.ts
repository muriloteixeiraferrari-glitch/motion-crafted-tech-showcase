// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { requestWhatsAppConsent, readWhatsAppConsentStatus } from '@/lib/whatsapp-consent.server';
import { vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';

const bag='11111111-1111-4111-8111-111111111111';
const request='22222222-2222-4222-8222-222222222222';
const event='33333333-3333-4333-8333-333333333333';
const phone='5516999990000';
let db:PGlite;
beforeAll(async()=>{
 db=new PGlite();
 await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
 CREATE TABLE shopping_bags(id uuid PRIMARY KEY,items jsonb DEFAULT '[]',whatsapp_phone text,whatsapp_reminder_at timestamptz);
 CREATE TABLE whatsapp_webhook_events(id uuid PRIMARY KEY,event text,payload jsonb,processed_at timestamptz);
 CREATE TABLE whatsapp_inbound_messages(id text PRIMARY KEY,phone text,payload jsonb,received_at timestamptz DEFAULT now());
 CREATE TABLE whatsapp_contacts(phone text PRIMARY KEY,opted_in_at timestamptz,opted_out_at timestamptz,updated_at timestamptz DEFAULT now());
 CREATE TABLE orders(bag_id uuid,customer_phone text,whatsapp_notifications boolean DEFAULT false);`);
 await db.exec(readFileSync('drizzle/migrations/0018_verify_whatsapp_consent_by_inbound_message.sql','utf8'));
},20000);
afterAll(async()=>{await db?.close();});
beforeEach(async()=>{
 await db.exec('TRUNCATE whatsapp_consent_requests,shopping_bags,whatsapp_webhook_events,whatsapp_inbound_messages,whatsapp_contacts,orders CASCADE');
 await db.query("INSERT INTO shopping_bags(id,items) VALUES($1,'[{\"quantity\":1}]')",[bag]);
});
async function fixture(sender=phone,action='AUTORIZAR',allowed=true,expired=false,processed=true){
 await db.query('INSERT INTO whatsapp_consent_requests(id,bag_id,phone,allowed,created_at,expires_at) VALUES($1,$2,$3,$4,now()-interval \'1 minute\',now()+CASE WHEN $5 THEN interval \'-1 minute\' ELSE interval \'30 minutes\' END)',[request,bag,phone,allowed,expired]);
 await db.query('INSERT INTO whatsapp_inbound_messages(id,phone,payload) VALUES($1,$2,$3)', ['message',sender,JSON.stringify({text:{body:`UNNIXA ${action} ${request}`}})]);
 await db.query('INSERT INTO whatsapp_webhook_events(id,event,payload,processed_at) VALUES($1,$2,$3,CASE WHEN $4 THEN now() ELSE NULL END)',[event,'whatsapp.message',JSON.stringify({entry:[{changes:[{value:{messages:[{id:'message'}]}}]}]}),processed]);
}
async function confirm(){return (await db.query<{count:number}>('SELECT confirm_whatsapp_consent($1) AS count',[event])).rows[0]?.count;}
describe('Confirmação pelo número remetente verificado',()=>{
 it('não autoriza outro número, mesmo com o código correto',async()=>{
  await fixture('5516999990001');expect(await confirm()).toBe(0);
  expect((await db.query('SELECT * FROM whatsapp_contacts')).rows).toHaveLength(0);
 });
 it('não confirma solicitações expiradas',async()=>{
  await fixture(phone,'AUTORIZAR',true,true);expect(await confirm()).toBe(0);
 });
 it('não aceita mensagem sem processamento do recebimento verificado',async()=>{
  await fixture(phone,'AUTORIZAR',true,false,false);expect(await confirm()).toBe(0);
 });
 it('não troca a escolha armazenada pelo texto da mensagem',async()=>{
  await fixture(phone,'PARAR',true);expect(await confirm()).toBe(0);
 });
 it('confirma uma única vez e agenda somente a própria sacola',async()=>{
  await fixture();expect(await confirm()).toBe(1);expect(await confirm()).toBe(0);
  const contact=(await db.query<{opted_in_at:string}>('SELECT opted_in_at FROM whatsapp_contacts')).rows[0];expect(contact?.opted_in_at).toBeTruthy();
  const saved=(await db.query<{whatsapp_phone:string;hours:number}>('SELECT whatsapp_phone,extract(epoch FROM (whatsapp_reminder_at-now()))/3600 AS hours FROM shopping_bags')).rows[0];
  expect(saved?.whatsapp_phone).toBe(phone);expect(Number(saved?.hours)).toBeCloseTo(8,1);
 });
 it('permite interromper mensagens somente a partir do próprio número',async()=>{
  await fixture(phone,'PARAR',false);expect(await confirm()).toBe(1);
  expect((await db.query<{opted_out_at:string}>('SELECT opted_out_at FROM whatsapp_contacts')).rows[0]?.opted_out_at).toBeTruthy();
 });
 it('nega acesso direto dos visitantes e clientes à confirmação',async()=>{
  const rows=await db.query<{anon_denied:boolean;customer_denied:boolean}>("SELECT NOT has_function_privilege('anon','confirm_whatsapp_consent(uuid)','EXECUTE') AS anon_denied,NOT has_function_privilege('authenticated','confirm_whatsapp_consent(uuid)','EXECUTE') AS customer_denied");
  expect(rows.rows[0]).toEqual({anon_denied:true,customer_denied:true});
 });
});
describe('Solicitação pública não altera autorizações globais',()=>{
 it('grava apenas uma solicitação vinculada à sacola, sem enviar mensagens',async()=>{
  const upsert=vi.fn().mockResolvedValue({error:null});const from=vi.fn().mockReturnValue({upsert});
  const client={from} as unknown as SupabaseClient<Database>;
  const result=await requestWhatsAppConsent(client,bag,phone,true);
  expect(from).toHaveBeenCalledExactlyOnceWith('whatsapp_consent_requests');
  expect(upsert).toHaveBeenCalledWith(expect.objectContaining({bag_id:bag,phone,allowed:true,confirmed_at:null}),{onConflict:'bag_id'});
  expect(new URL(result.confirmationUrl).searchParams.get('text')).toBe(`UNNIXA AUTORIZAR ${result.requestId}`);
 });
 it('consulta o estado apenas dentro da sacola do solicitante',async()=>{
  const q={select:vi.fn().mockReturnThis(),eq:vi.fn().mockReturnThis(),maybeSingle:vi.fn().mockResolvedValue({data:null,error:null})};
  const client={from:vi.fn().mockReturnValue(q)} as unknown as SupabaseClient<Database>;
  expect(await readWhatsAppConsentStatus(client,bag,request)).toEqual({confirmed:false,expired:false,allowed:null});
  expect(q.eq).toHaveBeenCalledWith('bag_id',bag);expect(q.eq).toHaveBeenCalledWith('id',request);
 });
});
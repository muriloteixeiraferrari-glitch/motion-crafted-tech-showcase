// @vitest-environment node
import { beforeAll, beforeEach, afterAll, it, expect } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';

let db:PGlite;
beforeAll(async()=>{
 db=new PGlite();
 await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
 CREATE TABLE delivery_quotes(id int PRIMARY KEY,shipping_service_id text,shipping_service text,min_business_days int,max_business_days int);
 CREATE TABLE whatsapp_contacts(phone text PRIMARY KEY,opted_in_at timestamptz,opted_out_at timestamptz);
 CREATE TABLE orders(id int PRIMARY KEY,quote_id int,order_code text,customer_name text,customer_phone text,status text DEFAULT 'awaiting_payment',paid_at timestamptz,cancelled_at timestamptz,refund_recorded_at timestamptz,archived_at timestamptz,whatsapp_notifications boolean DEFAULT true);
 CREATE TABLE whatsapp_outbound_messages(dedupe_key text UNIQUE,phone text,kind text,payload jsonb);
 `);
 await db.exec(readFileSync('drizzle/migrations/0019_queue_paid_order_whatsapp_thanks.sql','utf8'));
 await db.exec(readFileSync('drizzle/migrations/0024_pickup_whatsapp_thank_you.sql','utf8'));
},20000);
afterAll(async()=>{await db?.close();});
beforeEach(async()=>{
 await db.exec(`TRUNCATE orders,delivery_quotes,whatsapp_contacts,whatsapp_outbound_messages;
 INSERT INTO delivery_quotes VALUES(1,'correios','PAC',3,5);
 INSERT INTO whatsapp_contacts VALUES('5516999990000',now(),NULL);
 INSERT INTO orders(id,quote_id,order_code,customer_name,customer_phone) VALUES(1,1,'NEX-TEST','Maria','5516999990000');`);
});
const pay=()=>db.exec("UPDATE orders SET status='paid',paid_at=now() WHERE id=1");
async function queued(){return (await db.query<{payload:{template:{components:Array<{parameters:Array<{text:string}>}>}}}>('SELECT payload FROM whatsapp_outbound_messages')).rows;}
it('aguarda confirmação: informar pagamento não agradece',async()=>{
 await db.exec("UPDATE orders SET status='payment_reported' WHERE id=1");expect(await queued()).toHaveLength(0);
 await pay();expect(await queued()).toHaveLength(1);
});
it('usa nome, pedido e somente o prazo da cotação após postagem',async()=>{
 await pay();const p=(await queued())[0]?.payload.template.components[0]?.parameters;
 expect(p?.map(v=>v.text)).toEqual(['Maria','NEX-TEST','prazo estimado de 3 a 5 dias úteis após a postagem pela transportadora']);
});
it('somente retirada usa o novo agradecimento sem parâmetros de prazo da transportadora',async()=>{
 await db.exec("UPDATE delivery_quotes SET shipping_service_id='unnixa-pickup',min_business_days=0,max_business_days=0");
 await pay();
 const rows = (await db.query<{payload:{template:{name:string;components?:unknown}}}>('SELECT payload FROM whatsapp_outbound_messages')).rows;
 expect(rows[0]?.payload.template.name).toBe('unnixa_retirada_obrigado_v2');
 expect(rows[0]?.payload.template.components).toBeUndefined();
});
it('não troca agradecimento já registrado nem cria outro após atualizar o pedido',async()=>{
 await pay();
 await db.exec("UPDATE delivery_quotes SET shipping_service_id='unnixa-pickup'; UPDATE orders SET status='awaiting_payment'; UPDATE orders SET status='paid'");
 const rows=(await db.query<{payload:{template:{name:string}}}>('SELECT payload FROM whatsapp_outbound_messages')).rows;
 expect(rows).toHaveLength(1);expect(rows[0]?.payload.template.name).toBe('unnixa_pedido_confirmado');
});
it('não inventa prazo quando a cotação está indisponível',async()=>{
 await db.exec('DELETE FROM delivery_quotes');await pay();
 expect((await queued())[0]?.payload.template.components[0]?.parameters[2]?.text).toContain('previsão ainda não está disponível');
});
it('não duplica mesmo com repetição da confirmação',async()=>{
 await pay();await pay();await db.exec("UPDATE orders SET status='awaiting_payment'; UPDATE orders SET status='paid'");
 expect(await queued()).toHaveLength(1);
});
it.each(['cancelled_at','refund_recorded_at','archived_at'])('não agradece pedido com %s',async(field)=>{
 await db.exec(`UPDATE orders SET ${field}=now()`);await pay();expect(await queued()).toHaveLength(0);
});
it('exige autorização confirmada no pedido',async()=>{
 await db.exec('UPDATE orders SET whatsapp_notifications=false');await pay();expect(await queued()).toHaveLength(0);
});
it('respeita SAIR e ausência de consentimento',async()=>{
 await db.exec("UPDATE whatsapp_contacts SET opted_out_at=now()+interval '1 minute'");await pay();expect(await queued()).toHaveLength(0);
 await db.exec("DELETE FROM whatsapp_contacts; UPDATE orders SET status='awaiting_payment'");await pay();expect(await queued()).toHaveLength(0);
});
it('não envia para telefone inválido nem pagamento sem data confirmada',async()=>{
 await db.exec("UPDATE orders SET customer_phone='123'");await pay();expect(await queued()).toHaveLength(0);
 await db.exec("UPDATE orders SET customer_phone='5516999990000',status='awaiting_payment',paid_at=NULL; UPDATE orders SET status='paid'");expect(await queued()).toHaveLength(0);
});
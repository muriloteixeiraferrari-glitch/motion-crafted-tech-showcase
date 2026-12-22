// @vitest-environment node
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { expect, it } from 'vitest';
const stockMigrations = ['0021_excel_stock_checkout.sql', '0022_release_expired_stock_holds.sql']
 .map(name => readFileSync(`drizzle/migrations/${name}`, 'utf8')).join('\n');
const stockTables = `CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
 CREATE TABLE orders(id uuid DEFAULT gen_random_uuid(),order_code text,quote_id uuid,bag_id uuid,user_id uuid,customer_name text,customer_phone text,customer_document text,customer_email text,whatsapp_notifications boolean,subtotal_cents int,shipping_cents int,total_cents int,coupon_code text,discount_cents int,status text DEFAULT 'awaiting_payment',created_at timestamptz DEFAULT now(),mp_expires_at timestamptz,cancelled_at timestamptz,refund_recorded_at timestamptz);
 CREATE TABLE order_items(order_id uuid,product_id text,product_name text,unit_price_cents int,quantity int,line_total_cents int);
 CREATE FUNCTION excel_sales_totals() RETURNS jsonb LANGUAGE sql AS $$SELECT '{}'::jsonb$$;`;
it('reserva duas unidades atomicamente, recusa a terceira e libera após cancelamento',async()=>{
 const db=new PGlite();
 try {
  await db.exec(stockTables);
  await db.exec(stockMigrations);
  const order={order_code:'TEST',quote_id:'00000000-0000-0000-0000-000000000001',bag_id:'00000000-0000-0000-0000-000000000002',customer_name:'Teste',customer_phone:'000',subtotal_cents:100,shipping_cents:0,total_cents:100,discount_cents:0};
  const item=(quantity:number)=>[{product_id:'p',product_name:'Produto',unit_price_cents:50,quantity,line_total_cents:quantity*50}];
  const save=async(quantity:number)=> (await db.query<{result:{id?:string;error?:string;available?:number}}>(`SELECT create_stock_order($1,$2,'{"p":2}','{}',now()) result`,[JSON.stringify(order),JSON.stringify(item(quantity))])).rows[0]?.result;
  expect(await save(3)).toEqual({error:'STOCK_LIMIT',product:'Produto',available:2});
  const results=await Promise.all([save(2),save(1)]);
  expect(results.filter(r=>r?.id)).toHaveLength(1);expect(results.filter(r=>r?.error==='STOCK_LIMIT')).toHaveLength(1);
  expect((await db.query<{q:number}>('SELECT sum(quantity)::int q FROM order_items')).rows[0]?.q).toBe(2);
  await db.exec("UPDATE orders SET status='cancelled',cancelled_at=now()");expect(await save(1)).toHaveProperty('id');
  await expect(db.query(`SELECT create_stock_order($1,$2,'{"p":2}','{}',now()-interval '2 minutes')`,[JSON.stringify(order),JSON.stringify(item(1))])).rejects.toThrow('STOCK_UNAVAILABLE');
  await db.exec(`CREATE OR REPLACE FUNCTION excel_sales_totals() RETURNS jsonb LANGUAGE sql AS $$SELECT '{"p":1}'::jsonb$$;`);
  const available=await db.query<{s:Record<string,number>}>(`SELECT excel_stock_available('{"p":2}','{}') s`);expect(available.rows[0]?.s).toEqual({p:0});
  const applied=await db.query<{s:Record<string,number>}>(`SELECT excel_stock_available('{"p":2}','{"p":1}') s`);expect(applied.rows[0]?.s).toEqual({p:1});
 } finally{await db.close();}
},60000);

it('libera reservas abandonadas após o vencimento e mantém pagamentos informados para conferência',async()=>{
 const db=new PGlite();
 try {
  await db.exec(stockTables);
  await db.exec(stockMigrations);
  await db.exec(`INSERT INTO orders(id,order_code,status,created_at,mp_expires_at) VALUES
   ('00000000-0000-0000-0000-000000000011','EXPIRED','awaiting_payment',now()-interval '2 days',now()-interval '1 day'),
   ('00000000-0000-0000-0000-000000000012','LEGACY','awaiting_payment',now()-interval '2 days',NULL),
   ('00000000-0000-0000-0000-000000000013','ACTIVE','awaiting_payment',now(),NULL),
   ('00000000-0000-0000-0000-000000000014','REPORTED','payment_reported',now()-interval '2 days',now()-interval '1 day');
   INSERT INTO order_items(order_id,product_id,product_name,quantity)
   SELECT id,'p','Produto',1 FROM orders;`);
  const available=await db.query<{s:Record<string,number>}>(`SELECT excel_stock_available('{"p":4}','{}') s`);
  expect(available.rows[0]?.s).toEqual({p:2});
  await db.exec("UPDATE orders SET status='cancelled',cancelled_at=now() WHERE order_code='REPORTED'");
  const afterReview=await db.query<{s:Record<string,number>}>(`SELECT excel_stock_available('{"p":4}','{}') s`);
  expect(afterReview.rows[0]?.s).toEqual({p:3});
 } finally{await db.close();}
},60000);

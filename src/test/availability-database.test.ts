// @vitest-environment node
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { expect, it } from 'vitest';
it('somente admin altera esgotado e novos pedidos bloqueados não passam', async () => {
 const db = new PGlite();
 try {
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth;
   CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT '00000000-0000-0000-0000-000000000001'::uuid $$;
   CREATE FUNCTION public.has_role(uuid,text) RETURNS boolean LANGUAGE sql AS $$SELECT current_setting('test.admin',true)='yes'$$;
   GRANT USAGE ON SCHEMA auth TO authenticated; GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated;
   CREATE TABLE public.order_items(product_id text);`);
  await db.exec(readFileSync('drizzle/migrations/0023_merchant_product_availability.sql','utf8'));
  await expect(db.exec("INSERT INTO order_items VALUES ('fone-inova-tws')")).rejects.toThrow('PRODUCT_SOLD_OUT');
  await db.exec("SET ROLE authenticated; SET test.admin='no'; UPDATE product_availability SET sold_out=false WHERE product_id='fone-inova-tws'; RESET ROLE;");
  expect((await db.query<{sold_out:boolean}>("SELECT sold_out FROM product_availability WHERE product_id='fone-inova-tws'")).rows[0]?.sold_out).toBe(true);
  await db.exec("SET ROLE authenticated; SET test.admin='yes'; UPDATE product_availability SET sold_out=false WHERE product_id='fone-inova-tws'; RESET ROLE; INSERT INTO order_items VALUES ('fone-inova-tws');");
  expect((await db.query('SELECT * FROM order_items')).rows).toHaveLength(1);
  await db.exec("SET ROLE authenticated; UPDATE product_availability SET sold_out=true WHERE product_id='fone-inova-tws'; RESET ROLE;");
  expect((await db.query('SELECT * FROM order_items')).rows).toHaveLength(1);
  await expect(db.exec("INSERT INTO order_items VALUES ('fone-inova-tws')")).rejects.toThrow('PRODUCT_SOLD_OUT');
 } finally {await db.close();}
},60000);

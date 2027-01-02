// @vitest-environment node
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { expect, it } from 'vitest';
import { allProducts } from '@/lib/catalog';
import { stockChangeSchema, stockSnapshot } from '@/lib/store-stock';

it('deixa em zero o que ainda não foi contado', () => {
  const { stock, applied } = stockSnapshot([{ product_id: 'altomex-4-em-1', on_hand: 3, applied: 2 }]);
  expect(stock['altomex-4-em-1']).toBe(3); expect(applied).toEqual({ 'altomex-4-em-1': 2 });
  expect(Object.keys(stock)).toHaveLength(allProducts.length); expect(stock['fone-inova-tws']).toBe(0);
});
it('recusa quantidade negativa, quebrada ou de produto inexistente', () => {
  for (const input of [{ productId: 'altomex-4-em-1', quantity: -1 }, { productId: 'altomex-4-em-1', quantity: 1.5 }, { productId: 'nada', quantity: 1 }]) expect(stockChangeSchema.safeParse(input).success).toBe(false);
});
it('desconta só as vendas posteriores à contagem e marca zero como esgotado', async () => {
  const db = new PGlite();
  try {
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE TABLE sales(total int); INSERT INTO sales VALUES (5);
      CREATE TABLE product_availability(product_id text PRIMARY KEY, sold_out boolean NOT NULL DEFAULT false);
      CREATE TABLE orders(id uuid,status text,created_at timestamptz,mp_expires_at timestamptz,cancelled_at timestamptz,refund_recorded_at timestamptz);
      CREATE TABLE order_items(order_id uuid,product_id text,quantity int);
      CREATE FUNCTION excel_sales_totals() RETURNS jsonb LANGUAGE sql AS $$SELECT jsonb_build_object('p',total) FROM sales$$;`);
    const stockSql = readFileSync('drizzle/migrations/0021_excel_stock_checkout.sql', 'utf8');
    await db.exec(stockSql.slice(0, stockSql.indexOf('CREATE FUNCTION public.create_stock_order')));
    await db.exec(readFileSync('cloudflare/database/0001_store_stock.sql', 'utf8'));
    const left = async () => (await db.query<{ s: Record<string, number> }>(`SELECT excel_stock_available(jsonb_object_agg(product_id,on_hand),jsonb_object_agg(product_id,applied)) s FROM store_stock`)).rows[0]?.s['p'];
    const soldOut = async () => (await db.query<{ sold_out: boolean }>(`SELECT sold_out FROM product_availability WHERE product_id='p'`)).rows[0]?.sold_out;
    await db.exec(`SELECT record_store_stock('p',4)`); expect(await left()).toBe(4); expect(await soldOut()).toBe(false);
    await db.exec(`UPDATE sales SET total=7`); expect(await left()).toBe(2);
    await db.exec(`SELECT record_store_stock('p',0)`); expect(await left()).toBe(0); expect(await soldOut()).toBe(true);
    await expect(db.query(`SELECT record_store_stock('p',-1)`)).rejects.toThrow('INVALID_QUANTITY');
  } finally { await db.close(); }
}, 60000);

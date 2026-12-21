// @vitest-environment node
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { expect, it } from 'vitest';

it('conta só pagamentos novos confirmados e mantém arquivos fora da regra de vendas', async () => {
  const db = new PGlite();
  try {
    await db.exec(`CREATE TABLE excel_sales_sync(id boolean, started_at timestamptz);
      INSERT INTO excel_sales_sync VALUES(true,'2026-12-21T02:21:00Z');
      CREATE TABLE orders(id int,status text,paid_at timestamptz,refund_recorded_at timestamptz,archived_at timestamptz);
      CREATE TABLE order_items(order_id int,product_id text,quantity int);
      CREATE TABLE reservations(product_id text,quantity int,paid_at timestamptz,mp_payment_status text,status text);
      INSERT INTO orders VALUES
      (1,'paid','2026-12-20',NULL,NULL),
      (2,'pending',NULL,NULL,NULL),
      (3,'paid','2026-12-21T03:00Z',NULL,NULL),
      (4,'paid','2026-12-21T04:00Z',NULL,'2026-12-21T05:00Z'),
      (5,'cancelled','2026-12-21T03:00Z',NULL,NULL),
      (6,'paid','2026-12-21T03:00Z','2026-12-21T04:00Z',NULL);
      INSERT INTO order_items VALUES(1,'altomex-4-em-1',8),(2,'altomex-4-em-1',9),(3,'altomex-4-em-1',2),(4,'altomex-4-em-1',1),(5,'altomex-4-em-1',4),(6,'altomex-4-em-1',5);
      INSERT INTO reservations VALUES
      ('fone-inova-tws',1,'2026-12-21T03:00Z','approved','paid'),
      ('fone-inova-tws',5,'2026-12-20','approved','paid'),
      ('fone-inova-tws',3,'2026-12-21T03:00Z','pending','pending'),
      ('fone-inova-tws',2,'2026-12-21T03:00Z','approved','cancelled');`);
    const migration = readFileSync('drizzle/migrations/0020_excel_sales_sync_state.sql', 'utf8');
    const functionSql = migration.match(/CREATE FUNCTION public\.excel_sales_totals\(\)[\s\S]*?\$\$;/)?.[0];
    if (!functionSql) throw new Error('Função de totais ausente');
    await db.exec(functionSql);
    const result = await db.query<{totals: Record<string, number>}>('SELECT excel_sales_totals() totals');
    expect(result.rows[0]?.totals).toEqual({ 'altomex-4-em-1': 3, 'fone-inova-tws': 1 });
  } finally { await db.close(); }
});
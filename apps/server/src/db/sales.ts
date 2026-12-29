import type { SaleRecord } from '@store-layout/core';
import type { Db } from './connection.ts';

export interface ProductSalesRow {
  productId: number;
  sku: string;
  name: string;
  category: string;
  units: number;
}

export interface SalesPeriod {
  from: string | null;
  to: string | null;
}

/** Replaces sales with the same store, date and product. Run inside a transaction. */
export function saveSales(db: Db, storeId: number, records: readonly SaleRecord[]): void {
  const statement = db.prepare(
    `INSERT INTO sales (store_id, date, product_id, units)
     VALUES (?, ?, (SELECT id FROM products WHERE sku = ?), ?)
     ON CONFLICT (store_id, date, product_id) DO UPDATE SET units = excluded.units`,
  );
  for (const { date, sku, units } of records) statement.run(storeId, date, sku, units);
}

export function salesByProduct(db: Db, storeId: number): ProductSalesRow[] {
  return db
    .prepare(
      `SELECT p.id AS productId, p.sku, p.name, p.category, SUM(s.units) AS units
       FROM sales s JOIN products p ON p.id = s.product_id
       WHERE s.store_id = ?
       GROUP BY p.id ORDER BY units DESC, p.name`,
    )
    .all(storeId) as unknown as ProductSalesRow[];
}

export function salesPeriod(db: Db, storeId: number): SalesPeriod {
  return db
    .prepare('SELECT MIN(date) AS "from", MAX(date) AS "to" FROM sales WHERE store_id = ?')
    .get(storeId) as unknown as SalesPeriod;
}

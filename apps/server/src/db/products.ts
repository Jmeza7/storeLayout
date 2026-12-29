import type { Product, ProductInput } from '@store-layout/core';
import type { Db } from './connection.ts';

const SELECT = `SELECT id, sku, name, category, storage, width_cm AS widthCm, height_cm AS heightCm,
  depth_cm AS depthCm, units_per_case AS unitsPerCase FROM products`;

export function listProducts(db: Db): Product[] {
  return db.prepare(`${SELECT} ORDER BY category, name`).all() as unknown as Product[];
}

export function findProduct(db: Db, id: number): Product | undefined {
  return db.prepare(`${SELECT} WHERE id = ?`).get(id) as unknown as Product | undefined;
}

export function findProductBySku(db: Db, sku: string): Product | undefined {
  return db.prepare(`${SELECT} WHERE sku = ?`).get(sku) as unknown as Product | undefined;
}

export function insertProduct(db: Db, p: ProductInput): number {
  const result = db
    .prepare(
      `INSERT INTO products (sku, name, category, storage, width_cm, height_cm, depth_cm, units_per_case)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(p.sku, p.name, p.category, p.storage, p.widthCm, p.heightCm, p.depthCm, p.unitsPerCase);
  return Number(result.lastInsertRowid);
}

export function updateProduct(db: Db, id: number, p: ProductInput): void {
  db.prepare(
    `UPDATE products SET sku = ?, name = ?, category = ?, storage = ?, width_cm = ?, height_cm = ?,
       depth_cm = ?, units_per_case = ? WHERE id = ?`,
  ).run(p.sku, p.name, p.category, p.storage, p.widthCm, p.heightCm, p.depthCm, p.unitsPerCase, id);
}

export function deleteProduct(db: Db, id: number): void {
  db.prepare('DELETE FROM products WHERE id = ?').run(id);
}

export function productHasSales(db: Db, id: number): boolean {
  return db.prepare('SELECT 1 FROM sales WHERE product_id = ? LIMIT 1').get(id) !== undefined;
}

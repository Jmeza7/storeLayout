import { createGrid, type CellChange, type CellType, type Store } from '@store-layout/core';
import type { Db } from './connection.ts';

export type StoreSummary = Pick<Store, 'id' | 'name' | 'width' | 'height'>;

export function listStores(db: Db): StoreSummary[] {
  return db.prepare('SELECT id, name, width, height FROM stores ORDER BY id').all() as unknown as StoreSummary[];
}

export function findStore(db: Db, id: number): Store | undefined {
  const row = db.prepare('SELECT id, name, width, height FROM stores WHERE id = ?').get(id) as unknown as
    | StoreSummary
    | undefined;
  if (!row) return undefined;

  const store: Store = { ...row, ...createGrid(row.width, row.height) };
  const cells = db.prepare('SELECT x, y, type FROM cells WHERE store_id = ?').all(id) as unknown as CellChange[];
  for (const { x, y, type } of cells) {
    const cellRow = store.cells[y];
    if (cellRow) cellRow[x] = type;
  }
  return store;
}

export function insertStore(db: Db, name: string, width: number, height: number): number {
  const result = db.prepare('INSERT INTO stores (name, width, height) VALUES (?, ?, ?)').run(name, width, height);
  return Number(result.lastInsertRowid);
}

/** Cells outside the new size are dropped. Run inside a transaction. */
export function updateStore(db: Db, id: number, name: string, width: number, height: number): void {
  db.prepare('UPDATE stores SET name = ?, width = ?, height = ? WHERE id = ?').run(name, width, height, id);
  db.prepare('DELETE FROM cells WHERE store_id = ? AND (x >= ? OR y >= ?)').run(id, width, height);
}

export function deleteStore(db: Db, id: number): void {
  db.prepare('DELETE FROM stores WHERE id = ?').run(id);
}

/** Run inside a transaction. */
export function saveCells(db: Db, storeId: number, changes: readonly { x: number; y: number; type: CellType }[]): void {
  const clear = db.prepare('DELETE FROM cells WHERE store_id = ? AND x = ? AND y = ?');
  const insert = db.prepare('INSERT INTO cells (store_id, x, y, type) VALUES (?, ?, ?, ?)');
  for (const { x, y, type } of changes) {
    clear.run(storeId, x, y);
    if (type !== 'aisle') insert.run(storeId, x, y, type);
  }
}

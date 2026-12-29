import type { Level, Rect, Shelf, ShelfStructure, ShelfType } from '@store-layout/core';
import type { Db } from './connection.ts';

export interface ShelfPlacement extends Rect {
  name: string;
  type: ShelfType;
}

type ShelfRow = Omit<Shelf, 'levels'>;

interface SlotRow {
  shelfId: number;
  levelId: number;
  heightCm: number;
  id: number;
  widthCm: number;
  productId: number | null;
  stock: number;
}

const SHELF_COLUMNS = `s.id, s.store_id AS storeId, s.name, s.type, s.x, s.y, s.w, s.h,
  s.width_cm AS widthCm, s.depth_cm AS depthCm`;

export function listShelves(db: Db, storeId: number): Shelf[] {
  return loadShelves(db, 's.store_id = ?', storeId);
}

export function findShelf(db: Db, id: number): Shelf | undefined {
  return loadShelves(db, 's.id = ?', id)[0];
}

export function findShelfBySlot(db: Db, slotId: number): Shelf | undefined {
  return loadShelves(
    db,
    's.id = (SELECT l.shelf_id FROM levels l JOIN slots sl ON sl.level_id = l.id WHERE sl.id = ?)',
    slotId,
  )[0];
}

export function listShelvesWithProduct(db: Db, productId: number): Shelf[] {
  return loadShelves(
    db,
    's.id IN (SELECT l.shelf_id FROM levels l JOIN slots sl ON sl.level_id = l.id WHERE sl.product_id = ?)',
    productId,
  );
}

/** Run inside a transaction. */
export function insertShelf(db: Db, storeId: number, shelf: ShelfPlacement, structure: ShelfStructure): number {
  const result = db
    .prepare(
      `INSERT INTO shelves (store_id, name, type, x, y, w, h, width_cm, depth_cm)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      storeId,
      shelf.name,
      shelf.type,
      shelf.x,
      shelf.y,
      shelf.w,
      shelf.h,
      structure.widthCm,
      structure.depthCm,
    );
  const id = Number(result.lastInsertRowid);
  insertLevels(db, id, structure);
  return id;
}

export function updateShelfPlacement(db: Db, id: number, shelf: ShelfPlacement): void {
  db.prepare('UPDATE shelves SET name = ?, type = ?, x = ?, y = ?, w = ?, h = ? WHERE id = ?').run(
    shelf.name,
    shelf.type,
    shelf.x,
    shelf.y,
    shelf.w,
    shelf.h,
    id,
  );
}

/** Replaces all levels and slots. Run inside a transaction, on a shelf without products. */
export function replaceStructure(db: Db, id: number, structure: ShelfStructure): void {
  db.prepare('UPDATE shelves SET width_cm = ?, depth_cm = ? WHERE id = ?').run(
    structure.widthCm,
    structure.depthCm,
    id,
  );
  db.prepare('DELETE FROM levels WHERE shelf_id = ?').run(id);
  insertLevels(db, id, structure);
}

export function deleteShelf(db: Db, id: number): void {
  db.prepare('DELETE FROM shelves WHERE id = ?').run(id);
}

export function saveSlot(db: Db, slotId: number, productId: number | null, stock: number): void {
  db.prepare('UPDATE slots SET product_id = ?, stock = ? WHERE id = ?').run(productId, stock, slotId);
}

function insertLevels(db: Db, shelfId: number, structure: ShelfStructure): void {
  const insertLevel = db.prepare('INSERT INTO levels (shelf_id, position, height_cm) VALUES (?, ?, ?)');
  const insertSlot = db.prepare('INSERT INTO slots (level_id, position, width_cm) VALUES (?, ?, ?)');
  structure.levels.forEach((level, position) => {
    const levelId = insertLevel.run(shelfId, position, level.heightCm).lastInsertRowid;
    level.slots.forEach((slot, slotPosition) => insertSlot.run(levelId, slotPosition, slot.widthCm));
  });
}

/** `where` must be a constant from this file, never user input. */
function loadShelves(db: Db, where: string, param: number): Shelf[] {
  const shelfRows = db
    .prepare(`SELECT ${SHELF_COLUMNS} FROM shelves s WHERE ${where} ORDER BY s.id`)
    .all(param) as unknown as ShelfRow[];
  const slotRows = db
    .prepare(
      `SELECT s.id AS shelfId, l.id AS levelId, l.height_cm AS heightCm,
              sl.id, sl.width_cm AS widthCm, sl.product_id AS productId, sl.stock
       FROM shelves s
       JOIN levels l ON l.shelf_id = s.id
       JOIN slots sl ON sl.level_id = l.id
       WHERE ${where}
       ORDER BY s.id, l.position, sl.position`,
    )
    .all(param) as unknown as SlotRow[];

  const shelves = new Map(shelfRows.map((row): [number, Shelf] => [row.id, { ...row, levels: [] }]));
  let level: Level | undefined;
  for (const { shelfId, levelId, heightCm, ...slot } of slotRows) {
    if (level?.id !== levelId) {
      level = { id: levelId, heightCm, slots: [] };
      shelves.get(shelfId)?.levels.push(level);
    }
    level.slots.push(slot);
  }
  return [...shelves.values()];
}

import { readFileSync } from 'node:fs';
import { parseSalesCsv, replenishmentList } from '@store-layout/core';
import { describe, expect, it } from 'vitest';
import { openDatabase } from '../src/db/connection.ts';
import { listProducts } from '../src/db/products.ts';
import { listShelves } from '../src/db/shelves.ts';
import { listStores } from '../src/db/stores.ts';
import { isEmpty, seedDatabase } from '../src/seed/seed.ts';

describe('seed', () => {
  it('creates 1 store, 10 shelves and 60 products, some of them low on stock', () => {
    const db = openDatabase(':memory:');
    expect(isEmpty(db)).toBe(true);
    seedDatabase(db);
    const [store] = listStores(db);
    const shelves = listShelves(db, store!.id);
    const products = listProducts(db);
    expect([listStores(db).length, shelves.length, products.length]).toEqual([1, 10, 60]);
    expect(replenishmentList(shelves, products).length).toBeGreaterThan(5);
  });

  it('starts again with reset instead of duplicating data', () => {
    const db = openDatabase(':memory:');
    seedDatabase(db);
    seedDatabase(db, { reset: true });
    expect([listStores(db).length, listProducts(db).length]).toEqual([1, 60]);
  });

  it('matches the example sales file', () => {
    const db = openDatabase(':memory:');
    seedDatabase(db);
    const csv = readFileSync(new URL('../../../examples/sales.csv', import.meta.url), 'utf8');
    const { records, errors } = parseSalesCsv(csv, new Set(listProducts(db).map((p) => p.sku)));
    expect(errors).toEqual([]);
    expect(records).toHaveLength(420);
  });
});

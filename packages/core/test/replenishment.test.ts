import { describe, expect, it } from 'vitest';
import { replenishmentList, validateThreshold } from '../src/index.ts';
import { cube, shelfWith } from './fixtures.ts';

describe('replenishmentList', () => {
  it('includes slots strictly below the threshold', () => {
    const shelf = shelfWith(1, [
      { widthCm: 100, productId: 1, stock: 3 },
      { widthCm: 100, productId: 1, stock: 2 },
      { widthCm: 100, productId: 1, stock: 10 },
    ]);
    expect(replenishmentList([shelf], [cube(1)], 30).map((i) => i.slotId)).toEqual([12]);
  });
  it('uses 30 % by default', () => {
    const shelf = shelfWith(1, [
      { widthCm: 100, productId: 1, stock: 2 },
      { widthCm: 100, productId: 1, stock: 3 },
    ]);
    expect(replenishmentList([shelf], [cube(1)])).toHaveLength(1);
  });
  it('ignores empty slots', () => {
    expect(replenishmentList([shelfWith(1, [{ widthCm: 100, productId: null }])], [cube(1)], 100)).toEqual([]);
  });
  it('reports location, missing units and full cases that fit', () => {
    const shelf = shelfWith(2, [
      { widthCm: 10, productId: null },
      { widthCm: 100, productId: 1, stock: 1 },
    ]);
    expect(replenishmentList([shelf], [cube(1)])[0]).toMatchObject({
      shelfName: 'Shelf 2',
      levelNumber: 1,
      slotNumber: 2,
      sku: 'P-1',
      capacity: 10,
      missingUnits: 9,
      fullCases: 2,
    });
  });
  it('reports 0 full cases when a case is bigger than the free space', () => {
    const shelf = shelfWith(1, [{ widthCm: 100, productId: 1 }]);
    expect(replenishmentList([shelf], [cube(1, { unitsPerCase: 24 })])[0]?.fullCases).toBe(0);
  });
  it('sorts by fill level, emptiest first, across shelves', () => {
    const shelves = [
      shelfWith(1, [{ widthCm: 100, productId: 1, stock: 2 }]),
      shelfWith(2, [
        { widthCm: 200, productId: 1, stock: 2 },
        { widthCm: 50, productId: 1, stock: 0 },
      ]),
    ];
    expect(replenishmentList(shelves, [cube(1)]).map((i) => i.slotId)).toEqual([22, 21, 11]);
  });
  it('handles the 0 % and 100 % limits', () => {
    const shelf = shelfWith(1, [
      { widthCm: 100, productId: 1, stock: 0 },
      { widthCm: 100, productId: 1, stock: 9 },
      { widthCm: 100, productId: 1, stock: 10 },
    ]);
    expect(replenishmentList([shelf], [cube(1)], 0)).toEqual([]);
    expect(replenishmentList([shelf], [cube(1)], 100).map((i) => i.slotId)).toEqual([11, 12]);
  });
});

describe('validateThreshold', () => {
  it.each([0, 30, 100])('accepts %d', (n) => expect(validateThreshold(n)).toEqual([]));
  it.each([-1, 101, Number.NaN])('rejects %d', (n) => expect(validateThreshold(n)).toHaveLength(1));
});

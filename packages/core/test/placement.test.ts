import { describe, expect, it } from 'vitest';
import { isStorageCompatible, validatePlacement, validateStock } from '../src/index.ts';

const slot = { widthCm: 30, heightCm: 20, depthCm: 40 };
const milk = { name: 'Milk', storage: 'refrigerated', widthCm: 10, heightCm: 20, depthCm: 10 } as const;
const fridge = { dimensions: slot, shelfType: 'refrigerated', occupiedBy: null } as const;
const codes = (errors: { code: string }[]) => errors.map((e) => e.code);

describe('isStorageCompatible', () => {
  it.each([
    ['ambient', 'normal', true],
    ['ambient', 'refrigerated', true],
    ['ambient', 'frozen', true],
    ['refrigerated', 'normal', false],
    ['refrigerated', 'refrigerated', true],
    ['refrigerated', 'frozen', false],
    ['frozen', 'normal', false],
    ['frozen', 'refrigerated', false],
    ['frozen', 'frozen', true],
  ] as const)('%s product on a %s shelf: %s', (storage, shelf, expected) => {
    expect(isStorageCompatible(storage, shelf)).toBe(expected);
  });
});

describe('validatePlacement', () => {
  it('accepts a product that fits, in a free slot of the right type', () => {
    expect(validatePlacement(milk, fridge)).toEqual([]);
  });
  it('lists every side that does not fit', () => {
    expect(validatePlacement({ ...milk, widthCm: 31, heightCm: 20.5 }, fridge)).toEqual([
      {
        code: 'DOES_NOT_FIT',
        message: '"Milk" does not fit in this slot: width 31 cm > 30 cm, height 20.5 cm > 20 cm.',
      },
    ]);
  });
  it('explains a storage mismatch', () => {
    expect(validatePlacement(milk, { ...fridge, shelfType: 'normal' })).toEqual([
      {
        code: 'WRONG_STORAGE',
        message: '"Milk" must be kept on a refrigerated shelf, but this shelf is normal.',
      },
    ]);
  });
  it('rejects an occupied slot and names its product', () => {
    const errors = validatePlacement(milk, { ...fridge, occupiedBy: 'Butter' });
    expect(codes(errors)).toEqual(['SLOT_OCCUPIED']);
    expect(errors[0]?.message).toContain('Butter');
  });
  it('reports all broken rules together', () => {
    const errors = validatePlacement(
      { ...milk, depthCm: 50 },
      { dimensions: slot, shelfType: 'frozen', occupiedBy: 'Butter' },
    );
    expect(codes(errors)).toEqual(['SLOT_OCCUPIED', 'DOES_NOT_FIT', 'WRONG_STORAGE']);
  });
});

describe('validateStock', () => {
  it.each([0, 12])('accepts %d of 12 units', (stock) => {
    expect(validateStock(stock, milk, slot)).toEqual([]);
  });
  it('rejects stock over capacity', () => {
    expect(codes(validateStock(13, milk, slot))).toEqual(['OVER_CAPACITY']);
  });
  it.each([-1, 1.5, Number.NaN])('rejects %d', (stock) => {
    expect(codes(validateStock(stock, milk, slot))).toEqual(['INVALID_VALUE']);
  });
});

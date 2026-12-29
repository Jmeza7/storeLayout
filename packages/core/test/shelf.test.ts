import { describe, expect, it } from 'vitest';
import { locateSlots, validateShelfStructure } from '../src/index.ts';

const codes = (errors: { code: string }[]) => errors.map((e) => e.code);
const level = (heightCm: number, ...widths: number[]) => ({
  heightCm,
  slots: widths.map((widthCm) => ({ widthCm })),
});

describe('validateShelfStructure', () => {
  it('accepts slots that fill the shelf exactly', () => {
    expect(validateShelfStructure({ widthCm: 100, depthCm: 40, levels: [level(30, 50, 50)] })).toEqual([]);
  });
  it('ignores floating-point noise in the width sum', () => {
    expect(validateShelfStructure({ widthCm: 0.3, depthCm: 40, levels: [level(30, 0.1, 0.2)] })).toEqual([]);
  });
  it('reports which level is too wide', () => {
    const errors = validateShelfStructure({
      widthCm: 100,
      depthCm: 40,
      levels: [level(30, 100), level(30, 60, 41)],
    });
    expect(codes(errors)).toEqual(['LEVEL_TOO_WIDE']);
    expect(errors[0]?.message).toBe('Level 2 slots add up to 101 cm but the shelf is 100 cm wide.');
  });
  it('rejects shelves without levels and levels without slots', () => {
    expect(codes(validateShelfStructure({ widthCm: 100, depthCm: 40, levels: [] }))).toEqual(['INVALID_VALUE']);
    expect(codes(validateShelfStructure({ widthCm: 100, depthCm: 40, levels: [level(30)] }))).toEqual([
      'INVALID_VALUE',
    ]);
  });
  it('rejects non-positive measurements', () => {
    const errors = validateShelfStructure({ widthCm: 100, depthCm: 0, levels: [level(-1, 0)] });
    expect(codes(errors)).toEqual(['INVALID_VALUE', 'INVALID_VALUE', 'INVALID_VALUE']);
  });
});

describe('locateSlots', () => {
  it('numbers slots and combines slot, level and shelf measurements', () => {
    const slot = (id: number, widthCm: number) => ({ id, widthCm, productId: null, stock: 0 });
    const located = locateSlots({
      depthCm: 40,
      levels: [
        { id: 1, heightCm: 30, slots: [slot(1, 50)] },
        { id: 2, heightCm: 25, slots: [slot(2, 20), slot(3, 60)] },
      ],
    });
    expect(located.map((s) => [s.slot.id, s.levelNumber, s.slotNumber])).toEqual([
      [1, 1, 1],
      [2, 2, 1],
      [3, 2, 2],
    ]);
    expect(located[2]?.dimensions).toEqual({ widthCm: 60, heightCm: 25, depthCm: 40 });
  });
});

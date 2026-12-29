import { describe, expect, it } from 'vitest';
import { facing, slotCapacity } from '../src/index.ts';

const dims = (widthCm: number, heightCm: number, depthCm: number) => ({ widthCm, heightCm, depthCm });

describe('slotCapacity', () => {
  it('multiplies whole packages along each side', () => {
    expect(facing(dims(10, 12, 7), dims(60, 40, 50))).toEqual({ across: 6, high: 3, deep: 7 });
    expect(slotCapacity(dims(10, 12, 7), dims(60, 40, 50))).toBe(126);
  });
  it('holds one unit on an exact fit', () => {
    expect(slotCapacity(dims(60, 40, 50), dims(60, 40, 50))).toBe(1);
  });
  it('is 0 when any side is too big, without rotating the package', () => {
    expect(slotCapacity(dims(30, 10, 10), dims(20, 40, 50))).toBe(0);
    expect(slotCapacity(dims(10, 41, 10), dims(20, 40, 50))).toBe(0);
    expect(slotCapacity(dims(10, 10, 51), dims(20, 40, 50))).toBe(0);
  });
  it('handles decimal measurements without losing a unit', () => {
    expect(slotCapacity(dims(0.1, 1, 1), dims(0.3, 1, 1))).toBe(3);
    expect(slotCapacity(dims(6.6, 11, 6.6), dims(66, 33, 39.6))).toBe(10 * 3 * 6);
  });
});

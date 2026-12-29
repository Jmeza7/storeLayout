import { describe, expect, it } from 'vitest';
import {
  createGrid,
  rectsOverlap,
  validateCellChanges,
  validateGridSize,
  validateResize,
  validateShelfPosition,
} from '../src/index.ts';

const codes = (errors: { code: string }[]) => errors.map((e) => e.code);
const shelf = { name: 'A1', x: 2, y: 2, w: 1, h: 3 };

describe('createGrid', () => {
  it('creates independent rows of aisle cells', () => {
    const grid = createGrid(3, 2);
    grid.cells[0]![0] = 'wall';
    expect(grid.cells).toEqual([
      ['wall', 'aisle', 'aisle'],
      ['aisle', 'aisle', 'aisle'],
    ]);
  });
});

describe('validateGridSize', () => {
  it.each([[1, 1], [100, 100]])('accepts %d × %d', (w, h) => {
    expect(validateGridSize(w, h)).toEqual([]);
  });
  it.each([[0, 5], [5, 101], [2.5, 5], [Number.NaN, 5]])('rejects %d × %d', (w, h) => {
    expect(codes(validateGridSize(w, h))).toEqual(['INVALID_VALUE']);
  });
});

describe('rectsOverlap', () => {
  it('detects shared cells', () => {
    expect(rectsOverlap(shelf, { x: 0, y: 4, w: 3, h: 1 })).toBe(true);
  });
  it('allows rectangles that only share an edge', () => {
    expect(rectsOverlap(shelf, { x: 3, y: 2, w: 1, h: 3 })).toBe(false);
    expect(rectsOverlap(shelf, { x: 2, y: 5, w: 1, h: 1 })).toBe(false);
  });
});

describe('validateShelfPosition', () => {
  it('accepts a shelf on free aisle cells touching the store edge', () => {
    expect(validateShelfPosition(createGrid(5, 5), { x: 4, y: 0, w: 1, h: 5 }, [shelf])).toEqual([]);
  });
  it.each([
    { x: -1, y: 0, w: 1, h: 1 },
    { x: 4, y: 0, w: 2, h: 1 },
    { x: 0, y: 4, w: 1, h: 2 },
  ])('rejects a shelf outside the store: %o', (rect) => {
    expect(codes(validateShelfPosition(createGrid(5, 5), rect, []))).toEqual(['OUT_OF_BOUNDS']);
  });
  it.each([
    { x: 0, y: 0, w: 0, h: 1 },
    { x: 0.5, y: 0, w: 1, h: 1 },
  ])('rejects an invalid rectangle: %o', (rect) => {
    expect(codes(validateShelfPosition(createGrid(5, 5), rect, []))).toEqual(['INVALID_VALUE']);
  });
  it.each(['wall', 'entrance', 'checkout'] as const)('rejects a shelf on a %s cell', (type) => {
    const grid = createGrid(5, 5);
    grid.cells[1]![1] = type;
    const errors = validateShelfPosition(grid, { x: 0, y: 0, w: 2, h: 2 }, []);
    expect(codes(errors)).toEqual(['CELL_NOT_FREE']);
    expect(errors[0]?.message).toContain(`(1, 1) is ${type === 'entrance' ? 'an' : 'a'} ${type}`);
  });
  it('names every shelf it overlaps', () => {
    const others = [shelf, { name: 'B1', x: 3, y: 2, w: 1, h: 1 }];
    const errors = validateShelfPosition(createGrid(5, 5), { x: 2, y: 2, w: 2, h: 1 }, others);
    expect(codes(errors)).toEqual(['SHELF_OVERLAP', 'SHELF_OVERLAP']);
    expect(errors[1]?.message).toContain('B1');
  });
});

describe('validateCellChanges', () => {
  const grid = createGrid(5, 5);
  it('accepts changes on free cells and aisle under a shelf', () => {
    expect(
      validateCellChanges(grid, [shelf], [
        { x: 0, y: 0, type: 'wall' },
        { x: 2, y: 2, type: 'aisle' },
      ]),
    ).toEqual([]);
  });
  it('rejects cells outside the store or under a shelf', () => {
    expect(
      codes(
        validateCellChanges(grid, [shelf], [
          { x: 5, y: 0, type: 'wall' },
          { x: 2, y: 4, type: 'checkout' },
        ]),
      ),
    ).toEqual(['OUT_OF_BOUNDS', 'CELL_NOT_FREE']);
  });
});

describe('validateResize', () => {
  it('accepts a size that still contains every shelf', () => {
    expect(validateResize([shelf], 3, 5)).toEqual([]);
  });
  it('rejects a size that would cut a shelf off', () => {
    const errors = validateResize([shelf], 3, 4);
    expect(codes(errors)).toEqual(['OUT_OF_BOUNDS']);
    expect(errors[0]?.message).toContain('A1');
  });
  it('rejects an invalid size', () => {
    expect(codes(validateResize([], 0, 4))).toEqual(['INVALID_VALUE']);
  });
});

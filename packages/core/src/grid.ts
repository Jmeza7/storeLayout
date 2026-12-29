import { domainError, type DomainError } from './result.ts';
import type { CellType, Grid, Rect } from './types.ts';

export const MAX_GRID_SIZE = 100;

export interface NamedRect extends Rect {
  name: string;
}

export interface CellChange {
  x: number;
  y: number;
  type: CellType;
}

export function createGrid(width: number, height: number): Grid {
  return {
    width,
    height,
    cells: Array.from({ length: height }, () => Array.from({ length: width }, (): CellType => 'aisle')),
  };
}

export function validateGridSize(width: number, height: number): DomainError[] {
  const valid = (n: number) => Number.isInteger(n) && n >= 1 && n <= MAX_GRID_SIZE;
  return valid(width) && valid(height)
    ? []
    : [
        domainError(
          'INVALID_VALUE',
          `Store width and height must be whole numbers between 1 and ${MAX_GRID_SIZE} cells.`,
        ),
      ];
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

export function rectContains(rect: Rect, x: number, y: number): boolean {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

function isInside(rect: Rect, width: number, height: number): boolean {
  return rect.x >= 0 && rect.y >= 0 && rect.x + rect.w <= width && rect.y + rect.h <= height;
}

/** A shelf must stand on aisle cells, inside the store, without touching another shelf's cells. */
export function validateShelfPosition(grid: Grid, rect: Rect, others: readonly NamedRect[]): DomainError[] {
  if (![rect.x, rect.y, rect.w, rect.h].every(Number.isInteger) || rect.w < 1 || rect.h < 1) {
    return [domainError('INVALID_VALUE', 'Shelf position and size must be whole cells, at least 1 × 1.')];
  }
  if (!isInside(rect, grid.width, grid.height)) {
    return [
      domainError('OUT_OF_BOUNDS', `The shelf does not fit inside the ${grid.width} × ${grid.height} store.`),
    ];
  }

  const errors: DomainError[] = [];
  const blocked = findBlockedCell(grid, rect);
  if (blocked) {
    errors.push(
      domainError(
        'CELL_NOT_FREE',
        `Cell (${blocked.x}, ${blocked.y}) is ${describeCell(blocked.type)}; shelves can only stand on aisle cells.`,
      ),
    );
  }
  for (const other of others) {
    if (rectsOverlap(rect, other)) {
      errors.push(domainError('SHELF_OVERLAP', `The shelf overlaps "${other.name}".`));
    }
  }
  return errors;
}

export function validateCellChanges(
  grid: Grid,
  shelves: readonly NamedRect[],
  changes: readonly CellChange[],
): DomainError[] {
  const errors: DomainError[] = [];
  for (const { x, y, type } of changes) {
    if (grid.cells[y]?.[x] === undefined) {
      errors.push(domainError('OUT_OF_BOUNDS', `Cell (${x}, ${y}) is outside the store.`));
      continue;
    }
    const shelf = type === 'aisle' ? undefined : shelves.find((s) => rectContains(s, x, y));
    if (shelf) {
      errors.push(domainError('CELL_NOT_FREE', `Cell (${x}, ${y}) is under shelf "${shelf.name}".`));
    }
  }
  return errors;
}

/** Shrinking a store may drop cells, but never a shelf. */
export function validateResize(shelves: readonly NamedRect[], width: number, height: number): DomainError[] {
  const sizeErrors = validateGridSize(width, height);
  if (sizeErrors.length > 0) return sizeErrors;
  return shelves
    .filter((shelf) => !isInside(shelf, width, height))
    .map((shelf) =>
      domainError('OUT_OF_BOUNDS', `Shelf "${shelf.name}" would be outside a ${width} × ${height} store.`),
    );
}

function findBlockedCell(grid: Grid, rect: Rect): CellChange | undefined {
  for (let y = rect.y; y < rect.y + rect.h; y++) {
    for (let x = rect.x; x < rect.x + rect.w; x++) {
      const type = grid.cells[y]?.[x];
      if (type !== undefined && type !== 'aisle') return { x, y, type };
    }
  }
  return undefined;
}

function describeCell(type: CellType): string {
  return type === 'entrance' || type === 'aisle' ? `an ${type}` : `a ${type}`;
}

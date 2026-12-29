import { slotCapacity } from './capacity.ts';
import { parseCsv } from './csv.ts';
import { locateSlots } from './shelf.ts';
import type { Product, Shelf } from './types.ts';

const COLUMNS = ['date', 'product', 'units'] as const;

export interface SaleRecord {
  /** ISO date, YYYY-MM-DD. */
  date: string;
  sku: string;
  units: number;
}

export interface CsvLineError {
  line: number;
  message: string;
}

export interface ParsedSales {
  /** One record per date and product: repeated rows are added up. */
  records: SaleRecord[];
  errors: CsvLineError[];
}

/**
 * Reads a sales file with columns `date,product,units`, in any order, where `product` is a SKU.
 * Both comma and semicolon separators work. Callers must not import `records` if there are `errors`.
 */
export function parseSalesCsv(text: string, knownSkus: ReadonlySet<string>): ParsedSales {
  const content = text.replace(/^\uFEFF/, '');
  const firstLine = content.trimStart().split('\n', 1)[0] ?? '';
  const { rows, unclosedQuoteLine } = parseCsv(content, firstLine.includes(';') ? ';' : ',');
  if (unclosedQuoteLine !== null) return failed(unclosedQuoteLine, 'A quoted value is never closed.');

  const [header, ...dataRows] = rows;
  if (!header) return failed(1, 'The file is empty.');
  const names = header.fields.map((f) => f.trim().toLowerCase());
  const missing = COLUMNS.filter((column) => !names.includes(column));
  if (missing.length > 0) {
    return failed(header.line, `Missing column: ${missing.join(', ')}. Expected date, product, units.`);
  }
  if (dataRows.length === 0) return failed(header.line, 'The file has no sales rows.');

  const position = { date: names.indexOf('date'), product: names.indexOf('product'), units: names.indexOf('units') };
  const totals = new Map<string, SaleRecord>();
  const errors: CsvLineError[] = [];

  for (const { line, fields } of dataRows) {
    if (fields.length !== names.length) {
      errors.push({ line, message: `Expected ${names.length} values but found ${fields.length}.` });
      continue;
    }
    const value = (column: keyof typeof position) => (fields[position[column]] ?? '').trim();
    const date = value('date');
    const sku = value('product');
    const unitsText = value('units');
    const units = /^\d+$/.test(unitsText) ? Number(unitsText) : Number.NaN;

    const problems: string[] = [];
    if (!isIsoDate(date)) problems.push(`"${date}" is not a valid date (use YYYY-MM-DD).`);
    if (!knownSkus.has(sku)) problems.push(sku === '' ? 'Product is empty.' : `Unknown product "${sku}".`);
    if (!Number.isSafeInteger(units)) problems.push(`"${unitsText}" is not a whole number of units.`);
    if (problems.length > 0) {
      errors.push({ line, message: problems.join(' ') });
      continue;
    }

    const key = `${date} ${sku}`;
    const existing = totals.get(key);
    if (existing) existing.units += units;
    else totals.set(key, { date, sku, units });
  }
  return { records: [...totals.values()], errors };
}

export interface ProductSales {
  productId: number;
  units: number;
}

export interface ShelfSales {
  shelfId: number;
  units: number;
}

export interface SalesByShelf {
  shelves: ShelfSales[];
  /** Sales of products that are not on any shelf. */
  unplaced: ProductSales[];
}

/**
 * Attributes product sales to the shelves that hold them now. A product on several shelves
 * is split by its capacity on each one, in whole units, so shelf totals always add up.
 */
export function salesByShelf(
  sales: readonly ProductSales[],
  shelves: readonly Shelf[],
  products: readonly Product[],
): SalesByShelf {
  const capacities = capacityByProductAndShelf(shelves, products);
  const totals = new Map(shelves.map((s) => [s.id, 0]));
  const unplaced: ProductSales[] = [];

  for (const sale of sales) {
    const shelfCapacities = [...(capacities.get(sale.productId) ?? [])];
    if (shelfCapacities.length === 0) {
      unplaced.push(sale);
      continue;
    }
    const shares = splitUnits(
      sale.units,
      shelfCapacities.map(([, capacity]) => capacity),
    );
    shelfCapacities.forEach(([shelfId], i) => {
      totals.set(shelfId, (totals.get(shelfId) ?? 0) + (shares[i] ?? 0));
    });
  }
  return { shelves: [...totals].map(([shelfId, units]) => ({ shelfId, units })), unplaced };
}

/** Splits whole units in proportion to weights; leftovers go to the largest remainders. */
export function splitUnits(units: number, weights: readonly number[]): number[] {
  const total = weights.reduce((sum, w) => sum + w, 0);
  if (total <= 0) return weights.map(() => 0);
  const exact = weights.map((w) => (units * w) / total);
  const shares = exact.map(Math.floor);
  const leftover = units - shares.reduce((sum, s) => sum + s, 0);
  const byRemainder = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (const { index } of byRemainder.slice(0, leftover)) shares[index] = (shares[index] ?? 0) + 1;
  return shares;
}

function capacityByProductAndShelf(
  shelves: readonly Shelf[],
  products: readonly Product[],
): Map<number, Map<number, number>> {
  const productsById = new Map(products.map((p) => [p.id, p]));
  const result = new Map<number, Map<number, number>>();
  for (const shelf of shelves) {
    for (const { slot, dimensions } of locateSlots(shelf)) {
      const product = slot.productId === null ? undefined : productsById.get(slot.productId);
      if (!product) continue;
      const byShelf = result.get(product.id) ?? new Map<number, number>();
      byShelf.set(shelf.id, (byShelf.get(shelf.id) ?? 0) + slotCapacity(product, dimensions));
      result.set(product.id, byShelf);
    }
  }
  return result;
}

function isIsoDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

function failed(line: number, message: string): ParsedSales {
  return { records: [], errors: [{ line, message }] };
}

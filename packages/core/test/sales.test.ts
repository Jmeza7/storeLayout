import { describe, expect, it } from 'vitest';
import { parseSalesCsv, salesByShelf, splitUnits } from '../src/index.ts';
import { cube, shelfWith } from './fixtures.ts';

const skus = new Set(['P-1', 'P-2', 'A,B', 'Say "hi"']);
const parse = (text: string) => parseSalesCsv(text, skus);

describe('parseSalesCsv', () => {
  it('reads dates, products and units', () => {
    expect(parse('date,product,units\n2026-01-31,P-1,5\n2026-02-01,P-2,0\n')).toEqual({
      records: [
        { date: '2026-01-31', sku: 'P-1', units: 5 },
        { date: '2026-02-01', sku: 'P-2', units: 0 },
      ],
      errors: [],
    });
  });
  it('accepts a BOM, CRLF, semicolons, blank lines, extra columns and any column order', () => {
    const { records, errors } = parse('\uFEFFUnits;Till; DATE ;Product\r\n\r\n 3 ;7;2026-01-01;P-1\r\n;;;\r\n');
    expect(errors).toEqual([]);
    expect(records).toEqual([{ date: '2026-01-01', sku: 'P-1', units: 3 }]);
  });
  it('reads quoted values with separators and escaped quotes', () => {
    const { records } = parse('date,product,units\n2026-01-01,"A,B",1\n2026-01-01,"Say ""hi""",2');
    expect(records.map((r) => r.sku)).toEqual(['A,B', 'Say "hi"']);
  });
  it('adds up repeated rows for the same date and product', () => {
    const { records } = parse('date,product,units\n2026-01-01,P-1,2\n2026-01-02,P-1,1\n2026-01-01,P-1,3');
    expect(records.map((r) => r.units)).toEqual([5, 1]);
  });
  it('reports every bad line with its number', () => {
    const { errors } = parse(
      'date,product,units\n2026-02-30,P-1,1\n\n01/02/2026,P-1,1\n2026-01-01,P-9,1\n2026-01-01,,1\n2026-01-01,P-1',
    );
    expect(errors).toEqual([
      { line: 2, message: '"2026-02-30" is not a valid date (use YYYY-MM-DD).' },
      { line: 4, message: '"01/02/2026" is not a valid date (use YYYY-MM-DD).' },
      { line: 5, message: 'Unknown product "P-9".' },
      { line: 6, message: 'Product is empty.' },
      { line: 7, message: 'Expected 3 values but found 2.' },
    ]);
  });
  it.each(['-1', '1.5', '1e3', 'abc', '', '99999999999999999999'])('rejects units "%s"', (units) => {
    expect(parse(`date,product,units\n2026-01-01,P-1,${units}`).errors[0]?.message).toContain('whole number');
  });
  it('combines several problems on one line', () => {
    const { errors } = parse('date,product,units\nx,P-9,y');
    expect(errors).toHaveLength(1);
    expect(errors[0]?.message).toMatch(/valid date.*Unknown product.*whole number/);
  });
  it('rejects empty files, missing columns, missing rows and unclosed quotes', () => {
    expect(parse('').errors[0]?.message).toBe('The file is empty.');
    expect(parse('date,units\n2026-01-01,1').errors[0]?.message).toContain('Missing column: product.');
    expect(parse('date,product,units\n').errors[0]?.message).toBe('The file has no sales rows.');
    expect(parse('date,product,units\n2026-01-01,"P-1,1\n').errors).toEqual([
      { line: 2, message: 'A quoted value is never closed.' },
    ]);
  });
});

describe('splitUnits', () => {
  it('splits in proportion and keeps the total', () => {
    expect(splitUnits(10, [3, 1])).toEqual([8, 2]);
    expect(splitUnits(10, [1, 1, 1])).toEqual([4, 3, 3]);
    expect(splitUnits(0, [1, 2])).toEqual([0, 0]);
  });
});

describe('salesByShelf', () => {
  it('adds up the products of each shelf and keeps shelves without sales', () => {
    const shelves = [
      shelfWith(1, [
        { widthCm: 10, productId: 1 },
        { widthCm: 10, productId: 2 },
      ]),
      shelfWith(2, [{ widthCm: 10, productId: null }]),
    ];
    const sales = [
      { productId: 1, units: 5 },
      { productId: 2, units: 7 },
    ];
    expect(salesByShelf(sales, shelves, [cube(1), cube(2)])).toEqual({
      shelves: [
        { shelfId: 1, units: 12 },
        { shelfId: 2, units: 0 },
      ],
      unplaced: [],
    });
  });
  it('splits a product by its total capacity on each shelf', () => {
    const shelves = [
      shelfWith(1, [
        { widthCm: 20, productId: 1 },
        { widthCm: 10, productId: 1 },
      ]),
      shelfWith(2, [{ widthCm: 10, productId: 1 }]),
    ];
    expect(salesByShelf([{ productId: 1, units: 8 }], shelves, [cube(1)]).shelves).toEqual([
      { shelfId: 1, units: 6 },
      { shelfId: 2, units: 2 },
    ]);
  });
  it('keeps products without a shelf apart', () => {
    const result = salesByShelf([{ productId: 2, units: 4 }], [shelfWith(1, [])], [cube(2)]);
    expect(result).toEqual({ shelves: [{ shelfId: 1, units: 0 }], unplaced: [{ productId: 2, units: 4 }] });
  });
});

import { beforeEach, describe, expect, it } from 'vitest';
import { codes, TestApi } from './helpers.ts';

interface Sales {
  from: string | null;
  to: string | null;
  totalUnits: number;
  byProduct: { sku: string; units: number }[];
  byShelf: { name: string; units: number }[];
  unplaced: { productId: number; units: number }[];
}

let api: TestApi;
let storeId: number;

const importCsv = (csv: string) =>
  api.call<{ imported: number }>('POST', `/api/stores/${storeId}/sales/import`, csv, 'text/csv');
const sales = async () => (await api.call<Sales>('GET', `/api/stores/${storeId}/sales`)).body;

beforeEach(async () => {
  api = new TestApi();
  storeId = (await api.store()).id;
  const shelf = await api.shelf(storeId);
  await api.shelf(storeId, { name: 'B1', x: 4 });
  const tea = await api.product();
  await api.product({ sku: 'JAM-1', name: 'Jam' });
  await api.call('PUT', `/api/slots/${shelf.levels[0]!.slots[0]!.id}/product`, { productId: tea.id });
});

describe('sales', () => {
  it('is empty before the first import', async () => {
    expect(await sales()).toMatchObject({ from: null, to: null, totalUnits: 0, byProduct: [] });
  });

  it('imports a file and totals it by product and shelf', async () => {
    const reply = await importCsv('date,product,units\n2026-01-01,TEA-1,4\n2026-01-02,TEA-1,6\n2026-01-02,JAM-1,3\n');
    expect([reply.status, reply.body.imported]).toEqual([200, 3]);
    const result = await sales();
    expect(result).toMatchObject({ from: '2026-01-01', to: '2026-01-02', totalUnits: 13 });
    expect(result.byProduct.map((p) => [p.sku, p.units])).toEqual([['TEA-1', 10], ['JAM-1', 3]]);
    expect(result.byShelf.map((s) => [s.name, s.units])).toEqual([['A1', 10], ['B1', 0]]);
    expect(result.unplaced.map((p) => p.units)).toEqual([3]);
  });

  it('replaces the same date and product when a file is imported again', async () => {
    await importCsv('date,product,units\n2026-01-01,TEA-1,4\n');
    await importCsv('date,product,units\n2026-01-01,TEA-1,7\n');
    expect((await sales()).totalUnits).toBe(7);
  });

  it('imports nothing when a line is wrong and says which one', async () => {
    const reply = await importCsv('date,product,units\n2026-01-01,TEA-1,4\n2026-01-01,NOPE,1\n');
    expect(reply.status).toBe(422);
    expect(reply.body.errors).toEqual([{ code: 'INVALID_CSV', line: 3, message: 'Unknown product "NOPE".' }]);
    expect((await sales()).totalUnits).toBe(0);
  });

  it('only accepts CSV', async () => {
    expect((await api.call('POST', `/api/stores/${storeId}/sales/import`, { a: 1 })).status).toBe(415);
  });

  it('keeps products that have sales', async () => {
    await importCsv('date,product,units\n2026-01-01,JAM-1,1\n');
    const id = (await sales()).unplaced[0]!.productId;
    expect(codes(await api.call('DELETE', `/api/products/${id}`))).toEqual(['PRODUCT_HAS_SALES']);
  });
});

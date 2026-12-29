import type { Product, ReplenishmentItem, Shelf } from '@store-layout/core';
import { beforeEach, describe, expect, it } from 'vitest';
import { codes, productInput, shelfInput, TestApi } from './helpers.ts';

let api: TestApi;
let storeId: number;
let shelf: Shelf;
let product: Product;
let slotId: number;

const place = (slot: number, productId: number) => api.call<Shelf>('PUT', `/api/slots/${slot}/product`, { productId });
const setStock = (slot: number, stock: number) => api.call<Shelf>('PUT', `/api/slots/${slot}/stock`, { stock });

beforeEach(async () => {
  api = new TestApi();
  storeId = (await api.store()).id;
  shelf = await api.shelf(storeId);
  product = await api.product();
  slotId = shelf.levels[0]!.slots[0]!.id;
});

describe('placing products', () => {
  it('places, stocks and removes a product', async () => {
    expect((await place(slotId, product.id)).body.levels[0]?.slots[0]).toMatchObject({ productId: product.id, stock: 0 });
    expect((await setStock(slotId, 60)).body.levels[0]?.slots[0]?.stock).toBe(60);
    const removed = await api.call<Shelf>('DELETE', `/api/slots/${slotId}/product`);
    expect(removed.body.levels[0]?.slots[0]).toMatchObject({ productId: null, stock: 0 });
  });

  it('rejects an occupied slot, a package that is too big and the wrong shelf type', async () => {
    await place(slotId, product.id);
    const bad = await api.product({ sku: 'ICE', name: 'Ice cream', storage: 'frozen', heightCm: 31 });
    const reply = await place(slotId, bad.id);
    expect(reply.status).toBe(422);
    expect(codes(reply)).toEqual(['SLOT_OCCUPIED', 'DOES_NOT_FIT', 'WRONG_STORAGE']);
  });

  it('rejects unknown slots and products', async () => {
    expect((await place(999, product.id)).status).toBe(404);
    expect((await place(slotId, 999)).status).toBe(404);
  });

  it('rejects stock over capacity or without a product', async () => {
    expect(codes(await setStock(slotId, 1))).toEqual(['SLOT_EMPTY']);
    await place(slotId, product.id);
    expect(codes(await setStock(slotId, 61))).toEqual(['OVER_CAPACITY']);
    expect(codes(await setStock(slotId, 1.5))).toEqual(['INVALID_VALUE']);
  });
});

describe('changes that would break existing placements', () => {
  beforeEach(async () => {
    await place(slotId, product.id);
    await setStock(slotId, 60);
  });

  it('protects the levels of a shelf with products', async () => {
    const { widthCm, depthCm, levels } = shelfInput;
    const reply = await api.call('PUT', `/api/shelves/${shelf.id}/structure`, { widthCm, depthCm, levels });
    expect([reply.status, codes(reply)]).toEqual([409, ['SHELF_NOT_EMPTY']]);
  });

  it('protects the type of a shelf with chilled products', async () => {
    const fridge = await api.shelf(storeId, { name: 'F1', type: 'refrigerated', x: 4 });
    const milk = await api.product({ sku: 'MILK', name: 'Milk', storage: 'refrigerated' });
    await place(fridge.levels[0]!.slots[0]!.id, milk.id);
    const { name, x, y, w, h } = fridge;
    const reply = await api.call('PUT', `/api/shelves/${fridge.id}`, { name, x, y, w, h, type: 'normal' });
    expect(codes(reply)).toEqual(['WRONG_STORAGE']);
  });

  it('protects placed products from edits that no longer fit, and from deletion', async () => {
    const edit = (change: object) => api.call('PUT', `/api/products/${product.id}`, { ...productInput, ...change });
    expect(codes(await edit({ heightCm: 40 }))).toEqual(['DOES_NOT_FIT']);
    expect(codes(await edit({ heightCm: 15 }))).toEqual(['OVER_CAPACITY']);
    expect(codes(await edit({ storage: 'frozen' }))).toEqual(['WRONG_STORAGE']);
    expect((await edit({ name: 'Mint tea' })).status).toBe(200);
    expect(codes(await api.call('DELETE', `/api/products/${product.id}`))).toEqual(['PRODUCT_PLACED']);
  });
});

describe('replenishment', () => {
  it('lists low slots with a default and a custom threshold', async () => {
    await place(slotId, product.id);
    await setStock(slotId, 18);
    const list = async (query = '') =>
      (await api.call<{ thresholdPercent: number; items: ReplenishmentItem[] }>(
        'GET',
        `/api/stores/${storeId}/replenishment${query}`,
      )).body;
    expect(await list()).toEqual({ thresholdPercent: 30, items: [] });
    expect((await list('?threshold=31')).items).toMatchObject([
      { shelfName: 'A1', stock: 18, capacity: 60, missingUnits: 42, fullCases: 3 },
    ]);
  });

  it.each(['abc', '101', '-1', ''])('rejects threshold "%s"', async (threshold) => {
    const reply = await api.call('GET', `/api/stores/${storeId}/replenishment?threshold=${threshold}`);
    expect([reply.status, codes(reply)]).toEqual([422, ['INVALID_VALUE']]);
  });
});

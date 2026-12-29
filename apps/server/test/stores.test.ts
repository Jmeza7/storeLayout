import type { Shelf, Store } from '@store-layout/core';
import { beforeEach, describe, expect, it } from 'vitest';
import { codes, shelfInput, TestApi } from './helpers.ts';

let api: TestApi;
beforeEach(() => {
  api = new TestApi();
});

describe('stores', () => {
  it('creates a store of aisle cells and lists it', async () => {
    const store = await api.store(4, 3);
    expect(store.cells).toHaveLength(3);
    expect(store.cells.flat()).toEqual(Array(12).fill('aisle'));
    expect((await api.call('GET', '/api/stores')).body).toEqual([{ id: store.id, name: 'Test', width: 4, height: 3 }]);
  });

  it('separates malformed requests from broken rules', async () => {
    const malformed = await api.call('POST', '/api/stores', { name: 'X', width: '4', height: 3 });
    expect([malformed.status, codes(malformed)]).toEqual([400, ['INVALID_REQUEST']]);
    const broken = await api.call('POST', '/api/stores', { name: ' ', width: 0, height: 3 });
    expect([broken.status, codes(broken)]).toEqual([422, ['INVALID_VALUE', 'INVALID_VALUE']]);
  });

  it('paints cells and keeps them', async () => {
    const { id } = await api.store();
    const cells = [
      { x: 0, y: 0, type: 'wall' },
      { x: 9, y: 7, type: 'checkout' },
    ];
    expect((await api.call('PUT', `/api/stores/${id}/cells`, { cells })).status).toBe(200);
    await api.call('PUT', `/api/stores/${id}/cells`, { cells: [{ x: 0, y: 0, type: 'aisle' }] });
    const { body } = await api.call<Store>('GET', `/api/stores/${id}`);
    expect([body.cells[0]?.[0], body.cells[7]?.[9]]).toEqual(['aisle', 'checkout']);
  });

  it('saves no cell when one of them is not allowed', async () => {
    const { id } = await api.store();
    await api.shelf(id);
    const cells = [
      { x: 0, y: 0, type: 'wall' },
      { x: 1, y: 1, type: 'wall' },
    ];
    const reply = await api.call('PUT', `/api/stores/${id}/cells`, { cells });
    expect([reply.status, codes(reply)]).toEqual([422, ['CELL_NOT_FREE']]);
    expect((await api.call<Store>('GET', `/api/stores/${id}`)).body.cells[0]?.[0]).toBe('aisle');
  });

  it('resizes unless a shelf would be left outside', async () => {
    const { id } = await api.store();
    await api.shelf(id);
    const resize = (width: number, height: number) =>
      api.call<Store>('PUT', `/api/stores/${id}`, { name: 'Test', width, height });
    expect(codes(await resize(10, 3))).toEqual(['OUT_OF_BOUNDS']);
    expect((await resize(2, 4)).body.cells.map((row) => row.length)).toEqual([2, 2, 2, 2]);
  });

  it('deletes a store with its shelves', async () => {
    const { id } = await api.store();
    const shelf = await api.shelf(id);
    expect((await api.call('DELETE', `/api/stores/${id}`)).status).toBe(204);
    expect((await api.call('GET', `/api/stores/${id}`)).status).toBe(404);
    expect((await api.call('DELETE', `/api/shelves/${shelf.id}`)).status).toBe(404);
  });
});

describe('shelves', () => {
  it('creates a shelf with ordered levels and slots', async () => {
    const { id } = await api.store();
    const shelf = await api.shelf(id);
    expect(shelf.levels.map((l) => [l.heightCm, l.slots.map((s) => s.widthCm)])).toEqual([
      [30, [50, 50]],
      [25, [100]],
    ]);
  });

  it('rejects overlapping shelves and slots wider than the shelf', async () => {
    const { id } = await api.store();
    await api.shelf(id);
    const reply = await api.call('POST', `/api/stores/${id}/shelves`, { ...shelfInput, widthCm: 90 });
    expect(reply.status).toBe(422);
    expect(codes(reply)).toEqual(['SHELF_OVERLAP', 'LEVEL_TOO_WIDE', 'LEVEL_TOO_WIDE']);
  });

  it('moves a shelf over its own old position', async () => {
    const { id } = await api.store();
    const shelf = await api.shelf(id);
    const reply = await api.call<Shelf>('PUT', `/api/shelves/${shelf.id}`, {
      name: 'A2', type: 'frozen', x: 1, y: 2, w: 2, h: 3,
    });
    expect(reply.status).toBe(200);
    expect(reply.body).toMatchObject({ name: 'A2', type: 'frozen', y: 2, w: 2 });
  });

  it('replaces the structure of an empty shelf', async () => {
    const { id } = await api.store();
    const shelf = await api.shelf(id);
    const reply = await api.call<Shelf>('PUT', `/api/shelves/${shelf.id}/structure`, {
      widthCm: 80, depthCm: 30, levels: [{ heightCm: 60, slots: [{ widthCm: 80 }] }],
    });
    expect(reply.body).toMatchObject({ widthCm: 80, depthCm: 30, levels: [{ heightCm: 60 }] });
  });
});

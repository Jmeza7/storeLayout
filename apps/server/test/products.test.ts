import type { Product } from '@store-layout/core';
import { beforeEach, describe, expect, it } from 'vitest';
import { codes, productInput, TestApi } from './helpers.ts';

let api: TestApi;
beforeEach(() => {
  api = new TestApi();
});

describe('products', () => {
  it('creates, edits, lists and deletes a product', async () => {
    const product = await api.product({ name: '  Green tea ' });
    expect(product).toEqual({ ...productInput, id: product.id });
    const edited = await api.call<Product>('PUT', `/api/products/${product.id}`, { ...productInput, name: 'Mint tea' });
    expect(edited.body.name).toBe('Mint tea');
    expect((await api.call('DELETE', `/api/products/${product.id}`)).status).toBe(204);
    expect((await api.call('GET', '/api/products')).body).toEqual([]);
  });

  it('rejects a duplicate SKU', async () => {
    await api.product();
    const other = await api.product({ sku: 'TEA-2' });
    const created = await api.call('POST', '/api/products', productInput);
    expect([created.status, codes(created)]).toEqual([409, ['DUPLICATE_SKU']]);
    expect((await api.call('PUT', `/api/products/${other.id}`, productInput)).status).toBe(409);
  });

  it('rejects invalid measurements and unknown ids', async () => {
    const reply = await api.call('POST', '/api/products', { ...productInput, widthCm: 0 });
    expect([reply.status, codes(reply)]).toEqual([422, ['INVALID_VALUE']]);
    expect((await api.call('PUT', '/api/products/99', productInput)).status).toBe(404);
    expect((await api.call('DELETE', '/api/products/abc')).status).toBe(400);
  });
});

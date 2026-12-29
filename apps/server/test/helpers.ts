import type { Product, ProductInput, Shelf, Store } from '@store-layout/core';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.ts';
import { openDatabase } from '../src/db/connection.ts';

export interface Reply<T> {
  status: number;
  body: T & { errors?: { code: string; message: string; line?: number }[] };
}

export class TestApi {
  readonly app: FastifyInstance = buildApp(openDatabase(':memory:'));

  async call<T = unknown>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    url: string,
    payload?: object | string,
    contentType?: string,
  ): Promise<Reply<T>> {
    const response = await this.app.inject({
      method,
      url,
      ...(payload === undefined ? {} : { payload }),
      ...(contentType === undefined ? {} : { headers: { 'content-type': contentType } }),
    });
    return { status: response.statusCode, body: JSON.parse(response.body || '{}') };
  }

  async store(width = 10, height = 8): Promise<Store & { shelves: Shelf[] }> {
    return (await this.call<Store & { shelves: Shelf[] }>('POST', '/api/stores', { name: 'Test', width, height })).body;
  }

  async shelf(storeId: number, change: object = {}): Promise<Shelf> {
    return (await this.call<Shelf>('POST', `/api/stores/${storeId}/shelves`, { ...shelfInput, ...change })).body;
  }

  async product(change: Partial<ProductInput> = {}): Promise<Product> {
    return (await this.call<Product>('POST', '/api/products', { ...productInput, ...change })).body;
  }
}

/** Two levels; the first one has two 50 × 30 × 40 cm slots. */
export const shelfInput = {
  name: 'A1',
  type: 'normal',
  x: 1,
  y: 1,
  w: 1,
  h: 3,
  widthCm: 100,
  depthCm: 40,
  levels: [
    { heightCm: 30, slots: [{ widthCm: 50 }, { widthCm: 50 }] },
    { heightCm: 25, slots: [{ widthCm: 100 }] },
  ],
};

/** 5 × 3 × 4 = 60 units in a 50 × 30 × 40 cm slot. */
export const productInput: ProductInput = {
  sku: 'TEA-1',
  name: 'Green tea',
  category: 'Drinks',
  storage: 'ambient',
  widthCm: 10,
  heightCm: 10,
  depthCm: 10,
  unitsPerCase: 12,
};

export const codes = (reply: Reply<unknown>) => reply.body.errors?.map((e) => e.code);

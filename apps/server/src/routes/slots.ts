import { locateSlots, validatePlacement, validateStock } from '@store-layout/core';
import type { FastifyInstance } from 'fastify';
import type { Db } from '../db/connection.ts';
import { findProduct } from '../db/products.ts';
import { findShelf, findShelfBySlot, saveSlot } from '../db/shelves.ts';
import { ApiError, assertValid, found } from '../errors.ts';
import { idParams, slotProductBody, slotStockBody, type IdParams } from './schemas.ts';

/** All routes answer with the updated shelf. */
export function slotRoutes(app: FastifyInstance, db: Db): void {
  const load = (id: string) => {
    const shelf = found(findShelfBySlot(db, Number(id)), 'Slot');
    const located = found(
      locateSlots(shelf).find(({ slot }) => slot.id === Number(id)),
      'Slot',
    );
    const { productId } = located.slot;
    return { shelf, ...located, product: productId === null ? undefined : findProduct(db, productId) };
  };

  app.put<{ Params: IdParams; Body: { productId: number } }>(
    '/api/slots/:id/product',
    { schema: { params: idParams, body: slotProductBody } },
    (request) => {
      const { shelf, slot, dimensions, product: current } = load(request.params.id);
      const product = found(findProduct(db, request.body.productId), 'Product');
      assertValid(
        validatePlacement(product, { dimensions, shelfType: shelf.type, occupiedBy: current?.name ?? null }),
      );
      saveSlot(db, slot.id, product.id, 0);
      return findShelf(db, shelf.id);
    },
  );

  app.delete<{ Params: IdParams }>('/api/slots/:id/product', { schema: { params: idParams } }, (request) => {
    const { shelf, slot } = load(request.params.id);
    saveSlot(db, slot.id, null, 0);
    return findShelf(db, shelf.id);
  });

  app.put<{ Params: IdParams; Body: { stock: number } }>(
    '/api/slots/:id/stock',
    { schema: { params: idParams, body: slotStockBody } },
    (request) => {
      const { shelf, slot, dimensions, product } = load(request.params.id);
      if (!product) {
        throw new ApiError(422, [{ code: 'SLOT_EMPTY', message: 'Place a product in this slot before setting stock.' }]);
      }
      assertValid(validateStock(request.body.stock, product, dimensions));
      saveSlot(db, slot.id, product.id, request.body.stock);
      return findShelf(db, shelf.id);
    },
  );
}

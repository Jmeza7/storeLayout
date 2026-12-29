import {
  locateSlots,
  requireText,
  validateShelfPosition,
  validateShelfStructure,
  validateStorage,
  type ShelfStructure,
} from '@store-layout/core';
import type { FastifyInstance } from 'fastify';
import { transaction, type Db } from '../db/connection.ts';
import { listProducts } from '../db/products.ts';
import {
  deleteShelf,
  findShelf,
  insertShelf,
  listShelves,
  replaceStructure,
  updateShelfPlacement,
  type ShelfPlacement,
} from '../db/shelves.ts';
import { findStore } from '../db/stores.ts';
import { assertValid, conflict, found } from '../errors.ts';
import { idParams, shelfBody, shelfPlacementBody, shelfStructureBody, type IdParams } from './schemas.ts';

export function shelfRoutes(app: FastifyInstance, db: Db): void {
  const load = (id: string) => found(findShelf(db, Number(id)), 'Shelf');

  app.post<{ Params: IdParams; Body: ShelfPlacement & ShelfStructure }>(
    '/api/stores/:id/shelves',
    { schema: { params: idParams, body: shelfBody } },
    (request, reply) => {
      const store = found(findStore(db, Number(request.params.id)), 'Store');
      const { body } = request;
      assertValid([
        ...requireText('Shelf name', body.name),
        ...validateShelfPosition(store, body, listShelves(db, store.id)),
        ...validateShelfStructure(body),
      ]);
      const id = transaction(db, () => insertShelf(db, store.id, { ...body, name: body.name.trim() }, body));
      return reply.code(201).send(load(String(id)));
    },
  );

  /** Moves, resizes, renames or changes the type of a shelf. */
  app.put<{ Params: IdParams; Body: ShelfPlacement }>(
    '/api/shelves/:id',
    { schema: { params: idParams, body: shelfPlacementBody } },
    (request) => {
      const { body } = request;
      const shelf = load(request.params.id);
      const store = found(findStore(db, shelf.storeId), 'Store');
      const others = listShelves(db, store.id).filter((s) => s.id !== shelf.id);
      const placed = new Set(locateSlots(shelf).map(({ slot }) => slot.productId));
      assertValid([
        ...requireText('Shelf name', body.name),
        ...validateShelfPosition(store, body, others),
        ...listProducts(db)
          .filter((product) => placed.has(product.id))
          .flatMap((product) => validateStorage(product, body.type)),
      ]);
      updateShelfPlacement(db, shelf.id, { ...body, name: body.name.trim() });
      return load(request.params.id);
    },
  );

  /** Replaces levels and slots. Only for shelves without products, so nothing is lost silently. */
  app.put<{ Params: IdParams; Body: ShelfStructure }>(
    '/api/shelves/:id/structure',
    { schema: { params: idParams, body: shelfStructureBody } },
    (request) => {
      const shelf = load(request.params.id);
      if (locateSlots(shelf).some(({ slot }) => slot.productId !== null)) {
        throw conflict('SHELF_NOT_EMPTY', `Remove all products from "${shelf.name}" before changing its levels.`);
      }
      assertValid(validateShelfStructure(request.body));
      transaction(db, () => replaceStructure(db, shelf.id, request.body));
      return load(request.params.id);
    },
  );

  app.delete<{ Params: IdParams }>('/api/shelves/:id', { schema: { params: idParams } }, (request, reply) => {
    deleteShelf(db, load(request.params.id).id);
    return reply.code(204).send();
  });
}

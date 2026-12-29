import {
  requireText,
  validateCellChanges,
  validateGridSize,
  validateResize,
  type CellChange,
} from '@store-layout/core';
import type { FastifyInstance } from 'fastify';
import { transaction, type Db } from '../db/connection.ts';
import { listShelves } from '../db/shelves.ts';
import { deleteStore, findStore, insertStore, listStores, saveCells, updateStore } from '../db/stores.ts';
import { assertValid, found } from '../errors.ts';
import { cellsBody, idParams, storeBody, type IdParams } from './schemas.ts';

interface StoreBody {
  name: string;
  width: number;
  height: number;
}

export function storeRoutes(app: FastifyInstance, db: Db): void {
  const load = (id: string) => found(findStore(db, Number(id)), 'Store');
  const present = (id: string) => ({ ...load(id), shelves: listShelves(db, Number(id)) });

  app.get('/api/stores', () => listStores(db));

  app.post<{ Body: StoreBody }>('/api/stores', { schema: { body: storeBody } }, (request, reply) => {
    const { name, width, height } = request.body;
    assertValid([...requireText('Store name', name), ...validateGridSize(width, height)]);
    const id = insertStore(db, name.trim(), width, height);
    return reply.code(201).send(present(String(id)));
  });

  app.get<{ Params: IdParams }>('/api/stores/:id', { schema: { params: idParams } }, (request) =>
    present(request.params.id),
  );

  app.put<{ Params: IdParams; Body: StoreBody }>(
    '/api/stores/:id',
    { schema: { params: idParams, body: storeBody } },
    (request) => {
      const { name, width, height } = request.body;
      const store = load(request.params.id);
      assertValid([
        ...requireText('Store name', name),
        ...validateResize(listShelves(db, store.id), width, height),
      ]);
      transaction(db, () => updateStore(db, store.id, name.trim(), width, height));
      return present(request.params.id);
    },
  );

  app.delete<{ Params: IdParams }>('/api/stores/:id', { schema: { params: idParams } }, (request, reply) => {
    deleteStore(db, load(request.params.id).id);
    return reply.code(204).send();
  });

  app.put<{ Params: IdParams; Body: { cells: CellChange[] } }>(
    '/api/stores/:id/cells',
    { schema: { params: idParams, body: cellsBody } },
    (request) => {
      const store = load(request.params.id);
      assertValid(validateCellChanges(store, listShelves(db, store.id), request.body.cells));
      transaction(db, () => saveCells(db, store.id, request.body.cells));
      return present(request.params.id);
    },
  );
}

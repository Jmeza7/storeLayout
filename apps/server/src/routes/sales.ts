import { parseSalesCsv, salesByShelf } from '@store-layout/core';
import type { FastifyInstance } from 'fastify';
import { transaction, type Db } from '../db/connection.ts';
import { listProducts } from '../db/products.ts';
import { salesByProduct, salesPeriod, saveSales } from '../db/sales.ts';
import { listShelves } from '../db/shelves.ts';
import { findStore } from '../db/stores.ts';
import { ApiError, found } from '../errors.ts';
import { idParams, type IdParams } from './schemas.ts';

const MAX_CSV_BYTES = 10 * 1024 * 1024;

export function salesRoutes(app: FastifyInstance, db: Db): void {
  app.addContentTypeParser('text/csv', { parseAs: 'string', bodyLimit: MAX_CSV_BYTES }, (_request, body, done) =>
    done(null, body),
  );

  /** All or nothing: a file with any bad line is rejected with one error per line. */
  app.post<{ Params: IdParams; Body: unknown }>(
    '/api/stores/:id/sales/import',
    { schema: { params: idParams }, bodyLimit: MAX_CSV_BYTES },
    (request) => {
      const store = found(findStore(db, Number(request.params.id)), 'Store');
      if (typeof request.body !== 'string') {
        throw new ApiError(415, [{ code: 'INVALID_REQUEST', message: 'Send the file as text/csv.' }]);
      }
      const skus = new Set(listProducts(db).map((p) => p.sku));
      const { records, errors } = parseSalesCsv(request.body, skus);
      if (errors.length > 0) {
        throw new ApiError(
          422,
          errors.map(({ line, message }) => ({ code: 'INVALID_CSV', message, line })),
        );
      }
      transaction(db, () => saveSales(db, store.id, records));
      return { imported: records.length };
    },
  );

  app.get<{ Params: IdParams }>('/api/stores/:id/sales', { schema: { params: idParams } }, (request) => {
    const store = found(findStore(db, Number(request.params.id)), 'Store');
    const shelves = listShelves(db, store.id);
    const byProduct = salesByProduct(db, store.id);
    const result = salesByShelf(byProduct, shelves, listProducts(db));
    const names = new Map(shelves.map((s) => [s.id, s]));
    return {
      ...salesPeriod(db, store.id),
      totalUnits: byProduct.reduce((sum, p) => sum + p.units, 0),
      byProduct,
      byShelf: result.shelves
        .map(({ shelfId, units }) => ({
          shelfId,
          name: names.get(shelfId)?.name ?? '',
          type: names.get(shelfId)?.type ?? 'normal',
          units,
        }))
        .sort((a, b) => b.units - a.units),
      unplaced: result.unplaced,
    };
  });
}

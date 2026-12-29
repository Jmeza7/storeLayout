import { DEFAULT_THRESHOLD_PERCENT, replenishmentList, validateThreshold } from '@store-layout/core';
import type { FastifyInstance } from 'fastify';
import type { Db } from '../db/connection.ts';
import { listProducts } from '../db/products.ts';
import { listShelves } from '../db/shelves.ts';
import { findStore } from '../db/stores.ts';
import { assertValid, found } from '../errors.ts';
import { idParams, thresholdQuery, type IdParams } from './schemas.ts';

export function replenishmentRoutes(app: FastifyInstance, db: Db): void {
  app.get<{ Params: IdParams; Querystring: { threshold?: string } }>(
    '/api/stores/:id/replenishment',
    { schema: { params: idParams, querystring: thresholdQuery } },
    (request) => {
      const store = found(findStore(db, Number(request.params.id)), 'Store');
      const { threshold } = request.query;
      const percent = threshold === undefined ? DEFAULT_THRESHOLD_PERCENT : Number(threshold || Number.NaN);
      assertValid(validateThreshold(percent));
      return {
        thresholdPercent: percent,
        items: replenishmentList(listShelves(db, store.id), listProducts(db), percent),
      };
    },
  );
}

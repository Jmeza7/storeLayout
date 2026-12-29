import Fastify, { type FastifyError, type FastifyInstance } from 'fastify';
import type { Db } from './db/connection.ts';
import { ApiError } from './errors.ts';
import { productRoutes } from './routes/products.ts';
import { replenishmentRoutes } from './routes/replenishment.ts';
import { salesRoutes } from './routes/sales.ts';
import { shelfRoutes } from './routes/shelves.ts';
import { slotRoutes } from './routes/slots.ts';
import { storeRoutes } from './routes/stores.ts';

export function buildApp(db: Db, options: { logger?: boolean } = {}): FastifyInstance {
  const app = Fastify({
    logger: options.logger ?? false,
    // Reject wrong types and unknown fields instead of silently fixing them.
    ajv: { customOptions: { coerceTypes: false, removeAdditional: false } },
  });

  app.setErrorHandler((error: FastifyError | ApiError, request, reply) => {
    if (error instanceof ApiError) return reply.code(error.status).send({ errors: error.errors });
    const status = error.statusCode ?? 500;
    if (status < 500) {
      return reply.code(status).send({ errors: [{ code: 'INVALID_REQUEST', message: error.message }] });
    }
    request.log.error(error);
    return reply.code(500).send({ errors: [{ code: 'INTERNAL', message: 'Something went wrong on the server.' }] });
  });
  app.setNotFoundHandler((_request, reply) =>
    reply.code(404).send({ errors: [{ code: 'NOT_FOUND', message: 'Route not found.' }] }),
  );

  storeRoutes(app, db);
  shelfRoutes(app, db);
  productRoutes(app, db);
  slotRoutes(app, db);
  replenishmentRoutes(app, db);
  salesRoutes(app, db);
  return app;
}

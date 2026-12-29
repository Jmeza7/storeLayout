import {
  locateSlots,
  validateFit,
  validateProduct,
  validateStock,
  validateStorage,
  type DomainError,
  type Product,
  type ProductInput,
} from '@store-layout/core';
import type { FastifyInstance } from 'fastify';
import type { Db } from '../db/connection.ts';
import {
  deleteProduct,
  findProduct,
  findProductBySku,
  insertProduct,
  listProducts,
  productHasSales,
  updateProduct,
} from '../db/products.ts';
import { listShelvesWithProduct } from '../db/shelves.ts';
import { assertValid, conflict, found } from '../errors.ts';
import { idParams, productBody, type IdParams } from './schemas.ts';

export function productRoutes(app: FastifyInstance, db: Db): void {
  const load = (id: string) => found(findProduct(db, Number(id)), 'Product');

  app.get('/api/products', () => listProducts(db));

  app.post<{ Body: ProductInput }>('/api/products', { schema: { body: productBody } }, (request, reply) => {
    const input = clean(request.body);
    assertValid(validateProduct(input));
    assertSkuIsFree(db, input.sku);
    return reply.code(201).send(load(String(insertProduct(db, input))));
  });

  app.put<{ Params: IdParams; Body: ProductInput }>(
    '/api/products/:id',
    { schema: { params: idParams, body: productBody } },
    (request) => {
      const { id } = load(request.params.id);
      const input = clean(request.body);
      assertValid(validateProduct(input));
      assertSkuIsFree(db, input.sku, id);
      assertValid(placementProblems(db, { ...input, id }));
      updateProduct(db, id, input);
      return load(request.params.id);
    },
  );

  app.delete<{ Params: IdParams }>('/api/products/:id', { schema: { params: idParams } }, (request, reply) => {
    const product = load(request.params.id);
    const [shelf] = listShelvesWithProduct(db, product.id);
    if (shelf) {
      throw conflict('PRODUCT_PLACED', `"${product.name}" is on shelf "${shelf.name}". Remove it from there first.`);
    }
    if (productHasSales(db, product.id)) {
      throw conflict('PRODUCT_HAS_SALES', `"${product.name}" has imported sales and cannot be deleted.`);
    }
    deleteProduct(db, product.id);
    return reply.code(204).send();
  });
}

/** Editing a product must not break the slots that already hold it. */
function placementProblems(db: Db, product: Product): DomainError[] {
  return listShelvesWithProduct(db, product.id).flatMap((shelf) =>
    locateSlots(shelf)
      .filter(({ slot }) => slot.productId === product.id)
      .flatMap(({ slot, dimensions, levelNumber, slotNumber }) => {
        const fit = validateFit(product, dimensions);
        const problems = [
          ...fit,
          ...validateStorage(product, shelf.type),
          ...(fit.length === 0 ? validateStock(slot.stock, product, dimensions) : []),
        ];
        const where = `${shelf.name}, level ${levelNumber}, slot ${slotNumber}`;
        return problems.map(({ code, message }) => ({ code, message: `${where}: ${message}` }));
      }),
  );
}

function assertSkuIsFree(db: Db, sku: string, ownId?: number): void {
  const existing = findProductBySku(db, sku);
  if (existing && existing.id !== ownId) {
    throw conflict('DUPLICATE_SKU', `SKU "${sku}" is already used by "${existing.name}".`);
  }
}

function clean(input: ProductInput): ProductInput {
  return { ...input, sku: input.sku.trim(), name: input.name.trim(), category: input.category.trim() };
}

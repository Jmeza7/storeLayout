import type { Product, Shelf } from '../src/index.ts';

/** A 10 cm cube, so a slot of W × 10 × 10 cm holds W / 10 units. */
export function cube(id: number, change: Partial<Product> = {}): Product {
  return {
    id,
    sku: `P-${id}`,
    name: `Product ${id}`,
    category: 'Test',
    storage: 'ambient',
    widthCm: 10,
    heightCm: 10,
    depthCm: 10,
    unitsPerCase: 4,
    ...change,
  };
}

/** One level of 10 × 10 cm slots. Slot ids are `shelf id * 10 + position`. */
export function shelfWith(
  id: number,
  slots: { widthCm: number; productId: number | null; stock?: number }[],
): Shelf {
  return {
    id,
    storeId: 1,
    name: `Shelf ${id}`,
    type: 'normal',
    x: id,
    y: 0,
    w: 1,
    h: 1,
    widthCm: slots.reduce((sum, s) => sum + s.widthCm, 0),
    depthCm: 10,
    levels: [
      { id, heightCm: 10, slots: slots.map((s, i) => ({ stock: 0, ...s, id: id * 10 + i + 1 })) },
    ],
  };
}

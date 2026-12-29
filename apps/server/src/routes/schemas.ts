import { CELL_TYPES, SHELF_TYPES, STORAGE_TYPES } from '@store-layout/core';

/** JSON schemas only check shape and types; business rules live in core. */
const text = { type: 'string', maxLength: 200 } as const;
const number = { type: 'number' } as const;
const integer = { type: 'integer' } as const;

function object<T extends Record<string, unknown>>(properties: T, required: readonly string[] = Object.keys(properties)) {
  return { type: 'object', properties, required, additionalProperties: false } as const;
}

export const idParams = object({ id: { type: 'string', pattern: '^[1-9][0-9]{0,14}$' } });

export interface IdParams {
  id: string;
}

export const storeBody = object({ name: text, width: number, height: number });

export const cellsBody = object({
  cells: {
    type: 'array',
    maxItems: 10_000,
    items: object({ x: integer, y: integer, type: { enum: CELL_TYPES } }),
  },
});

const placement = { name: text, type: { enum: SHELF_TYPES }, x: integer, y: integer, w: integer, h: integer };

const structure = {
  widthCm: number,
  depthCm: number,
  levels: {
    type: 'array',
    maxItems: 50,
    items: object({
      heightCm: number,
      slots: { type: 'array', maxItems: 200, items: object({ widthCm: number }) },
    }),
  },
};

export const shelfPlacementBody = object(placement);
export const shelfStructureBody = object(structure);
export const shelfBody = object({ ...placement, ...structure });

export const productBody = object({
  sku: text,
  name: text,
  category: text,
  storage: { enum: STORAGE_TYPES },
  widthCm: number,
  heightCm: number,
  depthCm: number,
  unitsPerCase: number,
});

export const slotProductBody = object({ productId: integer });
export const slotStockBody = object({ stock: number });
export const thresholdQuery = object({ threshold: { type: 'string', maxLength: 10 } }, []);

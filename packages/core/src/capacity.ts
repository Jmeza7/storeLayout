import type { Dimensions } from './types.ts';

/** Absorbs floating-point noise so that 0.3 / 0.1 counts as 3 packages, not 2. */
const EPSILON = 1e-9;

export interface Facing {
  across: number;
  high: number;
  deep: number;
}

/** How many packages fit along each side. Packages stand upright and are never rotated. */
export function facing(product: Dimensions, slot: Dimensions): Facing {
  return {
    across: countAlong(slot.widthCm, product.widthCm),
    high: countAlong(slot.heightCm, product.heightCm),
    deep: countAlong(slot.depthCm, product.depthCm),
  };
}

/** Units of a product that a slot can hold; 0 when it does not fit. */
export function slotCapacity(product: Dimensions, slot: Dimensions): number {
  const { across, high, deep } = facing(product, slot);
  return across * high * deep;
}

function countAlong(available: number, needed: number): number {
  return Math.floor(available / needed + EPSILON);
}

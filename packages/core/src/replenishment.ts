import { slotCapacity } from './capacity.ts';
import { domainError, type DomainError } from './result.ts';
import { locateSlots } from './shelf.ts';
import type { Product, Shelf } from './types.ts';

export const DEFAULT_THRESHOLD_PERCENT = 30;

export interface ReplenishmentItem {
  slotId: number;
  shelfId: number;
  shelfName: string;
  levelNumber: number;
  slotNumber: number;
  productId: number;
  productName: string;
  sku: string;
  stock: number;
  capacity: number;
  /** Units needed to fill the slot. */
  missingUnits: number;
  unitsPerCase: number;
  /** Unopened cases that fit in the free space. */
  fullCases: number;
}

export function validateThreshold(percent: number): DomainError[] {
  return Number.isFinite(percent) && percent >= 0 && percent <= 100
    ? []
    : [domainError('INVALID_VALUE', 'Threshold must be a number between 0 and 100.')];
}

/** Occupied slots with stock below `thresholdPercent` of their capacity, emptiest first. */
export function replenishmentList(
  shelves: readonly Shelf[],
  products: readonly Product[],
  thresholdPercent: number = DEFAULT_THRESHOLD_PERCENT,
): ReplenishmentItem[] {
  const productsById = new Map(products.map((p) => [p.id, p]));
  const items: ReplenishmentItem[] = [];

  for (const shelf of shelves) {
    for (const { slot, levelNumber, slotNumber, dimensions } of locateSlots(shelf)) {
      const product = slot.productId === null ? undefined : productsById.get(slot.productId);
      if (!product) continue;
      const capacity = slotCapacity(product, dimensions);
      if (slot.stock * 100 >= capacity * thresholdPercent) continue;
      const missingUnits = capacity - slot.stock;
      items.push({
        slotId: slot.id,
        shelfId: shelf.id,
        shelfName: shelf.name,
        levelNumber,
        slotNumber,
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        stock: slot.stock,
        capacity,
        missingUnits,
        unitsPerCase: product.unitsPerCase,
        fullCases: Math.floor(missingUnits / product.unitsPerCase),
      });
    }
  }
  return items.sort((a, b) => a.stock / a.capacity - b.stock / b.capacity);
}

import { facing, slotCapacity } from './capacity.ts';
import { domainError, type DomainError } from './result.ts';
import { formatCm } from './shelf.ts';
import type { Dimensions, Product, ShelfType, StorageType } from './types.ts';

type PlaceableProduct = Pick<Product, 'name' | 'storage' | keyof Dimensions>;

export function validateFit(product: PlaceableProduct, slot: Dimensions): DomainError[] {
  const { across, high, deep } = facing(product, slot);
  const problems: string[] = [];
  if (across < 1) problems.push(tooBig('width', product.widthCm, slot.widthCm));
  if (high < 1) problems.push(tooBig('height', product.heightCm, slot.heightCm));
  if (deep < 1) problems.push(tooBig('depth', product.depthCm, slot.depthCm));
  return problems.length === 0
    ? []
    : [domainError('DOES_NOT_FIT', `"${product.name}" does not fit in this slot: ${problems.join(', ')}.`)];
}

/** Chilled and frozen products need their own shelf type; ambient products can go anywhere. */
export function isStorageCompatible(storage: StorageType, shelfType: ShelfType): boolean {
  return storage === 'ambient' || storage === shelfType;
}

export function validateStorage(product: PlaceableProduct, shelfType: ShelfType): DomainError[] {
  return isStorageCompatible(product.storage, shelfType)
    ? []
    : [
        domainError(
          'WRONG_STORAGE',
          `"${product.name}" must be kept on a ${product.storage} shelf, but this shelf is ${shelfType}.`,
        ),
      ];
}

/** Checks every rule for putting a product in a slot and reports all broken ones at once. */
export function validatePlacement(
  product: PlaceableProduct,
  target: { dimensions: Dimensions; shelfType: ShelfType; occupiedBy: string | null },
): DomainError[] {
  const occupied =
    target.occupiedBy === null
      ? []
      : [domainError('SLOT_OCCUPIED', `This slot already holds "${target.occupiedBy}". Remove it first.`)];
  return [
    ...occupied,
    ...validateFit(product, target.dimensions),
    ...validateStorage(product, target.shelfType),
  ];
}

export function validateStock(stock: number, product: Dimensions, slot: Dimensions): DomainError[] {
  if (!Number.isSafeInteger(stock) || stock < 0) {
    return [domainError('INVALID_VALUE', 'Stock must be a whole number, 0 or more.')];
  }
  const capacity = slotCapacity(product, slot);
  return stock <= capacity
    ? []
    : [domainError('OVER_CAPACITY', `Stock of ${stock} is over the slot capacity of ${capacity} units.`)];
}

function tooBig(side: string, needed: number, available: number): string {
  return `${side} ${formatCm(needed)} cm > ${formatCm(available)} cm`;
}

import { requirePositive, requirePositiveInteger, requireText, type DomainError } from './result.ts';
import type { ProductInput } from './types.ts';

export function validateProduct(product: ProductInput): DomainError[] {
  return [
    ...requireText('SKU', product.sku),
    ...requireText('Name', product.name),
    ...requireText('Category', product.category),
    ...requirePositive('Package width', product.widthCm),
    ...requirePositive('Package height', product.heightCm),
    ...requirePositive('Package depth', product.depthCm),
    ...requirePositiveInteger('Units per case', product.unitsPerCase),
  ];
}

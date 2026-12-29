import { describe, expect, it } from 'vitest';
import { validateProduct, type ProductInput } from '../src/index.ts';

const valid: ProductInput = {
  sku: 'X-1',
  name: 'Tea',
  category: 'Drinks',
  storage: 'ambient',
  widthCm: 7.5,
  heightCm: 10,
  depthCm: 7.5,
  unitsPerCase: 12,
};

describe('validateProduct', () => {
  it('accepts a complete product', () => {
    expect(validateProduct(valid)).toEqual([]);
  });
  it.each([
    [{ sku: ' ' }, 'SKU is required.'],
    [{ name: '' }, 'Name is required.'],
    [{ category: '' }, 'Category is required.'],
    [{ widthCm: 0 }, 'Package width must be greater than 0.'],
    [{ heightCm: -1 }, 'Package height must be greater than 0.'],
    [{ depthCm: Number.POSITIVE_INFINITY }, 'Package depth must be greater than 0.'],
    [{ unitsPerCase: 1.5 }, 'Units per case must be a whole number greater than 0.'],
  ])('rejects %o', (change, message) => {
    expect(validateProduct({ ...valid, ...change })).toEqual([{ code: 'INVALID_VALUE', message }]);
  });
});

import {
  slotCapacity,
  validatePlacement,
  type LocatedSlot,
  type Product,
  type Shelf,
} from '@store-layout/core';
import { useState } from 'react';
import { api, useAction } from '../api.ts';
import { ErrorList, Field, numberValue } from './ui.tsx';

interface Props {
  shelf: Shelf;
  located: LocatedSlot;
  products: readonly Product[];
  onChanged: () => Promise<void>;
}

export function SlotPanel({ shelf, located, products, onChanged }: Props) {
  const { slot, dimensions, levelNumber, slotNumber } = located;
  const product = products.find((p) => p.id === slot.productId);
  return (
    <div className="slot-panel">
      <div>
        <h3>
          Level {levelNumber}, slot {slotNumber}
        </h3>
        <p className="hint">
          {dimensions.widthCm} × {dimensions.heightCm} × {dimensions.depthCm} cm (width × height × depth)
        </p>
      </div>
      {product ? (
        <StockEditor key={product.id} product={product} located={located} onChanged={onChanged} />
      ) : (
        <ProductPicker shelf={shelf} located={located} products={products} onChanged={onChanged} />
      )}
    </div>
  );
}

function StockEditor({
  product,
  located: { slot, dimensions },
  onChanged,
}: {
  product: Product;
  located: LocatedSlot;
  onChanged: () => Promise<void>;
}) {
  const { errors, busy, run } = useAction();
  const capacity = slotCapacity(product, dimensions);
  const saveStock = (stock: number) =>
    void run(async () => {
      await api('PUT', `/slots/${slot.id}/stock`, { stock });
      await onChanged();
    });
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        saveStock(numberValue(new FormData(event.currentTarget), 'stock'));
      }}
    >
      <p>
        <strong>{product.name}</strong>
        <br />
        <span className="hint">
          {product.sku}, up to {capacity} units
        </span>
      </p>
      <div className="stock-row">
        <Field label="Stock (units)" name="stock" type="number" min={0} key={slot.stock} defaultValue={slot.stock} />
        <button className="primary" disabled={busy}>
          Save stock
        </button>
        <button type="button" disabled={busy || slot.stock === capacity} onClick={() => saveStock(capacity)}>
          Fill slot
        </button>
      </div>
      <ErrorList errors={errors} />
      <button
        type="button"
        className="danger"
        disabled={busy}
        onClick={() =>
          void run(async () => {
            await api('DELETE', `/slots/${slot.id}/product`);
            await onChanged();
          })
        }
      >
        Remove product
      </button>
    </form>
  );
}

function ProductPicker({ shelf, located: { slot, dimensions }, products, onChanged }: Props) {
  const { errors, busy, run } = useAction();
  const [search, setSearch] = useState('');
  const text = search.trim().toLowerCase();
  const options = products
    .filter((p) => `${p.name} ${p.sku} ${p.category}`.toLowerCase().includes(text))
    .map((product) => ({
      product,
      problems: validatePlacement(product, { dimensions, shelfType: shelf.type, occupiedBy: null }),
    }))
    .sort((a, b) => Number(a.problems.length > 0) - Number(b.problems.length > 0));

  return (
    <div className="picker">
      <label className="field">
        <span>Find a product to place here</span>
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      <ErrorList errors={errors} />
      {options.length === 0 && <p className="hint">No product matches your search.</p>}
      <ul>
        {options.map(({ product, problems }) => (
          <li key={product.id}>
            <div>
              {product.name}
              <br />
              <span className="hint">
                {problems.length === 0
                  ? `${product.category}, holds ${slotCapacity(product, dimensions)} units`
                  : problems.map((p) => p.message).join(' ')}
              </span>
            </div>
            <button
              type="button"
              aria-label={`Place ${product.name}`}
              disabled={busy || problems.length > 0}
              onClick={() =>
                void run(async () => {
                  await api('PUT', `/slots/${slot.id}/product`, { productId: product.id });
                  await onChanged();
                })
              }
            >
              Place
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

import type { Product } from '@store-layout/core';
import { useState } from 'react';
import { api, useAction, useResource } from '../api.ts';
import { ProductForm } from '../components/ProductForm.tsx';
import { capitalize, ErrorList } from '../components/ui.tsx';

export function ProductsPage() {
  const { data: products, errors, reload } = useResource<Product[]>('/products');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [form, setForm] = useState<Product | 'new' | null>(null);
  const removal = useAction();

  if (!products) return <ErrorList errors={errors} />;
  const categories = [...new Set(products.map((p) => p.category))];
  const text = search.trim().toLowerCase();
  const visible = products.filter(
    (p) => (category === '' || p.category === category) && `${p.name} ${p.sku}`.toLowerCase().includes(text),
  );

  return (
    <div className="page">
      <div className="page-header">
        <div className="actions">
          <label className="field">
            <span>Search by name or SKU</span>
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <label className="field">
            <span>Category</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">All categories</option>
              {categories.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
        </div>
        <button type="button" className="primary" onClick={() => setForm('new')}>
          New product
        </button>
      </div>
      <ErrorList errors={[...errors, ...removal.errors]} />
      {visible.length === 0 ? (
        <p className="hint">{products.length === 0 ? 'The catalogue is empty. Create the first product.' : 'No product matches these filters.'}</p>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Storage</th>
                <th className="num">W × H × D (cm)</th>
                <th className="num">Units per case</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {visible.map((product) => (
                <tr key={product.id}>
                  <td>{product.name}</td>
                  <td>{product.sku}</td>
                  <td>{product.category}</td>
                  <td>{capitalize(product.storage)}</td>
                  <td className="num">
                    {product.widthCm} × {product.heightCm} × {product.depthCm}
                  </td>
                  <td className="num">{product.unitsPerCase}</td>
                  <td className="row-actions">
                    <button type="button" className="quiet" aria-label={`Edit ${product.name}`} onClick={() => setForm(product)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="quiet"
                      aria-label={`Delete ${product.name}`}
                      onClick={() => {
                        if (!window.confirm(`Delete "${product.name}"?`)) return;
                        void removal.run(async () => {
                          await api('DELETE', `/products/${product.id}`);
                          await reload();
                        });
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {form && (
        <ProductForm
          {...(form === 'new' ? {} : { product: form })}
          categories={categories}
          onClose={() => setForm(null)}
          onSaved={async () => {
            await reload();
            setForm(null);
          }}
        />
      )}
    </div>
  );
}

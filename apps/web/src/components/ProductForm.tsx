import { STORAGE_TYPES, type Product } from '@store-layout/core';
import { api, useAction } from '../api.ts';
import { CmField, ErrorList, Field, Modal, numberValue, SelectField, textValue } from './ui.tsx';

export function ProductForm({
  product,
  categories,
  onSaved,
  onClose,
}: {
  product?: Product;
  categories: readonly string[];
  onSaved: () => Promise<void>;
  onClose: () => void;
}) {
  const { errors, busy, run } = useAction();
  return (
    <Modal title={product ? 'Edit product' : 'New product'} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const body = {
            sku: textValue(form, 'sku'),
            name: textValue(form, 'name'),
            category: textValue(form, 'category'),
            storage: textValue(form, 'storage'),
            widthCm: numberValue(form, 'widthCm'),
            heightCm: numberValue(form, 'heightCm'),
            depthCm: numberValue(form, 'depthCm'),
            unitsPerCase: numberValue(form, 'unitsPerCase'),
          };
          void run(async () => {
            if (product) await api('PUT', `/products/${product.id}`, body);
            else await api('POST', '/products', body);
            await onSaved();
          });
        }}
      >
        <Field label="Name" name="name" defaultValue={product?.name} maxLength={200} />
        <div className="fields">
          <Field label="SKU" name="sku" defaultValue={product?.sku} maxLength={200} />
          <Field label="Category" name="category" defaultValue={product?.category} list="categories" maxLength={200} />
          <datalist id="categories">
            {categories.map((category) => (
              <option key={category} value={category} />
            ))}
          </datalist>
          <SelectField label="Storage" name="storage" options={STORAGE_TYPES} defaultValue={product?.storage} />
          <Field label="Units per case" name="unitsPerCase" type="number" min={1} defaultValue={product?.unitsPerCase} />
        </div>
        <div className="fields three">
          <CmField label="Width" name="widthCm" defaultValue={product?.widthCm} />
          <CmField label="Height" name="heightCm" defaultValue={product?.heightCm} />
          <CmField label="Depth" name="depthCm" defaultValue={product?.depthCm} />
        </div>
        <ErrorList errors={errors} />
        <button className="primary" disabled={busy}>
          {product ? 'Save product' : 'Create product'}
        </button>
      </form>
    </Modal>
  );
}

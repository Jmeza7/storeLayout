import { MAX_GRID_SIZE } from '@store-layout/core';
import { api, useAction, type StoreDetail, type StoreSummary } from '../api.ts';
import { ErrorList, Field, Modal, numberValue, textValue } from './ui.tsx';

/** Creates a store, or renames and resizes an existing one. */
export function StoreForm({
  store,
  onSaved,
  onClose,
}: {
  store?: StoreSummary;
  onSaved: (id: number) => void;
  onClose: () => void;
}) {
  const { errors, busy, run } = useAction();
  const size = { type: 'number', min: 1, max: MAX_GRID_SIZE } as const;
  return (
    <Modal title={store ? 'Store settings' : 'New store'} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const body = {
            name: textValue(form, 'name'),
            width: numberValue(form, 'width'),
            height: numberValue(form, 'height'),
          };
          void run(async () => {
            const saved = store
              ? await api<StoreDetail>('PUT', `/stores/${store.id}`, body)
              : await api<StoreDetail>('POST', '/stores', body);
            onSaved(saved.id);
          });
        }}
      >
        <Field label="Name" name="name" defaultValue={store?.name} maxLength={200} />
        <div className="fields">
          <Field label="Width (cells)" name="width" defaultValue={store?.width ?? 20} {...size} />
          <Field label="Height (cells)" name="height" defaultValue={store?.height ?? 14} {...size} />
        </div>
        {store && <p className="hint">Making the store smaller removes the cells outside the new size.</p>}
        <ErrorList errors={errors} />
        <button className="primary" disabled={busy}>
          {store ? 'Save store' : 'Create store'}
        </button>
      </form>
    </Modal>
  );
}

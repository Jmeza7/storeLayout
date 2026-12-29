import type { Product, Rect } from '@store-layout/core';
import { useState } from 'react';
import { api, useAction, useResource, type StoreDetail } from '../api.ts';
import { FloorPlan, type Tool } from '../components/FloorPlan.tsx';
import { NewShelfForm } from '../components/ShelfForms.tsx';
import { ShelfPanel } from '../components/ShelfPanel.tsx';
import { ErrorList } from '../components/ui.tsx';

const TOOLS: readonly { id: Tool; label: string }[] = [
  { id: 'select', label: 'Select' },
  { id: 'shelf', label: 'Add shelf' },
  { id: 'aisle', label: 'Aisle' },
  { id: 'wall', label: 'Wall' },
  { id: 'entrance', label: 'Entrance' },
  { id: 'checkout', label: 'Checkout' },
];

const NEW_SHELF: Rect = { x: 1, y: 1, w: 1, h: 4 };

export function LayoutPage({ storeId }: { storeId: number }) {
  const { data: store, errors: loadErrors, reload } = useResource<StoreDetail>(`/stores/${storeId}`);
  const { data: products, errors: productErrors } = useResource<Product[]>('/products');
  const [tool, setTool] = useState<Tool>('select');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [draft, setDraft] = useState<Rect>(NEW_SHELF);
  const painting = useAction();

  if (!store || !products) return <ErrorList errors={[...loadErrors, ...productErrors]} />;
  const selected = store.shelves.find((shelf) => shelf.id === selectedId);
  const draftIsVisible =
    tool === 'shelf' &&
    Object.values(draft).every(Number.isInteger) &&
    draft.x >= 0 && draft.y >= 0 && draft.w >= 1 && draft.h >= 1 &&
    draft.x + draft.w <= store.width && draft.y + draft.h <= store.height;

  return (
    <div className="layout-page">
      <section className="plan-column">
        <div className="toolbar" role="group" aria-label="Plan tools">
          {TOOLS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={tool === id}
              onClick={() => {
                setTool(id);
                painting.clear();
              }}
            >
              {id !== 'select' && id !== 'shelf' && <i className={`swatch cell-${id}`} />}
              {label}
            </button>
          ))}
        </div>
        <ErrorList errors={painting.errors} />
        <FloorPlan
          store={store}
          tool={tool}
          selectedShelfId={selected?.id ?? null}
          draft={draftIsVisible ? draft : null}
          onPaint={(cells) =>
            painting.run(async () => {
              await api('PUT', `/stores/${store.id}/cells`, { cells });
              await reload();
            })
          }
          onPickCell={(x, y) => setDraft({ ...draft, x, y })}
          onSelectShelf={(id) => {
            setSelectedId(id);
            setTool('select');
          }}
        />
        <p className="legend">
          <span><i className="swatch shelf-normal" /> Normal shelf</span>
          <span><i className="swatch shelf-refrigerated" /> Refrigerated</span>
          <span><i className="swatch shelf-frozen" /> Frozen</span>
        </p>
      </section>
      <aside className="side">
        {tool === 'shelf' ? (
          <NewShelfForm
            storeId={store.id}
            rect={draft}
            onRectChange={setDraft}
            onCreated={async (shelf) => {
              await reload();
              setSelectedId(shelf.id);
              setTool('select');
            }}
            onCancel={() => setTool('select')}
          />
        ) : selected ? (
          <ShelfPanel key={selected.id} shelf={selected} products={products} onChanged={reload} />
        ) : (
          <div className="empty">
            <h2>{store.shelves.length === 0 ? 'No shelves yet' : 'No shelf selected'}</h2>
            <p>
              {store.shelves.length === 0
                ? 'Draw walls, entrance and checkouts, then use "Add shelf" to place the first one.'
                : 'Click a shelf on the plan to see its levels and slots.'}
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}

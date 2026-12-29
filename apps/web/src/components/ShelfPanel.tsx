import { locateSlots, type Product, type Shelf } from '@store-layout/core';
import { useMemo, useState } from 'react';
import { api, useAction } from '../api.ts';
import { ShelfFront } from './ShelfFront.tsx';
import { EditPlacementForm, EditStructureForm } from './ShelfForms.tsx';
import { SlotPanel } from './SlotPanel.tsx';
import { capitalize, ErrorList } from './ui.tsx';

export function ShelfPanel({
  shelf,
  products,
  onChanged,
}: {
  shelf: Shelf;
  products: readonly Product[];
  onChanged: () => Promise<void>;
}) {
  const [slotId, setSlotId] = useState<number | null>(null);
  const [editing, setEditing] = useState<'placement' | 'structure' | null>(null);
  const { errors, busy, run } = useAction();

  const productsById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const located = locateSlots(shelf).find(({ slot }) => slot.id === slotId);

  const finishEditing = async () => {
    await onChanged();
    setEditing(null);
  };
  const toggle = (target: 'placement' | 'structure') => setEditing(editing === target ? null : target);

  return (
    <section>
      <h2>{shelf.name}</h2>
      <p className="hint">
        {capitalize(shelf.type)}, {shelf.widthCm} cm wide, {shelf.depthCm} cm deep
      </p>
      <ShelfFront
        shelf={shelf}
        products={productsById}
        selectedSlotId={slotId}
        onSelectSlot={(id) => setSlotId(id === slotId ? null : id)}
      />
      {located ? (
        <SlotPanel key={located.slot.id} shelf={shelf} located={located} products={products} onChanged={onChanged} />
      ) : (
        <p className="hint">Click a slot to place a product or change its stock.</p>
      )}
      <div className="actions">
        <button type="button" aria-expanded={editing === 'placement'} onClick={() => toggle('placement')}>
          Edit shelf
        </button>
        <button type="button" aria-expanded={editing === 'structure'} onClick={() => toggle('structure')}>
          Edit levels
        </button>
        <button
          type="button"
          className="danger"
          disabled={busy}
          onClick={() => {
            if (!window.confirm(`Delete shelf "${shelf.name}" and everything on it?`)) return;
            void run(async () => {
              await api('DELETE', `/shelves/${shelf.id}`);
              await onChanged();
            });
          }}
        >
          Delete shelf
        </button>
      </div>
      <ErrorList errors={errors} />
      {editing === 'placement' && <EditPlacementForm shelf={shelf} onSaved={finishEditing} />}
      {editing === 'structure' && <EditStructureForm shelf={shelf} onSaved={finishEditing} />}
    </section>
  );
}

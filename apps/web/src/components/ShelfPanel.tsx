import type { Shelf } from '@store-layout/core';
import { useState } from 'react';
import { api, useAction } from '../api.ts';
import { ShelfFront } from './ShelfFront.tsx';
import { EditPlacementForm, EditStructureForm } from './ShelfForms.tsx';
import { capitalize, ErrorList } from './ui.tsx';

export function ShelfPanel({ shelf, onChanged }: { shelf: Shelf; onChanged: () => Promise<void> }) {
  const [editing, setEditing] = useState<'placement' | 'structure' | null>(null);
  const { errors, busy, run } = useAction();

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
      <ShelfFront shelf={shelf} />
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

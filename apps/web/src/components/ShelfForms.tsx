import { SHELF_TYPES, type Rect, type Shelf, type ShelfStructure } from '@store-layout/core';
import { useState } from 'react';
import { api, useAction } from '../api.ts';
import { CmField, ErrorList, Field, numberValue, SelectField, textValue } from './ui.tsx';

interface LevelDraft {
  key: number;
  heightCm: string;
  /** Comma-separated widths, e.g. "60, 60, 60". */
  slots: string;
}

function readPlacement(form: FormData) {
  return {
    name: textValue(form, 'name'),
    type: textValue(form, 'type'),
    x: numberValue(form, 'x'),
    y: numberValue(form, 'y'),
    w: numberValue(form, 'w'),
    h: numberValue(form, 'h'),
  };
}

function readStructure(form: FormData, levels: readonly LevelDraft[]): ShelfStructure {
  return {
    widthCm: numberValue(form, 'widthCm'),
    depthCm: numberValue(form, 'depthCm'),
    levels: levels.map((level) => ({
      heightCm: Number(level.heightCm),
      slots: level.slots.split(',').map((width) => ({ widthCm: Number(width) })),
    })),
  };
}

function RectFields({ rect, onChange }: { rect: Rect; onChange: (rect: Rect) => void }) {
  const field = (name: keyof Rect, label: string, min: number) => (
    <Field
      label={label}
      name={name}
      type="number"
      min={min}
      value={Number.isNaN(rect[name]) ? '' : rect[name]}
      onChange={(event) => onChange({ ...rect, [name]: event.target.valueAsNumber })}
    />
  );
  return (
    <div className="fields four">
      {field('x', 'Column', 0)}
      {field('y', 'Row', 0)}
      {field('w', 'Cells wide', 1)}
      {field('h', 'Cells long', 1)}
    </div>
  );
}

function useLevels(initial: readonly Omit<LevelDraft, 'key'>[]) {
  const [levels, setLevels] = useState<LevelDraft[]>(() => initial.map((level, key) => ({ ...level, key })));
  const [nextKey, setNextKey] = useState(initial.length);
  return {
    levels,
    add: () => {
      const last = levels.at(-1) ?? { heightCm: '40', slots: '60, 60, 60' };
      setLevels([...levels, { heightCm: last.heightCm, slots: last.slots, key: nextKey }]);
      setNextKey(nextKey + 1);
    },
    remove: (key: number) => setLevels(levels.filter((level) => level.key !== key)),
    update: (key: number, change: Partial<LevelDraft>) =>
      setLevels(levels.map((level) => (level.key === key ? { ...level, ...change } : level))),
  };
}

function StructureFields({
  widthCm,
  depthCm,
  editor,
}: {
  widthCm: number;
  depthCm: number;
  editor: ReturnType<typeof useLevels>;
}) {
  return (
    <>
      <div className="fields">
        <CmField label="Shelf width" name="widthCm" defaultValue={widthCm} />
        <CmField label="Shelf depth" name="depthCm" defaultValue={depthCm} />
      </div>
      <fieldset>
        <legend>Levels, top to bottom</legend>
        {editor.levels.map((level, index) => (
          <div className="level-row" key={level.key}>
            <label className="field">
              <span>Height (cm)</span>
              <input
                required
                type="number"
                min={0.1}
                step="any"
                aria-label={`Level ${index + 1} height in cm`}
                value={level.heightCm}
                onChange={(event) => editor.update(level.key, { heightCm: event.target.value })}
              />
            </label>
            <label className="field">
              <span>Slot widths (cm)</span>
              <input
                required
                pattern="\s*\d+(\.\d+)?(\s*,\s*\d+(\.\d+)?)*\s*"
                title="Numbers separated by commas, for example 60, 60, 60"
                aria-label={`Level ${index + 1} slot widths in cm, separated by commas`}
                value={level.slots}
                onChange={(event) => editor.update(level.key, { slots: event.target.value })}
              />
            </label>
            <button
              type="button"
              className="quiet"
              aria-label={`Remove level ${index + 1}`}
              disabled={editor.levels.length === 1}
              onClick={() => editor.remove(level.key)}
            >
              Remove
            </button>
          </div>
        ))}
        <button type="button" onClick={editor.add}>
          Add level
        </button>
      </fieldset>
    </>
  );
}

export function NewShelfForm({
  storeId,
  rect,
  onRectChange,
  onCreated,
  onCancel,
}: {
  storeId: number;
  rect: Rect;
  onRectChange: (rect: Rect) => void;
  onCreated: (shelf: Shelf) => Promise<void>;
  onCancel: () => void;
}) {
  const { errors, busy, run } = useAction();
  const editor = useLevels([
    { heightCm: '45', slots: '60, 60, 60' },
    { heightCm: '40', slots: '60, 60, 60' },
  ]);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const body = { ...readPlacement(form), ...readStructure(form, editor.levels) };
        void run(async () => onCreated(await api<Shelf>('POST', `/stores/${storeId}/shelves`, body)));
      }}
    >
      <h2>New shelf</h2>
      <p className="hint">Click a cell on the plan to choose the top-left corner.</p>
      <div className="fields">
        <Field label="Name" name="name" maxLength={200} />
        <SelectField label="Type" name="type" options={SHELF_TYPES} />
      </div>
      <RectFields rect={rect} onChange={onRectChange} />
      <StructureFields widthCm={180} depthCm={50} editor={editor} />
      <ErrorList errors={errors} />
      <div className="actions">
        <button className="primary" disabled={busy}>
          Create shelf
        </button>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export function EditPlacementForm({ shelf, onSaved }: { shelf: Shelf; onSaved: () => Promise<void> }) {
  const { errors, busy, run } = useAction();
  const [rect, setRect] = useState<Rect>({ x: shelf.x, y: shelf.y, w: shelf.w, h: shelf.h });
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const body = readPlacement(new FormData(event.currentTarget));
        void run(async () => {
          await api('PUT', `/shelves/${shelf.id}`, body);
          await onSaved();
        });
      }}
    >
      <div className="fields">
        <Field label="Name" name="name" defaultValue={shelf.name} maxLength={200} />
        <SelectField label="Type" name="type" options={SHELF_TYPES} defaultValue={shelf.type} />
      </div>
      <RectFields rect={rect} onChange={setRect} />
      <ErrorList errors={errors} />
      <button className="primary" disabled={busy}>
        Save shelf
      </button>
    </form>
  );
}

export function EditStructureForm({ shelf, onSaved }: { shelf: Shelf; onSaved: () => Promise<void> }) {
  const { errors, busy, run } = useAction();
  const editor = useLevels(
    shelf.levels.map((level) => ({
      heightCm: String(level.heightCm),
      slots: level.slots.map((slot) => slot.widthCm).join(', '),
    })),
  );
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const body = readStructure(new FormData(event.currentTarget), editor.levels);
        void run(async () => {
          await api('PUT', `/shelves/${shelf.id}/structure`, body);
          await onSaved();
        });
      }}
    >
      <StructureFields widthCm={shelf.widthCm} depthCm={shelf.depthCm} editor={editor} />
      <ErrorList errors={errors} />
      <button className="primary" disabled={busy}>
        Save levels
      </button>
    </form>
  );
}

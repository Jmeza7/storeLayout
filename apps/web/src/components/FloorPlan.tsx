import { rectContains, type CellChange, type CellType, type Rect } from '@store-layout/core';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { StoreDetail } from '../api.ts';

export type Tool = 'select' | 'shelf' | CellType;

const ARROWS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const key = (x: number, y: number) => `${x},${y}`;
const area = ({ x, y, w, h }: Rect) => `${y + 1} / ${x + 1} / span ${h} / span ${w}`;

interface Props {
  store: StoreDetail;
  tool: Tool;
  selectedShelfId: number | null;
  /** Where the shelf being created would stand. */
  draft: Rect | null;
  onPaint: (changes: CellChange[]) => Promise<unknown>;
  onPickCell: (x: number, y: number) => void;
  onSelectShelf: (id: number) => void;
}

export function FloorPlan({ store, tool, selectedShelfId, draft, onPaint, onPickCell, onSelectShelf }: Props) {
  // Cells painted by the current drag, shown before the server confirms them.
  const [stroke, setStroke] = useState<ReadonlyMap<string, CellChange>>(new Map());
  const strokeRef = useRef<Map<string, CellChange> | null>(null);
  const lastCell = useRef<{ x: number; y: number } | null>(null);
  const [focus, setFocus] = useState({ x: 0, y: 0 });
  const gridRef = useRef<HTMLDivElement>(null);
  const paintType = tool === 'select' || tool === 'shelf' ? null : tool;

  const paint = (x: number, y: number) => {
    if (!strokeRef.current || paintType === null) return;
    // A fast drag skips cells, so fill the line from the last one.
    const from = lastCell.current ?? { x, y };
    const steps = Math.max(Math.abs(x - from.x), Math.abs(y - from.y));
    for (let i = steps === 0 ? 0 : 1; i <= steps; i++) {
      const share = steps === 0 ? 1 : i / steps;
      const cx = Math.round(from.x + (x - from.x) * share);
      const cy = Math.round(from.y + (y - from.y) * share);
      const underShelf = store.shelves.some((shelf) => rectContains(shelf, cx, cy));
      if (!underShelf) strokeRef.current.set(key(cx, cy), { x: cx, y: cy, type: paintType });
    }
    lastCell.current = { x, y };
    setStroke(new Map(strokeRef.current));
  };

  const finish = () => {
    const changes = strokeRef.current;
    strokeRef.current = null;
    if (!changes || changes.size === 0) return;
    void onPaint([...changes.values()]).finally(() => {
      if (strokeRef.current === null) setStroke(new Map());
    });
  };

  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  });
  useEffect(() => {
    const end = () => finishRef.current();
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    return () => {
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
    };
  }, []);

  const moveFocus = (event: KeyboardEvent, x: number, y: number) => {
    const step = ARROWS[event.key];
    if (!step) return;
    event.preventDefault();
    const nextX = Math.min(Math.max(x + step[0], 0), store.width - 1);
    const nextY = Math.min(Math.max(y + step[1], 0), store.height - 1);
    setFocus({ x: nextX, y: nextY });
    gridRef.current?.querySelector<HTMLElement>(`[data-cell="${key(nextX, nextY)}"]`)?.focus();
  };

  const focusX = Math.min(focus.x, store.width - 1);
  const focusY = Math.min(focus.y, store.height - 1);

  return (
    <div className="plan-scroll">
      <div
        ref={gridRef}
        className={`plan ${paintType ? 'painting' : ''}`}
        style={{
          gridTemplateColumns: `repeat(${store.width}, minmax(22px, 1fr))`,
          gridTemplateRows: `repeat(${store.height}, minmax(22px, 1fr))`,
          aspectRatio: `${store.width} / ${store.height}`,
        }}
      >
        {store.cells.flatMap((row, y) =>
          row.map((saved, x) => {
            const type = stroke.get(key(x, y))?.type ?? saved;
            return (
              <button
                key={key(x, y)}
                type="button"
                data-cell={key(x, y)}
                className={`cell cell-${type}`}
                style={{ gridArea: area({ x, y, w: 1, h: 1 }) }}
                aria-label={`Cell ${x}, ${y}: ${type}`}
                tabIndex={x === focusX && y === focusY ? 0 : -1}
                onFocus={() => setFocus({ x, y })}
                onKeyDown={(event) => moveFocus(event, x, y)}
                onPointerDown={(event) => {
                  if (paintType === null || event.button !== 0) return;
                  // Touch captures the pointer; release it so other cells get pointerenter.
                  event.currentTarget.releasePointerCapture(event.pointerId);
                  strokeRef.current = new Map();
                  lastCell.current = null;
                  paint(x, y);
                }}
                onPointerEnter={() => paint(x, y)}
                onClick={(event) => {
                  if (tool === 'shelf') onPickCell(x, y);
                  // Keyboard activation has no pointer events.
                  else if (paintType && event.detail === 0) void onPaint([{ x, y, type: paintType }]);
                }}
              />
            );
          }),
        )}
        {store.shelves.map((shelf) => (
          <button
            key={shelf.id}
            type="button"
            className={`shelf shelf-${shelf.type} ${shelf.h > shelf.w ? 'vertical' : ''}`}
            style={{ gridArea: area(shelf) }}
            aria-pressed={shelf.id === selectedShelfId}
            title={`${shelf.name} (${shelf.type})`}
            onClick={() => onSelectShelf(shelf.id)}
          >
            <span>{shelf.name}</span>
          </button>
        ))}
        {draft && <div className="shelf-draft" style={{ gridArea: area(draft) }} />}
      </div>
    </div>
  );
}

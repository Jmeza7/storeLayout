import type { Shelf } from '@store-layout/core';

const PX_PER_CM = 2;

/** Front view of a shelf, with slots drawn in proportion. */
export function ShelfFront({ shelf }: { shelf: Shelf }) {
  return (
    <div className="front">
      {shelf.levels.map((level, levelIndex) => (
        <div className="front-level" key={level.id} style={{ height: Math.max(level.heightCm * PX_PER_CM, 56) }}>
          {level.slots.map((slot, slotIndex) => (
            <div
              className="slot"
              key={slot.id}
              style={{ width: `${(slot.widthCm / shelf.widthCm) * 100}%` }}
              title={`Level ${levelIndex + 1}, slot ${slotIndex + 1}`}
            >
              <span className="slot-label">
                {slot.widthCm} × {level.heightCm} cm
              </span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

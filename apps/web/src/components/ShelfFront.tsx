import { slotCapacity, type Product, type Shelf } from '@store-layout/core';

const PX_PER_CM = 2.6;

/** Front view of a shelf, with slots drawn in proportion and filled according to their stock. */
export function ShelfFront({
  shelf,
  products,
  selectedSlotId,
  onSelectSlot,
}: {
  shelf: Shelf;
  products: ReadonlyMap<number, Product>;
  selectedSlotId: number | null;
  onSelectSlot: (id: number) => void;
}) {
  return (
    <div className="front">
      {shelf.levels.map((level, levelIndex) => (
        <div className="front-level" key={level.id} style={{ height: Math.max(level.heightCm * PX_PER_CM, 64) }}>
          {level.slots.map((slot, slotIndex) => {
            const product = slot.productId === null ? undefined : products.get(slot.productId);
            const dimensions = { widthCm: slot.widthCm, heightCm: level.heightCm, depthCm: shelf.depthCm };
            const capacity = product ? slotCapacity(product, dimensions) : 0;
            const stock = `${slot.stock} / ${capacity}`;
            return (
              <button
                type="button"
                className={`slot ${product ? '' : 'slot-free'}`}
                key={slot.id}
                style={{ width: `${(slot.widthCm / shelf.widthCm) * 100}%` }}
                aria-pressed={slot.id === selectedSlotId}
                aria-label={`Level ${levelIndex + 1}, slot ${slotIndex + 1}: ${product ? `${product.name}, ${stock} units` : 'free'}`}
                title={product?.name}
                onClick={() => onSelectSlot(slot.id)}
              >
                {product && (
                  <span className="slot-fill" style={{ height: `${capacity === 0 ? 0 : (slot.stock / capacity) * 100}%` }} />
                )}
                <span className="slot-label">
                  <span className="slot-name">{product?.name ?? 'Free'}</span>
                  {product && <span className="slot-stock">{stock}</span>}
                </span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

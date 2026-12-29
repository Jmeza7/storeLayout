import {
  locateSlots,
  slotCapacity,
  validateCellChanges,
  validatePlacement,
  validateProduct,
  validateShelfPosition,
  validateShelfStructure,
  type Product,
} from '@store-layout/core';
import { transaction, type Db } from '../db/connection.ts';
import { insertProduct } from '../db/products.ts';
import { findShelf, insertShelf, listShelves, saveSlot } from '../db/shelves.ts';
import { findStore, insertStore, saveCells } from '../db/stores.ts';
import { assertValid, found } from '../errors.ts';
import { sectionProducts, SECTIONS, SPECIAL_CELLS, STORE, STRUCTURE } from './data.ts';

/** Stock as a share of capacity, repeated over all filled slots: some need replenishment. */
const FILL_LEVELS = [1, 0.8, 0.15, 0.6, 0.9, 0.05, 0.45, 0.7, 0, 0.25, 0.95];

export function isEmpty(db: Db): boolean {
  return db.prepare('SELECT 1 FROM stores UNION ALL SELECT 1 FROM products LIMIT 1').get() === undefined;
}

/** Adds the sample store, checking it against the same rules as the API. */
export function seedDatabase(db: Db, options: { reset?: boolean } = {}): void {
  transaction(db, () => {
    if (options.reset) db.exec('DELETE FROM stores; DELETE FROM products;');

    const storeId = insertStore(db, STORE.name, STORE.width, STORE.height);
    assertValid(validateCellChanges(found(findStore(db, storeId), 'Store'), [], SPECIAL_CELLS));
    saveCells(db, storeId, SPECIAL_CELLS);
    const store = found(findStore(db, storeId), 'Store');
    assertValid(validateShelfStructure(STRUCTURE));

    let filled = 0;
    let firstProduct: Product | undefined;
    for (const section of SECTIONS) {
      const products = sectionProducts(section).map((input): Product => {
        assertValid(validateProduct(input));
        return { ...input, id: insertProduct(db, input) };
      });
      firstProduct ??= products[0];

      assertValid(validateShelfPosition(store, section, listShelves(db, storeId)));
      const placement = { ...section, name: section.shelfName, type: section.shelfType };
      const shelf = found(findShelf(db, insertShelf(db, storeId, placement, STRUCTURE)), 'Shelf');

      // Six products, a second slot for the best seller, and two slots left free.
      const contents: (Product | undefined)[] = [...products, products[0]];
      // One product on two shelves, to show how its sales are split.
      if (section.shelfName === 'Aisle 5') contents.push(firstProduct);

      locateSlots(shelf).forEach(({ slot, dimensions }, i) => {
        const product = contents[i];
        if (!product) return;
        assertValid(validatePlacement(product, { dimensions, shelfType: shelf.type, occupiedBy: null }));
        const fill = FILL_LEVELS[filled++ % FILL_LEVELS.length] ?? 0;
        saveSlot(db, slot.id, product.id, Math.floor(slotCapacity(product, dimensions) * fill));
      });
    }
  });
}

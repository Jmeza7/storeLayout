export const CELL_TYPES = ['aisle', 'wall', 'entrance', 'checkout'] as const;
export type CellType = (typeof CELL_TYPES)[number];

export const SHELF_TYPES = ['normal', 'refrigerated', 'frozen'] as const;
export type ShelfType = (typeof SHELF_TYPES)[number];

export const STORAGE_TYPES = ['ambient', 'refrigerated', 'frozen'] as const;
export type StorageType = (typeof STORAGE_TYPES)[number];

/** A rectangle on the floor plan, measured in grid cells. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A physical size in centimetres. */
export interface Dimensions {
  widthCm: number;
  heightCm: number;
  depthCm: number;
}

/** Floor plan. `cells[y][x]` holds the type of each cell. */
export interface Grid {
  width: number;
  height: number;
  cells: CellType[][];
}

export interface Store extends Grid {
  id: number;
  name: string;
}

/** One facing area. Its height comes from the level and its depth from the shelf. */
export interface Slot {
  id: number;
  widthCm: number;
  productId: number | null;
  stock: number;
}

/** Levels are ordered from top to bottom. */
export interface Level {
  id: number;
  heightCm: number;
  slots: Slot[];
}

export interface Shelf extends Rect {
  id: number;
  storeId: number;
  name: string;
  type: ShelfType;
  widthCm: number;
  depthCm: number;
  levels: Level[];
}

export interface ProductInput extends Dimensions {
  sku: string;
  name: string;
  category: string;
  storage: StorageType;
  unitsPerCase: number;
}

export interface Product extends ProductInput {
  id: number;
}

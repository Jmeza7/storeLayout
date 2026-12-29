import type { CellChange, ProductInput, Rect, ShelfStructure, ShelfType, StorageType } from '@store-layout/core';

/** name, width cm, height cm, depth cm, units per case */
type ProductRow = readonly [string, number, number, number, number];

interface Section extends Rect {
  category: string;
  skuPrefix: string;
  shelfName: string;
  shelfType: ShelfType;
  storage: StorageType;
  products: readonly ProductRow[];
}

export const STORE = { name: 'Corner Market', width: 20, height: 14 };

export const SPECIAL_CELLS: CellChange[] = [
  ...Array.from({ length: STORE.width }, (_, x) => [
    { x, y: 0, type: 'wall' as const },
    { x, y: STORE.height - 1, type: x === 3 || x === 4 ? ('entrance' as const) : ('wall' as const) },
  ]).flat(),
  ...Array.from({ length: STORE.height - 2 }, (_, i) => [
    { x: 0, y: i + 1, type: 'wall' as const },
    { x: STORE.width - 1, y: i + 1, type: 'wall' as const },
  ]).flat(),
  ...[8, 10, 12, 14].map((x) => ({ x, y: 11, type: 'checkout' as const })),
];

/** Every seeded shelf: 3 levels with 3 slots of 60 cm. */
export const STRUCTURE: ShelfStructure = {
  widthCm: 180,
  depthCm: 50,
  levels: [45, 40, 35].map((heightCm) => ({
    heightCm,
    slots: [{ widthCm: 60 }, { widthCm: 60 }, { widthCm: 60 }],
  })),
};

/** One shelf and six products per section. All products are made up. */
export const SECTIONS: readonly Section[] = [
  {
    category: 'Bakery', skuPrefix: 'BAK', shelfName: 'Bakery', shelfType: 'normal', storage: 'ambient',
    x: 1, y: 3, w: 1, h: 6,
    products: [
      ['Sliced white bread 500 g', 12, 12, 24, 10],
      ['Wholemeal loaf 750 g', 13, 14, 26, 8],
      ['Burger buns, 6 pack', 20, 10, 24, 6],
      ['Butter croissants, 4 pack', 22, 9, 18, 8],
      ['Flour tortillas, 8 pack', 21, 4, 21, 12],
      ['Blueberry muffins, 4 pack', 17, 9, 17, 6],
    ],
  },
  {
    category: 'Pasta & grains', skuPrefix: 'PAS', shelfName: 'Aisle 1', shelfType: 'normal', storage: 'ambient',
    x: 4, y: 3, w: 1, h: 6,
    products: [
      ['Spaghetti 500 g', 8, 28, 4, 20],
      ['Penne 500 g', 12, 20, 7, 12],
      ['Basmati rice 1 kg', 12, 20, 6, 10],
      ['Rolled oats 750 g', 13, 22, 9, 8],
      ['Couscous 500 g', 11, 17, 6, 12],
      ['Red lentils 500 g', 11, 16, 6, 12],
    ],
  },
  {
    category: 'Canned food', skuPrefix: 'CAN', shelfName: 'Aisle 2', shelfType: 'normal', storage: 'ambient',
    x: 7, y: 3, w: 1, h: 6,
    products: [
      ['Chopped tomatoes 400 g', 7.5, 11, 7.5, 24],
      ['Chickpeas 400 g', 7.5, 11, 7.5, 24],
      ['Sweetcorn 340 g', 8.5, 8, 8.5, 12],
      ['Tuna in olive oil 160 g', 8.5, 4, 8.5, 24],
      ['Vegetable soup 400 g', 7.5, 11, 7.5, 12],
      ['Peach halves 420 g', 7.5, 11, 7.5, 12],
    ],
  },
  {
    category: 'Snacks', skuPrefix: 'SNA', shelfName: 'Aisle 3', shelfType: 'normal', storage: 'ambient',
    x: 10, y: 3, w: 1, h: 6,
    products: [
      ['Salted crisps 150 g', 19, 28, 8, 12],
      ['Tortilla chips 200 g', 20, 29, 8, 10],
      ['Roasted peanuts 250 g', 12, 18, 5, 16],
      ['Dark chocolate bar 100 g', 8, 16, 1, 20],
      ['Oat biscuits 300 g', 7, 7, 22, 12],
      ['Fruit gums 175 g', 13, 19, 4, 14],
    ],
  },
  {
    category: 'Drinks', skuPrefix: 'DRI', shelfName: 'Aisle 4', shelfType: 'normal', storage: 'ambient',
    x: 13, y: 3, w: 1, h: 6,
    products: [
      ['Still water 1.5 L', 9, 32, 9, 6],
      ['Sparkling water 1 L', 8, 30, 8, 6],
      ['Orange juice 1 L', 7, 24, 7, 8],
      ['Cola 330 ml can', 6.6, 11.5, 6.6, 24],
      ['Lemonade 330 ml can', 6.6, 11.5, 6.6, 24],
      ['Ground coffee 250 g', 8, 15, 6, 12],
    ],
  },
  {
    category: 'Household', skuPrefix: 'HOU', shelfName: 'Aisle 5', shelfType: 'normal', storage: 'ambient',
    x: 16, y: 3, w: 1, h: 6,
    products: [
      ['Toilet paper, 9 rolls', 30, 30, 30, 4],
      ['Kitchen roll, 2 rolls', 24, 24, 12, 8],
      ['Dishwashing liquid 750 ml', 9, 25, 6, 12],
      ['Laundry detergent 1.5 L', 18, 27, 10, 6],
      ['All-purpose cleaner 1 L', 9, 29, 9, 8],
      ['Bin bags 30 L, 20 pack', 12, 6, 6, 24],
    ],
  },
  {
    category: 'Dairy', skuPrefix: 'DAI', shelfName: 'Dairy fridge', shelfType: 'refrigerated', storage: 'refrigerated',
    x: 2, y: 1, w: 6, h: 1,
    products: [
      ['Whole milk 1 L', 7, 24, 7, 12],
      ['Semi-skimmed milk 1 L', 7, 24, 7, 12],
      ['Plain yogurt, 4 pack', 13, 7, 13, 6],
      ['Butter 250 g', 11, 4, 7, 20],
      ['Mature cheddar 300 g', 12, 8, 4, 12],
      ['Free-range eggs, 12 pack', 25, 7, 20, 10],
    ],
  },
  {
    category: 'Meat & deli', skuPrefix: 'MEA', shelfName: 'Meat fridge', shelfType: 'refrigerated', storage: 'refrigerated',
    x: 10, y: 1, w: 6, h: 1,
    products: [
      ['Chicken breast 500 g', 18, 6, 24, 8],
      ['Minced beef 400 g', 17, 6, 22, 8],
      ['Pork sausages, 8 pack', 17, 5, 22, 10],
      ['Cooked ham 150 g', 16, 2, 20, 16],
      ['Smoked salmon 100 g', 15, 2, 24, 12],
      ['Hummus 200 g', 11, 6, 11, 8],
    ],
  },
  {
    category: 'Frozen food', skuPrefix: 'FRO', shelfName: 'Freezer 1', shelfType: 'frozen', storage: 'frozen',
    x: 18, y: 3, w: 1, h: 3,
    products: [
      ['Garden peas 1 kg', 20, 28, 6, 10],
      ['Oven chips 1 kg', 22, 30, 7, 10],
      ['Margherita pizza 350 g', 27, 27, 3, 12],
      ['Fish fingers, 10 pack', 19, 13, 5, 12],
      ['Mixed vegetables 750 g', 19, 26, 6, 12],
      ['Spinach portions 600 g', 18, 25, 6, 12],
    ],
  },
  {
    category: 'Ice cream', skuPrefix: 'ICE', shelfName: 'Freezer 2', shelfType: 'frozen', storage: 'frozen',
    x: 18, y: 7, w: 1, h: 3,
    products: [
      ['Vanilla ice cream 1 L', 17, 10, 12, 6],
      ['Chocolate ice cream 1 L', 17, 10, 12, 6],
      ['Strawberry cones, 6 pack', 24, 17, 14, 6],
      ['Lemon sorbet 500 ml', 10, 10, 10, 8],
      ['Fruit ice lollies, 8 pack', 16, 13, 9, 10],
      ['Ice cubes 2 kg', 22, 32, 8, 5],
    ],
  },
];

export function sectionProducts(section: Section): ProductInput[] {
  return section.products.map(([name, widthCm, heightCm, depthCm, unitsPerCase], i) => ({
    sku: `${section.skuPrefix}-${String(i + 1).padStart(3, '0')}`,
    name,
    category: section.category,
    storage: section.storage,
    widthCm,
    heightCm,
    depthCm,
    unitsPerCase,
  }));
}

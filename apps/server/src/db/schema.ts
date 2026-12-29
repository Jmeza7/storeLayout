export const SCHEMA = `
CREATE TABLE IF NOT EXISTS stores (
  id     INTEGER PRIMARY KEY,
  name   TEXT NOT NULL,
  width  INTEGER NOT NULL CHECK (width > 0),
  height INTEGER NOT NULL CHECK (height > 0)
) STRICT;

-- Only non-aisle cells are stored.
CREATE TABLE IF NOT EXISTS cells (
  store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  x        INTEGER NOT NULL,
  y        INTEGER NOT NULL,
  type     TEXT NOT NULL CHECK (type IN ('wall', 'entrance', 'checkout')),
  PRIMARY KEY (store_id, x, y)
) STRICT, WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS shelves (
  id       INTEGER PRIMARY KEY,
  store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  name     TEXT NOT NULL,
  type     TEXT NOT NULL CHECK (type IN ('normal', 'refrigerated', 'frozen')),
  x        INTEGER NOT NULL,
  y        INTEGER NOT NULL,
  w        INTEGER NOT NULL,
  h        INTEGER NOT NULL,
  width_cm REAL NOT NULL CHECK (width_cm > 0),
  depth_cm REAL NOT NULL CHECK (depth_cm > 0)
) STRICT;
CREATE INDEX IF NOT EXISTS shelves_store ON shelves(store_id);

CREATE TABLE IF NOT EXISTS levels (
  id        INTEGER PRIMARY KEY,
  shelf_id  INTEGER NOT NULL REFERENCES shelves(id) ON DELETE CASCADE,
  position  INTEGER NOT NULL,
  height_cm REAL NOT NULL CHECK (height_cm > 0),
  UNIQUE (shelf_id, position)
) STRICT;

CREATE TABLE IF NOT EXISTS products (
  id             INTEGER PRIMARY KEY,
  sku            TEXT NOT NULL UNIQUE,
  name           TEXT NOT NULL,
  category       TEXT NOT NULL,
  storage        TEXT NOT NULL CHECK (storage IN ('ambient', 'refrigerated', 'frozen')),
  width_cm       REAL NOT NULL CHECK (width_cm > 0),
  height_cm      REAL NOT NULL CHECK (height_cm > 0),
  depth_cm       REAL NOT NULL CHECK (depth_cm > 0),
  units_per_case INTEGER NOT NULL CHECK (units_per_case > 0)
) STRICT;

CREATE TABLE IF NOT EXISTS slots (
  id         INTEGER PRIMARY KEY,
  level_id   INTEGER NOT NULL REFERENCES levels(id) ON DELETE CASCADE,
  position   INTEGER NOT NULL,
  width_cm   REAL NOT NULL CHECK (width_cm > 0),
  product_id INTEGER REFERENCES products(id),
  stock      INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  UNIQUE (level_id, position),
  CHECK (product_id IS NOT NULL OR stock = 0)
) STRICT;
CREATE INDEX IF NOT EXISTS slots_product ON slots(product_id);

CREATE TABLE IF NOT EXISTS sales (
  store_id   INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  date       TEXT NOT NULL,
  product_id INTEGER NOT NULL REFERENCES products(id),
  units      INTEGER NOT NULL CHECK (units >= 0),
  PRIMARY KEY (store_id, date, product_id)
) STRICT, WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS sales_product ON sales(product_id);
`;

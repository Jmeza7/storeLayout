# Store Layout

A small app for planning shelf space in a supermarket: draw the floor plan, place shelves, put products in slots, track stock and see what sells where.

## Features

- **Floor plan**: a grid of aisle, wall, entrance and checkout cells.
- **Shelves**: normal, refrigerated or frozen, with levels and slots measured in centimetres.
- **Product catalogue**: package size, category, storage needs and units per case.
- **Placement**: put a product in a slot. The app checks its size, its storage type and that the slot is free.
- **Stock and replenishment**: capacity is calculated from measurements, and slots below a threshold are listed.
- **Sales import**: load a CSV file and see units sold by product and by shelf.

## Getting started

You need Node.js 24 or later. The database is SQLite through Node's built-in `node:sqlite`, so there is nothing else to install.

```bash
npm install
npm run seed   # optional: sample store with 10 shelves and 60 made-up products
npm run dev
```

Open <http://localhost:5173>. The API runs on <http://localhost:3001>.

To try the sales page with the sample store, import [`examples/sales.csv`](examples/sales.csv).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Runs the API and the web app, reloading on changes |
| `npm test` | Runs all tests |
| `npm run typecheck` | Checks types in every package |
| `npm run build` | Builds every package into its `dist` folder |
| `npm run seed` | Creates the sample store in an empty database |
| `npm run seed -- --reset` | **Deletes all data** and creates the sample store again |

After a build, `npm start -w @store-layout/server` runs the compiled API. `apps/web/dist` is a static site: serve it from any web server that forwards `/api` to the API.

## Settings

Environment variables, all optional:

| Variable | Default | Used by |
|---|---|---|
| `DB_PATH` | `apps/server/data/store.db` | API and seed |
| `HOST` | `127.0.0.1` | API |
| `PORT` | `3001` | API |
| `API_URL` | `http://127.0.0.1:3001` | Web development server |

The API has no authentication, so keep it on your own machine or behind something that has.

## Project structure

```
packages/core   Business rules as pure functions, without I/O
apps/server     REST API: Fastify and SQLite
apps/web        User interface: React and Vite
examples        Sample sales file
```

Rules live in `core` only. The server uses them to accept or reject changes, and the web app uses them to show capacities and explain why a product cannot go in a slot.

## Rules

- **Shelves** stand on aisle cells and cannot overlap. The cells they take on the plan are independent of their size in centimetres.
- **Slots** hold one product each. A slot takes its height from the level and its depth from the shelf. The slots of a level cannot be wider than the shelf.
- **Capacity** is `⌊slot width / package width⌋ × ⌊slot height / package height⌋ × ⌊slot depth / package depth⌋`. Packages are never rotated.
- **Storage**: refrigerated products need a refrigerated shelf and frozen products a frozen one. Ambient products can go anywhere.
- **Levels** can only be changed while the shelf has no products.
- **Replenishment** lists slots with stock below a percentage of their capacity, 30% by default.
- **Sales by shelf** use the current layout, not the one on the day of the sale. A product on several shelves is split by its capacity on each one.
- **Stock** is edited by hand. Importing sales does not change it.

## Sales CSV

```csv
date,product,units
2026-12-01,BAK-001,27
2026-12-01,BAK-002,18
```

- `date` is `YYYY-MM-DD`, `product` is the SKU and `units` is a whole number.
- Columns can be in any order, separated by commas or semicolons.
- If any line is wrong, nothing is imported and every problem is listed with its line number.
- Repeated rows for one date and product are added up. Importing that date and product again replaces the previous value.

## API

| Method and path | Purpose |
|---|---|
| `GET /api/stores`, `POST /api/stores` | List and create stores |
| `GET`, `PUT`, `DELETE /api/stores/:id` | Read (with cells and shelves), rename or resize, delete |
| `PUT /api/stores/:id/cells` | Change cell types |
| `POST /api/stores/:id/shelves` | Create a shelf |
| `PUT`, `DELETE /api/shelves/:id` | Move, rename or change type; delete |
| `PUT /api/shelves/:id/structure` | Replace levels and slots |
| `GET /api/products`, `POST /api/products` | List and create products |
| `PUT`, `DELETE /api/products/:id` | Edit and delete a product |
| `PUT`, `DELETE /api/slots/:id/product` | Place and remove a product |
| `PUT /api/slots/:id/stock` | Set the stock of a slot |
| `GET /api/stores/:id/replenishment?threshold=30` | Slots below the threshold |
| `POST /api/stores/:id/sales/import` | Import sales (`Content-Type: text/csv`) |
| `GET /api/stores/:id/sales` | Sales by product and by shelf |

Failed requests answer `{ "errors": [{ "code": "DOES_NOT_FIT", "message": "…" }] }`. The status is 400 for malformed requests, 404 for unknown ids, 409 for conflicts and 422 for broken rules.

## License

[MIT](LICENSE)

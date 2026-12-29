import type { ShelfType } from '@store-layout/core';
import { useRef, useState } from 'react';
import { api, useAction, useResource } from '../api.ts';
import { ErrorList } from '../components/ui.tsx';

interface SalesReport {
  from: string | null;
  to: string | null;
  totalUnits: number;
  byProduct: { productId: number; sku: string; name: string; category: string; units: number }[];
  byShelf: { shelfId: number; name: string; type: ShelfType; units: number }[];
  unplaced: { productId: number; units: number }[];
}

const format = (n: number) => n.toLocaleString('en');

export function SalesPage({ storeId }: { storeId: number }) {
  const { data, errors, reload } = useResource<SalesReport>(`/stores/${storeId}/sales`);
  const [imported, setImported] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const upload = useAction();

  const importFile = async (file: File) => {
    setImported(null);
    const done = await upload.run(async () => {
      const result = await api<{ imported: number }>('POST', `/stores/${storeId}/sales/import`, await file.text());
      setImported(`Imported ${format(result.imported)} sales records from ${file.name}.`);
    });
    if (done) await reload();
  };

  const unplacedUnits = data?.unplaced.reduce((sum, p) => sum + p.units, 0) ?? 0;
  const maxShelf = Math.max(1, unplacedUnits, ...(data?.byShelf.map((s) => s.units) ?? []));
  const maxProduct = Math.max(1, ...(data?.byProduct.map((p) => p.units) ?? []));

  return (
    <div className="page">
      <div className="page-header">
        <div>
          {data?.from && (
            <p>
              <strong>{format(data.totalUnits)} units</strong> sold from {data.from} to {data.to}
            </p>
          )}
          <p className="hint">
            CSV columns: date (YYYY-MM-DD), product (SKU), units. Importing the same date and product again replaces it.
          </p>
        </div>
        <button type="button" className="primary" disabled={upload.busy} onClick={() => fileInput.current?.click()}>
          {upload.busy ? 'Importing…' : 'Import CSV'}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".csv,text/csv"
          hidden
          aria-label="Sales CSV file"
          onChange={(event) => {
            const file = event.target.files?.[0];
            // Lets the same file be chosen again after fixing it.
            event.target.value = '';
            if (file) void importFile(file);
          }}
        />
      </div>
      {upload.errors.length > 0 && <p>Nothing was imported. Fix the file and try again.</p>}
      <ErrorList errors={[...errors, ...upload.errors]} />
      {imported && <p role="status">{imported}</p>}
      {data && data.byProduct.length === 0 && (
        <div className="empty">
          <h2>No sales yet</h2>
          <p>Import a CSV file to see sales by shelf and by product. The sample store works with examples/sales.csv.</p>
        </div>
      )}
      {data && data.byProduct.length > 0 && (
        <div className="sales-tables">
          <section>
            <h2>By shelf</h2>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Shelf</th>
                    <th className="num">Units</th>
                    <th className="bar-column" aria-hidden="true" />
                  </tr>
                </thead>
                <tbody>
                  {data.byShelf.map((shelf) => (
                    <SalesRow key={shelf.shelfId} name={shelf.name} units={shelf.units} max={maxShelf} color={`shelf-${shelf.type}`} />
                  ))}
                  {unplacedUnits > 0 && (
                    <SalesRow name="Not on any shelf" units={unplacedUnits} max={maxShelf} color="cell-wall" />
                  )}
                </tbody>
              </table>
            </div>
            <p className="hint">
              Uses the current layout. Products on several shelves are split by the capacity they have on each one.
            </p>
          </section>
          <section>
            <h2>By product</h2>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th className="num">Units</th>
                    <th className="bar-column" aria-hidden="true" />
                  </tr>
                </thead>
                <tbody>
                  {data.byProduct.map((p) => (
                    <SalesRow key={p.productId} name={p.name} detail={p.sku} units={p.units} max={maxProduct} color="bar-product" />
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function SalesRow({
  name,
  detail,
  units,
  max,
  color,
}: {
  name: string;
  detail?: string;
  units: number;
  max: number;
  color: string;
}) {
  return (
    <tr>
      <td>
        {name} {detail && <span className="hint">{detail}</span>}
      </td>
      <td className="num">{format(units)}</td>
      <td className="bar-column" aria-hidden="true">
        <div className={`bar ${color}`} style={{ width: `${(units / max) * 100}%` }} />
      </td>
    </tr>
  );
}

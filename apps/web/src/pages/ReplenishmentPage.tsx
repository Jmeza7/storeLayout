import { DEFAULT_THRESHOLD_PERCENT, type ReplenishmentItem } from '@store-layout/core';
import { useState } from 'react';
import { useResource } from '../api.ts';
import { ErrorList } from '../components/ui.tsx';

export function ReplenishmentPage({ storeId }: { storeId: number }) {
  const [input, setInput] = useState(String(DEFAULT_THRESHOLD_PERCENT));
  const threshold = input.trim() === '' ? DEFAULT_THRESHOLD_PERCENT : input;
  const { data, errors } = useResource<{ items: ReplenishmentItem[] }>(
    `/stores/${storeId}/replenishment?threshold=${encodeURIComponent(threshold)}`,
  );

  return (
    <div className="page">
      <div className="page-header">
        <label className="field">
          <span>Show slots filled below (%)</span>
          <input type="number" min={0} max={100} value={input} onChange={(event) => setInput(event.target.value)} />
        </label>
      </div>
      <ErrorList errors={errors} />
      {data?.items.length === 0 && <p className="hint">Nothing to replenish: every product is above the threshold.</p>}
      {data && data.items.length > 0 && (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Location</th>
                <th className="num">Stock</th>
                <th className="num">Filled</th>
                <th className="num">Units missing</th>
                <th className="num">Full cases that fit</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => (
                <tr key={item.slotId}>
                  <td>{item.productName}</td>
                  <td>{item.sku}</td>
                  <td>
                    {item.shelfName}, level {item.levelNumber}, slot {item.slotNumber}
                  </td>
                  <td className="num">
                    {item.stock} / {item.capacity}
                  </td>
                  <td className="num">{Math.floor((item.stock / item.capacity) * 100)}%</td>
                  <td className="num">{item.missingUnits}</td>
                  <td className="num">
                    {item.fullCases} × {item.unitsPerCase}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

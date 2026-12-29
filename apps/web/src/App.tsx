import { useEffect, useState, type ComponentType } from 'react';
import { api, useAction, useResource, type StoreSummary } from './api.ts';
import { StoreForm } from './components/StoreForm.tsx';
import { ErrorList } from './components/ui.tsx';
import { LayoutPage } from './pages/LayoutPage.tsx';
import { ProductsPage } from './pages/ProductsPage.tsx';
import { ReplenishmentPage } from './pages/ReplenishmentPage.tsx';
import { SalesPage } from './pages/SalesPage.tsx';

const PAGES: readonly { id: string; label: string; Page: ComponentType<{ storeId: number }> }[] = [
  { id: 'layout', label: 'Layout', Page: LayoutPage },
  { id: 'products', label: 'Products', Page: ProductsPage },
  { id: 'replenishment', label: 'Replenishment', Page: ReplenishmentPage },
  { id: 'sales', label: 'Sales', Page: SalesPage },
];

const STORE_KEY = 'store-layout.store';

function useHash(): string {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const update = () => setHash(window.location.hash);
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  return hash.replace(/^#\/?/, '');
}

export function App() {
  const { data: stores, errors, reload } = useResource<StoreSummary[]>('/stores');
  const [storeId, setStoreId] = useState(() => Number(localStorage.getItem(STORE_KEY)));
  const [form, setForm] = useState<'new' | 'edit' | null>(null);
  // Remounts the page after the store itself changes.
  const [revision, setRevision] = useState(0);
  const removal = useAction();
  const hash = useHash();

  const page = PAGES.find(({ id }) => id === hash) ?? PAGES[0];
  const store = stores?.find(({ id }) => id === storeId) ?? stores?.[0];

  const selectStore = (id: number) => {
    localStorage.setItem(STORE_KEY, String(id));
    setStoreId(id);
    removal.clear();
  };

  return (
    <>
      <header className="app-header">
        <strong className="brand">Store Layout</strong>
        <nav>
          {PAGES.map(({ id, label }) => (
            <a key={id} href={`#/${id}`} aria-current={page?.id === id ? 'page' : undefined}>
              {label}
            </a>
          ))}
        </nav>
        <div className="store-picker">
          {store && (
            <>
              <select aria-label="Store" value={store.id} onChange={(event) => selectStore(Number(event.target.value))}>
                {stores?.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
              <button type="button" onClick={() => setForm('edit')}>
                Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!window.confirm(`Delete "${store.name}" with all its shelves and sales?`)) return;
                  void removal.run(async () => {
                    await api('DELETE', `/stores/${store.id}`);
                    await reload();
                  });
                }}
              >
                Delete
              </button>
            </>
          )}
          <button type="button" onClick={() => setForm('new')}>
            New store
          </button>
        </div>
      </header>
      <main>
        <ErrorList errors={[...errors, ...removal.errors]} />
        {stores && !store && (
          <div className="empty">
            <h2>No stores yet</h2>
            <p>Create a store to draw its floor plan, or run "npm run seed" to load the sample one.</p>
            <button type="button" className="primary" onClick={() => setForm('new')}>
              New store
            </button>
          </div>
        )}
        {store && page && <page.Page key={`${store.id}-${revision}`} storeId={store.id} />}
      </main>
      {form && (
        <StoreForm
          {...(form === 'edit' && store ? { store } : {})}
          onClose={() => setForm(null)}
          onSaved={(id) => {
            selectStore(id);
            setRevision(revision + 1);
            setForm(null);
            void reload();
          }}
        />
      )}
    </>
  );
}

'use client';

import { useEffect, useState } from 'react';
import AdminShell from '@/components/AdminShell';
import type { StoreModifier, StoreOrigin, StoreProduct } from '@/lib/store';

export default function AdminMenuPage() {
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [origins, setOrigins] = useState<StoreOrigin[]>([]);
  const [modifiers, setModifiers] = useState<StoreModifier[]>([]);
  const [tab, setTab] = useState<'products' | 'origins' | 'modifiers'>('products');
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [adding, setAdding] = useState(false);
  const [newDrink, setNewDrink] = useState({
    name: '',
    amharic: '',
    category: 'Signature Coffee',
    basePrice: '85',
    tagline: '',
    imageUrl: '/images/buna-ceremony.jpg',
    hasSize: true,
    hasShots: true,
    hasMilk: true,
  });
  const [msg, setMsg] = useState('');

  const load = async () => {
    const res = await fetch('/api/admin/menu', { cache: 'no-store' });
    if (res.ok) {
      const d = await res.json();
      setProducts(d.products || []);
      setOrigins(d.origins || []);
      setModifiers(d.modifiers || []);
      const drafts: Record<string, string> = {};
      for (const p of d.products || []) drafts[p.id] = String(p.basePrice);
      setPriceDrafts(drafts);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const flash = (text: string) => {
    setMsg(text);
    window.setTimeout(() => setMsg(''), 2400);
  };

  const patchProduct = async (id: string, payload: Record<string, unknown>, label: string) => {
    const res = await fetch(`/api/admin/menu/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await load();
      flash(label);
    }
  };

  const createProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/menu', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...newDrink, basePrice: Number(newDrink.basePrice) }),
    });
    if (res.ok) {
      setAdding(false);
      setNewDrink({
        name: '',
        amharic: '',
        category: 'Signature Coffee',
        basePrice: '85',
        tagline: '',
        imageUrl: '/images/buna-ceremony.jpg',
        hasSize: true,
        hasShots: true,
        hasMilk: true,
      });
      await load();
      flash('New product added.');
    }
  };

  const patchSub = async (payload: {
    kind: 'origin' | 'modifier';
    id: string;
    available?: boolean;
    enabled?: boolean;
    priceDelta?: number;
  }) => {
    const res = await fetch('/api/admin/menu', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await load();
      flash('Updated.');
    }
  };

  return (
    <AdminShell
      title="Menu, Origins & Modifiers"
      subtitle="Control prices, availability & customization rules live"
      actions={
        <button type="button" className="pill primary" onClick={() => setAdding(true)}>
          + New drink
        </button>
      }
    >
      {msg && <div className="admin-flash">{msg}</div>}

      <div className="admin-tabs">
        <button type="button" className={`admin-tab${tab === 'products' ? ' active' : ''}`} onClick={() => setTab('products')}>
          Products <span>{products.filter((p) => !p.archived).length}</span>
        </button>
        <button type="button" className={`admin-tab${tab === 'origins' ? ' active' : ''}`} onClick={() => setTab('origins')}>
          Ethiopian Origins <span>{origins.length}</span>
        </button>
        <button type="button" className={`admin-tab${tab === 'modifiers' ? ' active' : ''}`} onClick={() => setTab('modifiers')}>
          Modifiers <span>{modifiers.length}</span>
        </button>
      </div>

      {tab === 'products' && (
        <div className="admin-menu-list">
          {products.map((p) => (
            <div key={p.id} className={`admin-menu-row${p.archived ? ' archived' : ''}`}>
              <img src={p.imageUrl} alt={p.name} className="admin-menu-thumb" />
              <div className="admin-menu-info">
                <strong>
                  {p.name} <span>{p.amharic}</span>
                </strong>
                <small>
                  {p.category} · {p.prepMinutes} min · {p.archived ? 'Archived' : p.available ? 'Available' : 'Unavailable'}
                </small>
              </div>

              <div className="admin-price-editor">
                <input
                  type="number"
                  min={1}
                  aria-label={`Price for ${p.name}`}
                  value={priceDrafts[p.id] ?? String(p.basePrice)}
                  onChange={(e) =>
                    setPriceDrafts((d) => ({ ...d, [p.id]: e.target.value }))
                  }
                />
                <span>ETB</span>
                <button
                  type="button"
                  className="pill ghost"
                  onClick={() =>
                    patchProduct(
                      p.id,
                      { basePrice: Number(priceDrafts[p.id]) },
                      `${p.name} price updated.`,
                    )
                  }
                >
                  Save
                </button>
              </div>

              <div className="admin-row-actions">
                {!p.archived && (
                  <>
                    <button
                      type="button"
                      className={`pill ${p.available ? 'admin-open-pill' : 'admin-danger-btn'}`}
                      onClick={() =>
                        patchProduct(
                          p.id,
                          { available: !p.available },
                          `${p.name} marked ${!p.available ? 'available' : 'unavailable'}.`,
                        )
                      }
                    >
                      {p.available ? 'Available' : 'Unavailable'}
                    </button>
                    <button
                      type="button"
                      className="pill ghost"
                      onClick={() =>
                        patchProduct(p.id, { featured: !p.featured }, 'Updated featured flag.')
                      }
                    >
                      {p.featured ? '★ Featured' : '☆ Feature'}
                    </button>
                    <button
                      type="button"
                      className="pill ghost"
                      onClick={() => patchProduct(p.id, { archived: true }, `${p.name} archived.`)}
                    >
                      Archive
                    </button>
                  </>
                )}
                {p.archived && (
                  <button
                    type="button"
                    className="pill ghost"
                    onClick={() =>
                      patchProduct(p.id, { archived: false, available: true }, `${p.name} restored.`)
                    }
                  >
                    Restore
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'origins' && (
        <div className="admin-menu-list">
          {origins.map((o) => (
            <div key={o.id} className="admin-menu-row">
              <div className="admin-menu-info">
                <strong>
                  {o.name} <span>{o.amharic}</span>
                </strong>
                <small>
                  {o.region} · {o.altitude} · {o.tasting}
                </small>
              </div>
              <div className="admin-price-editor">
                <span>+</span>
                <input
                  type="number"
                  defaultValue={o.priceDelta}
                  onBlur={(e) =>
                    patchSub({
                      kind: 'origin',
                      id: o.id,
                      priceDelta: Number(e.target.value),
                    })
                  }
                />
                <span>ETB</span>
              </div>
              <button
                type="button"
                className={`pill ${o.available ? 'admin-open-pill' : 'admin-danger-btn'}`}
                onClick={() =>
                  patchSub({ kind: 'origin', id: o.id, available: !o.available })
                }
              >
                {o.available ? 'In stock' : 'Out of stock'}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'modifiers' && (
        <div className="admin-menu-list">
          {modifiers.map((m) => (
            <div key={m.id} className="admin-menu-row">
              <div className="admin-menu-info">
                <strong>
                  {m.label} {m.amharic && <span>{m.amharic}</span>}
                </strong>
                <small>
                  {m.group.toUpperCase()} · {m.meaning}
                  {m.onlyTraditional ? ' · Traditional Buna only' : ''}
                </small>
              </div>
              <div className="admin-price-editor">
                <input
                  type="number"
                  defaultValue={m.priceDelta}
                  onBlur={(e) =>
                    patchSub({
                      kind: 'modifier',
                      id: m.id,
                      priceDelta: Number(e.target.value),
                    })
                  }
                />
                <span>ETB</span>
              </div>
              <button
                type="button"
                className={`pill ${m.enabled ? 'admin-open-pill' : 'admin-danger-btn'}`}
                onClick={() => patchSub({ kind: 'modifier', id: m.id, enabled: !m.enabled })}
              >
                {m.enabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          ))}
        </div>
      )}

      {adding && (
        <div className="journal-modal-backdrop" onClick={() => setAdding(false)}>
          <form
            className="admin-modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={createProduct}
          >
            <h2>Add new coffee product</h2>
            <div className="admin-form-grid">
              <label className="field">
                <span>Name</span>
                <input
                  required
                  value={newDrink.name}
                  onChange={(e) => setNewDrink({ ...newDrink, name: e.target.value })}
                  placeholder="e.g. Spiced Spris"
                />
              </label>
              <label className="field">
                <span>Amharic name</span>
                <input
                  value={newDrink.amharic}
                  onChange={(e) => setNewDrink({ ...newDrink, amharic: e.target.value })}
                  placeholder="e.g. ስፕሪስ"
                />
              </label>
              <label className="field">
                <span>Base price (ETB)</span>
                <input
                  type="number"
                  min={1}
                  required
                  value={newDrink.basePrice}
                  onChange={(e) => setNewDrink({ ...newDrink, basePrice: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Image</span>
                <select
                  value={newDrink.imageUrl}
                  onChange={(e) => setNewDrink({ ...newDrink, imageUrl: e.target.value })}
                >
                  <option value="/images/buna-ceremony.jpg">Traditional Buna ceremony</option>
                  <option value="/images/macchiato.jpg">Macchiato glass</option>
                  <option value="/images/latte.jpg">Latte ceramic cup</option>
                  <option value="/images/iced-buna.jpg">Iced coffee glass</option>
                </select>
              </label>
            </div>
            <label className="field">
              <span>Short tagline</span>
              <input
                value={newDrink.tagline}
                onChange={(e) => setNewDrink({ ...newDrink, tagline: e.target.value })}
                placeholder="Layered tea & espresso"
              />
            </label>
            <div className="admin-modal-actions">
              <button type="button" className="pill ghost" onClick={() => setAdding(false)}>
                Cancel
              </button>
              <button type="submit" className="pill primary">
                Save product
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}

'use client';

import { useEffect, useState } from 'react';
import AdminShell from '@/components/AdminShell';
import type { StockMovement, StoreInventoryItem } from '@/lib/store';

export default function AdminInventoryPage() {
  const [items, setItems] = useState<StoreInventoryItem[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [msg, setMsg] = useState('');
  const [adjusting, setAdjusting] = useState<{
    id: string;
    name: string;
    unit: string;
    type: 'restock' | 'waste';
  } | null>(null);
  const [amount, setAmount] = useState('5');
  const [note, setNote] = useState('');

  const load = async () => {
    const res = await fetch('/api/admin/inventory', { cache: 'no-store' });
    if (res.ok) {
      const d = await res.json();
      setItems(d.inventory || []);
      setMovements(d.movements || []);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const submitAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjusting) return;
    const res = await fetch('/api/admin/inventory', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: adjusting.id,
        type: adjusting.type,
        amount: Number(amount),
        note: note || (adjusting.type === 'restock' ? 'Supplier delivery' : 'Spillage / waste'),
      }),
    });
    if (res.ok) {
      setMsg(`${adjusting.name} updated.`);
      window.setTimeout(() => setMsg(''), 2400);
      setAdjusting(null);
      setNote('');
      await load();
    }
  };

  const lowCount = items.filter((i) => i.stock <= i.lowThreshold).length;

  return (
    <AdminShell
      title="Inventory & Stock"
      subtitle="Automatic recipe deduction on every order · Restock & waste tracking"
      actions={
        lowCount > 0 ? (
          <span className="status-pill st-rejected">{lowCount} low stock</span>
        ) : (
          <span className="status-pill pay-paid">Stock healthy</span>
        )
      }
    >
      {msg && <div className="admin-flash">{msg}</div>}

      <div className="admin-menu-list">
        {items.map((item) => {
          const isLow = item.stock <= item.lowThreshold;
          return (
            <div key={item.id} className="admin-menu-row">
              <div className="admin-menu-info">
                <strong>
                  {item.name}
                  {isLow && <span className="status-pill st-rejected" style={{ marginLeft: 8 }}>Low stock</span>}
                </strong>
                <small>
                  Supplier: {item.supplier} · Unit cost: {item.unitCostEtb} ETB/{item.unit}
                </small>
              </div>

              <div className="admin-price-editor">
                <strong style={{ fontSize: '1.05rem', color: isLow ? '#f6b3a7' : 'var(--text)' }}>
                  {item.stock} {item.unit}
                </strong>
                <small style={{ color: 'var(--text-muted)' }}>(min {item.lowThreshold})</small>
              </div>

              <div className="admin-row-actions">
                <button
                  type="button"
                  className="pill admin-open-pill"
                  onClick={() => {
                    setAdjusting({ id: item.id, name: item.name, unit: item.unit, type: 'restock' });
                    setAmount(item.unit === 'pcs' ? '50' : '2');
                  }}
                >
                  + Restock
                </button>
                <button
                  type="button"
                  className="pill ghost"
                  onClick={() => {
                    setAdjusting({ id: item.id, name: item.name, unit: item.unit, type: 'waste' });
                    setAmount('1');
                  }}
                >
                  − Waste
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <section className="admin-panel">
        <div className="admin-panel-head">
          <h2>Recent stock movements</h2>
        </div>
        {movements.length === 0 ? (
          <p className="admin-loading">No movements recorded yet. Place an order or restock an ingredient.</p>
        ) : (
          <div className="admin-audit-list">
            {movements.map((m) => (
              <div key={m.id} className="admin-audit-row">
                <div>
                  <strong>
                    {m.itemName} ·{' '}
                    <span style={{ color: m.delta > 0 ? '#ccf0ad' : '#f6b3a7' }}>
                      {m.delta > 0 ? `+${m.delta}` : m.delta}
                    </span>{' '}
                    → {m.resultingStock}
                  </strong>
                  <small>
                    {m.type.toUpperCase()} · {m.note} ·{' '}
                    {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </small>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {adjusting && (
        <div className="journal-modal-backdrop" onClick={() => setAdjusting(null)}>
          <form className="admin-modal" onClick={(e) => e.stopPropagation()} onSubmit={submitAdjust}>
            <h2>
              {adjusting.type === 'restock' ? 'Restock' : 'Record waste'} · {adjusting.name}
            </h2>
            <label className="field">
              <span>Quantity ({adjusting.unit})</span>
              <input
                type="number"
                step="0.1"
                min="0.1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Note</span>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={adjusting.type === 'restock' ? 'Morning supplier delivery' : 'Spillage / expired batch'}
              />
            </label>
            <div className="admin-modal-actions">
              <button type="button" className="pill ghost" onClick={() => setAdjusting(null)}>
                Cancel
              </button>
              <button type="submit" className="pill primary">
                Save movement
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}

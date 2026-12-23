'use client';

import { useEffect, useState } from 'react';
import AdminShell from '@/components/AdminShell';
import type { StoreExpense } from '@/lib/store';

interface ReportData {
  metrics: {
    totalOrders: number;
    cancelledCount: number;
    grossSales: number;
    paidRevenue: number;
    cashDue: number;
    avgOrderValue: number;
    estimatedCogs: number;
    grossProfit: number;
    grossMarginPct: number;
    totalExpenses: number;
    estimatedNetProfit: number;
  };
  bestSellers: { name: string; qty: number; revenue: number }[];
  expenses: StoreExpense[];
  paymentBreakdown: { cash: number; telebirr: number };
}

export default function AdminReportsPage() {
  const [data, setData] = useState<ReportData | null>(null);
  const [addingExpense, setAddingExpense] = useState(false);
  const [label, setLabel] = useState('');
  const [category, setCategory] = useState<StoreExpense['category']>('Supplies');
  const [amountEtb, setAmountEtb] = useState('');

  const load = async () => {
    const res = await fetch('/api/admin/reports', { cache: 'no-store' });
    if (res.ok) setData(await res.json());
  };

  useEffect(() => {
    void load();
  }, []);

  const submitExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ label, category, amountEtb: Number(amountEtb) }),
    });
    if (res.ok) {
      setLabel('');
      setAmountEtb('');
      setAddingExpense(false);
      await load();
    }
  };

  const maxRev = Math.max(1, ...(data?.bestSellers.map((b) => b.revenue) || [1]));
  const totalPayOrders = Math.max(
    1,
    (data?.paymentBreakdown.cash || 0) + (data?.paymentBreakdown.telebirr || 0),
  );

  return (
    <AdminShell
      title="Reports & Profit"
      subtitle="Revenue, estimated ingredient cost (COGS), operating expenses & net margin"
      actions={
        <button type="button" className="pill primary" onClick={() => setAddingExpense(true)}>
          + Log expense
        </button>
      }
    >
      {!data ? (
        <p className="admin-loading">Calculating reports…</p>
      ) : (
        <>
          <div className="admin-kpi-grid">
            <div className="admin-kpi-card">
              <small>Gross sales · ETB</small>
              <strong>{data.metrics.grossSales.toLocaleString()}</strong>
              <em>{data.metrics.totalOrders} orders · Avg {data.metrics.avgOrderValue} ETB</em>
            </div>
            <div className="admin-kpi-card">
              <small>Ingredient COGS · ETB</small>
              <strong>{data.metrics.estimatedCogs.toLocaleString()}</strong>
              <em>Gross margin: {data.metrics.grossMarginPct}%</em>
            </div>
            <div className="admin-kpi-card">
              <small>Operating expenses · ETB</small>
              <strong>{data.metrics.totalExpenses.toLocaleString()}</strong>
              <em>{data.expenses.length} recorded entries</em>
            </div>
            <div className="admin-kpi-card accent">
              <small>Est. net profit · ETB</small>
              <strong style={{ color: data.metrics.estimatedNetProfit >= 0 ? '#ccf0ad' : '#f6b3a7' }}>
                {data.metrics.estimatedNetProfit.toLocaleString()}
              </strong>
              <em>{data.metrics.paidRevenue.toLocaleString()} ETB verified paid</em>
            </div>
          </div>

          <div className="admin-two-col">
            <section className="admin-panel">
              <div className="admin-panel-head">
                <h2>Best-selling drinks</h2>
              </div>
              {data.bestSellers.length === 0 ? (
                <p className="admin-loading">No sales recorded yet.</p>
              ) : (
                <div className="report-bars">
                  {data.bestSellers.map((b) => (
                    <div key={b.name} className="report-bar-row">
                      <div className="report-bar-top">
                        <strong>{b.name}</strong>
                        <span>
                          {b.qty} cups · {b.revenue} ETB
                        </span>
                      </div>
                      <div className="flavor-track">
                        <div
                          className="flavor-fill"
                          style={{ width: `${Math.round((b.revenue / maxRev) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="admin-panel">
              <div className="admin-panel-head">
                <h2>Payment methods</h2>
              </div>
              <div className="report-bars">
                <div className="report-bar-row">
                  <div className="report-bar-top">
                    <strong>Cash on pickup</strong>
                    <span>{data.paymentBreakdown.cash} orders ({data.metrics.cashDue} ETB due)</span>
                  </div>
                  <div className="flavor-track">
                    <div
                      className="flavor-fill"
                      style={{
                        width: `${Math.round((data.paymentBreakdown.cash / totalPayOrders) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="report-bar-row">
                  <div className="report-bar-top">
                    <strong>Telebirr / Chapa (test)</strong>
                    <span>{data.paymentBreakdown.telebirr} orders</span>
                  </div>
                  <div className="flavor-track">
                    <div
                      className="flavor-fill"
                      style={{
                        width: `${Math.round((data.paymentBreakdown.telebirr / totalPayOrders) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </section>
          </div>

          <section className="admin-panel">
            <div className="admin-panel-head">
              <h2>Operating expenses</h2>
            </div>
            <div className="admin-audit-list">
              {data.expenses.map((ex) => (
                <div key={ex.id} className="admin-audit-row">
                  <div>
                    <strong>{ex.label}</strong>
                    <small>
                      {ex.category} · {ex.date}
                    </small>
                  </div>
                  <em style={{ fontStyle: 'normal', fontFamily: 'var(--font-mono)', color: 'var(--gold)' }}>
                    {ex.amountEtb} ETB
                  </em>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {addingExpense && (
        <div className="journal-modal-backdrop" onClick={() => setAddingExpense(false)}>
          <form className="admin-modal" onClick={(e) => e.stopPropagation()} onSubmit={submitExpense}>
            <h2>Log operating expense</h2>
            <label className="field">
              <span>Description</span>
              <input
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. Electricity bill, Charcoal delivery"
              />
            </label>
            <div className="admin-form-grid">
              <label className="field">
                <span>Category</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as StoreExpense['category'])}
                >
                  <option value="Supplies">Supplies</option>
                  <option value="Utilities">Utilities</option>
                  <option value="Rent">Rent</option>
                  <option value="Staff">Staff</option>
                  <option value="Other">Other</option>
                </select>
              </label>
              <label className="field">
                <span>Amount (ETB)</span>
                <input
                  type="number"
                  min={1}
                  required
                  value={amountEtb}
                  onChange={(e) => setAmountEtb(e.target.value)}
                />
              </label>
            </div>
            <div className="admin-modal-actions">
              <button type="button" className="pill ghost" onClick={() => setAddingExpense(false)}>
                Cancel
              </button>
              <button type="submit" className="pill primary">
                Save expense
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}

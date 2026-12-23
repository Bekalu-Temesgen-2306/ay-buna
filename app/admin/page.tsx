'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AdminShell from '@/components/AdminShell';
import type { AuditLog, StoreOrder, StoreSettings } from '@/lib/store';

interface OverviewData {
  kpis: {
    todaysOrders: number;
    todaysSales: number;
    paidRevenue: number;
    pendingOrders: number;
    unavailableProducts: number;
    lowStockItems?: number;
  };
  settings: StoreSettings;
  recentOrders: StoreOrder[];
  auditLogs: AuditLog[];
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [toggling, setToggling] = useState(false);

  const load = async () => {
    const res = await fetch('/api/admin/overview', { cache: 'no-store' });
    if (res.ok) setData(await res.json());
  };

  useEffect(() => {
    void load();
    const id = window.setInterval(load, 10000);
    return () => window.clearInterval(id);
  }, []);

  const toggleAccepting = async () => {
    if (!data || toggling) return;
    setToggling(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isAcceptingOrders: !data.settings.isAcceptingOrders }),
      });
      if (res.ok) await load();
    } finally {
      setToggling(false);
    }
  };

  return (
    <AdminShell
      title="Good day, Owner"
      subtitle="Live coffee shop performance & operations"
      actions={
        data && (
          <button
            type="button"
            className={`admin-status-toggle${data.settings.isAcceptingOrders ? ' open' : ' paused'}`}
            onClick={toggleAccepting}
            disabled={toggling}
          >
            <span className="dot" />
            {data.settings.isAcceptingOrders ? 'Accepting orders' : 'Orders paused'}
          </button>
        )
      }
    >
      {!data ? (
        <p className="admin-loading">Loading operations…</p>
      ) : (
        <>
          <div className="admin-kpi-grid">
            <div className="admin-kpi-card">
              <small>Today&apos;s orders</small>
              <strong>{data.kpis.todaysOrders}</strong>
            </div>
            <div className="admin-kpi-card">
              <small>Today&apos;s sales · ETB</small>
              <strong>{data.kpis.todaysSales.toLocaleString()}</strong>
              <em>{data.kpis.paidRevenue.toLocaleString()} ETB verified paid</em>
            </div>
            <div className="admin-kpi-card accent">
              <small>Active queue</small>
              <strong>{data.kpis.pendingOrders}</strong>
              <Link href="/admin/orders">Open queue →</Link>
            </div>
            <div className="admin-kpi-card">
              <small>Low stock alerts</small>
              <strong style={{ color: (data.kpis.lowStockItems ?? 0) > 0 ? '#f6b3a7' : 'var(--text)' }}>
                {data.kpis.lowStockItems ?? 0}
              </strong>
              <Link href="/admin/inventory">Manage stock →</Link>
            </div>
          </div>

          <div className="admin-two-col">
            <section className="admin-panel">
              <div className="admin-panel-head">
                <h2>Recent orders</h2>
                <Link href="/admin/orders">View all →</Link>
              </div>
              <div className="admin-table-list">
                {data.recentOrders.map((o) => (
                  <div key={o.id} className="admin-order-mini">
                    <div>
                      <strong>
                        {o.code} · {o.customerName}
                      </strong>
                      <small>
                        {o.items.map((i) => `${i.quantity}× ${i.productNameSnapshot}`).join(', ')}
                      </small>
                    </div>
                    <div className="admin-order-mini-right">
                      <span className={`status-pill st-${o.orderStatus}`}>{o.orderStatus}</span>
                      <span className={`status-pill pay-${o.paymentStatus}`}>
                        {o.paymentStatus === 'cash_due' ? 'Cash due' : o.paymentStatus}
                      </span>
                      <em>{o.total} ETB</em>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="admin-panel">
              <div className="admin-panel-head">
                <h2>Activity log</h2>
              </div>
              <div className="admin-audit-list">
                {data.auditLogs.map((log) => (
                  <div key={log.id} className="admin-audit-row">
                    <div>
                      <strong>{log.details}</strong>
                      <small>
                        {log.actorEmail} · {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </small>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </AdminShell>
  );
}

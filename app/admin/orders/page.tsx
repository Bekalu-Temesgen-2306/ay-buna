'use client';

import { useEffect, useState } from 'react';
import AdminShell from '@/components/AdminShell';
import { hasPermission, type UserRole } from '@/lib/permissions';
import type { OrderStatus, StoreOrder } from '@/lib/store';

const TABS: { key: 'all' | OrderStatus; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'new', label: 'New' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready', label: 'Ready' },
  { key: 'completed', label: 'Completed' },
];

const NEXT_ACTION: Partial<Record<OrderStatus, { next: OrderStatus; label: string }>> = {
  new: { next: 'accepted', label: 'Accept order →' },
  accepted: { next: 'preparing', label: 'Start preparing →' },
  preparing: { next: 'ready', label: 'Mark ready →' },
  ready: { next: 'completed', label: 'Complete pickup' },
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [tab, setTab] = useState<'all' | OrderStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [role, setRole] = useState<UserRole>('owner');

  const load = async () => {
    const res = await fetch('/api/admin/orders', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders || []);
    }
  };

  useEffect(() => {
    void fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user?.role) setRole(d.user.role);
      });
    void load();
    const id = window.setInterval(load, 8000);
    return () => window.clearInterval(id);
  }, []);

  const canHandlePayments = hasPermission(role, 'payments');
  const canRefund = hasPermission(role, 'refunds');

  const patchOrder = async (
    id: string,
    payload: { orderStatus?: OrderStatus; paymentStatus?: string; rejectionReason?: string },
  ) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/orders/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const { order } = await res.json();
        setOrders((prev) => prev.map((o) => (o.id === id ? order : o)));
      }
    } finally {
      setBusyId(null);
    }
  };

  const visible =
    tab === 'all' ? orders : orders.filter((o) => o.orderStatus === tab);

  return (
    <AdminShell
      title="Orders & Kitchen Queue"
      subtitle="Accept, prepare, confirm payment & serve pickup orders"
      actions={
        <button type="button" className="pill ghost" onClick={load}>
          ↻ Refresh
        </button>
      }
    >
      <div className="admin-tabs">
        {TABS.map((t) => {
          const count =
            t.key === 'all'
              ? orders.length
              : orders.filter((o) => o.orderStatus === t.key).length;
          return (
            <button
              key={t.key}
              type="button"
              className={`admin-tab${tab === t.key ? ' active' : ''}`}
              onClick={() => setTab(t.key)}
            >
              {t.label} <span>{count}</span>
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <div className="admin-empty-box">No orders in this queue yet.</div>
      ) : (
        <div className="admin-orders-grid">
          {visible.map((order) => {
            const action = NEXT_ACTION[order.orderStatus];
            const isPaid = order.paymentStatus === 'paid';
            return (
              <article key={order.id} className={`admin-order-card st-border-${order.orderStatus}`}>
                <div className="order-card-head">
                  <div>
                    <strong className="order-card-code">{order.code}</strong>
                    <span className="order-card-time">
                      {new Date(order.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div className="order-card-pills">
                    <span className={`status-pill st-${order.orderStatus}`}>
                      {order.orderStatus}
                    </span>
                    <span className={`status-pill pay-${order.paymentStatus}`}>
                      {order.paymentStatus === 'cash_due' ? 'Cash due' : order.paymentStatus}
                    </span>
                  </div>
                </div>

                <div className="order-card-customer">
                  <strong>{order.customerName}</strong>
                  {order.customerPhone && <span>{order.customerPhone}</span>}
                  <em className="pay-method-tag">
                    {order.paymentMethod === 'telebirr' ? 'Telebirr (test)' : 'Cash on pickup'}
                  </em>
                </div>

                <div className="order-card-items">
                  {order.items.map((it, idx) => (
                    <div key={idx} className="order-card-item">
                      <div>
                        <strong>
                          {it.quantity} × {it.productNameSnapshot}
                        </strong>
                        <small>{it.details}</small>
                      </div>
                      <em>{it.lineTotal} ETB</em>
                    </div>
                  ))}
                </div>

                {order.pickupNote && (
                  <p className="order-card-note">Note: “{order.pickupNote}”</p>
                )}
                {order.rejectionReason && (
                  <p className="order-card-reject">Rejected: {order.rejectionReason}</p>
                )}

                <div className="order-card-total">
                  <span>Total</span>
                  <strong>{order.total} ETB</strong>
                </div>

                <div className="order-card-actions">
                  {action && (
                    <button
                      type="button"
                      className="pill primary"
                      disabled={busyId === order.id}
                      onClick={() => patchOrder(order.id, { orderStatus: action.next })}
                    >
                      {order.orderStatus === 'new' && order.paymentMethod === 'telebirr'
                        ? 'Accept & request payment →'
                        : action.label}
                    </button>
                  )}

                  {canHandlePayments &&
                    !isPaid &&
                    order.paymentStatus !== 'refunded' &&
                    !['rejected', 'cancelled'].includes(order.orderStatus) && (
                      <button
                        type="button"
                        className="pill admin-pay-btn"
                        disabled={busyId === order.id}
                        onClick={() => patchOrder(order.id, { paymentStatus: 'paid' })}
                      >
                        {order.paymentMethod === 'cash' ? 'Mark cash paid' : 'Confirm paid'}
                      </button>
                    )}

                  {canRefund &&
                    isPaid &&
                    ['rejected', 'cancelled'].includes(order.orderStatus) && (
                      <button
                        type="button"
                        className="pill admin-danger-btn"
                        disabled={busyId === order.id}
                        onClick={() => patchOrder(order.id, { paymentStatus: 'refunded' })}
                      >
                        Mark refunded
                      </button>
                    )}

                  <button
                    type="button"
                    className="pill ghost"
                    onClick={() => window.print()}
                  >
                    Print
                  </button>

                  {['new', 'accepted'].includes(order.orderStatus) && (
                    <button
                      type="button"
                      className="pill admin-danger-btn"
                      onClick={() => {
                        setRejectingId(order.id);
                        setRejectReason('');
                      }}
                    >
                      Reject
                    </button>
                  )}
                </div>

                {rejectingId === order.id && (
                  <div className="reject-box">
                    <input
                      type="text"
                      placeholder="Reason (e.g. Out of Oat milk)"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                    />
                    <button
                      type="button"
                      className="pill admin-danger-btn"
                      onClick={() => {
                        void patchOrder(order.id, {
                          orderStatus: 'rejected',
                          rejectionReason: rejectReason || 'Unable to fulfill',
                        });
                        setRejectingId(null);
                      }}
                    >
                      Confirm reject
                    </button>
                    <button type="button" className="pill ghost" onClick={() => setRejectingId(null)}>
                      Cancel
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </AdminShell>
  );
}

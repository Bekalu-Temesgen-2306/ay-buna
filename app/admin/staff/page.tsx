'use client';

import AdminShell from '@/components/AdminShell';

const ROLES = [
  {
    role: 'Owner',
    access: 'Full business control',
    perms: ['Menu & pricing', 'Orders & kitchen', 'Confirm payments', 'Reports', 'Staff & roles', 'Business settings'],
  },
  {
    role: 'Manager',
    access: 'Daily shop operations',
    perms: ['Menu & pricing', 'Orders & kitchen', 'Confirm payments', 'Reports'],
  },
  {
    role: 'Cashier',
    access: 'Front counter & receipts',
    perms: ['Orders & kitchen', 'Confirm payments', 'Print receipts'],
  },
  {
    role: 'Barista',
    access: 'Preparation queue only',
    perms: ['View incoming orders', 'Update Preparing / Ready'],
  },
];

export default function AdminStaffPage() {
  return (
    <AdminShell
      title="Staff & Roles"
      subtitle="Least-privilege access model for café teams"
    >
      <section className="admin-panel">
        <div className="admin-panel-head">
          <h2>Active team</h2>
          <span className="status-pill pay-paid">Single owner configured</span>
        </div>
        <div className="admin-table-list">
          <div className="admin-order-mini">
            <div>
              <strong>Shop Owner</strong>
              <small>owner@aybuna.local · Env-protected root account</small>
            </div>
            <span className="status-pill st-accepted">OWNER</span>
          </div>
        </div>
        <p className="report-note" style={{ marginTop: 14 }}>
          No public admin sign-up is exposed. Database-backed staff invitations &amp; multi-user
          login unlock once <code>DATABASE_URL</code> is connected.
        </p>
      </section>

      <div className="admin-orders-grid">
        {ROLES.map((r) => (
          <article key={r.role} className="admin-panel">
            <h2 style={{ margin: '0 0 4px', fontFamily: 'var(--font-serif)' }}>{r.role}</h2>
            <p style={{ margin: '0 0 12px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {r.access}
            </p>
            <div className="note-pills">
              {r.perms.map((p) => (
                <span key={p} className="note-pill">
                  {p}
                </span>
              ))}
            </div>
          </article>
        ))}
      </div>
    </AdminShell>
  );
}

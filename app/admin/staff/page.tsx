'use client';

import { useEffect, useState } from 'react';
import AdminShell from '@/components/AdminShell';
import type { UserRole } from '@/lib/permissions';

interface StaffMember {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  active: boolean;
  createdAt?: string;
}

const ROLE_CARDS = [
  { role: 'Owner', access: 'Full business control', perms: ['Overview', 'Orders', 'Payments', 'Refunds', 'Menu', 'Inventory', 'Reports', 'Staff', 'Settings'] },
  { role: 'Manager', access: 'Daily shop operations', perms: ['Overview', 'Orders', 'Payments', 'Refunds', 'Menu', 'Inventory', 'Reports'] },
  { role: 'Cashier', access: 'Front counter & receipts', perms: ['Orders', 'Payments', 'Refunds', 'Print receipts'] },
  { role: 'Barista', access: 'Preparation queue only', perms: ['Orders (Accept / Preparing / Ready)'] },
];

export default function AdminStaffPage() {
  const [rootOwner, setRootOwner] = useState<StaffMember | null>(null);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'barista' as UserRole });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const res = await fetch('/api/admin/staff', { cache: 'no-store' });
    if (res.ok) {
      const d = await res.json();
      setRootOwner(d.rootOwner);
      setStaff(d.staff || []);
    } else if (res.status === 403) {
      setError('Only the Owner role can manage staff accounts.');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const flash = (text: string) => {
    setMsg(text);
    window.setTimeout(() => setMsg(''), 2500);
  };

  const createStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/admin/staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(d.error || 'Could not add staff.');
      return;
    }
    setAdding(false);
    setForm({ name: '', email: '', password: '', role: 'barista' });
    await load();
    flash('Staff account created.');
  };

  const updateStaff = async (id: string, patch: { role?: UserRole; active?: boolean }) => {
    const res = await fetch('/api/admin/staff', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...patch }),
    });
    if (res.ok) {
      await load();
      flash('Staff account updated.');
    }
  };

  return (
    <AdminShell
      title="Staff & Roles"
      subtitle="Create & manage Manager, Cashier and Barista logins with real RBAC"
      actions={
        !error && (
          <button type="button" className="pill primary" onClick={() => setAdding(true)}>
            + Add staff
          </button>
        )
      }
    >
      {msg && <div className="admin-flash">{msg}</div>}
      {error && <div className="order-alert-banner rejected">{error}</div>}

      <section className="admin-panel">
        <div className="admin-panel-head">
          <h2>Team accounts</h2>
          <span className="status-pill pay-paid">{staff.filter((s) => s.active).length + 1} active</span>
        </div>
        <div className="admin-table-list">
          {rootOwner && (
            <div className="admin-order-mini">
              <div>
                <strong>{rootOwner.name}</strong>
                <small>{rootOwner.email} · Root environment account</small>
              </div>
              <span className="status-pill st-accepted">OWNER</span>
            </div>
          )}
          {staff.map((s) => (
            <div key={s.id} className="admin-order-mini">
              <div>
                <strong>{s.name}</strong>
                <small>{s.email}</small>
              </div>
              <div className="admin-order-mini-right">
                <select
                  className="admin-role-select"
                  value={s.role}
                  onChange={(e) => updateStaff(s.id, { role: e.target.value as UserRole })}
                >
                  <option value="manager">Manager</option>
                  <option value="cashier">Cashier</option>
                  <option value="barista">Barista</option>
                  <option value="owner">Owner</option>
                </select>
                <button
                  type="button"
                  className={`pill ${s.active ? 'admin-open-pill' : 'admin-danger-btn'}`}
                  onClick={() => updateStaff(s.id, { active: !s.active })}
                >
                  {s.active ? 'Active' : 'Inactive'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="admin-orders-grid">
        {ROLE_CARDS.map((r) => (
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

      {adding && (
        <div className="journal-modal-backdrop" onClick={() => setAdding(false)}>
          <form className="admin-modal" onClick={(e) => e.stopPropagation()} onSubmit={createStaff}>
            <h2>Add staff account</h2>
            <div className="admin-form-grid">
              <label className="field">
                <span>Full name</span>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Mekdes T."
                />
              </label>
              <label className="field">
                <span>Role</span>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
                >
                  <option value="barista">Barista (Orders queue only)</option>
                  <option value="cashier">Cashier (Orders & payments)</option>
                  <option value="manager">Manager (Operations)</option>
                  <option value="owner">Owner (Full control)</option>
                </select>
              </label>
            </div>
            <label className="field">
              <span>Email</span>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="name@aybuna.com"
              />
            </label>
            <label className="field">
              <span>Temporary password (min 6 chars)</span>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </label>
            <div className="admin-modal-actions">
              <button type="button" className="pill ghost" onClick={() => setAdding(false)}>
                Cancel
              </button>
              <button type="submit" className="pill primary">
                Create account
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}

'use client';

import { useEffect, useState } from 'react';
import AdminShell from '@/components/AdminShell';
import type { StoreSettings } from '@/lib/store';

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    void fetch('/api/admin/settings', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.settings) setSettings(d.settings);
      });
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        const d = await res.json();
        setSettings(d.settings);
        setMsg('Business settings saved.');
        window.setTimeout(() => setMsg(''), 2500);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      title="Business Settings"
      subtitle="Hours, online ordering status & enabled payment methods"
    >
      {msg && <div className="admin-flash">{msg}</div>}
      {!settings ? (
        <p className="admin-loading">Loading settings…</p>
      ) : (
        <form className="admin-settings-card" onSubmit={save}>
          <div className="admin-form-grid">
            <label className="field">
              <span>Shop name</span>
              <input
                value={settings.shopName}
                onChange={(e) => setSettings({ ...settings, shopName: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Phone</span>
              <input
                value={settings.phone}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Opening time</span>
              <input
                type="time"
                value={settings.openTime}
                onChange={(e) => setSettings({ ...settings, openTime: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Closing time</span>
              <input
                type="time"
                value={settings.closeTime}
                onChange={(e) => setSettings({ ...settings, closeTime: e.target.value })}
              />
            </label>
          </div>

          <label className="field">
            <span>Address</span>
            <input
              value={settings.address}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
            />
          </label>

          <label className="field">
            <span>Pause message (shown when online ordering is paused)</span>
            <textarea
              rows={2}
              value={settings.pauseMessage}
              onChange={(e) => setSettings({ ...settings, pauseMessage: e.target.value })}
            />
          </label>

          <div className="admin-switch-list">
            <label className="admin-switch-row">
              <div>
                <strong>Accepting online orders</strong>
                <small>Turn off during busy rushes or shop closures.</small>
              </div>
              <input
                type="checkbox"
                checked={settings.isAcceptingOrders}
                onChange={(e) =>
                  setSettings({ ...settings, isAcceptingOrders: e.target.checked })
                }
              />
            </label>

            <label className="admin-switch-row">
              <div>
                <strong>Cash on pickup</strong>
                <small>Orders start as cash_due until staff confirms collection.</small>
              </div>
              <input
                type="checkbox"
                checked={settings.cashEnabled}
                onChange={(e) => setSettings({ ...settings, cashEnabled: e.target.checked })}
              />
            </label>

            <label className="admin-switch-row">
              <div>
                <strong>Telebirr / Chapa (test mode)</strong>
                <small>Simulated checkout scaffold — live gateway plugs in during Phase 2.</small>
              </div>
              <input
                type="checkbox"
                checked={settings.telebirrEnabled}
                onChange={(e) =>
                  setSettings({ ...settings, telebirrEnabled: e.target.checked })
                }
              />
            </label>
          </div>

          <button type="submit" className="pill primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save settings'}
          </button>
        </form>
      )}
    </AdminShell>
  );
}

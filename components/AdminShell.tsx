'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

const NAV = [
  { href: '/admin', label: 'Overview', icon: '◈' },
  { href: '/admin/orders', label: 'Orders', icon: '▤' },
  { href: '/admin/menu', label: 'Menu & Modifiers', icon: '☕' },
  { href: '/admin/inventory', label: 'Inventory', icon: '▣' },
  { href: '/admin/reports', label: 'Reports & Profit', icon: '◔' },
  { href: '/admin/staff', label: 'Staff & Roles', icon: '◎' },
  { href: '/admin/settings', label: 'Settings', icon: '⚙' },
];

export default function AdminShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<{ email: string; role: string } | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    void fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) setUser(d.user);
      })
      .catch(() => null);
  }, []);

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  };

  return (
    <div className="admin-shell">
      <aside className={`admin-sidebar${mobileOpen ? ' open' : ''}`}>
        <div className="admin-brand">
          <Link href="/admin" className="admin-brand-link">
            <span className="brand-am">አይ ቡና</span>
            <span className="admin-brand-tag">Operations</span>
          </Link>
          <button
            type="button"
            className="admin-mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            ×
          </button>
        </div>

        <nav className="admin-nav" aria-label="Admin navigation">
          {NAV.map((item) => {
            const active =
              item.href === '/admin'
                ? pathname === '/admin'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`admin-nav-item${active ? ' active' : ''}`}
                onClick={() => setMobileOpen(false)}
              >
                <span className="admin-nav-icon" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="admin-sidebar-footer">
          <Link href="/craft" className="admin-store-link" target="_blank">
            View Customer Store ↗
          </Link>
          {user && (
            <div className="admin-user-card">
              <div>
                <strong>{user.role.toUpperCase()}</strong>
                <small>{user.email}</small>
              </div>
              <button type="button" onClick={logout} className="admin-logout-btn">
                Sign out
              </button>
            </div>
          )}
        </div>
      </aside>

      {mobileOpen && (
        <div
          className="admin-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
            >
              ≡
            </button>
            <div>
              <h1>{title}</h1>
              {subtitle && <p>{subtitle}</p>}
            </div>
          </div>
          {actions && <div className="admin-topbar-actions">{actions}</div>}
        </header>

        <div className="admin-content">{children}</div>
      </div>
    </div>
  );
}

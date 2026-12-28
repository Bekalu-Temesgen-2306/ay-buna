'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const IS_DEV = process.env.NODE_ENV !== 'production';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState(IS_DEV ? 'owner@aybuna.local' : '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not sign in.');
        return;
      }
      router.push(data.redirectTo || '/admin');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="admin-login-page">
      <div className="admin-login-card">
        <div className="admin-login-head">
          <span className="brand-am">አይ ቡና</span>
          <h1>Staff sign in</h1>
          <p>Protected workspace for owners, managers, cashiers &amp; baristas.</p>
        </div>

        <form onSubmit={onSubmit} className="admin-login-form">
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="owner@yourdomain.com"
              autoComplete="email"
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Enter staff password"
              autoComplete="current-password"
            />
          </label>

          {error && <p className="checkout-error">{error}</p>}

          <button type="submit" className="pill primary full" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in to Operations →'}
          </button>
        </form>

        {IS_DEV && (
          <div className="admin-demo-hint">
            <strong>Local demo logins (click to fill)</strong>
            <div className="demo-role-grid">
              {(
                [
                  ['Owner', 'owner@aybuna.local', 'aybuna2026'],
                  ['Manager', 'manager@aybuna.local', 'manager2026'],
                  ['Cashier', 'cashier@aybuna.local', 'cashier2026'],
                  ['Barista', 'barista@aybuna.local', 'barista2026'],
                ] as const
              ).map(([label, em, pw]) => (
                <button
                  key={label}
                  type="button"
                  className="demo-role-chip"
                  onClick={() => {
                    setEmail(em);
                    setPassword(pw);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <small>Hidden automatically in production builds.</small>
          </div>
        )}

        <Link href="/" className="admin-back-link">
          ← Back to customer store
        </Link>
      </div>
    </main>
  );
}

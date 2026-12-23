'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';

interface TxDetails {
  orderId: string;
  code: string;
  customerName: string;
  total: number;
  currency: string;
  paymentStatus: string;
  txRef: string;
  items: { productNameSnapshot: string; quantity: number; lineTotal: number; details: string }[];
}

export default function TestPayPage() {
  const { txRef } = useParams<{ txRef: string }>();
  const router = useRouter();
  const [tx, setTx] = useState<TxDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    void fetch(`/api/payments/verify?tx_ref=${encodeURIComponent(txRef)}`, {
      cache: 'no-store',
    })
      .then(async (r) => {
        if (!r.ok) throw new Error('Transaction not found');
        setTx(await r.json());
      })
      .catch(() => setError('Could not find this payment session.'))
      .finally(() => setLoading(false));
  }, [txRef]);

  const simulate = async (outcome: 'paid' | 'failed') => {
    if (!tx || busy) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ txRef: tx.txRef, outcome }),
      });
      if (!res.ok) throw new Error('Verification failed');
      router.push(`/order/${tx.orderId}`);
    } catch {
      setError('Could not verify payment. Please try again.');
      setBusy(false);
    }
  };

  return (
    <main className="order-page">
      <SiteHeader />

      <div className="pay-sim-wrap">
        <section className="pay-sim-card">
          <span className="test-mode-badge">TEST MODE · NO REAL MONEY CHARGED</span>
          <h1>Telebirr Checkout</h1>
          <p className="pay-sim-sub">
            Simulated Chapa hosted checkout for safe client &amp; merchant demos.
          </p>

          {loading ? (
            <p className="admin-loading">Loading transaction…</p>
          ) : error && !tx ? (
            <div className="admin-empty-box">
              <p>{error}</p>
              <Link href="/craft" className="pill primary">
                Return to Craft
              </Link>
            </div>
          ) : (
            tx && (
              <>
                <div className="pay-sim-summary">
                  <div className="pay-sim-row">
                    <span>Order</span>
                    <strong>{tx.code}</strong>
                  </div>
                  <div className="pay-sim-row">
                    <span>Customer</span>
                    <strong>{tx.customerName}</strong>
                  </div>
                  <div className="pay-sim-row">
                    <span>Reference</span>
                    <strong className="mono">{tx.txRef}</strong>
                  </div>
                  <div className="pay-sim-items">
                    {tx.items.map((it, i) => (
                      <div key={i} className="pay-sim-row">
                        <span>
                          {it.quantity}× {it.productNameSnapshot}
                        </span>
                        <em>{it.lineTotal} ETB</em>
                      </div>
                    ))}
                  </div>
                  <div className="pay-sim-total">
                    <span>Amount due</span>
                    <strong>
                      {tx.total} {tx.currency}
                    </strong>
                  </div>
                </div>

                {error && <p className="checkout-error">{error}</p>}

                <div className="pay-sim-actions">
                  <button
                    type="button"
                    className="pill primary full"
                    disabled={busy}
                    onClick={() => simulate('paid')}
                  >
                    {busy ? 'Verifying…' : `Confirm Telebirr Payment · ${tx.total} ETB`}
                  </button>
                  <button
                    type="button"
                    className="pill admin-danger-btn full"
                    disabled={busy}
                    onClick={() => simulate('failed')}
                  >
                    Simulate failed payment
                  </button>
                  <Link href={`/order/${tx.orderId}`} className="admin-back-link">
                    Skip payment &amp; view order →
                  </Link>
                </div>
              </>
            )
          )}
        </section>
      </div>
    </main>
  );
}

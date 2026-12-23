'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DRINKS, formatBirr } from '@/lib/menu';
import { useRitual } from './RitualContext';

export default function RitualDrawer() {
  const {
    cart,
    cartCount,
    cartTotal,
    drawerOpen,
    setDrawerOpen,
    adjustCartQty,
    removeCartItem,
    submitOrder,
  } = useRitual();

  const [mounted, setMounted] = useState(false);
  const [closing, setClosing] = useState(false);
  const [removingKey, setRemovingKey] = useState<string | null>(null);
  const [step, setStep] = useState<'cart' | 'checkout'>('cart');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [pickupNote, setPickupNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'telebirr'>('cash');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (drawerOpen) {
      setMounted(true);
      setClosing(false);
    } else if (mounted) {
      setClosing(true);
      const t = window.setTimeout(() => {
        setMounted(false);
        setClosing(false);
        setStep('cart');
        setError('');
      }, 240);
      return () => window.clearTimeout(t);
    }
  }, [drawerOpen, mounted]);

  if (!mounted) return null;

  const close = () => setDrawerOpen(false);

  const handleRemove = (key: string) => {
    setRemovingKey(key);
    window.setTimeout(() => {
      removeCartItem(key);
      setRemovingKey(null);
    }, 200);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cart.length || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      await submitOrder(customerName, customerPhone, pickupNote, paymentMethod);
      setCustomerName('');
      setCustomerPhone('');
      setPickupNote('');
      setPaymentMethod('cash');
      setStep('cart');
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Could not place your order. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className={`drawer-backdrop${closing ? ' closing' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="My Ritual cart"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <aside className={`ritual-drawer${closing ? ' closing' : ''}`}>
        <div className="drawer-head">
          <div>
            <p className="drawer-eyebrow">አይ ቡና · {step === 'cart' ? 'My Ritual' : 'Checkout'}</p>
            <h2>
              {step === 'cart'
                ? cartCount > 0
                  ? `${cartCount} cup${cartCount === 1 ? '' : 's'}`
                  : 'Empty tray'
                : 'Your order'}
            </h2>
          </div>
          <button
            type="button"
            className="drawer-close"
            aria-label="Close My Ritual"
            onClick={close}
          >
            ×
          </button>
        </div>

        {cart.length === 0 ? (
          <div className="drawer-empty">
            <img
              src="/images/buna-ceremony.jpg"
              alt="Ethiopian coffee ceremony tray"
              className="drawer-empty-img"
            />
            <p>Nothing poured yet.</p>
            <Link href="/craft" className="pill primary" onClick={close}>
              Craft your cup <span aria-hidden="true">→</span>
            </Link>
          </div>
        ) : step === 'cart' ? (
          <>
            <div className="drawer-items">
              {cart.map((item) => {
                const drink = DRINKS[item.config.d];
                const isRemoving = removingKey === item.key;
                return (
                  <div
                    key={item.key}
                    className={`drawer-item${isRemoving ? ' removing' : ''}`}
                  >
                    <img
                      src={drink.image}
                      alt={drink.name}
                      className="drawer-item-thumb"
                    />
                    <div className="drawer-item-body">
                      <div className="drawer-item-top">
                        <strong>{item.title}</strong>
                        <button
                          type="button"
                          className="drawer-remove"
                          aria-label={`Remove ${item.title}`}
                          onClick={() => handleRemove(item.key)}
                        >
                          Remove
                        </button>
                      </div>
                      <small>{item.details}</small>
                      <div className="drawer-item-bottom">
                        <div className="qty-controls dark">
                          <button
                            type="button"
                            aria-label={`Decrease quantity of ${item.title}`}
                            onClick={() => adjustCartQty(item.key, -1)}
                          >
                            −
                          </button>
                          <span key={item.q} className="qty-pop">
                            {item.q}
                          </span>
                          <button
                            type="button"
                            aria-label={`Increase quantity of ${item.title}`}
                            onClick={() => adjustCartQty(item.key, 1)}
                          >
                            +
                          </button>
                        </div>
                        <em className="drawer-line-price">{formatBirr(item.price * item.q)}</em>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="drawer-footer">
              <div className="drawer-total-row">
                <span>Total</span>
                <strong>{formatBirr(cartTotal)}</strong>
              </div>
              <button
                type="button"
                className="pill primary full"
                onClick={() => setStep('checkout')}
              >
                Checkout <span aria-hidden="true">→</span>
              </button>
            </div>
          </>
        ) : (
          <form className="drawer-checkout" onSubmit={handlePlaceOrder}>
            <div className="checkout-preview">
              <span>{cartCount} cup{cartCount === 1 ? '' : 's'}</span>
              <strong>{formatBirr(cartTotal)}</strong>
            </div>

            <label className="field">
              <span>Name for the cup</span>
              <input
                type="text"
                placeholder="e.g. Selam"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                maxLength={80}
              />
            </label>

            <label className="field">
              <span>Phone number</span>
              <input
                type="tel"
                placeholder="+251 9XX XXX XXX"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                maxLength={32}
              />
            </label>

            <div className="field">
              <span>Payment method</span>
              <div className="pay-method-grid">
                <button
                  type="button"
                  className={`pay-choice${paymentMethod === 'cash' ? ' active' : ''}`}
                  aria-pressed={paymentMethod === 'cash'}
                  onClick={() => setPaymentMethod('cash')}
                >
                  <strong>Cash on pickup</strong>
                  <small>Pay at counter</small>
                </button>
                <button
                  type="button"
                  className={`pay-choice${paymentMethod === 'telebirr' ? ' active' : ''}`}
                  aria-pressed={paymentMethod === 'telebirr'}
                  onClick={() => setPaymentMethod('telebirr')}
                >
                  <strong>Telebirr</strong>
                  <small>Test mode</small>
                </button>
              </div>
            </div>

            <label className="field">
              <span>Pickup note</span>
              <textarea
                rows={2}
                placeholder="Extra warm, light foam…"
                value={pickupNote}
                onChange={(e) => setPickupNote(e.target.value)}
                maxLength={160}
              />
            </label>

            {error && <p className="checkout-error">{error}</p>}

            <div className="drawer-footer">
              <button type="submit" className="pill primary full" disabled={submitting}>
                {submitting ? 'Sending…' : `Place Order · ${formatBirr(cartTotal)}`}
              </button>
              <button type="button" className="pill ghost full" onClick={() => setStep('cart')}>
                ← Back
              </button>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
}

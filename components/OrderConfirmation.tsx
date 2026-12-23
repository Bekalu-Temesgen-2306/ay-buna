'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { formatBirr } from '@/lib/menu';
import type { OrderRecord } from './RitualContext';
import { useRitual } from './RitualContext';
import SiteHeader from './SiteHeader';

const BREW_MS = 12000;
const ORDER_PREFIX = 'aybuna_order_';

const CEREMONY_SCENES = [
  {
    src: '/images/explore-roast.jpg',
    label: 'Roasting',
    line: 'Green beans awaken over warm embers.',
  },
  {
    src: '/images/explore-flame.jpg',
    label: 'Brewing',
    line: 'Heat deepens floral sweetness into cacao.',
  },
  {
    src: '/images/explore-pour.jpg',
    label: 'Pouring',
    line: 'Poured high from black clay into porcelain.',
  },
  {
    src: '/images/buna-ceremony.jpg',
    label: 'Served',
    line: 'Come closer. Your coffee is warm and waiting.',
  },
];

export default function OrderConfirmation({ id }: { id: string }) {
  const { audio, setJournalOpen } = useRitual();
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);
  const [ceremonyOpen, setCeremonyOpen] = useState(false);
  const startRef = useRef<number>(performance.now());
  const readyChimedRef = useRef(false);

  const shortCode = order?.code || `AB-${id.replace(/-/g, '').slice(0, 4).toUpperCase()}`;

  // Hydrate immediately from sessionStorage then poll live backend status every 5s
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(`${ORDER_PREFIX}${id}`);
      if (raw) setOrder(JSON.parse(raw));
    } catch {
      // ignore
    }

    const poll = async () => {
      try {
        const res = await fetch(`/api/orders/${id}`, { cache: 'no-store' });
        if (res.ok) {
          const live = (await res.json()) as OrderRecord;
          setOrder(live);
        }
      } catch {
        // ignore offline polling errors
      }
    };
    void poll();
    const timer = window.setInterval(poll, 5000);
    return () => window.clearInterval(timer);
  }, [id]);

  useEffect(() => {
    let raf = 0;
    const tick = (t: number) => {
      const q = Math.min(1, Math.max(0, (t - startRef.current) / BREW_MS));
      setProgress(q);
      if (q >= 1 && !readyChimedRef.current) {
        readyChimedRef.current = true;
        audio?.playReadyChime();
      }
      if (q < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [audio]);

  useEffect(() => {
    if (!ceremonyOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCeremonyOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ceremonyOpen]);

  const skipToReady = () => {
    startRef.current = performance.now() - BREW_MS;
    setProgress(1);
    if (!readyChimedRef.current) {
      readyChimedRef.current = true;
      audio?.playReadyChime();
    }
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(shortCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  // Prefer real staff status from /admin/orders when updated
  const statusMap: Record<string, number> = {
    new: 0,
    accepted: 1,
    preparing: 2,
    ready: 3,
    completed: 3,
  };
  const liveStage =
    order?.orderStatus && order.orderStatus in statusMap
      ? statusMap[order.orderStatus]
      : null;
  const isReady = liveStage !== null ? liveStage >= 3 : progress >= 1;
  const stageIdx =
    liveStage !== null
      ? liveStage
      : progress < 0.2
        ? 0
        : progress < 0.55
          ? 1
          : progress < 0.99
            ? 2
            : 3;
  const displayProgress =
    liveStage !== null ? [0.18, 0.45, 0.78, 1][liveStage] : progress;
  const stages = ['Received', 'Accepted', 'Preparing', 'Ready!'];
  const activeScene = CEREMONY_SCENES[stageIdx];

  return (
    <main className="order-page">
      <SiteHeader />

      <div className="order-layout">
        <div className="order-photo-card">
          <img
            src={isReady ? '/images/buna-ceremony.jpg' : '/images/buna-pour.jpg'}
            alt={
              isReady
                ? 'Freshly poured cups of Ethiopian coffee ready on a woven tray'
                : 'Hands pouring hot Ethiopian coffee from a painted clay jebena'
            }
            className="order-photo"
          />
          <div className="order-photo-shade" aria-hidden="true" />
          <div className="order-photo-overlay">
            <span className="stage-pill">
              {isReady ? 'ቡና ደርሷል · Ready' : 'ማንቆርቆር · Preparing'}
            </span>
            <p>
              {isReady
                ? 'Come closer. Your coffee is warm and waiting.'
                : 'Every cup is poured with patience — never rushed.'}
            </p>
          </div>
        </div>

        <section className="order-ticket-card">
          <p className="receipt-eyebrow">አመሰግናለሁ · Order Confirmed</p>
          <h1>{isReady ? 'Your cup is ready' : 'We are brewing your ritual'}</h1>

          <div className="order-code-banner">
            <div>
              <small>Order number</small>
              <strong>{shortCode}</strong>
            </div>
            <button type="button" className="pill ghost" onClick={copyCode}>
              {copied ? 'Copied!' : 'Copy code'}
            </button>
          </div>

          <div className="order-progress">
            <div className="brew-bar-track dark">
              <div className="brew-bar-fill" style={{ width: `${Math.round(displayProgress * 100)}%` }} />
            </div>
            <div className="order-stages">
              {stages.map((label, i) => (
                <span key={label} className={i <= stageIdx ? 'active' : ''}>
                  {label}
                </span>
              ))}
            </div>
          </div>

          {order && (
            <div className="order-summary-box">
              <div className="order-meta-line">
                <span>For {order.customerName}</span>
                <span>
                  {order.paymentStatus === 'paid'
                    ? 'Paid ✓'
                    : order.paymentStatus === 'cash_due'
                      ? 'Cash due at counter'
                      : order.paymentStatus === 'pending'
                        ? 'Telebirr (test) pending'
                        : 'Demo order'}
                </span>
              </div>
              {order.rejectionReason && (
                <p className="order-card-reject">Order update: {order.rejectionReason}</p>
              )}
              {order.pickupNote && (
                <p className="order-note-line">Note: “{order.pickupNote}”</p>
              )}
              <div className="order-lines">
                {order.summary.map((item, i) => (
                  <div key={`${item.title}-${i}`} className="order-line">
                    <div>
                      <strong>
                        {item.quantity} × {item.title}
                      </strong>
                      <small>{item.details}</small>
                    </div>
                    <em>{formatBirr(item.lineTotal)}</em>
                  </div>
                ))}
              </div>
              <div className="order-total-line">
                <span>Total</span>
                <strong>{formatBirr(order.total)}</strong>
              </div>
            </div>
          )}

          <div className="order-actions">
            <button type="button" className="pill subtle" onClick={() => setCeremonyOpen(true)}>
              Ceremony mode
            </button>
            {!isReady && (
              <button type="button" className="pill ghost" onClick={skipToReady}>
                Skip to ready →
              </button>
            )}
            <button type="button" className="pill ghost" onClick={() => setJournalOpen(true)}>
              Journal
            </button>
            <Link href="/craft" className="pill primary">
              Craft another <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      </div>

      {/* Optional immersive Ceremony Mode overlay */}
      {ceremonyOpen && (
        <div className="ceremony-overlay" role="dialog" aria-modal="true" aria-label="Ceremony mode">
          <img
            key={activeScene.src}
            src={activeScene.src}
            alt={activeScene.label}
            className="ceremony-bg-img"
          />
          <div className="ceremony-scrim" aria-hidden="true" />
          <button
            type="button"
            className="pill ghost ceremony-exit"
            onClick={() => setCeremonyOpen(false)}
          >
            Exit ceremony ×
          </button>

          <div className="ceremony-content">
            <p className="hero-eyebrow">
              <span className="eyebrow-line" aria-hidden="true" />
              {shortCode} · {activeScene.label}
              <span className="eyebrow-line" aria-hidden="true" />
            </p>
            <h2>{activeScene.line}</h2>
            <div className="ceremony-dots">
              {CEREMONY_SCENES.map((sc, i) => (
                <span key={sc.label} className={i <= stageIdx ? 'active' : ''}>
                  {sc.label}
                </span>
              ))}
            </div>
            <div className="brew-bar-track ceremony-bar">
              <div className="brew-bar-fill" style={{ width: `${Math.round(progress * 100)}%` }} />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

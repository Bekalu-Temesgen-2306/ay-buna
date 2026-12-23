'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import { BunaAudio } from '@/lib/audio';
import {
  formatDrinkLabel,
  unitPrice,
  type CupConfig,
  type DrinkId,
} from '@/lib/menu';
import CoffeeJournal, { type JournalEntry, type JournalItem } from './CoffeeJournal';
import RitualDrawer from './RitualDrawer';

export interface RitualCartItem extends JournalItem {
  id: string;
}

export interface OrderRecord {
  id: string;
  code?: string;
  total: number;
  saved: boolean;
  customerName: string;
  customerPhone?: string;
  pickupNote: string;
  orderStatus?: string;
  paymentMethod?: 'cash' | 'telebirr';
  paymentStatus?: string;
  checkoutUrl?: string;
  rejectionReason?: string;
  createdAt: string;
  summary: {
    title: string;
    details: string;
    quantity: number;
    lineTotal: number;
    drinkId: DrinkId;
  }[];
}

interface RitualContextValue {
  cart: RitualCartItem[];
  cartCount: number;
  cartTotal: number;
  journal: JournalEntry[];
  savedCreations: JournalItem[];
  soundOn: boolean;
  audio: BunaAudio | null;
  drawerOpen: boolean;
  journalOpen: boolean;
  toast: string | null;
  pulseCart: boolean;
  replayTarget: CupConfig | null;
  clearReplayTarget: () => void;
  toggleSound: () => void;
  setDrawerOpen: (open: boolean) => void;
  setJournalOpen: (open: boolean) => void;
  addToCart: (config: CupConfig, quantity: number) => void;
  adjustCartQty: (key: string, delta: number) => void;
  removeCartItem: (key: string) => void;
  saveCreation: (config: CupConfig) => void;
  removeSavedCreation: (key: string) => void;
  clearJournal: () => void;
  replayDrink: (config: CupConfig) => void;
  submitOrder: (
    customerName: string,
    customerPhone: string,
    pickupNote: string,
    paymentMethod: 'cash' | 'telebirr',
  ) => Promise<void>;
  notify: (msg: string) => void;
}

const JOURNAL_KEY = 'aybuna_journal_v3';
const SAVED_KEY = 'aybuna_saved_v1';
const CART_KEY = 'aybuna_cart_v1';
const ORDER_PREFIX = 'aybuna_order_';

const RitualContext = createContext<RitualContextValue | null>(null);

export function useRitual() {
  const ctx = useContext(RitualContext);
  if (!ctx) throw new Error('useRitual must be used inside RitualProvider');
  return ctx;
}

export function RitualProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const audioRef = useRef<BunaAudio | null>(null);
  const toastTimerRef = useRef<number>(0);

  const [cart, setCart] = useState<RitualCartItem[]>([]);
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [savedCreations, setSavedCreations] = useState<JournalItem[]>([]);
  const [soundOn, setSoundOn] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [journalOpen, setJournalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [pulseCart, setPulseCart] = useState(false);
  const [replayTarget, setReplayTarget] = useState<CupConfig | null>(null);

  useEffect(() => {
    audioRef.current = new BunaAudio();
    try {
      const rawCart = localStorage.getItem(CART_KEY);
      if (rawCart) setCart(JSON.parse(rawCart));
      const rawJournal =
        localStorage.getItem(JOURNAL_KEY) ||
        localStorage.getItem('aybuna_v2') ||
        localStorage.getItem('aybuna');
      if (rawJournal) setJournal(JSON.parse(rawJournal));
      const rawSaved = localStorage.getItem(SAVED_KEY);
      if (rawSaved) setSavedCreations(JSON.parse(rawSaved));
    } catch {
      // ignore storage errors
    }
    return () => {
      window.clearTimeout(toastTimerRef.current);
      audioRef.current?.dispose();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        setJournalOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const toggleSound = useCallback(() => {
    if (!audioRef.current) audioRef.current = new BunaAudio();
    const next = audioRef.current.toggle();
    setSoundOn(next);
  }, []);

  const addToCart = useCallback(
    (config: CupConfig, quantity: number) => {
      const lbl = formatDrinkLabel(config);
      const priceVal = unitPrice(config);
      setCart((prev) => {
        const idx = prev.findIndex((it) => it.key === lbl.key);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = {
            ...next[idx],
            q: Math.min(20, next[idx].q + quantity),
          };
          return next;
        }
        return [
          ...prev,
          {
            id: lbl.key,
            key: lbl.key,
            title: lbl.title,
            details: lbl.details,
            price: priceVal,
            q: Math.min(20, quantity),
            config: { ...config },
          },
        ];
      });
      audioRef.current?.playClink();
      setPulseCart(true);
      window.setTimeout(() => setPulseCart(false), 500);
      notify(`Added ${quantity} × ${lbl.title} to My Ritual`);
    },
    [notify],
  );

  const adjustCartQty = useCallback((key: string, delta: number) => {
    audioRef.current?.playClink();
    setCart((prev) => {
      const idx = prev.findIndex((it) => it.key === key);
      if (idx < 0) return prev;
      const next = [...prev];
      const newQ = next[idx].q + delta;
      if (newQ <= 0) next.splice(idx, 1);
      else next[idx] = { ...next[idx], q: Math.min(20, newQ) };
      return next;
    });
  }, []);

  const removeCartItem = useCallback((key: string) => {
    setCart((prev) => prev.filter((it) => it.key !== key));
  }, []);

  const saveCreation = useCallback(
    (config: CupConfig) => {
      const lbl = formatDrinkLabel(config);
      const item: JournalItem = {
        key: lbl.key,
        title: lbl.title,
        details: lbl.details,
        price: unitPrice(config),
        q: 1,
        config: { ...config },
      };
      setSavedCreations((prev) => {
        if (prev.some((p) => p.key === lbl.key)) {
          notify('Already saved in your Journal.');
          return prev;
        }
        const next = [item, ...prev].slice(0, 12);
        try {
          localStorage.setItem(SAVED_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        audioRef.current?.playStamp();
        notify(`Saved "${lbl.title}" to your Journal`);
        return next;
      });
    },
    [notify],
  );

  const removeSavedCreation = useCallback((key: string) => {
    setSavedCreations((prev) => {
      const next = prev.filter((p) => p.key !== key);
      try {
        localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const clearJournal = useCallback(() => {
    setJournal([]);
    try {
      localStorage.removeItem(JOURNAL_KEY);
      localStorage.removeItem('aybuna_v2');
      localStorage.removeItem('aybuna');
    } catch {
      // ignore
    }
  }, []);

  const replayDrink = useCallback(
    (config: CupConfig) => {
      setReplayTarget({ ...config });
      setJournalOpen(false);
      setDrawerOpen(false);
      audioRef.current?.playPour(0.8);
      router.push('/craft');
    },
    [router],
  );

  const clearReplayTarget = useCallback(() => setReplayTarget(null), []);

  const submitOrder = useCallback(
    async (
      customerName: string,
      customerPhone: string,
      pickupNote: string,
      paymentMethod: 'cash' | 'telebirr',
    ) => {
      if (!cart.length) return;
      const payload = {
        items: cart.map((it) => ({ ...it.config, quantity: it.q })),
        customerName,
        customerPhone,
        pickupNote,
        paymentMethod,
      };
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Order failed');
      }
      const data = (await res.json()) as OrderRecord;

      const entry: JournalEntry = {
        date: new Date().toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
        items: cart.map(({ id: _id, ...rest }) => rest),
      };
      setJournal((prev) => {
        const next = [...prev, entry];
        try {
          localStorage.setItem(JOURNAL_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });

      try {
        sessionStorage.setItem(`${ORDER_PREFIX}${data.id}`, JSON.stringify(data));
      } catch {
        // ignore
      }

      setCart([]);
      setDrawerOpen(false);
      audioRef.current?.playStamp();
      // Route Telebirr/Chapa orders straight to hosted checkout; Cash orders go to live tracker
      if (data.checkoutUrl) {
        if (data.checkoutUrl.startsWith('http')) {
          window.location.href = data.checkoutUrl;
        } else {
          router.push(data.checkoutUrl);
        }
      } else {
        router.push(`/order/${data.id}`);
      }
    },
    [cart, router],
  );

  const cartCount = useMemo(() => cart.reduce((n, it) => n + it.q, 0), [cart]);
  const cartTotal = useMemo(() => cart.reduce((n, it) => n + it.price * it.q, 0), [cart]);

  const value = useMemo<RitualContextValue>(
    () => ({
      cart,
      cartCount,
      cartTotal,
      journal,
      savedCreations,
      soundOn,
      audio: audioRef.current,
      drawerOpen,
      journalOpen,
      toast,
      pulseCart,
      replayTarget,
      clearReplayTarget,
      toggleSound,
      setDrawerOpen,
      setJournalOpen,
      addToCart,
      adjustCartQty,
      removeCartItem,
      saveCreation,
      removeSavedCreation,
      clearJournal,
      replayDrink,
      submitOrder,
      notify,
    }),
    [
      cart,
      cartCount,
      cartTotal,
      journal,
      savedCreations,
      soundOn,
      drawerOpen,
      journalOpen,
      toast,
      pulseCart,
      replayTarget,
      clearReplayTarget,
      toggleSound,
      addToCart,
      adjustCartQty,
      removeCartItem,
      saveCreation,
      removeSavedCreation,
      clearJournal,
      replayDrink,
      submitOrder,
      notify,
    ],
  );

  return (
    <RitualContext.Provider value={value}>
      {children}

      {/* Global slide-over My Ritual drawer */}
      <RitualDrawer />

      {/* Global Coffee Journal modal */}
      {journalOpen && (
        <div
          className="journal-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Your Coffee Journal"
          onClick={(e) => {
            if (e.target === e.currentTarget) setJournalOpen(false);
          }}
        >
          <div className="journal-modal-inner">
            <CoffeeJournal
              entries={journal}
              savedCreations={savedCreations}
              onReplay={replayDrink}
              onRemoveSaved={removeSavedCreation}
              onClear={clearJournal}
              onClose={() => setJournalOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Brief subtle toast confirmation with auto-dismiss progress */}
      {toast && (
        <div key={toast} className="toast-banner" role="status" aria-live="polite">
          <span className="toast-dot" aria-hidden="true" />
          <span>{toast}</span>
          {cart.length > 0 && (
            <button
              type="button"
              className="toast-action"
              onClick={() => {
                setToast(null);
                setDrawerOpen(true);
              }}
            >
              View →
            </button>
          )}
          <span className="toast-progress" aria-hidden="true" />
        </div>
      )}
    </RitualContext.Provider>
  );
}

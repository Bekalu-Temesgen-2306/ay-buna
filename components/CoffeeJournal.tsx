'use client';

import { DRINKS, getOriginMeta, type CupConfig, type DrinkId } from '@/lib/menu';

export interface JournalItem {
  key: string;
  title: string;
  details: string;
  price: number;
  q: number;
  config: CupConfig;
}

export interface JournalEntry {
  date: string;
  items: JournalItem[];
}

interface Props {
  entries: JournalEntry[];
  savedCreations?: JournalItem[];
  onReplay: (config: CupConfig) => void;
  onRemoveSaved?: (key: string) => void;
  onClear: () => void;
  onClose?: () => void;
}

const ROUNDS = [
  { am: 'አቦል', en: 'Abol · 1st' },
  { am: 'ቶና', en: 'Tona · 2nd' },
  { am: 'በረካ', en: 'Bereka · 3rd' },
];

export default function CoffeeJournal({
  entries,
  savedCreations = [],
  onReplay,
  onRemoveSaved,
  onClear,
  onClose,
}: Props) {
  const totalVisits = entries.length;
  const completedRounds = Math.floor(totalVisits / 3);
  const doneInRound = totalVisits > 0 ? ((totalVisits - 1) % 3) + 1 : 0;

  // Compute favorite drink when visits exist
  const counts: Record<string, { qty: number; drinkId: DrinkId; title: string }> = {};
  for (const visit of entries) {
    for (const item of visit.items) {
      const id = item.config?.d ?? 'buna';
      if (!counts[id]) {
        counts[id] = { qty: 0, drinkId: id, title: DRINKS[id]?.name ?? item.title };
      }
      counts[id].qty += item.q;
    }
  }
  const fav = Object.values(counts).sort((a, b) => b.qty - a.qty)[0] ?? null;
  const personality = fav
    ? fav.drinkId === 'buna'
      ? 'Keeper of tradition — you honor the slow clay pour.'
      : fav.drinkId === 'iced'
        ? 'Highland explorer — crisp, bright, and effortlessly cool.'
        : 'Velvet ritualist — drawn to balanced warmth and smooth crema.'
    : '';

  // Group recent visits under unique dates
  const grouped: { date: string; items: JournalItem[] }[] = [];
  for (const visit of entries.slice(-8).reverse()) {
    const last = grouped[grouped.length - 1];
    if (last && last.date === visit.date) {
      last.items.push(...visit.items);
    } else {
      grouped.push({ date: visit.date, items: [...visit.items] });
    }
  }

  return (
    <section className="journal-book" aria-label="Your coffee journal">
      <div className="journal-head">
        <h2>Your Coffee Journal</h2>
        <div className="journal-head-right">
          {totalVisits > 0 && (
            <span className="journal-rounds">
              {totalVisits} visit{totalVisits === 1 ? '' : 's'}
              {completedRounds > 0 &&
                ` · ${completedRounds} round${completedRounds === 1 ? '' : 's'} complete`}
            </span>
          )}
          {onClose && (
            <button
              type="button"
              className="journal-close-btn"
              aria-label="Close journal"
              onClick={onClose}
            >
              ×
            </button>
          )}
        </div>
      </div>

      <div className="journal-banner">
        <img src="/images/buna-ceremony.jpg" alt="Traditional Ethiopian buna ceremony" />
        <div className="journal-banner-caption">
          <span>አቦል · ቶና · በረካ</span>
          <small>Three pours complete the traditional ceremony round.</small>
        </div>
      </div>

      <div className="stamps">
        {ROUNDS.map((r, i) => (
          <div key={r.am} className={`stamp${i < doneInRound ? ' inked' : ''}`}>
            <strong>{r.am}</strong>
            <small>{r.en}</small>
          </div>
        ))}
      </div>

      {totalVisits === 0 ? (
        <p className="journal-empty">
          No visits stamped yet. Place an order to earn your <strong>አቦል (Abol)</strong> stamp, or
          save any custom cup below.
        </p>
      ) : (
        <p className="journal-round-note">
          {doneInRound === 3
            ? 'Round complete. በረካ — the blessing cup is yours.'
            : `${3 - doneInRound} more visit${3 - doneInRound === 1 ? '' : 's'} to earn your በረካ blessing stamp.`}
        </p>
      )}

      {fav && (
        <div className="fav-card">
          <span className="fav-glyph" aria-hidden="true">
            <svg width="44" height="44" viewBox="0 0 48 48" fill="none">
              <ellipse cx="24" cy="40" rx="16" ry="4" fill="#d9a441" opacity="0.28" />
              <ellipse cx="24" cy="39" rx="13" ry="3" fill="#f3e8d6" />
              <path d="M13 18c1 12 4 20 11 20s10-8 11-20H13z" fill="#f7efe2" />
              <path d="M14 25c4 2.5 16 2.5 20 0" stroke="#9c2f22" strokeWidth="2.4" />
              <path d="M14 27.6c4 2.2 16 2.2 20 0" stroke="#dfa853" strokeWidth="1.2" />
              <ellipse cx="24" cy="18" rx="11" ry="3.2" fill="#2c1208" stroke="#f7efe2" strokeWidth="1.5" />
              <path
                d="M19 13c-1.5-2.5 1.5-4 0-6.5M24 12c-1.5-2.5 1.5-4 0-6.5M29 13c-1.5-2.5 1.5-4 0-6.5"
                stroke="#eab062"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.7"
              />
            </svg>
          </span>
          <div className="fav-body">
            <small className="fav-label">Your signature cup</small>
            <strong>{fav.title}</strong>
            <small>{personality}</small>
            <span className="fav-count">
              {fav.qty} cup{fav.qty === 1 ? '' : 's'} poured
            </span>
          </div>
        </div>
      )}

      {savedCreations.length > 0 && (
        <>
          <h3 className="journal-subhead">Saved creations</h3>
          <div className="journal-list">
            {savedCreations.map((item) => (
              <div key={item.key} className="journal-entry">
                <div className="journal-entry-text">
                  <strong>{item.title}</strong>
                  <small>{item.details}</small>
                </div>
                <div className="journal-entry-actions">
                  <button
                    type="button"
                    className="journal-replay-btn"
                    onClick={() => onReplay(item.config)}
                  >
                    Load
                  </button>
                  {onRemoveSaved && (
                    <button
                      type="button"
                      className="journal-clear-btn"
                      aria-label={`Remove ${item.title} from saved`}
                      onClick={() => onRemoveSaved(item.key)}
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {grouped.length > 0 && (
        <>
          <h3 className="journal-subhead">Recent pours</h3>
          <div className="journal-list">
            {grouped.map((group, gIdx) => (
              <div key={`${group.date}-${gIdx}`} className="journal-day-group">
                <p className="journal-day">{group.date}</p>
                {group.items.map((item, iIdx) => {
                  const originName = getOriginMeta(item.config?.origin).name;
                  return (
                    <div key={`${item.key}-${iIdx}`} className="journal-entry">
                      <div className="journal-entry-text">
                        <strong>
                          {item.q} × {item.title}
                        </strong>
                        <small>{item.details || originName}</small>
                      </div>
                      {item.config && (
                        <button
                          type="button"
                          className="journal-replay-btn"
                          onClick={() => onReplay(item.config)}
                        >
                          Pour again
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="journal-footer">
            <button type="button" className="journal-clear-btn" onClick={onClear}>
              Reset visit stamps
            </button>
          </div>
        </>
      )}
    </section>
  );
}

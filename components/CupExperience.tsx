'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  calculateCaffeine,
  calculateIntensity,
  computeFlavorStats,
  DEFAULT_CUP,
  DRINK_LIST,
  DRINKS,
  ETHIOPIAN_TOUCHES,
  formatBirr,
  getCoffeePersonality,
  getOriginMeta,
  isOriginAvailable,
  ORIGIN_LIST,
  priceBreakdown,
  SIZE_DELTAS,
  SIZE_LABELS,
  unitPrice,
  type CupConfig,
  type CupSize,
  type DrinkId,
  type DrinkTemp,
  type IceLevel,
  type MilkType,
  type OriginSelection,
  type ShotCount,
  type SugarLevel,
} from '@/lib/menu';
import CupScene from './CupScene';
import { useRitual } from './RitualContext';
import SiteHeader from './SiteHeader';

function TouchIcon({ id }: { id: 'salt' | 'herb' | 'spice' }) {
  if (id === 'salt') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 17h14l-2-5H7l-2 5z" />
        <path d="M9 12l3-4 3 4" />
        <circle cx="12" cy="5.5" r="0.8" fill="currentColor" />
      </svg>
    );
  }
  if (id === 'herb') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 21V9" />
        <path d="M12 13c-4 0-6-3-6-6 3 0 6 2 6 6z" />
        <path d="M12 11c4 0 6-3 6-6-3 0-6 2-6 6z" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l2.2 4.6L19 9.5l-3.6 3.5.9 5L12 15.6 7.7 18l.9-5L5 9.5l4.8-1.9L12 3z" />
    </svg>
  );
}

export default function CupExperience() {
  const {
    audio,
    cartCount,
    addToCart,
    saveCreation,
    savedCreations,
    replayTarget,
    clearReplayTarget,
  } = useRitual();

  const priceRafRef = useRef<number>(0);
  const displayedTotalRef = useRef<number>(unitPrice(DEFAULT_CUP));
  const customizeTopRef = useRef<HTMLDivElement | null>(null);

  const [config, setConfig] = useState<CupConfig>(DEFAULT_CUP);
  const [stage, setStage] = useState<'choose' | 'customize'>('choose');
  const [quantity, setQuantity] = useState(1);
  const [previewMode, setPreviewMode] = useState<'photo' | 'live'>('photo');
  const [originsOpen, setOriginsOpen] = useState(false);
  const [barExpanded, setBarExpanded] = useState(false);
  const [pourTrigger, setPourTrigger] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const [shownTotal, setShownTotal] = useState(unitPrice(DEFAULT_CUP));
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [liveMenu, setLiveMenu] = useState<{
    products: { id: string; basePrice: number; available: boolean; name: string }[];
    origins: { id: string; priceDelta: number; available: boolean }[];
    settings: { isAcceptingOrders: boolean; pauseMessage: string };
  } | null>(null);

  // Sync live prices, availability & shop pause state directly from /api/menu
  useEffect(() => {
    void fetch('/api/menu', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.products) setLiveMenu(d);
      })
      .catch(() => null);
  }, []);

  const liveProductMap = useMemo(() => {
    const m = new Map<string, { basePrice: number; available: boolean }>();
    for (const p of liveMenu?.products || []) m.set(p.id, { basePrice: p.basePrice, available: p.available });
    return m;
  }, [liveMenu]);

  const liveOriginMap = useMemo(() => {
    const m = new Map<string, { priceDelta: number; available: boolean }>();
    for (const o of liveMenu?.origins || []) m.set(o.id, { priceDelta: o.priceDelta, available: o.available });
    return m;
  }, [liveMenu]);

  const drink = DRINKS[config.d];
  const originMeta = getOriginMeta(config.origin);
  const liveBase = liveProductMap.get(config.d)?.basePrice ?? drink.basePrice;
  const liveOriginDelta =
    config.origin !== 'house'
      ? (liveOriginMap.get(config.origin)?.priceDelta ?? originMeta.priceDelta)
      : 0;
  const breakdown = useMemo(() => {
    const rows = priceBreakdown(config);
    if (rows[0]) rows[0] = { ...rows[0], amount: liveBase };
    const origIdx = rows.findIndex((r) => r.label === originMeta.name);
    if (origIdx >= 0) rows[origIdx] = { ...rows[origIdx], amount: liveOriginDelta };
    else if (config.origin !== 'house' && liveOriginDelta > 0) {
      rows.splice(1, 0, { label: originMeta.name, amount: liveOriginDelta });
    }
    return rows;
  }, [config, liveBase, liveOriginDelta, originMeta.name]);
  const singlePrice = useMemo(
    () => breakdown.reduce((sum, item) => sum + item.amount, 0),
    [breakdown],
  );
  const lineTotal = singlePrice * quantity;
  const isSelectedUnavailable = liveProductMap.get(config.d)?.available === false;
  const ordersPaused = liveMenu?.settings?.isAcceptingOrders === false;
  const stats = useMemo(() => computeFlavorStats(config), [config]);
  const intensity = useMemo(() => calculateIntensity(config), [config]);
  const caffeineMg = useMemo(() => calculateCaffeine(config), [config]);
  const personality = useMemo(() => getCoffeePersonality(config), [config]);

  const isSaved = useMemo(
    () =>
      savedCreations.some(
        (s) =>
          s.config.d === config.d &&
          s.config.origin === config.origin &&
          s.config.size === config.size &&
          s.config.shots === config.shots &&
          s.config.milk === config.milk &&
          s.config.sugar === config.sugar &&
          s.config.iceLevel === config.iceLevel &&
          s.config.temp === config.temp &&
          s.config.salt === config.salt &&
          s.config.herb === config.herb &&
          s.config.spice === config.spice,
      ),
    [savedCreations, config],
  );

  // Only show the touches that actually belong to the selected drink
  const visibleTouches = useMemo(
    () =>
      ETHIOPIAN_TOUCHES.filter((t) => {
        if (t.id === 'salt' || t.id === 'herb') return drink.isTraditional;
        return true; // Warm spices (ቅመም) optional for every drink
      }),
    [drink.isTraditional],
  );

  const photoZoom = drink.isTraditional
    ? 1.0
    : config.size === 'Small'
      ? 0.96
      : config.size === 'Large'
        ? 1.07
        : 1.01;
  const shotContrast = drink.isTraditional ? 1 : 0.97 + (config.shots - 1) * 0.06;
  const shotBright = drink.isTraditional ? 1 : 1.02 - (config.shots - 1) * 0.045;
  const milkWarm = !drink.isTraditional && config.milk === 'Oat' ? 0.08 : 0;

  // Replay recipe from Journal — jump straight into Stage 2 (customize)
  useEffect(() => {
    if (!replayTarget) return;
    setConfig({ ...DEFAULT_CUP, ...replayTarget });
    setQuantity(1);
    setStage('customize');
    setPourTrigger((n) => n + 1);
    setPreviewMode(replayTarget.d === 'buna' ? 'photo' : 'live');
    if (replayTarget.origin && replayTarget.origin !== 'house') setOriginsOpen(true);
    clearReplayTarget();
  }, [replayTarget, clearReplayTarget]);

  // Animated price roll
  useEffect(() => {
    cancelAnimationFrame(priceRafRef.current);
    const from = displayedTotalRef.current;
    const to = lineTotal;
    if (from === to) return;

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm) {
      displayedTotalRef.current = to;
      setShownTotal(to);
      return;
    }

    const start = performance.now();
    const tick = (t: number) => {
      const q = Math.min(1, (t - start) / 300);
      const eased = 1 - Math.pow(1 - q, 3);
      const val = Math.round(from + (to - from) * eased);
      displayedTotalRef.current = val;
      setShownTotal(val);
      if (q < 1) priceRafRef.current = requestAnimationFrame(tick);
    };
    priceRafRef.current = requestAnimationFrame(tick);
  }, [lineTotal]);

  const selectDrink = (id: DrinkId) => {
    const nextDrink = DRINKS[id];
    setConfig((prev) => {
      const next: CupConfig = {
        ...prev,
        d: id,
        salt: nextDrink.isTraditional ? prev.salt : false,
        herb: nextDrink.isTraditional ? prev.herb : false,
        origin:
          prev.origin !== 'house' && !isOriginAvailable(prev.origin, id)
            ? 'house'
            : prev.origin,
      };
      return next;
    });
    setPreviewMode(nextDrink.isTraditional ? 'photo' : 'live');
    setPourTrigger((n) => n + 1);
    setStage('customize');
    setBarExpanded(false);
    audio?.playPour(0.75);
    window.setTimeout(() => {
      customizeTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const updateConfig = <K extends keyof CupConfig>(
    key: K,
    value: CupConfig[K],
    pour = false,
  ) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
    if (pour) {
      setPourTrigger((n) => n + 1);
      audio?.playPour(0.75);
    } else {
      audio?.playClink();
    }
  };

  const handleAdd = () => {
    addToCart(config, quantity);
    setJustAdded(true);
    setBarExpanded(false);
    window.setTimeout(() => setJustAdded(false), 1150);
  };

  const activeBadges = [
    config.origin !== 'house' ? originMeta.name : null,
    !drink.isTraditional ? SIZE_LABELS[config.size] : null,
    !drink.isTraditional && config.shots > 1 ? `${config.shots} shots` : null,
    drink.hasMilk ? config.milk : null,
    drink.hasTemp && config.temp === 'Extra hot' ? 'Extra hot' : null,
    drink.hasIce && config.iceLevel !== 'Regular' ? `${config.iceLevel} ice` : null,
    drink.isTraditional && config.salt ? 'Salt' : null,
    drink.isTraditional && config.herb ? 'Tena Adam' : null,
    config.spice ? 'Spiced' : null,
    config.sugar === 0 ? 'Unsweetened' : `${config.sugar} sugar`,
  ].filter(Boolean) as string[];

  const onPhotoPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setTilt({
      x: ((e.clientX - r.left) / r.width - 0.5) * 14,
      y: ((e.clientY - r.top) / r.height - 0.5) * 10,
    });
  };

  return (
    <main className="studio-shell with-floating-bar">
      <SiteHeader />

      {ordersPaused && (
        <div className="store-paused-banner" role="status">
          <strong>Online orders paused</strong> ·{' '}
          <span>{liveMenu?.settings.pauseMessage || 'Please visit us at the counter.'}</span>
        </div>
      )}

      <div className="studio-grid" ref={customizeTopRef}>
        {/* Left: Sticky Living Preview & Personality Card */}
        <section className="stage-column">
          <div className="stage-frame">
            {previewMode === 'photo' ? (
              <div
                className="photo-showcase"
                onPointerMove={onPhotoPointerMove}
                onPointerLeave={() => setTilt({ x: 0, y: 0 })}
              >
                <img
                  key={drink.image}
                  src={drink.image}
                  alt={drink.name}
                  className="photo-showcase-img"
                  style={{
                    transform: `translate(${-tilt.x * 0.4}px, ${-tilt.y * 0.4}px) scale(${photoZoom})`,
                    filter: `brightness(${shotBright}) contrast(${shotContrast}) sepia(${milkWarm})`,
                  }}
                />
                <div
                  className="photo-origin-aura"
                  style={{
                    background: `radial-gradient(circle at 50% 42%, ${originMeta.moodColor}, transparent 68%)`,
                  }}
                  aria-hidden="true"
                />
                {drink.hasIce ? (
                  <div
                    className={`photo-frost${config.iceLevel === 'Extra' ? ' intense' : config.iceLevel === 'Light' ? ' light' : ''}`}
                    aria-hidden="true"
                  >
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>
                ) : (
                  <div
                    className={`photo-steam${config.temp === 'Extra hot' || drink.isTraditional ? ' rich' : ''}`}
                    aria-hidden="true"
                  >
                    <span />
                    <span />
                    <span />
                  </div>
                )}
                <div className="photo-showcase-shade" aria-hidden="true" />
                <div className="photo-live-badges">
                  {activeBadges.map((b) => (
                    <span key={b} className="mini-badge">
                      {b}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <CupScene config={config} pourTrigger={pourTrigger} />
            )}

            <div className="stage-overlay">
              <span className="stage-pill">{drink.brewLabel}</span>
              <div className="mode-toggle" role="tablist" aria-label="Preview mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewMode === 'photo'}
                  className={previewMode === 'photo' ? 'active' : ''}
                  onClick={() => setPreviewMode('photo')}
                >
                  Photo
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewMode === 'live'}
                  className={previewMode === 'live' ? 'active' : ''}
                  onClick={() => {
                    setPreviewMode('live');
                    setPourTrigger((n) => n + 1);
                  }}
                >
                  Live Cup
                </button>
              </div>
            </div>
          </div>

          {/* Compact Coffee Personality Card */}
          <div className="tasting-card compact">
            <div className="tasting-top">
              <div>
                <p className="tasting-eyebrow">
                  {drink.amharic} · {originMeta.name}
                </p>
                <h3>{drink.name}</h3>
              </div>
              <button
                type="button"
                className={`save-btn${isSaved ? ' saved' : ''}`}
                onClick={() => saveCreation(config)}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill={isSaved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                </svg>
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>
            </div>

            <div className="personality-row" aria-label="Coffee personality">
              {personality.map((tag) => (
                <span key={tag} className="personality-chip">
                  {tag}
                </span>
              ))}
              <span className="personality-meta">~{caffeineMg} mg</span>
            </div>

            <div className="coffee-metrics compact">
              <div className="metric">
                <small>Intensity</small>
                <div className="intensity-dots" aria-label={`Intensity ${intensity} of 5`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span key={n} className={n <= intensity ? 'on' : ''} />
                  ))}
                </div>
              </div>
              <div className="metric">
                <small>Notes</small>
                <strong>{drink.notes.slice(0, 2).join(' · ')}</strong>
              </div>
              <div className="metric">
                <small>Elevation</small>
                <strong>{originMeta.altitude}</strong>
              </div>
            </div>

            <div className="flavor-bars" aria-label="Flavor profile">
              {(
                [
                  ['Body', stats.body],
                  ['Sweetness', stats.sweetness],
                  ['Brightness', stats.brightness],
                  ['Aroma', stats.aroma],
                ] as const
              ).map(([label, val]) => (
                <div key={label} className="flavor-row">
                  <span>{label}</span>
                  <div className="flavor-track">
                    <div className="flavor-fill" style={{ width: `${val}%` }} />
                  </div>
                  <em>{val}</em>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right: Focused Two-Stage Configurator */}
        <section className="controls-column">
          {/* Compact Stage Indicator */}
          <div className="stage-stepper" aria-label="Craft steps">
            <button
              type="button"
              className={`stepper-item${stage === 'choose' ? ' active' : ' done'}`}
              onClick={() => setStage('choose')}
            >
              <span>1</span> Choose coffee
            </button>
            <span className="stepper-sep" aria-hidden="true" />
            <button
              type="button"
              className={`stepper-item${stage === 'customize' ? ' active' : ''}`}
              onClick={() => setStage('customize')}
            >
              <span>2</span> Make it yours
            </button>
          </div>

          {stage === 'choose' ? (
            /* STAGE 1 — Choose your coffee */
            <div className="control-block step-reveal">
              <div className="controls-intro compact">
                <h1>Choose your coffee</h1>
                <p>Tap a pour to personalize it.</p>
              </div>
              <div className="photo-drink-grid">
                {DRINK_LIST.map((item, idx) => {
                  const active = config.d === item.id;
                  const live = liveProductMap.get(item.id);
                  const displayPrice = live?.basePrice ?? item.basePrice;
                  const available = live ? live.available : true;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!available}
                      className={`photo-drink-card${active ? ' active' : ''}${!available ? ' unavailable' : ''}`}
                      style={{ animationDelay: `${idx * 40}ms` }}
                      aria-pressed={active}
                      onClick={() => selectDrink(item.id)}
                    >
                      <div className="photo-drink-thumb">
                        <img src={item.image} alt={item.name} />
                        {active && available && (
                          <span className="selected-check" aria-hidden="true">
                            ✓
                          </span>
                        )}
                        <span className="photo-drink-price">
                          {available ? `${displayPrice} ETB` : 'Sold out'}
                        </span>
                      </div>
                      <div className="photo-drink-meta">
                        <div className="photo-drink-title">
                          <strong>{item.name}</strong>
                          <span>{item.amharic}</span>
                        </div>
                        <small>{available ? item.tagline : 'Currently unavailable'}</small>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* STAGE 2 — Collapsed Selected Drink Bar + Intelligent Customization */
            <div className="customize-stage step-reveal">
              {/* Compact collapsed summary replacing the 4 tall cards */}
              <div className="selected-drink-bar">
                <img src={drink.image} alt={drink.name} className="selected-drink-thumb" />
                <div className="selected-drink-info">
                  <strong>
                    {drink.name} <span>{drink.amharic}</span>
                  </strong>
                  <small>
                    {drink.tagline} · {liveBase} ETB
                  </small>
                </div>
                <button
                  type="button"
                  className="change-drink-btn"
                  onClick={() => setStage('choose')}
                >
                  {cartCount > 0 ? '+ Add another' : 'Change'}
                </button>
              </div>

              {/* Sweetness */}
              <div className="control-block">
                <div className="control-label-row">
                  <span className="control-title">Sweetness</span>
                  <small>Required</small>
                </div>
                <div className="segmented-row">
                  {(
                    [
                      [0, 'No sugar', 'Pure'],
                      [1, '1 spoon', 'Balanced'],
                      [2, '2 spoons', 'Sweet'],
                    ] as [SugarLevel, string, string][]
                  ).map(([lvl, label, sub]) => (
                    <button
                      key={lvl}
                      type="button"
                      className={`seg-btn${config.sugar === lvl ? ' active' : ''}`}
                      aria-pressed={config.sugar === lvl}
                      onClick={() => updateConfig('sugar', lvl)}
                    >
                      <span>{label}</span>
                      <small>{sub}</small>
                    </button>
                  ))}
                </div>
              </div>

              {/* Intelligent conditional controls: Size, Extra Shot, Milk, Ice */}
              {!drink.isTraditional && (
                <div className="control-block step-reveal">
                  <div className="control-label-row">
                    <span className="control-title">Cup &amp; Espresso</span>
                    <small>Tailored for {drink.name}</small>
                  </div>

                  <div className="segmented-row">
                    {(['Small', 'Regular', 'Large'] as CupSize[]).map((sz) => {
                      const delta = SIZE_DELTAS[sz];
                      return (
                        <button
                          key={sz}
                          type="button"
                          className={`seg-btn${config.size === sz ? ' active' : ''}`}
                          aria-pressed={config.size === sz}
                          onClick={() => updateConfig('size', sz)}
                        >
                          <span>{SIZE_LABELS[sz]}</span>
                          <small>{delta === 0 ? 'Standard' : delta > 0 ? `+${delta}` : `${delta}`}</small>
                        </button>
                      );
                    })}
                  </div>

                  <div className="split-controls compact-split">
                    <div>
                      <div className="sub-label">Extra shot</div>
                      <div className="chip-row">
                        {([1, 2, 3] as ShotCount[]).map((sh) => (
                          <button
                            key={sh}
                            type="button"
                            className={`chip${config.shots === sh ? ' active' : ''}`}
                            aria-pressed={config.shots === sh}
                            onClick={() => updateConfig('shots', sh, true)}
                          >
                            {sh === 1 ? 'Single' : `${sh} shots`}
                            {sh > 1 && <small>+{(sh - 1) * 20}</small>}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="sub-label">Milk</div>
                      <div className="chip-row">
                        {(['Dairy', 'Oat'] as MilkType[]).map((ml) => (
                          <button
                            key={ml}
                            type="button"
                            className={`chip${config.milk === ml ? ' active' : ''}`}
                            aria-pressed={config.milk === ml}
                            onClick={() => updateConfig('milk', ml)}
                          >
                            {ml}
                            {ml === 'Oat' && <small>+25</small>}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {drink.hasIce && (
                    <div className="sub-control">
                      <div className="sub-label">Ice level</div>
                      <div className="chip-row">
                        {(['Light', 'Regular', 'Extra'] as IceLevel[]).map((ice) => (
                          <button
                            key={ice}
                            type="button"
                            className={`chip${config.iceLevel === ice ? ' active' : ''}`}
                            aria-pressed={config.iceLevel === ice}
                            onClick={() => updateConfig('iceLevel', ice)}
                          >
                            {ice}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {drink.hasTemp && (
                    <div className="sub-control">
                      <div className="sub-label">Temperature</div>
                      <div className="chip-row">
                        {(['Hot', 'Extra hot'] as DrinkTemp[]).map((tp) => (
                          <button
                            key={tp}
                            type="button"
                            className={`chip${config.temp === tp ? ' active' : ''}`}
                            aria-pressed={config.temp === tp}
                            onClick={() => updateConfig('temp', tp)}
                          >
                            {tp}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Compact Selectable Rows: Traditional Touches & Warm Spices */}
              <div className="control-block">
                <div className="control-label-row">
                  <span className="control-title">
                    {drink.isTraditional ? 'Traditional touches' : 'Optional spice'}
                  </span>
                  <small>Add a little tradition</small>
                </div>

                <div className="compact-touch-list">
                  {visibleTouches.map((touch) => {
                    const active = Boolean(config[touch.id]);
                    return (
                      <button
                        key={touch.id}
                        type="button"
                        className={`compact-touch-row${active ? ' active' : ''}`}
                        aria-pressed={active}
                        onClick={() => updateConfig(touch.id, !active)}
                      >
                        <span className="touch-icon-wrap">
                          <TouchIcon id={touch.id} />
                        </span>
                        <span className="touch-row-text">
                          <strong>
                            {touch.label} <span>{touch.amharic}</span>
                          </strong>
                          <small>{touch.meaning}</small>
                        </span>
                        <span className="touch-row-right">
                          <em>{touch.priceDelta > 0 ? `+${touch.priceDelta} ETB` : 'Free'}</em>
                          <span className={`touch-check${active ? ' on' : ''}`} aria-hidden="true">
                            {active ? '✓' : '+'}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Collapsible: Discover Your Beans */}
              <div className="control-block">
                <div className="control-label-row">
                  <span className="control-title">Discover your beans</span>
                  <small>Optional</small>
                </div>

                <button
                  type="button"
                  className={`origin-accordion-trigger${originsOpen ? ' open' : ''}`}
                  aria-expanded={originsOpen}
                  onClick={() => setOriginsOpen((o) => !o)}
                >
                  <div>
                    <strong>
                      {config.origin === 'house'
                        ? 'House Blend'
                        : `${originMeta.name} · ${originMeta.amharic}`}
                    </strong>
                    <small>{originMeta.tasting}</small>
                  </div>
                  <span className="accordion-arrow" aria-hidden="true">
                    {originsOpen ? 'Hide' : 'Explore →'}
                  </span>
                </button>

                {originsOpen && (
                  <div className="origin-grid step-reveal">
                    <button
                      type="button"
                      className={`origin-card${config.origin === 'house' ? ' active' : ''}`}
                      aria-pressed={config.origin === 'house'}
                      onClick={() => updateConfig('origin', 'house', true)}
                    >
                      <div className="origin-card-head">
                        <strong>House Blend</strong>
                        <span className="origin-price">Default</span>
                      </div>
                      <p className="origin-notes">Cocoa · Blossom · Honey</p>
                      <span className="origin-meta">Yirgacheffe &amp; Sidamo</span>
                    </button>

                    {ORIGIN_LIST.map((orig) => {
                      const available = isOriginAvailable(orig.id, config.d);
                      const active = config.origin === orig.id;
                      return (
                        <button
                          key={orig.id}
                          type="button"
                          disabled={!available}
                          className={`origin-card${active ? ' active' : ''}${!available ? ' unavailable' : ''}`}
                          aria-pressed={active}
                          onClick={() => updateConfig('origin', orig.id as OriginSelection, true)}
                        >
                          <div className="origin-card-head">
                            <strong>
                              {orig.name} <span>{orig.amharic}</span>
                            </strong>
                            <span className="origin-price">
                              {!available ? '—' : orig.priceDelta > 0 ? `+${orig.priceDelta}` : 'Incl.'}
                            </span>
                          </div>
                          <p className="origin-notes">{orig.tasting}</p>
                          <span className="origin-meta">
                            {available
                              ? `${orig.altitude} · ${orig.process}`
                              : `For ${orig.availableFor.map((id) => DRINKS[id].name).join(', ')}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* FLOATING STICKY ORDER SUMMARY BAR (always visible above bottom safe area!) */}
      <div className={`floating-cup-bar-wrap${barExpanded ? ' expanded' : ''}`}>
        {barExpanded && (
          <div className="floating-breakdown step-reveal">
            <div className="floating-breakdown-head">
              <strong>{drink.name}</strong>
              <button
                type="button"
                className="breakdown-close"
                aria-label="Collapse price breakdown"
                onClick={() => setBarExpanded(false)}
              >
                ×
              </button>
            </div>
            <div className="summary-breakdown">
              {breakdown.map((row) => (
                <div key={row.label} className="breakdown-row">
                  <span>{row.label}</span>
                  <em>{row.amount} ETB</em>
                </div>
              ))}
            </div>
            <div className="summary-qty-row compact">
              <span>Quantity</span>
              <div className="qty-controls dark">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                >
                  −
                </button>
                <span key={quantity} className="qty-pop">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                >
                  +
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="floating-cup-bar">
          <button
            type="button"
            className="floating-cup-summary"
            aria-expanded={barExpanded}
            onClick={() => setBarExpanded((e) => !e)}
          >
            <small>
              Your cup · {quantity} {quantity === 1 ? 'item' : 'items'}{' '}
              <span className={`summary-chev${barExpanded ? ' up' : ''}`} aria-hidden="true">
                ⌃
              </span>
            </small>
            <strong aria-live="polite">{formatBirr(shownTotal)}</strong>
          </button>

          <div className="floating-actions-right">
            {justAdded && stage === 'customize' && (
              <button
                type="button"
                className="pill ghost floating-another-btn"
                onClick={() => {
                  setStage('choose');
                  setQuantity(1);
                  setJustAdded(false);
                }}
              >
                + Another
              </button>
            )}
            <button
              type="button"
              disabled={ordersPaused || isSelectedUnavailable}
              className={`add-btn floating-add-btn${justAdded ? ' added' : ''}`}
              onClick={handleAdd}
            >
              {ordersPaused
                ? 'Orders paused'
                : isSelectedUnavailable
                  ? 'Unavailable'
                  : justAdded
                    ? 'Added ✓'
                    : 'Add to ritual →'}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

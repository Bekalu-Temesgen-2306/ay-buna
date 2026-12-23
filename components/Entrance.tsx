'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { clamp01, drawJebena } from '@/lib/canvas';
import { useRitual } from './RitualContext';
import SiteHeader from './SiteHeader';

interface SmokePuff {
  x: number;
  y: number;
  a: number;
  s: number;
  vx: number;
}

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

const POUR_DELAY_MS = 220;
const POUR_DURATION_MS = 3800;

const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

export default function Entrance() {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgRef = useRef<HTMLDivElement | null>(null);
  const { audio } = useRitual();
  const audioRef = useRef(audio);
  audioRef.current = audio;

  const pourRef = useRef(0);
  const runStartRef = useRef<number>(0);
  const playingRef = useRef(true);
  const soundFiredRef = useRef(false);

  const [settled, setSettled] = useState(false);
  const [progressUi, setProgressUi] = useState(0);

  const replayPour = () => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm) return;
    pourRef.current = 0;
    runStartRef.current = performance.now();
    playingRef.current = true;
    soundFiredRef.current = false;
    setSettled(false);
    setProgressUi(0);
    if (audioRef.current?.enabled) {
      audioRef.current.playPour(2.4);
      soundFiredRef.current = true;
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const ink = document.createElement('canvas');
    const inkCtx = ink.getContext('2d');
    if (!inkCtx) return;

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (calm) {
      pourRef.current = 1;
      playingRef.current = false;
      setSettled(true);
      setProgressUi(1);
    } else {
      pourRef.current = 0;
      runStartRef.current = performance.now() + POUR_DELAY_MS;
      playingRef.current = true;
      soundFiredRef.current = false;
      setSettled(false);
      setProgressUi(0);
    }

    let mounted = true;
    let raf = 0;
    let W = 0;
    let H = 0;
    let D = 1;
    let F = 120;
    let TY = 0;
    let TW = 0;
    let smoke: SmokePuff[] = [];
    let motes: Mote[] = [];
    let lastSettled = calm;
    let lastUiSync = 0;

    const layout = () => {
      if (!mounted) return;
      D = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      for (const el of [canvas, ink]) {
        el.width = Math.round(W * D);
        el.height = Math.round(H * D);
      }
      ctx.setTransform(D, 0, 0, D, 0, 0);
      inkCtx.setTransform(D, 0, 0, D, 0, 0);

      const isMobile = W < 640;
      // Keep the pouring clay jebena, spout & stream completely clear above the headline!
      F = isMobile
        ? Math.min(W / 4.2, H / 9.2, 76)
        : Math.min(W / 4.6, H / 5.4, 138);
      TY = isMobile ? H * 0.59 : H * 0.61;
      inkCtx.font = `700 ${F}px "Noto Serif Ethiopic", Georgia, serif`;
      TW = inkCtx.measureText('አይ ቡና').width;
    };

    for (let i = 0; i < 20; i++) {
      motes.push({
        x: Math.random() * 1440,
        y: Math.random() * 900,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -(0.12 + Math.random() * 0.26),
        life: Math.random() * 160,
        maxLife: 190 + Math.random() * 140,
        size: 1 + Math.random() * 1.6,
      });
    }

    const drawFluidTitle = (pour: number, t: number) => {
      const left = W / 2 - TW / 2;
      const front = left + (TW + F * 0.42) * pour;

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = inkCtx.font;

      ctx.strokeStyle = `rgba(248, 232, 204, ${0.36 + 0.1 * pour})`;
      ctx.lineWidth = Math.max(1.1, F * 0.011);
      ctx.strokeText('አይ ቡና', W / 2, TY);

      if (pour > 0.08) {
        ctx.shadowColor = 'rgba(232, 128, 48, 0.5)';
        ctx.shadowBlur = Math.min(40, F * 0.34) * pour;
      }

      inkCtx.clearRect(0, 0, W, H);
      inkCtx.globalCompositeOperation = 'source-over';
      const grad = inkCtx.createLinearGradient(0, TY - F * 0.6, 0, TY + F * 0.6);
      grad.addColorStop(0, '#fff2d2');
      grad.addColorStop(0.28, '#f0a24b');
      grad.addColorStop(0.68, '#b9561b');
      grad.addColorStop(1, '#5d2409');

      inkCtx.fillStyle = grad;
      inkCtx.beginPath();
      inkCtx.moveTo(0, TY - F);
      for (let j = -F; j <= F; j += 5) {
        const wave = calm ? 0 : Math.sin(j / 11 + t / 125) * 4.2 * (pour < 0.995 ? 1 : 0);
        inkCtx.lineTo(front + wave, TY + j);
      }
      inkCtx.lineTo(0, TY + F);
      inkCtx.closePath();
      inkCtx.fill();

      inkCtx.globalCompositeOperation = 'destination-in';
      inkCtx.textAlign = 'center';
      inkCtx.textBaseline = 'middle';
      inkCtx.fillStyle = '#000';
      inkCtx.fillText('አይ ቡና', W / 2, TY);
      ctx.drawImage(ink, 0, 0, W, H);
      ctx.restore();

      return front;
    };

    const render = (t: number) => {
      if (!mounted) return;

      if (playingRef.current && !calm) {
        const elapsed = t - runStartRef.current;
        if (elapsed >= 0) {
          const linear = clamp01(elapsed / POUR_DURATION_MS);
          const eased = linear < 0.5
            ? 2 * linear * linear
            : 1 - Math.pow(-2 * linear + 2, 2) / 2;
          pourRef.current = eased;

          if (!soundFiredRef.current && audioRef.current?.enabled && linear > 0.02) {
            soundFiredRef.current = true;
            audioRef.current.playPour(2.6);
          }

          if (linear >= 1) {
            playingRef.current = false;
            pourRef.current = 1;
          }
        }
      }

      const pour = pourRef.current;

      if (bgRef.current) {
        const breath = calm ? 0 : Math.sin(t / 7000) * 0.012;
        bgRef.current.style.transform = `scale(${1.05 - pour * 0.035 + breath})`;
      }

      ctx.clearRect(0, 0, W, H);

      const glow = ctx.createRadialGradient(W / 2, TY, 10, W / 2, TY, Math.max(W, H) * 0.38);
      glow.addColorStop(0, `rgba(232, 128, 48, ${0.07 + pour * 0.12})`);
      glow.addColorStop(1, 'rgba(20, 10, 4, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      if (!calm && smoke.length < 16 && Math.random() < 0.12) {
        smoke.push({
          x: W * 0.5 + (Math.random() - 0.5) * Math.min(W * 0.62, 540),
          y: H * 0.88 - Math.random() * 60,
          a: 0.4 + Math.random() * 0.22,
          s: Math.random() * 6.28,
          vx: (Math.random() - 0.5) * 0.2,
        });
      }
      smoke = smoke.filter((q) => q.a > 0);
      for (const q of smoke) {
        q.y -= 0.68;
        q.x += Math.sin(t / 1100 + q.s) * 0.48 + q.vx;
        q.a -= 0.0026;
        const r = 34 + (1 - q.a) * 88;
        const sg = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
        sg.addColorStop(0, `rgba(250, 238, 220, ${q.a * 0.05})`);
        sg.addColorStop(1, 'rgba(250, 238, 220, 0)');
        ctx.fillStyle = sg;
        ctx.fillRect(q.x - r, q.y - r, r * 2, r * 2);
      }

      if (!calm && motes.length < 24 && Math.random() < 0.11) {
        motes.push({
          x: Math.random() * W,
          y: H * 0.25 + Math.random() * H * 0.72,
          vx: (Math.random() - 0.5) * 0.2,
          vy: -(0.12 + Math.random() * 0.24),
          life: 0,
          maxLife: 190 + Math.random() * 140,
          size: 1 + Math.random() * 1.5,
        });
      }
      motes = motes.filter((m) => m.life < m.maxLife);
      for (const m of motes) {
        m.life++;
        m.x += m.vx + Math.sin(t / 1200 + m.maxLife) * 0.2;
        m.y += m.vy;
        const fade = Math.sin((m.life / m.maxLife) * Math.PI);
        ctx.fillStyle = `rgba(255, 228, 178, ${fade * 0.34})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
        ctx.fill();
      }

      const front = drawFluidTitle(pour, t);
      const jebSize = Math.max(22, Math.min(W * 0.068, 46));
      const enter = smoothstep(0, 0.14, pour);
      const away = 1 - smoothstep(0.88, 1, pour);
      const sway = calm ? 0 : Math.sin(t / 620) * 3;
      const tx = Math.max(jebSize * 2.8, front - 24) - (1 - enter) * 26;
      const ty = TY - F * 0.88 - (1 - enter) * 20 + sway;

      if (pour > 0.01 && away > 0.01) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.globalAlpha = away;
        const streams: [string, number][] = [
          ['#7a3510', Math.max(5, F * 0.064)],
          ['#f0b362', Math.max(2, F * 0.018)],
        ];
        for (const [col, w] of streams) {
          ctx.strokeStyle = col;
          ctx.lineWidth = w + (calm ? 0 : Math.sin(t / 90) * 0.45);
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.quadraticCurveTo(front, ty, front, TY);
          ctx.stroke();
        }
        for (let i = 0; i < 6; i++) {
          const k = (t / 440 + i / 6) % 1;
          ctx.fillStyle = `rgba(248, 198, 120, ${1 - k})`;
          ctx.beginPath();
          ctx.arc(
            front + (i - 2.5) * 8 * k,
            TY - Math.sin(k * Math.PI) * 16,
            2 * (1 - k),
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
        ctx.restore();
      }
      if (enter > 0.01 && away > 0.01) {
        drawJebena(ctx, tx, ty, jebSize, enter * away);
      }

      const isNowSettled = pour >= 0.84;
      if (isNowSettled !== lastSettled) {
        lastSettled = isNowSettled;
        setSettled(isNowSettled);
      }

      if (t - lastUiSync > 70) {
        lastUiSync = t;
        setProgressUi(pour);
      }

      raf = requestAnimationFrame(render);
    };

    window.addEventListener('resize', layout);
    layout();
    void document.fonts.load('700 120px "Noto Serif Ethiopic"', 'አይ ቡና').then(layout, layout);
    raf = requestAnimationFrame(render);

    return () => {
      mounted = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', layout);
    };
  }, []);

  return (
    <main className="hero-only-shell">
      <div ref={bgRef} className="hero-pour-bg" aria-hidden="true" />
      <div className="hero-pour-vignette" aria-hidden="true" />

      <canvas
        ref={canvasRef}
        className="hero-pour-canvas"
        role="img"
        aria-label="A clay jebena pouring molten coffee across the Amharic title አይ ቡና over an Ethiopian coffee ceremony"
      />

      <SiteHeader variant="entrance" scrolled={false} />

      {/* Hierarchy below the title: 1) Tagline  2) Ceremony descriptor  3) CTAs */}
      <div className={`hero-subtitle-wrap${settled ? ' visible' : ''}`}>
        <p className="hero-tagline">Slow-roasted over embers. Poured with patience.</p>
        <p className="hero-eyebrow">
          <span className="eyebrow-line" aria-hidden="true" />
          Ethiopian Coffee Ceremony
          <span className="eyebrow-line" aria-hidden="true" />
        </p>

        <div className="hero-actions">
          <button
            type="button"
            className="pill primary hero-cta-primary"
            onClick={() => router.push('/craft')}
          >
            Craft your cup <span aria-hidden="true">→</span>
          </button>
          <button
            type="button"
            className="pill hero-replay"
            onClick={replayPour}
            aria-label="Replay the pour"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="1 4 1 10 7 10" />
              <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
            </svg>
            <span>Replay</span>
          </button>
        </div>
      </div>

      {/* Subtle animated bottom invitation filling the lower space intentionally */}
      <button
        type="button"
        className={`hero-discover-cue${settled ? ' visible' : ''}`}
        onClick={() => router.push('/craft')}
        aria-label="Discover the ritual"
      >
        <span>Discover the ritual</span>
        <span className="discover-line" aria-hidden="true" />
      </button>

      <div className={`cinema-edge-progress${progressUi >= 0.99 ? ' done' : ''}`} aria-hidden="true">
        <div
          className="cinema-edge-fill"
          style={{ width: `${Math.round(progressUi * 100)}%` }}
        />
      </div>
    </main>
  );
}

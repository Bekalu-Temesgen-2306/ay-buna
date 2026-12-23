'use client';

import { useEffect, useRef } from 'react';
import {
  clamp01,
  drawChefe,
  drawEllipse,
  drawIncenseBurner,
  drawJebena,
  drawSmokeRibbons,
  drawTibebBorder,
  drawWovenRing,
} from '@/lib/canvas';
import { DRINKS, getOriginMeta, type CupConfig } from '@/lib/menu';

interface Props {
  config: CupConfig;
  pourTrigger: number;
}

export default function CupScene({ config, pourTrigger }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const configRef = useRef<CupConfig>(config);
  const pourStartRef = useRef<number>(0);
  const tiltRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  useEffect(() => {
    pourStartRef.current = performance.now();
  }, [pourTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const floor = document.createElement('canvas');
    floor.width = 440;
    floor.height = 135;
    const floorCtx = floor.getContext('2d');
    if (floorCtx) drawChefe(floorCtx, 440, 135, true);

    let raf = 0;

    const drawLatteArt = (top: number, f: number, crema: string) => {
      if (f < 0.85) return;
      const alpha = clamp01((f - 0.85) / 0.15);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = crema;
      // Heart / tulip base
      ctx.beginPath();
      ctx.moveTo(0, top + 11);
      ctx.bezierCurveTo(-28, top - 1, -13, top - 13, 0, top - 3);
      ctx.bezierCurveTo(13, top - 13, 28, top - 1, 0, top + 11);
      ctx.fill();
      // Rosetta stem leaves for Latte
      if (configRef.current.d === 'latte') {
        for (let i = 0; i < 3; i++) {
          const y = top - 5 - i * 4.5;
          const w = 13 - i * 3;
          ctx.beginPath();
          ctx.ellipse(-w * 0.55, y, w * 0.55, 2.2, -0.35, 0, Math.PI * 2);
          ctx.ellipse(w * 0.55, y, w * 0.55, 2.2, 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    };

    const render = (t: number) => {
      raf = requestAnimationFrame(render);
      const c = configRef.current;
      const drink = DRINKS[c.d];
      const origin = getOriginMeta(c.origin);
      const buna = c.d === 'buna';
      const iced = c.d === 'iced';
      const mac = c.d === 'mac';

      const age = quiet ? 9000 : t - pourStartRef.current;
      const m = quiet ? 0 : t / 640;

      // Smooth pointer parallax
      tiltRef.current.x += (tiltRef.current.targetX - tiltRef.current.x) * 0.08;
      tiltRef.current.y += (tiltRef.current.targetY - tiltRef.current.y) * 0.08;
      const px = tiltRef.current.x;
      const py = tiltRef.current.y;

      ctx.save();
      ctx.setTransform(2, 0, 0, 2, 0, 0);

      // Warm candlelit Ethiopian coffee room backdrop
      const flicker = quiet ? 0 : Math.sin(t / 420) * 8;
      const wall = ctx.createRadialGradient(
        215 + px * 16,
        215 + py * 12,
        16,
        215,
        225,
        345 + flicker,
      );
      wall.addColorStop(0, '#9a5d2e');
      wall.addColorStop(0.45, '#4b2712');
      wall.addColorStop(1, '#180c06');
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, 420, 440);

      // Subtle architectural wall niche arch
      ctx.save();
      ctx.globalAlpha = 0.14;
      ctx.strokeStyle = '#f2d3a2';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(78 + px * 3, 290);
      ctx.lineTo(78 + px * 3, 145);
      ctx.arc(210 + px * 3, 145, 132, Math.PI, 0);
      ctx.lineTo(342 + px * 3, 290);
      ctx.stroke();
      ctx.restore();

      // Floor grass shadow pool
      drawEllipse(ctx, 210, 438, 260, 74, '#362610');

      // Carved Rekebot legs & surface
      const tableShift = px * 5;
      ctx.save();
      ctx.translate(tableShift, py * 3);

      ctx.fillStyle = '#34190a';
      ctx.beginPath();
      ctx.moveTo(40, 344);
      ctx.lineTo(62, 344);
      ctx.lineTo(56, 418);
      ctx.lineTo(46, 418);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(358, 344);
      ctx.lineTo(380, 344);
      ctx.lineTo(374, 418);
      ctx.lineTo(364, 418);
      ctx.closePath();
      ctx.fill();

      // Tabletop
      const wood = ctx.createLinearGradient(0, 290, 0, 355);
      wood.addColorStop(0, '#965627');
      wood.addColorStop(0.7, '#6d3917');
      wood.addColorStop(1, '#4c240d');
      ctx.fillStyle = wood;
      ctx.beginPath();
      ctx.moveTo(26, 288);
      ctx.lineTo(394, 288);
      ctx.lineTo(414, 342);
      ctx.lineTo(6, 342);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#47210c';
      ctx.fillRect(6, 342, 408, 16);

      // Woven Tibeb linen runner across the front edge
      drawTibebBorder(ctx, 18, 322, 384);

      // Subtle wood bevel highlight
      ctx.strokeStyle = 'rgba(222, 162, 102, 0.4)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(28, 298);
      ctx.lineTo(392, 298);
      ctx.stroke();

      // Companion porcelain sinis waiting in the background
      for (const sx of [284, 322]) {
        drawEllipse(ctx, sx, 302, 17, 4.5, '#e8dfd1');
        ctx.fillStyle = '#f8f2e8';
        ctx.beginPath();
        ctx.moveTo(sx - 11, 282);
        ctx.quadraticCurveTo(sx - 9, 300, sx, 301);
        ctx.quadraticCurveTo(sx + 9, 300, sx + 11, 282);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#8c3040';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sx - 10, 289);
        ctx.quadraticCurveTo(sx, 293, sx + 10, 289);
        ctx.stroke();
        drawEllipse(ctx, sx, 282, 11, 3, '#32150a');
      }

      // Traditional woven mesob / sefed coaster on the left
      drawWovenRing(ctx, 72, 305, 31, 9.5, 13);

      // Live incense burner on the right
      drawIncenseBurner(ctx, 373, 290, 17, 1, m * 1.1, quiet);

      // ---- Main crafted cup ----
      const sizeScale = c.size === 'Small' ? 0.86 : c.size === 'Large' ? 1.13 : 1;
      const k = buna ? 1.25 : 1.18 * sizeScale;
      const fillProg = clamp01((age - 420) / 1150);

      // Liquid color responds to drink + origin + milk + shot strength
      const shotDarken = Math.max(0, c.shots - 1) * 0.14;
      let liquidColor = origin.liquidColor;
      if (mac) {
        liquidColor = c.shots >= 3 ? '#3b180a' : c.shots === 2 ? '#4d2210' : '#632e16';
      } else if (c.d === 'latte') {
        liquidColor = c.milk === 'Oat'
          ? c.shots >= 3 ? '#a97a49' : c.shots === 2 ? '#bc8f5e' : '#d4ac7a'
          : c.shots >= 3 ? '#9f7045' : c.shots === 2 ? '#b6875c' : '#d2a87b';
      } else if (iced) {
        liquidColor = c.milk === 'Oat' ? '#c59560' : '#b27f50';
      }
      void shotDarken;

      const cremaColor = buna
        ? origin.cremaColor
        : c.milk === 'Oat'
          ? '#f2e0be'
          : '#fbf2e2';

      ctx.save();
      ctx.translate(212, 336);
      ctx.scale(k, k);

      // Contact shadow
      drawEllipse(ctx, 4, 6, mac ? 58 : 82, 19, 'rgba(0,0,0,0.36)');

      const ceramic = ctx.createLinearGradient(-62, 0, 62, 0);
      ceramic.addColorStop(0, '#c0b5a8');
      ceramic.addColorStop(0.32, '#fffdf9');
      ceramic.addColorStop(0.75, '#ebe2d6');
      ceramic.addColorStop(1, '#857b72');

      if (!iced && !mac) {
        drawEllipse(ctx, 0, 0, 76, 18, ceramic);
        drawEllipse(ctx, 0, -2, 54, 11, '#e1d7c9');
      } else if (mac) {
        drawEllipse(ctx, 0, 0, 56, 14, '#e6ddd0');
        drawEllipse(ctx, 0, -2, 42, 9, '#cbc2b5');
      }

      const rx = buna ? 46 : mac ? 38 : iced ? 40 : 60;
      const top = iced ? -138 : mac ? -102 : buna ? -84 : -92;

      if (mac) {
        // Authentic Ethiopian Macchiato in a thick-walled clear glass
        ctx.fillStyle = 'rgba(255,255,255,0.13)';
        ctx.beginPath();
        ctx.moveTo(-rx, top);
        ctx.lineTo(-30, 0);
        ctx.quadraticCurveTo(0, 7, 30, 0);
        ctx.lineTo(rx, top);
        ctx.closePath();
        ctx.fill();

        ctx.save();
        ctx.clip(new Path2D(`M${-rx + 2} ${top} L-27 -6 Q0 0 27 -6 L${rx - 2} ${top} Z`));
        const espHeight = (36 + c.shots * 14) * fillProg;
        // Dark syrupy espresso layer at bottom
        const espGrad = ctx.createLinearGradient(0, -espHeight, 0, 0);
        espGrad.addColorStop(0, liquidColor);
        espGrad.addColorStop(1, '#1c0a04');
        ctx.fillStyle = espGrad;
        ctx.fillRect(-45, -espHeight, 90, espHeight + 4);
        // Velvety steamed microfoam layer above espresso
        const foamH = Math.max(20, 92 * fillProg - espHeight);
        const foamGrad = ctx.createLinearGradient(0, -espHeight - foamH, 0, -espHeight);
        foamGrad.addColorStop(0, cremaColor);
        foamGrad.addColorStop(1, c.milk === 'Oat' ? '#dfb98a' : '#e8dac5');
        ctx.fillStyle = foamGrad;
        ctx.fillRect(-45, -espHeight - foamH, 90, foamH + 3);
        ctx.restore();

        // Thick glass outer walls & bottom base
        ctx.strokeStyle = 'rgba(255,255,255,0.52)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-rx, top);
        ctx.lineTo(-30, 0);
        ctx.quadraticCurveTo(0, 7, 30, 0);
        ctx.lineTo(rx, top);
        ctx.stroke();

        // Glass specular sheen
        ctx.strokeStyle = 'rgba(255,255,255,0.34)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-28, top + 12);
        ctx.lineTo(-22, -10);
        ctx.stroke();
      } else if (iced) {
        // Tall crystal glass with layered espresso gradient + dynamic ice count + condensation
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.beginPath();
        ctx.moveTo(-40, top);
        ctx.lineTo(-28, 0);
        ctx.quadraticCurveTo(0, 8, 28, 0);
        ctx.lineTo(40, top);
        ctx.closePath();
        ctx.fill();

        ctx.save();
        ctx.clip(new Path2D(`M-38 ${top} L-27 -1 Q0 6 27 -1 L38 ${top} Z`));
        const iceGrad = ctx.createLinearGradient(0, -118, 0, 0);
        iceGrad.addColorStop(0, liquidColor);
        iceGrad.addColorStop(0.55, c.shots >= 3 ? '#3a1808' : '#6c3817');
        iceGrad.addColorStop(1, '#1d0b04');
        ctx.fillStyle = iceGrad;
        ctx.fillRect(-45, -118 * fillProg, 90, 125);

        // Dynamic ice cubes based on iceLevel
        const allCubes: [number, number, number][] = [
          [-21, -96, -0.18],
          [7, -74, 0.2],
          [-9, -48, 0.08],
          [11, -28, -0.12],
          [-18, -70, 0.28],
          [14, -104, -0.22],
        ];
        const cubeCount = c.iceLevel === 'Light' ? 2 : c.iceLevel === 'Extra' ? 6 : 4;
        for (const [cx, cy, rot] of allCubes.slice(0, cubeCount)) {
          ctx.save();
          ctx.translate(cx, cy * fillProg + (quiet ? 0 : Math.sin(t / 900 + cx) * 1.4));
          ctx.rotate(rot);
          ctx.fillStyle = 'rgba(224, 244, 255, 0.44)';
          ctx.fillRect(-10, -10, 20, 19);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
          ctx.lineWidth = 1;
          ctx.strokeRect(-10, -10, 20, 19);
          ctx.restore();
        }
        ctx.restore();

        // Glass rim & edge reflections
        ctx.strokeStyle = 'rgba(255,255,255,0.58)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-40, top);
        ctx.lineTo(-28, 0);
        ctx.quadraticCurveTo(0, 8, 28, 0);
        ctx.lineTo(40, top);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255,255,255,0.34)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-29, top + 12);
        ctx.lineTo(-20, -10);
        ctx.stroke();

        // Tiny condensation droplets
        ctx.fillStyle = 'rgba(235, 248, 255, 0.58)';
        for (const [dx, dy, dr] of [
          [-26, -64, 1.8],
          [22, -48, 2.2],
          [18, -86, 1.4],
          [-16, -24, 1.6],
          [25, -26, 1.5],
        ]) {
          ctx.beginPath();
          ctx.arc(dx, dy, dr, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Porcelain handle for Latte (traditional sini has no handle)
        if (!buna) {
          ctx.strokeStyle = ceramic;
          ctx.lineWidth = 11;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(52, -74);
          ctx.bezierCurveTo(100, -88, 96, -22, 40, -24);
          ctx.stroke();
        }

        // Porcelain cup silhouette
        ctx.fillStyle = ceramic;
        ctx.beginPath();
        ctx.moveTo(-rx, top);
        ctx.bezierCurveTo(-rx, -34, -36, -6, -22, -2);
        ctx.quadraticCurveTo(0, 5, 22, -2);
        ctx.bezierCurveTo(36, -6, rx, -34, rx, top);
        ctx.closePath();
        ctx.fill();

        // Signature burgundy & gold habesha band
        ctx.strokeStyle = '#8c3040';
        ctx.lineWidth = 7.5;
        ctx.beginPath();
        ctx.moveTo(-rx + 4, top + 30);
        ctx.quadraticCurveTo(0, top + 46, rx - 4, top + 30);
        ctx.stroke();
        ctx.strokeStyle = '#d9b25a';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-rx + 4, top + 30);
        ctx.quadraticCurveTo(0, top + 46, rx - 4, top + 30);
        ctx.stroke();
      }

      // Cup mouth rim
      drawEllipse(ctx, 0, top, rx, rx * 0.28, iced || mac ? 'rgba(255,255,255,0.22)' : '#fffaf2');

      if (!iced) {
        drawEllipse(ctx, 0, top + 1, rx - 5, rx * 0.22, mac ? '#d6c8b6' : '#b7ada2');
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, top + 1, rx - 5, rx * 0.22, 0, 0, Math.PI * 2);
        ctx.clip();
        drawEllipse(ctx, 0, top + 28 - fillProg * 25, rx - 6, rx * 0.22, mac ? cremaColor : liquidColor);

        if (buna && fillProg > 0.4) {
          ctx.strokeStyle = cremaColor;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(0, top + 28 - fillProg * 25, rx - 9, rx * 0.17, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (mac && fillProg > 0.7) {
          drawEllipse(ctx, 0, top + 24 - fillProg * 22, 10, 4.5, '#6b3316');
        } else if (!buna) {
          drawLatteArt(top, fillProg, cremaColor);
        }

        drawEllipse(ctx, -rx * 0.28, top + 22 - fillProg * 25, rx * 0.24, 2.2, 'rgba(255,255,255,0.24)');
        ctx.restore();
      }
      ctx.restore(); // end cup transform

      // Rising aroma steam (richer on Extra hot / Buna)
      if (!iced && fillProg >= 0.96) {
        const steamAlpha = c.temp === 'Extra hot' || buna ? 0.44 : 0.28;
        const steamH = c.temp === 'Extra hot' ? 148 : 122;
        drawSmokeRibbons(ctx, 212, 336 + (top - 8) * k, steamH, 14, steamAlpha, m);
      }

      // Sugar cubes beside saucer
      for (let i = 0; i < c.sugar; i++) {
        ctx.fillStyle = '#fffdf6';
        ctx.fillRect(148 + i * 14, 335 - i * 2, 11.5, 9.5);
        ctx.fillStyle = '#cbc3b4';
        ctx.fillRect(148 + i * 14, 342.5 - i * 2, 11.5, 3);
      }

      // Traditional salt dish (rural Ethiopian buna)
      if (buna && c.salt) {
        drawEllipse(ctx, 274, 344, 18, 6.5, '#7a4a30');
        drawEllipse(ctx, 274, 341, 12.5, 4.2, '#faf7f2');
      }

      // Warm cardamom & clove spice bowl (ቅመም)
      if (buna && c.spice) {
        drawEllipse(ctx, 134, 346, 17, 6.5, '#6b3b22');
        drawEllipse(ctx, 134, 343, 12, 4, '#b8682c');
        drawEllipse(ctx, 130, 342, 3, 1.5, '#e8b062');
        drawEllipse(ctx, 138, 343, 2.5, 1.4, '#6b2a14');
      }

      // Fresh ጤና አዳም (Tena Adam / rue) sprig
      if (buna && c.herb) {
        ctx.strokeStyle = '#4e7e28';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(300, 350);
        ctx.quadraticCurveTo(270, 320, 246, 288);
        ctx.stroke();
        const leaves: [number, number][] = [
          [290, 332],
          [274, 338],
          [276, 312],
          [260, 320],
          [256, 294],
          [242, 302],
        ];
        for (const [lx, ly] of leaves) {
          drawEllipse(ctx, lx, ly, 9.5, 5, '#7fae3f');
        }
      }

      // Animated pouring jebena
      const pourU = buna
        ? clamp01(age < 1650 ? age / 460 : 1 - (age - 1650) / 480)
        : 0;
      const tx = 108 + 80 * pourU;
      const ty = 228 - 82 * pourU;

      if (age > 400 && age < 1680) {
        const sx = buna ? tx : 212;
        const sy = buna ? ty : 0;
        const end = 336 + (top + 12) * k;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#4a200c';
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(212, sy, 212, end);
        ctx.stroke();
        ctx.strokeStyle = '#d48238';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(212, sy, 212, end);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(-0.48 * (1 - pourU));
      drawJebena(ctx, 0, 0, 42, 1);
      ctx.restore();

      ctx.restore(); // end table parallax

      // Lush chefe grass framing the foreground
      ctx.drawImage(floor, -10 + px * 8, 314);
      ctx.drawImage(floor, -36 - px * 6, 338, 492, 134);

      ctx.restore();

      // Suppress unused-var lint warning if any
      void drink;
    };

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      tiltRef.current.targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      tiltRef.current.targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    const onLeave = () => {
      tiltRef.current.targetX = 0;
      tiltRef.current.targetY = 0;
    };

    canvas.addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('pointerleave', onLeave);
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={840}
      height={880}
      className="stage-canvas"
      role="img"
      aria-label={`Live illustration of ${DRINKS[config.d].name} (${getOriginMeta(config.origin).name}) on a rekebot tray with a clay jebena, incense, and fresh grass`}
    />
  );
}

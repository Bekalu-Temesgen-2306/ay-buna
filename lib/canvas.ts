// Shared procedural canvas art for Ay Buna.
// Every visual element — clay jebena, woven mesob, fresh chefe grass,
// adey abeba daisies, frankincense burner, and curling steam — lives here.

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export function drawEllipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string | CanvasGradient,
) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawJebena(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  size: number,
  alpha = 1,
) {
  const k = size / 147;
  ctx.save();
  ctx.translate(tx, ty);
  ctx.rotate(0.5);
  ctx.scale(-k, k);
  ctx.translate(-308, -312);
  ctx.globalAlpha = alpha;

  // Clay body gradient with warm hearth rim highlight
  const body = ctx.createLinearGradient(310, 0, 604, 0);
  body.addColorStop(0, '#160d0a');
  body.addColorStop(0.28, '#533830');
  body.addColorStop(0.42, '#2a1a14');
  body.addColorStop(0.76, '#43271a');
  body.addColorStop(1, '#120907');

  // Curved handle
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#2d1b15';
  ctx.lineWidth = 24;
  ctx.stroke(new Path2D('M486 206 C545 196 578 240 571 300 L566 370'));
  ctx.strokeStyle = '#6c493866';
  ctx.lineWidth = 4;
  ctx.stroke(new Path2D('M498 208 C544 202 568 238 564 292'));

  // Spout
  ctx.fillStyle = body;
  ctx.fill(
    new Path2D(
      'M291 318 L325 306 C345 335 360 362 390 378 L372 425 L330 398 C322 370 310 338 291 318Z',
    ),
  );

  // Spherical clay pot body & long neck
  ctx.fill(
    new Path2D(
      'M420 118 Q468 112 516 122 C496 150 488 185 485 235 C488 300 505 335 530 348 C580 362 604 392 603 430 C606 520 550 585 456 585 C362 585 310 520 310 430 C308 388 345 355 395 343 C425 320 438 280 437 235 C438 185 438 150 420 118Z',
    ),
  );

  // Hand-etched clay bands & dotted motifs
  ctx.strokeStyle = '#a07d61';
  ctx.lineWidth = 5;
  ctx.setLineDash([1.5, 11]);
  ctx.stroke(
    new Path2D(
      'M393 346 Q456 368 527 350 M322 415 Q456 452 598 408 M462 372 Q505 420 556 428 M458 368 Q530 355 556 420',
    ),
  );
  ctx.setLineDash([]);

  // Specular firelight glint along clay curve
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#e8c49a66';
  ctx.stroke(
    new Path2D(
      'M340 440 Q345 530 400 565 M452 150 Q462 230 448 320 M476 385 l10 14 M495 386 l12 18 M515 392 l10 18',
    ),
  );

  // Lip & spout rim
  ctx.fillStyle = '#8b5535';
  ctx.fill(
    new Path2D(
      'M420 118 Q468 108 516 122 Q468 134 420 118Z M290 316 Q305 303 326 307 Q312 320 290 316Z',
    ),
  );

  // Woven stopper knob
  ctx.fillStyle = '#c8bfb5';
  ctx.fillRect(461, 96, 13, 24);
  ctx.fillStyle = '#8f7d6e';
  ctx.fillRect(458, 114, 19, 5);
  ctx.restore();
}

export function drawChefe(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  withFlowers = true,
) {
  ctx.clearRect(0, 0, w, h);
  ctx.lineCap = 'round';
  const blades = ['#3d6822', '#5b8a2e', '#82aa3c', '#2e521b', '#a8b74b'];
  for (let i = 0; i < 420; i++) {
    const px = (i * 97) % w;
    const py = h - ((i * 53) % 48);
    const a = (((i * 29) % 100) / 100 - 0.5) * 2.6;
    const l = 28 + ((i * 13) % 42);
    ctx.strokeStyle = blades[i % blades.length];
    ctx.lineWidth = 2 + (i % 2);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(
      px + Math.sin(a) * l * 0.3,
      py - l * 0.55,
      px + Math.sin(a) * l,
      py - Math.cos(a) * l * 0.6,
    );
    ctx.stroke();
  }
  if (withFlowers) {
    // Golden Adey Abeba daisies
    for (let i = 0; i < 14; i++) {
      const px = (i * 131 + 22) % w;
      const py = h - 8 - ((i * 17) % 34);
      ctx.fillStyle = '#f5c736';
      for (let j = 0; j < 8; j++) {
        ctx.beginPath();
        ctx.ellipse(
          px + Math.cos(j * 0.785) * 5.2,
          py + Math.sin(j * 0.785) * 5.2,
          4.2,
          2,
          j * 0.785,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.fillStyle = '#6c3c16';
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawSmokeRibbons(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
  spread: number,
  alpha: number,
  timePhase: number,
) {
  ctx.save();
  ctx.lineCap = 'round';
  for (let n = 0; n < 3; n++) {
    let px = x + (n - 1) * spread;
    let py = y;
    for (let i = 1; i <= 26; i++) {
      const k = i / 26;
      const nx = x + (n - 1) * spread + Math.sin(k * 7 - timePhase + n * 2.1) * k * 21;
      const ny = y - k * height;
      ctx.strokeStyle = `rgba(245, 236, 222, ${(1 - k) * alpha})`;
      ctx.lineWidth = 1.2 + k * 8.5;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      px = nx;
      py = ny;
    }
  }
  ctx.restore();
}

export function drawIncenseBurner(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number,
  alpha: number,
  timePhase: number,
  calm: boolean,
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';

  // Soft amber glow aura behind embers
  const glow = ctx.createRadialGradient(cx, cy - s * 0.4, 2, cx, cy - s * 0.4, s * 2.1);
  glow.addColorStop(0, 'rgba(255, 138, 60, 0.32)');
  glow.addColorStop(1, 'rgba(255, 138, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy - s * 0.4, s * 2.1, 0, Math.PI * 2);
  ctx.fill();

  // Rising frankincense smoke trails
  for (let n = 0; n < 3; n++) {
    let px = cx;
    let py = cy - s * 0.4;
    for (let i = 1; i <= 36; i++) {
      const k = i / 36;
      const move = calm ? 0 : timePhase;
      const nx = cx + Math.sin(k * 7 - move + n * 2.1) * k * s * 1.4 + k * k * s * (n - 1);
      const ny = cy - s * 0.4 - k * s * 7.2;
      ctx.strokeStyle = `rgba(232, 234, 238, ${(1 - k) * 0.38})`;
      ctx.lineWidth = 1 + k * 6.5;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      px = nx;
      py = ny;
    }
  }

  // Clay girgira (incense vessel)
  const vessel = ctx.createLinearGradient(cx - s, cy, cx + s, cy);
  vessel.addColorStop(0, '#5a2d1a');
  vessel.addColorStop(0.5, '#9f5732');
  vessel.addColorStop(1, '#4c2414');
  ctx.fillStyle = vessel;
  ctx.beginPath();
  ctx.moveTo(cx - s, cy - s * 0.4);
  ctx.lineTo(cx + s, cy - s * 0.4);
  ctx.lineTo(cx + s * 0.32, cy + s * 0.2);
  ctx.lineTo(cx + s * 0.72, cy + s * 0.8);
  ctx.lineTo(cx - s * 0.72, cy + s * 0.8);
  ctx.lineTo(cx - s * 0.32, cy + s * 0.2);
  ctx.closePath();
  ctx.fill();

  // Pulsing embers + golden frankincense tears
  for (let i = -2; i < 3; i++) {
    const pulse = calm ? 1 : 0.88 + 0.16 * Math.sin(timePhase * 2.2 + i * 1.4);
    ctx.fillStyle = i === 0 ? '#ffd07d' : '#ff8a3c';
    ctx.globalAlpha = alpha * pulse;
    ctx.beginPath();
    ctx.arc(cx + i * s * 0.3, cy - s * 0.42, s * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawWovenRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  width: number,
) {
  const palette = ['#d85a78', '#e8d28a', '#5a3a80', '#3f8f8a', '#e8b04a', '#9c2f22'];
  palette.forEach((col, i) => {
    const step = (Math.PI * 2) / palette.length;
    ctx.strokeStyle = col;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, i * step, (i + 1) * step);
    ctx.stroke();
  });
}

export function drawTibebBorder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
) {
  // Iconic Ethiopian woven geometric border along the runner
  ctx.save();
  ctx.fillStyle = '#2a160c';
  ctx.fillRect(x, y, width, 10);
  const step = 16;
  for (let px = x + 4; px < x + width - 8; px += step) {
    ctx.fillStyle = ((px / step) | 0) % 2 === 0 ? '#d9a441' : '#9c2f22';
    ctx.beginPath();
    ctx.moveTo(px, y + 5);
    ctx.lineTo(px + 5, y + 1);
    ctx.lineTo(px + 10, y + 5);
    ctx.lineTo(px + 5, y + 9);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(x, y - 2, width, 1.5);
  ctx.fillRect(x, y + 10.5, width, 1.5);
  ctx.restore();
}

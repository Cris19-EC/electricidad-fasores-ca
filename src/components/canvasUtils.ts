export interface ThemeColors {
  v: string;
  i: string;
  c: string;
  l: string;
  arc: string;
  ink: string;
  ink2: string;
  muted: string;
  grid: string;
  axis: string;
  card: string;
  soft: string;
}

export function readThemeColors(): ThemeColors {
  const s = getComputedStyle(document.documentElement);
  return {
    v: s.getPropertyValue('--col-v').trim() || '#1C1917',
    i: s.getPropertyValue('--col-i').trim() || '#C24934',
    c: s.getPropertyValue('--col-c').trim() || '#1E6B52',
    l: s.getPropertyValue('--col-l').trim() || '#B87314',
    arc: s.getPropertyValue('--col-arc').trim() || '#B87314',
    ink: s.getPropertyValue('--ink').trim() || '#1C1917',
    ink2: s.getPropertyValue('--ink-2').trim() || '#57534E',
    muted: s.getPropertyValue('--ink-muted').trim() || '#78716C',
    grid: s.getPropertyValue('--canvas-grid').trim() || '#EAE5DA',
    axis: s.getPropertyValue('--canvas-axis').trim() || '#A8A095',
    card: s.getPropertyValue('--bg-card').trim() || '#FFFFFF',
    soft: s.getPropertyValue('--bg-soft').trim() || '#EFECE3',
  };
}

export function setupHiDPICanvas(canvas: HTMLCanvasElement | null) {
  if (!canvas) return null;
  const rect = canvas.getBoundingClientRect();
  if (rect.width < 40 || rect.height < 40) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pw = Math.round(rect.width * dpr);
  const ph = Math.round(rect.height * dpr);
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w: rect.width, h: rect.height };
}

export function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width = 2.6,
  dashed = false,
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;
  const ang = Math.atan2(dy, dx);
  const head = Math.min(11, Math.max(6, len * 0.25));

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  if (dashed) ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2 - Math.cos(ang) * (head * 0.7), y2 - Math.sin(ang) * (head * 0.7));
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(ang - 0.42), y2 - head * Math.sin(ang - 0.42));
  ctx.lineTo(x2 - head * Math.cos(ang + 0.42), y2 - head * Math.sin(ang + 0.42));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawTag(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  bg: string,
  cw?: number,
  ch?: number,
) {
  ctx.save();
  ctx.font = '700 11px "Cascadia Code", "Consolas", ui-monospace, monospace';
  const tw = ctx.measureText(text).width;
  const px = 6;
  const boxW = tw + px * 2;
  const boxH = 19;
  let cx = x;
  let cy = y;
  if (typeof cw === 'number') cx = Math.min(cw - boxW / 2 - 4, Math.max(boxW / 2 + 4, cx));
  if (typeof ch === 'number') cy = Math.min(ch - boxH / 2 - 4, Math.max(boxH / 2 + 4, cy));
  const bx = cx - boxW / 2;
  const by = cy - boxH / 2;
  ctx.fillStyle = bg;
  ctx.globalAlpha = 0.94;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(bx, by, boxW, boxH, 5);
  else ctx.rect(bx, by, boxW, boxH);
  ctx.fill();
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 0.5);
  ctx.restore();
}

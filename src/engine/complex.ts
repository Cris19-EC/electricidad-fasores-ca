export interface Complex {
  re: number;
  im: number;
}

export interface Polar {
  mag: number;
  deg: number;
}

export const RAD = Math.PI / 180;
export const DEG = 180 / Math.PI;
export const SQRT2 = Math.SQRT2;
export const SQRT3 = Math.sqrt(3);

export function normDeg(d: number): number {
  const a = (((d + 180) % 360) + 360) % 360 - 180;
  return Math.abs(a + 180) < 1e-6 ? 180 : a;
}

export function fromPolar(mag: number, deg: number): Complex {
  return { re: mag * Math.cos(deg * RAD), im: mag * Math.sin(deg * RAD) };
}

export function toPolar(c: Complex): Polar {
  return { mag: Math.hypot(c.re, c.im), deg: normDeg(Math.atan2(c.im, c.re) * DEG) };
}

export function cAdd(a: Complex, b: Complex): Complex {
  return { re: a.re + b.re, im: a.im + b.im };
}

export function cSub(a: Complex, b: Complex): Complex {
  return { re: a.re - b.re, im: a.im - b.im };
}

export function cMul(a: Complex, b: Complex): Complex {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}

export function cDiv(a: Complex, b: Complex): Complex {
  const d = b.re * b.re + b.im * b.im;
  if (d < 1e-12) return { re: 0, im: 0 };
  return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d };
}

export function cConj(a: Complex): Complex {
  return { re: a.re, im: -a.im };
}

/** Formato numérico con coma decimal española. */
export function fmt(n: number, dec = 2): string {
  if (!Number.isFinite(n)) return '0';
  const clean = Math.abs(n) < 1e-9 ? 0 : n;
  return clean.toFixed(dec).replace('.', ',');
}

/** Formato numérico con signo explícito (+ / −) y coma decimal. */
export function fmtS(n: number, dec = 1): string {
  if (!Number.isFinite(n)) return '+0';
  const clean = Math.abs(n) < 1e-9 ? 0 : n;
  const sign = clean < 0 ? '−' : '+';
  return `${sign}${Math.abs(clean).toFixed(dec).replace('.', ',')}`;
}

export function fmtPol(p: Polar, dec = 2, unit = ''): string {
  const sign = p.deg < -0.04 ? '−' : p.deg > 0.04 ? '+' : '';
  return `${fmt(p.mag, dec)} ∠ ${sign}${fmt(Math.abs(p.deg), 1)}°${unit ? ' ' + unit : ''}`;
}

export function fmtRect(c: Complex, dec = 2, unit = ''): string {
  const sign = c.im < 0 ? '−' : '+';
  return `${fmt(c.re, dec)} ${sign} ${fmt(Math.abs(c.im), dec)}j${unit ? ' ' + unit : ''}`;
}

export function fmtTimeAxis(sec: number): string {
  if (sec === 0) return '0';
  const ms = sec * 1000;
  if (ms >= 1) return `${fmt(ms, ms >= 10 ? 0 : 1)}ms`;
  return `${fmt(ms * 1000, 0)}μs`;
}

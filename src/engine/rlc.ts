import { Complex, Polar, RAD, normDeg, toPolar } from './complex';

export interface SeriesRLCParams {
  mode: 'ohms' | 'comp';
  R: number;
  XL: number;
  XC: number;
  V: number;
  thetaV: number;
  hasR: boolean;
  hasL: boolean;
  hasC: boolean;
  compF: number;
  compR: number;
  compL: number; // mH
  compC: number; // uF
  compV: number;
}

export interface SeriesRLCResult {
  R: number;
  rawR: number;
  XL: number;
  XC: number;
  X: number;
  V: number;
  f: number | null;
  fr: number | null;
  Z: Complex;
  Zp: Polar;
  Vp: Polar;
  Ip: Polar;
  VR: number;
  VL: number;
  VC: number;
  P: number;
  Q: number;
  S: number;
  cosPhi: number;
  overvoltage: boolean;
  character: 'inductive' | 'capacitive' | 'resistive' | 'resonant';
}

export function calcSeriesRLC(s: SeriesRLCParams): SeriesRLCResult {
  let rawR = s.R;
  let XL = s.XL;
  let XC = s.XC;
  let V = s.V;
  let f: number | null = null;
  let fr: number | null = null;

  if (s.mode === 'comp') {
    f = Math.max(0.1, s.compF);
    V = s.compV;
    const w = 2 * Math.PI * f;
    rawR = s.hasR ? s.compR : 0;
    XL = s.hasL ? w * (s.compL / 1000) : 0;
    XC = s.hasC ? 1 / (w * (s.compC * 1e-6)) : 0;
    if (s.hasL && s.hasC && s.compL > 0 && s.compC > 0) {
      fr = 1 / (2 * Math.PI * Math.sqrt((s.compL / 1000) * (s.compC * 1e-6)));
    }
  }

  const X = XL - XC;
  const R = Math.hypot(rawR, X) < 0.1 ? 0.1 : rawR;
  const Z: Complex = { re: R, im: X };
  const Zp = toPolar(Z);
  const Vp: Polar = { mag: V, deg: s.thetaV };
  const Ip: Polar = { mag: V / Zp.mag, deg: normDeg(s.thetaV - Zp.deg) };
  const VR = Ip.mag * R;
  const VL = Ip.mag * XL;
  const VC = Ip.mag * XC;
  const cosPhi = Math.cos(Zp.deg * RAD);
  const P = V * Ip.mag * cosPhi;
  const Q = V * Ip.mag * Math.sin(Zp.deg * RAD);
  const S = V * Ip.mag;
  const overvoltage = VL > V * 1.15 || VC > V * 1.15;

  let character: SeriesRLCResult['character'] = 'resistive';
  if (Zp.deg > 0.5) character = 'inductive';
  else if (Zp.deg < -0.5) character = 'capacitive';
  else if (XL > 0.5) character = 'resonant';

  return {
    R, rawR, XL, XC, X, V, f, fr, Z, Zp, Vp, Ip, VR, VL, VC, P, Q, S, cosPhi, overvoltage, character,
  };
}

export interface FrequencySweepPoint {
  f: number;
  I: number;
  Z: number;
  XL: number;
  XC: number;
  VL: number;
}

export function calcFrequencySweep(s: SeriesRLCParams, points = 90): {
  fr: number | null;
  fMin: number;
  fMax: number;
  iMax: number;
  data: FrequencySweepPoint[];
} {
  const L_H = s.compL / 1000;
  const C_F = s.compC * 1e-6;
  const hasBoth = s.hasL && s.hasC && L_H > 0 && C_F > 0;
  const fr = hasBoth ? 1 / (2 * Math.PI * Math.sqrt(L_H * C_F)) : null;

  const fMin = fr ? Math.max(5, Math.floor(fr * 0.35)) : 10;
  const fMax = fr ? Math.max(fMin + 20, Math.ceil(fr * 1.85)) : 200;
  const R = Math.max(0.5, s.hasR ? s.compR : 0.5);

  const data: FrequencySweepPoint[] = [];
  let iMax = 0;

  for (let i = 0; i <= points; i++) {
    const f = fMin + ((fMax - fMin) * i) / points;
    const w = 2 * Math.PI * f;
    const XL = s.hasL ? w * L_H : 0;
    const XC = s.hasC ? 1 / (w * C_F) : 0;
    const Z = Math.hypot(R, XL - XC);
    const I = s.compV / Math.max(0.1, Z);
    const VL = I * XL;
    if (I > iMax) iMax = I;
    data.push({ f, I, Z, XL, XC, VL });
  }

  return { fr, fMin, fMax, iMax, data };
}

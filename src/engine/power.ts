import { DEG } from './complex';

export interface LoadItem {
  id: string;
  name: string;
  sub: string;
  P: number;
  pf: number; // cos phi (0.1 - 1.0)
  type: 'R' | 'L' | 'C';
  on: boolean;
}

export interface ComputedLoad extends LoadItem {
  Q: number; // +VAR inductiva, -VAR capacitiva
  S: number;
  I: number;
}

export interface InstallationPowerResult {
  items: ComputedLoad[];
  PT: number;
  QL: number; // reactiva neta antes de banco
  QT: number; // reactiva neta con banco
  ST: number;
  ST0: number;
  pf: number;
  pf0: number;
  angDeg: number;
  IT: number;
  IT0: number;
  rawI: number;
  IC: number;
  C_uF: number;
  fuseA: number;
  redIPct: number;
  redLossPct: number;
}

export function calcInstallationPower(
  loads: LoadItem[],
  V: number,
  f: number,
  capVAR: number,
): InstallationPowerResult {
  let PT = 0;
  let QL = 0;
  let rawI = 0;

  const items: ComputedLoad[] = loads.map((ld) => {
    const safePf = Math.min(1, Math.max(0.1, ld.pf));
    const qAbs = ld.type === 'R' ? 0 : ld.P * Math.tan(Math.acos(safePf));
    const Q = ld.type === 'C' ? -qAbs : qAbs;
    const S = ld.P / safePf;
    const I = V > 0 ? S / V : 0;
    if (ld.on) {
      PT += ld.P;
      QL += Q;
      rawI += I;
    }
    return { ...ld, pf: safePf, Q, S, I };
  });

  const QT = QL - capVAR;
  const ST = Math.hypot(PT, QT);
  const ST0 = Math.hypot(PT, QL);
  const pf = ST > 1e-6 ? PT / ST : 1;
  const pf0 = ST0 > 1e-6 ? PT / ST0 : 1;
  const angDeg = ST > 1e-6 ? Math.atan2(QT, PT) * DEG : 0;
  const IT = V > 0 ? ST / V : 0;
  const IT0 = V > 0 ? ST0 / V : 0;
  const IC = V > 0 ? capVAR / V : 0;
  const C_uF = V > 0 && f > 0 ? (capVAR / (2 * Math.PI * f * V * V)) * 1e6 : 0;
  const fuseA = IC * 1.6; // Nota pág. 139 del libro: mínimo 1,6 · IC
  const redIPct = IT0 > 1e-6 ? ((IT0 - IT) / IT0) * 100 : 0;
  const redLossPct = IT0 > 1e-6 ? (1 - Math.pow(IT / IT0, 2)) * 100 : 0;

  return {
    items, PT, QL, QT, ST, ST0, pf, pf0, angDeg, IT, IT0, rawI, IC, C_uF, fuseA, redIPct, redLossPct,
  };
}

export function calcRequiredCapVAR(PT: number, QL: number, targetPf: number): number {
  const safeTarget = Math.min(1, Math.max(0.5, targetPf));
  const qTarget = safeTarget >= 0.9999 ? 0 : PT * Math.tan(Math.acos(safeTarget));
  return Math.max(0, QL - qTarget);
}

export const COMMERCIAL_SECTIONS_MM2 = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240];

export interface CableSizingParams {
  V: number;
  I: number;
  cosPhi: number;
  lengthM: number;
  maxDropPct: number;
  material: 'Cu' | 'Al';
}

export interface CableSizingResult {
  rho: number;
  deltaVMax: number;
  sectionCalc: number;
  sectionCommercial: number;
  lineResistance: number;
  deltaVReal: number;
  deltaVRealPct: number;
}

/**
 * Cálculo de sección de línea monofásica por caída de tensión (Cap. 13.6, pág. 134):
 *  S = (ρ · 2 · L · I · cos φ) / ΔV
 * Valores de resistividad usados en el libro: Cu = 0,017 Ω·mm²/m, Al = 0,028 Ω·mm²/m.
 */
export function calcCableSizing(p: CableSizingParams): CableSizingResult {
  const rho = p.material === 'Cu' ? 0.017 : 0.028;
  const deltaVMax = Math.max(0.1, (p.V * p.maxDropPct) / 100);
  const safePf = Math.min(1, Math.max(0.1, p.cosPhi));
  const sectionCalc = (rho * 2 * p.lengthM * p.I * safePf) / deltaVMax;
  const sectionCommercial =
    COMMERCIAL_SECTIONS_MM2.find((s) => s >= sectionCalc) ??
    COMMERCIAL_SECTIONS_MM2[COMMERCIAL_SECTIONS_MM2.length - 1];
  const lineResistance = (rho * 2 * p.lengthM) / sectionCommercial;
  const deltaVReal = lineResistance * p.I * safePf;
  const deltaVRealPct = p.V > 0 ? (deltaVReal / p.V) * 100 : 0;

  return {
    rho,
    deltaVMax,
    sectionCalc,
    sectionCommercial,
    lineResistance,
    deltaVReal,
    deltaVRealPct,
  };
}

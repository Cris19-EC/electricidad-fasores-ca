import { Complex, Polar, RAD, SQRT3, cAdd, cDiv, fromPolar, toPolar } from './complex';

export interface ThreePhaseParams {
  connection: 'Y' | 'D';
  Vline: number;       // Tensión compuesta Vc (V)
  f: number;           // Hz
  R: number;           // Ω por fase
  X: number;           // Ω por fase (+L, -C)
  unbalancePct: number; // 0..60% variación de |Z| en fase 1 para mostrar IN != 0 en estrella
}

export interface ThreePhaseResult {
  Vphase: number;      // Vs (Y) o Vc (D)
  Vline: number;       // Vc
  Zmag: number;
  phiDeg: number;
  cosPhi: number;
  If_bal: number;
  IL_bal: number;
  P_bal: number;
  Q_bal: number;
  S_bal: number;
  P_other: number;     // Potencia en la otra conexión con la misma Z (3x o 1/3)
  V1: Complex; V2: Complex; V3: Complex;
  I1: Complex; I2: Complex; I3: Complex;
  IN: Complex;
  I1p: Polar; I2p: Polar; I3p: Polar; INp: Polar;
  P_total: number;
}

/**
 * Modelo trifásico fiel al Cap. 15 de Pablo Alcalde San Miguel (págs. 150–155).
 *  - Estrella (Y): Vs = Vc / √3, IL = If, IN = I1 + I2 + I3 (0 si equilibrada).
 *  - Triángulo (Δ): Vf = Vc, IL = √3 · If, consume 3× más potencia que Y con la misma Z.
 */
export function calcThreePhase(p: ThreePhaseParams): ThreePhaseResult {
  const safeR = Math.hypot(p.R, p.X) < 0.5 ? 0.5 : p.R;
  const Zbase: Complex = { re: safeR, im: p.X };
  const ZbasePol = toPolar(Zbase);

  const Vphase = p.connection === 'Y' ? p.Vline / SQRT3 : p.Vline;
  const V1 = fromPolar(Vphase, 0);
  const V2 = fromPolar(Vphase, -120);
  const V3 = fromPolar(Vphase, -240);

  // Fase 1 desequilibrada opcionalmente (para ilustrar por qué se necesita el neutro en Y)
  const scale1 = 1 + p.unbalancePct / 100;
  const Z1: Complex = { re: safeR * scale1, im: p.X * scale1 };

  const I1 = cDiv(V1, Z1);
  const I2 = cDiv(V2, Zbase);
  const I3 = cDiv(V3, Zbase);
  const IN = cAdd(cAdd(I1, I2), I3);

  const If_bal = Vphase / ZbasePol.mag;
  const IL_bal = p.connection === 'Y' ? If_bal : If_bal * SQRT3;
  const cosPhi = Math.cos(ZbasePol.deg * RAD);

  const P_bal = SQRT3 * p.Vline * IL_bal * cosPhi;
  const Q_bal = SQRT3 * p.Vline * IL_bal * Math.sin(ZbasePol.deg * RAD);
  const S_bal = SQRT3 * p.Vline * IL_bal;
  const P_other = p.connection === 'Y' ? P_bal * 3 : P_bal / 3;

  const I1p = toPolar(I1);
  const I2p = toPolar(I2);
  const I3p = toPolar(I3);
  const INp = toPolar(IN);

  const P_total =
    (I1p.mag * I1p.mag * Z1.re) +
    (I2p.mag * I2p.mag * Zbase.re) +
    (I3p.mag * I3p.mag * Zbase.re);

  return {
    Vphase,
    Vline: p.Vline,
    Zmag: ZbasePol.mag,
    phiDeg: ZbasePol.deg,
    cosPhi,
    If_bal,
    IL_bal,
    P_bal,
    Q_bal,
    S_bal,
    P_other,
    V1, V2, V3,
    I1, I2, I3, IN,
    I1p, I2p, I3p, INp,
    P_total,
  };
}

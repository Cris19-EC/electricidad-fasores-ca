import { Complex, Polar, cAdd, cConj, cDiv, cMul, fromPolar, toPolar } from './complex';

export interface ParallelParams {
  R1: number;
  X1: number;
  R2: number;
  X2: number;
  V: number;
  thetaV: number;
}

export interface ParallelResult {
  V: Complex;
  Vp: Polar;
  Z1: Complex;
  Z2: Complex;
  Z1p: Polar;
  Z2p: Polar;
  I1: Complex;
  I2: Complex;
  IT: Complex;
  Zeq: Complex;
  ST: Complex;
  I1p: Polar;
  I2p: Polar;
  ITp: Polar;
  Zeqp: Polar;
  STp: Polar;
  scalarSum: number;
  dominantMagBranch: 1 | 2;
  reactiveQ1: number;
  reactiveQ2: number;
  dominantMatchesNet: boolean;
  character: 'inductive' | 'capacitive' | 'resistive';
}

export function calcParallel(p: ParallelParams): ParallelResult {
  const V = fromPolar(p.V, p.thetaV);
  const Z1: Complex = { re: p.R1, im: p.X1 };
  const Z2: Complex = { re: p.R2, im: p.X2 };
  const Z1p = toPolar(Z1);
  const Z2p = toPolar(Z2);
  const I1 = cDiv(V, Z1);
  const I2 = cDiv(V, Z2);
  const IT = cAdd(I1, I2);
  const Zeq = cDiv(V, IT);
  const ST = cMul(V, cConj(IT));
  const I1p = toPolar(I1);
  const I2p = toPolar(I2);
  const ITp = toPolar(IT);
  const Zeqp = toPolar(Zeq);
  const STp = toPolar(ST);

  const vUnit = fromPolar(1, p.thetaV);
  const reactiveQ1 = cDiv(I1, vUnit).im; // >0 capacitiva (adelanta), <0 inductiva (retrasa)
  const reactiveQ2 = cDiv(I2, vUnit).im;
  const dominantMagBranch: 1 | 2 = Z1p.mag < Z2p.mag ? 1 : 2;
  const domQ = dominantMagBranch === 1 ? reactiveQ1 : reactiveQ2;

  let character: ParallelResult['character'] = 'resistive';
  if (Zeqp.deg > 0.5) character = 'inductive';
  else if (Zeqp.deg < -0.5) character = 'capacitive';

  const dominantMatchesNet =
    character === 'resistive' ||
    (character === 'inductive' && domQ < 0) ||
    (character === 'capacitive' && domQ > 0);

  return {
    V,
    Vp: { mag: p.V, deg: p.thetaV },
    Z1, Z2, Z1p, Z2p,
    I1, I2, IT, Zeq, ST,
    I1p, I2p, ITp, Zeqp, STp,
    scalarSum: I1p.mag + I2p.mag,
    dominantMagBranch,
    reactiveQ1,
    reactiveQ2,
    dominantMatchesNet,
    character,
  };
}

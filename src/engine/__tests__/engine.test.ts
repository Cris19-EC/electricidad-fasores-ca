import { describe, expect, it } from 'vitest';
import { parseWaveEquation } from '../waveParser';
import { calcFrequencySweep, calcSeriesRLC, SeriesRLCParams } from '../rlc';
import { calcParallel } from '../parallel';
import { calcCableSizing, calcInstallationPower, calcRequiredCapVAR } from '../power';
import { calcThreePhase } from '../threePhase';
import { POWER_PRESETS } from '../../data/presets';

const baseRLC: SeriesRLCParams = {
  mode: 'comp',
  R: 10, XL: 15, XC: 10, V: 110, thetaV: 0,
  hasR: true, hasL: true, hasC: true,
  compF: 60, compR: 10, compL: 40, compC: 265, compV: 110,
};

describe('waveParser (Cap. 12.3)', () => {
  it('interpreta la ecuación de la imagen is = √2·sen(2π·1000t)', () => {
    const r = parseWaveEquation('is = √2·sen(2π·1000t) A');
    expect(r.ok).toBe(true);
    expect(r.kind).toBe('I');
    expect(r.rms).toBeCloseTo(1.0, 3);
    expect(r.peak).toBeCloseTo(Math.SQRT2, 3);
    expect(r.freq).toBeCloseTo(1000, 1);
    expect(r.periodSec).toBeCloseTo(0.001, 6);
    expect(r.phaseDegSin).toBeCloseTo(0, 2);
  });

  it('interpreta v(t) = 325*sen(314.16*t + 30°) con grados', () => {
    const r = parseWaveEquation('v(t) = 325*sen(314.16*t + 30°) V');
    expect(r.ok).toBe(true);
    expect(r.kind).toBe('V');
    expect(r.rms).toBeCloseTo(229.81, 1);
    expect(r.freq).toBeCloseTo(50, 1);
    expect(r.phaseDegSin).toBeCloseTo(30, 2);
    expect(r.phaseDegCos).toBeCloseTo(-60, 2);
  });

  it('convierte coseno a seno (+90°)', () => {
    const r = parseWaveEquation('10*cos(2*pi*60*t)');
    expect(r.ok).toBe(true);
    expect(r.func).toBe('cos');
    expect(r.phaseDegSin).toBeCloseTo(90, 2);
    expect(r.phaseDegCos).toBeCloseTo(0, 2);
    expect(r.freq).toBeCloseTo(60, 1);
  });

  it('soporta comas decimales y sqrt()', () => {
    const r = parseWaveEquation('i = 2,5*sqrt(2)*sin(2*pi*50*t - 30) A');
    expect(r.ok).toBe(true);
    expect(r.rms).toBeCloseTo(2.5, 3);
    expect(r.phaseDegSin).toBeCloseTo(-30, 2);
  });

  it('rechaza entradas inválidas de forma controlada', () => {
    expect(parseWaveEquation('hola mundo').ok).toBe(false);
    expect(parseWaveEquation('10*sen(2*pi*50)').ok).toBe(false);
  });
});

describe('Serie RLC y Resonancia (Caps. 13.1–13.3 y 14.4)', () => {
  it('Ej. 13.1: Bobina de contactor (125 V, 50 Hz, 20 Ω, 50 mH)', () => {
    const r = calcSeriesRLC({ ...baseRLC, hasC: false, compF: 50, compR: 20, compL: 50, compV: 125 });
    expect(r.XL).toBeCloseTo(15.71, 2);
    expect(r.Zp.mag).toBeCloseTo(25.43, 2);
    expect(r.Ip.mag).toBeCloseTo(4.92, 2);
    expect(r.Zp.deg).toBeCloseTo(38.15, 1);
  });

  it('Ej. 13.6: Serie RLC (110 V, 60 Hz, 10 Ω, 40 mH, 265 μF)', () => {
    const r = calcSeriesRLC(baseRLC);
    expect(r.XL).toBeCloseTo(15.08, 2);
    expect(r.XC).toBeCloseTo(10.01, 2);
    expect(r.Zp.mag).toBeCloseTo(11.21, 2);
    expect(r.Zp.deg).toBeCloseTo(26.88, 1);
  });

  it('Ej. 14.7: Resonancia serie y sobretensión (50 V, 5 Ω, 0,5 H, 25 μF)', () => {
    const p: SeriesRLCParams = { ...baseRLC, compR: 5, compL: 500, compC: 25, compV: 50, compF: 45 };
    const r0 = calcSeriesRLC(p);
    expect(r0.fr).not.toBeNull();
    expect(r0.fr!).toBeCloseTo(45.02, 2);

    const rAtRes = calcSeriesRLC({ ...p, compF: r0.fr! });
    expect(rAtRes.Ip.mag).toBeCloseTo(10.0, 2);
    expect(rAtRes.VL).toBeCloseTo(1414.2, 0);
    expect(rAtRes.VC).toBeCloseTo(1414.2, 0);
    expect(rAtRes.overvoltage).toBe(true);

    const sweep = calcFrequencySweep(p, 120);
    expect(sweep.iMax).toBeGreaterThan(9.5);
  });
});

describe('Paralelo y Complejos (Caps. 14.1 y 14.3)', () => {
  it('Fig. 14.1: 200 V, (10+30j) ∥ (20−15j) resulta inductivo pese a |Z2| < |Z1|', () => {
    const r = calcParallel({ R1: 10, X1: 30, R2: 20, X2: -15, V: 200, thetaV: 0 });
    expect(r.IT.re).toBeCloseTo(8.4, 2);
    expect(r.IT.im).toBeCloseTo(-1.2, 2);
    expect(r.dominantMagBranch).toBe(2);
    expect(r.character).toBe('inductive');
    expect(r.dominantMatchesNet).toBe(false);
    expect(r.ST.re).toBeCloseTo(1680, 1);
    expect(r.ST.im).toBeCloseTo(240, 1); // S = V · I* -> Q positiva inductiva
  });

  it('Ejercicio A-B-C: |I1|=10 A, |I2|=20 A, |IT|≈18,61 A', () => {
    const r = calcParallel({ R1: 20, X1: 30, R2: 10, X2: -15, V: 360.56, thetaV: -33.69 });
    expect(r.I1p.mag).toBeCloseTo(10.0, 1);
    expect(r.I2p.mag).toBeCloseTo(20.0, 1);
    expect(r.ITp.mag).toBeCloseTo(18.61, 1);
  });
});

describe('Potencia, Compensación y Cables (Caps. 13.4–13.6 y 14.2)', () => {
  it('Ej. 14.1: Nave industrial 400 V / 50 Hz y corrección a cos φ = 0,95', () => {
    const nave = POWER_PRESETS.find((x) => x.key === 'nave')!;
    const r0 = calcInstallationPower(nave.loads, nave.V, nave.f, 0);
    expect(r0.PT).toBeCloseTo(21800, 0);
    expect(r0.QL).toBeCloseTo(23535, 0);
    expect(r0.ST).toBeCloseTo(32080, 0);
    expect(r0.pf).toBeCloseTo(0.68, 2);
    expect(r0.IT).toBeCloseTo(80.2, 1);

    const qc = calcRequiredCapVAR(r0.PT, r0.QL, 0.95);
    const r1 = calcInstallationPower(nave.loads, nave.V, nave.f, qc);
    expect(qc).toBeCloseTo(16370, 0);
    expect(r1.C_uF).toBeCloseTo(325.7, 0);
    expect(r1.IT).toBeCloseTo(57.37, 1);
  });

  it('Ej. 13.4–13.5: Motor 220 V 1000 W cos φ 0,6 → 0,95', () => {
    const motor = POWER_PRESETS.find((x) => x.key === 'motor')!;
    const r0 = calcInstallationPower(motor.loads, motor.V, motor.f, 0);
    expect(r0.IT).toBeCloseTo(7.58, 2);
    const qc = calcRequiredCapVAR(r0.PT, r0.QL, 0.95);
    const r1 = calcInstallationPower(motor.loads, motor.V, motor.f, qc);
    expect(qc).toBeCloseTo(1005, 0);
    expect(r1.C_uF).toBeCloseTo(66.1, 1);
    expect(r1.IT).toBeCloseTo(4.78, 2);
  });

  it('Ej. 13.8: Sección de cable monofásica (10 kW, 400 V, cos 0,8, 50 m Cu, 1%)', () => {
    const I = 10000 / (400 * 0.8); // 31.25 A
    const c = calcCableSizing({ V: 400, I, cosPhi: 0.8, lengthM: 50, maxDropPct: 1, material: 'Cu' });
    expect(c.deltaVMax).toBeCloseTo(4, 2);
    expect(c.sectionCalc).toBeCloseTo(10.625, 1);
    expect(c.sectionCommercial).toBe(16);
    expect(c.deltaVRealPct).toBeLessThan(1);
  });
});

describe('Sistemas Trifásicos (Cap. 15)', () => {
  it('Ej. 15.1: Relación Vc = √3 · Vs', () => {
    const y220 = calcThreePhase({ connection: 'Y', Vline: 220, f: 50, R: 10, X: 0, unbalancePct: 0 });
    expect(y220.Vphase).toBeCloseTo(127.02, 1);
    const y400 = calcThreePhase({ connection: 'Y', Vline: 400, f: 50, R: 10, X: 0, unbalancePct: 0 });
    expect(y400.Vphase).toBeCloseTo(230.94, 1);
  });

  it('Ej. 15.3: 3 bobinas 10+30j Ω en Estrella a 220 V', () => {
    const r = calcThreePhase({ connection: 'Y', Vline: 220, f: 50, R: 10, X: 30, unbalancePct: 0 });
    expect(r.Zmag).toBeCloseTo(31.62, 2);
    expect(r.IL_bal).toBeCloseTo(4.02, 2);
    expect(r.P_bal).toBeCloseTo(484, 0);
    expect(r.INp.mag).toBeCloseTo(0, 4);
  });

  it('Triángulo consume exactamente 3× más potencia que Estrella con la misma Z', () => {
    const y = calcThreePhase({ connection: 'Y', Vline: 400, f: 50, R: 12, X: 9, unbalancePct: 0 });
    const d = calcThreePhase({ connection: 'D', Vline: 400, f: 50, R: 12, X: 9, unbalancePct: 0 });
    expect(d.P_bal).toBeCloseTo(y.P_bal * 3, 2);
    expect(d.IL_bal).toBeCloseTo(y.IL_bal * 3, 2);
    expect(d.IL_bal).toBeCloseTo(d.If_bal * Math.sqrt(3), 2);
  });

  it('Desequilibrio en Estrella genera corriente por el neutro IN > 0', () => {
    const r = calcThreePhase({ connection: 'Y', Vline: 400, f: 50, R: 12, X: 9, unbalancePct: 50 });
    expect(r.INp.mag).toBeGreaterThan(2);
  });
});

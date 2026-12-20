import { SQRT2, SQRT3, fmt } from './complex';

export type PracticeCategory = 'onda' | 'serie' | 'paralelo' | 'potencia' | 'trifasica';

export interface PracticeProblem {
  id: string;
  cat: PracticeCategory;
  prompt: string;
  unit: string;
  answer: number;
  tolerancePct: number;
  hint: string;
  steps: string[];
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[randInt(0, arr.length - 1)];
}

export function generatePracticeProblem(cat: PracticeCategory, seedId?: string): PracticeProblem {
  const id = seedId ?? `${cat}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  if (cat === 'onda') {
    const rms = pick([1, 2, 5, 10, 12, 120, 230]);
    const f = pick([50, 60, 100, 500, 1000]);
    const isI = rms <= 15;
    const kind = isI ? 'i(t)' : 'v(t)';
    const unit = isI ? 'A' : 'V';
    const peakStr = rms === 1 ? '√2' : `${rms}√2`;
    return {
      id,
      cat,
      prompt: `Dada la señal ${kind} = ${peakStr} · sen(2π · ${f}t) ${unit}, calcula su valor eficaz (RMS) en ${unit}.`,
      unit,
      answer: rms,
      tolerancePct: 2,
      hint: `Divide la amplitud máxima (${fmt(rms * SQRT2, 2)} ${unit}) entre √2.`,
      steps: [
        `El número delante del seno es el valor máximo: ${rms}√2 ≈ ${fmt(rms * SQRT2, 2)} ${unit}.`,
        `Para pasar a eficaz: ${rms}√2 / √2 = ${rms} ${unit}.`,
        `Además, f = ${f} Hz y período T = 1/${f} = ${fmt(1000 / f, 2)} ms.`,
      ],
    };
  }

  if (cat === 'serie') {
    const R = pick([6, 8, 10, 12, 15, 20]);
    const XL = pick([12, 16, 20, 25, 30]);
    const XC = pick([4, 8, 10, 14]);
    const V = pick([100, 120, 220, 230]);
    const X = XL - XC;
    const Z = Math.hypot(R, X);
    const I = V / Z;
    return {
      id,
      cat,
      prompt: `Un circuito serie tiene R = ${R} Ω, XL = ${XL} Ω y XC = ${XC} Ω conectado a ${V} V eficaces. ¿Qué corriente eficaz I circula por el circuito?`,
      unit: 'A',
      answer: I,
      tolerancePct: 3,
      hint: `Calcula primero Z = √(R² + (XL − XC)²) y luego I = V / Z.`,
      steps: [
        `Reactancia neta: X = XL − XC = ${XL} − ${XC} = ${X} Ω.`,
        `Impedancia: Z = √(${R}² + ${X}²) = ${fmt(Z, 2)} Ω.`,
        `Corriente eficaz: I = ${V} / ${fmt(Z, 2)} = ${fmt(I, 2)} A.`,
      ],
    };
  }

  if (cat === 'paralelo') {
    const V = pick([100, 120, 200]);
    const I1 = pick([4, 6, 8]);
    const I2 = pick([3, 6, 8]);
    // Rama 1 puramente resistiva (0°), rama 2 inductiva pura (−90°) -> Pitágoras exacto
    const IT = Math.hypot(I1, I2);
    return {
      id,
      cat,
      prompt: `En paralelo a ${V} V hay una resistencia pura (consume ${I1} A en fase) y una bobina pura (consume ${I2} A retrasados 90°). ¿Cuánto vale la corriente total IT?`,
      unit: 'A',
      answer: IT,
      tolerancePct: 3,
      hint: 'Como forman 90°, NO se suman I1 + I2; usa Pitágoras √(I1² + I2²).',
      steps: [
        `En forma compleja: I1 = ${I1} + 0j A, I2 = 0 − ${I2}j A.`,
        `Suma vectorial: IT = ${I1} − ${I2}j A.`,
        `Módulo: |IT| = √(${I1}² + ${I2}²) = ${fmt(IT, 2)} A (menor que la suma escalar ${I1 + I2} A).`,
      ],
    };
  }

  if (cat === 'potencia') {
    const V = pick([220, 230, 400]);
    const P = pick([1000, 2200, 3000, 5000, 10000]);
    const pf = pick([0.6, 0.7, 0.8]);
    const I = P / (V * pf);
    return {
      id,
      cat,
      prompt: `Un motor monofásico de ${P} W funciona a ${V} V con factor de potencia cos φ = ${fmt(pf, 1)}. ¿Qué corriente eficaz absorbe?`,
      unit: 'A',
      answer: I,
      tolerancePct: 3,
      hint: 'Despeja I de P = V · I · cos φ (¡cos φ va dividiendo!).',
      steps: [
        `Los ${P} W son potencia activa P = V · I · cos φ.`,
        `I = P / (V · cos φ) = ${P} / (${V} · ${fmt(pf, 1)}) = ${fmt(I, 2)} A.`,
      ],
    };
  }

  // trifasica
  const Vline = pick([220, 400]);
  const P = pick([5000, 10000, 15000, 20000]);
  const pf = pick([0.8, 0.85, 0.9]);
  const IL = P / (SQRT3 * Vline * pf);
  return {
    id,
    cat: 'trifasica',
    prompt: `Un motor trifásico equilibrado de ${P / 1000} kW se conecta a una red de ${Vline} V (tensión compuesta) con cos φ = ${fmt(pf, 2)}. ¿Cuánto vale la intensidad de línea IL?`,
    unit: 'A',
    answer: IL,
    tolerancePct: 3,
    hint: 'Usa la fórmula trifásica P = √3 · Vc · IL · cos φ.',
    steps: [
      `En trifásica equilibrada: P = √3 · Vc · IL · cos φ.`,
      `Despejando: IL = ${P} / (√3 · ${Vline} · ${fmt(pf, 2)}) = ${fmt(IL, 2)} A.`,
    ],
  };
}

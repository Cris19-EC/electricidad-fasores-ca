import { LoadItem } from '../engine/power';
import { ParallelParams } from '../engine/parallel';
import { SeriesRLCParams } from '../engine/rlc';
import { ThreePhaseParams } from '../engine/threePhase';

export interface OndaPreset {
  key: string;
  label: string;
  expr: string;
  kind: 'I' | 'V';
  rms: number;
  f: number;
  theta: number;
  play: boolean;
}

export const ONDA_PRESETS: OndaPreset[] = [
  { key: 'imagen', label: 'Tu imagen: √2·sen(2π·1000t)', expr: 'is = √2·sen(2π·1000t) A', kind: 'I', rms: 1, f: 1000, theta: 0, play: true },
  { key: 'red230', label: 'Red doméstica 230 V (50 Hz)', expr: 'v(t) = 230√2·sen(2π·50t) V', kind: 'V', rms: 230, f: 50, theta: 0, play: true },
  { key: 'red120', label: 'Red americana 120 V (60 Hz)', expr: 'v(t) = 120√2·sen(2π·60t) V', kind: 'V', rms: 120, f: 60, theta: 0, play: true },
  { key: 'ej121', label: 'Ej. 12.1 (230 V en α = 30°)', expr: 'v(t) = 230√2·sen(2π·50t + 30°) V', kind: 'V', rms: 230, f: 50, theta: 30, play: false },
  { key: 'tri345', label: 'Fasor 3-4-5 (+36,87°)', expr: 'i(t) = 5√2·sen(2π·60t + 36,87°) A', kind: 'I', rms: 5, f: 60, theta: 36.87, play: true },
  { key: 'atraso', label: 'Retrasada (−30°)', expr: 'v(t) = 10√2·sen(2π·60t - 30°) V', kind: 'V', rms: 10, f: 60, theta: -30, play: true },
];

export interface RLCPreset {
  key: string;
  label: string;
  accent?: 'l' | 'i';
  params: Partial<SeriesRLCParams>;
}

export const RLC_PRESETS: RLCPreset[] = [
  { key: 'R', label: 'Resistivo (R)', params: { mode: 'ohms', R: 25, XL: 0, XC: 0, V: 120, thetaV: 0 } },
  { key: 'L', label: 'Bobina pura (L)', params: { mode: 'ohms', R: 0, XL: 25, XC: 0, V: 120, thetaV: 0 } },
  { key: 'C', label: 'Condensador puro (C)', params: { mode: 'ohms', R: 0, XL: 0, XC: 25, V: 120, thetaV: 0 } },
  { key: 'RL', label: 'Serie RL', params: { mode: 'ohms', R: 15, XL: 35, XC: 10, V: 120, thetaV: 0 } },
  { key: 'RC', label: 'Serie RC', params: { mode: 'ohms', R: 20, XL: 10, XC: 20, V: 120, thetaV: 0 } },
  { key: 'RES', label: 'Resonancia (XL=XC)', params: { mode: 'ohms', R: 20, XL: 30, XC: 30, V: 120, thetaV: 0 } },
  { key: 'EJ131', label: 'Ej. 13.1 Contactor', accent: 'l', params: { mode: 'comp', hasR: true, hasL: true, hasC: false, compF: 50, compR: 20, compL: 50, compC: 100, compV: 125, thetaV: 0 } },
  { key: 'EJ136', label: 'Ej. 13.6 Serie RLC', accent: 'l', params: { mode: 'comp', hasR: true, hasL: true, hasC: true, compF: 60, compR: 10, compL: 40, compC: 265, compV: 110, thetaV: 0 } },
  { key: 'EJ147', label: 'Ej. 14.7 Resonancia (!)', accent: 'i', params: { mode: 'comp', hasR: true, hasL: true, hasC: true, compF: 45, compR: 5, compL: 500, compC: 25, compV: 50, thetaV: 0 } },
];

export interface ParallelPreset {
  key: string;
  label: string;
  params: ParallelParams;
}

export const PARALLEL_PRESETS: ParallelPreset[] = [
  { key: 'fig141', label: 'Fig. 14.1 del libro (200 V · RL ∥ RC)', params: { R1: 10, X1: 30, R2: 20, X2: -15, V: 200, thetaV: 0 } },
  { key: 'abc', label: 'Tu ejercicio A-B-C (ref. VBC = 300∠0°)', params: { R1: 20, X1: 30, R2: 10, X2: -15, V: 360.56, thetaV: -33.69 } },
  { key: 'abc0', label: 'Mismo A-B-C (ref. VT ∠ 0°)', params: { R1: 20, X1: 30, R2: 10, X2: -15, V: 360.56, thetaV: 0 } },
  { key: 'ej125', label: 'Tu ejercicio 125 V (4 Ω ∥ 2−31,83j Ω)', params: { R1: 4, X1: 0, R2: 2, X2: -31.83, V: 12, thetaV: -94.92 } },
  { key: 'indDom', label: 'Paralelo Inductivo Dominante', params: { R1: 6, X1: 8, R2: 20, X2: -30, V: 120, thetaV: 0 } },
];

export interface PowerPreset {
  key: string;
  label: string;
  V: number;
  f: number;
  maxQ: number;
  title: string;
  loads: LoadItem[];
}

export const POWER_PRESETS: PowerPreset[] = [
  {
    key: 'taller',
    label: 'Taller 230 V (tu ejercicio)',
    V: 230,
    f: 50,
    maxQ: 7000,
    title: 'Taller Monofásico (Boucherot · 230 V, 50 Hz)',
    loads: [
      { id: 'a', name: 'a) 7 Incandescentes', sub: '7 × 100 W · resistiva', P: 700, pf: 1.0, type: 'R', on: true },
      { id: 'b', name: 'b) 100 Fluorescentes', sub: '100 × 40 W · cos φ = 0,9', P: 4000, pf: 0.9, type: 'L', on: true },
      { id: 'c', name: 'c) Horno eléctrico', sub: 'R = 50 Ω · resistiva', P: 1058, pf: 1.0, type: 'R', on: true },
      { id: 'd', name: 'd) Motor monofásico', sub: '3025 W · cos φ = 0,7', P: 3025, pf: 0.7, type: 'L', on: true },
    ],
  },
  {
    key: 'nave',
    label: 'Nave Industrial 400 V (Ej. 14.1)',
    V: 400,
    f: 50,
    maxQ: 26000,
    title: 'Nave Industrial — Ej. 14.1 del libro (400 V, 50 Hz)',
    loads: [
      { id: 'n1', name: '1) Motor monofásico', sub: '10 kW · cos φ = 0,7', P: 10000, pf: 0.7, type: 'L', on: true },
      { id: 'n2', name: '2) 30 Incandescentes', sub: '30 × 60 W · resistiva', P: 1800, pf: 1.0, type: 'R', on: true },
      { id: 'n3', name: '3) 50 Vapor de mercurio', sub: '50 × 200 W · cos φ = 0,6', P: 10000, pf: 0.6, type: 'L', on: true },
    ],
  },
  {
    key: 'motor',
    label: 'Motor 220 V (Ej. 13.4–13.5)',
    V: 220,
    f: 50,
    maxQ: 1600,
    title: 'Motor Monofásico — Ej. 13.4 y 13.5 (220 V, 50 Hz)',
    loads: [
      { id: 'm1', name: 'Motor monofásico 1000 W', sub: 'cos φ = 0,6 (inductivo)', P: 1000, pf: 0.6, type: 'L', on: true },
    ],
  },
];

export const LOAD_CATALOG: Omit<LoadItem, 'id' | 'on'>[] = [
  { name: 'Motor 1,5 kW', sub: 'Inductivo · cos φ = 0,75', P: 1500, pf: 0.75, type: 'L' },
  { name: 'Aire acondicionado', sub: 'Inductivo · cos φ = 0,85', P: 2200, pf: 0.85, type: 'L' },
  { name: 'Luminarias LED (10)', sub: 'Resistivo / alto FP', P: 200, pf: 0.95, type: 'L' },
  { name: 'Fluorescentes (10)', sub: 'Reactancia · cos φ = 0,6', P: 400, pf: 0.6, type: 'L' },
  { name: 'Calefactor / Horno', sub: 'Resistivo puro · cos φ = 1', P: 2000, pf: 1.0, type: 'R' },
  { name: 'Compresor taller', sub: 'Inductivo · cos φ = 0,7', P: 3000, pf: 0.7, type: 'L' },
];

export interface ThreePhasePreset {
  key: string;
  label: string;
  params: ThreePhaseParams;
}

export const THREE_PHASE_PRESETS: ThreePhasePreset[] = [
  { key: 'red400Y', label: 'Red 400 V — Estrella (Y)', params: { connection: 'Y', Vline: 400, f: 50, R: 12, X: 9, unbalancePct: 0 } },
  { key: 'red400D', label: 'Misma carga — Triángulo (Δ)', params: { connection: 'D', Vline: 400, f: 50, R: 12, X: 9, unbalancePct: 0 } },
  { key: 'ej153', label: 'Ej. 15.3 (220 V · Y · 10+30j Ω)', params: { connection: 'Y', Vline: 220, f: 50, R: 10, X: 30, unbalancePct: 0 } },
  { key: 'deseq', label: 'Estrella desequilibrada (+50% fase 1)', params: { connection: 'Y', Vline: 400, f: 50, R: 12, X: 9, unbalancePct: 50 } },
];

export const ALT_POINTS = [
  { deg: 0, name: 'A', desc: 'El conductor se mueve paralelo a las líneas del campo magnético (de N hacia S): no corta ninguna línea, por eso la tensión es 0 V.' },
  { deg: 45, name: 'B', desc: 'A 45° corta líneas de forma inclinada: la tensión sube al 70,7% de su valor máximo (+230 V, igual al valor eficaz).' },
  { deg: 90, name: 'C', desc: 'Punto más alto (90°): el conductor corta perpendicularmente el máximo número de líneas → pico máximo positivo (+325 V).' },
  { deg: 135, name: 'D', desc: 'Bajando hacia la izquierda a 135°: ángulo de corte simétrico al punto B, por eso vuelve a valer +230 V.' },
  { deg: 180, name: 'E', desc: 'Medio ciclo completado (180°): vuelve a moverse paralelo al campo → 0 V, y la corriente invierte su sentido.' },
  { deg: 225, name: 'F', desc: 'El conductor baja en sentido contrario: la tensión es negativa (−230 V), la corriente fluye al revés.' },
  { deg: 270, name: 'G', desc: 'Punto más bajo (270°): corte perpendicular en sentido opuesto → pico máximo negativo (−325 V).' },
  { deg: 315, name: 'H', desc: 'Regresando hacia A (315°): la tensión vuelve a −230 V antes de cerrar el ciclo completo en 360° (20 ms a 50 Hz).' },
];

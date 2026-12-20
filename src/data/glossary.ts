export interface GlossaryRow {
  sym: string;
  desc: string;
  formula: string;
  unit: string;
}

export interface GlossarySection {
  title: string;
  colorVar: string;
  rows: GlossaryRow[];
}

export const GLOSSARY_SECTIONS: GlossarySection[] = [
  {
    title: 'Capítulo 12 — La Corriente Alterna',
    colorVar: 'var(--col-i)',
    rows: [
      { sym: 'v, i', desc: 'Valor instantáneo en un instante t.', formula: 'v = Vmáx · sen(ωt)', unit: 'V, A' },
      { sym: 'Vmáx, Imáx', desc: 'Cresta de la ola (lo que debe soportar el aislante).', formula: 'Vmáx = V · √2', unit: 'V, A' },
      { sym: 'V, I (RMS)', desc: 'Valor eficaz: calienta igual que CC y lo marca el multímetro.', formula: 'V = Vmáx / √2 ≈ 0,707·Vmáx', unit: 'V, A' },
      { sym: 'Vmed', desc: 'Valor medio en un ciclo (lectura de un voltímetro CC).', formula: '0 (mitad + anula mitad −)', unit: 'V, A' },
      { sym: 'T', desc: 'Período: tiempo que tarda una vuelta/ciclo completo.', formula: 'T = 1 / f', unit: 's (ms)' },
      { sym: 'f', desc: 'Frecuencia: ciclos por segundo (50 Hz Europa, 60 Hz América).', formula: 'f = 1 / T', unit: 'Hz' },
      { sym: 'ω', desc: 'Pulsación o velocidad angular de giro del fasor.', formula: 'ω = 2π·f = 2π / T', unit: 'rad/s' },
      { sym: 'XL', desc: 'Reactancia inductiva (crece al subir la frecuencia).', formula: 'XL = 2π·f·L', unit: 'Ω' },
      { sym: 'XC', desc: 'Reactancia capacitiva (baja al subir la frecuencia).', formula: 'XC = 1 / (2π·f·C)', unit: 'Ω' },
    ],
  },
  {
    title: 'Capítulo 13 — Circuitos Serie R-L-C, Potencia y Líneas',
    colorVar: 'var(--col-l)',
    rows: [
      { sym: 'Z', desc: 'Impedancia total combinando R, XL y XC.', formula: 'Z = √(R² + (XL − XC)²)', unit: 'Ω' },
      { sym: 'φ', desc: 'Desfase entre V e I (φ = φV − φI).', formula: 'tg φ = (XL − XC) / R', unit: '°' },
      { sym: 'P', desc: 'Potencia activa: trabajo útil o calor real.', formula: 'P = V·I·cos φ = R·I²', unit: 'W' },
      { sym: 'Q', desc: 'Potencia reactiva: intercambio de campo en bobinas/condensadores.', formula: 'Q = V·I·sen φ = X·I²', unit: 'VAR' },
      { sym: 'S', desc: 'Potencia aparente: total transportado por la línea.', formula: 'S = V·I = √(P² + Q²)', unit: 'VA' },
      { sym: 'cos φ (FP)', desc: 'Factor de potencia: aprovechamiento útil (ideal ≥ 0,95).', formula: 'cos φ = P / S = R / Z', unit: '—' },
      { sym: 'QC, C', desc: 'Banco de condensadores para mejorar el FP de φ a φ\'.', formula: 'QC = P(tg φ − tg φ\') ; C = QC/(2πfV²)', unit: 'VAR, μF' },
      { sym: 'ΔV, S (cable)', desc: 'Caída de tensión y sección mínima de línea monofásica.', formula: 'ΔV = RL·I·cos φ ; S = (ρ·2·L·I·cos φ)/ΔV', unit: 'V, mm²' },
    ],
  },
  {
    title: 'Capítulo 14 — Complejos, Paralelo y Resonancia',
    colorVar: 'var(--col-c)',
    rows: [
      { sym: 'j', desc: 'Operador de giro +90° antihorario (+j bobina, −j condensador).', formula: 'j = √−1 ; j·j = −1', unit: '—' },
      { sym: 'a + jb', desc: 'Forma algebraica/rectangular (para sumar y restar).', formula: 'm∠φ = m(cos φ + j·sen φ)', unit: 'Ω, V, A' },
      { sym: 'm ∠ φ', desc: 'Forma polar (para multiplicar y dividir).', formula: 'm = √(a²+b²) ; φ = arctg(b/a)', unit: 'Ω, V, A' },
      { sym: 'I*', desc: 'Conjugado de la corriente (se invierte el signo de j o φ).', formula: 'S = V · I* = P + jQ', unit: 'VA' },
      { sym: 'fr', desc: 'Frecuencia de resonancia (cuando XL = XC y se anulan).', formula: 'fr = 1 / (2π√(L·C))', unit: 'Hz' },
    ],
  },
  {
    title: 'Capítulo 15 — Sistemas Trifásicos (Estrella y Triángulo)',
    colorVar: 'var(--col-v)',
    rows: [
      { sym: 'Vc, Vs', desc: 'Tensión compuesta (entre fases) y simple (fase-neutro).', formula: 'Vc = √3 · Vs  (400 V ≈ √3·230 V)', unit: 'V' },
      { sym: 'Estrella (Y)', desc: 'Cada carga recibe Vs; la corriente de línea iguala la de fase.', formula: 'Vf = Vc/√3 ; IL = If ; IN = I1+I2+I3', unit: 'V, A' },
      { sym: 'Triángulo (Δ)', desc: 'Cada carga recibe Vc; consume 3× más que en Y con igual Z.', formula: 'Vf = Vc ; IL = √3 · If ; PΔ = 3·PY', unit: 'V, A, W' },
      { sym: 'P, Q, S (3~)', desc: 'Potencias totales de una carga trifásica equilibrada.', formula: 'P = √3·Vc·IL·cos φ ; S = √3·Vc·IL', unit: 'W, VAR, VA' },
    ],
  },
];

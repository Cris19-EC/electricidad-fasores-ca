import { Polar, SQRT2, fmt, fmtPol, fmtS, normDeg } from './complex';

export interface ParsedWaveResult {
  ok: boolean;
  raw: string;
  kind: 'I' | 'V';
  unit: 'A' | 'V' | 'mA' | 'mV';
  func: 'sen' | 'cos';
  peak: number;
  rms: number;
  vpp: number;
  freq: number;
  omega: number;
  periodSec: number;
  phaseDegSin: number;
  phaseDegCos: number;
  phasorSin: Polar;
  phasorCos: Polar;
  steps: string[];
  error?: string;
}

/**
 * Evalúa una expresión aritmética segura (sin eval ni Function) soportando:
 * números, coma/punto decimal, +, -, *, /, ^, paréntesis, sqrt(...), √x, pi, π.
 */
function evalSafeMath(expr: string): number {
  let s = expr
    .trim()
    .replace(/,/g, '.')
    .replace(/−|–/g, '-')
    .replace(/×|·|•/g, '*')
    .replace(/π/gi, 'pi')
    .replace(/\s+/g, '');

  // Convertir √número o √(expr) a sqrt(...)
  s = s.replace(/√\(([^()]+)\)/g, 'sqrt($1)');
  s = s.replace(/√(\d+(?:\.\d+)?)/g, 'sqrt($1)');
  // Insertar multiplicación implícita: 2pi -> 2*pi, 2sqrt -> 2*sqrt, )pi -> )*pi, pi2 -> pi*2
  s = s.replace(/(\d)(?=(?:pi|sqrt|\())/gi, '$1*');
  s = s.replace(/(\)|pi)(?=(?:\d|pi|sqrt|\())/gi, '$1*');

  // Tokenizar
  const tokens: string[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if ('+-*/^()'.includes(ch)) {
      tokens.push(ch);
      i++;
    } else if (s.slice(i, i + 4).toLowerCase() === 'sqrt') {
      tokens.push('sqrt');
      i += 4;
    } else if (s.slice(i, i + 2).toLowerCase() === 'pi') {
      tokens.push(String(Math.PI));
      i += 2;
    } else if (/\d|\./.test(ch)) {
      let num = '';
      while (i < s.length && /[\d.]/.test(s[i])) num += s[i++];
      if (num === '.' || Number.isNaN(Number(num))) throw new Error(`Número inválido: ${num}`);
      tokens.push(num);
    } else {
      throw new Error(`Símbolo no reconocido: "${ch}"`);
    }
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpr(): number {
    let val = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      val = op === '+' ? val + right : val - right;
    }
    return val;
  }

  function parseTerm(): number {
    let val = parsePower();
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const right = parsePower();
      if (op === '/' && Math.abs(right) < 1e-12) throw new Error('División por cero.');
      val = op === '*' ? val * right : val / right;
    }
    return val;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek() === '^') {
      consume();
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek() === '+') { consume(); return parseUnary(); }
    if (peek() === '-') { consume(); return -parseUnary(); }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const tok = peek();
    if (tok === undefined) throw new Error('Expresión incompleta.');
    if (tok === 'sqrt') {
      consume();
      if (peek() !== '(') throw new Error('Usa sqrt(...) con paréntesis.');
      consume();
      const inner = parseExpr();
      if (consume() !== ')') throw new Error('Falta cerrar paréntesis en sqrt.');
      if (inner < 0) throw new Error('Raíz cuadrada de número negativo.');
      return Math.sqrt(inner);
    }
    if (tok === '(') {
      consume();
      const val = parseExpr();
      if (consume() !== ')') throw new Error('Falta cerrar paréntesis.');
      return val;
    }
    const n = Number(consume());
    if (!Number.isFinite(n)) throw new Error(`Valor inválido: ${tok}`);
    return n;
  }

  const result = parseExpr();
  if (pos !== tokens.length) throw new Error(`Sobra texto al final: "${tokens.slice(pos).join('')}"`);
  if (!Number.isFinite(result)) throw new Error('El resultado no es un número finito.');
  return result;
}

function makeError(raw: string, error: string): ParsedWaveResult {
  return {
    ok: false,
    raw,
    kind: 'I',
    unit: 'A',
    func: 'sen',
    peak: 0,
    rms: 0,
    vpp: 0,
    freq: 0,
    omega: 0,
    periodSec: 0,
    phaseDegSin: 0,
    phaseDegCos: -90,
    phasorSin: { mag: 0, deg: 0 },
    phasorCos: { mag: 0, deg: -90 },
    steps: [],
    error,
  };
}

/**
 * Analizador universal y seguro de expresiones senoidales/cosenoidales.
 * Ejemplos soportados:
 *  - is = √2 sen(2π·1000t)
 *  - v(t) = 325*sen(314.16*t + 30°)
 *  - 230*sqrt(2)*sin(2*pi*50*t - 45)
 *  - 10*cos(2*pi*60*t)
 */
export function parseWaveEquation(input: string): ParsedWaveResult {
  const raw = input.trim();
  if (!raw) return makeError(raw, 'Escribe una ecuación, por ejemplo: is = √2·sen(2π·1000t)');

  try {
    let kind: 'I' | 'V' = 'I';
    let rhs = raw;
    const eqIdx = raw.indexOf('=');
    if (eqIdx >= 0) {
      const lhs = raw.slice(0, eqIdx).trim().toLowerCase();
      rhs = raw.slice(eqIdx + 1).trim();
      if (/^[ve]/.test(lhs)) kind = 'V';
      else if (/^i/.test(lhs)) kind = 'I';
    }

    // Detectar unidad final opcional (mA, mV, A, V)
    let unit: 'A' | 'V' | 'mA' | 'mV' = kind === 'V' ? 'V' : 'A';
    const unitMatch = rhs.match(/\s*(mA|mV|A|V)\s*$/i);
    if (unitMatch) {
      const u = unitMatch[1];
      if (u.toLowerCase() === 'ma') { unit = 'mA'; kind = 'I'; }
      else if (u.toLowerCase() === 'mv') { unit = 'mV'; kind = 'V'; }
      else if (u.toUpperCase() === 'V') { unit = 'V'; kind = 'V'; }
      else { unit = 'A'; kind = 'I'; }
      rhs = rhs.slice(0, rhs.length - unitMatch[0].length).trim();
    }

    // Detectar función trigonométrica (sen / sin / cos)
    const fnMatch = rhs.match(/\b(sen|sin|cos)\b/i);
    if (!fnMatch || fnMatch.index === undefined) {
      return makeError(raw, 'No se encontró "sen", "sin" ni "cos". Ejemplo: √2·sen(2π·1000t)');
    }
    const rawFn = fnMatch[1].toLowerCase();
    const func: 'sen' | 'cos' = rawFn === 'cos' ? 'cos' : 'sen';

    // Amplitud delante de sen/cos
    let ampExpr = rhs.slice(0, fnMatch.index).trim().replace(/[*·•×]\s*$/, '').trim();
    if (ampExpr === '' || ampExpr === '+') ampExpr = '1';
    if (ampExpr === '-') ampExpr = '-1';
    let peak = evalSafeMath(ampExpr);
    let signFlip = false;
    if (peak < 0) {
      peak = Math.abs(peak);
      signFlip = true;
    }
    if (peak <= 0) return makeError(raw, 'La amplitud debe ser mayor que cero.');

    // Argumento dentro de sen(...) o directo como "sen 2π1000t"
    let arg = rhs.slice(fnMatch.index + fnMatch[0].length).trim();
    if (arg.startsWith('(')) {
      let depth = 0;
      let closeIdx = -1;
      for (let i = 0; i < arg.length; i++) {
        if (arg[i] === '(') depth++;
        else if (arg[i] === ')') {
          depth--;
          if (depth === 0) { closeIdx = i; break; }
        }
      }
      if (closeIdx === -1) return makeError(raw, 'Falta cerrar un paréntesis ")" en el argumento del seno/coseno.');
      arg = arg.slice(1, closeIdx).trim();
    }

    // Localizar la variable temporal 't'
    const tMatch = arg.match(/([a-zA-Z]?)\bt\b|(\d|π|pi)\s*t\b|t(?=$|\s|[+\-−°])/i);
    const idxT = tMatch && tMatch.index !== undefined
      ? arg.toLowerCase().indexOf('t', tMatch.index)
      : arg.toLowerCase().indexOf('t');

    if (idxT === -1) {
      return makeError(raw, 'Falta la variable de tiempo "t" dentro de la función trigonométrica.');
    }

    let omegaExpr = arg.slice(0, idxT).trim().replace(/[*·•×]\s*$/, '').trim();
    if (!omegaExpr) omegaExpr = '1';
    const omega = Math.abs(evalSafeMath(omegaExpr));
    if (omega <= 0) return makeError(raw, 'La frecuencia angular ω debe ser positiva.');

    // Fase opcional después de 't'
    let phaseStr = arg.slice(idxT + 1).trim();
    let phaseDegRaw = 0;
    if (phaseStr) {
      const hasDeg = phaseStr.includes('°') || /deg/i.test(phaseStr);
      const hasRad = /rad|π|pi/i.test(phaseStr) && !hasDeg;
      phaseStr = phaseStr.replace(/°|deg|rad/gi, '').trim();
      const val = evalSafeMath(phaseStr);
      phaseDegRaw = hasRad ? (val * 180) / Math.PI : val;
    }

    if (signFlip) phaseDegRaw += 180;
    const phaseDegSin = normDeg(func === 'cos' ? phaseDegRaw + 90 : phaseDegRaw);
    const phaseDegCos = normDeg(phaseDegSin - 90);

    const rms = peak / SQRT2;
    const vpp = peak * 2;
    const freq = omega / (2 * Math.PI);
    const periodSec = 1 / freq;

    const steps: string[] = [
      `Amplitud (valor máximo): ${kind === 'V' ? 'V' : 'I'}máx = ${fmt(peak, peak < 10 ? 3 : 2)} ${unit} (pico a pico = ${fmt(vpp, peak < 10 ? 3 : 2)} ${unit}).`,
      `Valor eficaz (RMS): ${fmt(peak, peak < 10 ? 3 : 2)} / √2 = ${fmt(rms, rms < 10 ? 2 : 1)} ${unit}.`,
      `Frecuencia angular: ω = ${fmt(omega, 2)} rad/s → f = ω / (2π) = ${fmt(freq, freq < 10 ? 2 : 1)} Hz → T = 1/f = ${periodSec >= 1 ? fmt(periodSec, 3) + ' s' : periodSec >= 1e-3 ? fmt(periodSec * 1000, 2) + ' ms' : fmt(periodSec * 1e6, 1) + ' μs'}.`,
    ];

    if (func === 'cos') {
      steps.push(`Equivalencia coseno → seno: cos(x) = sen(x + 90°), por eso la fase en referencia seno es ${fmtS(phaseDegSin, 1)}°.`);
    } else {
      steps.push(`Fase inicial en referencia seno: φ = ${fmtS(phaseDegSin, 1)}° (en referencia coseno: ${fmtS(phaseDegCos, 1)}°).`);
    }
    if (signFlip) {
      steps.push('El signo negativo delantero se absorbió sumando 180° a la fase.');
    }

    return {
      ok: true,
      raw,
      kind,
      unit,
      func,
      peak,
      rms,
      vpp,
      freq,
      omega,
      periodSec,
      phaseDegSin,
      phaseDegCos,
      phasorSin: { mag: rms, deg: phaseDegSin },
      phasorCos: { mag: rms, deg: phaseDegCos },
      steps,
    };
  } catch (err) {
    return makeError(raw, err instanceof Error ? err.message : 'No se pudo interpretar la ecuación.');
  }
}

export function formatParsedSummary(res: ParsedWaveResult): string {
  if (!res.ok) return res.error ?? 'Ecuación inválida';
  return `${res.kind === 'V' ? 'V' : 'I'} = ${fmtPol(res.phasorSin, 2, res.unit)} · f = ${fmt(res.freq, 1)} Hz`;
}

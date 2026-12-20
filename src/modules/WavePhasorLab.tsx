import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Sparkles } from 'lucide-react';
import { ONDA_PRESETS } from '../data/presets';
import { RAD, fmt, fmtPol, fmtRect, fmtS, fmtTimeAxis, fromPolar, normDeg } from '../engine/complex';
import { ParsedWaveResult, parseWaveEquation } from '../engine/waveParser';
import { drawArrow, drawTag, readThemeColors, setupHiDPICanvas } from '../components/canvasUtils';

type FocusKey = 'rms' | 'peak' | 'omega' | 'phase' | 'real' | 'imag' | 'spin';

interface WavePhasorLabProps {
  dark: boolean;
  playing: boolean;
  onTogglePlay: () => void;
  presetKey?: string;
  onCompleteMission: (id: string) => void;
}

export function WavePhasorLab({
  dark,
  playing,
  onTogglePlay,
  presetKey,
  onCompleteMission,
}: WavePhasorLabProps) {
  const cvPhasorRef = useRef<HTMLCanvasElement | null>(null);
  const cvWaveRef = useRef<HTMLCanvasElement | null>(null);

  const [kind, setKind] = useState<'I' | 'V'>('I');
  const [rms, setRms] = useState(1);
  const [f, setF] = useState(1000);
  const [theta, setTheta] = useState(0);
  const [focus, setFocus] = useState<FocusKey>('rms');
  const [showPeak, setShowPeak] = useState(true);
  const [showSin2, setShowSin2] = useState(true);
  const [altMode, setAltMode] = useState(false);
  const [activePreset, setActivePreset] = useState<string>('imagen');

  // Analizador universal de ecuaciones
  const [exprInput, setExprInput] = useState('is = √2·sen(2π·1000t) A');
  const [parsed, setParsed] = useState<ParsedWaveResult>(() => parseWaveEquation('is = √2·sen(2π·1000t) A'));

  const wtRef = useRef(0);
  const dragRef = useRef(false);
  const stateRef = useRef({ kind, rms, f, theta, focus, showPeak, showSin2, altMode, playing });

  useEffect(() => {
    stateRef.current = { kind, rms, f, theta, focus, showPeak, showSin2, altMode, playing };
  }, [kind, rms, f, theta, focus, showPeak, showSin2, altMode, playing]);

  const applyPreset = (key: string) => {
    const p = ONDA_PRESETS.find((x) => x.key === key);
    if (!p) return;
    setActivePreset(key);
    setKind(p.kind);
    setRms(p.rms);
    setF(p.f);
    setTheta(p.theta);
    setExprInput(p.expr);
    setParsed(parseWaveEquation(p.expr));
    wtRef.current = 0;
  };

  useEffect(() => {
    if (presetKey) applyPreset(presetKey);
  }, [presetKey]);

  const handleAnalyze = (customExpr?: string) => {
    const text = customExpr ?? exprInput;
    if (customExpr !== undefined) setExprInput(customExpr);
    const res = parseWaveEquation(text);
    setParsed(res);
    if (res.ok) {
      setKind(res.kind);
      setRms(Number(res.rms.toFixed(3)));
      setF(Number(res.freq.toFixed(2)));
      setTheta(Number(res.phaseDegSin.toFixed(2)));
      setActivePreset('');
      wtRef.current = 0;
      onCompleteMission('parser');
    }
  };

  useEffect(() => {
    let raf = 0;
    let last = 0;

    const drawPhasor = () => {
      const prep = setupHiDPICanvas(cvPhasorRef.current);
      if (!prep) return;
      const { ctx, w, h } = prep;
      const c = readThemeColors();
      const o = stateRef.current;
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.48;
      const cy = h * 0.50;
      const rPeak = Math.min(w * 0.35, h * 0.33);
      const rRms = rPeak / Math.SQRT2;
      const sigCol = o.kind === 'I' ? c.i : c.v;

      if (o.altMode) {
        const pw = rPeak * 1.45;
        const ph = 20;
        ctx.save();
        ctx.fillStyle = c.soft;
        ctx.strokeStyle = c.axis;
        ctx.lineWidth = 1.2;
        ctx.fillRect(cx - pw / 2, cy - rPeak - ph - 6, pw, ph);
        ctx.strokeRect(cx - pw / 2, cy - rPeak - ph - 6, pw, ph);
        ctx.fillRect(cx - pw / 2, cy + rPeak + 6, pw, ph);
        ctx.strokeRect(cx - pw / 2, cy + rPeak + 6, pw, ph);
        ctx.fillStyle = c.ink2;
        ctx.font = '800 11px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('N', cx, cy - rPeak - ph / 2 - 6);
        ctx.fillText('S', cx, cy + rPeak + ph / 2 + 6);
        ctx.strokeStyle = c.grid;
        ctx.setLineDash([3, 4]);
        for (let k = -2; k <= 2; k++) {
          const lx = cx + k * pw * 0.2;
          ctx.beginPath();
          ctx.moveTo(lx, cy - rPeak - 6);
          ctx.lineTo(lx, cy + rPeak + 6);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (o.showPeak) {
        ctx.save();
        ctx.strokeStyle = o.focus === 'peak' ? c.l : c.grid;
        ctx.lineWidth = o.focus === 'peak' ? 2 : 1.2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(cx, cy, rPeak, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.strokeStyle = o.focus === 'rms' ? sigCol : c.axis;
      ctx.globalAlpha = o.focus === 'rms' ? 0.65 : 0.3;
      ctx.lineWidth = o.focus === 'rms' ? 2 : 1.1;
      ctx.beginPath();
      ctx.arc(cx, cy, rRms, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(16, cy);
      ctx.lineTo(w - 16, cy);
      ctx.moveTo(cx, 16);
      ctx.lineTo(cx, h - 16);
      ctx.stroke();

      if (!o.altMode) {
        ctx.fillStyle = c.muted;
        ctx.font = '600 11px "Segoe UI", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('+Re', w - 16, cy - 7);
        ctx.textAlign = 'left';
        ctx.fillText('+j', cx + 7, 24);
      }

      const ang = o.theta * RAD + wtRef.current;
      const rx = cx + rRms * Math.cos(ang);
      const ry = cy - rRms * Math.sin(ang);
      const px = cx + rPeak * Math.cos(ang);
      const py = cy - rPeak * Math.sin(ang);

      ctx.save();
      ctx.strokeStyle = c.c;
      ctx.lineWidth = o.focus === 'real' ? 3.2 : 1.6;
      ctx.globalAlpha = o.focus === 'real' ? 1 : 0.52;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(rx, cy);
      ctx.stroke();
      ctx.lineWidth = o.focus === 'imag' ? 3.2 : 1.6;
      ctx.globalAlpha = o.focus === 'imag' ? 1 : 0.52;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(rx, cy);
      ctx.lineTo(rx, ry);
      ctx.stroke();
      ctx.restore();

      const degNow = normDeg((ang * 180) / Math.PI);
      if (Math.abs(degNow) > 3) {
        const arcR = Math.max(16, rRms * 0.38);
        const radNow = degNow * RAD;
        ctx.save();
        ctx.strokeStyle = c.c;
        ctx.lineWidth = o.focus === 'phase' ? 2.8 : 1.7;
        ctx.beginPath();
        ctx.arc(cx, cy, arcR, 0, -radNow, radNow > 0);
        ctx.stroke();
        ctx.restore();
      }

      if (o.showPeak) {
        drawArrow(ctx, rx, ry, px, py, c.l, o.focus === 'peak' ? 2.6 : 1.6, true);
        ctx.save();
        ctx.strokeStyle = sigCol;
        ctx.globalAlpha = 0.4;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(w, py);
        ctx.stroke();
        ctx.restore();
      }

      drawArrow(ctx, cx, cy, rx, ry, sigCol, 3.6);
      ctx.save();
      ctx.fillStyle = c.card;
      ctx.strokeStyle = sigCol;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(rx, ry, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      drawTag(ctx, `φ = ${fmtS(o.theta, 1)}°`, 58, h - 18, c.c, c.card, w, h);
      ctx.fillStyle = c.ink;
      ctx.beginPath();
      ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawWave = () => {
      const prep = setupHiDPICanvas(cvWaveRef.current);
      if (!prep) return;
      const { ctx, w, h } = prep;
      const c = readThemeColors();
      const o = stateRef.current;
      ctx.clearRect(0, 0, w, h);

      const padL = 34;
      const padR = 18;
      const plotW = w - padL - padR;
      if (plotW < 40) return;

      const cy = h * 0.47;
      const ampPeak = h * 0.33;
      const ampRms = ampPeak / Math.SQRT2;
      const totalRad = Math.PI * 3.0;
      const Tsec = 1 / Math.max(1e-6, o.f);
      const sigCol = o.kind === 'I' ? c.i : c.v;
      const phi = o.theta * RAD + wtRef.current;

      ctx.strokeStyle = c.grid;
      ctx.lineWidth = 1;
      for (let k = 0; k <= 6; k++) {
        const x = padL + (k / 6) * plotW;
        ctx.beginPath();
        ctx.moveTo(x, 18);
        ctx.lineTo(x, h - 38);
        ctx.stroke();
        ctx.fillStyle = c.muted;
        ctx.font = '600 10px "Cascadia Code", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${k * 90}°`, x, h - 22);
        ctx.fillText(fmtTimeAxis((k / 4) * Tsec), x, h - 9);
      }

      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(padL, cy);
      ctx.lineTo(w - padR, cy);
      ctx.moveTo(padL, 16);
      ctx.lineTo(padL, h - 36);
      ctx.stroke();

      if (o.showSin2) {
        ctx.save();
        ctx.fillStyle = c.l;
        ctx.globalAlpha = 0.14;
        ctx.beginPath();
        ctx.moveTo(padL, cy);
        for (let x = 0; x <= plotW; x += 2) {
          const rad = (x / plotW) * totalRad;
          const s = Math.sin(rad + phi);
          ctx.lineTo(padL + x, cy - ampPeak * s * s);
        }
        ctx.lineTo(padL + plotW, cy);
        ctx.closePath();
        ctx.fill();

        ctx.globalAlpha = 0.72;
        ctx.strokeStyle = c.l;
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(padL, cy - ampPeak * 0.5);
        ctx.lineTo(w - padR, cy - ampPeak * 0.5);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = c.axis;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(padL, cy - ampPeak);
      ctx.lineTo(w - padR, cy - ampPeak);
      ctx.stroke();
      ctx.strokeStyle = sigCol;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = o.focus === 'rms' ? 2.3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(padL, cy - ampRms);
      ctx.lineTo(w - padR, cy - ampRms);
      ctx.stroke();
      ctx.restore();

      drawTag(ctx, `Máx ${fmt(o.rms * Math.SQRT2, o.rms < 10 ? 2 : 1)}`, w - padR - 48, cy - ampPeak - 10, c.muted, c.card, w, h);
      drawTag(ctx, `RMS ${fmt(o.rms, o.rms < 10 ? 2 : 1)}`, w - padR - 48, cy - ampRms - 10, sigCol, c.card, w, h);

      if (Math.abs(o.theta) > 1) {
        ctx.save();
        ctx.strokeStyle = c.axis;
        ctx.globalAlpha = 0.45;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let x = 0; x <= plotW; x += 2) {
          const rad = (x / plotW) * totalRad;
          const y = cy - ampPeak * Math.sin(rad + wtRef.current);
          if (x === 0) ctx.moveTo(padL + x, y);
          else ctx.lineTo(padL + x, y);
        }
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.strokeStyle = sigCol;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= plotW; x += 2) {
        const rad = (x / plotW) * totalRad;
        const y = cy - ampPeak * Math.sin(rad + phi);
        if (x === 0) ctx.moveTo(padL + x, y);
        else ctx.lineTo(padL + x, y);
      }
      ctx.stroke();
      ctx.restore();

      const y0 = cy - ampPeak * Math.sin(phi);
      ctx.save();
      ctx.strokeStyle = sigCol;
      ctx.globalAlpha = 0.45;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(0, y0);
      ctx.lineTo(padL, y0);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = sigCol;
      ctx.beginPath();
      ctx.arc(padL, y0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const tick = (ts: number) => {
      if (!last) last = ts;
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      if (stateRef.current.playing) {
        wtRef.current = (wtRef.current + dt * 1.1) % (Math.PI * 2);
      }
      drawPhasor();
      drawWave();
      raf = requestAnimationFrame(tick);
    };

    const onResize = () => {
      drawPhasor();
      drawWave();
    };
    window.addEventListener('resize', onResize);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [dark]);

  const updateThetaFromPointer = (clientX: number, clientY: number) => {
    const cv = cvPhasorRef.current;
    if (!cv) return;
    const rect = cv.getBoundingClientRect();
    const dx = clientX - rect.left - rect.width * 0.48;
    const dy = rect.height * 0.50 - (clientY - rect.top);
    const deg = Math.round(normDeg((Math.atan2(dy, dx) * 180) / Math.PI));
    wtRef.current = 0;
    if (playing) onTogglePlay();
    setTheta(deg);
    setFocus('phase');
  };

  const u = kind === 'I' ? 'A' : 'V';
  const S = kind === 'I' ? 'I' : 'V';
  const peak = rms * Math.SQRT2;
  const omega = 2 * Math.PI * f;
  const tMs = 1000 / Math.max(1e-6, f);
  const rect = fromPolar(rms, theta);
  const rmsLabel = Math.abs(rms - 1) < 1e-4 ? '' : fmt(rms, rms % 1 === 0 ? 0 : 1);

  const docs: Record<FocusKey, { title: string; formula: string; desc: string; why: string }> = {
    rms: {
      title: `Valor Eficaz / RMS (${S} = ${fmt(rms, rms < 10 ? 2 : 1)} ${u})`,
      formula: `${S} = ${S}máx / √2 ≈ 0,707·${S}máx`,
      desc: 'Es el valor que marca un multímetro CA y el módulo real usado en fasores y en P = V·I·cos φ.',
      why: 'La potencia instantánea en una resistencia es proporcional a sen²(ωt), cuyo promedio en un ciclo es ½. Al sacar raíz cuadrada sale √½ = 1/√2.',
    },
    peak: {
      title: `Valor Máximo / Pico (${S}máx = ${fmt(peak, peak < 10 ? 3 : 2)} ${u})`,
      formula: `${S}máx = ${S} · √2`,
      desc: 'Es el coeficiente delante del seno. En √2·sen(2π·1000t) se pone √2 a propósito para que el RMS sea 1 A exacto.',
      why: 'Es vital para dimensionar aislantes (Cap. 12.3.2), pero nunca lo uses directo en P = V·I·cos φ.',
    },
    omega: {
      title: `Frecuencia (${fmt(f, 1)} Hz) y Pulsación ω (${fmt(omega, 1)} rad/s)`,
      formula: 'ω = 2π·f  |  T = 1/f',
      desc: 'f cuenta cuántas vueltas completas da el fasor cada segundo.',
      why: 'Fija las reactancias del circuito: XL = 2πfL y XC = 1/(2πfC).',
    },
    phase: {
      title: `Fase inicial (φ = ${fmtS(theta, 1)}°)`,
      formula: `${S} ∠ φ  ↔  ${S}√2·sen(ωt + φ)`,
      desc: 'Ángulo de partida en t = 0. Positivo adelanta (antihorario); negativo retrasa.',
      why: 'Con φ > 0 la onda se corre a la izquierda (llega antes). Con φ < 0 se corre a la derecha.',
    },
    real: {
      title: `Parte Real (a = ${fmt(rect.re, 2)} ${u})`,
      formula: 'a = M·cos(φ)',
      desc: 'Proyección horizontal sobre el eje +Re para sumar vectores sin caer en errores escalares.',
      why: 'En Z = R + jX representa la resistencia R (la única que consume vatios).',
    },
    imag: {
      title: `Parte Imaginaria (bj = ${fmtS(rect.im, 2)}j ${u})`,
      formula: 'b = M·sen(φ)',
      desc: 'Proyección vertical. El operador j gira un vector exactamente +90° (Cap. 14.3.1).',
      why: 'Bobina = +j (V adelanta 90° a I); condensador = −j (V retrasa 90°).',
    },
    spin: {
      title: 'Giro antihorario (+ω)',
      formula: `y(t) = ${S}máx·sen(ωt + φ)`,
      desc: 'Al avanzar el tiempo, el ángulo crece y la flecha gira en sentido antihorario dibujando la senoide.',
      why: 'Desde el eje +Re, la flecha más girada en sentido antihorario cruza antes (adelanta).',
    },
  };

  return (
    <div className="space-y-5">
      {/* Analizador universal de ecuaciones */}
      <div className="surface space-y-3 border-l-4" style={{ borderLeftColor: 'var(--col-i)' }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[var(--col-i)]" />
              Analizador Universal de Ecuaciones (sin eval)
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Escribe o pega cualquier expresión de examen y obtén todos los parámetros explicados paso a paso
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              'is = √2·sen(2π·1000t) A',
              'v(t) = 325*sen(314,16*t + 30°) V',
              'i(t) = 10*cos(2*pi*60*t) A',
            ].map((ex) => (
              <button
                key={ex}
                type="button"
                className="chip text-[11px] py-1 px-2"
                onClick={() => handleAnalyze(ex)}
              >
                {ex}
              </button>
            ))}
          </div>
        </div>

        <form
          className="flex flex-col sm:flex-row gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            handleAnalyze();
          }}
        >
          <input
            type="text"
            value={exprInput}
            onChange={(e) => setExprInput(e.target.value)}
            placeholder="Ej: v(t) = 230*sqrt(2)*sen(2*pi*50*t - 45°) V"
            className="num-field mono flex-1 text-sm py-2 px-3"
          />
          <button type="submit" className="btn-primary justify-center">
            Analizar y graficar
          </button>
        </form>

        {parsed.ok ? (
          <div className="surface-soft grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
            <div className="md:col-span-5 space-y-1 mono">
              <div><strong>Pico:</strong> {fmt(parsed.peak, 3)} {parsed.unit} · <strong>PP:</strong> {fmt(parsed.vpp, 3)} {parsed.unit}</div>
              <div><strong>Eficaz (RMS):</strong> <span className="text-[var(--col-c)] font-bold">{fmt(parsed.rms, 3)} {parsed.unit}</span></div>
              <div><strong>f =</strong> {fmt(parsed.freq, 2)} Hz · <strong>ω =</strong> {fmt(parsed.omega, 2)} rad/s</div>
              <div><strong>Fasor (ref. sen):</strong> {fmtPol(parsed.phasorSin, 2, parsed.unit)}</div>
              <div><strong>Fasor (ref. cos):</strong> {fmtPol(parsed.phasorCos, 2, parsed.unit)}</div>
            </div>
            <ul className="md:col-span-7 space-y-1 text-[var(--ink-2)] list-disc pl-4">
              {parsed.steps.map((st, idx) => (
                <li key={idx}>{st}</li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="warn-callout text-xs">{parsed.error}</div>
        )}
      </div>

      {/* Presets y reproducción */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {ONDA_PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              className={`chip text-[11.5px] py-1.5 ${activePreset === p.key ? 'selected' : ''}`}
              onClick={() => applyPreset(p.key)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="btn-primary" onClick={onTogglePlay}>
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{playing ? 'Pausar' : 'Reanudar'}</span>
          </button>
          <button
            type="button"
            className="chip py-1.5 text-xs"
            onClick={() => {
              wtRef.current = 0;
              if (playing) onTogglePlay();
            }}
          >
            Foto t = 0
          </button>
        </div>
      </div>

      {/* Ecuación interactiva */}
      <div className="surface space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Toca cualquier bloque de la ecuación para inspeccionar su significado
          </span>
          <div className="flex gap-1.5">
            <button type="button" className={`chip py-1 text-xs ${kind === 'I' ? 'selected' : ''}`} onClick={() => setKind('I')}>
              Corriente i(t)
            </button>
            <button type="button" className={`chip py-1 text-xs ${kind === 'V' ? 'selected' : ''}`} onClick={() => setKind('V')}>
              Voltaje v(t)
            </button>
          </div>
        </div>
        <div className="surface-soft text-center">
          <div className="tex text-xl sm:text-2xl flex flex-wrap items-baseline justify-center gap-1">
            <span className="tex-var font-bold" style={{ color: kind === 'I' ? 'var(--col-i)' : 'var(--col-v)' }}>
              {kind === 'I' ? 'i' : 'v'}<sub>s</sub>(t)
            </span>
            <span>=</span>
            <button
              type="button"
              onClick={() => setFocus('rms')}
              className={`eq-btn font-bold ${focus === 'rms' || focus === 'peak' ? 'eq-on' : ''}`}
              style={{ color: kind === 'I' ? 'var(--col-i)' : 'var(--col-v)' }}
            >
              {rmsLabel}
              <span className="tex-sqrt">
                √<span className="tex-sqrt-bar">2</span>
              </span>
            </button>
            <span>sen(</span>
            <button
              type="button"
              onClick={() => setFocus('omega')}
              className={`eq-btn font-bold ${focus === 'omega' ? 'eq-on' : ''}`}
              style={{ color: 'var(--col-l)' }}
            >
              2π · {fmt(f, f % 1 === 0 ? 0 : 1)}
            </button>
            <span className="tex-var">t</span>
            <button
              type="button"
              onClick={() => setFocus('phase')}
              className={`eq-btn font-bold ${focus === 'phase' ? 'eq-on' : ''}`}
              style={{ color: 'var(--col-c)' }}
            >
              {theta >= 0 ? '+ ' : '− '}
              {fmt(Math.abs(theta), theta % 1 === 0 ? 0 : 1)}°
            </button>
            <span>)</span>
          </div>
        </div>
      </div>

      {/* 4 Instrumentos Reales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="surface py-3 px-4">
          <div className="text-[10.5px] font-bold uppercase text-[var(--ink-muted)]">Multímetro CA (Eficaz)</div>
          <div className="mono text-lg font-extrabold text-[var(--col-c)]">{fmt(rms, rms < 10 ? 2 : 1)} {u}</div>
          <div className="text-[11px] text-[var(--ink-2)]">Vmáx / √2</div>
        </div>
        <div className="surface py-3 px-4">
          <div className="text-[10.5px] font-bold uppercase text-[var(--ink-muted)]">Multímetro CC (Medio)</div>
          <div className="mono text-lg font-extrabold text-[var(--ink-muted)]">0,00 {u}</div>
          <div className="text-[11px] text-[var(--ink-2)]">Mitad (+) anula la (−)</div>
        </div>
        <div className="surface py-3 px-4">
          <div className="text-[10.5px] font-bold uppercase text-[var(--ink-muted)]">Osciloscopio (Máximo)</div>
          <div className="mono text-lg font-extrabold text-[var(--col-i)]">±{fmt(peak, peak < 10 ? 3 : 1)} {u}</div>
          <div className="text-[11px] text-[var(--ink-2)]">Soporta el aislante</div>
        </div>
        <div className="surface py-3 px-4">
          <div className="text-[10.5px] font-bold uppercase text-[var(--ink-muted)]">Frecuencímetro</div>
          <div className="mono text-lg font-extrabold text-[var(--col-l)]">{fmt(f, f % 1 === 0 ? 0 : 1)} Hz</div>
          <div className="mono text-[11px] text-[var(--ink-2)]">
            T = {tMs >= 1 ? `${fmt(tMs, 2)} ms` : `${fmt(tMs * 1000, 1)} μs`}
          </div>
        </div>
      </div>

      {/* Lienzos gemelos */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 surface space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold">Vector giratorio (Fasor)</h2>
              <p className="text-[11px] text-[var(--ink-muted)]">Arrastra la punta para cambiar φ</p>
            </div>
            <div className="seg-group">
              <button type="button" className={`seg-btn ${!altMode ? 'active' : ''}`} onClick={() => setAltMode(false)}>
                Plano +Re/+j
              </button>
              <button type="button" className={`seg-btn ${altMode ? 'active' : ''}`} onClick={() => setAltMode(true)}>
                Polos N–S
              </button>
            </div>
          </div>

          <div className="canvas-box h-[310px] sm:h-[345px]">
            <canvas
              ref={cvPhasorRef}
              className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
              onPointerDown={(e) => {
                dragRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                updateThetaFromPointer(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (dragRef.current) updateThetaFromPointer(e.clientX, e.clientY);
              }}
              onPointerUp={() => { dragRef.current = false; }}
              onPointerCancel={() => { dragRef.current = false; }}
            />
          </div>

          <label className="flex items-center gap-2 text-xs cursor-pointer text-[var(--ink-2)]">
            <input type="checkbox" checked={showPeak} onChange={(e) => setShowPeak(e.target.checked)} />
            <span>Mostrar círculo Pico (×√2)</span>
          </label>
        </div>

        <div className="lg:col-span-7 surface space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold">Onda en el Tiempo y Nivel Eficaz</h2>
              <p className="text-[11px] text-[var(--ink-muted)]">Eje en grados y tiempo real (T = 1/f)</p>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer text-[var(--col-l)]">
              <input type="checkbox" checked={showSin2} onChange={(e) => setShowSin2(e.target.checked)} />
              <span>Ver potencia sen² (media = ½)</span>
            </label>
          </div>
          <div className="canvas-box h-[310px] sm:h-[345px]">
            <canvas ref={cvWaveRef} className="w-full h-full" />
          </div>
          <div className="text-[11.5px] text-[var(--ink-2)] flex flex-wrap justify-between gap-2">
            <span>Línea gris punteada: referencia 0°</span>
            <span className="text-[var(--col-l)]">Área ocre: sen²(ωt) ⇒ promedio ½ ⇒ √½ = 1/√2</span>
          </div>
        </div>
      </div>

      {/* Inspector + Sliders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 surface space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {([
              ['rms', 'Valor Eficaz'],
              ['peak', 'Pico y √2'],
              ['omega', 'f y ω'],
              ['phase', 'Fase φ'],
              ['real', 'Parte Real (a)'],
              ['imag', 'Parte Imag. (bj)'],
              ['spin', 'Giro +ω'],
            ] as [FocusKey, string][]).map(([k, lbl]) => (
              <button key={k} type="button" className={`chip py-1 text-[11.5px] ${focus === k ? 'selected' : ''}`} onClick={() => setFocus(k)}>
                {lbl}
              </button>
            ))}
          </div>
          <div className="surface-soft space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold">{docs[focus].title}</h3>
              <span className="tex text-xs font-bold px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border)]">
                {docs[focus].formula}
              </span>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed">{docs[focus].desc}</p>
            <p className="text-xs sm:text-sm text-[var(--ink-2)] pt-2 border-t border-[var(--border)] leading-relaxed">
              {docs[focus].why}
            </p>
          </div>
        </div>

        <div className="lg:col-span-5 surface space-y-3.5">
          <h3 className="text-sm font-extrabold">Ajuste manual</h3>
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-semibold">
              <span>Valor Eficaz (RMS)</span>
              <span className="mono">{fmt(rms, 2)} {u}</span>
            </div>
            <input type="range" min={1} max={250} step={0.5} value={Math.min(250, rms)} style={{ ['--thumb' as string]: 'var(--col-i)' }} onChange={(e) => { setRms(Number(e.target.value)); setActivePreset(''); }} />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-semibold">
              <span>Frecuencia f</span>
              <span className="mono">{fmt(f, 0)} Hz</span>
            </div>
            <input type="range" min={10} max={2000} step={10} value={Math.min(2000, f)} style={{ ['--thumb' as string]: 'var(--col-l)' }} onChange={(e) => { setF(Number(e.target.value)); setActivePreset(''); }} />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-semibold">
              <span>Fase inicial φ</span>
              <span className="mono">{fmtS(theta, 1)}°</span>
            </div>
            <input type="range" min={-180} max={180} step={1} value={theta} style={{ ['--thumb' as string]: 'var(--col-c)' }} onChange={(e) => { setTheta(Number(e.target.value)); setActivePreset(''); }} />
          </div>
          <div className="grid grid-cols-2 gap-2 mono text-xs">
            <div className="surface-soft p-2.5">
              <div className="text-[10px] font-sans font-bold uppercase text-[var(--ink-muted)]">Polar (RMS)</div>
              <div className="font-bold mt-0.5">{fmtPol({ mag: rms, deg: theta }, 2, u)}</div>
            </div>
            <div className="surface-soft p-2.5">
              <div className="text-[10px] font-sans font-bold uppercase text-[var(--ink-muted)]">Rectangular</div>
              <div className="font-bold mt-0.5 text-[var(--col-c)]">{fmtRect(rect, 2, u)}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { THREE_PHASE_PRESETS } from '../data/presets';
import { RAD, fmt, fmtPol, fmtS } from '../engine/complex';
import { ThreePhaseParams, calcThreePhase } from '../engine/threePhase';
import { drawArrow, drawTag, readThemeColors, setupHiDPICanvas } from '../components/canvasUtils';

interface ThreePhaseLabProps {
  dark: boolean;
  playing: boolean;
  onTogglePlay: () => void;
  presetKey?: string;
  onCompleteMission: (id: string) => void;
}

export function ThreePhaseLab({
  dark,
  playing,
  onTogglePlay,
  presetKey,
  onCompleteMission,
}: ThreePhaseLabProps) {
  const [params, setParams] = useState<ThreePhaseParams>(THREE_PHASE_PRESETS[0].params);
  const [activePreset, setActivePreset] = useState('red400Y');
  const cvPhasorRef = useRef<HTMLCanvasElement | null>(null);
  const cvWaveRef = useRef<HTMLCanvasElement | null>(null);
  const wtRef = useRef(0);

  const r = useMemo(() => calcThreePhase(params), [params]);
  const rRef = useRef(r);
  const pRef = useRef(params);
  const playRef = useRef(playing);

  useEffect(() => { rRef.current = r; }, [r]);
  useEffect(() => { pRef.current = params; }, [params]);
  useEffect(() => { playRef.current = playing; }, [playing]);

  const applyPreset = (key: string) => {
    const p = THREE_PHASE_PRESETS.find((x) => x.key === key);
    if (!p) return;
    setActivePreset(key);
    setParams(p.params);
    onCompleteMission('tri');
  };

  useEffect(() => {
    if (presetKey) applyPreset(presetKey);
  }, [presetKey]);

  const update = (patch: Partial<ThreePhaseParams>) => {
    setActivePreset('');
    setParams((prev) => ({ ...prev, ...patch }));
    onCompleteMission('tri');
  };

  useEffect(() => {
    let raf = 0;
    let last = 0;

    const drawPhasors = () => {
      const prep = setupHiDPICanvas(cvPhasorRef.current);
      if (!prep) return;
      const { ctx, w, h } = prep;
      const c = readThemeColors();
      const rr = rRef.current;
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const radV = Math.min(w, h) * 0.35;
      const maxI = Math.max(rr.I1p.mag, rr.I2p.mag, rr.I3p.mag, rr.INp.mag, 1);
      const radIScale = (radV * 0.78) / maxI;

      ctx.strokeStyle = c.grid;
      ctx.beginPath(); ctx.arc(cx, cy, radV, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = c.axis;
      ctx.beginPath(); ctx.moveTo(14, cy); ctx.lineTo(w - 14, cy); ctx.moveTo(cx, 14); ctx.lineTo(cx, h - 14); ctx.stroke();

      const cols = [c.i, c.l, c.c];
      const names = ['1', '2', '3'];
      const vAngs = [0, -120 * RAD, -240 * RAD];
      const iPols = [rr.I1p, rr.I2p, rr.I3p];

      vAngs.forEach((va, idx) => {
        const aV = va + wtRef.current;
        const vx = cx + radV * Math.cos(aV);
        const vy = cy - radV * Math.sin(aV);
        drawArrow(ctx, cx, cy, vx, vy, cols[idx], 2.2, true);
        drawTag(ctx, `V${names[idx]}`, cx + (radV + 16) * Math.cos(aV), cy - (radV + 16) * Math.sin(aV), cols[idx], c.card, w, h);

        const aI = iPols[idx].deg * RAD + wtRef.current;
        const ix = cx + iPols[idx].mag * radIScale * Math.cos(aI);
        const iy = cy - iPols[idx].mag * radIScale * Math.sin(aI);
        drawArrow(ctx, cx, cy, ix, iy, cols[idx], 3.2);
      });

      if (pRef.current.connection === 'Y' && rr.INp.mag > 0.1) {
        const aN = rr.INp.deg * RAD + wtRef.current;
        const nx = cx + rr.INp.mag * radIScale * Math.cos(aN);
        const ny = cy - rr.INp.mag * radIScale * Math.sin(aN);
        drawArrow(ctx, cx, cy, nx, ny, c.v, 3.6);
        drawTag(ctx, `IN=${fmt(rr.INp.mag, 1)}A`, nx, ny - 14, c.v, c.card, w, h);
      }

      ctx.fillStyle = c.ink;
      ctx.beginPath(); ctx.arc(cx, cy, 3.5, 0, Math.PI * 2); ctx.fill();
    };

    const drawWaves = () => {
      const prep = setupHiDPICanvas(cvWaveRef.current);
      if (!prep) return;
      const { ctx, w, h } = prep;
      const c = readThemeColors();
      ctx.clearRect(0, 0, w, h);

      const padL = 28, padR = 16;
      const pw = w - padL - padR;
      if (pw < 40) return;

      const cy = h * 0.5;
      const amp = h * 0.34;
      const totalRad = Math.PI * 2.5;

      ctx.strokeStyle = c.grid;
      for (let k = 0; k <= 5; k++) {
        const x = padL + (k / 5) * pw;
        ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x, h - 24); ctx.stroke();
      }
      ctx.strokeStyle = c.axis;
      ctx.beginPath(); ctx.moveTo(padL, cy); ctx.lineTo(w - padR, cy); ctx.stroke();

      const cols = [c.i, c.l, c.c];
      [0, -120 * RAD, -240 * RAD].forEach((shift, idx) => {
        ctx.strokeStyle = cols[idx];
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let x = 0; x <= pw; x += 2) {
          const rad = (x / pw) * totalRad + shift + wtRef.current;
          const y = cy - amp * Math.sin(rad);
          if (x === 0) ctx.moveTo(padL + x, y); else ctx.lineTo(padL + x, y);
        }
        ctx.stroke();
      });

      drawTag(ctx, 'L1 (0°)', padL + 44, 18, c.i, c.card, w, h);
      drawTag(ctx, 'L2 (−120°)', padL + 124, 18, c.l, c.card, w, h);
      drawTag(ctx, 'L3 (−240°)', padL + 216, 18, c.c, c.card, w, h);
    };

    const tick = (ts: number) => {
      if (!last) last = ts;
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      if (playRef.current) wtRef.current = (wtRef.current + dt * 1.0) % (Math.PI * 2);
      drawPhasors();
      drawWaves();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [dark]);

  return (
    <div className="space-y-5">
      <div className="book-callout">
        <strong className="block text-[11px] uppercase tracking-wider text-[var(--col-l)] mb-0.5">
          En palabras sencillas · Cap. 15 (Sistemas Trifásicos, págs. 150–155)
        </strong>
        Un sistema trifásico son tres ondas idénticas separadas exactamente <strong>120°</strong>. En una red <strong>400 V / 230 V</strong>, la tensión entre fases es <span className="mono">Vc = √3 · Vs</span>. Con la misma carga Z, conectarla en <strong>Triángulo (Δ)</strong> consume exactamente <strong>3 veces más potencia</strong> que en <strong>Estrella (Y)</strong>.
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {THREE_PHASE_PRESETS.map((p) => (
            <button key={p.key} type="button" className={`chip py-1.5 text-xs ${activePreset === p.key ? 'selected' : ''}`} onClick={() => applyPreset(p.key)}>
              {p.label}
            </button>
          ))}
        </div>
        <button type="button" className="btn-primary" onClick={onTogglePlay}>
          {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{playing ? 'Pausar' : 'Reanudar'}</span>
        </button>
      </div>

      {/* Lienzos */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 surface space-y-2">
          <h2 className="text-sm font-extrabold">Fasores L1, L2, L3 (120°)</h2>
          <p className="text-[11px] text-[var(--ink-muted)]">Discontinua: tensiones · Continua: corrientes · Carbón: neutro IN</p>
          <div className="canvas-box h-[310px]">
            <canvas ref={cvPhasorRef} className="w-full h-full" />
          </div>
        </div>

        <div className="lg:col-span-7 surface space-y-2">
          <h2 className="text-sm font-extrabold">Las 3 Ondas Senoidales (e1 + e2 + e3 = 0)</h2>
          <p className="text-[11px] text-[var(--ink-muted)]">En carga equilibrada las corrientes se compensan y por el neutro circula 0 A</p>
          <div className="canvas-box h-[310px]">
            <canvas ref={cvWaveRef} className="w-full h-full" />
          </div>
        </div>
      </div>

      {/* Esquema Estrella / Triángulo + Controles + Resultados */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 surface space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-extrabold">Conexión</h3>
            <div className="seg-group">
              <button type="button" className={`seg-btn ${params.connection === 'Y' ? 'active' : ''}`} onClick={() => update({ connection: 'Y' })}>
                Estrella (Y)
              </button>
              <button type="button" className={`seg-btn ${params.connection === 'D' ? 'active' : ''}`} onClick={() => update({ connection: 'D', unbalancePct: 0 })}>
                Triángulo (Δ)
              </button>
            </div>
          </div>

          <div className="bg-[var(--bg-canvas)] border border-[var(--border)] rounded-xl p-3 flex items-center justify-center">
            {params.connection === 'Y' ? (
              <svg viewBox="0 0 220 175" className="w-full max-w-[220px]">
                <line x1="110" y1="98" x2="110" y2="24" stroke="var(--col-i)" strokeWidth="2.8" />
                <line x1="110" y1="98" x2="42" y2="148" stroke="var(--col-l)" strokeWidth="2.8" />
                <line x1="110" y1="98" x2="178" y2="148" stroke="var(--col-c)" strokeWidth="2.8" />
                <rect x="98" y="42" width="24" height="36" rx="4" fill="var(--bg-card)" stroke="var(--col-i)" strokeWidth="2" />
                <circle cx="110" cy="98" r="7" fill="var(--ink)" />
                <text x="122" y="102" fontSize="11" fontWeight="800" fill="var(--ink)">N</text>
                <text x="110" y="16" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--col-i)">L1</text>
                <text x="28" y="154" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--col-l)">L2</text>
                <text x="192" y="154" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--col-c)">L3</text>
                <text x="110" y="168" textAnchor="middle" fontSize="10.5" fill="var(--ink-2)">Vf = Vc/√3 · IL = If</text>
              </svg>
            ) : (
              <svg viewBox="0 0 220 175" className="w-full max-w-[220px]">
                <line x1="110" y1="24" x2="42" y2="140" stroke="var(--col-i)" strokeWidth="2.8" />
                <line x1="42" y1="140" x2="178" y2="140" stroke="var(--col-l)" strokeWidth="2.8" />
                <line x1="178" y1="140" x2="110" y2="24" stroke="var(--col-c)" strokeWidth="2.8" />
                <text x="110" y="16" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--col-i)">L1</text>
                <text x="28" y="146" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--col-l)">L2</text>
                <text x="192" y="146" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--col-c)">L3</text>
                <text x="110" y="166" textAnchor="middle" fontSize="10.5" fill="var(--ink-2)">Vf = Vc · IL = √3 · If</text>
              </svg>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 surface space-y-3 text-xs">
          <h3 className="text-sm font-extrabold">Parámetros por fase</h3>
          <div>
            <div className="flex justify-between font-semibold mb-1"><span>Tensión de línea Vc</span><span className="mono">{params.Vline} V</span></div>
            <input type="range" min={127} max={480} step={1} value={params.Vline} onChange={(e) => update({ Vline: Number(e.target.value) })} />
            <div className="flex gap-1.5 mt-1.5">
              <button type="button" className="chip py-0.5 px-2 text-[11px]" onClick={() => update({ Vline: 220 })}>220 V</button>
              <button type="button" className="chip py-0.5 px-2 text-[11px]" onClick={() => update({ Vline: 400 })}>400 V</button>
            </div>
          </div>
          <div><div className="flex justify-between font-semibold mb-1"><span>Resistencia R (fase)</span><span className="mono">{params.R} Ω</span></div><input type="range" min={1} max={50} value={params.R} onChange={(e) => update({ R: Number(e.target.value) })} /></div>
          <div><div className="flex justify-between font-semibold mb-1 text-[var(--col-l)]"><span>Reactancia X (fase)</span><span className="mono">{fmtS(params.X, 0)} Ω</span></div><input type="range" min={-40} max={50} value={params.X} style={{ ['--thumb' as string]: 'var(--col-l)' }} onChange={(e) => update({ X: Number(e.target.value) })} /></div>
          {params.connection === 'Y' && (
            <div>
              <div className="flex justify-between font-semibold mb-1 text-[var(--col-i)]">
                <span>Desequilibrio fase 1</span>
                <span className="mono">+{params.unbalancePct}% |Z1|</span>
              </div>
              <input type="range" min={0} max={80} step={5} value={params.unbalancePct} style={{ ['--thumb' as string]: 'var(--col-i)' }} onChange={(e) => update({ unbalancePct: Number(e.target.value) })} />
            </div>
          )}
        </div>

        <div className="lg:col-span-4 surface space-y-2.5 mono text-xs">
          <h3 className="text-sm font-extrabold font-sans">Magnitudes calculadas</h3>
          <div className="surface-soft flex justify-between"><span className="font-sans text-[var(--ink-2)]">Tensión en cada bobina Vf</span><strong>{fmt(r.Vphase, 1)} V</strong></div>
          <div className="surface-soft flex justify-between"><span className="font-sans text-[var(--ink-2)]">Corriente de fase If</span><strong>{fmt(r.If_bal, 2)} A</strong></div>
          <div className="surface-soft flex justify-between"><span className="font-sans font-bold text-[var(--col-i)]">Corriente de línea IL</span><strong className="text-[var(--col-i)]">{fmt(r.IL_bal, 2)} A</strong></div>
          {params.connection === 'Y' && (
            <div className="surface-soft flex justify-between">
              <span className="font-sans text-[var(--ink-2)]">Corriente neutro IN</span>
              <strong className={r.INp.mag > 0.2 ? 'text-[var(--col-i)]' : 'text-[var(--col-c)]'}>
                {fmtPol(r.INp, 2, 'A')}
              </strong>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <div className="surface-soft p-2.5"><div className="text-[10px] font-sans uppercase text-[var(--col-c)]">Potencia P</div><strong className="text-[var(--col-c)]">{fmt(r.P_bal, 0)} W</strong></div>
            <div className="surface-soft p-2.5"><div className="text-[10px] font-sans uppercase text-[var(--col-l)]">Reactiva Q</div><strong className="text-[var(--col-l)]">{fmt(r.Q_bal, 0)} VAR</strong></div>
          </div>
          <div className="surface-soft text-[11px] font-sans text-[var(--ink-2)]">
            Si conectaras esta misma Z en <strong>{params.connection === 'Y' ? 'Triángulo (Δ)' : 'Estrella (Y)'}</strong>, la potencia sería{' '}
            <strong className="mono">{fmt(r.P_other, 0)} W</strong> ({params.connection === 'Y' ? '3× mayor' : '3× menor'}).
          </div>
        </div>
      </div>
    </div>
  );
}

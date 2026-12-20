import { useEffect, useMemo, useRef, useState } from 'react';
import { PARALLEL_PRESETS } from '../data/presets';
import { fmt, fmtPol, fmtRect, fmtS } from '../engine/complex';
import { ParallelParams, calcParallel } from '../engine/parallel';
import { drawArrow, drawTag, readThemeColors, setupHiDPICanvas } from '../components/canvasUtils';

interface ParallelComplexLabProps {
  dark: boolean;
  presetKey?: string;
  onCompleteMission: (id: string) => void;
}

export function ParallelComplexLab({ dark, presetKey, onCompleteMission }: ParallelComplexLabProps) {
  const [params, setParams] = useState<ParallelParams>(PARALLEL_PRESETS[0].params);
  const [activePreset, setActivePreset] = useState('fig141');
  const cvRef = useRef<HTMLCanvasElement | null>(null);

  const r = useMemo(() => calcParallel(params), [params]);

  const applyPreset = (key: string) => {
    const p = PARALLEL_PRESETS.find((x) => x.key === key);
    if (!p) return;
    setActivePreset(key);
    setParams(p.params);
    onCompleteMission('par');
  };

  useEffect(() => {
    if (presetKey) applyPreset(presetKey);
  }, [presetKey]);

  const update = (patch: Partial<ParallelParams>) => {
    setActivePreset('');
    setParams((prev) => ({ ...prev, ...patch }));
    onCompleteMission('par');
  };

  useEffect(() => {
    const draw = () => {
      const prep = setupHiDPICanvas(cvRef.current);
      if (!prep) return;
      const { ctx, w, h } = prep;
      const c = readThemeColors();
      ctx.clearRect(0, 0, w, h);

      const pts = [{ re: 0, im: 0 }, r.I1, r.I2, r.IT];
      let minX = 0, maxX = 0, minY = 0, maxY = 0;
      pts.forEach((pt) => {
        minX = Math.min(minX, pt.re); maxX = Math.max(maxX, pt.re);
        minY = Math.min(minY, pt.im); maxY = Math.max(maxY, pt.im);
      });
      const spanX = Math.max(1e-3, maxX - minX);
      const spanY = Math.max(1e-3, maxY - minY);
      const pad = 54;
      const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanY);
      const cx = pad + -minX * scale + (w - pad * 2 - spanX * scale) / 2;
      const cy = pad + maxY * scale + (h - pad * 2 - spanY * scale) / 2;
      const toX = (re: number) => cx + re * scale;
      const toY = (im: number) => cy - im * scale;

      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(14, cy); ctx.lineTo(w - 14, cy); ctx.moveTo(cx, 14); ctx.lineTo(cx, h - 14); ctx.stroke();

      const vLen = Math.min(w, h) * 0.24;
      const vRad = (params.thetaV * Math.PI) / 180;
      drawArrow(ctx, cx, cy, cx + vLen * Math.cos(vRad), cy - vLen * Math.sin(vRad), c.v, 1.8, true);
      drawTag(ctx, 'VT', cx + (vLen + 16) * Math.cos(vRad), cy - (vLen + 16) * Math.sin(vRad), c.v, c.card, w, h);

      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(toX(r.I1.re), toY(r.I1.im)); ctx.lineTo(toX(r.IT.re), toY(r.IT.im));
      ctx.moveTo(toX(r.I2.re), toY(r.I2.im)); ctx.lineTo(toX(r.IT.re), toY(r.IT.im));
      ctx.stroke();
      ctx.restore();

      drawArrow(ctx, cx, cy, toX(r.I1.re), toY(r.I1.im), c.l, 2.8);
      drawArrow(ctx, cx, cy, toX(r.I2.re), toY(r.I2.im), c.c, 2.8);
      drawArrow(ctx, cx, cy, toX(r.IT.re), toY(r.IT.im), c.i, 3.6);

      const tipTag = (vec: { re: number; im: number }, label: string, col: string) => {
        const ang = Math.atan2(vec.im, vec.re);
        drawTag(ctx, label, toX(vec.re) + 20 * Math.cos(ang), toY(vec.im) - 20 * Math.sin(ang), col, c.card, w, h);
      };
      tipTag(r.I1, 'I1', c.l);
      tipTag(r.I2, 'I2', c.c);
      tipTag(r.IT, 'IT', c.i);
      ctx.fillStyle = c.ink;
      ctx.beginPath(); ctx.arc(cx, cy, 3.5, 0, Math.PI * 2); ctx.fill();
    };

    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [r, params.thetaV, dark]);

  const dom1 = r.dominantMagBranch === 1;
  const domZ = dom1 ? r.Z1p.mag : r.Z2p.mag;
  const othZ = dom1 ? r.Z2p.mag : r.Z1p.mag;
  const domI = dom1 ? r.I1p.mag : r.I2p.mag;
  const domQ = dom1 ? r.reactiveQ1 : r.reactiveQ2;
  const othQ = dom1 ? r.reactiveQ2 : r.reactiveQ1;

  return (
    <div className="space-y-5">
      <div className="book-callout">
        <strong className="block text-[11px] uppercase tracking-wider text-[var(--col-l)] mb-0.5">
          En palabras sencillas · Caps. 14.1 y 14.3
        </strong>
        En paralelo ambas ramas reciben la misma tensión <strong>VT</strong>. Se <strong>divide en polar</strong> para hallar I1 e I2 y se <strong>suma en rectangular (a + jb)</strong> para obtener IT.
      </div>

      <div className="flex flex-wrap gap-1.5">
        {PARALLEL_PRESETS.map((p) => (
          <button
            key={p.key}
            type="button"
            className={`chip py-1.5 text-[11.5px] ${activePreset === p.key ? 'selected' : ''}`}
            onClick={() => applyPreset(p.key)}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-4">
          <div className="surface space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-sm font-extrabold">Esquema de las 2 Ramas en Paralelo</h2>
              <span
                className="mono text-[11px] font-bold px-2.5 py-1 rounded-lg text-white"
                style={{
                  background:
                    r.character === 'capacitive' ? 'var(--col-c)' : r.character === 'inductive' ? 'var(--col-l)' : 'var(--col-v)',
                }}
              >
                {r.character === 'capacitive'
                  ? `Capacitivo (I adelanta ${fmt(Math.abs(r.Zeqp.deg), 1)}°)`
                  : r.character === 'inductive'
                    ? `Inductivo (V adelanta ${fmt(Math.abs(r.Zeqp.deg), 1)}°)`
                    : 'Resistivo (En fase)'}
              </span>
            </div>
            <div className="bg-[var(--bg-canvas)] border border-[var(--border)] rounded-xl p-2 overflow-x-auto">
              <svg viewBox="0 0 600 180" className="w-full max-h-[190px] block">
                <path d="M80 150 V35 H490 V150 H80" fill="none" stroke="var(--col-v)" strokeWidth="2" />
                <circle cx="80" cy="92" r="22" fill="var(--bg-card)" stroke="var(--col-v)" strokeWidth="2.2" />
                <path d="M69 92 Q74.5 83 80 92 T91 92" fill="none" stroke="var(--col-i)" strokeWidth="2" />
                <text x="80" y="132" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--ink)">{fmt(r.Vp.mag, 1)} V</text>
                <circle cx="170" cy="35" r="16" fill="var(--bg-card)" stroke="var(--col-i)" strokeWidth="2" />
                <text x="170" y="39" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--col-i)">IT</text>
                <text x="170" y="14" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--col-i)">{fmt(r.ITp.mag, 2)} A</text>
                <line x1="310" y1="35" x2="310" y2="150" stroke="var(--col-l)" strokeWidth={dom1 ? 2.8 : 2} />
                <rect x="264" y="70" width="92" height="44" rx="8" fill={dom1 ? 'var(--soft-l)' : 'var(--bg-card)'} stroke={dom1 ? 'var(--col-i)' : 'var(--col-l)'} strokeWidth={dom1 ? 2.4 : 1.8} />
                <text x="310" y="88" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--col-l)">Z1 = {fmtRect(r.Z1, 0, 'Ω')}</text>
                <text x="310" y="104" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--ink-2)">|Z1| = {fmt(r.Z1p.mag, 1)} Ω</text>
                <text x="310" y="58" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--col-l)">I1 = {fmt(r.I1p.mag, 2)} A</text>
                <rect x="444" y="70" width="92" height="44" rx="8" fill={!dom1 ? 'var(--soft-c)' : 'var(--bg-card)'} stroke={!dom1 ? 'var(--col-i)' : 'var(--col-c)'} strokeWidth={!dom1 ? 2.4 : 1.8} />
                <text x="490" y="88" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--col-c)">Z2 = {fmtRect(r.Z2, 0, 'Ω')}</text>
                <text x="490" y="104" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--ink-2)">|Z2| = {fmt(r.Z2p.mag, 1)} Ω</text>
                <text x="490" y="58" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--col-c)">I2 = {fmt(r.I2p.mag, 2)} A</text>
              </svg>
            </div>
          </div>

          <div className="surface space-y-2.5">
            <h2 className="text-sm font-extrabold">Paralelogramo de Corrientes: IT = I1 + I2</h2>
            <div className="canvas-box h-[340px] sm:h-[380px]">
              <canvas ref={cvRef} className="w-full h-full" />
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="surface space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">Parámetros</h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div><div className="flex justify-between font-semibold mb-1 text-[var(--col-l)]"><span>R1</span><span className="mono">{params.R1} Ω</span></div><input type="range" min={1} max={50} value={params.R1} style={{ ['--thumb' as string]: 'var(--col-l)' }} onChange={(e) => update({ R1: Number(e.target.value) })} /></div>
              <div><div className="flex justify-between font-semibold mb-1 text-[var(--col-l)]"><span>X1 (+L/−C)</span><span className="mono">{fmtS(params.X1, 1)} Ω</span></div><input type="range" min={-50} max={50} step={0.5} value={params.X1} style={{ ['--thumb' as string]: 'var(--col-l)' }} onChange={(e) => update({ X1: Number(e.target.value) })} /></div>
              <div><div className="flex justify-between font-semibold mb-1 text-[var(--col-c)]"><span>R2</span><span className="mono">{params.R2} Ω</span></div><input type="range" min={1} max={50} value={params.R2} style={{ ['--thumb' as string]: 'var(--col-c)' }} onChange={(e) => update({ R2: Number(e.target.value) })} /></div>
              <div><div className="flex justify-between font-semibold mb-1 text-[var(--col-c)]"><span>X2 (+L/−C)</span><span className="mono">{fmtS(params.X2, 2)} Ω</span></div><input type="range" min={-50} max={50} step={0.01} value={params.X2} style={{ ['--thumb' as string]: 'var(--col-c)' }} onChange={(e) => update({ X2: Number(e.target.value) })} /></div>
              <div><div className="flex justify-between font-semibold mb-1"><span>VT (RMS)</span><span className="mono">{fmt(params.V, 1)} V</span></div><input type="range" min={10} max={400} step={0.01} value={params.V} style={{ ['--thumb' as string]: 'var(--col-v)' }} onChange={(e) => update({ V: Number(e.target.value) })} /></div>
              <div><div className="flex justify-between font-semibold mb-1"><span>Fase φV</span><span className="mono">{fmtS(params.thetaV, 1)}°</span></div><input type="range" min={-180} max={180} step={0.01} value={params.thetaV} style={{ ['--thumb' as string]: 'var(--col-arc)' }} onChange={(e) => update({ thetaV: Number(e.target.value) })} /></div>
            </div>
            <p className="text-xs text-[var(--ink-2)] leading-relaxed surface-soft">
              {r.dominantMatchesNet
                ? `Rama ${r.dominantMagBranch} tiene menor impedancia (${fmt(domZ, 1)} Ω < ${fmt(othZ, 1)} Ω), toma más corriente (${fmt(domI, 2)} A) y su parte reactiva domina el conjunto.`
                : `Ojo al matiz (Fig. 14.1): Rama ${r.dominantMagBranch} tiene menor |Z| (${fmt(domZ, 1)} Ω) y más corriente total (${fmt(domI, 2)} A), pero su componente reactiva (${fmtS(domQ, 2)} A) es menor en valor absoluto que la de Rama ${dom1 ? 2 : 1} (${fmtS(othQ, 2)} A). Por eso el conjunto resulta ${r.character === 'inductive' ? 'inductivo' : 'capacitivo'}.`}
            </p>
          </div>

          <div className="surface space-y-2.5 text-xs">
            <h3 className="text-sm font-extrabold">Resolución paso a paso con complejos (Cap. 14.3)</h3>
            <div className="surface-soft mono leading-relaxed">
              <div className="font-sans font-bold mb-0.5">1. Impedancias</div>
              <div className="text-[var(--col-l)]">Z1 = {fmtRect(r.Z1, 1, 'Ω')} = {fmtPol(r.Z1p, 2, 'Ω')}</div>
              <div className="text-[var(--col-c)]">Z2 = {fmtRect(r.Z2, 2, 'Ω')} = {fmtPol(r.Z2p, 2, 'Ω')}</div>
            </div>
            <div className="surface-soft mono leading-relaxed">
              <div className="font-sans font-bold mb-0.5">2. Corrientes de rama (dividir en polar)</div>
              <div className="text-[var(--col-l)]">I1 = VT/Z1 = {fmtPol(r.I1p, 2, 'A')} = {fmtRect(r.I1, 2, 'A')}</div>
              <div className="text-[var(--col-c)]">I2 = VT/Z2 = {fmtPol(r.I2p, 2, 'A')} = {fmtRect(r.I2, 2, 'A')}</div>
            </div>
            <div className="surface-soft mono leading-relaxed">
              <div className="font-sans font-bold mb-0.5">3. Suma algebraica IT = I1 + I2</div>
              <div>Re: ({fmt(r.I1.re, 2)}) + ({fmt(r.I2.re, 2)}) = <strong>{fmt(r.IT.re, 2)}</strong></div>
              <div>Im: ({fmt(r.I1.im, 2)}j) + ({fmt(r.I2.im, 2)}j) = <strong>{fmt(r.IT.im, 2)}j</strong></div>
              <div className="text-[var(--col-i)] font-bold mt-0.5">IT = {fmtRect(r.IT, 2, 'A')} = {fmtPol(r.ITp, 2, 'A')}</div>
              <div className="text-[11px] font-sans text-[var(--ink-muted)] mt-1 pt-1 border-t border-[var(--border)] flex justify-between">
                <span>Suma escalar errónea:</span>
                <span className="mono line-through">{fmt(r.scalarSum, 2)} A</span>
              </div>
            </div>
            <div className="surface-soft mono leading-relaxed">
              <div className="font-sans font-bold mb-0.5">4. Zeq y Potencia Compleja S = V·I* (Cap. 14.3.4)</div>
              <div>Zeq = {fmtRect(r.Zeq, 2, 'Ω')} ({fmtPol(r.Zeqp, 2)})</div>
              <div>IT* = {fmtPol({ mag: r.ITp.mag, deg: -r.ITp.deg }, 2, 'A')}</div>
              <div className="font-bold">ST = {fmt(r.ST.re, 0)} {r.ST.im >= 0 ? '+' : '−'} {fmt(Math.abs(r.ST.im), 0)}j VA</div>
              <div>
                <span className="text-[var(--col-c)]">P {fmt(r.ST.re, 0)} W</span> ·{' '}
                <span className="text-[var(--col-l)]">Q {fmt(r.ST.im, 0)} VAR</span> ·{' '}
                <span className="text-[var(--col-i)]">S {fmt(r.STp.mag, 0)} VA</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

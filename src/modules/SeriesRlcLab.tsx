import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Pause, Play } from 'lucide-react';
import { RLC_PRESETS } from '../data/presets';
import { TabId } from '../data/quiz';
import { RAD, fmt, fmtPol, fmtRect, fmtS } from '../engine/complex';
import { SeriesRLCParams, calcFrequencySweep, calcSeriesRLC } from '../engine/rlc';
import { drawArrow, drawTag, readThemeColors, setupHiDPICanvas } from '../components/canvasUtils';

interface SeriesRlcLabProps {
  dark: boolean;
  playing: boolean;
  onTogglePlay: () => void;
  presetKey?: string;
  onJumpTab: (tab: TabId) => void;
  onCompleteMission: (id: string) => void;
}

const DEFAULT_RLC: SeriesRLCParams = {
  mode: 'ohms',
  R: 20, XL: 10, XC: 20, V: 120, thetaV: 0,
  hasR: true, hasL: true, hasC: true,
  compF: 60, compR: 10, compL: 40, compC: 265, compV: 110,
};

export function SeriesRlcLab({
  dark,
  playing,
  onTogglePlay,
  presetKey,
  onJumpTab,
  onCompleteMission,
}: SeriesRlcLabProps) {
  const [params, setParams] = useState<SeriesRLCParams>(DEFAULT_RLC);
  const [activePreset, setActivePreset] = useState('RC');
  const [showCompV, setShowCompV] = useState(false);
  const [showInstP, setShowInstP] = useState(true);

  const cvPhasorRef = useRef<HTMLCanvasElement | null>(null);
  const cvWaveRef = useRef<HTMLCanvasElement | null>(null);
  const cvTriRef = useRef<HTMLCanvasElement | null>(null);
  const cvSweepRef = useRef<HTMLCanvasElement | null>(null);
  const wtRef = useRef(0);

  const res = useMemo(() => calcSeriesRLC(params), [params]);
  const sweep = useMemo(() => calcFrequencySweep(params, 100), [params]);

  const resRef = useRef(res);
  const playRef = useRef(playing);
  const optRef = useRef({ showCompV, showInstP });

  useEffect(() => { resRef.current = res; }, [res]);
  useEffect(() => { playRef.current = playing; }, [playing]);
  useEffect(() => { optRef.current = { showCompV, showInstP }; }, [showCompV, showInstP]);

  const applyPreset = (key: string) => {
    const p = RLC_PRESETS.find((x) => x.key === key);
    if (!p) return;
    setActivePreset(key);
    setParams((prev) => ({ ...prev, ...p.params }));
    if (key === 'EJ147' || key === 'RES') onCompleteMission('res');
  };

  useEffect(() => {
    if (presetKey) applyPreset(presetKey);
  }, [presetKey]);

  const update = (patch: Partial<SeriesRLCParams>) => {
    setActivePreset('');
    setParams((prev) => ({ ...prev, ...patch }));
  };

  useEffect(() => {
    let raf = 0;
    let last = 0;

    const drawPhasor = () => {
      const prep = setupHiDPICanvas(cvPhasorRef.current);
      if (!prep) return;
      const { ctx, w, h } = prep;
      const c = readThemeColors();
      const r = resRef.current;
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.min(w, h) * 0.36;
      const rV = maxR * (optRef.current.showCompV && r.overvoltage ? 0.42 : 0.92);
      const rI = Math.min(maxR * 0.72, rV * 0.78);

      ctx.strokeStyle = c.grid;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, rV, 0, Math.PI * 2); ctx.stroke();

      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(16, cy); ctx.lineTo(w - 16, cy);
      ctx.moveTo(cx, 16); ctx.lineTo(cx, h - 16);
      ctx.stroke();

      const aV = r.Vp.deg * RAD + wtRef.current;
      const aI = r.Ip.deg * RAD + wtRef.current;

      if (Math.abs(r.Zp.deg) > 1.5) {
        const arcR = Math.max(16, rI * 0.44);
        ctx.save();
        ctx.strokeStyle = c.l;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(cx, cy, arcR, -aV, -aI, r.Zp.deg < 0);
        ctx.stroke();
        ctx.restore();
      }

      if (optRef.current.showCompV) {
        const maxComp = Math.max(r.V, r.VR, r.VL, r.VC, 1);
        const sc = (maxR * 0.95) / maxComp;
        const vrX = cx + r.VR * sc * Math.cos(aI), vrY = cy - r.VR * sc * Math.sin(aI);
        const vlX = cx + r.VL * sc * Math.cos(aI + Math.PI / 2), vlY = cy - r.VL * sc * Math.sin(aI + Math.PI / 2);
        const vcX = cx + r.VC * sc * Math.cos(aI - Math.PI / 2), vcY = cy - r.VC * sc * Math.sin(aI - Math.PI / 2);
        if (r.VR > 0.5) { drawArrow(ctx, cx, cy, vrX, vrY, c.ink2, 2, true); drawTag(ctx, 'VR', vrX + 14 * Math.cos(aI), vrY - 14 * Math.sin(aI), c.ink2, c.card, w, h); }
        if (r.VL > 0.5) { drawArrow(ctx, cx, cy, vlX, vlY, c.l, 2.2, true); drawTag(ctx, 'VL', vlX + 14 * Math.cos(aI + Math.PI / 2), vlY - 14 * Math.sin(aI + Math.PI / 2), c.l, c.card, w, h); }
        if (r.VC > 0.5) { drawArrow(ctx, cx, cy, vcX, vcY, c.c, 2.2, true); drawTag(ctx, 'VC', vcX + 14 * Math.cos(aI - Math.PI / 2), vcY - 14 * Math.sin(aI - Math.PI / 2), c.c, c.card, w, h); }
      }

      const vx = cx + rV * Math.cos(aV), vy = cy - rV * Math.sin(aV);
      const ix = cx + rI * Math.cos(aI), iy = cy - rI * Math.sin(aI);
      drawArrow(ctx, cx, cy, vx, vy, c.v, 3.4);
      drawArrow(ctx, cx, cy, ix, iy, c.i, 3.4);
      drawTag(ctx, 'V', cx + (rV + 16) * Math.cos(aV), cy - (rV + 16) * Math.sin(aV), c.v, c.card, w, h);
      drawTag(ctx, 'I', cx + (rI + 16) * Math.cos(aI), cy - (rI + 16) * Math.sin(aI), c.i, c.card, w, h);
      ctx.fillStyle = c.ink;
      ctx.beginPath(); ctx.arc(cx, cy, 3.5, 0, Math.PI * 2); ctx.fill();
    };

    const drawWave = () => {
      const prep = setupHiDPICanvas(cvWaveRef.current);
      if (!prep) return;
      const { ctx, w, h } = prep;
      const c = readThemeColors();
      const r = resRef.current;
      ctx.clearRect(0, 0, w, h);

      const padL = 30, padR = 18;
      const plotW = w - padL - padR;
      if (plotW < 40) return;

      const cy = h * 0.5;
      const ampV = h * 0.34;
      const ampI = h * 0.24;
      const totalRad = Math.PI * 3.0;
      const phV = r.Vp.deg * RAD + wtRef.current;
      const phI = r.Ip.deg * RAD + wtRef.current;

      ctx.strokeStyle = c.grid;
      ctx.lineWidth = 1;
      for (let k = 0; k <= 6; k++) {
        const x = padL + (k / 6) * plotW;
        ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x, h - 26); ctx.stroke();
        ctx.fillStyle = c.muted;
        ctx.font = '600 10px "Cascadia Code", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${k * 90}°`, x, h - 10);
      }

      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(padL, cy); ctx.lineTo(w - padR, cy); ctx.moveTo(padL, 18); ctx.lineTo(padL, h - 24); ctx.stroke();

      if (optRef.current.showInstP) {
        const ampP = h * 0.3;
        for (let x = 0; x < plotW; x += 3) {
          const rad = (x / plotW) * totalRad;
          const pNorm = Math.sin(rad + phV) * Math.sin(rad + phI);
          ctx.fillStyle = pNorm >= 0 ? c.c : c.l;
          ctx.globalAlpha = 0.22;
          const barH = Math.abs(pNorm) * ampP;
          ctx.fillRect(padL + x, pNorm >= 0 ? cy - barH : cy, 3.2, barH);
        }
        ctx.globalAlpha = 1;
      }

      const plotSin = (amp: number, ph: number, col: string) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.7;
        ctx.beginPath();
        for (let x = 0; x <= plotW; x += 2) {
          const rad = (x / plotW) * totalRad;
          const y = cy - amp * Math.sin(rad + ph);
          if (x === 0) ctx.moveTo(padL + x, y); else ctx.lineTo(padL + x, y);
        }
        ctx.stroke();
      };
      plotSin(ampV, phV, c.v);
      plotSin(ampI, phI, c.i);

      let xPeakV = ((Math.PI / 2 - phV) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      if (xPeakV < 0.25) xPeakV += Math.PI * 2;
      const xPeakI = xPeakV + r.Zp.deg * RAD;
      if (xPeakV < totalRad - 0.3 && xPeakI > 0.1 && xPeakI < totalRad - 0.1 && Math.abs(r.Zp.deg) > 4) {
        const pxV = padL + (xPeakV / totalRad) * plotW;
        const pxI = padL + (xPeakI / totalRad) * plotW;
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = c.l;
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(pxV, cy - ampV); ctx.lineTo(pxV, 24); ctx.moveTo(pxI, cy - ampI); ctx.lineTo(pxI, 24); ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath(); ctx.moveTo(pxV, 24); ctx.lineTo(pxI, 24); ctx.stroke();
        drawTag(ctx, `φ ${fmt(Math.abs(r.Zp.deg), 1)}°`, (pxV + pxI) / 2, 18, c.l, c.card, w, h);
        ctx.restore();
      }
    };

    const tick = (ts: number) => {
      if (!last) last = ts;
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      if (playRef.current) wtRef.current = (wtRef.current + dt * 1.1) % (Math.PI * 2);
      drawPhasor();
      drawWave();
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [dark]);

  // 3 Triángulos Semejantes (Fig. 13.9)
  useEffect(() => {
    const draw = () => {
      const prep = setupHiDPICanvas(cvTriRef.current);
      if (!prep) return;
      const { ctx, w, h } = prep;
      const c = readThemeColors();
      ctx.clearRect(0, 0, w, h);

      const third = w / 3;
      const specs = [
        { title: '1. Impedancias (Ω)', base: `R=${fmt(res.R, 1)}`, vert: `X=${fmt(res.X, 1)}`, hyp: `Z=${fmt(res.Zp.mag, 1)}`, note: '' },
        { title: '2. Tensiones (V)', base: `VR=${fmt(res.VR, 0)}`, vert: `VX=${fmt(res.VL - res.VC, 0)}`, hyp: `V=${fmt(res.V, 0)}`, note: '× I →' },
        { title: '3. Potencias (W/VAR/VA)', base: `P=${fmt(res.P, 0)}`, vert: `Q=${fmt(res.Q, 0)}`, hyp: `S=${fmt(res.S, 0)}`, note: '× I² →' },
      ];
      const cosA = Math.abs(Math.cos(res.Zp.deg * RAD));
      const sinA = Math.sin(res.Zp.deg * RAD);
      const isUp = sinA >= 0;

      specs.forEach((sp, i) => {
        const x0 = i * third;
        const maxBW = Math.max(40, third - 54);
        const maxBH = Math.max(40, h - 104);
        const sc = Math.min(maxBW / Math.max(cosA, 0.28), maxBH / Math.max(Math.abs(sinA), 0.28));
        const bw = Math.max(30, cosA * sc);
        const bh = Math.abs(sinA) * sc;
        const ox = x0 + (third - bw) / 2;
        const oy = isUp ? h - 40 : 62;
        const px = ox + bw;
        const qy = isUp ? oy - bh : oy + bh;

        ctx.fillStyle = c.ink;
        ctx.font = '700 12px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(sp.title, x0 + third / 2, 22);

        if (i > 0) {
          ctx.strokeStyle = c.grid;
          ctx.beginPath(); ctx.moveTo(x0, 34); ctx.lineTo(x0, h - 14); ctx.stroke();
          drawTag(ctx, sp.note, x0, h * 0.52, c.muted, c.card, w, h);
        }

        ctx.fillStyle = c.c;
        ctx.globalAlpha = 0.09;
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(px, oy); ctx.lineTo(px, qy); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1;

        drawArrow(ctx, ox, oy, px, oy, c.c, 2.8);
        if (Math.abs(qy - oy) > 3) drawArrow(ctx, px, oy, px, qy, c.l, 2.8);
        drawArrow(ctx, ox, oy, px, qy, c.i, 3);

        drawTag(ctx, sp.base, (ox + px) / 2, isUp ? oy + 16 : oy - 16, c.c, c.card, w, h);
        if (Math.abs(qy - oy) > 16) drawTag(ctx, sp.vert, px, (oy + qy) / 2, c.l, c.card, w, h);
        drawTag(ctx, sp.hyp, (ox + px) / 2 - 12, (oy + qy) / 2 + (isUp ? -14 : 14), c.i, c.card, w, h);
      });
    };
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [res, dark]);

  // Curva de respuesta en frecuencia I(f) y VL(f)
  useEffect(() => {
    const draw = () => {
      const prep = setupHiDPICanvas(cvSweepRef.current);
      if (!prep) return;
      const { ctx, w, h } = prep;
      const c = readThemeColors();
      ctx.clearRect(0, 0, w, h);

      const padL = 44, padR = 20, padT = 24, padB = 34;
      const pw = w - padL - padR;
      const ph = h - padT - padB;
      if (pw < 40 || ph < 40) return;

      const { fMin, fMax, iMax, data, fr } = sweep;
      const toX = (freq: number) => padL + ((freq - fMin) / Math.max(1, fMax - fMin)) * pw;
      const toY = (curr: number) => padT + ph - (curr / Math.max(0.1, iMax * 1.12)) * ph;

      ctx.strokeStyle = c.grid;
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const y = padT + (i / 4) * ph;
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
        ctx.fillStyle = c.muted;
        ctx.font = '600 10px "Cascadia Code", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`${fmt((1 - i / 4) * iMax * 1.12, 1)}`, padL - 6, y + 3);
      }

      ctx.strokeStyle = c.axis;
      ctx.beginPath();
      ctx.moveTo(padL, padT + ph); ctx.lineTo(w - padR, padT + ph);
      ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + ph);
      ctx.stroke();

      // Marcar ticks X
      ctx.fillStyle = c.muted;
      ctx.textAlign = 'center';
      for (let k = 0; k <= 4; k++) {
        const fk = fMin + (k / 4) * (fMax - fMin);
        ctx.fillText(`${fmt(fk, 0)} Hz`, toX(fk), h - 12);
      }

      // Curva I(f)
      ctx.strokeStyle = c.i;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      data.forEach((pt, idx) => {
        const x = toX(pt.f), y = toY(pt.I);
        if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Línea resonancia fr
      if (fr && fr >= fMin && fr <= fMax) {
        const xfr = toX(fr);
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = c.l;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(xfr, padT); ctx.lineTo(xfr, padT + ph); ctx.stroke();
        ctx.restore();
        drawTag(ctx, `fr = ${fmt(fr, 1)} Hz`, xfr, padT + 10, c.l, c.card, w, h);
      }

      // Punto de frecuencia actual en modo comp
      if (params.mode === 'comp' && params.compF >= fMin && params.compF <= fMax) {
        const cx = toX(params.compF);
        const cy = toY(res.Ip.mag);
        ctx.fillStyle = c.c;
        ctx.strokeStyle = c.card;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    };
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [sweep, params.mode, params.compF, res.Ip.mag, dark]);

  // SVG dinámico del circuito serie
  const parts: ('R' | 'L' | 'C')[] = [];
  if (res.rawR > 0.01) parts.push('R');
  if (res.XL > 0.05) parts.push('L');
  if (res.XC > 0.05) parts.push('C');
  if (parts.length === 0) parts.push('R');
  const slots = parts.length === 1 ? [340] : parts.length === 2 ? [255, 425] : [200, 340, 480];

  const arithSum = res.VR + res.VL + res.VC;
  const vecSum = Math.hypot(res.VR, res.VL - res.VC);

  return (
    <div className="space-y-5">
      <div className="book-callout">
        <strong className="block text-[11px] uppercase tracking-wider text-[var(--col-l)] mb-0.5">
          En palabras sencillas · Caps. 12.4–13.3 y 14.4
        </strong>
        La <strong>resistencia (R)</strong> gasta energía en calor; la <strong>bobina (L)</strong> retrasa la corriente (ley de Lenz); el <strong>condensador (C)</strong> la adelanta. Cuando <span className="mono">XL = XC</span> ocurre la <strong>resonancia</strong>: sus efectos se cancelan y la corriente se dispara.
      </div>

      {/* Presets */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {RLC_PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              className={`chip py-1 text-[11.5px] ${activePreset === p.key ? 'selected' : ''}`}
              style={
                p.accent && activePreset !== p.key
                  ? { borderColor: p.accent === 'i' ? 'var(--col-i)' : 'var(--col-l)' }
                  : undefined
              }
              onClick={() => applyPreset(p.key)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <button type="button" className="btn-primary" onClick={onTogglePlay}>
          {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{playing ? 'Pausar' : 'Reanudar'}</span>
        </button>
      </div>

      {/* Veredicto */}
      <div
        className="surface flex flex-wrap items-center justify-between gap-3 border-l-4"
        style={{
          borderLeftColor:
            res.character === 'capacitive' ? 'var(--col-c)' : res.character === 'inductive' ? 'var(--col-l)' : 'var(--col-v)',
        }}
      >
        <div className="space-y-1 flex-1 min-w-[260px]">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded text-white"
              style={{
                background:
                  res.character === 'capacitive' ? 'var(--col-c)' : res.character === 'inductive' ? 'var(--col-l)' : 'var(--col-v)',
              }}
            >
              {res.character === 'capacitive'
                ? 'Circuito Capacitivo'
                : res.character === 'inductive'
                  ? 'Circuito Inductivo'
                  : res.character === 'resonant'
                    ? 'Resonancia (XL = XC)'
                    : 'Resistivo Puro'}
            </span>
            <span className="text-sm sm:text-base font-extrabold">
              {res.character === 'capacitive'
                ? `La CORRIENTE adelanta ${fmt(Math.abs(res.Zp.deg), 1)}° a la tensión`
                : res.character === 'inductive'
                  ? `La TENSIÓN adelanta ${fmt(Math.abs(res.Zp.deg), 1)}° a la corriente`
                  : 'Tensión y Corriente EN FASE (0°)'}
            </span>
          </div>
          <p className="text-xs text-[var(--ink-2)]">
            {res.character === 'capacitive'
              ? `XC (${fmt(res.XC, 1)} Ω) > XL (${fmt(res.XL, 1)} Ω): el condensador adelanta I respecto a V.`
              : res.character === 'inductive'
                ? `XL (${fmt(res.XL, 1)} Ω) > XC (${fmt(res.XC, 1)} Ω): la bobina retrasa I respecto a V.`
                : 'Las reactancias se anulan o son nulas; la resistencia R gobierna el circuito.'}
          </p>
        </div>
        <div className="surface-soft mono text-center min-w-[140px]">
          <div className="text-[10px] font-sans uppercase font-bold text-[var(--ink-muted)]">Desfase φ</div>
          <div className="text-lg font-extrabold">{fmtS(res.Zp.deg, 1)}°</div>
          <div className="text-[11px] text-[var(--ink-muted)]">cos φ = {fmt(res.cosPhi, 2)}</div>
        </div>
      </div>

      {res.overvoltage && (
        <div className="warn-callout flex gap-2.5 items-start">
          <AlertTriangle className="w-5 h-5 text-[var(--col-i)] shrink-0 mt-0.5" />
          <div>
            <strong>¡Alerta de Sobretensión Resonante (Cap. 14.4.2)!</strong> La fuente solo entrega{' '}
            <strong>{fmt(res.V, 0)} V</strong>, pero en la bobina aparecen <strong>{fmt(res.VL, 0)} V</strong> y en el condensador{' '}
            <strong>{fmt(res.VC, 0)} V</strong>. Como están en oposición (+90° / −90°) se restan entre sí, pero exigen aislantes muy altos.
          </div>
        </div>
      )}

      {/* Esquema SVG */}
      <div className="surface space-y-2">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <h2 className="text-sm font-extrabold">Esquema con Instrumentos de Medida</h2>
          <span className="mono text-[11px] text-[var(--ink-2)]">
            Suma aritmética: {fmt(arithSum, 1)} V ≠ Vectorial: {fmt(vecSum, 1)} V = V
          </span>
        </div>
        <div className="bg-[var(--bg-canvas)] border border-[var(--border)] rounded-xl p-2 overflow-x-auto">
          <svg viewBox="0 0 640 205" className="w-full max-h-[210px] block">
            <path d="M90 126 V52 H575 V126 H90" fill="none" stroke="var(--col-v)" strokeWidth="2.1" />
            <circle cx="340" cy="52" r="22" fill="var(--bg-card)" stroke="var(--col-v)" strokeWidth="2.2" />
            <path d="M329 52 Q334.5 42 340 52 T351 52" fill="none" stroke="var(--col-i)" strokeWidth="2.2" />
            <text x="340" y="21" textAnchor="middle" fontSize="12" fontWeight="800" fill="var(--ink)">
              V = {fmt(res.V, 0)} V{res.f ? ` · ${fmt(res.f, 1)} Hz` : ''}
            </text>
            <circle cx="155" cy="52" r="18" fill="var(--bg-card)" stroke="var(--col-i)" strokeWidth="2" />
            <text x="155" y="56" textAnchor="middle" fontSize="12" fontWeight="800" fill="var(--col-i)">A</text>
            <text x="155" y="26" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="var(--col-i)">{fmt(res.Ip.mag, 2)} A</text>
            <rect x="462" y="34" width="60" height="36" rx="7" fill="var(--bg-card)" stroke="var(--col-c)" strokeWidth="2" />
            <text x="492" y="50" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="var(--col-c)">W</text>
            <text x="492" y="63" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--col-c)">{fmt(res.P, 0)} W</text>
            {parts.map((p, i) => {
              const cx = slots[i];
              if (p === 'R') {
                return (
                  <g key="R">
                    <rect x={cx - 32} y="114" width="64" height="24" rx="3" fill="var(--bg-card)" stroke="var(--col-v)" strokeWidth="2.2" />
                    <text x={cx} y="130" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink)">R={fmt(res.rawR, 0)} Ω</text>
                    <circle cx={cx} cy="162" r="15" fill="var(--bg-card)" stroke="var(--ink-2)" strokeWidth="1.4" />
                    <text x={cx} y="166" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="var(--ink)">VR</text>
                    <text x={cx} y="191" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink)">{fmt(res.VR, 1)} V</text>
                  </g>
                );
              }
              if (p === 'L') {
                return (
                  <g key="L">
                    <rect x={cx - 36} y="110" width="72" height="30" fill="var(--bg-canvas)" />
                    <path d={`M${cx - 36} 126 Q${cx - 27} 106 ${cx - 18} 126 Q${cx - 9} 106 ${cx} 126 Q${cx + 9} 106 ${cx + 18} 126 Q${cx + 27} 106 ${cx + 36} 126`} fill="none" stroke="var(--col-l)" strokeWidth="2.6" />
                    <text x={cx} y="102" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--col-l)">XL={fmt(res.XL, 1)} Ω</text>
                    <circle cx={cx} cy="162" r="15" fill="var(--bg-card)" stroke="var(--col-l)" strokeWidth="1.4" />
                    <text x={cx} y="166" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="var(--col-l)">VL</text>
                    <text x={cx} y="191" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--col-l)">{fmt(res.VL, 1)} V</text>
                  </g>
                );
              }
              return (
                <g key="C">
                  <rect x={cx - 10} y="104" width="20" height="44" fill="var(--bg-canvas)" />
                  <line x1={cx - 7} y1="108" x2={cx - 7} y2="144" stroke="var(--col-c)" strokeWidth="3.2" />
                  <line x1={cx + 7} y1="108" x2={cx + 7} y2="144" stroke="var(--col-c)" strokeWidth="3.2" />
                  <text x={cx} y="99" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--col-c)">XC={fmt(res.XC, 1)} Ω</text>
                  <circle cx={cx} cy="162" r="15" fill="var(--bg-card)" stroke="var(--col-c)" strokeWidth="1.4" />
                  <text x={cx} y="166" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="var(--col-c)">VC</text>
                  <text x={cx} y="191" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--col-c)">{fmt(res.VC, 1)} V</text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Lienzos gemelos */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 surface space-y-2.5">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-extrabold">Diagrama Fasorial</h2>
            <label className="flex items-center gap-1.5 text-xs cursor-pointer">
              <input type="checkbox" checked={showCompV} onChange={(e) => setShowCompV(e.target.checked)} />
              <span>Ver VR, VL, VC</span>
            </label>
          </div>
          <div className="canvas-box h-[300px] sm:h-[330px]">
            <canvas ref={cvPhasorRef} className="w-full h-full" />
          </div>
        </div>

        <div className="lg:col-span-7 surface space-y-2.5">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-extrabold">Ondas v(t), i(t) y Potencia Instantánea</h2>
            <label className="flex items-center gap-1.5 text-xs font-bold text-[var(--col-c)] cursor-pointer">
              <input type="checkbox" checked={showInstP} onChange={(e) => setShowInstP(e.target.checked)} />
              <span>Ver p(t) = v·i</span>
            </label>
          </div>
          <div className="canvas-box h-[300px] sm:h-[330px]">
            <canvas ref={cvWaveRef} className="w-full h-full" />
          </div>
        </div>
      </div>

      {/* Controles + Lecturas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 surface space-y-3">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <h3 className="text-sm font-extrabold">Controles del circuito</h3>
            <div className="seg-group">
              <button type="button" className={`seg-btn ${params.mode === 'ohms' ? 'active' : ''}`} onClick={() => update({ mode: 'ohms' })}>
                Ohmios directos
              </button>
              <button type="button" className={`seg-btn ${params.mode === 'comp' ? 'active' : ''}`} onClick={() => update({ mode: 'comp' })}>
                Componentes reales (f, L, C)
              </button>
            </div>
          </div>

          {params.mode === 'ohms' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div><div className="flex justify-between font-semibold mb-1"><span>R (Ω)</span><span className="mono">{params.R} Ω</span></div><input type="range" min={0} max={60} value={params.R} style={{ ['--thumb' as string]: 'var(--col-v)' }} onChange={(e) => update({ R: Number(e.target.value) })} /></div>
              <div><div className="flex justify-between font-semibold mb-1 text-[var(--col-l)]"><span>XL (+j)</span><span className="mono">{params.XL} Ω</span></div><input type="range" min={0} max={150} value={params.XL} style={{ ['--thumb' as string]: 'var(--col-l)' }} onChange={(e) => update({ XL: Number(e.target.value) })} /></div>
              <div><div className="flex justify-between font-semibold mb-1 text-[var(--col-c)]"><span>XC (−j)</span><span className="mono">{params.XC} Ω</span></div><input type="range" min={0} max={150} value={params.XC} style={{ ['--thumb' as string]: 'var(--col-c)' }} onChange={(e) => update({ XC: Number(e.target.value) })} /></div>
              <div><div className="flex justify-between font-semibold mb-1"><span>Tensión V</span><span className="mono">{params.V} V</span></div><input type="range" min={20} max={360} step={5} value={params.V} style={{ ['--thumb' as string]: 'var(--col-v)' }} onChange={(e) => update({ V: Number(e.target.value) })} /></div>
              <div className="sm:col-span-2"><div className="flex justify-between font-semibold mb-1"><span>Ángulo φV</span><span className="mono">{fmtS(params.thetaV, 0)}°</span></div><input type="range" min={-180} max={180} value={params.thetaV} style={{ ['--thumb' as string]: 'var(--col-arc)' }} onChange={(e) => update({ thetaV: Number(e.target.value) })} /></div>
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap gap-1.5 items-center">
                <button type="button" className={`chip py-1 ${params.hasR ? 'selected' : ''}`} onClick={() => update({ hasR: !params.hasR })}>R</button>
                <button type="button" className={`chip py-1 ${params.hasL ? 'selected' : ''}`} onClick={() => update({ hasL: !params.hasL })}>Bobina L</button>
                <button type="button" className={`chip py-1 ${params.hasC ? 'selected' : ''}`} onClick={() => update({ hasC: !params.hasC })}>Condensador C</button>
                <button
                  type="button"
                  disabled={!res.fr}
                  className="btn-primary py-1"
                  style={{ background: 'var(--col-l)', opacity: res.fr ? 1 : 0.45 }}
                  onClick={() => {
                    if (res.fr) {
                      update({ compF: Math.min(200, Math.max(10, Number(res.fr.toFixed(1)))) });
                      onCompleteMission('res');
                    }
                  }}
                >
                  Sintonizar a fr
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2"><div className="flex justify-between font-semibold mb-1 text-[var(--col-i)]"><span>Frecuencia f</span><span className="mono">{fmt(params.compF, 1)} Hz</span></div><input type="range" min={10} max={200} step={0.1} value={params.compF} style={{ ['--thumb' as string]: 'var(--col-i)' }} onChange={(e) => update({ compF: Number(e.target.value) })} /></div>
                <div><div className="flex justify-between font-semibold mb-1"><span>R (Ω)</span><span className="mono">{params.compR} Ω</span></div><input type="range" min={0} max={60} value={params.compR} onChange={(e) => update({ compR: Number(e.target.value) })} /></div>
                <div><div className="flex justify-between font-semibold mb-1"><span>V (RMS)</span><span className="mono">{params.compV} V</span></div><input type="range" min={20} max={360} step={5} value={params.compV} onChange={(e) => update({ compV: Number(e.target.value) })} /></div>
                <div><div className="flex justify-between font-semibold mb-1 text-[var(--col-l)]"><span>L (mH)</span><span className="mono">{params.compL} mH</span></div><input type="range" min={1} max={600} value={params.compL} style={{ ['--thumb' as string]: 'var(--col-l)' }} onChange={(e) => update({ compL: Number(e.target.value) })} /></div>
                <div><div className="flex justify-between font-semibold mb-1 text-[var(--col-c)]"><span>C (μF)</span><span className="mono">{params.compC} μF</span></div><input type="range" min={1} max={500} value={params.compC} style={{ ['--thumb' as string]: 'var(--col-c)' }} onChange={(e) => update({ compC: Number(e.target.value) })} /></div>
              </div>
              <div className="surface-soft mono flex justify-between">
                <span>XL = {fmt(res.XL, 2)} Ω · XC = {fmt(res.XC, 2)} Ω</span>
                <span className="font-bold text-[var(--col-l)]">{res.fr ? `fr = ${fmt(res.fr, 2)} Hz` : 'Sin L y C juntos'}</span>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 surface space-y-2.5 mono text-xs">
          <div className="surface-soft flex justify-between items-center">
            <span className="font-sans font-semibold text-[var(--ink-muted)]">Impedancia Z</span>
            <strong>{fmtRect(res.Z, 1, 'Ω')} ({fmtPol(res.Zp, 2)})</strong>
          </div>
          <div className="surface-soft flex justify-between items-center">
            <span className="font-sans font-bold text-[var(--col-i)]">Corriente I = V / Z</span>
            <strong className="text-[var(--col-i)] text-sm">{fmtPol(res.Ip, 2, 'A')}</strong>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="surface-soft p-2"><div className="text-[10px] font-sans font-bold text-[var(--ink-muted)]">VR</div><strong>{fmt(res.VR, 1)} V</strong></div>
            <div className="surface-soft p-2"><div className="text-[10px] font-sans font-bold text-[var(--col-l)]">VL</div><strong className="text-[var(--col-l)]">{fmt(res.VL, 1)} V</strong></div>
            <div className="surface-soft p-2"><div className="text-[10px] font-sans font-bold text-[var(--col-c)]">VC</div><strong className="text-[var(--col-c)]">{fmt(res.VC, 1)} V</strong></div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="surface-soft p-2"><div className="text-[10px] font-sans font-bold text-[var(--col-c)]">P</div><strong className="text-[var(--col-c)]">{fmt(res.P, 0)} W</strong></div>
            <div className="surface-soft p-2"><div className="text-[10px] font-sans font-bold text-[var(--col-l)]">Q</div><strong className="text-[var(--col-l)]">{fmt(res.Q, 0)} VAR</strong></div>
            <div className="surface-soft p-2"><div className="text-[10px] font-sans font-bold text-[var(--col-i)]">S</div><strong className="text-[var(--col-i)]">{fmt(res.S, 0)} VA</strong></div>
          </div>
        </div>
      </div>

      {/* 3 Triángulos Semejantes + Curva de resonancia */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 surface space-y-2">
          <h2 className="text-sm font-extrabold">Los 3 Triángulos Semejantes (Fig. 13.9, págs. 125–126)</h2>
          <p className="text-xs text-[var(--ink-muted)]">Impedancias (Ω) → ×I → Tensiones (V) → ×I → Potencias (W/VAR/VA)</p>
          <div className="canvas-box h-[240px]">
            <canvas ref={cvTriRef} className="w-full h-full" />
          </div>
        </div>

        <div className="lg:col-span-5 surface space-y-2">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-extrabold">Respuesta en Frecuencia I(f)</h2>
            <button type="button" className="chip py-0.5 px-2 text-[11px]" onClick={() => onJumpTab('paralelo')}>
              Ver Paralelo →
            </button>
          </div>
          <p className="text-xs text-[var(--ink-muted)]">
            Pico máximo en resonancia <span className="mono">fr</span> (usa modo Componentes reales para moverte por la curva)
          </p>
          <div className="canvas-box h-[240px]">
            <canvas ref={cvSweepRef} className="w-full h-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

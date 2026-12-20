import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Printer, Trash2 } from 'lucide-react';
import { LOAD_CATALOG, POWER_PRESETS } from '../data/presets';
import { fmt } from '../engine/complex';
import { LoadItem, calcCableSizing, calcInstallationPower, calcRequiredCapVAR } from '../engine/power';
import { drawArrow, drawTag, readThemeColors, setupHiDPICanvas } from '../components/canvasUtils';

interface PowerBuilderLabProps {
  dark: boolean;
  presetKey?: string;
  onCompleteMission: (id: string) => void;
}

export function PowerBuilderLab({ dark, presetKey, onCompleteMission }: PowerBuilderLabProps) {
  const [activePreset, setActivePreset] = useState('taller');
  const [title, setTitle] = useState(POWER_PRESETS[0].title);
  const [V, setV] = useState(POWER_PRESETS[0].V);
  const [f, setF] = useState(POWER_PRESETS[0].f);
  const [loads, setLoads] = useState<LoadItem[]>(() => POWER_PRESETS[0].loads.map((x) => ({ ...x })));
  const [capVAR, setCapVAR] = useState(0);

  // Formulario carga personalizada
  const [customName, setCustomName] = useState('');
  const [customP, setCustomP] = useState(1200);
  const [customPf, setCustomPf] = useState(0.8);
  const [customType, setCustomType] = useState<'R' | 'L'>('L');

  // Calculadora de sección de cable (Cap. 13.6)
  const [cableLen, setCableLen] = useState(50);
  const [cableDropPct, setCableDropPct] = useState(1);
  const [cableMat, setCableMat] = useState<'Cu' | 'Al'>('Cu');
  const [cableUseEj138, setCableUseEj138] = useState(false);

  const cvRef = useRef<HTMLCanvasElement | null>(null);

  const loadPreset = (key: string) => {
    const p = POWER_PRESETS.find((x) => x.key === key);
    if (!p) return;
    setActivePreset(key);
    setTitle(p.title);
    setV(p.V);
    setF(p.f);
    setLoads(p.loads.map((x) => ({ ...x })));
    setCapVAR(0);
    setCableUseEj138(false);
  };

  useEffect(() => {
    if (presetKey) loadPreset(presetKey);
  }, [presetKey]);

  const r = useMemo(() => calcInstallationPower(loads, V, f, capVAR), [loads, V, f, capVAR]);
  const maxQ = Math.max(2000, Math.ceil(Math.max(r.QL, 1000) * 1.25 / 500) * 500);

  useEffect(() => {
    if (r.pf >= 0.95 && r.QL > 100 && capVAR > 0) {
      onCompleteMission('pf');
    }
  }, [r.pf, r.QL, capVAR, onCompleteMission]);

  const cable = useMemo(() => {
    if (cableUseEj138) {
      return calcCableSizing({ V: 400, I: 10000 / (400 * 0.8), cosPhi: 0.8, lengthM: 50, maxDropPct: 1, material: 'Cu' });
    }
    return calcCableSizing({ V, I: r.IT, cosPhi: r.pf, lengthM: cableLen, maxDropPct: cableDropPct, material: cableMat });
  }, [cableUseEj138, V, r.IT, r.pf, cableLen, cableDropPct, cableMat]);

  useEffect(() => {
    const draw = () => {
      const prep = setupHiDPICanvas(cvRef.current);
      if (!prep) return;
      const { ctx, w, h } = prep;
      const c = readThemeColors();
      ctx.clearRect(0, 0, w, h);

      const padL = 46, padR = 56, padT = 32, padB = 40;
      const availW = w - padL - padR;
      const availH = h - padT - padB;
      if (availW < 40 || availH < 40) return;

      const maxP = Math.max(800, r.PT * 1.15);
      const maxQPlot = Math.max(800, Math.abs(r.QL) * 1.15, Math.abs(r.QT) * 1.15);
      const scale = Math.min(availW / maxP, (availH * (r.QT < 0 ? 0.45 : 0.78)) / maxQPlot);
      const ox = padL;
      const oy = r.QT >= 0 ? h - padB : padT + availH * 0.5;

      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(padL - 8, oy); ctx.lineTo(w - 16, oy); ctx.stroke();

      if (r.ST < 1) {
        drawTag(ctx, 'Activa o añade una carga', w / 2, h / 2, c.muted, c.card, w, h);
        return;
      }

      const px = ox + r.PT * scale;
      const qy = oy - r.QT * scale;
      const qOrigY = oy - r.QL * scale;

      if (capVAR > 0 && r.QL > 0) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = c.axis;
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(px, qOrigY); ctx.lineTo(px, oy); ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.fillStyle = c.c;
      ctx.globalAlpha = 0.09;
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(px, oy); ctx.lineTo(px, qy); ctx.closePath(); ctx.fill();
      ctx.restore();

      drawArrow(ctx, ox, oy, px, oy, c.c, 3.2);
      if (Math.abs(qy - oy) > 2) drawArrow(ctx, px, oy, px, qy, c.l, 3.2);
      drawArrow(ctx, ox, oy, px, qy, c.i, 3.6);

      const arcR = Math.min(44, Math.max(12, (px - ox) * 0.28));
      if (arcR > 10 && Math.abs(r.angDeg) > 1.5) {
        ctx.save();
        ctx.strokeStyle = c.l;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ox, oy, arcR, 0, (-r.angDeg * Math.PI) / 180, r.angDeg > 0);
        ctx.stroke();
        ctx.restore();
        drawTag(ctx, `φ = ${fmt(Math.abs(r.angDeg), 1)}°`, ox + arcR + 36, oy - Math.sign(r.angDeg) * 14, c.l, c.card, w, h);
      }

      drawTag(ctx, `PT = ${fmt(r.PT, 0)} W`, (ox + px) / 2, r.QT >= 0 ? oy + 18 : oy - 18, c.c, c.card, w, h);
      if (Math.abs(qy - oy) > 22) drawTag(ctx, `QT = ${fmt(r.QT, 0)} VAR`, px, (oy + qy) / 2, c.l, c.card, w, h);
      drawTag(ctx, `ST = ${fmt(r.ST, 0)} VA`, (ox + px) / 2 - 14, (oy + qy) / 2 + (r.QT >= 0 ? -14 : 14), c.i, c.card, w, h);
    };

    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [r, capVAR, dark]);

  const sumPQ = Math.max(1, r.PT + Math.abs(r.QT));
  const pPct = Math.round((r.PT / sumPQ) * 100);
  const qPct = 100 - pPct;
  const tipo = r.QT > 20 ? 'ind.' : r.QT < -20 ? 'cap.' : 'res.';

  const addLoad = (ld: Omit<LoadItem, 'id' | 'on'>) => {
    setActivePreset('');
    setLoads((prev) => [...prev, { ...ld, id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, on: true }]);
  };

  return (
    <div className="space-y-5">
      <div className="book-callout">
        <strong className="block text-[11px] uppercase tracking-wider text-[var(--col-l)] mb-0.5">
          En palabras sencillas · Caps. 13.4–13.6 y 14.2 (Boucherot, cos φ y sección de cable)
        </strong>
        Arma tu propia instalación o carga un ejemplo del libro. Compensar el factor de potencia con condensadores <strong>no altera la potencia útil P (W)</strong>, pero reduce la corriente y las pérdidas por calor (I²) en los cables.
      </div>

      {/* Presets + Imprimir */}
      <div className="flex flex-wrap items-center justify-between gap-2 no-print">
        <div className="flex flex-wrap gap-1.5">
          {POWER_PRESETS.map((p) => (
            <button key={p.key} type="button" className={`chip py-1.5 text-xs ${activePreset === p.key ? 'selected' : ''}`} onClick={() => loadPreset(p.key)}>
              {p.label}
            </button>
          ))}
        </div>
        <button type="button" className="chip py-1.5 text-xs" onClick={() => window.print()}>
          <Printer className="w-3.5 h-3.5" />
          <span>Imprimir / PDF</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Izquierda: Triángulo + Vaso + Esquema */}
        <div className="lg:col-span-7 space-y-4">
          <div className="surface space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold">{title}</h2>
                <p className="text-[11px] text-[var(--ink-muted)]">Se suma P con P y Q con Q; nunca S ni corrientes en módulo</p>
              </div>
              <span
                className="mono text-xs font-bold px-2.5 py-1 rounded-lg text-white"
                style={{ background: r.pf >= 0.95 ? 'var(--col-c)' : 'var(--col-l)' }}
              >
                cos φ = {fmt(r.pf, 2)} ({tipo})
              </span>
            </div>
            <div className="canvas-box h-[310px] sm:h-[345px]">
              <canvas ref={cvRef} className="w-full h-full" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mono text-xs">
              <div className="surface-soft p-2.5"><div className="text-[10px] font-sans font-bold uppercase text-[var(--col-c)]">Activa PT</div><div className="text-sm font-extrabold text-[var(--col-c)]">{fmt(r.PT, 0)} W</div></div>
              <div className="surface-soft p-2.5"><div className="text-[10px] font-sans font-bold uppercase text-[var(--col-l)]">Reactiva QT</div><div className="text-sm font-extrabold text-[var(--col-l)]">{fmt(r.QT, 0)} VAR</div></div>
              <div className="surface-soft p-2.5"><div className="text-[10px] font-sans font-bold uppercase text-[var(--col-i)]">Aparente ST</div><div className="text-sm font-extrabold text-[var(--col-i)]">{fmt(r.ST, 0)} VA</div></div>
              <div className="surface-soft p-2.5"><div className="text-[10px] font-sans font-bold uppercase text-[var(--ink-muted)]">Línea IT</div><div className="text-sm font-extrabold">{fmt(r.IT, 2)} A</div></div>
            </div>
          </div>

          <div className="surface flex items-center gap-4">
            <div className="glass-shell" aria-hidden="true">
              <div className="glass-liquid" style={{ height: `${pPct}%` }}>{pPct >= 18 ? 'P' : ''}</div>
              <div className="glass-foam" style={{ height: `${qPct}%` }}>{qPct >= 14 ? 'Q' : ''}</div>
            </div>
            <div className="space-y-1.5 text-xs sm:text-sm">
              <h3 className="font-extrabold">Analogía: "El Vaso de Energía"</h3>
              <p className="text-[var(--ink-2)] leading-relaxed">
                El <strong>{fmt(r.pf * 100, 0)}%</strong> de la energía aparente es líquido útil (P = {fmt(r.PT, 0)} W).{' '}
                {Math.abs(r.QT) > 50
                  ? `La espuma reactiva (${fmt(Math.abs(r.QT), 0)} VAR) infla el vaso a ${fmt(r.ST, 0)} VA.`
                  : '¡Casi sin espuma! Aprovechamiento máximo de los cables.'}
              </p>
            </div>
          </div>

          {/* Esquema compensación local Fig. 13.29 */}
          <div className="surface space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="text-sm font-extrabold">Compensación local (Fig. 13.29)</h3>
              <span className="mono text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--soft-c)] text-[var(--col-c)]">
                {r.redIPct >= 0 ? `Ahorro I: ${fmt(r.redIPct, 1)}%` : `Sobrecompensado (+${fmt(Math.abs(r.redIPct), 1)}% I)`}
              </span>
            </div>
            <div className="bg-[var(--bg-canvas)] border border-[var(--border)] rounded-xl p-2 overflow-x-auto">
              <svg viewBox="0 0 600 140" className="w-full max-h-[150px] block">
                <rect x="14" y="34" width="96" height="66" rx="10" fill="var(--bg-soft)" stroke="var(--ink-2)" strokeWidth="1.8" />
                <text x="62" y="64" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="var(--ink)">Red eléctrica</text>
                <text x="62" y="80" textAnchor="middle" fontSize="10.5" fill="var(--ink-2)">{V} V · {f} Hz</text>
                <line x1="110" y1="54" x2="290" y2="54" stroke="var(--col-v)" strokeWidth="2.4" />
                <line x1="110" y1="82" x2="290" y2="82" stroke="var(--col-v)" strokeWidth="2.4" />
                <line x1="118" y1="45" x2="275" y2="45" stroke="var(--col-c)" strokeWidth="2.2" strokeDasharray="6,6" className="flow-line" />
                <text x="198" y="26" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--col-c)">I línea = {fmt(r.IT, 2)} A</text>
                <text x="198" y="39" textAnchor="middle" fontSize="10" fill="var(--ink-muted)">(antes: {fmt(r.IT0, 2)} A)</text>
                <line x1="290" y1="54" x2="290" y2="82" stroke="var(--col-c)" strokeWidth="2" />
                <line x1="290" y1="54" x2="360" y2="54" stroke="var(--col-v)" strokeWidth="2" />
                <line x1="290" y1="82" x2="360" y2="82" stroke="var(--col-v)" strokeWidth="2" />
                <rect x="272" y="61" width="36" height="14" fill="var(--bg-canvas)" />
                <line x1="274" y1="63" x2="306" y2="63" stroke="var(--col-c)" strokeWidth="3" />
                <line x1="274" y1="73" x2="306" y2="73" stroke="var(--col-c)" strokeWidth="3" />
                <text x="290" y="106" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="var(--col-c)">Banco C</text>
                <text x="290" y="120" textAnchor="middle" fontSize="10" fill="var(--col-c)">{fmt(capVAR, 0)} VAR</text>
                {capVAR > 0 && (
                  <>
                    <rect x="304" y="60" width="128" height="16" rx="4" fill="none" stroke="var(--col-l)" strokeWidth="1.8" strokeDasharray="5,5" className="flow-line" />
                    <text x="368" y="106" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--col-l)">QC local</text>
                  </>
                )}
                <line x1="360" y1="54" x2="452" y2="54" stroke="var(--col-v)" strokeWidth="2" />
                <line x1="360" y1="82" x2="452" y2="82" stroke="var(--col-v)" strokeWidth="2" />
                <rect x="452" y="30" width="132" height="74" rx="10" fill="var(--soft-l)" stroke="var(--col-l)" strokeWidth="2" />
                <text x="518" y="59" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="var(--ink)">Receptores</text>
                <text x="518" y="75" textAnchor="middle" fontSize="10.5" fill="var(--col-c)" fontWeight="700">P = {fmt(r.PT, 0)} W</text>
                <text x="518" y="90" textAnchor="middle" fontSize="10.5" fill="var(--col-l)" fontWeight="700">QL = {fmt(r.QL, 0)} VAR</text>
              </svg>
            </div>
          </div>
        </div>

        {/* Derecha: Constructor de cargas + Condensadores */}
        <div className="lg:col-span-5 space-y-4">
          <div className="surface space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold">Constructor de cargas ({V} V)</h3>
              <div className="flex items-center gap-1.5 text-xs no-print">
                <input type="number" min={12} max={1000} value={V} onChange={(e) => setV(Math.max(12, Number(e.target.value) || 230))} className="num-field mono w-16" aria-label="Tensión V" />
                <span className="mono">V</span>
                <input type="number" min={10} max={400} value={f} onChange={(e) => setF(Math.max(10, Number(e.target.value) || 50))} className="num-field mono w-14" aria-label="Frecuencia Hz" />
                <span className="mono">Hz</span>
              </div>
            </div>

            <div className="space-y-2">
              {r.items.map((item) => (
                <div key={item.id} className="surface-soft flex items-center justify-between gap-2" style={{ opacity: item.on ? 1 : 0.48 }}>
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{item.name}</div>
                    <div className="mono text-[11px] text-[var(--ink-2)]">
                      P {fmt(item.P, 0)} W · Q {fmt(item.Q, 0)} VAR · I {fmt(item.I, 2)} A
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 no-print">
                    <button
                      type="button"
                      className={`switch-btn ${item.on ? 'on' : ''}`}
                      onClick={() => setLoads((prev) => prev.map((x) => (x.id === item.id ? { ...x, on: !x.on } : x)))}
                      aria-label={`Activar ${item.name}`}
                    />
                    <button
                      type="button"
                      onClick={() => setLoads((prev) => prev.filter((x) => x.id !== item.id))}
                      className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--col-i)] cursor-pointer"
                      aria-label={`Eliminar ${item.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="surface-soft flex justify-between text-xs">
              <span className="text-[var(--ink-2)]">Suma bruta de amperios (incorrecta):</span>
              <span className="mono line-through text-[var(--ink-muted)]">{fmt(r.rawI, 2)} A</span>
            </div>

            {/* Añadir desde catálogo o personalizada */}
            <div className="space-y-2 pt-2 border-t border-[var(--border)] no-print">
              <div className="text-[11px] font-bold uppercase text-[var(--ink-muted)]">Añadir rápido del catálogo</div>
              <div className="flex flex-wrap gap-1.5">
                {LOAD_CATALOG.map((item) => (
                  <button key={item.name} type="button" className="chip py-1 px-2 text-[11px]" onClick={() => addLoad(item)}>
                    <Plus className="w-3 h-3" /> {item.name}
                  </button>
                ))}
              </div>
              <form
                className="grid grid-cols-12 gap-1.5 pt-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  addLoad({
                    name: customName.trim() || `Carga ${customType === 'R' ? 'resistiva' : 'inductiva'}`,
                    sub: customType === 'R' ? 'Resistiva pura' : `cos φ = ${fmt(customPf, 2)}`,
                    P: Math.max(10, customP),
                    pf: customType === 'R' ? 1 : Math.min(1, Math.max(0.2, customPf)),
                    type: customType,
                  });
                  setCustomName('');
                }}
              >
                <input type="text" placeholder="Nombre" value={customName} onChange={(e) => setCustomName(e.target.value)} className="num-field col-span-5 text-left" />
                <input type="number" min={10} step={50} value={customP} onChange={(e) => setCustomP(Number(e.target.value))} className="num-field mono col-span-3" title="Potencia (W)" />
                <input type="number" min={0.2} max={1} step={0.05} value={customType === 'R' ? 1 : customPf} disabled={customType === 'R'} onChange={(e) => setCustomPf(Number(e.target.value))} className="num-field mono col-span-2" title="cos φ" />
                <button type="submit" className="btn-primary col-span-2 justify-center p-1.5" title="Añadir carga">
                  <Plus className="w-4 h-4" />
                </button>
                <div className="col-span-12 flex gap-2 text-[11px]">
                  <button type="button" className={`chip py-0.5 px-2 text-[11px] ${customType === 'L' ? 'selected' : ''}`} onClick={() => setCustomType('L')}>Inductiva (motor/lámpara)</button>
                  <button type="button" className={`chip py-0.5 px-2 text-[11px] ${customType === 'R' ? 'selected' : ''}`} onClick={() => setCustomType('R')}>Resistiva (cos φ = 1)</button>
                </div>
              </form>
            </div>
          </div>

          <div className="surface space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-extrabold text-[var(--col-c)]">Banco de Condensadores (QC)</h3>
              <span className="mono text-xs font-extrabold text-[var(--col-c)]">{fmt(capVAR, 0)} VAR</span>
            </div>
            <input type="range" min={0} max={maxQ} step={maxQ >= 10000 ? 100 : 25} value={Math.min(maxQ, capVAR)} style={{ ['--thumb' as string]: 'var(--col-c)' }} onChange={(e) => setCapVAR(Number(e.target.value))} />
            <div className="flex flex-wrap gap-1.5 no-print">
              <button type="button" className="chip py-1 text-[11px]" onClick={() => setCapVAR(0)}>Sin banco (0)</button>
              <button type="button" className="chip py-1 text-[11px]" onClick={() => setCapVAR(Math.round(calcRequiredCapVAR(r.PT, r.QL, 0.95)))}>Corregir a 0,95</button>
              <button type="button" className="chip py-1 text-[11px]" onClick={() => setCapVAR(Math.round(calcRequiredCapVAR(r.PT, r.QL, 1.0)))}>Corregir a 1,00</button>
            </div>
            <div className="surface-soft mono text-xs space-y-1.5">
              <div className="flex justify-between"><span className="font-sans text-[var(--ink-2)]">Corriente condensador IC</span><strong>{fmt(r.IC, 2)} A</strong></div>
              <div className="flex justify-between"><span className="font-sans text-[var(--ink-2)]">Capacidad C = QC/(2πfV²)</span><strong className="text-[var(--col-c)]">{fmt(r.C_uF, 1)} μF</strong></div>
              <div className="flex justify-between"><span className="font-sans text-[var(--ink-2)]">Fusibles mín. (1,6 · IC, pág. 139)</span><strong>{fmt(r.fuseA, 1)} A</strong></div>
              <div className="flex justify-between pt-1 border-t border-[var(--border)]"><span className="font-sans text-[var(--ink-2)]">Reducción de corriente I</span><strong className={r.redIPct >= 0 ? 'text-[var(--col-c)]' : 'text-[var(--col-i)]'}>{fmt(r.redIPct, 1)}%</strong></div>
              <div className="flex justify-between"><span className="font-sans text-[var(--ink-2)]">Reducción pérdidas calor (I²)</span><strong className={r.redLossPct >= 0 ? 'text-[var(--col-c)]' : 'text-[var(--col-i)]'}>{fmt(r.redLossPct, 1)}%</strong></div>
            </div>
          </div>
        </div>
      </div>

      {/* Calculadora de Sección de Cable y Caída de Tensión (Cap. 13.6) */}
      <div className="surface space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold">
              Calculadora de Sección de Cable y Caída de Tensión (Cap. 13.6, pág. 134)
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Fórmula: <span className="mono">S = (ρ · 2 · L · I · cos φ) / ΔV</span> · Selección comercial REBT
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 no-print">
            <button type="button" className={`chip py-1 text-xs ${!cableUseEj138 ? 'selected' : ''}`} onClick={() => setCableUseEj138(false)}>
              Usar instalación actual ({fmt(r.IT, 1)} A)
            </button>
            <button type="button" className={`chip py-1 text-xs ${cableUseEj138 ? 'selected' : ''}`} onClick={() => setCableUseEj138(true)}>
              Ej. 13.8 del libro (10 kW, 400 V, 50 m Cu)
            </button>
          </div>
        </div>

        {!cableUseEj138 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div><div className="flex justify-between font-semibold mb-1"><span>Longitud de línea L</span><span className="mono">{cableLen} m</span></div><input type="range" min={5} max={200} step={5} value={cableLen} onChange={(e) => setCableLen(Number(e.target.value))} /></div>
            <div><div className="flex justify-between font-semibold mb-1"><span>Caída máx. admisible ΔV%</span><span className="mono">{fmt(cableDropPct, 1)}%</span></div><input type="range" min={0.5} max={5} step={0.5} value={cableDropPct} onChange={(e) => setCableDropPct(Number(e.target.value))} /></div>
            <div className="flex items-end gap-2">
              <button type="button" className={`chip flex-1 justify-center ${cableMat === 'Cu' ? 'selected' : ''}`} onClick={() => setCableMat('Cu')}>Cobre (0,017)</button>
              <button type="button" className={`chip flex-1 justify-center ${cableMat === 'Al' ? 'selected' : ''}`} onClick={() => setCableMat('Al')}>Aluminio (0,028)</button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mono text-xs">
          <div className="surface-soft p-3"><div className="text-[10px] font-sans font-bold uppercase text-[var(--ink-muted)]">ΔV máxima permitida</div><div className="text-base font-extrabold">{fmt(cable.deltaVMax, 2)} V</div></div>
          <div className="surface-soft p-3"><div className="text-[10px] font-sans font-bold uppercase text-[var(--ink-muted)]">Sección calculada</div><div className="text-base font-extrabold text-[var(--col-l)]">{fmt(cable.sectionCalc, 2)} mm²</div></div>
          <div className="surface-soft p-3"><div className="text-[10px] font-sans font-bold uppercase text-[var(--col-c)]">Sección comercial REBT</div><div className="text-base font-extrabold text-[var(--col-c)]">{cable.sectionCommercial} mm²</div></div>
          <div className="surface-soft p-3"><div className="text-[10px] font-sans font-bold uppercase text-[var(--ink-muted)]">Caída real con {cable.sectionCommercial} mm²</div><div className="text-base font-extrabold">{fmt(cable.deltaVReal, 2)} V ({fmt(cable.deltaVRealPct, 2)}%)</div></div>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Circle, Pause, Play } from 'lucide-react';
import { ALT_POINTS } from '../data/presets';
import { TabId } from '../data/quiz';
import { RAD, fmt } from '../engine/complex';
import { drawArrow, drawTag, readThemeColors, setupHiDPICanvas } from '../components/canvasUtils';

export interface MissionDef {
  id: string;
  label: string;
  tab: TabId;
}

export const MISSIONS: MissionDef[] = [
  { id: 'alt', label: 'Explora el alternador elemental (Cap. 12)', tab: 'inicio' },
  { id: 'parser', label: 'Analiza una ecuación propia en el Analizador', tab: 'onda' },
  { id: 'res', label: 'Sintoniza la resonancia serie (Ej. 14.7)', tab: 'desfase' },
  { id: 'par', label: 'Revisa el paralelo Fig. 14.1 con complejos', tab: 'paralelo' },
  { id: 'pf', label: 'Corrige el factor de potencia a ≥ 0,95', tab: 'potencia' },
  { id: 'tri', label: 'Compara Estrella (Y) vs. Triángulo (Δ)', tab: 'trifasica' },
];

interface HomeAlternatorProps {
  dark: boolean;
  playing: boolean;
  onTogglePlay: () => void;
  onJumpTab: (tab: TabId) => void;
  completedMissions: string[];
  onCompleteMission: (id: string) => void;
}

export function HomeAlternator({
  dark,
  playing,
  onTogglePlay,
  onJumpTab,
  completedMissions,
  onCompleteMission,
}: HomeAlternatorProps) {
  const cvRef = useRef<HTMLCanvasElement | null>(null);
  const [deg, setDeg] = useState(45);
  const degRef = useRef(45);
  const playRef = useRef(playing);

  useEffect(() => {
    playRef.current = playing;
  }, [playing]);

  useEffect(() => {
    degRef.current = deg;
  }, [deg]);

  useEffect(() => {
    let raf = 0;
    let last = 0;

    const draw = () => {
      const prep = setupHiDPICanvas(cvRef.current);
      if (!prep) return;
      const { ctx, w, h } = prep;
      const c = readThemeColors();
      const d = ((degRef.current % 360) + 360) % 360;
      const rad = d * RAD;

      ctx.clearRect(0, 0, w, h);

      const isNarrow = w < 560;
      const cx = isNarrow ? w * 0.24 : w * 0.22;
      const cy = h * 0.51;
      const R = Math.min(isNarrow ? w * 0.15 : w * 0.13, h * 0.29);

      const poleW = R * 1.9;
      const poleH = Math.max(20, (cy - R - 18) * 0.65);

      ctx.save();
      ctx.fillStyle = c.soft;
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.4;
      ctx.fillRect(cx - poleW / 2, cy - R - poleH - 10, poleW, poleH);
      ctx.strokeRect(cx - poleW / 2, cy - R - poleH - 10, poleW, poleH);
      ctx.fillRect(cx - poleW / 2, cy + R + 10, poleW, poleH);
      ctx.strokeRect(cx - poleW / 2, cy + R + 10, poleW, poleH);
      ctx.fillStyle = c.ink;
      ctx.font = '800 13px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('N', cx, cy - R - poleH / 2 - 10);
      ctx.fillText('S', cx, cy + R + poleH / 2 + 10);

      ctx.strokeStyle = c.grid;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      for (let k = -2; k <= 2; k++) {
        const lx = cx + k * (poleW * 0.19);
        ctx.beginPath();
        ctx.moveTo(lx, cy - R - 10);
        ctx.lineTo(lx, cy + R + 10);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();

      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();

      ALT_POINTS.forEach((p) => {
        const pr = p.deg * RAD;
        const px = cx + R * Math.cos(pr);
        const py = cy - R * Math.sin(pr);
        ctx.fillStyle = c.muted;
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
        if (!isNarrow || p.deg % 90 === 0) {
          ctx.font = '700 10.5px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(p.name, cx + (R + 14) * Math.cos(pr), cy - (R + 14) * Math.sin(pr));
        }
      });

      const rx = cx + R * Math.cos(rad);
      const ry = cy - R * Math.sin(rad);
      drawArrow(ctx, cx, cy, rx, ry, c.l, 3);
      ctx.fillStyle = c.i;
      ctx.strokeStyle = c.card;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(rx, ry, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const plotL = isNarrow ? w * 0.47 : w * 0.42;
      const plotR = w - 18;
      const plotW = plotR - plotL;
      if (plotW < 60) return;

      ctx.strokeStyle = c.grid;
      ctx.lineWidth = 1;
      for (let k = 0; k <= 4; k++) {
        const x = plotL + (k / 4) * plotW;
        ctx.beginPath();
        ctx.moveTo(x, cy - R - 16);
        ctx.lineTo(x, cy + R + 16);
        ctx.stroke();
        ctx.fillStyle = c.muted;
        ctx.font = '600 10px "Cascadia Code", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${k * 90}°`, x, cy + R + 28);
        if (!isNarrow) ctx.fillText(`${k * 5} ms`, x, cy + R + 42);
      }

      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(plotL, cy);
      ctx.lineTo(plotR, cy);
      ctx.moveTo(plotL, cy - R - 16);
      ctx.lineTo(plotL, cy + R + 16);
      ctx.stroke();

      ctx.strokeStyle = c.axis;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= plotW; x += 2) {
        const a = (x / plotW) * Math.PI * 2;
        const y = cy - R * Math.sin(a);
        if (x === 0) ctx.moveTo(plotL + x, y);
        else ctx.lineTo(plotL + x, y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;

      const curX = plotL + (d / 360) * plotW;
      ctx.strokeStyle = c.i;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      for (let x = 0; x <= curX - plotL; x += 2) {
        const a = (x / plotW) * Math.PI * 2;
        const y = cy - R * Math.sin(a);
        if (x === 0) ctx.moveTo(plotL + x, y);
        else ctx.lineTo(plotL + x, y);
      }
      ctx.stroke();

      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = c.i;
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(curX, ry);
      ctx.stroke();
      ctx.restore();

      drawTag(ctx, '+325 V', plotL + plotW * 0.25, cy - R - 12, c.c, c.card, w, h);
      drawTag(ctx, '−325 V', plotL + plotW * 0.75, cy + R + 12, c.i, c.card, w, h);

      ctx.fillStyle = c.i;
      ctx.strokeStyle = c.card;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(curX, ry, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ALT_POINTS.forEach((p) => {
        const px = plotL + (p.deg / 360) * plotW;
        const py = cy - R * Math.sin(p.deg * RAD);
        ctx.fillStyle = c.ink2;
        ctx.beginPath();
        ctx.arc(px, py, 2.6, 0, Math.PI * 2);
        ctx.fill();
      });
    };

    const tick = (ts: number) => {
      if (!last) last = ts;
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      if (playRef.current) {
        const next = (degRef.current + dt * 42) % 360;
        degRef.current = next;
        setDeg(next);
      }
      draw();
      raf = requestAnimationFrame(tick);
    };

    const onResize = () => draw();
    window.addEventListener('resize', onResize);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [dark]);

  const dNorm = ((deg % 360) + 360) % 360;
  let nearest = ALT_POINTS[0];
  let bestDiff = 999;
  ALT_POINTS.forEach((p) => {
    const diff = Math.min(Math.abs(dNorm - p.deg), 360 - Math.abs(dNorm - p.deg));
    if (diff < bestDiff) {
      bestDiff = diff;
      nearest = p;
    }
  });

  const vMax = 230 * Math.SQRT2;
  const vNow = vMax * Math.sin(dNorm * RAD);
  const tMs = (dNorm / 360) * 20;

  return (
    <div className="space-y-5">
      <div className="book-callout">
        <strong className="block text-[11px] uppercase tracking-wider text-[var(--col-l)] mb-0.5">
          En palabras sencillas · Pablo Alcalde San Miguel, Cap. 12.1–12.2
        </strong>
        En <strong>corriente continua (CC)</strong> la electricidad empuja siempre en un sentido. En{' '}
        <strong>corriente alterna (CA)</strong>, como un enchufe de casa, la tensión y la corriente{' '}
        <strong>cambian de sentido rítmicamente</strong> siguiendo una curva senoidal que nace de una{' '}
        <strong>espira de cable girando dentro de un imán</strong>.
      </div>

      {/* Alternador elemental */}
      <div className="surface space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold">
              Alternador Elemental (Fig. 12.7 del libro)
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Red doméstica: 230 V eficaces · 50 Hz · Vmáx = 325 V · período T = 20 ms
            </p>
          </div>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              onCompleteMission('alt');
              onTogglePlay();
            }}
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{playing ? 'Pausar giro' : 'Reanudar giro'}</span>
          </button>
        </div>

        <div className="canvas-box h-[310px] sm:h-[345px]">
          <canvas ref={cvRef} />
        </div>

        <div className="surface-soft flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="text-[11px] font-bold px-2.5 py-0.5 rounded-md text-white"
                style={{ background: 'var(--col-l)' }}
              >
                Punto {nearest.name} · α = {fmt(dNorm, 0)}°
              </span>
              <span className="mono text-xs text-[var(--ink-muted)]">t = {fmt(tMs, 2)} ms de 20 ms</span>
            </div>
            <p className="text-xs sm:text-sm text-[var(--ink-2)]">{nearest.desc}</p>
          </div>
          <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl px-4 py-2 text-center mono shrink-0 min-w-[146px]">
            <div className="text-[10px] uppercase font-sans font-bold text-[var(--ink-muted)]">
              Tensión instantánea
            </div>
            <div
              className="text-lg font-extrabold"
              style={{
                color: Math.abs(vNow) < 15 ? 'var(--ink-muted)' : vNow > 0 ? 'var(--col-c)' : 'var(--col-i)',
              }}
            >
              {vNow >= 0 ? '+' : '−'}
              {fmt(Math.abs(vNow), 1)} V
            </div>
            <div className="text-[11px] text-[var(--ink-muted)]">325 · sen({fmt(dNorm, 0)}°)</div>
          </div>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
          {ALT_POINTS.map((p) => {
            const diff = Math.min(Math.abs(dNorm - p.deg), 360 - Math.abs(dNorm - p.deg));
            return (
              <button
                key={p.deg}
                type="button"
                className={`chip justify-center text-[11px] py-1.5 ${diff < 18 ? 'selected' : ''}`}
                onClick={() => {
                  onCompleteMission('alt');
                  if (playing) onTogglePlay();
                  degRef.current = p.deg;
                  setDeg(p.deg);
                }}
              >
                {p.name} · {p.deg}°
              </button>
            );
          })}
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-xs font-semibold">
            <span>
              Girar manualmente el ángulo <span className="tex-var">α = ωt</span>
            </span>
            <span className="mono">{fmt(dNorm, 0)}°</span>
          </div>
          <input
            type="range"
            min={0}
            max={360}
            step={1}
            value={Math.round(dNorm)}
            style={{ ['--thumb' as string]: 'var(--col-l)' }}
            onChange={(e) => {
              onCompleteMission('alt');
              if (playing) onTogglePlay();
              const v = Number(e.target.value);
              degRef.current = v;
              setDeg(v);
            }}
          />
        </div>
      </div>

      {/* CC vs CA */}
      <div className="surface space-y-4">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold">
            CC vs. CA: ¿Por qué existe el Valor Eficaz (RMS)? (Cap. 12.3.3–12.3.5)
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            Dos calefactores de 100 Ω: la CA oscila entre ±325 V pero calienta igual que 230 V CC fijos
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="surface-soft flex gap-3.5 items-center">
            <svg width="82" height="86" viewBox="0 0 86 92" className="shrink-0" aria-hidden="true">
              <rect x="6" y="18" width="24" height="54" rx="4" fill="none" stroke="var(--col-v)" strokeWidth="2.2" />
              <text x="18" y="42" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--col-v)">+</text>
              <text x="18" y="60" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--col-v)">−</text>
              <path d="M18 18 V10 H66 V22 M18 72 V80 H66 V68" fill="none" stroke="var(--col-v)" strokeWidth="2" />
              <rect x="52" y="22" width="28" height="46" rx="5" fill="var(--soft-c)" stroke="var(--col-c)" strokeWidth="2.2" />
              <g stroke="var(--col-i)" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.88">
                <path d="M60 32 Q64 28 60 24" />
                <path d="M66 32 Q70 28 66 24" />
                <path d="M72 32 Q76 28 72 24" />
              </g>
              <text x="66" y="50" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--ink)">100 Ω</text>
            </svg>
            <div className="space-y-1">
              <span className="inline-block text-[10.5px] font-bold px-2 py-0.5 rounded bg-[var(--soft-v)]">
                Corriente Continua (CC)
              </span>
              <div className="mono font-extrabold text-sm">230 V fijos · 2,30 A</div>
              <div className="mono text-xs font-bold text-[var(--col-c)]">Calor constante = 529 W</div>
              <p className="text-xs text-[var(--ink-2)]">Un voltímetro de CC mide 230 V.</p>
            </div>
          </div>

          <div className="surface-soft flex gap-3.5 items-center">
            <svg width="82" height="86" viewBox="0 0 86 92" className="shrink-0" aria-hidden="true">
              <circle cx="18" cy="45" r="14" fill="none" stroke="var(--col-i)" strokeWidth="2.2" />
              <path d="M11 45 Q14.5 38 18 45 T25 45" fill="none" stroke="var(--col-i)" strokeWidth="2" />
              <path d="M18 31 V10 H66 V22 M18 59 V80 H66 V68" fill="none" stroke="var(--col-v)" strokeWidth="2" />
              <rect x="52" y="22" width="28" height="46" rx="5" fill="var(--soft-l)" stroke="var(--col-l)" strokeWidth="2.2" />
              <g className="heat-ac" stroke="var(--col-i)" strokeWidth="2" strokeLinecap="round" fill="none">
                <path d="M60 32 Q64 28 60 24" />
                <path d="M66 32 Q70 28 66 24" />
                <path d="M72 32 Q76 28 72 24" />
              </g>
              <text x="66" y="50" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--ink)">100 Ω</text>
            </svg>
            <div className="space-y-1">
              <span className="inline-block text-[10.5px] font-bold px-2 py-0.5 rounded bg-[var(--soft-i)] text-[var(--col-i)]">
                Corriente Alterna (CA)
              </span>
              <div className="mono font-extrabold text-sm">±325 V pico · 230 V eficaz</div>
              <div className="mono text-xs font-bold text-[var(--col-c)]">Calor medio = 529 W (¡igual!)</div>
              <p className="text-xs text-[var(--ink-2)]">
                Por eso <span className="tex">V = Vmáx / √2</span> resume su efecto real.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="surface-soft space-y-1">
            <h3 className="font-extrabold">1. ¿Un enchufe de 230 V llega a 325 V?</h3>
            <p className="text-[var(--ink-2)] leading-relaxed">
              Sí, en cada cresta sube a +325 V y baja a −325 V. Por eso los aislantes de cables y aparatos deben soportar ese pico (Cap. 12.3.2).
            </p>
          </div>
          <div className="surface-soft space-y-1">
            <h3 className="font-extrabold">2. ¿Por qué un voltímetro CC marca 0 V?</h3>
            <p className="text-[var(--ink-2)] leading-relaxed">
              Porque mide el valor medio del ciclo completo (Cap. 12.3.5): la mitad positiva y la negativa se anulan exactamente.
            </p>
          </div>
          <div className="surface-soft space-y-1">
            <h3 className="font-extrabold">3. ¿Por qué la CA ganó a la CC?</h3>
            <p className="text-[var(--ink-2)] leading-relaxed">
              Gracias a los transformadores para transportar energía con menos pérdidas y a motores industriales más simples (Cap. 12.1).
            </p>
          </div>
        </div>
      </div>

      {/* Misiones Interactivas + Mapa */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 surface space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold">Misiones interactivas</h2>
            <span className="mono text-xs font-bold px-2.5 py-0.5 rounded-lg bg-[var(--soft-c)] text-[var(--col-c)]">
              {completedMissions.length} / {MISSIONS.length}
            </span>
          </div>
          <div className="space-y-1.5">
            {MISSIONS.map((m) => {
              const done = completedMissions.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onJumpTab(m.tab)}
                  className="w-full flex items-center gap-2.5 text-left px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] hover:border-[var(--col-c)] transition text-xs cursor-pointer"
                >
                  {done ? (
                    <CheckCircle2 className="w-4 h-4 text-[var(--col-c)] shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
                  )}
                  <span className={done ? 'line-through text-[var(--ink-muted)]' : 'font-semibold'}>
                    {m.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            { tab: 'onda' as TabId, tag: 'Cap. 12.3', title: 'Onda y Analizador', desc: 'Pega cualquier ecuación v(t)/i(t), arrastra el fasor y mira los 4 instrumentos.' },
            { tab: 'desfase' as TabId, tag: 'Caps. 12–14', title: 'Circuitos R-L-C', desc: 'Esquema SVG vivo, 3 triángulos semejantes y curva de resonancia I(f).' },
            { tab: 'paralelo' as TabId, tag: 'Cap. 14', title: 'Paralelo y Complejos', desc: 'Paralelogramo exacto, suma a+jb paso a paso y S = V·I*.' },
            { tab: 'potencia' as TabId, tag: 'Caps. 13–14', title: 'cos φ y Cables', desc: 'Constructor de cargas, Vaso de Energía, condensadores y sección Cu/Al.' },
            { tab: 'trifasica' as TabId, tag: 'Cap. 15', title: 'Trifásica Y / Δ', desc: '3 ondas a 120°, desequilibrio en neutro y relación PΔ = 3·PY.' },
            { tab: 'quiz' as TabId, tag: 'Examen', title: 'Reto y Práctica', desc: '14 preguntas antitrampas + generador infinito de ejercicios.' },
          ].map((card) => (
            <button key={card.tab} type="button" className="type-card space-y-1.5" onClick={() => onJumpTab(card.tab)}>
              <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--soft-c)] text-[var(--col-c)]">
                {card.tag}
              </span>
              <div className="text-sm font-extrabold">{card.title}</div>
              <p className="text-xs text-[var(--ink-2)] leading-snug">{card.desc}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

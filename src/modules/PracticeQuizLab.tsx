import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { QUIZ_DATA, QuizCategory, TabId } from '../data/quiz';
import { fmt } from '../engine/complex';
import { PracticeCategory, PracticeProblem, generatePracticeProblem } from '../engine/practiceGen';

interface PracticeQuizLabProps {
  onJumpPreset: (tab: TabId, preset?: string) => void;
}

export function PracticeQuizLab({ onJumpPreset }: PracticeQuizLabProps) {
  const [subMode, setSubMode] = useState<'quiz' | 'gen'>('quiz');

  // Quiz
  const [filter, setFilter] = useState<'all' | QuizCategory>('all');
  const [picks, setPicks] = useState<(number | null)[]>(() => new Array(QUIZ_DATA.length).fill(null));

  // Generador infinito
  const [genCat, setGenCat] = useState<PracticeCategory>('onda');
  const [prob, setProb] = useState<PracticeProblem>(() => generatePracticeProblem('onda'));
  const [ans, setAns] = useState('');
  const [status, setStatus] = useState<'idle' | 'ok' | 'bad'>('idle');
  const [showHint, setShowHint] = useState(false);
  const [showSol, setShowSol] = useState(false);
  const [streak, setStreak] = useState(0);

  const hits = picks.reduce<number>((acc, p, i) => (p === QUIZ_DATA[i].ok ? acc + 1 : acc), 0);

  const nextProblem = (cat: PracticeCategory = genCat) => {
    setGenCat(cat);
    setProb(generatePracticeProblem(cat));
    setAns('');
    setStatus('idle');
    setShowHint(false);
    setShowSol(false);
  };

  const checkAnswer = () => {
    const val = parseFloat(ans.replace(',', '.'));
    if (Number.isNaN(val)) return;
    const tol = Math.max(0.05, Math.abs(prob.answer) * (prob.tolerancePct / 100));
    if (Math.abs(val - prob.answer) <= tol) {
      setStatus('ok');
      setShowSol(true);
      setStreak((s) => s + 1);
    } else {
      setStatus('bad');
      setStreak(0);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="surface flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold">Reto Antitrampas y Práctica Infinita</h2>
          <p className="text-xs text-[var(--ink-muted)]">14 preguntas clave de examen + generador ilimitado de problemas numéricos</p>
        </div>
        <div className="seg-group">
          <button type="button" className={`seg-btn ${subMode === 'quiz' ? 'active' : ''}`} onClick={() => setSubMode('quiz')}>
            Reto Antitrampas (14)
          </button>
          <button type="button" className={`seg-btn ${subMode === 'gen' ? 'active' : ''}`} onClick={() => setSubMode('gen')}>
            Generador de Problemas
          </button>
        </div>
      </div>

      {subMode === 'quiz' ? (
        <div className="space-y-4">
          <div className="surface flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {([
                ['all', 'Todas (14)'],
                ['onda', 'Onda y RMS'],
                ['rlc', 'RLC y Desfase'],
                ['paralelo', 'Paralelo'],
                ['potencia', 'Potencias'],
                ['trifasica', 'Trifásica'],
              ] as ['all' | QuizCategory, string][]).map(([k, lbl]) => (
                <button key={k} type="button" className={`chip py-1 text-[11.5px] ${filter === k ? 'selected' : ''}`} onClick={() => setFilter(k)}>
                  {lbl}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <span className="mono text-xs font-bold px-3 py-1 rounded-lg bg-[var(--soft-c)] text-[var(--col-c)]">
                {hits} / {QUIZ_DATA.length}
              </span>
              <button type="button" className="chip py-1 text-xs" onClick={() => setPicks(new Array(QUIZ_DATA.length).fill(null))}>
                Reiniciar
              </button>
            </div>
          </div>

          <div className="space-y-3.5">
            {QUIZ_DATA.map((item, idx) => {
              if (filter !== 'all' && item.cat !== filter) return null;
              const pick = picks[idx];
              return (
                <div key={idx} className="surface space-y-3">
                  <div className="text-sm font-bold leading-snug">
                    <span className="mono text-[var(--col-c)] mr-1.5">{idx + 1}.</span>
                    {item.q}
                  </div>
                  <div className="space-y-2">
                    {item.opts.map((txt, oIdx) => {
                      let bg = 'var(--bg-soft)';
                      let bc = 'var(--border)';
                      if (pick !== null) {
                        if (oIdx === item.ok) { bg = 'var(--soft-c)'; bc = 'var(--col-c)'; }
                        else if (oIdx === pick) { bg = 'var(--soft-i)'; bc = 'var(--col-i)'; }
                      }
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() => setPicks((prev) => prev.map((v, i) => (i === idx ? oIdx : v)))}
                          className="w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-medium cursor-pointer transition"
                          style={{ background: bg, borderColor: bc }}
                        >
                          {txt}
                        </button>
                      );
                    })}
                  </div>
                  {pick !== null && (
                    <div
                      className="p-3 rounded-xl text-xs flex flex-wrap items-center justify-between gap-2 border"
                      style={{
                        background: pick === item.ok ? 'var(--soft-c)' : 'var(--soft-i)',
                        borderColor: pick === item.ok ? 'var(--col-c)' : 'var(--col-i)',
                      }}
                    >
                      <span className="flex-1 min-w-[240px]">
                        <strong>{pick === item.ok ? '¡Correcto!' : 'Revisa este punto:'}</strong> {item.why}
                      </span>
                      {item.go && (
                        <button
                          type="button"
                          className="chip py-1 px-2.5 text-[11px] bg-[var(--bg-card)] text-[var(--ink)]"
                          onClick={() => onJumpPreset(item.go!.tab, item.go!.preset)}
                        >
                          Verlo en el simulador →
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="surface space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {([
                ['onda', 'Onda y RMS'],
                ['serie', 'Serie RLC'],
                ['paralelo', 'Paralelo'],
                ['potencia', 'Potencias'],
                ['trifasica', 'Trifásica'],
              ] as [PracticeCategory, string][]).map(([k, lbl]) => (
                <button key={k} type="button" className={`chip py-1 text-xs ${genCat === k ? 'selected' : ''}`} onClick={() => nextProblem(k)}>
                  {lbl}
                </button>
              ))}
            </div>
            <span className="mono text-xs font-bold px-3 py-1 rounded-lg bg-[var(--soft-l)] text-[var(--col-l)]">
              Racha: {streak}
            </span>
          </div>

          <div className="surface-soft space-y-3">
            <p className="text-sm sm:text-base font-bold leading-relaxed">{prob.prompt}</p>
            <form
              className="flex flex-wrap gap-2 items-center"
              onSubmit={(e) => {
                e.preventDefault();
                checkAnswer();
              }}
            >
              <input
                type="text"
                value={ans}
                onChange={(e) => setAns(e.target.value)}
                placeholder={`Tu respuesta (${prob.unit})`}
                className="num-field mono text-sm py-2 px-3 w-48"
              />
              <span className="mono text-sm font-bold">{prob.unit}</span>
              <button type="submit" className="btn-primary">Comprobar</button>
              <button type="button" className="chip py-1.5 text-xs" onClick={() => setShowHint((h) => !h)}>
                {showHint ? 'Ocultar pista' : 'Pista'}
              </button>
              <button type="button" className="chip py-1.5 text-xs" onClick={() => setShowSol((s) => !s)}>
                Ver solución
              </button>
              <button type="button" className="chip py-1.5 text-xs" onClick={() => nextProblem()}>
                <RefreshCw className="w-3.5 h-3.5" /> Nuevo
              </button>
            </form>

            {showHint && (
              <div className="text-xs text-[var(--ink-2)] p-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)]">
                <strong>Pista:</strong> {prob.hint}
              </div>
            )}

            {status === 'ok' && (
              <div className="p-3 rounded-xl text-xs bg-[var(--soft-c)] border border-[var(--col-c)] font-semibold">
                ¡Exacto! Resultado esperado: <span className="mono">{fmt(prob.answer, 2)} {prob.unit}</span>.
              </div>
            )}
            {status === 'bad' && (
              <div className="p-3 rounded-xl text-xs bg-[var(--soft-i)] border border-[var(--col-i)]">
                No coincide todavía. Revisa la pista o pulsa "Ver solución" para aprender el paso a paso.
              </div>
            )}

            {showSol && (
              <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border)] text-xs space-y-1">
                <div className="font-bold text-[var(--col-c)]">Resolución paso a paso ({fmt(prob.answer, 2)} {prob.unit}):</div>
                <ol className="list-decimal pl-4 space-y-1 text-[var(--ink-2)]">
                  {prob.steps.map((st, i) => (
                    <li key={i}>{st}</li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

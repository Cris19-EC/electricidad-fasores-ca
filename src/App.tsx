import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Check, Moon, Share2, Sun } from 'lucide-react';
import { CheatSheetModal } from './components/CheatSheetModal';
import { TabId } from './data/quiz';
import { useLocalStorage } from './hooks/useLocalStorage';
import { HomeAlternator, MISSIONS } from './modules/HomeAlternator';
import { WavePhasorLab } from './modules/WavePhasorLab';
import { SeriesRlcLab } from './modules/SeriesRlcLab';
import { ParallelComplexLab } from './modules/ParallelComplexLab';
import { PowerBuilderLab } from './modules/PowerBuilderLab';
import { ThreePhaseLab } from './modules/ThreePhaseLab';
import { PracticeQuizLab } from './modules/PracticeQuizLab';

const TABS: { id: TabId; label: string }[] = [
  { id: 'inicio', label: '0. Desde Cero' },
  { id: 'onda', label: '1. Onda y Analizador' },
  { id: 'desfase', label: '2. Circuitos R-L-C' },
  { id: 'paralelo', label: '3. Paralelo y Complejos' },
  { id: 'potencia', label: '4. Instalaciones, cos φ y Cables' },
  { id: 'trifasica', label: '5. Trifásica Y / Δ' },
  { id: 'quiz', label: '6. Reto y Práctica' },
];

function readTabFromHash(): TabId {
  const m = window.location.hash.match(/tab=([a-z]+)/);
  if (m && TABS.some((t) => t.id === m[1])) return m[1] as TabId;
  return 'inicio';
}

export function App() {
  const [tab, setTab] = useState<TabId>(() => readTabFromHash());
  const [dark, setDark] = useLocalStorage<boolean>('efca-dark', false);
  const [missions, setMissions] = useLocalStorage<string[]>('efca-missions', []);
  const [playing, setPlaying] = useState(true);
  const [cheatOpen, setCheatOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [jumpPreset, setJumpPreset] = useState<{ tab: TabId; preset?: string; nonce: number } | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  const selectTab = useCallback((next: TabId) => {
    setTab(next);
    window.history.replaceState(null, '', `#tab=${next}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleCompleteMission = useCallback(
    (id: string) => {
      setMissions((prev) => (prev.includes(id) ? prev : [...prev, id]));
    },
    [setMissions],
  );

  const handleJumpPreset = useCallback(
    (targetTab: TabId, preset?: string) => {
      setJumpPreset({ tab: targetTab, preset, nonce: Date.now() });
      selectTab(targetTab);
    },
    [selectTab],
  );

  // Atajos de teclado: 1–7 pestañas, Espacio pausa/reanuda, G chuleta, Esc cierra
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) return;
      if (e.key === 'Escape') {
        setCheatOpen(false);
        return;
      }
      if (e.key.toLowerCase() === 'g') {
        setCheatOpen((v) => !v);
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
        return;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= TABS.length) {
        selectTab(TABS[num - 1].id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectTab]);

  const copyShareUrl = () => {
    const url = `${window.location.origin}${window.location.pathname}#tab=${tab}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header
        className="sticky top-0 z-40 border-b border-[var(--border)] backdrop-blur-md"
        style={{ backgroundColor: 'var(--header-bg)' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{ background: 'var(--ink)', color: 'var(--bg-card)' }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9" opacity="0.38" />
                  <line x1="12" y1="12" x2="18.5" y2="7.5" />
                  <polyline points="15 7 18.5 7.5 18 11" />
                </svg>
              </div>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-extrabold tracking-tight truncate">
                  Electricidad, Fasores y CA
                </h1>
                <p className="text-[11px] text-[var(--ink-muted)] truncate">
                  <em>Electrotecnia</em> · Pablo Alcalde San Miguel (4ª ed., Caps. 12–15) · Misiones {missions.length}/{MISSIONS.length}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button type="button" className="chip px-2.5 py-1.5 text-xs" onClick={copyShareUrl} title="Copiar enlace directo a esta pestaña">
                {copied ? <Check className="w-3.5 h-3.5 text-[var(--col-c)]" /> : <Share2 className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{copied ? 'Copiado' : 'Compartir'}</span>
              </button>
              <button type="button" className="chip px-2.5 py-1.5 text-xs" onClick={() => setCheatOpen(true)} title="Chuleta y Glosario (tecla G)">
                <BookOpen className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Chuleta</span>
              </button>
              <button type="button" className="chip px-2.5 py-1.5 text-xs" onClick={() => setDark((d) => !d)} title="Cambiar tema">
                {dark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{dark ? 'Claro' : 'Oscuro'}</span>
              </button>
            </div>
          </div>

          <nav className="flex gap-1.5 overflow-x-auto no-scrollbar pb-2.5" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={`nav-pill ${tab === t.id ? 'active' : ''}`}
                onClick={() => selectTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-6">
        {tab === 'inicio' && (
          <HomeAlternator
            dark={dark}
            playing={playing}
            onTogglePlay={() => setPlaying((p) => !p)}
            onJumpTab={selectTab}
            completedMissions={missions}
            onCompleteMission={handleCompleteMission}
          />
        )}
        {tab === 'onda' && (
          <WavePhasorLab
            dark={dark}
            playing={playing}
            onTogglePlay={() => setPlaying((p) => !p)}
            presetKey={jumpPreset?.tab === 'onda' ? jumpPreset.preset : undefined}
            onCompleteMission={handleCompleteMission}
          />
        )}
        {tab === 'desfase' && (
          <SeriesRlcLab
            dark={dark}
            playing={playing}
            onTogglePlay={() => setPlaying((p) => !p)}
            presetKey={jumpPreset?.tab === 'desfase' ? jumpPreset.preset : undefined}
            onJumpTab={selectTab}
            onCompleteMission={handleCompleteMission}
          />
        )}
        {tab === 'paralelo' && (
          <ParallelComplexLab
            dark={dark}
            presetKey={jumpPreset?.tab === 'paralelo' ? jumpPreset.preset : undefined}
            onCompleteMission={handleCompleteMission}
          />
        )}
        {tab === 'potencia' && (
          <PowerBuilderLab
            dark={dark}
            presetKey={jumpPreset?.tab === 'potencia' ? jumpPreset.preset : undefined}
            onCompleteMission={handleCompleteMission}
          />
        )}
        {tab === 'trifasica' && (
          <ThreePhaseLab
            dark={dark}
            playing={playing}
            onTogglePlay={() => setPlaying((p) => !p)}
            presetKey={jumpPreset?.tab === 'trifasica' ? jumpPreset.preset : undefined}
            onCompleteMission={handleCompleteMission}
          />
        )}
        {tab === 'quiz' && <PracticeQuizLab onJumpPreset={handleJumpPreset} />}
      </main>

      <footer className="border-t border-[var(--border)] py-4 px-4 text-center text-xs text-[var(--ink-muted)]">
        <strong>Electricidad, Fasores y CA</strong> · Plataforma interactiva basada en <em>Electrotecnia</em> (4ª ed., Paraninfo) de{' '}
        <strong>Pablo Alcalde San Miguel</strong> (Caps. 12–15) · Atajos: teclas <span className="mono">1–7</span>, <span className="mono">Espacio</span>, <span className="mono">G</span>.
      </footer>

      <CheatSheetModal open={cheatOpen} onClose={() => setCheatOpen(false)} />
    </div>
  );
}
export default App;

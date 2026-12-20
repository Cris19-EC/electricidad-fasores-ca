import { X } from 'lucide-react';
import { GLOSSARY_SECTIONS } from '../data/glossary';

interface CheatSheetModalProps {
  open: boolean;
  onClose: () => void;
}

export function CheatSheetModal({ open, onClose }: CheatSheetModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cheat-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[var(--bg-card)] border border-[var(--border-strong)] rounded-2xl shadow-2xl w-full max-w-4xl max-h-[86vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between gap-3">
          <div>
            <h2 id="cheat-title" className="text-base font-extrabold">
              Chuleta de Fórmulas y Glosario (Alcalde San Miguel, Caps. 12–15)
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Significado cotidiano, fórmula del libro y unidad de cada símbolo · Pulsa Esc o G para cerrar
            </p>
          </div>
          <button type="button" onClick={onClose} className="chip px-3 py-1.5 text-xs flex items-center gap-1">
            <span>Cerrar</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {GLOSSARY_SECTIONS.map((sec) => (
            <div key={sec.title} className="space-y-2">
              <h3 className="text-sm font-extrabold" style={{ color: sec.colorVar }}>
                {sec.title}
              </h3>
              <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-[var(--bg-soft)] text-[var(--ink-muted)] uppercase text-[10.5px] tracking-wider">
                      <th className="text-left px-3 py-2 font-bold">Símbolo</th>
                      <th className="text-left px-3 py-2 font-bold">En palabras sencillas</th>
                      <th className="text-left px-3 py-2 font-bold">Fórmula</th>
                      <th className="text-left px-3 py-2 font-bold">Unidad</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sec.rows.map((r) => (
                      <tr key={r.sym} className="border-t border-[var(--border)]">
                        <td className="px-3 py-2 font-mono font-bold whitespace-nowrap">{r.sym}</td>
                        <td className="px-3 py-2 text-[var(--ink-2)]">{r.desc}</td>
                        <td className="px-3 py-2 font-mono whitespace-nowrap">{r.formula}</td>
                        <td className="px-3 py-2 whitespace-nowrap text-[var(--ink-muted)]">{r.unit}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

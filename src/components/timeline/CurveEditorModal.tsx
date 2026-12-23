import { useRef, useState } from 'react';
import { EASING_PRESETS } from '../../core/constants';
import { parseCubicBezier } from '../../core/animationEngine';
import { Modal } from '../ui/Primitives';

export function CurveEditorModal({
  value,
  onApply,
  onClose,
}: {
  value: string;
  onApply: (easing: string) => void;
  onClose: () => void;
}) {
  const initial = parseCubicBezier(value) || [0.22, 1, 0.36, 1];
  const [p, setP] = useState<[number, number, number, number]>(initial);
  const svgRef = useRef<SVGSVGElement>(null);

  const size = 220;
  const pad = 28;
  const inner = size - pad * 2;
  const toX = (x: number) => pad + x * inner;
  const toY = (y: number) => size - pad - y * inner;

  const startDrag = (handle: 1 | 2) => (e: React.MouseEvent) => {
    e.preventDefault();
    const onMove = (ev: MouseEvent) => {
      const r = svgRef.current?.getBoundingClientRect();
      if (!r) return;
      const nx = Math.max(0, Math.min(1, (ev.clientX - r.left - pad) / inner));
      const ny = Math.max(-0.5, Math.min(1.5, (size - pad - (ev.clientY - r.top)) / inner));
      setP((prev) =>
        handle === 1
          ? [Number(nx.toFixed(2)), Number(ny.toFixed(2)), prev[2], prev[3]]
          : [prev[0], prev[1], Number(nx.toFixed(2)), Number(ny.toFixed(2))]
      );
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const cssValue = `cubic-bezier(${p[0]}, ${p[1]}, ${p[2]}, ${p[3]})`;

  return (
    <Modal title="Éditeur graphique de courbe (Bézier)" subtitle="Faites glisser les poignées pour sculpter l’accélération et la décélération." onClose={onClose}>
      <div className="p-5 flex flex-col sm:flex-row gap-6 items-center">
        <div className="flex flex-col items-center gap-2 shrink-0">
          <svg ref={svgRef} width={size} height={size} className="rounded-xl border" style={{ background: 'var(--k-bg-input)', borderColor: 'var(--k-border)' }}>
            {/* Grille */}
            <rect x={pad} y={pad} width={inner} height={inner} fill="none" stroke="rgba(148,163,184,0.16)" strokeDasharray="3 3" />
            <line x1={toX(0)} y1={toY(0)} x2={toX(1)} y2={toY(1)} stroke="rgba(148,163,184,0.25)" strokeDasharray="4 4" />
            {/* Tangentes */}
            <line x1={toX(0)} y1={toY(0)} x2={toX(p[0])} y2={toY(p[1])} stroke="#22d3ee" strokeWidth={1.5} />
            <line x1={toX(1)} y1={toY(1)} x2={toX(p[2])} y2={toY(p[3])} stroke="#a855f7" strokeWidth={1.5} />
            {/* Courbe */}
            <path
              d={`M ${toX(0)} ${toY(0)} C ${toX(p[0])} ${toY(p[1])}, ${toX(p[2])} ${toY(p[3])}, ${toX(1)} ${toY(1)}`}
              fill="none"
              stroke="#6366f1"
              strokeWidth={3}
            />
            {/* Points */}
            <circle cx={toX(p[0])} cy={toY(p[1])} r={7} fill="#22d3ee" className="cursor-grab" onMouseDown={startDrag(1)} />
            <circle cx={toX(p[2])} cy={toY(p[3])} r={7} fill="#a855f7" className="cursor-grab" onMouseDown={startDrag(2)} />
          </svg>
          <div className="font-mono-num text-[11px] px-2.5 py-1 rounded border" style={{ borderColor: 'var(--k-border)', color: 'var(--k-cyan)' }}>
            {cssValue}
          </div>
        </div>

        <div className="flex-1 flex flex-col gap-3 w-full">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--k-text-muted)' }}>
            Courbes prédéfinies
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {EASING_PRESETS.map((ep) => (
              <button
                key={ep.id}
                type="button"
                onClick={() => ep.bezier && setP(ep.bezier)}
                className="px-2.5 py-1.5 rounded-lg border text-[11px] text-left hover:border-indigo-500 cursor-pointer"
                style={{ background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)' }}
              >
                {ep.label}
              </button>
            ))}
          </div>

          {/* Aperçu visuel animé */}
          <div className="p-3 rounded-lg border relative overflow-hidden" style={{ background: 'var(--k-bg-input)', borderColor: 'var(--k-border)' }}>
            <div className="text-[10px] mb-2" style={{ color: 'var(--k-text-muted)' }}>Aperçu du mouvement</div>
            <div className="h-6 flex items-center">
              <div
                key={cssValue}
                className="w-5 h-5 rounded-full bg-indigo-500 shadow-lg"
                style={{
                  animation: `k-curve-demo 1.2s ${cssValue} infinite alternate`,
                }}
              />
            </div>
            <style>{`@keyframes k-curve-demo { from { transform: translateX(0px); } to { transform: translateX(220px); } }`}</style>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-lg border text-[11.5px] cursor-pointer" style={{ borderColor: 'var(--k-border)' }}>
              Annuler
            </button>
            <button
              type="button"
              onClick={() => { onApply(cssValue); onClose(); }}
              className="px-4 py-1.5 rounded-lg text-[11.5px] font-semibold text-white cursor-pointer"
              style={{ background: 'var(--k-accent)' }}
            >
              Appliquer la courbe
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

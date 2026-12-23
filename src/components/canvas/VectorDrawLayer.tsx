import { useState } from 'react';
import { uid } from '../../core/utils';
import { useStudioStore } from '../../store/useStudioStore';

export function VectorDrawLayer({ width, height }: { width: number; height: number }) {
  const vectorTool = useStudioStore((s) => s.vectorTool);
  const setVectorTool = useStudioStore((s) => s.setVectorTool);
  const addElement = useStudioStore((s) => s.addElement);

  const [start, setStart] = useState<{ x: number; y: number } | null>(null);
  const [curr, setCurr] = useState<{ x: number; y: number } | null>(null);
  const [points, setPoints] = useState<Array<{ x: number; y: number }>>([]);

  const getPos = (e: React.MouseEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const scaleX = width / r.width;
    const scaleY = height / r.height;
    return { x: Math.round((e.clientX - r.left) * scaleX), y: Math.round((e.clientY - r.top) * scaleY) };
  };

  const commitShape = (x1: number, y1: number, x2: number, y2: number, pathOverride?: string) => {
    const left = Math.min(x1, x2);
    const top = Math.min(y1, y2);
    const w = Math.max(24, Math.abs(x2 - x1));
    const h = Math.max(24, Math.abs(y2 - y1));

    let d = pathOverride || '';
    if (!d) {
      if (vectorTool === 'rect') d = `M 0 0 H ${w} V ${h} H 0 Z`;
      else if (vectorTool === 'circle' || vectorTool === 'ellipse') {
        const rx = w / 2;
        const ry = vectorTool === 'circle' ? w / 2 : h / 2;
        d = `M ${rx} 0 A ${rx} ${ry} 0 1 0 ${rx} ${ry * 2} A ${rx} ${ry} 0 1 0 ${rx} 0 Z`;
      } else if (vectorTool === 'line') {
        d = `M ${x1 - left} ${y1 - top} L ${x2 - left} ${y2 - top}`;
      } else if (vectorTool === 'arrow') {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const ang = Math.atan2(dy, dx);
        const ax = x2 - left;
        const ay = y2 - top;
        d = `M ${x1 - left} ${y1 - top} L ${ax} ${ay} M ${ax} ${ay} L ${ax - 12 * Math.cos(ang - 0.5)} ${ay - 12 * Math.sin(ang - 0.5)} M ${ax} ${ay} L ${ax - 12 * Math.cos(ang + 0.5)} ${ay - 12 * Math.sin(ang + 0.5)}`;
      } else if (vectorTool === 'polygon') {
        const cx = w / 2, cy = h / 2, r = Math.min(w, h) / 2;
        const pts = Array.from({ length: 6 }, (_, i) => {
          const a = (Math.PI / 3) * i - Math.PI / 2;
          return `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
        });
        d = `M ${pts.join(' L ')} Z`;
      } else if (vectorTool === 'star') {
        const cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2, r = R * 0.44;
        const pts = Array.from({ length: 10 }, (_, i) => {
          const rad = i % 2 === 0 ? R : r;
          const a = (Math.PI / 5) * i - Math.PI / 2;
          return `${(cx + rad * Math.cos(a)).toFixed(1)} ${(cy + rad * Math.sin(a)).toFixed(1)}`;
        });
        d = `M ${pts.join(' L ')} Z`;
      }
    }

    const isStrokeOnly = vectorTool === 'line' || vectorTool === 'arrow' || vectorTool === 'freehand' || vectorTool === 'pen';
    addElement('shape', undefined, {
      name: `Forme (${vectorTool})`,
      styles: {
        position: 'absolute',
        left: `${left}px`,
        top: `${top}px`,
        width: `${w}px`,
        height: `${h}px`,
        zIndex: 25,
      },
      content: {
        vector: {
          kind: vectorTool === 'none' ? 'rect' : vectorTool === 'pen' ? 'path' : vectorTool,
          viewBox: `0 0 ${w} ${h}`,
          paths: [
            {
              id: uid('p'),
              d,
              fill: isStrokeOnly ? 'none' : '#6366f1',
              stroke: '#22d3ee',
              strokeWidth: isStrokeOnly ? 3 : 2,
            },
          ],
        },
      },
    });
  };

  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    e.stopPropagation();
    const pos = getPos(e);
    if (vectorTool === 'pen') {
      setPoints((prev) => [...prev, pos]);
      return;
    }
    setStart(pos);
    setCurr(pos);
    if (vectorTool === 'freehand') setPoints([pos]);
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!start) return;
    const pos = getPos(e);
    setCurr(pos);
    if (vectorTool === 'freehand') setPoints((prev) => [...prev, pos]);
  };

  const handleMouseUp = () => {
    if (vectorTool === 'pen') return;
    if (!start || !curr) return;
    if (vectorTool === 'freehand' && points.length > 2) {
      const xs = points.map((p) => p.x);
      const ys = points.map((p) => p.y);
      const minX = Math.min(...xs), minY = Math.min(...ys);
      const maxX = Math.max(...xs), maxY = Math.max(...ys);
      const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x - minX} ${p.y - minY}`).join(' ');
      commitShape(minX, minY, maxX, maxY, d);
    } else {
      commitShape(start.x, start.y, curr.x, curr.y);
    }
    setStart(null);
    setCurr(null);
    setPoints([]);
    setVectorTool('none');
  };

  const finishPen = () => {
    if (points.length < 2) {
      setPoints([]);
      setVectorTool('none');
      return;
    }
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const minX = Math.min(...xs), minY = Math.min(...ys);
    const maxX = Math.max(...xs), maxY = Math.max(...ys);
    const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x - minX} ${p.y - minY}`).join(' ');
    commitShape(minX, minY, maxX, maxY, d);
    setPoints([]);
    setVectorTool('none');
  };

  return (
    <div className="absolute inset-0 z-50">
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${width} ${height}`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onDoubleClick={finishPen}
        className="w-full h-full cursor-crosshair bg-indigo-500/5"
      >
        {start && curr && vectorTool !== 'freehand' && (
          <rect
            x={Math.min(start.x, curr.x)}
            y={Math.min(start.y, curr.y)}
            width={Math.abs(curr.x - start.x)}
            height={Math.abs(curr.y - start.y)}
            fill="rgba(99,102,241,0.2)"
            stroke="#22d3ee"
            strokeDasharray="4 3"
            strokeWidth={2}
          />
        )}
        {points.length > 0 && (
          <>
            <path
              d={points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')}
              fill="none"
              stroke="#22d3ee"
              strokeWidth={2.5}
            />
            {vectorTool === 'pen' && points.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={4} fill="#fff" stroke="#6366f1" strokeWidth={2} />)}
          </>
        )}
      </svg>
      {vectorTool === 'pen' && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-slate-900/95 border border-cyan-400/50 rounded-full px-3 py-1 text-[11px] text-cyan-200 flex items-center gap-2 shadow-lg">
          <span>Cliquez pour ajouter des points • Double-cliquez pour valider</span>
          <button type="button" onClick={finishPen} className="px-2 py-0.5 rounded bg-cyan-500 text-slate-950 font-semibold cursor-pointer">
            Terminer
          </button>
        </div>
      )}
    </div>
  );
}

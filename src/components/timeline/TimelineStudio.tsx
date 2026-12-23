import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Diamond,
  Eye,
  EyeOff,
  Flag,
  Lock,
  Pause,
  Play,
  Plus,
  Repeat,
  SkipBack,
  SkipForward,
  Square,
  Trash2,
  Unlock,
  X,
  Activity,
} from 'lucide-react';
import { ANIMATABLE_PROPERTIES } from '../../core/constants';
import { formatMs } from '../../core/utils';
import { selectActivePage, useStudioStore } from '../../store/useStudioStore';
import type { AnimatableProperty } from '../../types/studio';
import { CurveEditorModal } from './CurveEditorModal';

export function TimelineStudio() {
  const page = useStudioStore(selectActivePage);
  const selectedIds = useStudioStore((s) => s.selectedNodeIds);
  const activeSequenceId = useStudioStore((s) => s.activeSequenceId);
  const timeMs = useStudioStore((s) => s.timelineTimeMs);
  const playing = useStudioStore((s) => s.timelinePlaying);
  const loop = useStudioStore((s) => s.timelineLoop);
  const pxPerSec = useStudioStore((s) => s.timelineZoom);
  const speed = useStudioStore((s) => s.timelineSpeed);
  const layout = useStudioStore((s) => s.layout);

  const setActiveSequence = useStudioStore((s) => s.setActiveSequence);
  const addSequence = useStudioStore((s) => s.addSequence);
  const deleteSequence = useStudioStore((s) => s.deleteSequence);
  const updateSequence = useStudioStore((s) => s.updateSequence);
  const addTrack = useStudioStore((s) => s.addTimelineTrack);
  const deleteTrack = useStudioStore((s) => s.deleteTimelineTrack);
  const toggleTrackFlag = useStudioStore((s) => s.toggleTrackFlag);
  const addKeyframe = useStudioStore((s) => s.addKeyframe);
  const updateKeyframe = useStudioStore((s) => s.updateKeyframe);
  const deleteKeyframe = useStudioStore((s) => s.deleteKeyframe);
  const addMarker = useStudioStore((s) => s.addTimelineMarker);
  const setTime = useStudioStore((s) => s.setTimelineTime);
  const setPlaying = useStudioStore((s) => s.setTimelinePlaying);
  const setZoom = useStudioStore((s) => s.setTimelineZoom);
  const setSpeed = useStudioStore((s) => s.setTimelineSpeed);
  const setLoop = useStudioStore((s) => s.setTimelineLoop);
  const updateLayout = useStudioStore((s) => s.updateLayout);

  const [newProp, setNewProp] = useState<AnimatableProperty>('translateY');
  const [selectedKf, setSelectedKf] = useState<{ trackId: string; kfId: string } | null>(null);
  const [curveOpen, setCurveOpen] = useState(false);

  const seq = page?.sequences.find((s) => s.id === activeSequenceId) || page?.sequences[0] || null;
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef<number>(0);

  // Boucle de lecture réelle 60fps
  useEffect(() => {
    if (!playing || !seq) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }
    lastRef.current = performance.now();
    const tick = (now: number) => {
      const dt = (now - lastRef.current) * speed;
      lastRef.current = now;
      const cur = useStudioStore.getState().timelineTimeMs;
      let next = cur + dt;
      if (next >= seq.duration) {
        if (loop) next = 0;
        else {
          setTime(seq.duration);
          setPlaying(false);
          return;
        }
      }
      setTime(next);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, seq, speed, loop, setTime, setPlaying]);

  if (!page || !layout.timelineVisible) return null;

  const pxForTime = (ms: number) => (ms / 1000) * pxPerSec;
  const timeForPx = (px: number) => Math.max(0, Math.min(seq?.duration || 3000, Math.round((px / pxPerSec) * 1000)));
  const totalWidth = seq ? Math.max(900, pxForTime(seq.duration) + 120) : 900;

  const selectedTrack = selectedKf && seq ? seq.tracks.find((t) => t.id === selectedKf.trackId) : null;
  const activeKfObj = selectedTrack?.keyframes.find((k) => k.id === selectedKf?.kfId) || null;

  const startScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const update = (clientX: number) => setTime(timeForPx(clientX - rect.left));
    update(e.clientX);
    const onMove = (ev: MouseEvent) => update(ev.clientX);
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const startDragKf = (trackId: string, kfId: string, origTime: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedKf({ trackId, kfId });
    if (!seq) return;
    const startX = e.clientX;
    const onMove = (ev: MouseEvent) => {
      const dtMs = ((ev.clientX - startX) / pxPerSec) * 1000;
      const nextTime = Math.max(0, Math.min(seq.duration, Math.round(origTime + dtMs)));
      updateKeyframe(seq.id, trackId, kfId, { time: nextTime }, true);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const startResizeHeight = (e: React.MouseEvent) => {
    e.preventDefault();
    const startY = e.clientY;
    const startH = layout.timelineHeight;
    const onMove = (ev: MouseEvent) => {
      updateLayout({ timelineHeight: Math.max(170, Math.min(520, startH - (ev.clientY - startY))) });
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div
      className="shrink-0 border-t flex flex-col relative select-none z-20"
      style={{ height: layout.timelineHeight, background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}
    >
      <div onMouseDown={startResizeHeight} className="h-1 w-full absolute top-[-2px] left-0 cursor-row-resize hover:bg-indigo-500/60 z-30" />

      {/* Barre de contrôle supérieure */}
      <div className="h-[36px] px-2.5 border-b flex items-center justify-between gap-2 shrink-0" style={{ borderColor: 'var(--k-border-subtle)', background: 'var(--k-bg-panel-alt)' }}>
        {/* Séquences */}
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--k-cyan)' }}>
            Timeline
          </span>
          <select
            value={seq?.id || ''}
            onChange={(e) => setActiveSequence(e.target.value)}
            className="k-input h-6 px-1.5 text-[11px] max-w-[180px]"
          >
            {page.sequences.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => addSequence(`Séquence ${page.sequences.length + 1}`)}
            className="h-6 px-1.5 rounded border text-[10px] flex items-center gap-0.5 hover:bg-[var(--k-bg-hover)] cursor-pointer"
            style={{ borderColor: 'var(--k-border)' }}
            title="Nouvelle séquence"
          >
            <Plus className="w-3 h-3" /> Scène
          </button>
          {seq && page.sequences.length > 0 && (
            <button
              type="button"
              onClick={() => deleteSequence(seq.id)}
              className="w-6 h-6 rounded hover:bg-rose-500/20 text-rose-400 flex items-center justify-center cursor-pointer"
              title="Supprimer séquence"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Transport */}
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => setTime(0)} className="w-6 h-6 rounded hover:bg-[var(--k-bg-hover)] flex items-center justify-center cursor-pointer" title="Début">
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => setTime(Math.max(0, timeMs - 50))} className="w-6 h-6 rounded hover:bg-[var(--k-bg-hover)] flex items-center justify-center cursor-pointer" title="Image précédente">
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!seq}
            onClick={() => setPlaying(!playing)}
            className="w-7 h-7 rounded-full flex items-center justify-center text-white cursor-pointer disabled:opacity-35"
            style={{ background: 'var(--k-accent)' }}
            title="Lecture / Pause"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
          </button>
          <button type="button" onClick={() => { setPlaying(false); setTime(0); }} className="w-6 h-6 rounded hover:bg-[var(--k-bg-hover)] flex items-center justify-center cursor-pointer" title="Stop">
            <Square className="w-3 h-3" />
          </button>
          <button type="button" onClick={() => setTime(Math.min(seq?.duration || 3000, timeMs + 50))} className="w-6 h-6 rounded hover:bg-[var(--k-bg-hover)] flex items-center justify-center cursor-pointer" title="Image suivante">
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => seq && setTime(seq.duration)} className="w-6 h-6 rounded hover:bg-[var(--k-bg-hover)] flex items-center justify-center cursor-pointer" title="Fin">
            <SkipForward className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setLoop(!loop)}
            className="w-6 h-6 rounded flex items-center justify-center cursor-pointer"
            style={{ background: loop ? 'var(--k-accent-soft)' : 'transparent', color: loop ? 'var(--k-accent)' : 'var(--k-text-muted)' }}
            title="Boucle"
          >
            <Repeat className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono-num text-[11px] px-2 py-0.5 rounded bg-[var(--k-bg-input)] border ml-1" style={{ borderColor: 'var(--k-border)', color: 'var(--k-cyan)' }}>
            {formatMs(timeMs)} / {formatMs(seq?.duration || 0)}
          </span>
        </div>

        {/* Outils droite : Vitesse + Zoom + Marqueur + Courbe + Fermer */}
        <div className="flex items-center gap-1.5">
          <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="k-input h-6 px-1 text-[10px] font-mono-num" title="Vitesse lecture">
            <option value="0.25">0.25×</option>
            <option value="0.5">0.5×</option>
            <option value="1">1×</option>
            <option value="1.5">1.5×</option>
            <option value="2">2×</option>
          </select>
          <input type="range" min={100} max={600} value={pxPerSec} onChange={(e) => setZoom(Number(e.target.value))} className="w-16 accent-indigo-500 hidden md:block" title="Zoom temporel" />
          {seq && (
            <button
              type="button"
              onClick={() => addMarker(seq.id, timeMs, `M${seq.markers.length + 1}`)}
              className="w-6 h-6 rounded hover:bg-[var(--k-bg-hover)] flex items-center justify-center cursor-pointer"
              title="Ajouter un marqueur au playhead"
            >
              <Flag className="w-3.5 h-3.5 text-amber-400" />
            </button>
          )}
          <button
            type="button"
            disabled={!activeKfObj}
            onClick={() => setCurveOpen(true)}
            className="h-6 px-2 rounded border text-[10px] flex items-center gap-1 disabled:opacity-35 hover:bg-[var(--k-bg-hover)] cursor-pointer"
            style={{ borderColor: 'var(--k-border)', color: 'var(--k-purple)' }}
            title="Éditeur graphique de courbe Bézier"
          >
            <Activity className="w-3 h-3" /> Courbe
          </button>
          <button type="button" onClick={() => updateLayout({ timelineVisible: false })} className="w-6 h-6 rounded hover:bg-[var(--k-bg-hover)] flex items-center justify-center cursor-pointer" title="Fermer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Corps : En-têtes pistes + Zone temporelle */}
      {!seq ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-2" style={{ color: 'var(--k-text-muted)' }}>
          <div className="text-[12px]">Aucune séquence sur cette page.</div>
          <button
            type="button"
            onClick={() => addSequence('Séquence principale')}
            className="px-3 py-1.5 rounded-lg text-white text-[11px] font-medium cursor-pointer"
            style={{ background: 'var(--k-accent)' }}
          >
            + Créer la première séquence
          </button>
        </div>
      ) : (
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* Colonne gauche : Pistes & ajout */}
          <div className="w-[240px] shrink-0 border-r flex flex-col min-h-0" style={{ borderColor: 'var(--k-border)', background: 'var(--k-bg-panel-alt)' }}>
            {/* Barre ajout piste */}
            <div className="h-[28px] px-2 border-b flex items-center gap-1 shrink-0" style={{ borderColor: 'var(--k-border-subtle)' }}>
              <select value={newProp} onChange={(e) => setNewProp(e.target.value as AnimatableProperty)} className="k-input h-5 px-1 text-[10px] flex-1 min-w-0">
                {ANIMATABLE_PROPERTIES.map((ap) => <option key={ap.id} value={ap.id}>{ap.label}</option>)}
              </select>
              <button
                type="button"
                disabled={!selectedIds[0]}
                onClick={() => selectedIds[0] && addTrack(seq.id, selectedIds[0], newProp)}
                className="h-5 px-1.5 rounded text-white text-[10px] disabled:opacity-35 cursor-pointer"
                style={{ background: 'var(--k-accent)' }}
                title="Ajouter une piste pour l'élément sélectionné"
              >
                + Piste
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {seq.tracks.map((tr) => {
                const nodeName = page.nodes[tr.nodeId]?.name || tr.nodeId;
                const propLabel = ANIMATABLE_PROPERTIES.find((p) => p.id === tr.property)?.label || tr.property;
                return (
                  <div
                    key={tr.id}
                    className="h-[32px] px-2 border-b flex items-center justify-between gap-1 text-[10.5px]"
                    style={{ borderColor: 'var(--k-border-subtle)' }}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ background: tr.color }} />
                      <div className="min-w-0 leading-tight">
                        <div className="font-medium truncate text-[10px]">{nodeName}</div>
                        <div className="text-[9px] truncate" style={{ color: 'var(--k-text-muted)' }}>{propLabel}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => addKeyframe(seq.id, tr.id, timeMs, tr.keyframes[tr.keyframes.length - 1]?.value ?? 0)}
                        className="p-0.5 hover:bg-[var(--k-bg-hover)] rounded cursor-pointer"
                        title="Ajouter keyframe ici"
                      >
                        <Diamond className="w-2.5 h-2.5 text-cyan-400" />
                      </button>
                      <button type="button" onClick={() => toggleTrackFlag(seq.id, tr.id, 'hidden')} className="p-0.5 hover:bg-[var(--k-bg-hover)] rounded cursor-pointer">
                        {tr.hidden ? <EyeOff className="w-2.5 h-2.5 opacity-40" /> : <Eye className="w-2.5 h-2.5 opacity-70" />}
                      </button>
                      <button type="button" onClick={() => toggleTrackFlag(seq.id, tr.id, 'locked')} className="p-0.5 hover:bg-[var(--k-bg-hover)] rounded cursor-pointer">
                        {tr.locked ? <Lock className="w-2.5 h-2.5 text-amber-400" /> : <Unlock className="w-2.5 h-2.5 opacity-70" />}
                      </button>
                      <button type="button" onClick={() => deleteTrack(seq.id, tr.id)} className="p-0.5 hover:bg-rose-500/20 text-rose-400 rounded cursor-pointer">
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Zone droite : Règle + Tracks + Keyframes + Playhead */}
          <div className="flex-1 overflow-auto relative">
            <div style={{ width: totalWidth, minHeight: '100%' }} className="relative">
              {/* Règle temporelle */}
              <div
                onMouseDown={startScrub}
                className="h-[28px] border-b relative cursor-ew-resize sticky top-0 z-20"
                style={{ background: 'var(--k-bg-input)', borderColor: 'var(--k-border)' }}
              >
                {Array.from({ length: Math.ceil(seq.duration / 250) + 1 }, (_, i) => {
                  const ms = i * 250;
                  const major = ms % 1000 === 0;
                  return (
                    <div key={ms} className="absolute top-0 bottom-0 pointer-events-none" style={{ left: pxForTime(ms) }}>
                      <div className="w-px h-full" style={{ background: major ? 'rgba(148,163,184,0.35)' : 'rgba(148,163,184,0.12)' }} />
                      {major && (
                        <span className="absolute top-1 left-1 text-[9px] font-mono-num" style={{ color: 'var(--k-text-muted)' }}>
                          {(ms / 1000).toFixed(1)}s
                        </span>
                      )}
                    </div>
                  );
                })}
                {/* Marqueurs */}
                {seq.markers.map((m) => (
                  <div key={m.id} className="absolute top-0 flex items-center pointer-events-none" style={{ left: pxForTime(m.time) }}>
                    <div className="px-1 text-[8px] rounded-br font-semibold text-black" style={{ background: m.color }}>
                      {m.label}
                    </div>
                  </div>
                ))}
              </div>

              {/* Lignes des pistes */}
              {seq.tracks.map((tr) => {
                const sorted = [...tr.keyframes].sort((a, b) => a.time - b.time);
                const firstT = sorted[0]?.time ?? 0;
                const lastT = sorted[sorted.length - 1]?.time ?? 0;
                return (
                  <div
                    key={tr.id}
                    className="h-[32px] border-b relative"
                    style={{ borderColor: 'var(--k-border-subtle)', opacity: tr.hidden ? 0.35 : 1 }}
                  >
                    {/* Barre de durée */}
                    {sorted.length >= 2 && (
                      <div
                        className="absolute top-2.5 bottom-2.5 rounded-full pointer-events-none"
                        style={{
                          left: pxForTime(firstT),
                          width: Math.max(4, pxForTime(lastT - firstT)),
                          background: `${tr.color}33`,
                          border: `1px solid ${tr.color}88`,
                        }}
                      />
                    )}
                    {/* Keyframes */}
                    {sorted.map((kf) => {
                      const isSel = selectedKf?.kfId === kf.id && selectedKf?.trackId === tr.id;
                      return (
                        <div
                          key={kf.id}
                          onMouseDown={(e) => startDragKf(tr.id, kf.id, kf.time, e)}
                          title={`${formatMs(kf.time)} → ${kf.value} (${kf.easing})`}
                          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rotate-45 cursor-grab z-10 border transition-transform hover:scale-125"
                          style={{
                            left: pxForTime(kf.time),
                            background: isSel ? '#ffffff' : tr.color,
                            borderColor: isSel ? '#6366f1' : '#090b12',
                          }}
                        />
                      );
                    })}
                  </div>
                );
              })}

              {/* Playhead vertical */}
              <div
                className="absolute top-0 bottom-0 w-[2px] pointer-events-none z-30"
                style={{ left: pxForTime(timeMs), background: 'var(--k-cyan)' }}
              >
                <div className="w-2.5 h-2.5 -ml-[4px] bg-cyan-400 rotate-45 -mt-1" />
              </div>
            </div>
          </div>

          {/* Mini-inspecteur de la keyframe sélectionnée */}
          {activeKfObj && selectedTrack && (
            <div className="w-[185px] shrink-0 border-l p-2.5 flex flex-col gap-2 text-[10.5px]" style={{ borderColor: 'var(--k-border)', background: 'var(--k-bg-panel-alt)' }}>
              <div className="flex items-center justify-between font-semibold">
                <span>Keyframe</span>
                <button type="button" onClick={() => deleteKeyframe(seq.id, selectedTrack.id, activeKfObj.id)} className="text-rose-400 cursor-pointer">
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
              <label className="flex flex-col gap-0.5 text-[9.5px]" style={{ color: 'var(--k-text-muted)' }}>
                Temps (ms)
                <input
                  type="number"
                  value={activeKfObj.time}
                  onChange={(e) => updateKeyframe(seq.id, selectedTrack.id, activeKfObj.id, { time: Number(e.target.value) || 0 })}
                  className="k-input h-6 px-1.5 font-mono-num"
                />
              </label>
              <label className="flex flex-col gap-0.5 text-[9.5px]" style={{ color: 'var(--k-text-muted)' }}>
                Valeur
                <input
                  value={String(activeKfObj.value)}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    updateKeyframe(seq.id, selectedTrack.id, activeKfObj.id, { value: Number.isNaN(num) || e.target.value.startsWith('#') ? e.target.value : num });
                  }}
                  className="k-input h-6 px-1.5 font-mono-num"
                />
              </label>
              <button
                type="button"
                onClick={() => setCurveOpen(true)}
                className="h-6 rounded border text-[10px] hover:bg-[var(--k-bg-hover)] cursor-pointer"
                style={{ borderColor: 'var(--k-border-strong)', color: 'var(--k-purple)' }}
              >
                Éditer courbe Bézier
              </button>
              <label className="flex flex-col gap-0.5 text-[9.5px] pt-2 border-t" style={{ borderColor: 'var(--k-border-subtle)', color: 'var(--k-text-muted)' }}>
                Durée séquence (ms)
                <input
                  type="number"
                  value={seq.duration}
                  onChange={(e) => updateSequence(seq.id, { duration: Math.max(500, Number(e.target.value) || 2000) })}
                  className="k-input h-6 px-1.5 font-mono-num"
                />
              </label>
            </div>
          )}
        </div>
      )}

      {curveOpen && activeKfObj && selectedTrack && seq && (
        <CurveEditorModal
          value={activeKfObj.easing}
          onApply={(easing) => updateKeyframe(seq.id, selectedTrack.id, activeKfObj.id, { easing })}
          onClose={() => setCurveOpen(false)}
        />
      )}
    </div>
  );
}

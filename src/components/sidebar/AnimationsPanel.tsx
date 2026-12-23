import { useState } from 'react';
import { Film, Play, Plus, Sparkles, Trash2 } from 'lucide-react';
import { ANIMATION_PRESETS, EASING_PRESETS, POST_EXIT_BEHAVIORS } from '../../core/constants';
import { uid } from '../../core/utils';
import { selectPrimaryNode, useStudioStore } from '../../store/useStudioStore';
import type { AnimationCategory, AnimationTrigger, PostExitBehavior } from '../../types/studio';

const CATEGORIES: Array<{ id: AnimationCategory; label: string }> = [
  { id: 'entrance', label: 'Apparition' },
  { id: 'exit', label: 'Disparition' },
  { id: 'loop', label: 'Continue' },
  { id: 'hover', label: 'Survol' },
  { id: 'click', label: 'Clic' },
  { id: 'scroll', label: 'Scroll' },
  { id: 'cursor', label: 'Souris' },
];

export function AnimationsPanel() {
  const node = useStudioStore(selectPrimaryNode);
  const addNodeAnimation = useStudioStore((s) => s.addNodeAnimation);
  const updateNodeAnimation = useStudioStore((s) => s.updateNodeAnimation);
  const removeNodeAnimation = useStudioStore((s) => s.removeNodeAnimation);
  const triggerPreview = useStudioStore((s) => s.triggerPreviewAnimations);
  const updateLayout = useStudioStore((s) => s.updateLayout);
  const setMode = useStudioStore((s) => s.setMode);

  const [cat, setCat] = useState<AnimationCategory>('entrance');

  if (!node) {
    return (
      <div className="p-4 text-center flex flex-col items-center gap-2" style={{ color: 'var(--k-text-muted)' }}>
        <Sparkles className="w-7 h-7 opacity-40" />
        <div className="text-[12px] font-medium">Sélectionnez un élément</div>
        <div className="text-[10.5px]">
          Choisissez n’importe quel bloc sur le canvas pour empiler des animations d’apparition, disparition, boucle, survol, clic, scroll ou souris.
        </div>
        <button
          type="button"
          onClick={() => { setMode('animation'); updateLayout({ timelineVisible: true }); }}
          className="mt-2 px-3 py-1.5 rounded-lg text-white text-[11px] font-medium flex items-center gap-1.5 cursor-pointer"
          style={{ background: 'var(--k-accent)' }}
        >
          <Film className="w-3.5 h-3.5" /> Ouvrir la Timeline
        </button>
      </div>
    );
  }

  const presets = ANIMATION_PRESETS.filter((p) => p.category === cat);

  const handleAddPreset = (presetId: string) => {
    const preset = ANIMATION_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const trigger: AnimationTrigger =
      preset.category === 'loop' ? 'loop' :
      preset.category === 'hover' ? 'onHover' :
      preset.category === 'click' ? 'onClick' :
      preset.category === 'scroll' ? (preset.id === 'scroll-fade-up' ? 'onScrollEnter' : 'onScrollProgress') :
      preset.category === 'exit' ? 'onScrollExit' : 'onLoad';

    addNodeAnimation(node.id, {
      id: uid('an'),
      name: preset.label,
      category: preset.category,
      presetId: preset.id,
      trigger,
      duration: preset.defaultDuration,
      delay: 0,
      iterations: preset.defaultIterations ?? 1,
      direction: 'normal',
      fillMode: 'both',
      easing: preset.defaultEasing,
      speed: 1,
      distance: 40,
      angle: 15,
      scaleFrom: 0.85,
      opacityFrom: 0,
      blurAmount: 12,
      postExit: preset.category === 'exit' ? 'keep-space' : undefined,
      enabled: true,
      priority: node.animations.length + 1,
      conflictMode: 'override',
    });
  };

  return (
    <div className="p-2.5 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[11px] font-semibold truncate">{node.name}</div>
        <button
          type="button"
          onClick={triggerPreview}
          className="h-6 px-2 rounded-md text-[10px] font-medium text-white flex items-center gap-1 cursor-pointer shrink-0"
          style={{ background: 'var(--k-cyan)', color: '#061217' }}
        >
          <Play className="w-3 h-3" fill="currentColor" /> Rejouer
        </button>
      </div>

      {/* Animations actives empilées */}
      {node.animations.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--k-text-muted)' }}>
            Animations combinées ({node.animations.length})
          </div>
          {node.animations.map((a) => (
            <div key={a.id} className="p-2 rounded-xl border flex flex-col gap-1.5 text-[10.5px]" style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}>
              <div className="flex items-center justify-between gap-1">
                <span className="font-semibold truncate">{a.name}</span>
                <div className="flex items-center gap-1">
                  <input type="checkbox" checked={a.enabled} onChange={(e) => updateNodeAnimation(node.id, a.id, { enabled: e.target.checked })} />
                  <button type="button" onClick={() => removeNodeAnimation(node.id, a.id)} className="text-rose-400 hover:bg-rose-500/20 p-0.5 rounded cursor-pointer">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <label className="flex flex-col gap-0.5 text-[9.5px]" style={{ color: 'var(--k-text-muted)' }}>
                  Durée (ms)
                  <input type="number" value={a.duration} onChange={(e) => updateNodeAnimation(node.id, a.id, { duration: Number(e.target.value) || 300 })} className="k-input h-6 px-1.5 font-mono-num text-[10.5px]" />
                </label>
                <label className="flex flex-col gap-0.5 text-[9.5px]" style={{ color: 'var(--k-text-muted)' }}>
                  Délai (ms)
                  <input type="number" value={a.delay} onChange={(e) => updateNodeAnimation(node.id, a.id, { delay: Number(e.target.value) || 0 })} className="k-input h-6 px-1.5 font-mono-num text-[10.5px]" />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <label className="flex flex-col gap-0.5 text-[9.5px]" style={{ color: 'var(--k-text-muted)' }}>
                  Déclencheur
                  <select value={a.trigger} onChange={(e) => updateNodeAnimation(node.id, a.id, { trigger: e.target.value as AnimationTrigger })} className="k-input h-6 px-1 text-[10px]">
                    <option value="onLoad">Au chargement</option>
                    <option value="onScrollEnter">Entrée scroll</option>
                    <option value="onScrollExit">Sortie scroll</option>
                    <option value="onScrollProgress">Scrub scroll</option>
                    <option value="onHover">Survol</option>
                    <option value="onClick">Clic</option>
                    <option value="onDoubleClick">Double-clic</option>
                    <option value="loop">Boucle continue</option>
                    <option value="manual">Manuel</option>
                  </select>
                </label>
                <label className="flex flex-col gap-0.5 text-[9.5px]" style={{ color: 'var(--k-text-muted)' }}>
                  Courbe
                  <select value={a.easing} onChange={(e) => updateNodeAnimation(node.id, a.id, { easing: e.target.value })} className="k-input h-6 px-1 text-[10px]">
                    {EASING_PRESETS.map((ep) => <option key={ep.id} value={ep.value}>{ep.label}</option>)}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-3 gap-1">
                <label className="flex flex-col gap-0.5 text-[9.5px]" style={{ color: 'var(--k-text-muted)' }}>
                  Vitesse
                  <input type="number" step="0.1" min="0.1" max="5" value={a.speed} onChange={(e) => updateNodeAnimation(node.id, a.id, { speed: Number(e.target.value) || 1 })} className="k-input h-6 px-1 font-mono-num text-[10px]" />
                </label>
                <label className="flex flex-col gap-0.5 text-[9.5px]" style={{ color: 'var(--k-text-muted)' }}>
                  Priorité
                  <input type="number" value={a.priority} onChange={(e) => updateNodeAnimation(node.id, a.id, { priority: Number(e.target.value) || 1 })} className="k-input h-6 px-1 font-mono-num text-[10px]" />
                </label>
                <label className="flex flex-col gap-0.5 text-[9.5px]" style={{ color: 'var(--k-text-muted)' }}>
                  Boucle
                  <select value={a.iterations === 'infinite' ? 'inf' : String(a.iterations)} onChange={(e) => updateNodeAnimation(node.id, a.id, { iterations: e.target.value === 'inf' ? 'infinite' : Number(e.target.value) || 1 })} className="k-input h-6 px-1 text-[10px]">
                    <option value="1">1×</option>
                    <option value="2">2×</option>
                    <option value="3">3×</option>
                    <option value="inf">∞</option>
                  </select>
                </label>
              </div>

              {a.category === 'exit' && (
                <label className="flex flex-col gap-0.5 text-[9.5px]" style={{ color: 'var(--k-amber)' }}>
                  Comportement après disparition
                  <select
                    value={a.postExit || 'keep-space'}
                    onChange={(e) => updateNodeAnimation(node.id, a.id, { postExit: e.target.value as PostExitBehavior })}
                    className="k-input h-6 px-1 text-[10px]"
                  >
                    {POST_EXIT_BEHAVIORS.map((pb) => <option key={pb.id} value={pb.id}>{pb.label}</option>)}
                  </select>
                </label>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Catégories */}
      <div className="flex flex-wrap gap-1 pt-1 border-t" style={{ borderColor: 'var(--k-border-subtle)' }}>
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCat(c.id)}
            className="text-[10px] px-2 py-1 rounded-full border cursor-pointer"
            style={{
              background: cat === c.id ? 'var(--k-accent-soft)' : 'transparent',
              borderColor: cat === c.id ? 'var(--k-accent)' : 'var(--k-border)',
              color: cat === c.id ? 'var(--k-accent)' : 'var(--k-text-secondary)',
            }}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Catalogue des presets */}
      <div className="grid grid-cols-2 gap-1.5">
        {presets.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => handleAddPreset(p.id)}
            className="p-2 rounded-lg border text-left hover:border-cyan-400/70 hover:bg-[var(--k-bg-hover)] transition-all cursor-pointer group"
            style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}
            title={p.description}
          >
            <div className="flex items-center justify-between">
              <span className="text-[9px] uppercase font-mono-num" style={{ color: 'var(--k-text-muted)' }}>
                {p.family}
              </span>
              <Plus className="w-3 h-3 opacity-40 group-hover:opacity-100 group-hover:text-cyan-400" />
            </div>
            <div className="text-[10.5px] font-medium truncate mt-0.5">{p.label}</div>
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => { setMode('animation'); updateLayout({ timelineVisible: true }); }}
        className="h-7 rounded-lg border text-[11px] flex items-center justify-center gap-1.5 hover:bg-[var(--k-bg-hover)] cursor-pointer"
        style={{ borderColor: 'var(--k-border-strong)', color: 'var(--k-cyan)' }}
      >
        <Film className="w-3.5 h-3.5" /> Ouvrir la Timeline multi-pistes
      </button>
    </div>
  );
}

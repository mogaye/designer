import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Columns2,
  Hand,
  Laptop,
  Monitor,
  MousePointer2,
  Play,
  Plus,
  RotateCcw,
  Smartphone,
  Tablet,
} from 'lucide-react';
import { compilePageAnimationsCss } from '../../core/animationEngine';
import { selectActivePage, useStudioStore } from '../../store/useStudioStore';
import type { Breakpoint, ElementType } from '../../types/studio';
import { CanvasNode } from './CanvasNode';
import { VectorDrawLayer } from './VectorDrawLayer';
import { ContextMenuOverlay } from './ContextMenuOverlay';

export function CanvasViewport() {
  const project = useStudioStore((s) => s.project);
  const page = useStudioStore(selectActivePage);
  const activeBpId = useStudioStore((s) => s.activeBreakpointId);
  const zoom = useStudioStore((s) => s.zoom);
  const pan = useStudioStore((s) => s.pan);
  const layout = useStudioStore((s) => s.layout);
  const canvasTool = useStudioStore((s) => s.canvasTool);
  const vectorTool = useStudioStore((s) => s.vectorTool);
  const multiCompare = useStudioStore((s) => s.multiCanvasCompare);
  const previewAnimNonce = useStudioStore((s) => s.previewAnimNonce);

  const setActiveBreakpoint = useStudioStore((s) => s.setActiveBreakpoint);
  const setZoom = useStudioStore((s) => s.setZoom);
  const setPan = useStudioStore((s) => s.setPan);
  const setCanvasTool = useStudioStore((s) => s.setCanvasTool);
  const setVectorTool = useStudioStore((s) => s.setVectorTool);
  const setMultiCanvasCompare = useStudioStore((s) => s.setMultiCanvasCompare);
  const selectNodes = useStudioStore((s) => s.selectNodes);
  const addElement = useStudioStore((s) => s.addElement);
  const triggerPreviewAnimations = useStudioStore((s) => s.triggerPreviewAnimations);
  const updateLayout = useStudioStore((s) => s.updateLayout);
  const setContextMenu = useStudioStore((s) => s.setContextMenu);

  const wellRef = useRef<HTMLDivElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [spaceDown, setSpaceDown] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const [customWidthState, setCustomWidthState] = useState<{ projectId: string | undefined; value: string }>({
    projectId: undefined,
    value: '',
  });
  const customWidth = customWidthState.projectId === project?.id ? customWidthState.value : '';
  const setCustomWidth = useCallback(
    (value: string) => setCustomWidthState({ projectId: project?.id, value }),
    [project?.id]
  );
  const [stageHeight, setStageHeight] = useState<number>(800);

  // Compilation CSS live des animations pour le canvas
  const liveAnimCss = useMemo(() => {
    if (!page) return '';
    return compilePageAnimationsCss(page.nodes, page.sequences);
  }, [page]);

  const activeBp: Breakpoint | null = useMemo(() => {
    if (!project) return null;
    return project.settings.breakpoints.find((b) => b.id === activeBpId) || project.settings.breakpoints[0] || null;
  }, [project, activeBpId]);

  const frameWidth = useMemo(() => {
    if (!activeBp) return 1280;
    return customWidth && Number(customWidth) >= 240 ? Number(customWidth) : activeBp.width;
  }, [activeBp, customWidth]);

  const compareBps = useMemo(() => {
    if (!project || !activeBp) return [];
    return multiCompare
      ? [
          project.settings.breakpoints.find((b) => b.id === 'desktop-lg') || activeBp,
          project.settings.breakpoints.find((b) => b.id === 'mobile') || activeBp,
        ]
      : [activeBp];
  }, [project, activeBp, multiCompare]);

  const getFrameDims = useCallback(
    (bpItem: Breakpoint, frameIdx: number) => {
      const customInitW =
        frameIdx === 0 &&
        !multiCompare &&
        !customWidth &&
        bpItem.isBase &&
        project?.initialCanvas?.width &&
        project.initialCanvas.width !== 'auto'
          ? project.initialCanvas.width
          : null;
      const customInitH =
        project?.initialCanvas?.height && project.initialCanvas.height !== 'auto'
          ? project.initialCanvas.height
          : bpItem.height;
      const w = frameIdx === 0 && !multiCompare ? (customInitW ?? frameWidth) : bpItem.width;
      return { w, h: customInitH };
    },
    [project, multiCompare, customWidth, frameWidth]
  );

  const totalUnscaledWidth = useMemo(() => {
    if (compareBps.length === 0) return 1280;
    const widths = compareBps.reduce((sum, bpItem, idx) => sum + getFrameDims(bpItem, idx).w, 0);
    return widths + Math.max(0, compareBps.length - 1) * 32;
  }, [compareBps, getFrameDims]);

  const computeFitZoom = useCallback(() => {
    const well = wellRef.current;
    if (!well || totalUnscaledWidth <= 0) return 0.78;
    const horizontalChrome = layout.showRulers ? 84 : 64;
    const availableW = Math.max(240, well.clientWidth - horizontalChrome);
    const raw = Math.min(1, Math.max(0.3, availableW / totalUnscaledWidth));
    return Math.round(raw * 100) / 100;
  }, [totalUnscaledWidth, layout.showRulers]);

  const computeFitZoomRef = useRef(computeFitZoom);
  useEffect(() => {
    computeFitZoomRef.current = computeFitZoom;
  }, [computeFitZoom]);

  // Ajuste automatiquement le zoom à l'ouverture d'un projet ou au changement de breakpoint
  useEffect(() => {
    if (!project?.id) return;
    const raf = window.requestAnimationFrame(() => {
      setZoom(computeFitZoomRef.current());
      setPan({ x: 0, y: 0 });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [project?.id, activeBpId, multiCompare, setZoom, setPan]);

  // Mesure la hauteur réelle du contenu non zoomé pour éviter tout rognage du scroll
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      if (el.offsetHeight > 0) setStageHeight(el.offsetHeight);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [project?.id, page?.id, activeBpId, multiCompare, customWidth]);

  // Gestion espace pour pan temporaire
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      if (e.code === 'Space' && !e.repeat) {
        setSpaceDown(true);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpaceDown(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  if (!project || !page || !activeBp) return null;

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.08 : 0.08;
      setZoom(zoom + delta);
    }
  };

  const handleWellMouseDown = (e: React.MouseEvent) => {
    setContextMenu(null);
    if (e.button === 1 || canvasTool === 'pan' || spaceDown) {
      e.preventDefault();
      setIsPanning(true);
      panStart.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
      const onMove = (ev: MouseEvent) => {
        if (!panStart.current) return;
        setPan({ x: panStart.current.px + (ev.clientX - panStart.current.x), y: panStart.current.py + (ev.clientY - panStart.current.y) });
      };
      const onUp = () => {
        setIsPanning(false);
        panStart.current = null;
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    } else if (e.target === wellRef.current || e.target === spacerRef.current || e.target === stageRef.current) {
      selectNodes([]);
    }
  };

  const handleDropElement = (e: React.DragEvent) => {
    e.preventDefault();
    const elType = e.dataTransfer.getData('application/x-kadra-element') as ElementType;
    if (elType) {
      addElement(elType, page.rootNodeId);
    }
  };

  const bpIcon = (icon: Breakpoint['icon']) => {
    if (icon === 'monitor-lg') return <Monitor className="w-3.5 h-3.5" />;
    if (icon === 'laptop') return <Laptop className="w-3.5 h-3.5" />;
    if (icon === 'tablet') return <Tablet className="w-3.5 h-3.5" />;
    return <Smartphone className={`w-3.5 h-3.5 ${icon === 'smartphone-landscape' ? 'rotate-90' : ''}`} />;
  };

  // Construction des polices Google liées dynamiquement
  const googleFontsLink = project.settings.customFonts
    .filter((f) => f.source === 'google')
    .map((f) => `family=${encodeURIComponent(f.family)}:wght@${f.weights.join(';')}`)
    .join('&');

  const renderRulerTicks = (len: number, vertical = false) => {
    const step = 100;
    const ticks = [];
    for (let i = 0; i <= len; i += step) {
      ticks.push(
        <div
          key={i}
          className="absolute text-[8px] font-mono-num pointer-events-none select-none"
          style={
            vertical
              ? { top: i * zoom, left: 2, color: 'var(--k-text-muted)' }
              : { left: i * zoom + 2, top: 2, color: 'var(--k-text-muted)' }
          }
        >
          {i}
        </div>
      );
    }
    return ticks;
  };

  return (
    <div className="flex-1 min-w-0 min-h-0 flex flex-col relative overflow-hidden">
      {/* Styles d'animations injectés en direct */}
      <style>{liveAnimCss}</style>
      {googleFontsLink && (
        <link rel="stylesheet" href={`https://fonts.googleapis.com/css2?${googleFontsLink}&display=swap`} />
      )}
      {project.settings.customFonts
        .filter((f) => f.source === 'local' && f.dataUrl)
        .map((f) => (
          <style key={f.id}>
            {`@font-face { font-family: "${f.family}"; src: url("${f.dataUrl}"); }`}
          </style>
        ))}

      {/* Barre d'outils Canvas (Responsive + Outils + Guides + Rejouer animations) */}
      <div
        className="h-[36px] shrink-0 px-2.5 flex items-center justify-between gap-2 border-b select-none z-20"
        style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}
      >
        {/* Gauche : Outil sélection / main */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => { setCanvasTool('select'); setVectorTool('none'); }}
            className="w-6 h-6 rounded flex items-center justify-center cursor-pointer"
            style={{
              background: canvasTool === 'select' ? 'var(--k-accent-soft)' : 'transparent',
              color: canvasTool === 'select' ? 'var(--k-accent)' : 'var(--k-text-muted)',
            }}
            title="Outil Sélection (V)"
          >
            <MousePointer2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => { setCanvasTool('pan'); setVectorTool('none'); }}
            className="w-6 h-6 rounded flex items-center justify-center cursor-pointer"
            style={{
              background: canvasTool === 'pan' ? 'var(--k-accent-soft)' : 'transparent',
              color: canvasTool === 'pan' ? 'var(--k-accent)' : 'var(--k-text-muted)',
            }}
            title="Déplacer la zone de travail (Espace)"
          >
            <Hand className="w-3.5 h-3.5" />
          </button>
          {vectorTool !== 'none' && (
            <span className="text-[10px] px-2 py-0.5 rounded-full font-medium" style={{ background: 'rgba(34,211,238,0.16)', color: 'var(--k-cyan)' }}>
              Dessin : {vectorTool}
            </span>
          )}
        </div>

        {/* Centre : Breakpoints Responsive */}
        <div className="flex items-center gap-1">
          {project.settings.breakpoints.map((bp) => {
            const active = bp.id === activeBpId;
            return (
              <button
                key={bp.id}
                type="button"
                onClick={() => { setActiveBreakpoint(bp.id); setCustomWidth(''); }}
                className="flex items-center gap-1 h-6 px-2 rounded-md text-[10.5px] cursor-pointer transition-colors"
                style={{
                  background: active ? 'var(--k-accent-soft)' : 'transparent',
                  color: active ? 'var(--k-accent)' : 'var(--k-text-secondary)',
                }}
                title={`${bp.name} (${bp.width}×${bp.height})`}
              >
                {bpIcon(bp.icon)}
                <span className="hidden md:inline font-mono-num">{bp.shortLabel}</span>
              </button>
            );
          })}
          <input
            type="number"
            value={customWidth}
            onChange={(e) => setCustomWidth(e.target.value)}
            placeholder={String(activeBp.width)}
            className="k-input h-6 w-14 px-1.5 text-[10.5px] font-mono-num text-center"
            title="Largeur personnalisée (px)"
          />
          <button
            type="button"
            onClick={() => setMultiCanvasCompare(!multiCompare)}
            className="h-6 px-1.5 rounded flex items-center gap-1 cursor-pointer"
            style={{
              background: multiCompare ? 'var(--k-accent-soft)' : 'transparent',
              color: multiCompare ? 'var(--k-accent)' : 'var(--k-text-muted)',
            }}
            title="Comparaison multi-canvas (Desktop + Mobile côte à côte)"
          >
            <Columns2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Droite : Guides + Rejouer animations + Reset zoom */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => updateLayout({ showOutlines: !layout.showOutlines })}
            className="h-6 px-1.5 rounded text-[10px] cursor-pointer"
            style={{
              background: layout.showOutlines ? 'var(--k-accent-soft)' : 'transparent',
              color: layout.showOutlines ? 'var(--k-accent)' : 'var(--k-text-muted)',
            }}
            title="Afficher les limites de sections"
          >
            Contour
          </button>
          <button
            type="button"
            onClick={() => updateLayout({ showSpacingOverlay: !layout.showSpacingOverlay })}
            className="h-6 px-1.5 rounded text-[10px] cursor-pointer hidden sm:inline-flex items-center"
            style={{
              background: layout.showSpacingOverlay ? 'var(--k-accent-soft)' : 'transparent',
              color: layout.showSpacingOverlay ? 'var(--k-accent)' : 'var(--k-text-muted)',
            }}
            title="Afficher marges & paddings"
          >
            Espaces
          </button>
          <button
            type="button"
            onClick={() => {
              updateLayout({
                customGuides: {
                  x: [...layout.customGuides.x, Math.round(frameWidth / 2)],
                  y: layout.customGuides.y,
                },
              });
            }}
            className="h-6 px-1.5 rounded text-[10px] flex items-center gap-0.5 hover:bg-[var(--k-bg-hover)] cursor-pointer"
            style={{ color: 'var(--k-text-muted)' }}
            title="Ajouter un guide vertical centré"
          >
            <Plus className="w-3 h-3" /> Guide
          </button>
          <button
            type="button"
            onClick={triggerPreviewAnimations}
            className="h-6 px-2 rounded flex items-center gap-1 text-[10px] font-medium hover:bg-[var(--k-bg-hover)] cursor-pointer"
            style={{ color: 'var(--k-cyan)' }}
            title="Rejouer toutes les animations du canvas"
          >
            <Play className="w-3 h-3" fill="currentColor" />
            <span className="hidden lg:inline">Animer</span>
          </button>
          <button
            type="button"
            onClick={() => { setZoom(computeFitZoom()); setPan({ x: 0, y: 0 }); }}
            className="w-6 h-6 rounded flex items-center justify-center hover:bg-[var(--k-bg-hover)] cursor-pointer"
            title="Recentrer le canvas"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Espace central scrollable / zoomable avec règles fixes */}
      <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden k-canvas-well-bg">
        {layout.showRulers && (
          <>
            <div
              className="absolute top-0 left-0 w-5 h-4 border-r border-b pointer-events-none z-20"
              style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}
            />
            <div
              className="absolute top-0 left-5 right-0 h-4 border-b pointer-events-none z-20 overflow-hidden"
              style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}
            >
              {renderRulerTicks(Math.max(frameWidth, 1600))}
            </div>
            <div
              className="absolute top-4 left-0 bottom-0 w-5 border-r pointer-events-none z-20 overflow-hidden"
              style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}
            >
              {renderRulerTicks(Math.max(stageHeight, 2200), true)}
            </div>
          </>
        )}

        <div
          ref={wellRef}
          onWheel={handleWheel}
          onMouseDown={handleWellMouseDown}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDropElement}
          className="flex-1 min-h-0 overflow-auto relative"
          style={{
            paddingTop: layout.showRulers ? 36 : 28,
            paddingLeft: layout.showRulers ? 44 : 28,
            paddingRight: 28,
            paddingBottom: 48,
            cursor: isPanning ? 'grabbing' : canvasTool === 'pan' || spaceDown ? 'grab' : vectorTool !== 'none' ? 'crosshair' : 'default',
          }}
        >
          <div
            ref={spacerRef}
            style={{
              width: totalUnscaledWidth * zoom,
              height: Math.max(stageHeight * zoom, 1),
              margin: '0 auto',
              position: 'relative',
              flexShrink: 0,
            }}
          >
            <div
              ref={stageRef}
              className="flex items-start gap-8 transition-transform duration-75"
              style={{
                width: totalUnscaledWidth,
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: 'top left',
              }}
            >
              {compareBps.map((bpItem, frameIdx) => {
                const { w, h: customInitH } = getFrameDims(bpItem, frameIdx);
                const rootBg = page.nodes[page.rootNodeId]?.styles?.backgroundColor || '#090b12';
                return (
                  <div key={bpItem.id} className="flex flex-col items-center gap-1.5 shrink-0">
                    <div className="w-full flex items-center justify-between text-[11px] font-mono-num px-1" style={{ color: 'var(--k-text-muted)' }}>
                      <span>{page.name} — {bpItem.name}</span>
                      <span>{w}px</span>
                    </div>
                    <div
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={handleDropElement}
                      className="relative rounded-sm overflow-visible flex flex-col"
                      style={{
                        width: w,
                        minHeight: customInitH,
                        background: rootBg,
                        outline: '1px solid rgba(148,163,184,0.35)',
                        boxShadow: '0 24px 70px rgba(0,0,0,0.48), 0 0 0 1px rgba(255,255,255,0.06)',
                      }}
                    >
                      {/* Grille de fond */}
                      {layout.showGrid && (
                        <div
                          className="absolute inset-0 pointer-events-none z-30"
                          style={{
                            backgroundImage: `linear-gradient(to right, rgba(99,102,241,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(99,102,241,0.16) 1px, transparent 1px)`,
                            backgroundSize: `${layout.gridSize}px ${layout.gridSize}px`,
                          }}
                        />
                      )}

                      {/* Guides personnalisés */}
                      {layout.showGuides &&
                        layout.customGuides.x.map((gx, i) => (
                          <div
                            key={`gx-${i}`}
                            className="absolute top-0 bottom-0 w-px pointer-events-none z-40"
                            style={{ left: gx, background: 'rgba(34,211,238,0.65)' }}
                          />
                        ))}

                      {/* Arbre DOM réel de la page */}
                      <CanvasNode
                        key={`${page.rootNodeId}-${previewAnimNonce}`}
                        nodeId={page.rootNodeId}
                        breakpointId={bpItem.id}
                      />

                      {/* Calque de dessin vectoriel */}
                      {frameIdx === 0 && vectorTool !== 'none' && <VectorDrawLayer width={w} height={Math.max(customInitH, 900)} />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <ContextMenuOverlay />
    </div>
  );
}

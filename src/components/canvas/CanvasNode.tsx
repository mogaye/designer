import React, { useMemo, useRef } from 'react';
import * as LucideIcons from 'lucide-react';
import { evaluateSequenceAtTime, getAnimationKeyframesName } from '../../core/animationEngine';
import {
  compileBackgroundLayers,
  compileShadowLayers,
  isNodeHiddenAtBreakpoint,
  resolveResponsiveStyles,
  toReactStyles,
} from '../../core/styleCompiler';
import { selectActivePage, useStudioStore } from '../../store/useStudioStore';
import { hexToRgb, relativeLuminance } from '../../core/utils';
import type { ElementType } from '../../types/studio';

export function CanvasNode({ nodeId, breakpointId }: { nodeId: string; breakpointId: string }) {
  const project = useStudioStore((s) => s.project);
  const page = useStudioStore(selectActivePage);
  const selectedIds = useStudioStore((s) => s.selectedNodeIds);
  const hoveredId = useStudioStore((s) => s.hoveredNodeId);
  const activeStateId = useStudioStore((s) => s.activeStateId);
  const editingTextNodeId = useStudioStore((s) => s.editingTextNodeId);
  const layout = useStudioStore((s) => s.layout);
  const zoom = useStudioStore((s) => s.zoom);
  const activeSequenceId = useStudioStore((s) => s.activeSequenceId);
  const timelineTimeMs = useStudioStore((s) => s.timelineTimeMs);
  const timelineVisible = useStudioStore((s) => s.layout.timelineVisible);

  const selectNodes = useStudioStore((s) => s.selectNodes);
  const setHoveredNode = useStudioStore((s) => s.setHoveredNode);
  const setEditingTextNodeId = useStudioStore((s) => s.setEditingTextNodeId);
  const updateNodeContent = useStudioStore((s) => s.updateNodeContent);
  const updateNodeStyles = useStudioStore((s) => s.updateNodeStyles);
  const setContextMenu = useStudioStore((s) => s.setContextMenu);
  const addElement = useStudioStore((s) => s.addElement);
  const reparentNode = useStudioStore((s) => s.reparentNode);
  const setActiveLeftTool = useStudioStore((s) => s.setActiveLeftTool);

  const nodeRef = useRef<HTMLDivElement | null>(null);

  const node = page?.nodes[nodeId];

  // Styles Timeline évalués à l'instant t
  const timelineOverride = useMemo(() => {
    if (!timelineVisible || !page || !activeSequenceId) return {};
    const seq = page.sequences.find((s) => s.id === activeSequenceId);
    return evaluateSequenceAtTime(seq, nodeId, timelineTimeMs);
  }, [timelineVisible, page, activeSequenceId, nodeId, timelineTimeMs]);

  if (!project || !page || !node) return null;

  const isRoot = nodeId === page.rootNodeId;
  const hiddenHere = isNodeHiddenAtBreakpoint(node, project.settings.breakpoints, breakpointId);
  if (hiddenHere && !isRoot) return null;

  const isSelected = selectedIds.includes(nodeId);
  const isHovered = hoveredId === nodeId;
  const isEditing = editingTextNodeId === nodeId;

  const mergedCanonical = resolveResponsiveStyles(
    node,
    project.settings.breakpoints,
    breakpointId,
    isSelected ? activeStateId : 'normal'
  );
  const bgLayersCss = compileBackgroundLayers(node.backgroundLayers);
  const shadowCss =
    node.shadowLayers && node.shadowLayers.length > 0 ? { boxShadow: compileShadowLayers(node.shadowLayers) } : {};
  const cssStyles = toReactStyles({ ...mergedCanonical, ...bgLayersCss, ...shadowCss });

  // Application animations onLoad/loop directement visibles sur le canvas
  const loadAnims = (node.animations || [])
    .filter((a) => a.enabled && (a.trigger === 'onLoad' || a.trigger === 'loop' || a.category === 'loop'))
    .map((a) => {
      const dur = Math.max(50, Math.round(a.duration / Math.max(0.1, a.speed || 1)));
      const iter = a.iterations === 'infinite' ? 'infinite' : a.iterations || 1;
      return `${getAnimationKeyframesName(node.id, a.id)} ${dur}ms ${a.easing} ${a.delay}ms ${iter} ${a.direction} ${a.fillMode}`;
    });

  if (loadAnims.length > 0 && !timelineVisible) {
    cssStyles.animation = loadAnims.join(', ');
  }

  Object.assign(cssStyles, timelineOverride);

  // Garantit la lisibilité sur les cartes à fond sombre natif même sur une page blanche
  if (
    ['product-card', 'cart', 'modal', 'contact-form', 'signup-form', 'login-box', 'form'].includes(node.type) &&
    !mergedCanonical.color
  ) {
    const bgRgb = mergedCanonical.backgroundColor ? hexToRgb(String(mergedCanonical.backgroundColor)) : null;
    if (bgRgb && relativeLuminance(bgRgb) < 0.35) {
      cssStyles.color = '#f8fafc';
    }
  }

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setContextMenu(null);
    selectNodes([nodeId], e.shiftKey || e.metaKey || e.ctrlKey);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isSelected) selectNodes([nodeId]);
    setContextMenu({ x: e.clientX, y: e.clientY, nodeId });
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (['heading', 'paragraph', 'text', 'richtext', 'blockquote', 'badge', 'tag', 'button', 'link'].includes(node.type)) {
      setEditingTextNodeId(nodeId);
    }
  };

  // Drag direct pour éléments absolute/fixed
  const startMove = (e: React.MouseEvent) => {
    if (isRoot || node.locked || isEditing) return;
    if (mergedCanonical.position !== 'absolute' && mergedCanonical.position !== 'fixed') return;
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const curLeft = parseFloat(String(mergedCanonical.left || '0')) || 0;
    const curTop = parseFloat(String(mergedCanonical.top || '0')) || 0;
    const snap = layout.snapToGrid ? layout.gridSize : 1;

    const onMove = (ev: MouseEvent) => {
      const dx = (ev.clientX - startX) / zoom;
      const dy = (ev.clientY - startY) / zoom;
      const nextL = Math.round((curLeft + dx) / snap) * snap;
      const nextT = Math.round((curTop + dy) / snap) * snap;
      updateNodeStyles(nodeId, { left: `${nextL}px`, top: `${nextT}px` }, 'auto', true);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  // Redimensionnement par poignées (droit/bas/angle)
  const startResize = (dir: 'e' | 's' | 'se', e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const rect = nodeRef.current?.getBoundingClientRect();
    if (!rect) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const startW = rect.width / zoom;
    const startH = rect.height / zoom;
    const snap = layout.snapToGrid ? layout.gridSize : 1;

    const onMove = (ev: MouseEvent) => {
      const patch: Record<string, string> = {};
      if (dir === 'e' || dir === 'se') {
        const w = Math.max(24, Math.round((startW + (ev.clientX - startX) / zoom) / snap) * snap);
        patch.width = `${w}px`;
      }
      if (dir === 's' || dir === 'se') {
        const h = Math.max(20, Math.round((startH + (ev.clientY - startY) / zoom) / snap) * snap);
        patch.height = `${h}px`;
      }
      updateNodeStyles(nodeId, patch, 'auto', true);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  // Poignée de rotation
  const startRotate = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const rect = nodeRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const onMove = (ev: MouseEvent) => {
      const deg = Math.round((Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI + 90);
      updateNodeStyles(nodeId, { rotate: deg }, 'auto', true);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const elType = e.dataTransfer.getData('application/x-kadra-element') as ElementType;
    if (elType) {
      addElement(elType, nodeId);
      return;
    }
    const draggedNodeId = e.dataTransfer.getData('application/x-kadra-node');
    if (draggedNodeId && draggedNodeId !== nodeId) {
      reparentNode(draggedNodeId, nodeId);
    }
  };

  const selectionChromeStyle: React.CSSProperties =
    isSelected && !isRoot
      ? { outline: '2px solid #6366f1', outlineOffset: '1px' }
      : isHovered && !isRoot
        ? { outline: '1px dashed rgba(34,211,238,0.85)', outlineOffset: '0px' }
        : layout.showOutlines && !isRoot
          ? { outline: '1px dashed rgba(148,163,184,0.28)' }
          : {};

  const spacingOutline: React.CSSProperties =
    layout.showSpacingOverlay && !isRoot
      ? { boxShadow: 'inset 0 0 0 1px rgba(16,185,129,0.35)' }
      : {};

  const renderIcon = (name: string | undefined) => {
    const Icon = (LucideIcons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[name || 'Sparkles'] || LucideIcons.Sparkles;
    return <Icon className="w-5 h-5" />;
  };

  // Rendu interne selon le type d'élément
  const renderInner = () => {
    // Édition de texte en direct
    if (isEditing && node.type === 'richtext') {
      return (
        <div
          contentEditable
          suppressContentEditableWarning
          autoFocus
          onBlur={(e) => {
            updateNodeContent(nodeId, { html: e.currentTarget.innerHTML });
            setEditingTextNodeId(null);
          }}
          dangerouslySetInnerHTML={{ __html: node.content.html || '' }}
        />
      );
    }
    if (isEditing) {
      return (
        <span
          contentEditable
          suppressContentEditableWarning
          autoFocus
          onBlur={(e) => {
            updateNodeContent(nodeId, { text: e.currentTarget.textContent || '' });
            setEditingTextNodeId(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              updateNodeContent(nodeId, { text: e.currentTarget.textContent || '' });
              setEditingTextNodeId(null);
            }
          }}
        >
          {node.content.text || ''}
        </span>
      );
    }

    switch (node.type) {
      case 'image':
      case 'masked-image':
        return (
          <img
            src={node.content.src}
            alt={node.accessibility.alt || node.name}
            draggable={false}
            style={{ width: '100%', height: '100%', objectFit: mergedCanonical.objectFit || 'cover', borderRadius: 'inherit', display: 'block' }}
          />
        );
      case 'overlay-image':
        return (
          <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            <img src={node.content.src} alt={node.accessibility.alt || node.name} draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.72), transparent)', display: 'flex', alignItems: 'flex-end', padding: 20, color: '#fff', fontWeight: 600 }}>
              {node.content.text}
            </div>
          </div>
        );
      case 'gallery':
        return (node.content.items || []).map((it) => (
          <div key={it.id} style={{ borderRadius: 12, overflow: 'hidden', background: '#131722', color: '#f8fafc', border: '1px solid rgba(148,163,184,0.14)' }}>
            <img src={it.image} alt={it.title} style={{ width: '100%', height: 140, objectFit: 'cover', display: 'block' }} />
            <div style={{ padding: 10 }}>
              <div style={{ fontWeight: 600, fontSize: 13 }}>{it.title}</div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>{it.body}</div>
            </div>
          </div>
        ));
      case 'carousel':
      case 'slider': {
        const first = (node.content.items || [])[0];
        return first ? (
          <div style={{ position: 'relative', width: '100%', height: 280 }}>
            <img src={first.image} alt={first.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(9,11,18,.88), transparent)', color: '#f8fafc', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: 24 }}>
              <div style={{ fontSize: 22, fontWeight: 700 }}>{first.title}</div>
              <div style={{ fontSize: 13, color: '#cbd5e1' }}>{first.body}</div>
            </div>
          </div>
        ) : null;
      }
      case 'video':
      case 'bg-video':
        return (
          <div style={{ width: '100%', height: '100%', position: 'relative', background: '#05070c', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {node.content.src ? (
              <video src={node.content.src} poster={node.content.poster} controls={node.content.controls} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <>
                {node.content.poster && <img src={node.content.poster} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.45 }} />}
                <div style={{ position: 'absolute', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, color: '#fff' }}>
                  <LucideIcons.PlayCircle className="w-10 h-10 opacity-90" />
                  <span style={{ fontSize: 11, opacity: 0.8 }}>{node.type === 'bg-video' ? 'Vidéo d’arrière-plan' : 'Lecteur vidéo HTML5'}</span>
                </div>
              </>
            )}
          </div>
        );
      case 'audio':
        return (
          <div>
            <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 8 }}>{node.content.text}</div>
            <div style={{ height: 32, borderRadius: 999, background: 'rgba(99,102,241,0.18)', display: 'flex', alignItems: 'center', padding: '0 12px', gap: 10 }}>
              <LucideIcons.Play className="w-3.5 h-3.5 text-indigo-300" />
              <div style={{ flex: 1, height: 3, borderRadius: 99, background: 'rgba(255,255,255,0.2)' }}>
                <div style={{ width: '35%', height: '100%', background: '#818cf8', borderRadius: 99 }} />
              </div>
              <span style={{ fontSize: 10, opacity: 0.7 }}>01:24 / 03:45</span>
            </div>
          </div>
        );
      case 'shape':
      case 'svg': {
        const vec = node.content.vector;
        if (!vec) return null;
        return (
          <svg viewBox={vec.viewBox} width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            {vec.paths.map((p) => (
              <path
                key={p.id}
                d={p.d}
                fill={p.fill || 'none'}
                stroke={p.stroke || 'none'}
                strokeWidth={p.strokeWidth ?? 0}
                strokeDasharray={p.strokeDasharray}
                opacity={p.opacity}
              />
            ))}
          </svg>
        );
      }
      case 'icon':
        return renderIcon(node.content.iconName);
      case 'richtext':
        return <div dangerouslySetInnerHTML={{ __html: node.content.html || '' }} />;
      case 'unordered-list':
      case 'ordered-list': {
        const ListTag = node.type === 'ordered-list' ? 'ol' : 'ul';
        return (
          <ListTag style={{ margin: 0, paddingLeft: 20 }}>
            {(node.content.items || []).map((i) => <li key={i.id}>{i.title}</li>)}
          </ListTag>
        );
      }
      case 'codeblock':
        return <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>{node.content.text}</pre>;
      case 'counter':
        return (
          <>
            <div style={{ fontSize: 38, fontWeight: 800, letterSpacing: '-0.03em', color: cssStyles.color || 'inherit' }}>{node.content.text}</div>
            <div style={{ fontSize: 13, opacity: 0.72 }}>{node.content.badgeText}</div>
          </>
        );
      case 'accordion':
        return (node.content.items || []).map((it, idx) => (
          <div key={it.id} style={{ border: '1px solid rgba(148,163,184,0.16)', borderRadius: 12, padding: '14px 18px', background: '#121622', color: '#f8fafc' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: 14 }}>
              <span>{it.title}</span>
              <span style={{ color: '#818cf8' }}>{idx === 0 ? '−' : '+'}</span>
            </div>
            {idx === 0 && <div style={{ marginTop: 8, fontSize: 13, color: '#94a3b8', lineHeight: 1.6 }}>{it.body}</div>}
          </div>
        ));
      case 'tabs':
        return (
          <div>
            <div style={{ display: 'flex', gap: 6, borderBottom: '1px solid rgba(148,163,184,0.18)', paddingBottom: 8 }}>
              {(node.content.items || []).map((it, i) => (
                <span key={it.id} style={{ padding: '7px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600, background: i === 0 ? 'rgba(99,102,241,0.22)' : 'transparent', color: i === 0 ? '#6366f1' : 'inherit', opacity: i === 0 ? 1 : 0.72 }}>
                  {it.title}
                </span>
              ))}
            </div>
            <div style={{ padding: '16px 4px', fontSize: 13.5, opacity: 0.85, lineHeight: 1.6 }}>
              {node.content.items?.[0]?.body}
            </div>
          </div>
        );
      case 'table':
        return (
          <table style={{ width: '100%', borderCollapse: 'collapse', background: '#121622', color: '#f8fafc', fontSize: 13 }}>
            <thead>
              <tr>
                {(node.content.tableHeaders || []).map((h, i) => (
                  <th key={i} style={{ textAlign: 'left', padding: '11px 14px', borderBottom: '1px solid rgba(148,163,184,0.18)', color: '#f8fafc' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(node.content.tableRows || []).map((row, ri) => (
                <tr key={ri}>
                  {row.map((cell, ci) => (
                    <td key={ci} style={{ padding: '10px 14px', borderBottom: '1px solid rgba(148,163,184,0.08)', color: '#94a3b8' }}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        );
      case 'progress':
        return (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
              <span>{node.content.text}</span>
              <span>{node.content.progressValue ?? 0}%</span>
            </div>
            <div style={{ height: 8, borderRadius: 99, background: 'rgba(148,163,184,0.2)', overflow: 'hidden' }}>
              <div style={{ width: `${node.content.progressValue ?? 0}%`, height: '100%', background: 'linear-gradient(90deg, #6366f1, #22d3ee)' }} />
            </div>
          </div>
        );
      case 'countdown':
        return (
          <>
            <span style={{ fontSize: 11, color: '#a5b4fc' }}>{node.content.text}</span>
            <span style={{ fontSize: 22, fontWeight: 700, fontFamily: 'monospace' }}>11j 23h 59m 42s</span>
          </>
        );
      case 'product-card':
        return (
          <>
            <img src={node.content.src} alt={node.content.text} style={{ width: '100%', height: 180, objectFit: 'cover', borderRadius: 12 }} />
            <span style={{ fontSize: 10.5, color: '#a5b4fc', fontWeight: 600 }}>{node.content.badgeText}</span>
            <div style={{ fontSize: 17, fontWeight: 700 }}>{node.content.text}</div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'baseline' }}>
              <strong style={{ fontSize: 19 }}>{node.content.price}</strong>
              <span style={{ textDecoration: 'line-through', color: '#64748b', fontSize: 13 }}>{node.content.salePrice}</span>
            </div>
            <div style={{ padding: '9px 14px', borderRadius: 9, background: '#6366f1', color: '#fff', fontSize: 12.5, fontWeight: 600, textAlign: 'center' }}>
              Ajouter au panier
            </div>
          </>
        );
      case 'sale-price':
        return (
          <>
            <strong style={{ fontSize: 28, fontWeight: 800 }}>{node.content.price}</strong>
            <span style={{ textDecoration: 'line-through', color: '#64748b', fontSize: 15 }}>{node.content.salePrice}</span>
          </>
        );
      case 'reviews':
        return (
          <>
            <div style={{ color: '#facc15', fontSize: 15, marginBottom: 8 }}>{'★'.repeat(Math.round(node.content.rating || 5))}</div>
            <div style={{ fontSize: 14, lineHeight: 1.6, marginBottom: 10 }}>{node.content.text}</div>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>{node.content.badgeText}</div>
          </>
        );
      case 'contact-form':
      case 'signup-form':
      case 'login-box':
        return (
          <>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{node.content.text}</div>
            {node.type === 'contact-form' && (
              <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid rgba(148,163,184,0.2)', background: '#0c0f16', fontSize: 12.5, color: '#64748b' }}>Votre nom</div>
            )}
            <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid rgba(148,163,184,0.2)', background: '#0c0f16', fontSize: 12.5, color: '#64748b' }}>vous@exemple.fr</div>
            {node.type === 'contact-form' && (
              <div style={{ padding: '10px 12px', height: 84, borderRadius: 8, border: '1px solid rgba(148,163,184,0.2)', background: '#0c0f16', fontSize: 12.5, color: '#64748b' }}>Votre message...</div>
            )}
            {node.type === 'login-box' && (
              <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid rgba(148,163,184,0.2)', background: '#0c0f16', fontSize: 12.5, color: '#64748b' }}>••••••••</div>
            )}
            <div style={{ padding: '11px 18px', borderRadius: 10, background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', color: '#fff', fontWeight: 600, fontSize: 13, textAlign: 'center' }}>
              {node.type === 'login-box' ? 'Se connecter' : 'Envoyer'}
            </div>
          </>
        );
      case 'input':
      case 'email-input':
      case 'password-input':
      case 'tel-input':
      case 'number-input':
      case 'date-input':
      case 'textarea':
      case 'select':
      case 'file-upload':
      case 'dropdown':
      case 'search':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, width: '100%' }}>
            {node.content.text && <span style={{ fontSize: 12, opacity: 0.78 }}>{node.content.text}</span>}
            <div style={{ padding: '9px 12px', minHeight: node.type === 'textarea' ? 76 : 'auto', borderRadius: 8, border: '1px solid rgba(148,163,184,0.22)', background: '#0c0f16', fontSize: 12.5, color: '#94a3b8' }}>
              {node.content.placeholder || node.content.options?.[0] || 'Champ'}
            </div>
          </div>
        );
      case 'checkbox':
      case 'radio':
        return (
          <>
            <span style={{ width: 14, height: 14, borderRadius: node.type === 'radio' ? '50%' : 3, border: '1.5px solid #6366f1', display: 'inline-block' }} />
            <span>{node.content.text}</span>
          </>
        );
      case 'hamburger':
        return <LucideIcons.Menu className="w-5 h-5" />;
      case 'modal':
        return (
          <>
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>{node.content.text}</div>
            <div style={{ fontSize: 13, color: '#94a3b8', lineHeight: 1.6 }}>{node.content.html}</div>
          </>
        );
      case 'variants':
        return (node.content.options || []).map((o) => (
          <span key={o} style={{ padding: '6px 12px', borderRadius: 8, fontSize: 12, border: o === node.content.value ? '1px solid #6366f1' : '1px solid rgba(148,163,184,0.2)', background: o === node.content.value ? 'rgba(99,102,241,0.18)' : 'transparent' }}>
            {o}
          </span>
        ));
      case 'quantity':
        return (
          <div style={{ display: 'inline-flex', alignItems: 'center', border: '1px solid rgba(148,163,184,0.22)', borderRadius: 8, overflow: 'hidden' }}>
            <span style={{ padding: '6px 12px' }}>−</span>
            <span style={{ padding: '6px 14px', fontWeight: 600 }}>{node.content.value || 1}</span>
            <span style={{ padding: '6px 12px' }}>+</span>
          </div>
        );
      case 'cart':
        return (
          <>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{node.content.text}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, paddingTop: 10, borderTop: '1px solid rgba(148,163,184,0.14)', fontWeight: 700 }}>
              <span>Total</span><span>{node.content.price}</span>
            </div>
          </>
        );
      case 'divider':
        return null;
      case 'heading':
      case 'paragraph':
      case 'text':
      case 'blockquote':
      case 'badge':
      case 'tag':
      case 'button':
      case 'buy-btn':
      case 'submit-btn':
      case 'floating-btn':
      case 'back-to-top':
      case 'link':
      case 'price':
      case 'notification':
      case 'tooltip':
        return node.content.text || '';
      default: {
        if (node.childrenIds.length > 0) {
          return node.childrenIds.map((cid) => <CanvasNode key={cid} nodeId={cid} breakpointId={breakpointId} />);
        }
        if (isRoot) {
          const rootRgb = mergedCanonical.backgroundColor ? hexToRgb(String(mergedCanonical.backgroundColor)) : null;
          const isLightRoot = rootRgb ? relativeLuminance(rootRgb) > 0.55 : project.settings.themeMode === 'light';
          const borderColor = isLightRoot ? 'rgba(99,102,241,0.35)' : 'rgba(129,140,248,0.38)';
          const cardBg = isLightRoot ? 'rgba(99,102,241,0.04)' : 'rgba(15,23,42,0.55)';
          const titleColor = isLightRoot ? '#0f172a' : '#f8fafc';
          const mutedColor = isLightRoot ? '#475569' : '#94a3b8';
          const btnBg = isLightRoot ? '#ffffff' : 'rgba(30,41,59,0.85)';
          const btnBorder = isLightRoot ? 'rgba(15,23,42,0.14)' : 'rgba(148,163,184,0.24)';

          const quickActions: Array<{ label: string; onClick: () => void; primary?: boolean }> = [
            { label: '+ Section', onClick: () => setActiveLeftTool('sections'), primary: true },
            { label: '+ Titre', onClick: () => addElement('heading', nodeId) },
            { label: '+ Paragraphe', onClick: () => addElement('paragraph', nodeId) },
            { label: '+ Conteneur', onClick: () => addElement('container', nodeId) },
            { label: '+ Bouton', onClick: () => addElement('button', nodeId) },
          ];

          return (
            <div
              data-kadra-editor-only="true"
              style={{
                flex: 1,
                width: '100%',
                minHeight: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 40,
                boxSizing: 'border-box',
              }}
            >
              <div
                style={{
                  maxWidth: 520,
                  width: '100%',
                  border: `1.5px dashed ${borderColor}`,
                  borderRadius: 18,
                  padding: '36px 28px',
                  textAlign: 'center',
                  background: cardBg,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    background: 'rgba(99,102,241,0.14)',
                    color: '#6366f1',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <LucideIcons.LayoutTemplate className="w-5 h-5" />
                </div>
                <div style={{ fontSize: 18, fontWeight: 700, color: titleColor }}>
                  Page vierge prête à concevoir
                </div>
                <div style={{ fontSize: 13, lineHeight: 1.5, color: mutedColor, maxWidth: 400 }}>
                  Cliquez ou glissez un élément depuis le panneau de gauche pour commencer à construire votre page.
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 8 }}>
                  {quickActions.map((act) => (
                    <button
                      key={act.label}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        act.onClick();
                      }}
                      style={{
                        padding: '8px 14px',
                        borderRadius: 9,
                        fontSize: 12.5,
                        fontWeight: 600,
                        cursor: 'pointer',
                        border: act.primary ? '1px solid #6366f1' : `1px solid ${btnBorder}`,
                        background: act.primary ? '#6366f1' : btnBg,
                        color: act.primary ? '#ffffff' : titleColor,
                      }}
                    >
                      {act.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        }
        return (
          <div style={{ fontSize: 10, color: 'rgba(148,163,184,0.45)', border: '1px dashed rgba(148,163,184,0.2)', borderRadius: 6, padding: '10px 12px', textAlign: 'center' }}>
            {node.name} (vide — déposez un élément)
          </div>
        );
      }
    }
  };

  return (
    <div
      ref={nodeRef}
      draggable={!isRoot && !node.locked && mergedCanonical.position !== 'absolute' && mergedCanonical.position !== 'fixed' && !isEditing}
      onDragStart={(e) => {
        e.stopPropagation();
        e.dataTransfer.setData('application/x-kadra-node', nodeId);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onDrop={handleDrop}
      onMouseDown={startMove}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onContextMenu={handleContextMenu}
      onMouseEnter={(e) => {
        e.stopPropagation();
        setHoveredNode(nodeId);
      }}
      onMouseLeave={() => {
        if (hoveredId === nodeId) setHoveredNode(null);
      }}
      style={{
        ...cssStyles,
        ...(isRoot ? { width: '100%', minHeight: '100%', flex: 1 } : {}),
        ...selectionChromeStyle,
        ...spacingOutline,
        position: cssStyles.position || 'relative',
        cursor: node.locked ? 'not-allowed' : cssStyles.cursor || 'pointer',
      }}
    >
      {renderInner()}

      {/* Chrome de sélection : badge + poignées redimensionnement & rotation */}
      {isSelected && !isRoot && !isEditing && (
        <>
          <div
            className="absolute -top-[18px] left-0 px-1.5 py-[1px] text-[9px] font-semibold text-white rounded-t flex items-center gap-1 whitespace-nowrap pointer-events-none z-50"
            style={{ background: '#6366f1' }}
          >
            {node.name}
            {node.componentId && <span className="opacity-80">◆</span>}
          </div>

          {!node.locked && (
            <>
              {/* Rotation */}
              <div
                onMouseDown={startRotate}
                className="absolute -top-6 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-white border-2 border-cyan-400 cursor-grab z-50 shadow"
                title="Faire pivoter"
              />
              {/* Droit */}
              <div
                onMouseDown={(e) => startResize('e', e)}
                className="absolute right-[-4px] top-1/2 -translate-y-1/2 w-2 h-5 rounded-full bg-white border-2 border-indigo-500 cursor-ew-resize z-50"
                title="Redimensionner largeur"
              />
              {/* Bas */}
              <div
                onMouseDown={(e) => startResize('s', e)}
                className="absolute bottom-[-4px] left-1/2 -translate-x-1/2 w-5 h-2 rounded-full bg-white border-2 border-indigo-500 cursor-ns-resize z-50"
                title="Redimensionner hauteur"
              />
              {/* Coin SE */}
              <div
                onMouseDown={(e) => startResize('se', e)}
                className="absolute right-[-5px] bottom-[-5px] w-2.5 h-2.5 rounded-sm bg-white border-2 border-indigo-500 cursor-nwse-resize z-50"
                title="Redimensionner"
              />
            </>
          )}
        </>
      )}
    </div>
  );
}

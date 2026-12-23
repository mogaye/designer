import type React from 'react';
import type { Breakpoint, ElementStateId, StudioNode, StyleProperties } from '../types/studio';
import { camelToKebab } from './utils';

const TRANSFORM_KEYS = new Set([
  'translateX',
  'translateY',
  'translateZ',
  'scaleX',
  'scaleY',
  'rotate',
  'rotateX',
  'rotateY',
  'skewX',
  'skewY',
]);

/**
 * Construit la valeur CSS transform complète à partir des propriétés atomiques.
 */
export function buildTransformString(styles: Partial<StyleProperties>): string | undefined {
  const parts: string[] = [];
  if (styles.perspective) parts.push(`perspective(${styles.perspective})`);
  if (styles.translateX && styles.translateX !== '0px' && styles.translateX !== '0') {
    parts.push(`translateX(${styles.translateX})`);
  }
  if (styles.translateY && styles.translateY !== '0px' && styles.translateY !== '0') {
    parts.push(`translateY(${styles.translateY})`);
  }
  if (styles.translateZ && styles.translateZ !== '0px' && styles.translateZ !== '0') {
    parts.push(`translateZ(${styles.translateZ})`);
  }
  if (styles.rotate !== undefined && Number(styles.rotate) !== 0) {
    parts.push(`rotate(${styles.rotate}deg)`);
  }
  if (styles.rotateX !== undefined && Number(styles.rotateX) !== 0) {
    parts.push(`rotateX(${styles.rotateX}deg)`);
  }
  if (styles.rotateY !== undefined && Number(styles.rotateY) !== 0) {
    parts.push(`rotateY(${styles.rotateY}deg)`);
  }
  if (styles.skewX !== undefined && Number(styles.skewX) !== 0) {
    parts.push(`skewX(${styles.skewX}deg)`);
  }
  if (styles.skewY !== undefined && Number(styles.skewY) !== 0) {
    parts.push(`skewY(${styles.skewY}deg)`);
  }
  if (styles.scaleX !== undefined && Number(styles.scaleX) !== 1) {
    parts.push(`scaleX(${styles.scaleX})`);
  }
  if (styles.scaleY !== undefined && Number(styles.scaleY) !== 1) {
    parts.push(`scaleY(${styles.scaleY})`);
  }
  if (styles.transform) parts.push(styles.transform);
  return parts.length > 0 ? parts.join(' ') : undefined;
}

/**
 * Résout l'héritage responsive depuis le breakpoint de base jusqu'au breakpoint actif.
 * L'ordre d'héritage suit l'ordre des breakpoints décroissant en largeur.
 */
export function resolveResponsiveStyles(
  node: StudioNode,
  breakpoints: Breakpoint[],
  activeBreakpointId: string,
  activeState: ElementStateId = 'normal'
): StyleProperties {
  const ordered = [...breakpoints].sort((a, b) => b.width - a.width);
  const merged: StyleProperties = { ...node.styles };

  const targetIdx = ordered.findIndex((b) => b.id === activeBreakpointId);
  if (targetIdx >= 0) {
    for (let i = 0; i <= targetIdx; i++) {
      const bp = ordered[i];
      if (!bp.isBase && node.responsiveStyles?.[bp.id]) {
        Object.assign(merged, node.responsiveStyles[bp.id]);
      }
    }
  }

  if (activeState && activeState !== 'normal' && node.stateStyles?.[activeState]) {
    Object.assign(merged, node.stateStyles[activeState]);
  }

  return merged;
}

export function isNodeHiddenAtBreakpoint(
  node: StudioNode,
  breakpoints: Breakpoint[],
  activeBreakpointId: string
): boolean {
  if (node.hidden) return true;
  if (node.responsiveHidden?.[activeBreakpointId] !== undefined) {
    return Boolean(node.responsiveHidden[activeBreakpointId]);
  }
  // Hérite uniquement si non défini sur le breakpoint actif ? On vérifie l'exact + le plus proche supérieur
  const ordered = [...breakpoints].sort((a, b) => b.width - a.width);
  const targetIdx = ordered.findIndex((b) => b.id === activeBreakpointId);
  if (targetIdx > 0) {
    for (let i = targetIdx - 1; i >= 0; i--) {
      if (node.responsiveHidden?.[ordered[i].id]) return true;
    }
  }
  return false;
}

/**
 * Convertit des StyleProperties canoniques en objet React.CSSProperties pour le Canvas.
 */
export function toReactStyles(styles: Partial<StyleProperties>): React.CSSProperties {
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(styles)) {
    if (v === undefined || v === null || v === '') continue;
    if (TRANSFORM_KEYS.has(k) || k === 'transform' || k === 'perspective' || k === 'customCss') continue;
    if (k === 'lineClamp') {
      out.display = '-webkit-box';
      out.WebkitLineClamp = Number(v);
      out.WebkitBoxOrient = 'vertical';
      out.overflow = 'hidden';
      continue;
    }
    if (k === 'webkitTextStroke') {
      out.WebkitTextStroke = String(v);
      continue;
    }
    if (k === 'webkitTextFillColor') {
      out.WebkitTextFillColor = String(v);
      continue;
    }
    if (k === 'backgroundClip') {
      out.backgroundClip = String(v);
      out.WebkitBackgroundClip = String(v);
      continue;
    }
    if (k === 'backdropFilter') {
      out.backdropFilter = String(v);
      out.WebkitBackdropFilter = String(v);
      continue;
    }
    if (k === 'columnGapText') {
      out.columnGap = String(v);
      continue;
    }
    out[k] = v;
  }

  const tf = buildTransformString(styles);
  if (tf) out.transform = tf;

  // Application éventuelle de customCss inline simplifiée
  if (styles.customCss) {
    styles.customCss.split(';').forEach((decl) => {
      const idx = decl.indexOf(':');
      if (idx > 0) {
        const prop = decl.slice(0, idx).trim();
        const val = decl.slice(idx + 1).trim();
        if (prop && val) {
          const camel = prop.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
          out[camel] = val;
        }
      }
    });
  }

  return out as React.CSSProperties;
}

/**
 * Convertit des StyleProperties canoniques en déclarations CSS texte propres.
 */
export function styleObjectToCss(styles: Partial<StyleProperties>, indent = '  '): string {
  const lines: string[] = [];
  for (const [k, v] of Object.entries(styles)) {
    if (v === undefined || v === null || v === '') continue;
    if (TRANSFORM_KEYS.has(k) || k === 'transform' || k === 'perspective' || k === 'customCss') continue;
    if (k === 'lineClamp') {
      lines.push(`${indent}display: -webkit-box;`);
      lines.push(`${indent}-webkit-line-clamp: ${v};`);
      lines.push(`${indent}-webkit-box-orient: vertical;`);
      lines.push(`${indent}overflow: hidden;`);
      continue;
    }
    if (k === 'columnGapText') {
      lines.push(`${indent}column-gap: ${v};`);
      continue;
    }
    if (k === 'backgroundClip' && String(v) === 'text') {
      lines.push(`${indent}background-clip: text;`);
      lines.push(`${indent}-webkit-background-clip: text;`);
      continue;
    }
    if (k === 'backdropFilter') {
      lines.push(`${indent}backdrop-filter: ${v};`);
      lines.push(`${indent}-webkit-backdrop-filter: ${v};`);
      continue;
    }
    lines.push(`${indent}${camelToKebab(k)}: ${v};`);
  }

  const tf = buildTransformString(styles);
  if (tf) lines.push(`${indent}transform: ${tf};`);

  if (styles.customCss) {
    styles.customCss
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((decl) => {
        lines.push(`${indent}${decl};`);
      });
  }

  return lines.join('\n');
}

/**
 * Convertit les couches d'arrière-plan en valeur CSS.
 */
export function compileBackgroundLayers(layers: StudioNode['backgroundLayers']): Partial<StyleProperties> {
  if (!layers || layers.length === 0) return {};
  const images: string[] = [];
  const sizes: string[] = [];
  const positions: string[] = [];
  const repeats: string[] = [];
  let bgColor: string | undefined;

  for (const layer of layers) {
    if (layer.type === 'color') {
      bgColor = layer.value;
    } else if (layer.type === 'gradient') {
      images.push(layer.value);
      sizes.push(layer.size || 'cover');
      positions.push(layer.position || 'center');
      repeats.push(layer.repeat || 'no-repeat');
    } else if (layer.type === 'image') {
      images.push(`url("${layer.value}")`);
      sizes.push(layer.size || 'cover');
      positions.push(layer.position || 'center');
      repeats.push(layer.repeat || 'no-repeat');
    } else if (layer.type === 'pattern') {
      images.push(layer.value);
      sizes.push(layer.size || '24px 24px');
      positions.push(layer.position || '0 0');
      repeats.push(layer.repeat || 'repeat');
    }
  }

  const res: Partial<StyleProperties> = {};
  if (bgColor) res.backgroundColor = bgColor;
  if (images.length > 0) {
    res.backgroundImage = images.join(', ');
    res.backgroundSize = sizes.join(', ');
    res.backgroundPosition = positions.join(', ');
    res.backgroundRepeat = repeats.join(', ');
  }
  return res;
}

export function compileShadowLayers(layers: StudioNode['shadowLayers']): string {
  if (!layers || layers.length === 0) return 'none';
  return layers
    .map((l) => `${l.inset ? 'inset ' : ''}${l.x}px ${l.y}px ${l.blur}px ${l.spread}px ${l.color}`)
    .join(', ');
}

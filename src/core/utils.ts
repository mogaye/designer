import type { StudioNode } from '../types/studio';

let counter = 0;

export function uid(prefix = 'id'): string {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}_${counter.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function deepClone<T>(obj: T): T {
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(obj);
    } catch {
      // fallback JSON
    }
  }
  return JSON.parse(JSON.stringify(obj)) as T;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'element';
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
}

export function formatMs(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

export function camelToKebab(str: string): string {
  if (str.startsWith('webkit')) {
    return '-' + str.replace(/([A-Z])/g, '-$1').toLowerCase();
  }
  return str.replace(/([A-Z])/g, '-$1').toLowerCase();
}

export function kebabToCamel(str: string): string {
  if (str.startsWith('-webkit-')) {
    return str.slice(1).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  }
  return str.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
}

export function parseNumericUnit(val: string | number | undefined): { num: number; unit: string } {
  if (val === undefined || val === null || val === '') return { num: 0, unit: 'px' };
  const s = String(val).trim();
  const m = s.match(/^(-?\d*\.?\d+)([a-z%]*)$/i);
  if (!m) return { num: 0, unit: 'px' };
  return { num: parseFloat(m[1]), unit: m[2] || 'px' };
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function collectSubtreeIds(nodes: Record<string, StudioNode>, rootId: string): string[] {
  const result: string[] = [];
  const visit = (id: string) => {
    const node = nodes[id];
    if (!node) return;
    result.push(id);
    node.childrenIds.forEach(visit);
  };
  visit(rootId);
  return result;
}

export function isDescendant(nodes: Record<string, StudioNode>, potentialParentId: string, candidateId: string): boolean {
  let current = nodes[potentialParentId];
  let guard = 0;
  while (current && current.parentId && guard < 200) {
    if (current.parentId === candidateId) return true;
    current = nodes[current.parentId];
    guard += 1;
  }
  return false;
}

export function hexToRgb(color: string): [number, number, number] | null {
  if (!color) return null;
  const c = color.trim();
  if (c.startsWith('#')) {
    const hex = c.slice(1);
    if (hex.length === 3) {
      return [
        parseInt(hex[0] + hex[0], 16),
        parseInt(hex[1] + hex[1], 16),
        parseInt(hex[2] + hex[2], 16),
      ];
    }
    if (hex.length >= 6) {
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
      ];
    }
  }
  const rgbMatch = c.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbMatch) {
    return [parseInt(rgbMatch[1], 10), parseInt(rgbMatch[2], 10), parseInt(rgbMatch[3], 10)];
  }
  return null;
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toH = (v: number) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return `#${toH(r)}${toH(g)}${toH(b)}`;
}

export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn: h = (gn - bn) / d + (gn < bn ? 6 : 0); break;
      case gn: h = (bn - rn) / d + 2; break;
      case bn: h = (rn - gn) / d + 4; break;
    }
    h /= 6;
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

export function relativeLuminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(fgColor: string, bgColor: string): number | null {
  const fg = hexToRgb(fgColor);
  const bg = hexToRgb(bgColor);
  if (!fg || !bg) return null;
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function rgbToOklchApprox(r: number, g: number, b: number): string {
  // Conversion sRGB -> linear -> OKLab -> OKLCH (formule Björn Ottosson)
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const lr = lin(r), lg = lin(g), lb = lin(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  const C = Math.sqrt(a * a + bb * bb);
  let H = Math.atan2(bb, a) * (180 / Math.PI);
  if (H < 0) H += 360;
  return `oklch(${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${H.toFixed(1)})`;
}

export function hslToHex(h: number, s: number, l: number): string {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

export function cloneSubtreeWithNewIds(
  sourceNodes: Record<string, StudioNode>,
  rootId: string,
  newParentId: string | null = null
): { rootId: string; nodes: Record<string, StudioNode> } {
  const idMap: Record<string, string> = {};
  const result: Record<string, StudioNode> = {};
  const ids = collectSubtreeIds(sourceNodes, rootId);
  for (const oldId of ids) {
    idMap[oldId] = uid('n');
  }
  for (const oldId of ids) {
    const orig = sourceNodes[oldId];
    const cloned = deepClone(orig);
    cloned.id = idMap[oldId];
    cloned.parentId = oldId === rootId ? newParentId : (orig.parentId ? idMap[orig.parentId] || null : null);
    cloned.childrenIds = orig.childrenIds.map((cid) => idMap[cid]).filter(Boolean);
    result[cloned.id] = cloned;
  }
  return { rootId: idMap[rootId], nodes: result };
}

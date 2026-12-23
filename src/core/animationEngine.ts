import type {
  AnimationSequence,
  AnimatableProperty,
  NodeAnimation,
  StudioNode,
  TimelineTrack,
} from '../types/studio';
import { clamp } from './utils';

/**
 * Moteur d'animation partagé :
 * 1) Génère de vraies règles CSS @keyframes pour chaque preset et paramètre (utilisé par Canvas, Preview & Export ZIP)
 * 2) Calcule l'état interpolé exact d'un nœud à l'instant t pour la Timeline multi-pistes
 * 3) Fournit le script autonome js/animations.js exportable sans aucune dépendance IA ou externe
 */

export function parseCubicBezier(easing: string): [number, number, number, number] | null {
  if (!easing) return null;
  const presets: Record<string, [number, number, number, number]> = {
    linear: [0, 0, 1, 1],
    ease: [0.25, 0.1, 0.25, 1],
    'ease-in': [0.42, 0, 1, 1],
    'ease-out': [0, 0, 0.58, 1],
    'ease-in-out': [0.42, 0, 0.58, 1],
  };
  if (presets[easing]) return presets[easing];
  const m = easing.match(/cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/);
  if (!m) return null;
  return [parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3]), parseFloat(m[4])];
}

export function evalCubicBezier(t: number, p1x: number, p1y: number, p2x: number, p2y: number): number {
  const xTarget = clamp(t, 0, 1);
  // Newton-Raphson + bisection fallback
  let u = xTarget;
  for (let i = 0; i < 6; i++) {
    const cx = 3 * p1x;
    const bx = 3 * (p2x - p1x) - cx;
    const ax = 1 - cx - bx;
    const x = ((ax * u + bx) * u + cx) * u - xTarget;
    const dx = (3 * ax * u + 2 * bx) * u + cx;
    if (Math.abs(x) < 1e-4) break;
    if (Math.abs(dx) < 1e-6) break;
    u = clamp(u - x / dx, 0, 1);
  }
  const cy = 3 * p1y;
  const by = 3 * (p2y - p1y) - cy;
  const ay = 1 - cy - by;
  return ((ay * u + by) * u + cy) * u;
}

export function applyEasing(t: number, easing: string): number {
  const cb = parseCubicBezier(easing);
  if (cb) return evalCubicBezier(t, cb[0], cb[1], cb[2], cb[3]);
  return clamp(t, 0, 1);
}

/**
 * Interpole une valeur numérique ou une couleur hex à l'instant t entre deux keyframes.
 */
function interpolateValue(a: string | number, b: string | number, p: number, prop: AnimatableProperty): string | number {
  if (prop === 'backgroundColor' || prop === 'color') {
    const hexA = String(a).replace('#', '');
    const hexB = String(b).replace('#', '');
    if (hexA.length >= 6 && hexB.length >= 6) {
      const ar = parseInt(hexA.slice(0, 2), 16), ag = parseInt(hexA.slice(2, 4), 16), ab = parseInt(hexA.slice(4, 6), 16);
      const br = parseInt(hexB.slice(0, 2), 16), bg = parseInt(hexB.slice(2, 4), 16), bb = parseInt(hexB.slice(4, 6), 16);
      const r = Math.round(ar + (br - ar) * p);
      const g = Math.round(ag + (bg - ag) * p);
      const bl = Math.round(ab + (bb - ab) * p);
      return `#${[r, g, bl].map((v) => clamp(v, 0, 255).toString(16).padStart(2, '0')).join('')}`;
    }
    return p < 0.5 ? a : b;
  }
  if (prop === 'clipPath' || prop === 'boxShadow') {
    return p < 0.5 ? a : b;
  }
  const na = typeof a === 'number' ? a : parseFloat(String(a)) || 0;
  const nb = typeof b === 'number' ? b : parseFloat(String(b)) || 0;
  return na + (nb - na) * p;
}

/**
 * Évalue toutes les pistes de la Timeline à l'instant `timeMs` pour un nœud donné.
 * Retourne un objet CSS prêt à appliquer en direct sur le Canvas.
 */
export function evaluateSequenceAtTime(
  sequence: AnimationSequence | undefined,
  nodeId: string,
  timeMs: number
): Record<string, string | number> {
  if (!sequence) return {};
  const tracks = sequence.tracks.filter((t) => t.nodeId === nodeId && !t.hidden && !t.muted && t.keyframes.length > 0);
  if (tracks.length === 0) return {};

  const vals: Partial<Record<AnimatableProperty, string | number>> = {};

  for (const track of tracks) {
    const kfs = [...track.keyframes].sort((a, b) => a.time - b.time);
    let value: string | number;
    if (timeMs <= kfs[0].time) {
      value = kfs[0].value;
    } else if (timeMs >= kfs[kfs.length - 1].time) {
      value = kfs[kfs.length - 1].value;
    } else {
      let idx = 0;
      for (let i = 0; i < kfs.length - 1; i++) {
        if (timeMs >= kfs[i].time && timeMs <= kfs[i + 1].time) {
          idx = i;
          break;
        }
      }
      const k1 = kfs[idx];
      const k2 = kfs[idx + 1];
      const span = Math.max(1, k2.time - k1.time);
      const rawT = (timeMs - k1.time) / span;
      const easedT = applyEasing(rawT, k1.easing);
      value = interpolateValue(k1.value, k2.value, easedT, track.property);
    }
    vals[track.property] = value;
  }

  const out: Record<string, string | number> = {};
  const tf: string[] = [];
  if (vals.translateX !== undefined || vals.translateY !== undefined || vals.translateZ !== undefined) {
    tf.push(`translate3d(${vals.translateX ?? 0}px, ${vals.translateY ?? 0}px, ${vals.translateZ ?? 0}px)`);
  }
  if (vals.rotate !== undefined) tf.push(`rotate(${vals.rotate}deg)`);
  if (vals.skewX !== undefined) tf.push(`skewX(${vals.skewX}deg)`);
  if (vals.scaleX !== undefined || vals.scaleY !== undefined) {
    tf.push(`scale(${vals.scaleX ?? 1}, ${vals.scaleY ?? 1})`);
  }
  if (tf.length > 0) out.transform = tf.join(' ');

  const filters: string[] = [];
  if (vals.blur !== undefined) filters.push(`blur(${vals.blur}px)`);
  if (vals.brightness !== undefined) filters.push(`brightness(${vals.brightness})`);
  if (vals.contrast !== undefined) filters.push(`contrast(${vals.contrast})`);
  if (vals.saturate !== undefined) filters.push(`saturate(${vals.saturate})`);
  if (filters.length > 0) out.filter = filters.join(' ');

  if (vals.opacity !== undefined) out.opacity = vals.opacity;
  if (vals.backgroundColor !== undefined) out.backgroundColor = vals.backgroundColor;
  if (vals.color !== undefined) out.color = vals.color;
  if (vals.borderRadius !== undefined) out.borderRadius = `${vals.borderRadius}px`;
  if (vals.width !== undefined) out.width = `${vals.width}px`;
  if (vals.height !== undefined) out.height = `${vals.height}px`;
  if (vals.fontSize !== undefined) out.fontSize = `${vals.fontSize}px`;
  if (vals.letterSpacing !== undefined) out.letterSpacing = `${vals.letterSpacing}px`;
  if (vals.clipPath !== undefined) out.clipPath = String(vals.clipPath);
  if (vals.boxShadow !== undefined) out.boxShadow = String(vals.boxShadow);

  return out;
}

/**
 * Construit le CSS @keyframes exact correspondant à un preset d'animation.
 */
export function buildPresetKeyframesBody(anim: NodeAnimation): string {
  const d = anim.distance ?? 40;
  const ang = anim.angle ?? 15;
  const sc = anim.scaleFrom ?? 0.85;
  const op = anim.opacityFrom ?? 0;
  const bl = anim.blurAmount ?? 12;
  const cx = anim.customFromX ?? 0;
  const cy = anim.customFromY ?? 50;

  switch (anim.presetId) {
    // === ENTRANCE ===
    case 'fade-in':
    case 'fade-in-soft':
    case 'fade-in-fast':
    case 'fade-in-progressive':
      return `from { opacity: ${op}; } to { opacity: 1; }`;
    case 'slide-up':
    case 'scroll-fade-up':
      return `from { opacity: ${op}; transform: translate3d(0, ${d}px, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); }`;
    case 'slide-down':
      return `from { opacity: ${op}; transform: translate3d(0, -${d}px, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); }`;
    case 'slide-left':
      return `from { opacity: ${op}; transform: translate3d(-${d}px, 0, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); }`;
    case 'slide-right':
      return `from { opacity: ${op}; transform: translate3d(${d}px, 0, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); }`;
    case 'slide-diag-tl':
      return `from { opacity: ${op}; transform: translate3d(-${d}px, -${d}px, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); }`;
    case 'slide-diag-tr':
      return `from { opacity: ${op}; transform: translate3d(${d}px, -${d}px, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); }`;
    case 'slide-diag-bl':
      return `from { opacity: ${op}; transform: translate3d(-${d}px, ${d}px, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); }`;
    case 'slide-diag-br':
      return `from { opacity: ${op}; transform: translate3d(${d}px, ${d}px, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); }`;
    case 'slide-custom':
      return `from { opacity: ${op}; transform: translate3d(${cx}px, ${cy}px, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); }`;
    case 'zoom-in':
    case 'zoom-in-center':
    case 'zoom-in-elastic':
    case 'zoom-in-bounce':
    case 'spring-in':
    case 'overshoot-in':
      return `from { opacity: ${op}; transform: scale(${sc}); } to { opacity: 1; transform: scale(1); }`;
    case 'zoom-in-corner':
      return `from { opacity: ${op}; transform-origin: top left; transform: scale(${sc}); } to { opacity: 1; transform-origin: top left; transform: scale(1); }`;
    case 'rotate-in':
      return `from { opacity: ${op}; transform: rotate(-${ang}deg) scale(${sc}); } to { opacity: 1; transform: rotate(0deg) scale(1); }`;
    case 'rotate-in-3d':
      return `from { opacity: ${op}; transform: perspective(900px) rotateX(${ang}deg) rotateY(-${ang}deg) scale(${sc}); } to { opacity: 1; transform: perspective(900px) rotateX(0deg) rotateY(0deg) scale(1); }`;
    case 'rotate-in-x':
      return `from { opacity: ${op}; transform: perspective(900px) rotateX(-${Math.max(ang, 45)}deg); } to { opacity: 1; transform: perspective(900px) rotateX(0deg); }`;
    case 'rotate-in-y':
      return `from { opacity: ${op}; transform: perspective(900px) rotateY(${Math.max(ang, 45)}deg); } to { opacity: 1; transform: perspective(900px) rotateY(0deg); }`;
    case 'bounce-in':
      return `0% { opacity: 0; transform: scale(0.3); } 50% { opacity: 1; transform: scale(1.06); } 70% { transform: scale(0.94); } 100% { opacity: 1; transform: scale(1); }`;
    case 'elastic-in':
      return `0% { opacity: 0; transform: scale(0.4) translateY(20px); } 60% { opacity: 1; transform: scale(1.08) translateY(-6px); } 80% { transform: scale(0.97) translateY(2px); } 100% { opacity: 1; transform: scale(1) translateY(0); }`;
    case 'flip-in':
      return `0% { opacity: 0; transform: perspective(800px) rotateY(90deg); } 60% { opacity: 1; transform: perspective(800px) rotateY(-12deg); } 100% { opacity: 1; transform: perspective(800px) rotateY(0deg); }`;
    case 'wipe-in':
      return `from { clip-path: inset(0 100% 0 0); opacity: 0.4; } to { clip-path: inset(0 0 0 0); opacity: 1; }`;
    case 'curtain-in':
      return `from { clip-path: inset(0 50% 0 50%); opacity: 0.3; } to { clip-path: inset(0 0 0 0); opacity: 1; }`;
    case 'mask-reveal':
      return `from { clip-path: inset(100% 0 0 0); transform: translateY(20px); } to { clip-path: inset(0 0 0 0); transform: translateY(0); }`;
    case 'blur-reveal':
      return `from { opacity: 0; filter: blur(${bl}px); transform: scale(1.04); } to { opacity: 1; filter: blur(0px); transform: scale(1); }`;
    case 'circle-reveal':
      return `from { clip-path: circle(0% at 50% 50%); opacity: 0.2; } to { clip-path: circle(120% at 50% 50%); opacity: 1; }`;
    case 'split-reveal':
      return `from { clip-path: polygon(0 50%, 100% 50%, 100% 50%, 0 50%); opacity: 0.3; } to { clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%); opacity: 1; }`;
    case 'pixel-reveal':
      return `0% { opacity: 0; filter: blur(8px) contrast(2); transform: scale(0.95); } 50% { opacity: 0.7; filter: blur(3px) contrast(1.4); } 100% { opacity: 1; filter: blur(0px) contrast(1); transform: scale(1); }`;

    // === EXIT ===
    case 'fade-out':
      return `from { opacity: 1; } to { opacity: 0; }`;
    case 'slide-out-up':
      return `from { opacity: 1; transform: translate3d(0, 0, 0); } to { opacity: 0; transform: translate3d(0, -${d}px, 0); }`;
    case 'slide-out-down':
      return `from { opacity: 1; transform: translate3d(0, 0, 0); } to { opacity: 0; transform: translate3d(0, ${d}px, 0); }`;
    case 'slide-out-left':
      return `from { opacity: 1; transform: translate3d(0, 0, 0); } to { opacity: 0; transform: translate3d(-${d}px, 0, 0); }`;
    case 'slide-out-right':
      return `from { opacity: 1; transform: translate3d(0, 0, 0); } to { opacity: 0; transform: translate3d(${d}px, 0, 0); }`;
    case 'zoom-out':
    case 'shrink':
      return `from { opacity: 1; transform: scale(1); } to { opacity: 0; transform: scale(${anim.presetId === 'shrink' ? 0.1 : 0.75}); }`;
    case 'rotate-out':
      return `from { opacity: 1; transform: rotate(0deg) scale(1); } to { opacity: 0; transform: rotate(${ang}deg) scale(0.75); }`;
    case 'flip-out':
      return `from { opacity: 1; transform: perspective(800px) rotateY(0deg); } to { opacity: 0; transform: perspective(800px) rotateY(-90deg); }`;
    case 'bounce-out':
    case 'elastic-out':
      return `0% { opacity: 1; transform: scale(1); } 30% { opacity: 1; transform: scale(1.08); } 100% { opacity: 0; transform: scale(0.25); }`;
    case 'collapse':
      return `0% { opacity: 1; transform: scaleY(1); max-height: 1000px; } 100% { opacity: 0; transform: scaleY(0); max-height: 0px; }`;
    case 'blur-out':
      return `from { opacity: 1; filter: blur(0px); } to { opacity: 0; filter: blur(${bl}px); transform: scale(1.05); }`;
    case 'wipe-out':
      return `from { clip-path: inset(0 0 0 0); opacity: 1; } to { clip-path: inset(0 0 0 100%); opacity: 0; }`;
    case 'curtain-close':
      return `from { clip-path: inset(0 0 0 0); opacity: 1; } to { clip-path: inset(0 50% 0 50%); opacity: 0; }`;
    case 'circle-close':
      return `from { clip-path: circle(120% at 50% 50%); opacity: 1; } to { clip-path: circle(0% at 50% 50%); opacity: 0; }`;
    case 'split-out':
      return `from { clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%); opacity: 1; } to { clip-path: polygon(0 50%, 100% 50%, 100% 50%, 0 50%); opacity: 0; }`;
    case 'fall':
      return `0% { opacity: 1; transform: translateY(0) rotate(0deg); } 100% { opacity: 0; transform: translateY(${d * 3}px) rotate(${ang}deg); }`;
    case 'fly-away':
      return `0% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); } 100% { opacity: 0; transform: translate3d(${d * 4}px, -${d * 2}px, 0) scale(0.5); }`;
    case 'scatter':
      return `0% { opacity: 1; transform: scale(1) skew(0deg); filter: blur(0px); } 100% { opacity: 0; transform: scale(1.35) rotate(${ang}deg) skew(12deg); filter: blur(6px); }`;
    case 'dissolve':
    case 'pixel-dissolve':
      return `0% { opacity: 1; filter: blur(0px) contrast(1); } 50% { opacity: 0.5; filter: blur(5px) contrast(2); } 100% { opacity: 0; filter: blur(14px) contrast(3); }`;

    // === LOOP ===
    case 'floating':
      return `0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-${Math.max(8, Math.round(d * 0.3))}px); }`;
    case 'pulse':
      return `0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.06); opacity: 0.88; }`;
    case 'heartbeat':
      return `0%, 100% { transform: scale(1); } 14% { transform: scale(1.12); } 28% { transform: scale(1); } 42% { transform: scale(1.09); } 70% { transform: scale(1); }`;
    case 'breathing':
      return `0%, 100% { transform: scale(1); opacity: 0.94; } 50% { transform: scale(1.045); opacity: 1; }`;
    case 'bounce-loop':
      return `0%, 100% { transform: translateY(0); } 50% { transform: translateY(-16px); }`;
    case 'swing':
      return `0%, 100% { transform: rotate(0deg); } 25% { transform: rotate(${Math.min(12, ang)}deg); } 75% { transform: rotate(-${Math.min(12, ang)}deg); }`;
    case 'wobble':
      return `0%, 100% { transform: translateX(0) rotate(0deg); } 25% { transform: translateX(-6px) rotate(-3deg); } 75% { transform: translateX(6px) rotate(3deg); }`;
    case 'shake':
      return `0%, 100% { transform: translateX(0); } 20%, 60% { transform: translateX(-5px); } 40%, 80% { transform: translateX(5px); }`;
    case 'spin':
      return `from { transform: rotate(0deg); } to { transform: rotate(360deg); }`;
    case 'flip-loop':
      return `0%, 100% { transform: perspective(800px) rotateY(0deg); } 50% { transform: perspective(800px) rotateY(180deg); }`;
    case 'glow-loop':
      return `0%, 100% { box-shadow: 0 0 12px rgba(99, 102, 241, 0.25); } 50% { box-shadow: 0 0 38px rgba(99, 102, 241, 0.75); }`;
    case 'shadow-pulse':
      return `0%, 100% { box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25); } 50% { box-shadow: 0 24px 60px rgba(99, 102, 241, 0.42); }`;
    case 'wave-loop':
      return `0%, 100% { transform: translateX(0) translateY(0); } 25% { transform: translateX(6px) translateY(-5px); } 75% { transform: translateX(-6px) translateY(5px); }`;
    case 'pendulum':
      return `0%, 100% { transform-origin: top center; transform: rotate(-${Math.min(18, ang)}deg); } 50% { transform-origin: top center; transform: rotate(${Math.min(18, ang)}deg); }`;
    case 'orbit':
      return `0% { transform: rotate(0deg) translateX(10px) rotate(0deg); } 100% { transform: rotate(360deg) translateX(10px) rotate(-360deg); }`;
    case 'morph':
      return `0%, 100% { border-radius: 60% 40% 30% 70% / 60% 30% 70% 40%; } 50% { border-radius: 30% 60% 70% 40% / 50% 60% 30% 60%; }`;
    case 'gradient-shift':
      return `0%, 100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; }`;
    case 'shimmer':
      return `0% { filter: brightness(1); } 50% { filter: brightness(1.32); } 100% { filter: brightness(1); }`;
    case 'cursor-blink':
      return `0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; }`;

    // === CLICK ===
    case 'click-press':
      return `0% { transform: scale(1); } 50% { transform: scale(0.92); } 100% { transform: scale(1); }`;
    case 'click-pop':
      return `0% { transform: scale(1); } 40% { transform: scale(1.12); } 70% { transform: scale(0.96); } 100% { transform: scale(1); }`;
    case 'click-shake':
      return `0%, 100% { transform: translateX(0); } 20%, 60% { transform: translateX(-8px); } 40%, 80% { transform: translateX(8px); }`;
    case 'click-flip':
      return `from { transform: perspective(800px) rotateY(0deg); } to { transform: perspective(800px) rotateY(360deg); }`;

    default:
      return `from { opacity: ${op}; } to { opacity: 1; }`;
  }
}

export function getAnimationKeyframesName(nodeId: string, animId: string): string {
  return `k_anim_${nodeId.replace(/[^a-zA-Z0-9]/g, '')}_${animId.replace(/[^a-zA-Z0-9]/g, '')}`;
}

export function getSequenceKeyframesName(seqId: string, nodeId: string): string {
  return `k_seq_${seqId.replace(/[^a-zA-Z0-9]/g, '')}_${nodeId.replace(/[^a-zA-Z0-9]/g, '')}`;
}

function trackPropertyToCssKeyframes(tracks: TimelineTrack[], durationMs: number): string {
  const times = new Set<number>([0, durationMs]);
  tracks.forEach((t) => t.keyframes.forEach((k) => times.add(clamp(k.time, 0, durationMs))));
  const sorted = [...times].sort((a, b) => a - b);

  const dummySeq: AnimationSequence = {
    id: 'tmp',
    name: 'tmp',
    duration: durationMs,
    tracks,
    markers: [],
    scope: 'global',
    loop: false,
    speed: 1,
    autoPlay: false,
    trigger: 'manual',
  };

  return sorted
    .map((time) => {
      const pct = ((time / Math.max(1, durationMs)) * 100).toFixed(2);
      const props = evaluateSequenceAtTime(dummySeq, tracks[0].nodeId, time);
      const decls = Object.entries(props)
        .map(([k, v]) => `${k.replace(/([A-Z])/g, '-$1').toLowerCase()}: ${v};`)
        .join(' ');
      return `  ${pct}% { ${decls} }`;
    })
    .join('\n');
}

/**
 * Compile toutes les animations et séquences d'une page en CSS pur prêt pour l'export et la prévisualisation.
 */
export function compilePageAnimationsCss(nodes: Record<string, StudioNode>, sequences: AnimationSequence[]): string {
  const chunks: string[] = [
    `/* === Animations & Keyframes générés par Kadra Studio === */`,
    `@media (prefers-reduced-motion: reduce) {`,
    `  .k-anim, [data-k-anim] { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }`,
    `}`,
  ];

  // Effets typographiques
  chunks.push(`
@keyframes k-type-gradient-flow {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}
@keyframes k-type-wave {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-6px); }
}
@keyframes k-type-blur {
  from { filter: blur(10px); opacity: 0; letter-spacing: 0.14em; }
  to { filter: blur(0px); opacity: 1; letter-spacing: inherit; }
}
@keyframes k-type-char-in {
  from { opacity: 0; transform: translateY(0.5em) rotate(4deg); }
  to { opacity: 1; transform: translateY(0) rotate(0deg); }
}
.k-text-gradient-flow { background-size: 200% auto !important; animation: k-type-gradient-flow 4s ease infinite; }
.k-text-blur-reveal { animation: k-type-blur 0.9s cubic-bezier(0.22,1,0.36,1) both; }
.k-text-char { display: inline-block; animation: k-type-char-in 0.55s cubic-bezier(0.22,1,0.36,1) both; }
.k-text-wave-char { display: inline-block; animation: k-type-wave 2.2s ease-in-out infinite; }
`);

  // Animations par nœud
  for (const node of Object.values(nodes)) {
    if (!node.animations || node.animations.length === 0) continue;
    const enabled = [...node.animations].filter((a) => a.enabled).sort((a, b) => a.priority - b.priority);
    if (enabled.length === 0) continue;

    const loadAnims: string[] = [];
    const scrollAnims: NodeAnimation[] = [];
    const hoverAnims: NodeAnimation[] = [];
    const clickAnims: NodeAnimation[] = [];

    for (const anim of enabled) {
      if (anim.category === 'hover' || anim.trigger === 'onHover') {
        hoverAnims.push(anim);
        continue;
      }
      if (anim.category === 'scroll' || anim.trigger === 'onScrollEnter' || anim.trigger === 'onScrollExit' || anim.trigger === 'onScrollProgress') {
        scrollAnims.push(anim);
      }
      if (anim.category === 'click' || anim.trigger === 'onClick' || anim.trigger === 'onDoubleClick') {
        clickAnims.push(anim);
      }
      if (anim.category === 'cursor') continue;

      const kfName = getAnimationKeyframesName(node.id, anim.id);
      chunks.push(`@keyframes ${kfName} {\n  ${buildPresetKeyframesBody(anim)}\n}`);

      const dur = Math.max(50, Math.round(anim.duration / Math.max(0.1, anim.speed || 1)));
      const del = Math.max(0, anim.delay || 0);
      const iter = anim.iterations === 'infinite' ? 'infinite' : anim.iterations || 1;
      const rule = `${kfName} ${dur}ms ${anim.easing || 'ease'} ${del}ms ${iter} ${anim.direction || 'normal'} ${anim.fillMode || 'both'}`;

      if (anim.trigger === 'onLoad' || anim.trigger === 'loop' || anim.category === 'loop') {
        loadAnims.push(rule);
      } else if (anim.trigger === 'onScrollEnter') {
        chunks.push(`.k-node-${node.id}.k-in-view { animation: ${rule}; }`);
        chunks.push(`.k-node-${node.id}[data-k-scroll-wait] { opacity: ${anim.opacityFrom ?? 0}; }`);
      } else if (anim.trigger === 'onScrollExit' || anim.category === 'exit') {
        chunks.push(`.k-node-${node.id}.k-exiting { animation: ${rule}; }`);
        if (anim.postExit === 'keep-space') chunks.push(`.k-node-${node.id}.k-exited { visibility: hidden; opacity: 0; }`);
        if (anim.postExit === 'remove-space') chunks.push(`.k-node-${node.id}.k-exited { display: none !important; }`);
        if (anim.postExit === 'collapse-siblings') chunks.push(`.k-node-${node.id}.k-exited { height: 0 !important; margin: 0 !important; padding: 0 !important; overflow: hidden !important; opacity: 0 !important; }`);
        if (anim.postExit === 'out-of-flow') chunks.push(`.k-node-${node.id}.k-exited { position: absolute !important; visibility: hidden; pointer-events: none; }`);
        if (anim.postExit === 'invisible-interactive') chunks.push(`.k-node-${node.id}.k-exited { opacity: 0 !important; pointer-events: auto !important; }`);
        if (anim.postExit === 'invisible-inert' || anim.postExit === 'stay-hidden') chunks.push(`.k-node-${node.id}.k-exited { opacity: 0 !important; pointer-events: none !important; }`);
      }
      if (anim.category === 'click' || anim.trigger === 'onClick' || anim.trigger === 'onDoubleClick') {
        chunks.push(`.k-node-${node.id}.k-click-anim-${anim.id} { animation: ${rule}; }`);
      }
      if (anim.presetId === 'gradient-shift') {
        chunks.push(`.k-node-${node.id} { background-size: 240% 240% !important; }`);
      }
      if (anim.presetId === 'scroll-pin') {
        chunks.push(`.k-node-${node.id} { position: sticky !important; top: 80px; }`);
      }
    }

    if (loadAnims.length > 0) {
      chunks.push(`.k-node-${node.id} { animation: ${loadAnims.join(', ')}; }`);
    }

    for (const h of hoverAnims) {
      const dur = Math.max(50, h.duration);
      chunks.push(`.k-node-${node.id} { transition: transform ${dur}ms ${h.easing}, box-shadow ${dur}ms ${h.easing}, filter ${dur}ms ${h.easing}, opacity ${dur}ms ${h.easing}; }`);
      if (h.presetId === 'hover-scale') chunks.push(`.k-node-${node.id}:hover { transform: scale(1.05); }`);
      if (h.presetId === 'hover-lift') chunks.push(`.k-node-${node.id}:hover { transform: translateY(-6px); box-shadow: 0 18px 40px rgba(0,0,0,0.35); }`);
      if (h.presetId === 'hover-rotate') chunks.push(`.k-node-${node.id}:hover { transform: rotate(${h.angle ?? 4}deg); }`);
      if (h.presetId === 'hover-glow') chunks.push(`.k-node-${node.id}:hover { box-shadow: 0 0 32px rgba(99,102,241,0.55); }`);
      if (h.presetId === 'hover-blur-clear') chunks.push(`.k-node-${node.id} { filter: blur(3px); } .k-node-${node.id}:hover { filter: blur(0px); }`);
      if (h.presetId === 'hover-skew') chunks.push(`.k-node-${node.id}:hover { transform: skewX(-6deg) scale(1.02); }`);
      if (h.presetId === 'hover-brightness') chunks.push(`.k-node-${node.id}:hover { filter: brightness(1.18); }`);
    }

    // Marquer pour que l'analyseur sache
    void scrollAnims;
    void clickAnims;
  }

  // Séquences timeline exportées en CSS
  for (const seq of sequences) {
    if (!seq.tracks.length) continue;
    const byNode = new Map<string, TimelineTrack[]>();
    seq.tracks.forEach((tr) => {
      if (tr.hidden || tr.muted || tr.keyframes.length === 0) return;
      const arr = byNode.get(tr.nodeId) || [];
      arr.push(tr);
      byNode.set(tr.nodeId, arr);
    });
    byNode.forEach((tracks, nodeId) => {
      const kfName = getSequenceKeyframesName(seq.id, nodeId);
      const body = trackPropertyToCssKeyframes(tracks, seq.duration);
      chunks.push(`@keyframes ${kfName} {\n${body}\n}`);
      if (seq.autoPlay && seq.trigger === 'onLoad') {
        const dur = Math.max(100, Math.round(seq.duration / Math.max(0.1, seq.speed || 1)));
        chunks.push(`.k-node-${nodeId}.k-seq-play { animation: ${kfName} ${dur}ms linear ${seq.loop ? 'infinite' : '1'} both; }`);
      }
    });
  }

  return chunks.join('\n\n');
}

/**
 * Génère le runtime JavaScript autonome js/animations.js (ScrollTrigger léger, Parallax, Cursor Tilt/Magnetic/Spotlight/Ripple, Exit behaviors, Séquences).
 */
export function generateAnimationsRuntimeJs(nodes: Record<string, StudioNode>, sequences: AnimationSequence[], customCursor = 'none'): string {
  const scrollConfigs: Array<{ id: string; presetId: string; speed: number; start: number; end: number; trigger: string; postExit?: string; revertAfterMs?: number; animId: string }> = [];
  const cursorConfigs: Array<{ id: string; presetId: string; intensity: number }> = [];
  const clickAnimConfigs: Array<{ id: string; animId: string; trigger: string; duration: number; postExit?: string; revertAfterMs?: number }> = [];

  for (const node of Object.values(nodes)) {
    for (const anim of node.animations || []) {
      if (!anim.enabled) continue;
      if (anim.trigger === 'onScrollEnter' || anim.trigger === 'onScrollExit' || anim.trigger === 'onScrollProgress' || anim.category === 'scroll') {
        scrollConfigs.push({
          id: node.id,
          animId: anim.id,
          presetId: anim.presetId,
          speed: anim.speed || 1,
          start: anim.scrollStart ?? 0,
          end: anim.scrollEnd ?? 100,
          trigger: anim.trigger,
          postExit: anim.postExit,
          revertAfterMs: anim.revertAfterMs,
        });
      }
      if (anim.category === 'cursor') {
        cursorConfigs.push({
          id: node.id,
          presetId: anim.presetId,
          intensity: anim.cursorIntensity ?? 12,
        });
      }
      if (anim.category === 'click' || anim.trigger === 'onClick' || anim.trigger === 'onDoubleClick') {
        clickAnimConfigs.push({
          id: node.id,
          animId: anim.id,
          trigger: anim.trigger,
          duration: anim.duration,
          postExit: anim.postExit,
          revertAfterMs: anim.revertAfterMs,
        });
      }
    }
  }

  return `// Kadra Studio — Runtime d'animations autonome (zéro dépendance)
(function () {
  const SCROLL_ANIMS = ${JSON.stringify(scrollConfigs, null, 2)};
  const CURSOR_ANIMS = ${JSON.stringify(cursorConfigs, null, 2)};
  const CLICK_ANIMS = ${JSON.stringify(clickAnimConfigs, null, 2)};
  const SEQUENCES = ${JSON.stringify(sequences.map((s) => ({ id: s.id, autoPlay: s.autoPlay, trigger: s.trigger, nodes: [...new Set(s.tracks.map((t) => t.nodeId))] })), null, 2)};
  const CUSTOM_CURSOR = ${JSON.stringify(customCursor)};

  function initScrollReveal() {
    const enterItems = SCROLL_ANIMS.filter((a) => a.trigger === 'onScrollEnter');
    if (!enterItems.length) return;
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.removeAttribute('data-k-scroll-wait');
          entry.target.classList.add('k-in-view');
        }
      });
    }, { threshold: 0.12 });
    enterItems.forEach((cfg) => {
      const el = document.querySelector('.k-node-' + cfg.id);
      if (el) {
        el.setAttribute('data-k-scroll-wait', '1');
        obs.observe(el);
      }
    });
  }

  function initScrollScrub() {
    const scrubItems = SCROLL_ANIMS.filter((a) => a.trigger === 'onScrollProgress' || ['scroll-parallax', 'scroll-scale', 'scroll-rotate', 'scroll-blur'].includes(a.presetId));
    if (!scrubItems.length) return;
    const update = () => {
      const vh = window.innerHeight || 1;
      scrubItems.forEach((cfg) => {
        const el = document.querySelector('.k-node-' + cfg.id);
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const raw = (vh - rect.top) / (vh + rect.height);
        const p = Math.max(0, Math.min(1, raw));
        if (cfg.presetId === 'scroll-parallax') {
          el.style.transform = 'translate3d(0, ' + ((p - 0.5) * -80 * cfg.speed).toFixed(1) + 'px, 0)';
        } else if (cfg.presetId === 'scroll-scale') {
          el.style.transform = 'scale(' + (0.82 + p * 0.28).toFixed(3) + ')';
        } else if (cfg.presetId === 'scroll-rotate') {
          el.style.transform = 'rotate(' + ((p - 0.5) * 40).toFixed(1) + 'deg)';
        } else if (cfg.presetId === 'scroll-blur') {
          el.style.filter = 'blur(' + ((1 - Math.min(1, p * 1.4)) * 10).toFixed(1) + 'px)';
        }
      });
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  function initCursorEffects() {
    CURSOR_ANIMS.forEach((cfg) => {
      const el = document.querySelector('.k-node-' + cfg.id);
      if (!el) return;
      if (cfg.presetId === 'cursor-tilt') {
        el.style.transition = 'transform 160ms ease-out';
        el.addEventListener('mousemove', (e) => {
          const r = el.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5;
          const y = (e.clientY - r.top) / r.height - 0.5;
          el.style.transform = 'perspective(800px) rotateX(' + (-y * cfg.intensity).toFixed(2) + 'deg) rotateY(' + (x * cfg.intensity).toFixed(2) + 'deg)';
        });
        el.addEventListener('mouseleave', () => {
          el.style.transform = 'perspective(800px) rotateX(0deg) rotateY(0deg)';
        });
      } else if (cfg.presetId === 'cursor-magnetic') {
        el.style.transition = 'transform 200ms cubic-bezier(0.22,1,0.36,1)';
        el.addEventListener('mousemove', (e) => {
          const r = el.getBoundingClientRect();
          const dx = (e.clientX - (r.left + r.width / 2)) * 0.25;
          const dy = (e.clientY - (r.top + r.height / 2)) * 0.25;
          el.style.transform = 'translate3d(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px, 0)';
        });
        el.addEventListener('mouseleave', () => {
          el.style.transform = 'translate3d(0,0,0)';
        });
      } else if (cfg.presetId === 'cursor-spotlight') {
        el.style.position = el.style.position || 'relative';
        el.addEventListener('mousemove', (e) => {
          const r = el.getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * 100;
          const py = ((e.clientY - r.top) / r.height) * 100;
          el.style.backgroundImage = 'radial-gradient(280px circle at ' + px + '% ' + py + '%, rgba(99,102,241,0.22), transparent 65%)';
        });
      } else if (cfg.presetId === 'cursor-ripple') {
        el.style.overflow = 'hidden';
        el.style.position = el.style.position || 'relative';
        el.addEventListener('click', (e) => {
          const r = el.getBoundingClientRect();
          const span = document.createElement('span');
          const size = Math.max(r.width, r.height) * 1.4;
          span.style.cssText = 'position:absolute;border-radius:50%;pointer-events:none;background:rgba(255,255,255,0.35);width:' + size + 'px;height:' + size + 'px;left:' + (e.clientX - r.left - size/2) + 'px;top:' + (e.clientY - r.top - size/2) + 'px;transform:scale(0);transition:transform 550ms ease-out,opacity 550ms ease-out;';
          el.appendChild(span);
          requestAnimationFrame(() => { span.style.transform = 'scale(1)'; span.style.opacity = '0'; });
          setTimeout(() => span.remove(), 600);
        });
      }
    });

    if (CUSTOM_CURSOR && CUSTOM_CURSOR !== 'none') {
      const dot = document.createElement('div');
      dot.style.cssText = CUSTOM_CURSOR === 'spotlight'
        ? 'position:fixed;pointer-events:none;z-index:99999;width:320px;height:320px;border-radius:50%;transform:translate(-50%,-50%);background:radial-gradient(circle,rgba(99,102,241,0.16),transparent 70%);transition:opacity 200ms;'
        : CUSTOM_CURSOR === 'ring'
          ? 'position:fixed;pointer-events:none;z-index:99999;width:32px;height:32px;border-radius:50%;border:1.5px solid rgba(99,102,241,0.85);transform:translate(-50%,-50%);transition:transform 80ms linear;'
          : 'position:fixed;pointer-events:none;z-index:99999;width:10px;height:10px;border-radius:50%;background:#6366f1;transform:translate(-50%,-50%);';
      document.body.appendChild(dot);
      window.addEventListener('mousemove', (e) => {
        dot.style.left = e.clientX + 'px';
        dot.style.top = e.clientY + 'px';
      }, { passive: true });
    }
  }

  function initClickAnims() {
    CLICK_ANIMS.forEach((cfg) => {
      const el = document.querySelector('.k-node-' + cfg.id);
      if (!el) return;
      const evt = cfg.trigger === 'onDoubleClick' ? 'dblclick' : 'click';
      el.addEventListener(evt, () => {
        const cls = 'k-click-anim-' + cfg.animId;
        el.classList.remove(cls);
        void el.offsetWidth;
        el.classList.add(cls);
        setTimeout(() => {
          el.classList.remove(cls);
          if (cfg.postExit && cfg.postExit !== 'revert-after') {
            el.classList.add('k-exited');
          }
        }, cfg.duration);
      });
    });
  }

  function initSequences() {
    SEQUENCES.forEach((seq) => {
      if (seq.autoPlay && seq.trigger === 'onLoad') {
        seq.nodes.forEach((nid) => {
          const el = document.querySelector('.k-node-' + nid);
          if (el) el.classList.add('k-seq-play');
        });
      }
    });
  }

  function init() {
    initScrollReveal();
    initScrollScrub();
    initCursorEffects();
    initClickAnims();
    initSequences();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
`;
}

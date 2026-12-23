import type {
  AnimationCategory,
  AnimatableProperty,
  Breakpoint,
  DesignToken,
  ElementStateId,
  PostExitBehavior,
} from '../types/studio';

export const DEFAULT_BREAKPOINTS: Breakpoint[] = [
  { id: 'desktop-lg', name: 'Grand écran', shortLabel: 'XL', width: 1440, height: 900, minWidth: 1280, isBase: true, icon: 'monitor-lg' },
  { id: 'desktop', name: 'Ordinateur', shortLabel: 'LG', width: 1200, height: 800, maxWidth: 1279, icon: 'laptop' },
  { id: 'tablet', name: 'Tablette', shortLabel: 'MD', width: 768, height: 1024, maxWidth: 1023, icon: 'tablet' },
  { id: 'mobile-land', name: 'Mobile paysage', shortLabel: 'SM', width: 640, height: 390, maxWidth: 767, icon: 'smartphone-landscape' },
  { id: 'mobile', name: 'Mobile', shortLabel: 'XS', width: 390, height: 844, maxWidth: 639, icon: 'smartphone' },
];

export const DEFAULT_DESIGN_TOKENS: DesignToken[] = [
  { id: 'tok-primary', name: 'Primaire', cssVar: '--color-primary', category: 'color', value: '#6366f1', darkValue: '#818cf8' },
  { id: 'tok-secondary', name: 'Secondaire', cssVar: '--color-secondary', category: 'color', value: '#22d3ee', darkValue: '#22d3ee' },
  { id: 'tok-accent', name: 'Accent', cssVar: '--color-accent', category: 'color', value: '#f43f5e', darkValue: '#fb7185' },
  { id: 'tok-bg', name: 'Fond principal', cssVar: '--color-bg', category: 'color', value: '#090b12', darkValue: '#090b12' },
  { id: 'tok-surface', name: 'Surface carte', cssVar: '--color-surface', category: 'color', value: '#131722', darkValue: '#131722' },
  { id: 'tok-text', name: 'Texte principal', cssVar: '--color-text', category: 'color', value: '#f8fafc', darkValue: '#f8fafc' },
  { id: 'tok-muted', name: 'Texte secondaire', cssVar: '--color-muted', category: 'color', value: '#94a3b8', darkValue: '#94a3b8' },
  { id: 'tok-border', name: 'Bordure', cssVar: '--color-border', category: 'color', value: 'rgba(148,163,184,0.18)' },
  { id: 'tok-font-sans', name: 'Police titres/corps', cssVar: '--font-sans', category: 'font', value: 'Inter, system-ui, sans-serif' },
  { id: 'tok-font-mono', name: 'Police code', cssVar: '--font-mono', category: 'font', value: 'JetBrains Mono, monospace' },
  { id: 'tok-radius-md', name: 'Rayon moyen', cssVar: '--radius-md', category: 'radius', value: '12px' },
  { id: 'tok-radius-xl', name: 'Rayon large', cssVar: '--radius-xl', category: 'radius', value: '24px' },
];

export const GOOGLE_FONTS_CATALOG: Array<{ family: string; category: string; weights: string[] }> = [
  { family: 'Inter', category: 'Sans-serif', weights: ['300', '400', '500', '600', '700', '800', '900'] },
  { family: 'Plus Jakarta Sans', category: 'Sans-serif', weights: ['400', '500', '600', '700', '800'] },
  { family: 'Space Grotesk', category: 'Display', weights: ['300', '400', '500', '600', '700'] },
  { family: 'Outfit', category: 'Sans-serif', weights: ['300', '400', '500', '600', '700', '800'] },
  { family: 'Sora', category: 'Display', weights: ['300', '400', '500', '600', '700', '800'] },
  { family: 'DM Sans', category: 'Sans-serif', weights: ['400', '500', '700'] },
  { family: 'Syne', category: 'Display', weights: ['400', '500', '600', '700', '800'] },
  { family: 'Poppins', category: 'Sans-serif', weights: ['300', '400', '500', '600', '700', '800'] },
  { family: 'Montserrat', category: 'Sans-serif', weights: ['300', '400', '500', '600', '700', '800', '900'] },
  { family: 'Manrope', category: 'Sans-serif', weights: ['400', '500', '600', '700', '800'] },
  { family: 'Playfair Display', category: 'Serif', weights: ['400', '500', '600', '700', '800'] },
  { family: 'Cormorant Garamond', category: 'Serif', weights: ['300', '400', '500', '600', '700'] },
  { family: 'Fraunces', category: 'Serif', weights: ['400', '500', '600', '700', '800'] },
  { family: 'Instrument Serif', category: 'Serif', weights: ['400'] },
  { family: 'JetBrains Mono', category: 'Monospace', weights: ['400', '500', '600', '700'] },
  { family: 'Fira Code', category: 'Monospace', weights: ['400', '500', '600', '700'] },
  { family: 'Bebas Neue', category: 'Display', weights: ['400'] },
  { family: 'Cabinet Grotesk', category: 'Sans-serif', weights: ['400', '500', '700'] },
  { family: 'Georgia', category: 'Système Serif', weights: ['400', '700'] },
  { family: 'system-ui', category: 'Système', weights: ['400', '500', '600', '700'] },
];

export const COLOR_PALETTES = [
  {
    name: 'Indigo Studio',
    colors: ['#090b12', '#131722', '#6366f1', '#818cf8', '#22d3ee', '#a855f7', '#f8fafc', '#94a3b8'],
  },
  {
    name: 'Émeraude Moderne',
    colors: ['#071310', '#0f231e', '#10b981', '#34d399', '#06b6d4', '#facc15', '#ecfdf5', '#99f6e4'],
  },
  {
    name: 'Corail & Solaire',
    colors: ['#160c0e', '#261418', '#f43f5e', '#fb7185', '#f97316', '#facc15', '#fff1f2', '#fecdd3'],
  },
  {
    name: 'Éditorial Clair',
    colors: ['#fafaf9', '#f5f5f4', '#18181b', '#52525b', '#2563eb', '#d97706', '#e7e5e4', '#0f172a'],
  },
  {
    name: 'Monochrome Luxe',
    colors: ['#000000', '#111111', '#262626', '#525252', '#a3a3a3', '#d4d4d4', '#f5f5f5', '#ffffff'],
  },
];

export const EASING_PRESETS: Array<{ id: string; label: string; value: string; bezier?: [number, number, number, number] }> = [
  { id: 'linear', label: 'Linéaire', value: 'linear', bezier: [0, 0, 1, 1] },
  { id: 'ease', label: 'Ease', value: 'ease', bezier: [0.25, 0.1, 0.25, 1] },
  { id: 'ease-in', label: 'Ease In', value: 'ease-in', bezier: [0.42, 0, 1, 1] },
  { id: 'ease-out', label: 'Ease Out', value: 'ease-out', bezier: [0, 0, 0.58, 1] },
  { id: 'ease-in-out', label: 'Ease In-Out', value: 'ease-in-out', bezier: [0.42, 0, 0.58, 1] },
  { id: 'smooth', label: 'Fluide Pro', value: 'cubic-bezier(0.22, 1, 0.36, 1)', bezier: [0.22, 1, 0.36, 1] },
  { id: 'snappy', label: 'Vif / Snappy', value: 'cubic-bezier(0.16, 1, 0.3, 1)', bezier: [0.16, 1, 0.3, 1] },
  { id: 'back', label: 'Back / Overshoot', value: 'cubic-bezier(0.34, 1.56, 0.64, 1)', bezier: [0.34, 1.56, 0.64, 1] },
  { id: 'spring', label: 'Ressort / Spring', value: 'cubic-bezier(0.175, 0.885, 0.32, 1.275)', bezier: [0.175, 0.885, 0.32, 1.275] },
  { id: 'elastic', label: 'Élastique', value: 'cubic-bezier(0.68, -0.55, 0.27, 1.55)', bezier: [0.68, -0.55, 0.27, 1.55] },
  { id: 'bounce', label: 'Rebond (approx.)', value: 'cubic-bezier(0.34, 1.8, 0.64, 0.9)', bezier: [0.34, 1.8, 0.64, 0.9] },
  { id: 'dramatic', label: 'Cinématique', value: 'cubic-bezier(0.83, 0, 0.17, 1)', bezier: [0.83, 0, 0.17, 1] },
];

export interface AnimationPresetDef {
  id: string;
  label: string;
  family: string;
  category: AnimationCategory;
  defaultDuration: number;
  defaultEasing: string;
  defaultIterations?: number | 'infinite';
  description: string;
}

export const ANIMATION_PRESETS: AnimationPresetDef[] = [
  // === APPARITIONS (ENTRANCE) ===
  { id: 'fade-in', label: 'Fade In', family: 'Fade', category: 'entrance', defaultDuration: 700, defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', description: 'Apparition en fondu simple' },
  { id: 'fade-in-soft', label: 'Fade In doux', family: 'Fade', category: 'entrance', defaultDuration: 1200, defaultEasing: 'ease-out', description: 'Fondu lent et progressif' },
  { id: 'fade-in-fast', label: 'Fade In rapide', family: 'Fade', category: 'entrance', defaultDuration: 280, defaultEasing: 'ease-out', description: 'Fondu instantané' },
  { id: 'fade-in-progressive', label: 'Fade progressif', family: 'Fade', category: 'entrance', defaultDuration: 1400, defaultEasing: 'cubic-bezier(0.4, 0, 0.2, 1)', description: 'Montée progressive d’opacité' },

  { id: 'slide-up', label: 'Depuis le bas', family: 'Slide', category: 'entrance', defaultDuration: 700, defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', description: 'Glissement ascendant fluide' },
  { id: 'slide-down', label: 'Depuis le haut', family: 'Slide', category: 'entrance', defaultDuration: 700, defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', description: 'Glissement descendant' },
  { id: 'slide-left', label: 'Depuis la gauche', family: 'Slide', category: 'entrance', defaultDuration: 700, defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', description: 'Entrée latérale gauche' },
  { id: 'slide-right', label: 'Depuis la droite', family: 'Slide', category: 'entrance', defaultDuration: 700, defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', description: 'Entrée latérale droite' },
  { id: 'slide-diag-tl', label: 'Diagonale haut-gauche', family: 'Slide', category: 'entrance', defaultDuration: 750, defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', description: 'Entrée diagonale NO' },
  { id: 'slide-diag-tr', label: 'Diagonale haut-droite', family: 'Slide', category: 'entrance', defaultDuration: 750, defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', description: 'Entrée diagonale NE' },
  { id: 'slide-diag-bl', label: 'Diagonale bas-gauche', family: 'Slide', category: 'entrance', defaultDuration: 750, defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', description: 'Entrée diagonale SO' },
  { id: 'slide-diag-br', label: 'Diagonale bas-droite', family: 'Slide', category: 'entrance', defaultDuration: 750, defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', description: 'Entrée diagonale SE' },
  { id: 'slide-custom', label: 'Position personnalisée', family: 'Slide', category: 'entrance', defaultDuration: 750, defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', description: 'Depuis X/Y personnalisés' },

  { id: 'zoom-in', label: 'Zoom In', family: 'Zoom', category: 'entrance', defaultDuration: 650, defaultEasing: 'cubic-bezier(0.16, 1, 0.3, 1)', description: 'Grossissement depuis échelle réduite' },
  { id: 'zoom-in-center', label: 'Zoom centre', family: 'Zoom', category: 'entrance', defaultDuration: 650, defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', description: 'Zoom net centré' },
  { id: 'zoom-in-corner', label: 'Zoom depuis coin', family: 'Zoom', category: 'entrance', defaultDuration: 700, defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', description: 'Zoom ancré haut-gauche' },
  { id: 'zoom-in-elastic', label: 'Zoom élastique', family: 'Zoom', category: 'entrance', defaultDuration: 950, defaultEasing: 'cubic-bezier(0.68, -0.55, 0.27, 1.55)', description: 'Zoom avec élasticité' },
  { id: 'zoom-in-bounce', label: 'Zoom avec rebond', family: 'Zoom', category: 'entrance', defaultDuration: 900, defaultEasing: 'cubic-bezier(0.34, 1.56, 0.64, 1)', description: 'Zoom à rebond dynamique' },

  { id: 'rotate-in', label: 'Rotation 2D', family: 'Rotation', category: 'entrance', defaultDuration: 750, defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', description: 'Entrée en rotation 2D' },
  { id: 'rotate-in-3d', label: 'Rotation 3D', family: 'Rotation', category: 'entrance', defaultDuration: 900, defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', description: 'Perspective 3D combinée' },
  { id: 'rotate-in-x', label: 'Rotation horizontale (X)', family: 'Rotation', category: 'entrance', defaultDuration: 800, defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', description: 'Bascule verticale 3D' },
  { id: 'rotate-in-y', label: 'Rotation verticale (Y)', family: 'Rotation', category: 'entrance', defaultDuration: 800, defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', description: 'Pivot latéral 3D' },

  { id: 'bounce-in', label: 'Bounce In', family: 'Spéciaux', category: 'entrance', defaultDuration: 900, defaultEasing: 'ease-out', description: 'Rebonds multiples à l’entrée' },
  { id: 'elastic-in', label: 'Elastic In', family: 'Spéciaux', category: 'entrance', defaultDuration: 1000, defaultEasing: 'cubic-bezier(0.68, -0.55, 0.27, 1.55)', description: 'Apparition ressort élastique' },
  { id: 'spring-in', label: 'Spring In', family: 'Spéciaux', category: 'entrance', defaultDuration: 850, defaultEasing: 'cubic-bezier(0.175, 0.885, 0.32, 1.275)', description: 'Mouvement physique ressort' },
  { id: 'overshoot-in', label: 'Overshoot', family: 'Spéciaux', category: 'entrance', defaultDuration: 750, defaultEasing: 'cubic-bezier(0.34, 1.56, 0.64, 1)', description: 'Dépasse la cible puis revient' },
  { id: 'flip-in', label: 'Flip In', family: 'Spéciaux', category: 'entrance', defaultDuration: 850, defaultEasing: 'ease-out', description: 'Retournement carte 3D' },
  { id: 'wipe-in', label: 'Wipe Reveal', family: 'Révélation', category: 'entrance', defaultDuration: 800, defaultEasing: 'cubic-bezier(0.83, 0, 0.17, 1)', description: 'Balayage clip-path horizontal' },
  { id: 'curtain-in', label: 'Rideau (Curtain)', family: 'Révélation', category: 'entrance', defaultDuration: 850, defaultEasing: 'cubic-bezier(0.83, 0, 0.17, 1)', description: 'Ouverture du centre vers bords' },
  { id: 'mask-reveal', label: 'Mask Reveal', family: 'Révélation', category: 'entrance', defaultDuration: 800, defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', description: 'Dévoilement vertical par masque' },
  { id: 'blur-reveal', label: 'Blur Reveal', family: 'Révélation', category: 'entrance', defaultDuration: 850, defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', description: 'Passage du flou au net' },
  { id: 'circle-reveal', label: 'Circle Reveal', family: 'Révélation', category: 'entrance', defaultDuration: 900, defaultEasing: 'cubic-bezier(0.16, 1, 0.3, 1)', description: 'Iris circulaire ouvrant' },
  { id: 'split-reveal', label: 'Split Reveal', family: 'Révélation', category: 'entrance', defaultDuration: 800, defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', description: 'Ouverture scindée centrale' },
  { id: 'pixel-reveal', label: 'Pixel Reveal', family: 'Révélation', category: 'entrance', defaultDuration: 750, defaultEasing: 'steps(8, end)', description: 'Révélation crénelée pixel' },

  // === DISPARITIONS (EXIT) ===
  { id: 'fade-out', label: 'Fade Out', family: 'Fade', category: 'exit', defaultDuration: 550, defaultEasing: 'ease-in', description: 'Disparition en fondu' },
  { id: 'slide-out-up', label: 'Slide vers le haut', family: 'Slide', category: 'exit', defaultDuration: 550, defaultEasing: 'ease-in', description: 'Sortie vers le haut' },
  { id: 'slide-out-down', label: 'Slide vers le bas', family: 'Slide', category: 'exit', defaultDuration: 550, defaultEasing: 'ease-in', description: 'Sortie vers le bas' },
  { id: 'slide-out-left', label: 'Slide vers la gauche', family: 'Slide', category: 'exit', defaultDuration: 550, defaultEasing: 'ease-in', description: 'Sortie à gauche' },
  { id: 'slide-out-right', label: 'Slide vers la droite', family: 'Slide', category: 'exit', defaultDuration: 550, defaultEasing: 'ease-in', description: 'Sortie à droite' },
  { id: 'zoom-out', label: 'Zoom Out', family: 'Zoom', category: 'exit', defaultDuration: 500, defaultEasing: 'ease-in', description: 'Rétrécissement et fondu' },
  { id: 'rotate-out', label: 'Rotate Out', family: 'Rotation', category: 'exit', defaultDuration: 600, defaultEasing: 'ease-in', description: 'Sortie en rotation' },
  { id: 'flip-out', label: 'Flip Out', family: 'Rotation', category: 'exit', defaultDuration: 650, defaultEasing: 'ease-in', description: 'Retournement sortant 3D' },
  { id: 'bounce-out', label: 'Bounce Out', family: 'Spéciaux', category: 'exit', defaultDuration: 700, defaultEasing: 'ease-in-out', description: 'Rebond avant disparition' },
  { id: 'elastic-out', label: 'Elastic Out', family: 'Spéciaux', category: 'exit', defaultDuration: 700, defaultEasing: 'cubic-bezier(0.68, -0.55, 0.27, 1.55)', description: 'Sortie élastique' },
  { id: 'shrink', label: 'Shrink (Réduire)', family: 'Spéciaux', category: 'exit', defaultDuration: 450, defaultEasing: 'ease-in', description: 'Compression vers zéro' },
  { id: 'collapse', label: 'Collapse (Replier)', family: 'Spéciaux', category: 'exit', defaultDuration: 500, defaultEasing: 'cubic-bezier(0.4, 0, 0.2, 1)', description: 'Effondrement vertical' },
  { id: 'blur-out', label: 'Blur Out', family: 'Masques', category: 'exit', defaultDuration: 600, defaultEasing: 'ease-in', description: 'Disparition dans le flou' },
  { id: 'wipe-out', label: 'Wipe Out', family: 'Masques', category: 'exit', defaultDuration: 600, defaultEasing: 'cubic-bezier(0.83, 0, 0.17, 1)', description: 'Effacement par balayage' },
  { id: 'curtain-close', label: 'Curtain Close', family: 'Masques', category: 'exit', defaultDuration: 650, defaultEasing: 'cubic-bezier(0.83, 0, 0.17, 1)', description: 'Fermeture en rideau' },
  { id: 'circle-close', label: 'Circle Close', family: 'Masques', category: 'exit', defaultDuration: 700, defaultEasing: 'ease-in', description: 'Fermeture iris circulaire' },
  { id: 'split-out', label: 'Split Out', family: 'Masques', category: 'exit', defaultDuration: 650, defaultEasing: 'ease-in', description: 'Fermeture scindée' },
  { id: 'fall', label: 'Fall (Chute)', family: 'Dynamique', category: 'exit', defaultDuration: 750, defaultEasing: 'cubic-bezier(0.55, 0, 1, 0.45)', description: 'Chute avec gravité et angle' },
  { id: 'fly-away', label: 'Fly Away', family: 'Dynamique', category: 'exit', defaultDuration: 650, defaultEasing: 'cubic-bezier(0.55, 0, 1, 0.45)', description: 'Éjection diagonale rapide' },
  { id: 'scatter', label: 'Scatter (Éclater)', family: 'Dynamique', category: 'exit', defaultDuration: 750, defaultEasing: 'ease-in', description: 'Dispersion avec inclinaison' },
  { id: 'dissolve', label: 'Dissolve', family: 'Masques', category: 'exit', defaultDuration: 850, defaultEasing: 'ease-out', description: 'Dissolution contraste + flou' },
  { id: 'pixel-dissolve', label: 'Pixel Dissolve', family: 'Masques', category: 'exit', defaultDuration: 700, defaultEasing: 'steps(8, end)', description: 'Disparition crénelée pixel' },

  // === CONTINUES (LOOP) ===
  { id: 'floating', label: 'Floating (Flottement)', family: 'Mouvement', category: 'loop', defaultDuration: 3600, defaultEasing: 'ease-in-out', defaultIterations: 'infinite', description: 'Lévitation douce verticale' },
  { id: 'pulse', label: 'Pulse', family: 'Échelle', category: 'loop', defaultDuration: 2000, defaultEasing: 'ease-in-out', defaultIterations: 'infinite', description: 'Pulsation rythmique' },
  { id: 'heartbeat', label: 'Heartbeat', family: 'Échelle', category: 'loop', defaultDuration: 1500, defaultEasing: 'ease-in-out', defaultIterations: 'infinite', description: 'Double battement cardiaque' },
  { id: 'breathing', label: 'Breathing', family: 'Échelle', category: 'loop', defaultDuration: 4000, defaultEasing: 'ease-in-out', defaultIterations: 'infinite', description: 'Respiration ample et lente' },
  { id: 'bounce-loop', label: 'Bounce', family: 'Mouvement', category: 'loop', defaultDuration: 1400, defaultEasing: 'ease-in-out', defaultIterations: 'infinite', description: 'Rebond continu' },
  { id: 'swing', label: 'Swing (Balancier)', family: 'Rotation', category: 'loop', defaultDuration: 2400, defaultEasing: 'ease-in-out', defaultIterations: 'infinite', description: 'Oscillation angulaire' },
  { id: 'wobble', label: 'Wobble', family: 'Rotation', category: 'loop', defaultDuration: 1800, defaultEasing: 'ease-in-out', defaultIterations: 'infinite', description: 'Trémoussement souple' },
  { id: 'shake', label: 'Shake', family: 'Mouvement', category: 'loop', defaultDuration: 600, defaultEasing: 'linear', defaultIterations: 'infinite', description: 'Secousse rapide' },
  { id: 'spin', label: 'Rotate 360°', family: 'Rotation', category: 'loop', defaultDuration: 8000, defaultEasing: 'linear', defaultIterations: 'infinite', description: 'Rotation infinie continue' },
  { id: 'flip-loop', label: 'Flip continu', family: 'Rotation', category: 'loop', defaultDuration: 4000, defaultEasing: 'ease-in-out', defaultIterations: 'infinite', description: 'Retournement 3D périodique' },
  { id: 'glow-loop', label: 'Glow (Halo lumineux)', family: 'Lumière', category: 'loop', defaultDuration: 2600, defaultEasing: 'ease-in-out', defaultIterations: 'infinite', description: 'Éclat lumineux pulsant' },
  { id: 'shadow-pulse', label: 'Shadow Pulse', family: 'Lumière', category: 'loop', defaultDuration: 2500, defaultEasing: 'ease-in-out', defaultIterations: 'infinite', description: 'Ombre portée respirante' },
  { id: 'wave-loop', label: 'Wave (Vague)', family: 'Mouvement', category: 'loop', defaultDuration: 2800, defaultEasing: 'ease-in-out', defaultIterations: 'infinite', description: 'Ondulation horizontale' },
  { id: 'pendulum', label: 'Pendulum', family: 'Rotation', category: 'loop', defaultDuration: 3000, defaultEasing: 'ease-in-out', defaultIterations: 'infinite', description: 'Pendule ancré en haut' },
  { id: 'orbit', label: 'Orbit', family: 'Mouvement', category: 'loop', defaultDuration: 6000, defaultEasing: 'linear', defaultIterations: 'infinite', description: 'Trajectoire circulaire' },
  { id: 'morph', label: 'Morph (Forme)', family: 'Forme', category: 'loop', defaultDuration: 6000, defaultEasing: 'ease-in-out', defaultIterations: 'infinite', description: 'Déformation fluide border-radius' },
  { id: 'gradient-shift', label: 'Gradient Animation', family: 'Couleur', category: 'loop', defaultDuration: 6000, defaultEasing: 'ease', defaultIterations: 'infinite', description: 'Défilement de dégradé' },
  { id: 'shimmer', label: 'Shimmer (Reflet)', family: 'Lumière', category: 'loop', defaultDuration: 2400, defaultEasing: 'linear', defaultIterations: 'infinite', description: 'Reflet brillant balayant' },
  { id: 'cursor-blink', label: 'Cursor Blink', family: 'Texte', category: 'loop', defaultDuration: 1000, defaultEasing: 'steps(2, start)', defaultIterations: 'infinite', description: 'Clignotement curseur' },

  // === SURVOL (HOVER) ===
  { id: 'hover-scale', label: 'Hover Scale', family: 'Survol', category: 'hover', defaultDuration: 260, defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', description: 'Zoom subtil au survol' },
  { id: 'hover-lift', label: 'Hover Lift (Élévation)', family: 'Survol', category: 'hover', defaultDuration: 260, defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', description: 'Monte et ajoute une ombre' },
  { id: 'hover-rotate', label: 'Hover Rotate', family: 'Survol', category: 'hover', defaultDuration: 300, defaultEasing: 'ease-out', description: 'Légère rotation au survol' },
  { id: 'hover-glow', label: 'Hover Glow', family: 'Survol', category: 'hover', defaultDuration: 280, defaultEasing: 'ease-out', description: 'Halo lumineux au survol' },
  { id: 'hover-blur-clear', label: 'Hover Défloutage', family: 'Survol', category: 'hover', defaultDuration: 300, defaultEasing: 'ease-out', description: 'Mise au point au survol' },
  { id: 'hover-skew', label: 'Hover Skew', family: 'Survol', category: 'hover', defaultDuration: 250, defaultEasing: 'ease-out', description: 'Inclinaison dynamique' },
  { id: 'hover-brightness', label: 'Hover Éclat', family: 'Survol', category: 'hover', defaultDuration: 220, defaultEasing: 'ease-out', description: 'Gain de luminosité' },

  // === CLIC (CLICK) ===
  { id: 'click-press', label: 'Press / Tactile', family: 'Clic', category: 'click', defaultDuration: 180, defaultEasing: 'ease-out', description: 'Compression immédiate au clic' },
  { id: 'click-pop', label: 'Pop Rebond', family: 'Clic', category: 'click', defaultDuration: 320, defaultEasing: 'cubic-bezier(0.34, 1.56, 0.64, 1)', description: 'Rebond de confirmation' },
  { id: 'click-shake', label: 'Shake Alerte', family: 'Clic', category: 'click', defaultDuration: 420, defaultEasing: 'ease-in-out', description: 'Vibration d’attention' },
  { id: 'click-flip', label: 'Flip 360°', family: 'Clic', category: 'click', defaultDuration: 600, defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', description: 'Rotation complète au clic' },

  // === DÉFILEMENT (SCROLL) ===
  { id: 'scroll-fade-up', label: 'Apparition au scroll', family: 'Scroll', category: 'scroll', defaultDuration: 700, defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', description: 'Se révèle à l’entrée écran' },
  { id: 'scroll-parallax', label: 'Parallaxe verticale', family: 'Scroll', category: 'scroll', defaultDuration: 1000, defaultEasing: 'linear', description: 'Déplacement lié au scroll' },
  { id: 'scroll-scale', label: 'Zoom lié au scroll', family: 'Scroll', category: 'scroll', defaultDuration: 1000, defaultEasing: 'linear', description: 'Échelle synchronisée au scroll' },
  { id: 'scroll-rotate', label: 'Rotation liée au scroll', family: 'Scroll', category: 'scroll', defaultDuration: 1000, defaultEasing: 'linear', description: 'Angle synchronisé au scroll' },
  { id: 'scroll-blur', label: 'Flou progressif au scroll', family: 'Scroll', category: 'scroll', defaultDuration: 1000, defaultEasing: 'linear', description: 'Netteté liée au scroll' },
  { id: 'scroll-pin', label: 'Sticky / Pinning', family: 'Scroll', category: 'scroll', defaultDuration: 1000, defaultEasing: 'linear', description: 'Épingle l’élément pendant le scroll' },

  // === SOURIS & CURSEUR (CURSOR) ===
  { id: 'cursor-tilt', label: 'Inclinaison 3D souris', family: 'Souris', category: 'cursor', defaultDuration: 200, defaultEasing: 'ease-out', description: 'Suit l’angle du curseur en 3D' },
  { id: 'cursor-magnetic', label: 'Magnétique', family: 'Souris', category: 'cursor', defaultDuration: 220, defaultEasing: 'ease-out', description: 'Attiré vers le curseur' },
  { id: 'cursor-spotlight', label: 'Spotlight lumineux', family: 'Souris', category: 'cursor', defaultDuration: 200, defaultEasing: 'ease-out', description: 'Reflet radial qui suit la souris' },
  { id: 'cursor-ripple', label: 'Ripple au clic', family: 'Souris', category: 'cursor', defaultDuration: 550, defaultEasing: 'ease-out', description: 'Onde de choc depuis le point cliqué' },
];

export const POST_EXIT_BEHAVIORS: Array<{ id: PostExitBehavior; label: string; description: string }> = [
  { id: 'keep-space', label: 'Conserver son espace', description: 'Disparaît visuellement, garde la place dans le flux' },
  { id: 'remove-space', label: 'Supprimer son espace', description: 'Retiré via display: none après animation' },
  { id: 'collapse-siblings', label: 'Faire remonter les autres', description: 'Replie la hauteur/marge à 0 pour remonter le flux' },
  { id: 'out-of-flow', label: 'Retirer du flux', description: 'Passe en position: absolute et masqué' },
  { id: 'invisible-interactive', label: 'Invisible mais interactif', description: 'Opacité 0, clics et survols toujours actifs' },
  { id: 'invisible-inert', label: 'Invisible et inerte', description: 'Opacité 0 + pointer-events: none' },
  { id: 'revert-after', label: 'Revenir après une durée', description: 'Revient automatiquement à son état initial' },
  { id: 'stay-hidden', label: 'Rester masqué', description: 'Reste définitivement caché après sortie' },
];

export const ELEMENT_STATES: Array<{ id: ElementStateId; label: string }> = [
  { id: 'normal', label: 'Normal' },
  { id: 'hover', label: 'Hover (Survol)' },
  { id: 'active', label: 'Active (Pressé)' },
  { id: 'focus', label: 'Focus' },
  { id: 'focus-visible', label: 'Focus visible' },
  { id: 'disabled', label: 'Désactivé' },
  { id: 'loading', label: 'Chargement' },
  { id: 'selected', label: 'Sélectionné' },
  { id: 'expanded', label: 'Déployé' },
  { id: 'collapsed', label: 'Replié' },
  { id: 'success', label: 'Succès' },
  { id: 'error', label: 'Erreur' },
];

export const ANIMATABLE_PROPERTIES: Array<{ id: AnimatableProperty; label: string; unit: string; defaultVal: string | number; color: string }> = [
  { id: 'translateX', label: 'Position X', unit: 'px', defaultVal: 0, color: '#22d3ee' },
  { id: 'translateY', label: 'Position Y', unit: 'px', defaultVal: 0, color: '#06b6d4' },
  { id: 'translateZ', label: 'Position Z', unit: 'px', defaultVal: 0, color: '#0891b2' },
  { id: 'scaleX', label: 'Échelle X', unit: '', defaultVal: 1, color: '#818cf8' },
  { id: 'scaleY', label: 'Échelle Y', unit: '', defaultVal: 1, color: '#6366f1' },
  { id: 'rotate', label: 'Rotation', unit: 'deg', defaultVal: 0, color: '#a855f7' },
  { id: 'skewX', label: 'Inclinaison X', unit: 'deg', defaultVal: 0, color: '#c084fc' },
  { id: 'opacity', label: 'Opacité', unit: '', defaultVal: 1, color: '#10b981' },
  { id: 'blur', label: 'Flou', unit: 'px', defaultVal: 0, color: '#f59e0b' },
  { id: 'brightness', label: 'Luminosité', unit: '', defaultVal: 1, color: '#eab308' },
  { id: 'contrast', label: 'Contraste', unit: '', defaultVal: 1, color: '#f97316' },
  { id: 'saturate', label: 'Saturation', unit: '', defaultVal: 1, color: '#ec4899' },
  { id: 'backgroundColor', label: 'Fond', unit: '', defaultVal: '#6366f1', color: '#f43f5e' },
  { id: 'color', label: 'Couleur texte', unit: '', defaultVal: '#f8fafc', color: '#fb7185' },
  { id: 'borderRadius', label: 'Arrondi', unit: 'px', defaultVal: 12, color: '#14b8a6' },
  { id: 'width', label: 'Largeur', unit: 'px', defaultVal: 200, color: '#38bdf8' },
  { id: 'height', label: 'Hauteur', unit: 'px', defaultVal: 80, color: '#60a5fa' },
  { id: 'fontSize', label: 'Taille police', unit: 'px', defaultVal: 24, color: '#fb923c' },
  { id: 'letterSpacing', label: 'Interlettrage', unit: 'px', defaultVal: 0, color: '#a3e635' },
  { id: 'clipPath', label: 'Clip-path', unit: '', defaultVal: 'inset(0% 0% 0% 0%)', color: '#e879f9' },
];

export const CLIP_PATH_PRESETS: Array<{ label: string; value: string }> = [
  { label: 'Aucun', value: '' },
  { label: 'Rectangle rogné', value: 'inset(8% 8% 8% 8% round 16px)' },
  { label: 'Cercle', value: 'circle(48% at 50% 50%)' },
  { label: 'Ellipse', value: 'ellipse(48% 36% at 50% 50%)' },
  { label: 'Losange', value: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)' },
  { label: 'Hexagone', value: 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)' },
  { label: 'Diagonale bas', value: 'polygon(0 0, 100% 0, 100% 85%, 0 100%)' },
  { label: 'Triangle', value: 'polygon(50% 0%, 0% 100%, 100% 100%)' },
  { label: 'Flèche', value: 'polygon(0% 20%, 60% 20%, 60% 0%, 100% 50%, 60% 100%, 60% 80%, 0% 80%)' },
];

export const ICON_NAMES = [
  'Sparkles', 'Zap', 'Rocket', 'Shield', 'Star', 'Heart', 'Globe', 'Layers',
  'Code2', 'Palette', 'Play', 'ArrowRight', 'ArrowUpRight', 'Check', 'CheckCircle2',
  'Award', 'TrendingUp', 'Users', 'Mail', 'Phone', 'MapPin', 'Clock', 'Calendar',
  'ShoppingBag', 'CreditCard', 'Lock', 'Eye', 'Settings', 'Search', 'Menu',
  'ChevronDown', 'ChevronRight', 'Plus', 'Minus', 'Share2', 'Download', 'Upload',
  'Camera', 'Video', 'Music', 'FileText', 'Database', 'Cpu', 'Smartphone', 'Monitor',
  'Compass', 'Sun', 'Moon', 'Flame', 'Gem', 'Crown', 'Target', 'BarChart3',
];

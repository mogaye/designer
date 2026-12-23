// Modèle de document central unique de Kadra Studio
// Source de vérité unique partagée entre : Canvas, Inspecteur, Timeline,
// Interactions, Code Editor, Prévisualisation et Exportateurs.

export type StudioMode = 'design' | 'animation' | 'code' | 'preview';
export type AppView = 'hub' | 'studio';
export type ThemeMode = 'dark' | 'light';

export type LeftToolId =
  | 'add'
  | 'layout'
  | 'text'
  | 'images'
  | 'videos'
  | 'icons'
  | 'shapes'
  | 'buttons'
  | 'forms'
  | 'components'
  | 'sections'
  | 'media'
  | 'layers'
  | 'pages'
  | 'interactions'
  | 'animations'
  | 'cms'
  | 'history';

export type ElementStateId =
  | 'normal'
  | 'hover'
  | 'active'
  | 'focus'
  | 'focus-visible'
  | 'disabled'
  | 'loading'
  | 'selected'
  | 'expanded'
  | 'collapsed'
  | 'success'
  | 'error'
  | string;

export interface Breakpoint {
  id: string;
  name: string;
  shortLabel: string;
  width: number;
  height: number;
  minWidth?: number;
  maxWidth?: number;
  isBase?: boolean;
  icon: 'monitor-lg' | 'laptop' | 'tablet' | 'smartphone' | 'smartphone-landscape' | 'custom';
}

export type ElementCategory =
  | 'structure'
  | 'content'
  | 'media'
  | 'interactive'
  | 'commerce'
  | 'form'
  | 'vector'
  | 'component';

export type ElementType =
  // 3.1 Structurels
  | 'section'
  | 'container'
  | 'div'
  | 'header'
  | 'footer'
  | 'nav'
  | 'main'
  | 'article'
  | 'aside'
  | 'figure'
  | 'list'
  | 'group'
  | 'grid'
  | 'flex'
  | 'columns'
  | 'row'
  | 'stack'
  | 'wrapper'
  | 'freeblock'
  // 3.2 Contenu
  | 'heading'
  | 'paragraph'
  | 'text'
  | 'richtext'
  | 'blockquote'
  | 'ordered-list'
  | 'unordered-list'
  | 'link'
  | 'button'
  | 'badge'
  | 'tag'
  | 'counter'
  | 'divider'
  | 'accordion'
  | 'tabs'
  | 'table'
  | 'codeblock'
  // 3.3 Multimédias
  | 'image'
  | 'gallery'
  | 'carousel'
  | 'slider'
  | 'video'
  | 'bg-video'
  | 'audio'
  | 'media-player'
  | 'masked-image'
  | 'overlay-image'
  | 'svg'
  | 'gif'
  | 'lottie'
  | 'icon'
  | 'shape'
  // 3.4 Interactifs
  | 'dropdown'
  | 'sidebar-menu'
  | 'popup'
  | 'modal'
  | 'tooltip'
  | 'progress'
  | 'search'
  | 'filter'
  | 'select-widget'
  | 'floating-btn'
  | 'back-to-top'
  | 'hamburger'
  | 'notification'
  | 'countdown'
  | 'login-box'
  // 3.5 Commerce & Formulaires
  | 'product-card'
  | 'product-detail'
  | 'price'
  | 'sale-price'
  | 'cart'
  | 'buy-btn'
  | 'quantity'
  | 'variants'
  | 'reviews'
  | 'form'
  | 'contact-form'
  | 'signup-form'
  | 'input'
  | 'email-input'
  | 'password-input'
  | 'tel-input'
  | 'number-input'
  | 'date-input'
  | 'select'
  | 'checkbox'
  | 'radio'
  | 'textarea'
  | 'file-upload'
  | 'submit-btn'
  | 'hidden-input'
  | 'payment-embed'
  // Composant instancié
  | 'component-instance';

export interface StyleProperties {
  // Dimensions
  width?: string;
  height?: string;
  minWidth?: string;
  maxWidth?: string;
  minHeight?: string;
  maxHeight?: string;
  aspectRatio?: string;
  boxSizing?: string;

  // Positionnement
  position?: 'static' | 'relative' | 'absolute' | 'fixed' | 'sticky';
  top?: string;
  right?: string;
  bottom?: string;
  left?: string;
  zIndex?: number | string;
  overflow?: string;
  overflowX?: string;
  overflowY?: string;
  visibility?: 'visible' | 'hidden';
  pointerEvents?: string;
  cursor?: string;

  // Disposition
  display?: string;
  flexDirection?: 'row' | 'row-reverse' | 'column' | 'column-reverse';
  flexWrap?: 'nowrap' | 'wrap' | 'wrap-reverse';
  justifyContent?: string;
  alignItems?: string;
  alignContent?: string;
  alignSelf?: string;
  flexGrow?: number | string;
  flexShrink?: number | string;
  flexBasis?: string;
  order?: number | string;
  gridTemplateColumns?: string;
  gridTemplateRows?: string;
  gridColumn?: string;
  gridRow?: string;
  gap?: string;
  rowGap?: string;
  columnGap?: string;

  // Espacement
  marginTop?: string;
  marginRight?: string;
  marginBottom?: string;
  marginLeft?: string;
  paddingTop?: string;
  paddingRight?: string;
  paddingBottom?: string;
  paddingLeft?: string;

  // Typographie
  fontFamily?: string;
  fontSize?: string;
  fontWeight?: string | number;
  fontStyle?: string;
  lineHeight?: string;
  letterSpacing?: string;
  wordSpacing?: string;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  textTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  textDecoration?: string;
  color?: string;
  textShadow?: string;
  webkitTextStroke?: string;
  backgroundClip?: string;
  webkitTextFillColor?: string;
  writingMode?: string;
  columnCount?: number | string;
  columnGapText?: string;
  whiteSpace?: string;
  hyphens?: string;
  lineClamp?: number | string;
  textOverflow?: string;

  // Arrière-plans
  backgroundColor?: string;
  backgroundImage?: string;
  backgroundSize?: string;
  backgroundPosition?: string;
  backgroundRepeat?: string;
  backgroundAttachment?: string;
  mixBlendMode?: string;
  opacity?: number | string;

  // Bordures
  borderWidth?: string;
  borderTopWidth?: string;
  borderRightWidth?: string;
  borderBottomWidth?: string;
  borderLeftWidth?: string;
  borderStyle?: string;
  borderColor?: string;
  borderRadius?: string;
  borderTopLeftRadius?: string;
  borderTopRightRadius?: string;
  borderBottomRightRadius?: string;
  borderBottomLeftRadius?: string;
  outlineWidth?: string;
  outlineStyle?: string;
  outlineColor?: string;
  outlineOffset?: string;

  // Ombres
  boxShadow?: string;

  // Filtres & Formes
  filter?: string;
  backdropFilter?: string;
  clipPath?: string;
  maskImage?: string;
  objectFit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down';
  objectPosition?: string;

  // Transformations
  transform?: string;
  transformOrigin?: string;
  translateX?: string;
  translateY?: string;
  translateZ?: string;
  scaleX?: number;
  scaleY?: number;
  rotate?: number;
  rotateX?: number;
  rotateY?: number;
  skewX?: number;
  skewY?: number;
  perspective?: string;

  // Transitions CSS
  transition?: string;

  // Propriétés CSS personnalisées libres
  customCss?: string;
  [key: string]: string | number | undefined;
}

export interface BackgroundLayer {
  id: string;
  type: 'color' | 'gradient' | 'image' | 'pattern';
  value: string;
  size?: string;
  position?: string;
  repeat?: string;
  blendMode?: string;
  opacity?: number;
}

export interface BoxShadowLayer {
  id: string;
  inset?: boolean;
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: string;
}

export interface VectorShapeData {
  kind: 'rect' | 'circle' | 'ellipse' | 'line' | 'arrow' | 'polygon' | 'star' | 'path' | 'freehand';
  viewBox: string;
  paths: Array<{
    id: string;
    d: string;
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    strokeDasharray?: string;
    opacity?: number;
  }>;
  points?: Array<{ x: number; y: number; cx1?: number; cy1?: number; cx2?: number; cy2?: number }>;
  booleanOp?: 'none' | 'union' | 'subtract' | 'intersect';
  fillGradient?: string;
}

export interface NodeAccessibility {
  role?: string;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  ariaHidden?: boolean;
  tabIndex?: number;
  alt?: string;
  title?: string;
  htmlId?: string;
}

export interface NodeContent {
  text?: string;
  html?: string; // texte enrichi multi-styles
  tag?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'span' | 'div' | 'section' | 'header' | 'footer' | 'nav' | 'main' | 'article' | 'aside' | 'figure' | 'a' | 'button' | 'ul' | 'ol' | 'li' | 'blockquote' | 'code';
  src?: string;
  assetId?: string;
  poster?: string;
  href?: string;
  target?: '_self' | '_blank';
  iconName?: string;
  placeholder?: string;
  inputName?: string;
  inputType?: string;
  required?: boolean;
  options?: string[];
  value?: string;
  min?: number;
  max?: number;
  progressValue?: number;
  currency?: string;
  price?: string;
  salePrice?: string;
  rating?: number;
  badgeText?: string;
  items?: Array<{ id: string; title: string; body: string; image?: string; link?: string; value?: string }>;
  tableHeaders?: string[];
  tableRows?: string[][];
  codeLanguage?: string;
  textEffect?:
    | 'none'
    | 'char-reveal'
    | 'word-reveal'
    | 'line-reveal'
    | 'typewriter'
    | 'wave'
    | 'blur-reveal'
    | 'gradient-flow'
    | 'letter-rotate'
    | 'fill-sweep'
    | 'color-shift';
  textOnPath?: boolean;
  textPathD?: string;
  lottieJson?: string;
  countdownTarget?: string;
  formEndpoint?: string;
  formMethod?: 'POST' | 'GET';
  formSuccessMsg?: string;
  formErrorMsg?: string;
  formIsBackendRequired?: boolean;
  formSteps?: string[];
  embedCode?: string;
  vector?: VectorShapeData;
  // Liaison CMS dynamique
  cmsCollectionId?: string;
  cmsFieldBindings?: Record<string, string>; // prop -> fieldId
  cmsLimit?: number;
  cmsSortField?: string;
  cmsSortDir?: 'asc' | 'desc';
  cmsFilterField?: string;
  cmsFilterValue?: string;
  // Parallax / Scroll / Video flags
  autoplay?: boolean;
  loop?: boolean;
  muted?: boolean;
  controls?: boolean;
  parallaxSpeed?: number;
  // Popup / Modal initial state
  isOpen?: boolean;
  openTriggerLabel?: string;
  // Custom code par élément
  customClasses?: string;
  customAttributes?: Record<string, string>;
  customHtmlOverride?: string;
  customJsSnippet?: string;
}

export type AnimationTrigger =
  | 'onLoad'
  | 'onScrollEnter'
  | 'onScrollExit'
  | 'onScrollProgress'
  | 'onHover'
  | 'onClick'
  | 'onDoubleClick'
  | 'loop'
  | 'manual'
  | 'timeline';

export type AnimationCategory = 'entrance' | 'exit' | 'loop' | 'hover' | 'click' | 'scroll' | 'cursor';

export type PostExitBehavior =
  | 'keep-space'           // 1. Disparaît visuellement, conserve son espace
  | 'remove-space'         // 2. Disparaît, son espace est supprimé (display: none)
  | 'collapse-siblings'    // 3. Disparaît et les autres remontent (height: 0)
  | 'out-of-flow'          // 4. Retiré du flux (position: absolute + hidden)
  | 'invisible-interactive'// 5. Invisible mais reste interactif
  | 'invisible-inert'      // 6. Invisible et non interactif
  | 'revert-after'         // 7. Revient à son état initial après une durée
  | 'stay-hidden';         // 8. Reste définitivement masqué

export interface NodeAnimation {
  id: string;
  name: string;
  category: AnimationCategory;
  presetId: string;
  trigger: AnimationTrigger;
  duration: number;       // ms
  delay: number;          // ms
  iterations: number | 'infinite';
  direction: 'normal' | 'reverse' | 'alternate' | 'alternate-reverse';
  fillMode: 'none' | 'forwards' | 'backwards' | 'both';
  easing: string;         // CSS easing or cubic-bezier(...) or spring
  speed: number;          // playback multiplier (e.g. 1)
  stagger?: number;       // ms stagger across children/chars
  distance?: number;      // px offset for slides
  angle?: number;         // deg for rotates
  scaleFrom?: number;
  opacityFrom?: number;
  customFromX?: number;
  customFromY?: number;
  blurAmount?: number;
  postExit?: PostExitBehavior;
  revertAfterMs?: number;
  scrollStart?: number;   // % viewport
  scrollEnd?: number;     // % viewport
  scrollScrub?: boolean;
  scrollPin?: boolean;
  scrollHorizontal?: boolean;
  cursorIntensity?: number;
  enabled: boolean;
  priority: number;       // Résolution de conflits (plus haut gagne)
  conflictMode?: 'override' | 'additive';
  syncGroup?: string;     // Synchronisation de séquence
}

export interface TimelineKeyframe {
  id: string;
  time: number;     // ms depuis t=0
  value: string | number;
  easing: string;   // easing vers la keyframe suivante
}

export type AnimatableProperty =
  | 'translateX'
  | 'translateY'
  | 'translateZ'
  | 'width'
  | 'height'
  | 'scaleX'
  | 'scaleY'
  | 'rotate'
  | 'skewX'
  | 'opacity'
  | 'blur'
  | 'brightness'
  | 'contrast'
  | 'saturate'
  | 'backgroundColor'
  | 'color'
  | 'borderRadius'
  | 'clipPath'
  | 'boxShadow'
  | 'fontSize'
  | 'letterSpacing'
  | 'paddingTop';

export interface TimelineTrack {
  id: string;
  nodeId: string;
  property: AnimatableProperty;
  keyframes: TimelineKeyframe[];
  locked: boolean;
  hidden: boolean;
  color: string;
  muted?: boolean;
}

export interface TimelineMarker {
  id: string;
  time: number;
  label: string;
  color: string;
}

export interface AnimationSequence {
  id: string;
  name: string;
  duration: number; // ms
  tracks: TimelineTrack[];
  markers: TimelineMarker[];
  scope: 'global' | 'section';
  targetSectionId?: string;
  loop: boolean;
  speed: number;
  autoPlay: boolean;
  trigger: 'onLoad' | 'onScroll' | 'manual';
  description?: string;
}

export type InteractionEvent =
  | 'click'
  | 'dblclick'
  | 'mouseenter'
  | 'mouseleave'
  | 'scroll'
  | 'viewportEnter'
  | 'viewportExit'
  | 'load'
  | 'delay'
  | 'submit'
  | 'formSuccess'
  | 'formError'
  | 'pageChange'
  | 'custom';

export type InteractionActionType =
  | 'show'
  | 'hide'
  | 'toggle'
  | 'move'
  | 'resize'
  | 'setColor'
  | 'setText'
  | 'playAnimation'
  | 'stopAnimation'
  | 'reverseAnimation'
  | 'changeImage'
  | 'openModal'
  | 'closeModal'
  | 'openLink'
  | 'navigatePage'
  | 'scrollToSection'
  | 'setVariable'
  | 'computeVariable'
  | 'addClass'
  | 'removeClass'
  | 'setState'
  | 'clearState'
  | 'emitCustomEvent'
  | 'showToast'
  | 'delayStep';

export type ConditionOperator = 'eq' | 'neq' | 'gt' | 'lt' | 'gte' | 'lte' | 'contains' | 'exists' | 'isVisible' | 'isFormValid' | 'isLoggedIn';

export interface InteractionCondition {
  id: string;
  logicWithPrev: 'AND' | 'OR';
  negate?: boolean;
  source: 'variable' | 'element' | 'form' | 'auth' | 'state';
  targetId: string;
  operator: ConditionOperator;
  value: string;
}

export interface InteractionAction {
  id: string;
  type: InteractionActionType;
  targetNodeId?: string;
  targetPageId?: string;
  animationId?: string;
  variableId?: string;
  value?: string;
  secondaryValue?: string;
  delayMs?: number;
  branch?: 'then' | 'else' | 'elseif';
}

export interface InteractionRule {
  id: string;
  name: string;
  enabled: boolean;
  sourceNodeId: string; // 'page' pour global
  event: InteractionEvent;
  customEventName?: string;
  delayMs?: number;
  conditions: InteractionCondition[];
  actions: InteractionAction[];
  elseActions?: InteractionAction[];
}

export interface ProjectVariable {
  id: string;
  name: string;
  type: 'string' | 'number' | 'boolean' | 'color';
  initialValue: string;
  description?: string;
}

export interface StudioNode {
  id: string;
  name: string;
  type: ElementType;
  category: ElementCategory;
  parentId: string | null;
  childrenIds: string[];
  locked: boolean;
  hidden: boolean;
  collapsed?: boolean;
  styles: StyleProperties;
  responsiveStyles: Record<string, Partial<StyleProperties>>; // breakpointId -> overrides
  responsiveHidden: Record<string, boolean>;                   // breakpointId -> hidden
  stateStyles: Record<string, Partial<StyleProperties>>;      // stateId -> overrides
  backgroundLayers?: BackgroundLayer[];
  shadowLayers?: BoxShadowLayer[];
  content: NodeContent;
  accessibility: NodeAccessibility;
  animations: NodeAnimation[];
  componentId?: string;           // si instance de composant
  componentVariantId?: string;
  componentPropOverrides?: Record<string, string>;
  slotName?: string;
  activePreviewState?: ElementStateId;
}

export interface ComponentVariant {
  id: string;
  name: string;
  styleOverrides: Record<string, Partial<StyleProperties>>; // subNodeId -> styles
  contentOverrides: Record<string, Partial<NodeContent>>;
}

export interface ComponentPropDef {
  id: string;
  name: string;
  type: 'text' | 'image' | 'color' | 'link' | 'boolean';
  targetNodeId: string;
  defaultValue: string;
}

export interface ComponentVersion {
  id: string;
  timestamp: number;
  label: string;
  snapshotNodes: Record<string, StudioNode>;
  rootNodeId: string;
}

export interface StudioComponent {
  id: string;
  name: string;
  description?: string;
  category: string;
  scope: 'global' | 'local';
  rootNodeId: string;
  nodes: Record<string, StudioNode>;
  variants: ComponentVariant[];
  props: ComponentPropDef[];
  versions: ComponentVersion[];
  slots: string[];
  updatedAt: number;
}

export interface PageSEO {
  title: string;
  description: string;
  slug: string;
  canonical?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  twitterCard?: 'summary' | 'summary_large_image';
  noIndex?: boolean;
  schemaJsonLd?: string;
}

export interface StudioPage {
  id: string;
  name: string;
  folder: string;
  isHome: boolean;
  is404?: boolean;
  isDynamic?: boolean;
  dynamicCollectionId?: string;
  transition: 'none' | 'fade' | 'slide-left' | 'slide-up' | 'zoom';
  rootNodeId: string;
  nodes: Record<string, StudioNode>;
  sequences: AnimationSequence[];
  interactions: InteractionRule[];
  seo: PageSEO;
  customHead?: string;
  customCss?: string;
  customJs?: string;
  order: number;
}

export type MediaType = 'image' | 'video' | 'audio' | 'font' | 'lottie' | 'svg';

export interface MediaAsset {
  id: string;
  name: string;
  folder: string;
  type: MediaType;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
  alt: string;
  title?: string;
  url: string;          // ObjectURL, dataURL ou chemin local
  isDataUrl?: boolean;  // Persiste directement dans export ZIP
  createdAt: number;
  tags: string[];
}

export type CmsFieldType = 'text' | 'richtext' | 'image' | 'date' | 'number' | 'boolean' | 'color' | 'url' | 'category' | 'tags' | 'relation';

export interface CmsField {
  id: string;
  name: string;
  key: string;
  type: CmsFieldType;
  required?: boolean;
  relationCollectionId?: string;
}

export interface CmsItem {
  id: string;
  slug: string;
  status: 'draft' | 'published' | 'archived';
  values: Record<string, string | number | boolean>;
  createdAt: number;
  updatedAt: number;
}

export interface CmsCollection {
  id: string;
  name: string;
  slug: string;
  description?: string;
  fields: CmsField[];
  items: CmsItem[];
}

export interface DesignToken {
  id: string;
  name: string;       // ex: primary, surface, radius-lg
  cssVar: string;     // ex: --color-primary
  category: 'color' | 'font' | 'size' | 'radius' | 'shadow' | 'spacing';
  value: string;
  darkValue?: string;
}

export interface CustomFont {
  id: string;
  family: string;
  source: 'google' | 'local';
  weights: string[];
  dataUrl?: string;
  format?: 'woff2' | 'woff' | 'ttf' | 'otf';
}

export interface MenuItemDef {
  id: string;
  label: string;
  targetType: 'page' | 'url' | 'anchor';
  targetValue: string;
  children?: MenuItemDef[];
}

export interface NavigationMenu {
  id: string;
  name: string;
  items: MenuItemDef[];
}

export interface CustomCodeFile {
  id: string;
  path: string;        // ex: css/custom.css, js/custom.js
  language: 'html' | 'css' | 'javascript' | 'json' | 'svg';
  content: string;
  isUserEdited: boolean;
  syncNote?: string;
}

export interface RedirectRule {
  id: string;
  from: string;
  to: string;
  status: 301 | 302;
}

export interface ProjectSettings {
  siteTitle: string;
  siteDescription: string;
  language: string;
  baseUrl: string;
  favicon?: string;
  robotsTxt: string;
  redirects: RedirectRule[];
  globalCss: string;
  globalJs: string;
  externalScripts: string[];
  externalStyles: string[];
  themeMode: 'light' | 'dark' | 'auto';
  breakpoints: Breakpoint[];
  designTokens: DesignToken[];
  customFonts: CustomFont[];
  enableSmoothScroll: boolean;
  enableReducedMotionSupport: boolean;
  customCursor?: 'none' | 'dot' | 'ring' | 'spotlight' | 'trail';
  publishTarget: {
    provider: 'zip' | 'github' | 'vercel' | 'netlify' | 'ftp' | 'sftp';
    repoUrl?: string;
    domain?: string;
    host?: string;
    branch?: string;
  };
  collaborationStub: {
    enabled: boolean;
    role: 'owner' | 'editor' | 'viewer';
    comments: Array<{ id: string; author: string; text: string; nodeId?: string; pageId: string; createdAt: number; resolved?: boolean }>;
  };
}

export interface ProjectVersionSnapshot {
  id: string;
  label: string;
  timestamp: number;
  summary: string;
  pagesCount?: number;
  nodesCount?: number;
  assetsCount?: number;
  animationsCount?: number;
  interactionsCount?: number;
  checksum?: string;
  isAutoSafety?: boolean;
  data: string; // JSON sérialisé du projet (sans versions imbriquées)
}

export type ProjectType =
  | 'blank-project'
  | 'blank-page'
  | 'saas'
  | 'portfolio'
  | 'ecommerce'
  | 'demo'
  | 'custom';

export type SaveStatus = 'saved' | 'saving' | 'dirty' | 'error';
export type SyncStatus = 'local-only' | 'synced' | 'pending' | 'conflict';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarColor: string;
  autoSaveDelayMs: number;
  serverSyncEnabled: boolean;
  serverEndpoint?: string;
}

export interface ProjectInitialCanvas {
  width: number | 'auto';
  height: number | 'auto';
  backgroundColor: string;
}

export interface StudioProject {
  id: string;
  name: string;
  description: string;
  projectType?: ProjectType;
  folder: string;
  favorite: boolean;
  archived: boolean;
  trashed?: boolean;
  trashedAt?: number;
  thumbnailColor: string;
  createdAt: number;
  updatedAt: number;
  lastSavedAt?: number;
  syncStatus?: SyncStatus;
  checksum?: string;
  initialCanvas?: ProjectInitialCanvas;
  pages: StudioPage[];
  activePageId: string;
  components: StudioComponent[];
  assets: MediaAsset[];
  collections: CmsCollection[];
  variables: ProjectVariable[];
  menus: NavigationMenu[];
  customFiles: CustomCodeFile[];
  settings: ProjectSettings;
  snapshots: ProjectVersionSnapshot[];
}

export interface ConsoleEntry {
  id: string;
  level: 'info' | 'warn' | 'error' | 'log';
  source: string;
  message: string;
  timestamp: number;
}

export interface DiagnosticIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  category: 'seo' | 'accessibility' | 'responsive' | 'performance' | 'styles' | 'assets' | 'export' | 'links';
  title: string;
  message: string;
  suggestion: string;
  nodeId?: string;
  pageId?: string;
}

export interface HistoryEntry {
  id: string;
  label: string;
  timestamp: number;
  pages: StudioPage[];
  activePageId: string;
  components: StudioComponent[];
  collections: CmsCollection[];
  variables: ProjectVariable[];
  settings: ProjectSettings;
}

export interface ExportOptions {
  format: 'html' | 'tailwind' | 'react' | 'nextjs' | 'vue' | 'svg';
  scope: 'project' | 'page' | 'component' | 'assets' | 'code';
  targetPageId?: string;
  targetComponentId?: string;
  minify: boolean;
  separateCss: boolean;
  separateJs: boolean;
  useCssVariables: boolean;
  includeUnusedAssets: boolean;
  includeComments: boolean;
  includeReadme: boolean;
}

export interface WorkspaceLayout {
  leftWidth: number;
  rightWidth: number;
  timelineHeight: number;
  consoleHeight: number;
  leftVisible: boolean;
  rightVisible: boolean;
  timelineVisible: boolean;
  consoleVisible: boolean;
  showGrid: boolean;
  showRulers: boolean;
  showGuides: boolean;
  showSpacingOverlay: boolean;
  showOutlines: boolean;
  snapToGrid: boolean;
  snapToElements: boolean;
  gridSize: number;
  customGuides: { x: number[]; y: number[] };
}

export interface ToastMessage {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  description?: string;
}

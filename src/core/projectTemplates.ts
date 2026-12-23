import type { ProjectInitialCanvas, ProjectType, StudioNode, StudioPage, StudioProject } from '../types/studio';
import { DEFAULT_BREAKPOINTS, DEFAULT_DESIGN_TOKENS } from './constants';
import { createNode, DEFAULT_PLACEHOLDER_IMG } from './elementFactory';
import { SECTION_TEMPLATES } from './sectionTemplates';
import { uid } from './utils';

function createEmptyRoot(opts?: {
  backgroundColor?: string;
  color?: string;
  width?: number | 'auto';
  height?: number | 'auto';
}): { rootId: string; nodes: Record<string, StudioNode> } {
  const wStr = opts?.width && opts.width !== 'auto' ? `${opts.width}px` : '100%';
  const hStr = opts?.height && opts.height !== 'auto' ? `${opts.height}px` : '100vh';
  const root = createNode('main', null, {
    id: uid('root'),
    name: 'Page (Body)',
    styles: {
      width: wStr,
      minHeight: hStr,
      backgroundColor: opts?.backgroundColor || '#090b12',
      color: opts?.color || '#f8fafc',
      fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
      display: 'flex',
      flexDirection: 'column',
      paddingTop: '0px',
      paddingBottom: '0px',
      paddingLeft: '0px',
      paddingRight: '0px',
      borderWidth: '0px',
      borderRadius: '0px',
      position: 'relative',
    },
  });
  return { rootId: root.id, nodes: { [root.id]: root } };
}

function appendSection(page: StudioPage, templateId: string): string | null {
  const tpl = SECTION_TEMPLATES.find((s) => s.id === templateId);
  if (!tpl) return null;
  const built = tpl.build(page.rootNodeId);
  Object.assign(page.nodes, built.nodes);
  page.nodes[page.rootNodeId].childrenIds.push(built.rootId);
  return built.rootId;
}

export interface CreateProjectOptions {
  template: ProjectType;
  name?: string;
  description?: string;
  folder?: string;
  thumbnailColor?: string;
  initialCanvas?: ProjectInitialCanvas;
}

/**
 * Crée un projet totalement indépendant :
 * - 'blank-project' : projet complètement vide, 0 section, 0 composant, 0 animation, 0 collection.
 * - 'blank-page' : page totalement blanche (#ffffff) prête à sculpter depuis zéro avec dimensions choisies ou auto.
 * - 'saas' | 'portfolio' | 'ecommerce' | 'demo' : modèles complets pré-structurés.
 */
export function createStarterProject(
  templateOrOpts: ProjectType | 'blank' | CreateProjectOptions = 'demo',
  customName?: string
): StudioProject {
  const opts: CreateProjectOptions =
    typeof templateOrOpts === 'string'
      ? {
          template: templateOrOpts === 'blank' ? 'blank-project' : templateOrOpts,
          name: customName,
        }
      : templateOrOpts;

  const template = opts.template;
  const isPureBlank = template === 'blank-project' || template === 'blank-page';
  const now = Date.now();

  const canvasBg =
    opts.initialCanvas?.backgroundColor ||
    (template === 'blank-page' ? '#ffffff' : template === 'blank-project' ? '#090b12' : '#090b12');
  const canvasTextColor = canvasBg.toLowerCase() === '#ffffff' || canvasBg.toLowerCase() === '#fff' ? '#0f172a' : '#f8fafc';

  const homeRoot = createEmptyRoot({
    backgroundColor: canvasBg,
    color: canvasTextColor,
    width: opts.initialCanvas?.width,
    height: opts.initialCanvas?.height,
  });

  const homePage: StudioPage = {
    id: uid('pg'),
    name: template === 'blank-page' ? 'Page blanche' : 'Accueil',
    folder: '/',
    isHome: true,
    transition: isPureBlank ? 'none' : 'fade',
    rootNodeId: homeRoot.rootId,
    nodes: homeRoot.nodes,
    sequences: [],
    interactions: [],
    seo: {
      title: opts.name || (isPureBlank ? 'Nouvelle page' : 'Aura Studio — Création Web & Motion'),
      description: isPureBlank
        ? ''
        : 'Site moderne conçu visuellement avec Kadra Studio, animations fluides et code propre exportable.',
      slug: 'index',
      twitterCard: 'summary_large_image',
    },
    order: 0,
  };

  if (template === 'demo' || template === 'saas') {
    appendSection(homePage, 'header-glass');
    const heroId = appendSection(homePage, 'hero-centered');
    appendSection(homePage, 'stats-band');
    appendSection(homePage, 'services-grid');
    appendSection(homePage, 'hero-split');
    appendSection(homePage, 'pricing-cards');
    appendSection(homePage, 'faq-section');
    appendSection(homePage, 'contact-section');
    appendSection(homePage, 'footer-modern');

    if (heroId) {
      const heroChildren = homePage.nodes[heroId]?.childrenIds || [];
      const titleNodeId = heroChildren[1];
      const subNodeId = heroChildren[2];
      if (titleNodeId) {
        homePage.sequences.push({
          id: uid('seq'),
          name: 'Introduction Cinématique Hero',
          duration: 2400,
          scope: 'section',
          targetSectionId: heroId,
          loop: false,
          speed: 1,
          autoPlay: false,
          trigger: 'manual',
          description: 'Séquence d’apparition coordonnée du titre et du sous-titre.',
          markers: [
            { id: uid('mk'), time: 0, label: 'Début', color: '#22d3ee' },
            { id: uid('mk'), time: 900, label: 'Sous-titre', color: '#a855f7' },
            { id: uid('mk'), time: 2200, label: 'Stable', color: '#10b981' },
          ],
          tracks: [
            {
              id: uid('tr'),
              nodeId: titleNodeId,
              property: 'opacity',
              locked: false,
              hidden: false,
              color: '#10b981',
              keyframes: [
                { id: uid('kf'), time: 0, value: 0, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
                { id: uid('kf'), time: 900, value: 1, easing: 'ease' },
              ],
            },
            {
              id: uid('tr'),
              nodeId: titleNodeId,
              property: 'translateY',
              locked: false,
              hidden: false,
              color: '#22d3ee',
              keyframes: [
                { id: uid('kf'), time: 0, value: 42, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
                { id: uid('kf'), time: 1100, value: 0, easing: 'ease' },
              ],
            },
            ...(subNodeId
              ? [
                  {
                    id: uid('tr'),
                    nodeId: subNodeId,
                    property: 'opacity' as const,
                    locked: false,
                    hidden: false,
                    color: '#818cf8',
                    keyframes: [
                      { id: uid('kf'), time: 450, value: 0, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
                      { id: uid('kf'), time: 1500, value: 1, easing: 'ease' },
                    ],
                  },
                ]
              : []),
          ],
        });
      }
    }
  } else if (template === 'portfolio') {
    appendSection(homePage, 'header-glass');
    appendSection(homePage, 'hero-split');
    appendSection(homePage, 'stats-band');
    appendSection(homePage, 'services-grid');
    appendSection(homePage, 'contact-section');
    appendSection(homePage, 'footer-modern');
  } else if (template === 'ecommerce') {
    appendSection(homePage, 'header-glass');
    appendSection(homePage, 'hero-centered');
    const shopSection = createNode('section', homePage.rootNodeId, {
      name: 'Catalogue Produits',
      styles: { width: '100%', paddingTop: '60px', paddingBottom: '60px', paddingLeft: '32px', paddingRight: '32px' },
    });
    const cont = createNode('container', shopSection.id, { name: 'Container Boutique' });
    const grid = createNode('grid', cont.id, { name: 'Grille Produits' });
    homePage.nodes[shopSection.id] = shopSection;
    homePage.nodes[cont.id] = cont;
    homePage.nodes[grid.id] = grid;
    shopSection.childrenIds.push(cont.id);
    cont.childrenIds.push(grid.id);
    homePage.nodes[homePage.rootNodeId].childrenIds.push(shopSection.id);

    [
      { name: 'Casque Studio Horizon', price: '249 €', old: '299 €' },
      { name: 'Clavier Mécanique K80', price: '169 €', old: '199 €' },
      { name: 'Enceinte Nomade Sol', price: '129 €', old: '159 €' },
    ].forEach((p) => {
      const card = createNode('product-card', grid.id, {
        name: p.name,
        content: { text: p.name, badgeText: 'En stock', price: p.price, salePrice: p.old, rating: 4.9, src: DEFAULT_PLACEHOLDER_IMG },
      });
      homePage.nodes[card.id] = card;
      grid.childrenIds.push(card.id);
    });
    appendSection(homePage, 'footer-modern');
  }

  const pages: StudioPage[] = [homePage];

  if (!isPureBlank) {
    const aboutRoot = createEmptyRoot();
    const aboutPage: StudioPage = {
      id: uid('pg'),
      name: 'À propos',
      folder: '/',
      isHome: false,
      transition: 'slide-left',
      rootNodeId: aboutRoot.rootId,
      nodes: aboutRoot.nodes,
      sequences: [],
      interactions: [],
      seo: {
        title: 'À propos — Aura Studio',
        description: 'Découvrez l’équipe et la vision derrière notre studio.',
        slug: 'a-propos',
        twitterCard: 'summary',
      },
      order: 1,
    };
    appendSection(aboutPage, 'header-glass');
    appendSection(aboutPage, 'hero-split');
    appendSection(aboutPage, 'footer-modern');
    pages.push(aboutPage);

    const firstBtnId = Object.values(homePage.nodes).find((n) => n.type === 'button')?.id;
    if (firstBtnId) {
      homePage.interactions.push({
        id: uid('int'),
        name: 'Navigation rapide vers Services',
        enabled: true,
        sourceNodeId: firstBtnId,
        event: 'click',
        conditions: [],
        actions: [
          {
            id: uid('act'),
            type: 'showToast',
            value: 'Bienvenue sur Aura Studio — testez le mode Prévisualisation !',
            secondaryValue: 'success',
          },
        ],
      });
    }
  }

  const defaultName =
    template === 'saas'
      ? 'Landing SaaS Moderne'
      : template === 'portfolio'
        ? 'Portfolio Créatif'
        : template === 'ecommerce'
          ? 'Boutique E-Commerce'
          : template === 'blank-page'
            ? 'Page Blanche'
            : template === 'blank-project'
              ? 'Projet Vierge'
              : 'Aura Studio — Démo';

  return {
    id: uid('proj'),
    name: opts.name?.trim() || defaultName,
    description:
      opts.description?.trim() ||
      (template === 'blank-page'
        ? 'Page blanche totalement vierge prête pour une conception sur mesure.'
        : template === 'blank-project'
          ? 'Projet vide sans sections ni composants préinstallés.'
          : 'Projet créé dans Kadra Studio (sans IA requise).'),
    projectType: template,
    folder: opts.folder || 'Mes projets',
    favorite: template === 'demo',
    archived: false,
    trashed: false,
    thumbnailColor:
      opts.thumbnailColor ||
      (template === 'ecommerce'
        ? 'linear-gradient(135deg,#0f766e,#1d4ed8)'
        : template === 'portfolio'
          ? 'linear-gradient(135deg,#7c3aed,#db2777)'
          : template === 'blank-page'
            ? 'linear-gradient(135deg,#e2e8f0,#94a3b8)'
            : template === 'blank-project'
              ? 'linear-gradient(135deg,#1e293b,#334155)'
              : 'linear-gradient(135deg,#312e81,#0891b2)'),
    createdAt: now,
    updatedAt: now,
    lastSavedAt: now,
    syncStatus: 'local-only',
    initialCanvas: opts.initialCanvas || {
      width: 'auto',
      height: 'auto',
      backgroundColor: canvasBg,
    },
    pages,
    activePageId: homePage.id,
    components: [],
    assets: [],
    collections: isPureBlank
      ? []
      : [
          {
            id: uid('col'),
            name: 'Produits',
            slug: 'produits',
            description: 'Catalogue dynamique de produits prêt à lier aux composants.',
            fields: [
              { id: 'f-name', name: 'Nom', key: 'name', type: 'text', required: true },
              { id: 'f-price', name: 'Prix', key: 'price', type: 'number', required: true },
              { id: 'f-cat', name: 'Catégorie', key: 'category', type: 'category' },
              { id: 'f-desc', name: 'Description', key: 'description', type: 'richtext' },
            ],
            items: [
              {
                id: uid('ci'),
                slug: 'casque-studio-horizon',
                status: 'published',
                values: { name: 'Casque Studio Horizon', price: 249, category: 'Audio', description: 'Casque fermé haute fidélité pour le mixage et la création.' },
                createdAt: now,
                updatedAt: now,
              },
              {
                id: uid('ci'),
                slug: 'clavier-mecanique-k80',
                status: 'published',
                values: { name: 'Clavier Mécanique K80', price: 169, category: 'Périphériques', description: 'Châssis aluminium CNC et switches silencieux.' },
                createdAt: now,
                updatedAt: now,
              },
              {
                id: uid('ci'),
                slug: 'enceinte-nomade-sol',
                status: 'draft',
                values: { name: 'Enceinte Nomade Sol', price: 129, category: 'Audio', description: 'Son 360° et autonomie 20 heures.' },
                createdAt: now,
                updatedAt: now,
              },
            ],
          },
        ],
    variables: isPureBlank
      ? []
      : [
          { id: 'var-cart-count', name: 'panier_nb', type: 'number', initialValue: '0', description: 'Nombre d’articles dans le panier' },
          { id: 'var-theme', name: 'accent_actif', type: 'color', initialValue: '#6366f1', description: 'Couleur d’accent dynamique' },
          { id: 'var-user-connected', name: 'connecte', type: 'boolean', initialValue: 'false', description: 'État simulé de connexion' },
        ],
    menus: isPureBlank
      ? []
      : [
          {
            id: uid('mn'),
            name: 'Navigation principale',
            items: [
              { id: uid('mi'), label: 'Accueil', targetType: 'page', targetValue: homePage.id },
              { id: uid('mi'), label: 'À propos', targetType: 'page', targetValue: pages[1].id },
              { id: uid('mi'), label: 'Services', targetType: 'anchor', targetValue: '#services' },
              { id: uid('mi'), label: 'Contact', targetType: 'anchor', targetValue: '#contact' },
            ],
          },
        ],
    customFiles: isPureBlank
      ? []
      : [
          {
            id: uid('cf'),
            path: 'css/custom.css',
            language: 'css',
            content: `/* Ajoutez vos règles CSS personnalisées ici.\n   Elles sont conservées intactes lors de la synchronisation et de l'export. */\n`,
            isUserEdited: false,
          },
          {
            id: uid('cf'),
            path: 'js/custom.js',
            language: 'javascript',
            content: `// Script personnalisé exécuté après le chargement du site exporté.\nconsole.log('Site généré par Kadra Studio');\n`,
            isUserEdited: false,
          },
        ],
    settings: {
      siteTitle: opts.name?.trim() || (isPureBlank ? 'Mon Site' : 'Aura Studio'),
      siteDescription: isPureBlank ? '' : 'Plateforme web conçue avec Kadra Studio.',
      language: 'fr',
      baseUrl: 'https://exemple.fr',
      robotsTxt: 'User-agent: *\nAllow: /\n',
      redirects: [],
      globalCss: '',
      globalJs: '',
      externalScripts: [],
      externalStyles: [],
      themeMode: template === 'blank-page' ? 'light' : 'dark',
      breakpoints: DEFAULT_BREAKPOINTS.map((b) => ({ ...b })),
      designTokens: DEFAULT_DESIGN_TOKENS.map((t) => ({ ...t })),
      customFonts: [],
      enableSmoothScroll: true,
      enableReducedMotionSupport: true,
      customCursor: 'none',
      publishTarget: { provider: 'zip', branch: 'main' },
      collaborationStub: {
        enabled: false,
        role: 'owner',
        comments: [],
      },
    },
    snapshots: [],
  };
}

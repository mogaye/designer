import type { ElementCategory, ElementType, StudioNode } from '../types/studio';
import { uid } from './utils';

export interface ElementCatalogItem {
  type: ElementType;
  label: string;
  group: 'structure' | 'text' | 'content' | 'images' | 'videos' | 'icons' | 'shapes' | 'buttons' | 'forms' | 'interactive' | 'commerce';
  category: ElementCategory;
  description: string;
  icon: string;
}

export const ELEMENT_CATALOG: ElementCatalogItem[] = [
  // Structurels
  { type: 'section', label: 'Section', group: 'structure', category: 'structure', description: 'Bloc pleine largeur', icon: 'LayoutTemplate' },
  { type: 'container', label: 'Container', group: 'structure', category: 'structure', description: 'Conteneur centré max-width', icon: 'Square' },
  { type: 'flex', label: 'Flexbox', group: 'structure', category: 'structure', description: 'Disposition flexible', icon: 'Columns3' },
  { type: 'grid', label: 'Grille CSS', group: 'structure', category: 'structure', description: 'Grille multi-colonnes', icon: 'Grid2x2' },
  { type: 'columns', label: 'Colonnes (2)', group: 'structure', category: 'structure', description: 'Deux colonnes égales', icon: 'Columns2' },
  { type: 'row', label: 'Ligne', group: 'structure', category: 'structure', description: 'Rangée horizontale', icon: 'Rows3' },
  { type: 'stack', label: 'Stack Vertical', group: 'structure', category: 'structure', description: 'Empilement vertical', icon: 'Layers' },
  { type: 'div', label: 'Div / Bloc', group: 'structure', category: 'structure', description: 'Conteneur générique', icon: 'Box' },
  { type: 'header', label: 'Header', group: 'structure', category: 'structure', description: 'En-tête sémantique', icon: 'PanelTop' },
  { type: 'footer', label: 'Footer', group: 'structure', category: 'structure', description: 'Pied de page sémantique', icon: 'PanelBottom' },
  { type: 'nav', label: 'Navigation', group: 'structure', category: 'structure', description: 'Barre de liens', icon: 'Navigation' },
  { type: 'main', label: 'Main', group: 'structure', category: 'structure', description: 'Zone principale', icon: 'FileBox' },
  { type: 'article', label: 'Article', group: 'structure', category: 'structure', description: 'Contenu autonome', icon: 'Newspaper' },
  { type: 'aside', label: 'Aside', group: 'structure', category: 'structure', description: 'Colonne latérale', icon: 'PanelRight' },
  { type: 'figure', label: 'Figure', group: 'structure', category: 'structure', description: 'Média légendé', icon: 'Frame' },
  { type: 'wrapper', label: 'Wrapper', group: 'structure', category: 'structure', description: 'Enveloppe de mise en page', icon: 'Maximize2' },
  { type: 'freeblock', label: 'Bloc libre (Abs)', group: 'structure', category: 'structure', description: 'Position absolue libre', icon: 'Move' },

  // Textes & Contenu
  { type: 'heading', label: 'Titre H1-H6', group: 'text', category: 'content', description: 'Titre typographique', icon: 'Heading1' },
  { type: 'paragraph', label: 'Paragraphe', group: 'text', category: 'content', description: 'Texte courant', icon: 'AlignLeft' },
  { type: 'text', label: 'Texte simple', group: 'text', category: 'content', description: 'Label inline/bloc', icon: 'Type' },
  { type: 'richtext', label: 'Texte enrichi', group: 'text', category: 'content', description: 'Multi-styles intégré', icon: 'FileText' },
  { type: 'blockquote', label: 'Citation', group: 'text', category: 'content', description: 'Citation mise en valeur', icon: 'Quote' },
  { type: 'unordered-list', label: 'Liste à puces', group: 'text', category: 'content', description: 'Liste non ordonnée', icon: 'List' },
  { type: 'ordered-list', label: 'Liste numérotée', group: 'text', category: 'content', description: 'Liste ordonnée', icon: 'ListOrdered' },
  { type: 'codeblock', label: 'Bloc de code', group: 'text', category: 'content', description: 'Extrait monospace', icon: 'Code2' },
  { type: 'badge', label: 'Badge', group: 'content', category: 'content', description: 'Pastille de statut', icon: 'Award' },
  { type: 'tag', label: 'Étiquette', group: 'content', category: 'content', description: 'Tag compact', icon: 'Tag' },
  { type: 'counter', label: 'Compteur / Stat', group: 'content', category: 'content', description: 'Indicateur chiffré', icon: 'Hash' },
  { type: 'divider', label: 'Séparateur', group: 'content', category: 'content', description: 'Ligne horizontale', icon: 'Minus' },
  { type: 'table', label: 'Tableau', group: 'content', category: 'content', description: 'Données structurées', icon: 'Table' },

  // Boutons & Liens
  { type: 'button', label: 'Bouton primaire', group: 'buttons', category: 'interactive', description: 'Bouton d’action', icon: 'MousePointerClick' },
  { type: 'link', label: 'Lien hypertexte', group: 'buttons', category: 'content', description: 'Lien texte stylisé', icon: 'Link2' },
  { type: 'floating-btn', label: 'Bouton flottant', group: 'buttons', category: 'interactive', description: 'Action fixe à l’écran', icon: 'CircleDot' },
  { type: 'back-to-top', label: 'Retour en haut', group: 'buttons', category: 'interactive', description: 'Remonte la page', icon: 'ArrowUp' },
  { type: 'buy-btn', label: 'Bouton d’achat', group: 'buttons', category: 'commerce', description: 'Action e-commerce', icon: 'ShoppingCart' },

  // Images
  { type: 'image', label: 'Image', group: 'images', category: 'media', description: 'Image responsive', icon: 'Image' },
  { type: 'gallery', label: 'Galerie', group: 'images', category: 'media', description: 'Grille de photos', icon: 'Images' },
  { type: 'carousel', label: 'Carrousel / Slider', group: 'images', category: 'media', description: 'Diaporama d’images', icon: 'GalleryHorizontal' },
  { type: 'masked-image', label: 'Image masquée', group: 'images', category: 'media', description: 'Avec clip-path créatif', icon: 'Shapes' },
  { type: 'overlay-image', label: 'Image + Overlay', group: 'images', category: 'media', description: 'Texte superposé', icon: 'Layers' },

  // Vidéos & Audio
  { type: 'video', label: 'Vidéo', group: 'videos', category: 'media', description: 'Lecteur vidéo HTML5', icon: 'Video' },
  { type: 'bg-video', label: 'Vidéo de fond', group: 'videos', category: 'media', description: 'Arrière-plan animé', icon: 'Film' },
  { type: 'audio', label: 'Audio', group: 'videos', category: 'media', description: 'Lecteur audio', icon: 'Music' },
  { type: 'lottie', label: 'Animation Lottie', group: 'videos', category: 'media', description: 'Conteneur JSON Lottie', icon: 'Sparkles' },

  // Icônes & Formes
  { type: 'icon', label: 'Icône Lucide', group: 'icons', category: 'media', description: 'Icône vectorielle', icon: 'Star' },
  { type: 'shape', label: 'Forme vectorielle', group: 'shapes', category: 'vector', description: 'Rectangle/Cercle/Étoile SVG', icon: 'Hexagon' },
  { type: 'svg', label: 'Illustration SVG', group: 'shapes', category: 'vector', description: 'SVG personnalisé éditable', icon: 'PenTool' },

  // Interactifs
  { type: 'accordion', label: 'Accordéon / FAQ', group: 'interactive', category: 'interactive', description: 'Panneaux dépliables', icon: 'ChevronDown' },
  { type: 'tabs', label: 'Onglets', group: 'interactive', category: 'interactive', description: 'Navigation par onglets', icon: 'FolderKanban' },
  { type: 'dropdown', label: 'Menu déroulant', group: 'interactive', category: 'interactive', description: 'Liste déroulante', icon: 'ListFilter' },
  { type: 'modal', label: 'Modal / Popup', group: 'interactive', category: 'interactive', description: 'Fenêtre superposée', icon: 'AppWindow' },
  { type: 'tooltip', label: 'Tooltip', group: 'interactive', category: 'interactive', description: 'Info-bulle au survol', icon: 'MessageSquare' },
  { type: 'progress', label: 'Barre de progression', group: 'interactive', category: 'interactive', description: 'Jauge de pourcentage', icon: 'SlidersHorizontal' },
  { type: 'search', label: 'Barre de recherche', group: 'interactive', category: 'interactive', description: 'Champ recherche', icon: 'Search' },
  { type: 'hamburger', label: 'Menu hamburger', group: 'interactive', category: 'interactive', description: 'Bouton menu mobile', icon: 'Menu' },
  { type: 'notification', label: 'Notification / Alerte', group: 'interactive', category: 'interactive', description: 'Bandeau d’information', icon: 'Bell' },
  { type: 'countdown', label: 'Compte à rebours', group: 'interactive', category: 'interactive', description: 'Minuteur temps réel', icon: 'Timer' },
  { type: 'login-box', label: 'Zone de connexion', group: 'interactive', category: 'interactive', description: 'Module auth (UI)', icon: 'LogIn' },

  // Commerce
  { type: 'product-card', label: 'Carte produit', group: 'commerce', category: 'commerce', description: 'Fiche compacte + prix', icon: 'ShoppingBag' },
  { type: 'price', label: 'Prix', group: 'commerce', category: 'commerce', description: 'Tarif mis en valeur', icon: 'Euro' },
  { type: 'sale-price', label: 'Prix promo', group: 'commerce', category: 'commerce', description: 'Prix barré + remise', icon: 'Percent' },
  { type: 'reviews', label: 'Avis clients', group: 'commerce', category: 'commerce', description: 'Étoiles + témoignage', icon: 'MessageCircle' },
  { type: 'cart', label: 'Résumé panier', group: 'commerce', category: 'commerce', description: 'Bloc panier visuel', icon: 'ShoppingCart' },
  { type: 'quantity', label: 'Quantité', group: 'commerce', category: 'commerce', description: 'Sélecteur - / +', icon: 'PlusSquare' },
  { type: 'variants', label: 'Variantes', group: 'commerce', category: 'commerce', description: 'Choix taille/couleur', icon: 'Palette' },

  // Formulaires
  { type: 'contact-form', label: 'Formulaire contact', group: 'forms', category: 'form', description: 'Complet avec validation', icon: 'Mail' },
  { type: 'signup-form', label: 'Inscription', group: 'forms', category: 'form', description: 'Formulaire newsletter/compte', icon: 'UserPlus' },
  { type: 'form', label: 'Formulaire vide', group: 'forms', category: 'form', description: 'Conteneur form libre', icon: 'ClipboardList' },
  { type: 'input', label: 'Champ texte', group: 'forms', category: 'form', description: 'Input texte', icon: 'TextCursorInput' },
  { type: 'email-input', label: 'Email', group: 'forms', category: 'form', description: 'Champ email validé', icon: 'AtSign' },
  { type: 'password-input', label: 'Mot de passe', group: 'forms', category: 'form', description: 'Champ masqué', icon: 'KeyRound' },
  { type: 'tel-input', label: 'Téléphone', group: 'forms', category: 'form', description: 'Numéro de téléphone', icon: 'Phone' },
  { type: 'number-input', label: 'Nombre', group: 'forms', category: 'form', description: 'Entrée numérique', icon: 'Binary' },
  { type: 'date-input', label: 'Date', group: 'forms', category: 'form', description: 'Sélecteur de date', icon: 'Calendar' },
  { type: 'select', label: 'Sélecteur', group: 'forms', category: 'form', description: 'Liste déroulante form', icon: 'ChevronDownSquare' },
  { type: 'checkbox', label: 'Case à cocher', group: 'forms', category: 'form', description: 'Checkbox avec label', icon: 'CheckSquare' },
  { type: 'radio', label: 'Bouton radio', group: 'forms', category: 'form', description: 'Choix exclusif', icon: 'Circle' },
  { type: 'textarea', label: 'Zone de texte', group: 'forms', category: 'form', description: 'Champ multiligne', icon: 'AlignJustify' },
  { type: 'file-upload', label: 'Upload fichier', group: 'forms', category: 'form', description: 'Dépôt de fichier', icon: 'Upload' },
  { type: 'submit-btn', label: 'Bouton envoyer', group: 'forms', category: 'form', description: 'Submit formulaire', icon: 'Send' },
];

export const DEFAULT_PLACEHOLDER_IMG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e1b4b"/><stop offset="50%" stop-color="#312e81"/><stop offset="100%" stop-color="#0e7490"/></linearGradient></defs><rect width="800" height="520" fill="url(#g)"/><circle cx="620" cy="140" r="140" fill="#818cf8" opacity="0.22"/><circle cx="190" cy="400" r="180" fill="#22d3ee" opacity="0.18"/><path d="M120 380 L280 230 L420 350 L540 200 L690 380 Z" fill="rgba(255,255,255,0.14)"/><circle cx="240" cy="160" r="32" fill="rgba(255,255,255,0.28)"/><text x="400" y="455" font-family="system-ui,sans-serif" font-size="22" font-weight="600" fill="rgba(255,255,255,0.75)" text-anchor="middle">Image Studio</text></svg>`);

export function createNode(type: ElementType, parentId: string | null, overrides?: Partial<StudioNode>): StudioNode {
  const id = overrides?.id || uid('n');
  const meta = ELEMENT_CATALOG.find((c) => c.type === type);
  const base: StudioNode = {
    id,
    name: overrides?.name || meta?.label || type,
    type,
    category: meta?.category || 'structure',
    parentId,
    childrenIds: [],
    locked: false,
    hidden: false,
    styles: {
      boxSizing: 'border-box',
    },
    responsiveStyles: {},
    responsiveHidden: {},
    stateStyles: {},
    content: {},
    accessibility: {},
    animations: [],
  };

  switch (type) {
    case 'section':
      base.styles = {
        width: '100%',
        paddingTop: '80px',
        paddingBottom: '80px',
        paddingLeft: '32px',
        paddingRight: '32px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '24px',
        position: 'relative',
      };
      base.content.tag = 'section';
      break;
    case 'container':
      base.styles = {
        width: '100%',
        maxWidth: '1200px',
        marginLeft: 'auto',
        marginRight: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
      };
      break;
    case 'flex':
    case 'row':
      base.styles = {
        width: '100%',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-start',
        gap: '16px',
        paddingTop: '16px',
        paddingBottom: '16px',
        paddingLeft: '16px',
        paddingRight: '16px',
        flexWrap: 'wrap',
        minHeight: '64px',
      };
      break;
    case 'stack':
      base.styles = {
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        paddingTop: '16px',
        paddingBottom: '16px',
        paddingLeft: '16px',
        paddingRight: '16px',
        minHeight: '64px',
      };
      break;
    case 'grid':
      base.styles = {
        width: '100%',
        display: 'grid',
        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
        gap: '20px',
        paddingTop: '12px',
        paddingBottom: '12px',
        minHeight: '90px',
      };
      base.responsiveStyles = {
        tablet: { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
        mobile: { gridTemplateColumns: '1fr' },
      };
      break;
    case 'columns':
      base.styles = {
        width: '100%',
        display: 'grid',
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        gap: '24px',
        minHeight: '90px',
      };
      base.responsiveStyles = {
        mobile: { gridTemplateColumns: '1fr' },
      };
      break;
    case 'div':
    case 'wrapper':
    case 'article':
    case 'aside':
    case 'main':
    case 'figure':
      base.styles = {
        width: '100%',
        paddingTop: '20px',
        paddingBottom: '20px',
        paddingLeft: '20px',
        paddingRight: '20px',
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: '14px',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'rgba(148,163,184,0.16)',
        minHeight: '64px',
      };
      base.content.tag = type === 'wrapper' ? 'div' : type;
      break;
    case 'freeblock':
      base.styles = {
        position: 'absolute',
        top: '80px',
        left: '80px',
        width: '220px',
        height: '120px',
        paddingTop: '16px',
        paddingBottom: '16px',
        paddingLeft: '16px',
        paddingRight: '16px',
        backgroundColor: 'rgba(99,102,241,0.18)',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'rgba(129,140,248,0.45)',
        borderRadius: '16px',
        zIndex: 10,
      };
      break;
    case 'header':
      base.styles = {
        width: '100%',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: '18px',
        paddingBottom: '18px',
        paddingLeft: '32px',
        paddingRight: '32px',
        borderBottomWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'rgba(148,163,184,0.14)',
        backgroundColor: 'rgba(9,11,18,0.75)',
        backdropFilter: 'blur(14px)',
      };
      base.content.tag = 'header';
      break;
    case 'footer':
      base.styles = {
        width: '100%',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: '40px',
        paddingBottom: '40px',
        paddingLeft: '32px',
        paddingRight: '32px',
        borderTopWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'rgba(148,163,184,0.14)',
      };
      base.content.tag = 'footer';
      break;
    case 'nav':
      base.styles = {
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: '24px',
      };
      base.content.tag = 'nav';
      break;
    case 'heading':
      base.content.tag = 'h2';
      base.content.text = 'Un titre qui capte immédiatement l’attention';
      base.styles = {
        fontSize: '42px',
        fontWeight: '700',
        lineHeight: '1.12',
        letterSpacing: '-0.03em',
        color: '#f8fafc',
        marginTop: '0px',
        marginBottom: '0px',
      };
      break;
    case 'paragraph':
      base.content.tag = 'p';
      base.content.text = 'Construisez des interfaces web raffinées, réactives et animées visuellement, sans aucune ligne de code obligatoire. Chaque détail reste éditable et exportable.';
      base.styles = {
        fontSize: '16px',
        fontWeight: '400',
        lineHeight: '1.65',
        color: '#94a3b8',
        maxWidth: '640px',
        marginTop: '0px',
        marginBottom: '0px',
      };
      break;
    case 'text':
      base.content.tag = 'span';
      base.content.text = 'Texte éditable';
      base.styles = {
        fontSize: '14px',
        color: '#e2e8f0',
      };
      break;
    case 'richtext':
      base.content.tag = 'div';
      base.content.html = '<p>Un paragraphe <strong>riche en styles</strong> avec du texte <em>italique</em> et une <span style="color:#818cf8;font-weight:600">mise en valeur chromatique</span>.</p>';
      base.styles = {
        fontSize: '16px',
        lineHeight: '1.7',
        color: '#cbd5e1',
      };
      break;
    case 'blockquote':
      base.content.tag = 'blockquote';
      base.content.text = '« Le design n’est pas seulement ce à quoi ça ressemble. Le design, c’est la façon dont ça fonctionne. »';
      base.styles = {
        fontSize: '20px',
        fontStyle: 'italic',
        lineHeight: '1.5',
        color: '#e2e8f0',
        paddingLeft: '20px',
        borderLeftWidth: '3px',
        borderStyle: 'solid',
        borderColor: '#6366f1',
        marginTop: '0px',
        marginBottom: '0px',
      };
      break;
    case 'unordered-list':
    case 'ordered-list':
      base.content.items = [
        { id: uid('li'), title: 'Premier élément clé de votre offre', body: '' },
        { id: uid('li'), title: 'Deuxième avantage concret et mesurable', body: '' },
        { id: uid('li'), title: 'Troisième garantie rassurante', body: '' },
      ];
      base.styles = {
        fontSize: '15px',
        lineHeight: '1.8',
        color: '#cbd5e1',
        paddingLeft: '22px',
      };
      break;
    case 'codeblock':
      base.content.text = `function bonjourStudio() {\n  return "Export propre HTML / CSS / JS";\n}`;
      base.content.codeLanguage = 'javascript';
      base.styles = {
        fontFamily: 'JetBrains Mono, ui-monospace, monospace',
        fontSize: '13px',
        lineHeight: '1.6',
        color: '#a5b4fc',
        backgroundColor: '#0b0e16',
        paddingTop: '18px',
        paddingBottom: '18px',
        paddingLeft: '20px',
        paddingRight: '20px',
        borderRadius: '12px',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'rgba(148,163,184,0.18)',
        width: '100%',
      };
      break;
    case 'link':
      base.content.tag = 'a';
      base.content.text = 'Découvrir →';
      base.content.href = '#';
      base.styles = {
        color: '#818cf8',
        fontSize: '14px',
        fontWeight: '500',
        textDecoration: 'none',
        cursor: 'pointer',
      };
      break;
    case 'button':
    case 'buy-btn':
    case 'submit-btn':
      base.content.tag = 'button';
      base.content.text = type === 'buy-btn' ? 'Acheter maintenant' : type === 'submit-btn' ? 'Envoyer le message' : 'Commencer gratuitement';
      base.styles = {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        paddingTop: '12px',
        paddingBottom: '12px',
        paddingLeft: '24px',
        paddingRight: '24px',
        backgroundImage: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
        color: '#ffffff',
        fontSize: '14px',
        fontWeight: '600',
        borderRadius: '10px',
        borderWidth: '0px',
        cursor: 'pointer',
        boxShadow: '0 10px 28px -8px rgba(99,102,241,0.55)',
      };
      base.stateStyles = {
        hover: {
          transform: 'translateY(-2px)',
          boxShadow: '0 14px 32px -6px rgba(99,102,241,0.7)',
        },
        active: { transform: 'scale(0.97)' },
      };
      break;
    case 'floating-btn':
      base.content.text = '+ Action';
      base.styles = {
        position: 'fixed',
        bottom: '28px',
        right: '28px',
        paddingTop: '14px',
        paddingBottom: '14px',
        paddingLeft: '22px',
        paddingRight: '22px',
        borderRadius: '9999px',
        backgroundColor: '#6366f1',
        color: '#ffffff',
        fontWeight: '600',
        boxShadow: '0 12px 32px rgba(99,102,241,0.5)',
        zIndex: 50,
        cursor: 'pointer',
      };
      break;
    case 'back-to-top':
      base.content.text = '↑ Haut';
      base.styles = {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: '10px',
        paddingBottom: '10px',
        paddingLeft: '16px',
        paddingRight: '16px',
        borderRadius: '9999px',
        backgroundColor: 'rgba(255,255,255,0.08)',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'rgba(255,255,255,0.16)',
        color: '#f8fafc',
        fontSize: '13px',
        cursor: 'pointer',
      };
      break;
    case 'badge':
    case 'tag':
      base.content.text = type === 'badge' ? 'Nouveau • v2.0' : 'Design';
      base.styles = {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        paddingTop: '5px',
        paddingBottom: '5px',
        paddingLeft: '12px',
        paddingRight: '12px',
        borderRadius: '9999px',
        fontSize: '12px',
        fontWeight: '600',
        color: '#a5b4fc',
        backgroundColor: 'rgba(99,102,241,0.14)',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'rgba(129,140,248,0.32)',
      };
      break;
    case 'counter':
      base.content.text = '98.4%';
      base.content.badgeText = 'Satisfaction client';
      base.styles = {
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        paddingTop: '20px',
        paddingBottom: '20px',
        paddingLeft: '24px',
        paddingRight: '24px',
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: '16px',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'rgba(148,163,184,0.15)',
      };
      break;
    case 'divider':
      base.styles = {
        width: '100%',
        height: '1px',
        backgroundColor: 'rgba(148,163,184,0.22)',
        marginTop: '12px',
        marginBottom: '12px',
      };
      break;
    case 'image':
    case 'masked-image':
    case 'overlay-image':
      base.content.src = DEFAULT_PLACEHOLDER_IMG;
      base.content.text = type === 'overlay-image' ? 'Visuel avec superposition élégante' : '';
      base.accessibility.alt = 'Illustration visuelle du projet';
      base.styles = {
        width: '100%',
        height: '320px',
        objectFit: 'cover',
        borderRadius: '16px',
        overflow: 'hidden',
        ...(type === 'masked-image' ? { clipPath: 'polygon(0 0, 100% 0, 100% 84%, 0 100%)' } : {}),
      };
      break;
    case 'gallery':
      base.content.items = [
        { id: uid('g'), title: 'Projet 01', body: 'Direction artistique', image: DEFAULT_PLACEHOLDER_IMG },
        { id: uid('g'), title: 'Projet 02', body: 'Motion Design', image: DEFAULT_PLACEHOLDER_IMG },
        { id: uid('g'), title: 'Projet 03', body: 'Design System', image: DEFAULT_PLACEHOLDER_IMG },
      ];
      base.styles = { width: '100%', display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '16px' };
      break;
    case 'carousel':
    case 'slider':
      base.content.items = [
        { id: uid('sl'), title: 'Scène immersive 01', body: 'Transitions fluides et typographie éditoriale', image: DEFAULT_PLACEHOLDER_IMG },
        { id: uid('sl'), title: 'Scène immersive 02', body: 'Système responsive natif multi-écrans', image: DEFAULT_PLACEHOLDER_IMG },
      ];
      base.styles = { width: '100%', borderRadius: '18px', overflow: 'hidden', position: 'relative', minHeight: '280px' };
      break;
    case 'video':
    case 'bg-video':
      base.content.poster = DEFAULT_PLACEHOLDER_IMG;
      base.content.controls = type === 'video';
      base.content.autoplay = type === 'bg-video';
      base.content.loop = type === 'bg-video';
      base.content.muted = type === 'bg-video';
      base.styles = { width: '100%', height: '320px', borderRadius: '16px', overflow: 'hidden', backgroundColor: '#000000' };
      break;
    case 'audio':
      base.content.text = 'Épisode 01 — Design & Motion';
      base.content.controls = true;
      base.styles = {
        width: '100%',
        paddingTop: '16px',
        paddingBottom: '16px',
        paddingLeft: '20px',
        paddingRight: '20px',
        backgroundColor: 'rgba(255,255,255,0.04)',
        borderRadius: '14px',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'rgba(148,163,184,0.18)',
      };
      break;
    case 'lottie':
      base.content.text = 'Emplacement Lottie JSON (importer un fichier .json dans Médias)';
      base.styles = {
        width: '100%',
        height: '220px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '16px',
        borderWidth: '1px',
        borderStyle: 'dashed',
        borderColor: 'rgba(129,140,248,0.45)',
        backgroundColor: 'rgba(99,102,241,0.08)',
        color: '#a5b4fc',
      };
      break;
    case 'icon':
      base.content.iconName = 'Sparkles';
      base.styles = {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '44px',
        height: '44px',
        borderRadius: '12px',
        backgroundColor: 'rgba(99,102,241,0.15)',
        color: '#818cf8',
      };
      break;
    case 'shape':
    case 'svg':
      base.styles = {
        width: '160px',
        height: '160px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
      };
      base.content.vector = {
        kind: 'star',
        viewBox: '0 0 120 120',
        paths: [
          {
            id: uid('p'),
            d: 'M60 8 L74 44 L112 46 L82 70 L92 108 L60 87 L28 108 L38 70 L8 46 L46 44 Z',
            fill: '#6366f1',
            stroke: '#22d3ee',
            strokeWidth: 2,
          },
        ],
      };
      break;
    case 'accordion':
      base.content.items = [
        { id: uid('a'), title: 'Puis-je exporter le site en HTML/CSS/JS ?', body: 'Oui, un export ZIP complet prêt pour l’hébergement est généré instantanément sans dépendance IA.' },
        { id: uid('a'), title: 'Les animations fonctionnent-elles après export ?', body: 'Absolument : les keyframes CSS et le runtime scroll/souris léger sont embarqués dans le projet.' },
        { id: uid('a'), title: 'Le design s’adapte-t-il au mobile ?', body: 'Chaque élément dispose de réglages indépendants par breakpoint avec héritage propre.' },
      ];
      base.styles = { width: '100%', display: 'flex', flexDirection: 'column', gap: '10px' };
      break;
    case 'tabs':
      base.content.items = [
        { id: uid('t'), title: 'Design', body: 'Éditeur visuel précis : Flexbox, Grid, couleurs OKLCH, bordures, ombres, filtres et typographie.' },
        { id: uid('t'), title: 'Animation', body: 'Timeline multi-pistes, keyframes, courbes Bézier, apparitions, disparitions et effets au scroll.' },
        { id: uid('t'), title: 'Code', body: 'Éditeur Monaco complet avec synchronisation et export HTML, Tailwind, React, Vue ou Next.js.' },
      ];
      base.styles = { width: '100%' };
      break;
    case 'table':
      base.content.tableHeaders = ['Offre', 'Pages', 'Animations', 'Export'];
      base.content.tableRows = [
        ['Essentiel', '5 pages', 'Complètes', 'HTML / CSS'],
        ['Studio Pro', 'Illimitées', 'Timeline + Scroll', 'ZIP + React / Vue'],
        ['Équipe', 'Illimitées', 'Toutes + Séquences', 'Multi-formats'],
      ];
      base.styles = { width: '100%', borderRadius: '12px', overflow: 'hidden', borderWidth: '1px', borderStyle: 'solid', borderColor: 'rgba(148,163,184,0.2)' };
      break;
    case 'progress':
      base.content.text = 'Avancement du projet';
      base.content.progressValue = 72;
      base.styles = { width: '100%' };
      break;
    case 'countdown':
      base.content.countdownTarget = new Date(Date.now() + 12 * 86400000).toISOString();
      base.content.text = 'Lancement officiel dans';
      base.styles = {
        display: 'inline-flex',
        flexDirection: 'column',
        gap: '6px',
        paddingTop: '16px',
        paddingBottom: '16px',
        paddingLeft: '24px',
        paddingRight: '24px',
        borderRadius: '14px',
        backgroundColor: 'rgba(99,102,241,0.12)',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'rgba(129,140,248,0.3)',
        color: '#f8fafc',
      };
      break;
    case 'notification':
      base.content.text = 'Information importante : vos modifications sont sauvegardées localement.';
      base.styles = {
        width: '100%',
        paddingTop: '12px',
        paddingBottom: '12px',
        paddingLeft: '16px',
        paddingRight: '16px',
        borderRadius: '10px',
        backgroundColor: 'rgba(34,211,238,0.12)',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'rgba(34,211,238,0.35)',
        color: '#67e8f9',
        fontSize: '13px',
      };
      break;
    case 'modal':
      base.content.text = 'Fenêtre Modale';
      base.content.html = 'Contenu interactif de la popup. Associez une interaction « Ouvrir modal » depuis un bouton.';
      base.content.isOpen = true;
      base.styles = {
        width: '100%',
        maxWidth: '460px',
        paddingTop: '28px',
        paddingBottom: '28px',
        paddingLeft: '28px',
        paddingRight: '28px',
        borderRadius: '18px',
        backgroundColor: '#131722',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'rgba(148,163,184,0.22)',
        boxShadow: '0 24px 60px rgba(0,0,0,0.55)',
      };
      break;
    case 'dropdown':
      base.content.text = 'Choisir une option';
      base.content.options = ['Design Web', 'Motion Design', 'Développement', 'E-commerce'];
      base.styles = { minWidth: '200px' };
      break;
    case 'tooltip':
      base.content.text = 'Survolez moi';
      base.content.badgeText = 'Info-bulle détaillée au survol';
      base.styles = { display: 'inline-block', position: 'relative' };
      break;
    case 'search':
      base.content.placeholder = 'Rechercher un article, un produit...';
      base.styles = { width: '100%', maxWidth: '420px' };
      break;
    case 'hamburger':
      base.accessibility.ariaLabel = 'Ouvrir le menu';
      base.styles = {
        width: '40px',
        height: '40px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '10px',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'rgba(148,163,184,0.25)',
        color: '#f8fafc',
        cursor: 'pointer',
      };
      break;
    case 'product-card':
      base.content.text = 'Casque Studio Horizon';
      base.content.badgeText = 'Audio Pro';
      base.content.price = '249 €';
      base.content.salePrice = '299 €';
      base.content.rating = 4.9;
      base.content.src = DEFAULT_PLACEHOLDER_IMG;
      base.styles = {
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        paddingTop: '16px',
        paddingBottom: '20px',
        paddingLeft: '16px',
        paddingRight: '16px',
        backgroundColor: '#131722',
        borderRadius: '18px',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'rgba(148,163,184,0.16)',
        width: '100%',
      };
      break;
    case 'price':
      base.content.text = '89 € / mois';
      base.styles = { fontSize: '36px', fontWeight: '800', color: '#f8fafc', letterSpacing: '-0.03em' };
      break;
    case 'sale-price':
      base.content.price = '149 €';
      base.content.salePrice = '199 €';
      base.styles = { display: 'inline-flex', alignItems: 'baseline', gap: '10px' };
      break;
    case 'reviews':
      base.content.text = '« Un gain de temps incroyable. Nos pages animées sont livrées en quelques heures avec un code irréprochable. »';
      base.content.badgeText = 'Camille Laurent — Directrice Artistique';
      base.content.rating = 5;
      base.styles = {
        paddingTop: '24px',
        paddingBottom: '24px',
        paddingLeft: '24px',
        paddingRight: '24px',
        borderRadius: '16px',
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'rgba(148,163,184,0.14)',
        width: '100%',
      };
      break;
    case 'cart':
      base.content.text = 'Votre panier (2 articles)';
      base.content.price = '178 €';
      base.styles = {
        width: '100%',
        maxWidth: '360px',
        paddingTop: '20px',
        paddingBottom: '20px',
        paddingLeft: '20px',
        paddingRight: '20px',
        borderRadius: '16px',
        backgroundColor: '#131722',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'rgba(148,163,184,0.18)',
      };
      break;
    case 'quantity':
      base.content.value = '1';
      base.styles = { display: 'inline-flex', alignItems: 'center', gap: '8px' };
      break;
    case 'variants':
      base.content.options = ['Noir Mat', 'Indigo', 'Argent'];
      base.content.value = 'Indigo';
      base.styles = { display: 'flex', gap: '8px', flexWrap: 'wrap' };
      break;
    case 'contact-form':
    case 'signup-form':
    case 'login-box':
    case 'form':
      base.content.text = type === 'signup-form' ? 'Rejoindre la newsletter' : type === 'login-box' ? 'Connexion à votre espace' : 'Envoyez-nous un message';
      base.content.formSuccessMsg = 'Merci ! Votre message a bien été validé.';
      base.content.formErrorMsg = 'Veuillez compléter tous les champs obligatoires.';
      base.content.formIsBackendRequired = true;
      base.styles = {
        width: '100%',
        maxWidth: '520px',
        paddingTop: '28px',
        paddingBottom: '28px',
        paddingLeft: '28px',
        paddingRight: '28px',
        borderRadius: '18px',
        backgroundColor: '#131722',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'rgba(148,163,184,0.18)',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      };
      break;
    case 'input':
    case 'email-input':
    case 'password-input':
    case 'tel-input':
    case 'number-input':
    case 'date-input':
    case 'textarea':
    case 'select':
    case 'file-upload':
      base.content.text =
        type === 'email-input' ? 'Adresse email' :
        type === 'password-input' ? 'Mot de passe' :
        type === 'tel-input' ? 'Téléphone' :
        type === 'number-input' ? 'Quantité' :
        type === 'date-input' ? 'Date souhaitée' :
        type === 'textarea' ? 'Message' :
        type === 'select' ? 'Catégorie' :
        type === 'file-upload' ? 'Pièce jointe' : 'Nom complet';
      base.content.placeholder =
        type === 'email-input' ? 'vous@entreprise.fr' :
        type === 'password-input' ? '••••••••' :
        type === 'tel-input' ? '+33 6 00 00 00 00' :
        type === 'textarea' ? 'Décrivez votre besoin...' : 'Saisissez votre texte';
      base.content.inputName = type.replace('-input', '');
      base.content.options = type === 'select' ? ['Option A', 'Option B', 'Option C'] : undefined;
      base.styles = { width: '100%' };
      break;
    case 'checkbox':
    case 'radio':
      base.content.text = type === 'checkbox' ? 'J’accepte la politique de confidentialité' : 'Option sélectionnable';
      base.styles = { display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#cbd5e1', fontSize: '14px' };
      break;
    default:
      break;
  }

  if (overrides) {
    return {
      ...base,
      ...overrides,
      styles: { ...base.styles, ...(overrides.styles || {}) },
      responsiveStyles: { ...base.responsiveStyles, ...(overrides.responsiveStyles || {}) },
      stateStyles: { ...base.stateStyles, ...(overrides.stateStyles || {}) },
      content: { ...base.content, ...(overrides.content || {}) },
      accessibility: { ...base.accessibility, ...(overrides.accessibility || {}) },
    };
  }
  return base;
}

import type { StudioNode } from '../types/studio';
import { createNode, DEFAULT_PLACEHOLDER_IMG } from './elementFactory';
import { uid } from './utils';

export interface SectionTemplateDef {
  id: string;
  name: string;
  category: 'Présentation' | 'Commercial' | 'Contenu' | 'Navigation';
  description: string;
  build: (parentId: string) => { rootId: string; nodes: Record<string, StudioNode> };
}

function attach(nodes: Record<string, StudioNode>, parent: StudioNode, child: StudioNode): StudioNode {
  child.parentId = parent.id;
  parent.childrenIds.push(child.id);
  nodes[child.id] = child;
  return child;
}

export const SECTION_TEMPLATES: SectionTemplateDef[] = [
  {
    id: 'header-glass',
    name: 'Header Moderne Glass',
    category: 'Navigation',
    description: 'Barre de navigation épurée avec logo, liens et bouton CTA',
    build(parentId) {
      const nodes: Record<string, StudioNode> = {};
      const header = createNode('header', parentId, {
        name: 'Header Principal',
        styles: {
          width: '100%',
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: '18px',
          paddingBottom: '18px',
          paddingLeft: '40px',
          paddingRight: '40px',
          backgroundColor: 'rgba(9,11,18,0.82)',
          backdropFilter: 'blur(16px)',
          borderBottomWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'rgba(148,163,184,0.14)',
          position: 'sticky',
          top: '0px',
          zIndex: 40,
        },
      });
      nodes[header.id] = header;

      const brand = attach(nodes, header, createNode('text', header.id, {
        name: 'Logo',
        content: { tag: 'a', text: '◆ AURA STUDIO', href: '#' },
        styles: { fontSize: '16px', fontWeight: '800', letterSpacing: '0.08em', color: '#f8fafc', textDecoration: 'none' },
      }));
      void brand;

      const nav = attach(nodes, header, createNode('nav', header.id, {
        name: 'Menu Navigation',
        styles: { display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '28px' },
        responsiveHidden: { mobile: true },
      }));
      ['Services', 'Réalisations', 'Tarifs', 'FAQ'].forEach((label) => {
        attach(nodes, nav, createNode('link', nav.id, {
          name: `Lien ${label}`,
          content: { tag: 'a', text: label, href: `#${label.toLowerCase()}` },
          styles: { color: '#94a3b8', fontSize: '14px', fontWeight: '500', textDecoration: 'none' },
          stateStyles: { hover: { color: '#f8fafc' } },
        }));
      });

      attach(nodes, header, createNode('button', header.id, {
        name: 'CTA Header',
        content: { tag: 'button', text: 'Démarrer un projet' },
        styles: {
          paddingTop: '10px',
          paddingBottom: '10px',
          paddingLeft: '18px',
          paddingRight: '18px',
          fontSize: '13px',
          borderRadius: '10px',
        },
      }));
      return { rootId: header.id, nodes };
    },
  },
  {
    id: 'hero-centered',
    name: 'Hero Typographique & Glow',
    category: 'Présentation',
    description: 'Grand titre centré avec halo radial, sous-titre et double CTA',
    build(parentId) {
      const nodes: Record<string, StudioNode> = {};
      const section = createNode('section', parentId, {
        name: 'Section Hero',
        styles: {
          width: '100%',
          paddingTop: '110px',
          paddingBottom: '110px',
          paddingLeft: '32px',
          paddingRight: '32px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: '24px',
          backgroundImage: 'radial-gradient(ellipse 65% 50% at 50% 0%, rgba(99,102,241,0.28), transparent 70%)',
        },
      });
      nodes[section.id] = section;

      attach(nodes, section, createNode('badge', section.id, {
        name: 'Badge Hero',
        content: { text: '✦ Studio Design & Motion • Édition 2026' },
        animations: [{
          id: uid('an'), name: 'Fade In Badge', category: 'entrance', presetId: 'fade-in',
          trigger: 'onLoad', duration: 600, delay: 50, iterations: 1, direction: 'normal',
          fillMode: 'both', easing: 'cubic-bezier(0.22,1,0.36,1)', speed: 1, enabled: true, priority: 1,
        }],
      }));

      attach(nodes, section, createNode('heading', section.id, {
        name: 'Titre Principal H1',
        content: { tag: 'h1', text: 'Façonnez des sites web d’exception sans écrire une ligne de code' },
        styles: {
          fontSize: '60px',
          fontWeight: '800',
          lineHeight: '1.06',
          letterSpacing: '-0.04em',
          maxWidth: '900px',
          backgroundImage: 'linear-gradient(135deg, #ffffff 0%, #c7d2fe 55%, #67e8f9 100%)',
          backgroundClip: 'text',
          webkitTextFillColor: 'transparent',
          color: '#f8fafc',
        },
        responsiveStyles: {
          tablet: { fontSize: '44px' },
          mobile: { fontSize: '34px' },
        },
        animations: [{
          id: uid('an'), name: 'Slide Up H1', category: 'entrance', presetId: 'slide-up',
          trigger: 'onLoad', duration: 800, delay: 140, iterations: 1, direction: 'normal',
          fillMode: 'both', easing: 'cubic-bezier(0.22,1,0.36,1)', speed: 1, distance: 32, enabled: true, priority: 2,
        }],
      }));

      attach(nodes, section, createNode('paragraph', section.id, {
        name: 'Sous-titre Hero',
        content: { tag: 'p', text: 'Un environnement unifié réunissant mise en page visuelle, animations multi-pistes, interactions logiques, CMS intégré et export ZIP prêt pour la production.' },
        styles: { fontSize: '18px', lineHeight: '1.65', color: '#94a3b8', maxWidth: '660px', textAlign: 'center' },
        responsiveStyles: { mobile: { fontSize: '15px' } },
        animations: [{
          id: uid('an'), name: 'Fade Up Sous-titre', category: 'entrance', presetId: 'slide-up',
          trigger: 'onLoad', duration: 800, delay: 260, iterations: 1, direction: 'normal',
          fillMode: 'both', easing: 'cubic-bezier(0.22,1,0.36,1)', speed: 1, distance: 20, enabled: true, priority: 1,
        }],
      }));

      const ctaRow = attach(nodes, section, createNode('flex', section.id, {
        name: 'Boutons Hero',
        styles: {
          display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
          gap: '14px', width: 'auto', paddingTop: '8px', paddingBottom: '0px', paddingLeft: '0px', paddingRight: '0px', minHeight: 'auto',
        },
      }));
      attach(nodes, ctaRow, createNode('button', ctaRow.id, {
        name: 'CTA Primaire',
        content: { tag: 'button', text: 'Explorer nos services →' },
        animations: [{
          id: uid('an'), name: 'Hover Lift', category: 'hover', presetId: 'hover-lift',
          trigger: 'onHover', duration: 240, delay: 0, iterations: 1, direction: 'normal',
          fillMode: 'both', easing: 'cubic-bezier(0.22,1,0.36,1)', speed: 1, enabled: true, priority: 1,
        }],
      }));
      attach(nodes, ctaRow, createNode('button', ctaRow.id, {
        name: 'CTA Secondaire',
        content: { tag: 'button', text: 'Voir la démo' },
        styles: {
          backgroundImage: 'none',
          backgroundColor: 'rgba(255,255,255,0.06)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'rgba(148,163,184,0.25)',
          color: '#e2e8f0',
          boxShadow: 'none',
        },
      }));

      return { rootId: section.id, nodes };
    },
  },
  {
    id: 'services-grid',
    name: 'Grille de Services (3 colonnes)',
    category: 'Commercial',
    description: 'Trois cartes élégantes avec icônes, titres et descriptions',
    build(parentId) {
      const nodes: Record<string, StudioNode> = {};
      const section = createNode('section', parentId, {
        name: 'Section Services',
        accessibility: { htmlId: 'services' },
        styles: { width: '100%', paddingTop: '80px', paddingBottom: '80px', paddingLeft: '32px', paddingRight: '32px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '40px' },
      });
      nodes[section.id] = section;
      const container = attach(nodes, section, createNode('container', section.id, { name: 'Container Services', styles: { gap: '36px' } }));
      attach(nodes, container, createNode('heading', container.id, {
        name: 'Titre Services',
        content: { tag: 'h2', text: 'Tout ce dont vous avez besoin pour créer plus vite' },
        styles: { fontSize: '36px', fontWeight: '700', textAlign: 'center', letterSpacing: '-0.03em' },
      }));
      const grid = attach(nodes, container, createNode('grid', container.id, {
        name: 'Grille 3 Services',
        styles: { gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '20px' },
        responsiveStyles: { tablet: { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }, mobile: { gridTemplateColumns: '1fr' } },
      }));

      const items = [
        { icon: 'Palette', title: 'Direction Artistique', body: 'Couleurs OKLCH, typographie avancée, ombres multiples, masques clip-path et grilles CSS précises.' },
        { icon: 'Sparkles', title: 'Studio Motion Design', body: 'Timeline multi-pistes, keyframes, courbes Bézier, apparitions, disparitions et effets liés au défilement.' },
        { icon: 'Code2', title: 'Code Propre Exportable', body: 'Synchronisation vers Monaco et export ZIP complet en HTML/CSS/JS, Tailwind CSS, React, Vue ou Next.js.' },
      ];
      items.forEach((it, idx) => {
        const card = attach(nodes, grid, createNode('div', grid.id, {
          name: `Carte ${it.title}`,
          styles: {
            display: 'flex', flexDirection: 'column', gap: '14px',
            paddingTop: '28px', paddingBottom: '28px', paddingLeft: '24px', paddingRight: '24px',
            borderRadius: '18px', backgroundColor: '#121622', borderWidth: '1px', borderStyle: 'solid', borderColor: 'rgba(148,163,184,0.14)',
          },
          animations: [
            {
              id: uid('an'), name: 'Entrée Scroll', category: 'scroll', presetId: 'scroll-fade-up',
              trigger: 'onScrollEnter', duration: 650, delay: idx * 100, iterations: 1, direction: 'normal',
              fillMode: 'both', easing: 'cubic-bezier(0.22,1,0.36,1)', speed: 1, distance: 26, enabled: true, priority: 1,
            },
            {
              id: uid('an'), name: 'Survol Élévation', category: 'hover', presetId: 'hover-lift',
              trigger: 'onHover', duration: 240, delay: 0, iterations: 1, direction: 'normal',
              fillMode: 'both', easing: 'cubic-bezier(0.22,1,0.36,1)', speed: 1, enabled: true, priority: 2,
            },
          ],
        }));
        attach(nodes, card, createNode('icon', card.id, { name: 'Icône', content: { iconName: it.icon } }));
        attach(nodes, card, createNode('heading', card.id, { name: 'Titre carte', content: { tag: 'h3', text: it.title }, styles: { fontSize: '20px', fontWeight: '600' } }));
        attach(nodes, card, createNode('paragraph', card.id, { name: 'Texte carte', content: { tag: 'p', text: it.body }, styles: { fontSize: '14px', lineHeight: '1.6', color: '#94a3b8' } }));
      });
      return { rootId: section.id, nodes };
    },
  },
  {
    id: 'stats-band',
    name: 'Bandeau Statistiques',
    category: 'Commercial',
    description: '4 indicateurs chiffrés alignés en grille responsive',
    build(parentId) {
      const nodes: Record<string, StudioNode> = {};
      const section = createNode('section', parentId, {
        name: 'Section Statistiques',
        styles: { width: '100%', paddingTop: '56px', paddingBottom: '56px', paddingLeft: '32px', paddingRight: '32px' },
      });
      nodes[section.id] = section;
      const container = attach(nodes, section, createNode('container', section.id, { name: 'Container Stats' }));
      const grid = attach(nodes, container, createNode('grid', container.id, {
        name: 'Grille Stats',
        styles: { gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '16px' },
        responsiveStyles: { tablet: { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }, mobile: { gridTemplateColumns: '1fr' } },
      }));
      [['240+', 'Projets livrés'], ['99.9%', 'Fidélité export'], ['60 fps', 'Animations fluides'], ['0 IA', '100% déterministe']].forEach(([val, label]) => {
        attach(nodes, grid, createNode('counter', grid.id, {
          name: `Stat ${label}`,
          content: { text: val, badgeText: label },
          styles: { alignItems: 'center', textAlign: 'center' },
        }));
      });
      return { rootId: section.id, nodes };
    },
  },
  {
    id: 'pricing-cards',
    name: 'Tableau de Tarifs (3 plans)',
    category: 'Commercial',
    description: 'Trois cartes tarifaires avec plan recommandé mis en avant',
    build(parentId) {
      const nodes: Record<string, StudioNode> = {};
      const section = createNode('section', parentId, {
        name: 'Section Tarifs',
        accessibility: { htmlId: 'tarifs' },
        styles: { width: '100%', paddingTop: '80px', paddingBottom: '80px', paddingLeft: '32px', paddingRight: '32px' },
      });
      nodes[section.id] = section;
      const container = attach(nodes, section, createNode('container', section.id, { name: 'Container Tarifs', styles: { gap: '36px' } }));
      attach(nodes, container, createNode('heading', container.id, { name: 'Titre Tarifs', content: { tag: 'h2', text: 'Des formules claires et évolutives' }, styles: { fontSize: '36px', textAlign: 'center' } }));
      const grid = attach(nodes, container, createNode('grid', container.id, {
        name: 'Grille Tarifs',
        styles: { gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '20px' },
        responsiveStyles: { tablet: { gridTemplateColumns: '1fr' }, mobile: { gridTemplateColumns: '1fr' } },
      }));
      const plans = [
        { name: 'Découverte', price: '0 €', desc: 'Parfait pour concevoir et exporter vos premières pages statiques.', featured: false },
        { name: 'Studio Pro', price: '29 € / mois', desc: 'Projets illimités, Timeline complète, CMS et export React / Vue / Next.', featured: true },
        { name: 'Agence', price: '79 € / mois', desc: 'Bibliothèque de composants partagés et déploiement multi-environnements.', featured: false },
      ];
      plans.forEach((p) => {
        const card = attach(nodes, grid, createNode('div', grid.id, {
          name: `Plan ${p.name}`,
          styles: {
            display: 'flex', flexDirection: 'column', gap: '16px',
            paddingTop: '32px', paddingBottom: '32px', paddingLeft: '28px', paddingRight: '28px',
            borderRadius: '20px',
            backgroundColor: p.featured ? '#171c30' : '#121622',
            borderWidth: p.featured ? '2px' : '1px',
            borderStyle: 'solid',
            borderColor: p.featured ? '#6366f1' : 'rgba(148,163,184,0.14)',
            boxShadow: p.featured ? '0 24px 60px -18px rgba(99,102,241,0.4)' : 'none',
          },
        }));
        attach(nodes, card, createNode('badge', card.id, { name: 'Badge plan', content: { text: p.featured ? 'Recommandé' : p.name } }));
        attach(nodes, card, createNode('price', card.id, { name: 'Prix', content: { text: p.price } }));
        attach(nodes, card, createNode('paragraph', card.id, { name: 'Description', content: { tag: 'p', text: p.desc }, styles: { fontSize: '14px' } }));
        attach(nodes, card, createNode('button', card.id, { name: 'Bouton choisir', content: { tag: 'button', text: 'Choisir ce plan' } }));
      });
      return { rootId: section.id, nodes };
    },
  },
  {
    id: 'faq-section',
    name: 'Section FAQ Accordéon',
    category: 'Contenu',
    description: 'Questions fréquentes interactives',
    build(parentId) {
      const nodes: Record<string, StudioNode> = {};
      const section = createNode('section', parentId, {
        name: 'Section FAQ',
        accessibility: { htmlId: 'faq' },
        styles: { width: '100%', paddingTop: '72px', paddingBottom: '72px', paddingLeft: '32px', paddingRight: '32px' },
      });
      nodes[section.id] = section;
      const container = attach(nodes, section, createNode('container', section.id, { name: 'Container FAQ', styles: { maxWidth: '820px', gap: '28px' } }));
      attach(nodes, container, createNode('heading', container.id, { name: 'Titre FAQ', content: { tag: 'h2', text: 'Questions fréquentes' }, styles: { fontSize: '32px', textAlign: 'center' } }));
      attach(nodes, container, createNode('accordion', container.id, { name: 'Accordéon FAQ' }));
      return { rootId: section.id, nodes };
    },
  },
  {
    id: 'hero-split',
    name: 'Hero Split (Texte + Visuel)',
    category: 'Présentation',
    description: 'Mise en page 2 colonnes équilibrée avec image flottante',
    build(parentId) {
      const nodes: Record<string, StudioNode> = {};
      const section = createNode('section', parentId, {
        name: 'Section Présentation',
        styles: { width: '100%', paddingTop: '80px', paddingBottom: '80px', paddingLeft: '32px', paddingRight: '32px' },
      });
      nodes[section.id] = section;
      const container = attach(nodes, section, createNode('container', section.id, { name: 'Container Split' }));
      const cols = attach(nodes, container, createNode('columns', container.id, { name: 'Colonnes Split', styles: { alignItems: 'center', gap: '48px' } }));
      const left = attach(nodes, cols, createNode('stack', cols.id, { name: 'Colonne Texte', styles: { gap: '18px', paddingLeft: '0px', paddingRight: '0px' } }));
      attach(nodes, left, createNode('badge', left.id, { content: { text: 'Précision & Liberté' } }));
      attach(nodes, left, createNode('heading', left.id, { content: { tag: 'h2', text: 'Chaque pixel sous votre contrôle' }, styles: { fontSize: '40px' } }));
      attach(nodes, left, createNode('paragraph', left.id, { content: { tag: 'p', text: 'Manipulez les marges, grilles, ombres, animations et états responsive avec un retour visuel immédiat.' } }));
      attach(nodes, left, createNode('button', left.id, { content: { tag: 'button', text: 'En savoir plus' }, styles: { alignSelf: 'flex-start' } }));
      attach(nodes, cols, createNode('image', cols.id, {
        name: 'Visuel Split',
        content: { src: DEFAULT_PLACEHOLDER_IMG },
        accessibility: { alt: 'Aperçu de la plateforme' },
        styles: { width: '100%', height: '380px', borderRadius: '20px', boxShadow: '0 28px 60px -15px rgba(0,0,0,0.6)' },
        animations: [{
          id: uid('an'), name: 'Flottement doux', category: 'loop', presetId: 'floating',
          trigger: 'loop', duration: 4200, delay: 0, iterations: 'infinite', direction: 'normal',
          fillMode: 'both', easing: 'ease-in-out', speed: 1, distance: 30, enabled: true, priority: 1,
        }],
      }));
      return { rootId: section.id, nodes };
    },
  },
  {
    id: 'contact-section',
    name: 'Section Contact + Formulaire',
    category: 'Contenu',
    description: 'Présentation latérale et formulaire complet avec validation',
    build(parentId) {
      const nodes: Record<string, StudioNode> = {};
      const section = createNode('section', parentId, {
        name: 'Section Contact',
        accessibility: { htmlId: 'contact' },
        styles: { width: '100%', paddingTop: '80px', paddingBottom: '80px', paddingLeft: '32px', paddingRight: '32px' },
      });
      nodes[section.id] = section;
      const container = attach(nodes, section, createNode('container', section.id, { name: 'Container Contact' }));
      const cols = attach(nodes, container, createNode('columns', container.id, { name: 'Colonnes Contact', styles: { alignItems: 'flex-start', gap: '40px' } }));
      const info = attach(nodes, cols, createNode('stack', cols.id, { name: 'Infos Contact', styles: { gap: '16px', paddingLeft: '0px', paddingRight: '0px' } }));
      attach(nodes, info, createNode('heading', info.id, { content: { tag: 'h2', text: 'Parlons de votre prochain projet' }, styles: { fontSize: '34px' } }));
      attach(nodes, info, createNode('paragraph', info.id, { content: { tag: 'p', text: 'Écrivez-nous via ce formulaire validé automatiquement. Connectez ensuite votre endpoint API ou webhook dans l’inspecteur.' } }));
      attach(nodes, cols, createNode('contact-form', cols.id, { name: 'Formulaire Contact' }));
      return { rootId: section.id, nodes };
    },
  },
  {
    id: 'footer-modern',
    name: 'Footer Épuré',
    category: 'Navigation',
    description: 'Pied de page sobre avec copyright et liens utiles',
    build(parentId) {
      const nodes: Record<string, StudioNode> = {};
      const footer = createNode('footer', parentId, {
        name: 'Footer Principal',
        styles: {
          width: '100%', paddingTop: '36px', paddingBottom: '36px', paddingLeft: '40px', paddingRight: '40px',
          display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px',
          borderTopWidth: '1px', borderStyle: 'solid', borderColor: 'rgba(148,163,184,0.14)',
        },
      });
      nodes[footer.id] = footer;
      attach(nodes, footer, createNode('text', footer.id, { name: 'Copyright', content: { tag: 'span', text: '© 2026 Aura Studio — Conçu visuellement avec Kadra Studio' }, styles: { fontSize: '13px', color: '#64748b' } }));
      attach(nodes, footer, createNode('back-to-top', footer.id, { name: 'Retour en haut' }));
      return { rootId: footer.id, nodes };
    },
  },
];

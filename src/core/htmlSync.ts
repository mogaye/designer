import type { StudioNode, StudioPage } from '../types/studio';
import { createNode } from './elementFactory';
import { kebabToCamel } from './utils';

export interface HtmlSyncResult {
  ok: boolean;
  warnings: string[];
  updatedCount: number;
  nodes?: Record<string, StudioNode>;
  rootNodeId?: string;
}

/**
 * Synchronisation sûre HTML -> Modèle visuel.
 * Met à jour les éléments reconnus (.k-node-ID) et conserve intact tout code non représentable
 * en retournant des avertissements explicites sans rien supprimer silencieusement.
 */
export function syncHtmlBackToPage(htmlSource: string, page: StudioPage): HtmlSyncResult {
  const warnings: string[] = [];
  let updatedCount = 0;

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlSource, 'text/html');
    const parseErr = doc.querySelector('parsererror');
    if (parseErr) {
      return { ok: false, warnings: ['Erreur de syntaxe HTML détectée. Le code est conservé sans modifier le canvas.'], updatedCount: 0 };
    }

    const body = doc.body;
    if (!body) {
      return { ok: false, warnings: ['Balise <body> introuvable.'], updatedCount: 0 };
    }

    const nextNodes: Record<string, StudioNode> = JSON.parse(JSON.stringify(page.nodes));

    // Synchronisation des nœuds existants par classe .k-node-<id>
    Object.values(nextNodes).forEach((node) => {
      const el = body.querySelector(`.k-node-${node.id}`);
      if (!el) return;

      // Mise à jour du texte pour les éléments textuels simples
      if (['heading', 'paragraph', 'text', 'blockquote', 'badge', 'tag', 'button', 'link'].includes(node.type)) {
        const txt = el.textContent?.trim();
        if (txt !== undefined && txt !== node.content.text) {
          node.content.text = txt;
          updatedCount += 1;
        }
      }
      if (node.type === 'link' && el.getAttribute('href')) {
        node.content.href = el.getAttribute('href') || '#';
      }
      if (node.type === 'image') {
        const src = el.getAttribute('src');
        const alt = el.getAttribute('alt');
        if (src && src !== node.content.src) {
          node.content.src = src;
          updatedCount += 1;
        }
        if (alt !== null) node.accessibility.alt = alt;
      }

      // Extraction des styles inline ajoutés manuellement
      const inlineStyle = el.getAttribute('style');
      if (inlineStyle) {
        inlineStyle.split(';').forEach((decl) => {
          const i = decl.indexOf(':');
          if (i > 0) {
            const prop = kebabToCamel(decl.slice(0, i).trim());
            const val = decl.slice(i + 1).trim();
            if (prop && val) {
              node.styles[prop] = val;
              updatedCount += 1;
            }
          }
        });
      }
    });

    // Détection de scripts ou balises manuelles non mappées
    const unknownTop = Array.from(body.children).filter(
      (el) => el.tagName !== 'SCRIPT' && !Array.from(el.classList).some((c) => c.startsWith('k-node-'))
    );
    if (unknownTop.length > 0) {
      warnings.push(
        `${unknownTop.length} bloc(s) HTML ajouté(s) manuellement sans classe k-node-* détecté(s). Ils sont conservés dans le fichier personnalisé mais non convertis automatiquement.`
      );
    }

    return { ok: true, warnings, updatedCount, nodes: nextNodes, rootNodeId: page.rootNodeId };
  } catch (err) {
    return { ok: false, warnings: [`Synchronisation impossible : ${(err as Error).message}`], updatedCount: 0 };
  }
}

/**
 * Parse un snippet HTML collé pour l'insérer comme nouveau sous-arbre visuel.
 */
export function importHtmlSnippetAsNode(html: string, parentId: string): { rootId: string; nodes: Record<string, StudioNode> } | null {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const firstEl = doc.body.firstElementChild;
  if (!firstEl) return null;

  const nodes: Record<string, StudioNode> = {};
  const convert = (el: Element, pid: string): StudioNode => {
    const tag = el.tagName.toLowerCase();
    const mappedType =
      tag === 'section' ? 'section' :
      tag === 'header' ? 'header' :
      tag === 'footer' ? 'footer' :
      tag === 'nav' ? 'nav' :
      /^h[1-6]$/.test(tag) ? 'heading' :
      tag === 'p' ? 'paragraph' :
      tag === 'button' ? 'button' :
      tag === 'a' ? 'link' :
      tag === 'img' ? 'image' : 'div';
    const node = createNode(mappedType, pid, { name: `Import <${tag}>` });
    if (mappedType === 'heading') node.content.tag = tag as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
    if (mappedType === 'image') {
      node.content.src = el.getAttribute('src') || node.content.src;
      node.accessibility.alt = el.getAttribute('alt') || '';
    }
    if (el.children.length === 0 && el.textContent?.trim()) {
      node.content.text = el.textContent.trim();
    }
    nodes[node.id] = node;
    Array.from(el.children).forEach((child) => {
      const c = convert(child, node.id);
      node.childrenIds.push(c.id);
    });
    return node;
  };
  const root = convert(firstEl, parentId);
  return { rootId: root.id, nodes };
}

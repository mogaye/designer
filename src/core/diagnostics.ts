import type { DiagnosticIssue, StudioProject } from '../types/studio';
import { getContrastRatio } from './utils';

/**
 * Moteur d'audit déterministe (SEO, Accessibilité WCAG, Responsive, Performance,
 * Styles inutilisés, Liens, Assets inutilisés, Compatibilité export).
 */
export function runProjectDiagnostics(project: StudioProject): DiagnosticIssue[] {
  const issues: DiagnosticIssue[] = [];
  const usedAssetIds = new Set<string>();
  const validPageIds = new Set(project.pages.map((p) => p.id));

  for (const page of project.pages) {
    // 1. SEO
    if (!page.seo.title || page.seo.title.trim().length < 10) {
      issues.push({
        id: `seo-title-${page.id}`,
        severity: 'warning',
        category: 'seo',
        title: `Titre SEO trop court (${page.name})`,
        message: 'La balise <title> devrait contenir entre 25 et 65 caractères.',
        suggestion: 'Renseignez un titre descriptif dans les paramètres SEO de la page.',
        pageId: page.id,
      });
    }
    if (!page.seo.description || page.seo.description.trim().length < 30) {
      issues.push({
        id: `seo-desc-${page.id}`,
        severity: 'warning',
        category: 'seo',
        title: `Meta description manquante ou courte (${page.name})`,
        message: 'Les moteurs de recherche utilisent cette description dans les résultats.',
        suggestion: 'Ajoutez une meta description de 120 à 160 caractères.',
        pageId: page.id,
      });
    }

    const headings = Object.values(page.nodes).filter((n) => n.type === 'heading');
    const h1Count = headings.filter((n) => n.content.tag === 'h1').length;
    if (h1Count === 0) {
      issues.push({
        id: `seo-h1-none-${page.id}`,
        severity: 'warning',
        category: 'seo',
        title: `Aucun titre H1 sur « ${page.name} »`,
        message: 'Une page bien structurée doit posséder exactement un titre principal H1.',
        suggestion: 'Passez votre titre principal en balise H1 dans l’inspecteur.',
        pageId: page.id,
      });
    } else if (h1Count > 1) {
      issues.push({
        id: `seo-h1-multi-${page.id}`,
        severity: 'info',
        category: 'seo',
        title: `${h1Count} titres H1 détectés sur « ${page.name} »`,
        message: 'Il est recommandé de conserver un seul H1 pour une hiérarchie sémantique claire.',
        suggestion: 'Convertissez les titres secondaires en H2 ou H3.',
        pageId: page.id,
      });
    }

    // 2. Analyse par nœud
    for (const node of Object.values(page.nodes)) {
      if (node.content.assetId) usedAssetIds.add(node.content.assetId);

      // Images sans alt
      if (['image', 'masked-image', 'overlay-image'].includes(node.type)) {
        if (!node.accessibility.alt || !node.accessibility.alt.trim()) {
          issues.push({
            id: `a11y-alt-${node.id}`,
            severity: 'error',
            category: 'accessibility',
            title: `Image sans texte alternatif (${node.name})`,
            message: 'L’attribut alt est indispensable pour les lecteurs d’écran et le SEO.',
            suggestion: 'Ajoutez un texte alternatif dans la catégorie Accessibilité.',
            nodeId: node.id,
            pageId: page.id,
          });
        }
      }

      // Contraste WCAG
      if (node.styles.color && node.styles.backgroundColor && !node.styles.backgroundColor.includes('rgba')) {
        const ratio = getContrastRatio(node.styles.color, node.styles.backgroundColor);
        if (ratio !== null && ratio < 4.5) {
          issues.push({
            id: `a11y-contrast-${node.id}`,
            severity: ratio < 3 ? 'error' : 'warning',
            category: 'accessibility',
            title: `Contraste insuffisant (${ratio.toFixed(2)}:1) sur « ${node.name} »`,
            message: 'Le standard WCAG AA recommande au minimum 4.5:1 pour le texte courant.',
            suggestion: 'Éclaircissez le texte ou assombrissez le fond.',
            nodeId: node.id,
            pageId: page.id,
          });
        }
      }

      // Champs de formulaire sans nom/label
      if (['input', 'email-input', 'password-input', 'textarea', 'select'].includes(node.type) && !node.content.text && !node.accessibility.ariaLabel) {
        issues.push({
          id: `a11y-label-${node.id}`,
          severity: 'warning',
          category: 'accessibility',
          title: `Champ sans label accessible (${node.name})`,
          message: 'Un champ de formulaire doit avoir un libellé visible ou un aria-label.',
          suggestion: 'Ajoutez un label dans le panneau Général ou Accessibilité.',
          nodeId: node.id,
          pageId: page.id,
        });
      }

      // Risque débordement responsive mobile
      const fixedW = node.styles.width;
      if (fixedW && /^\d+px$/.test(fixedW) && parseInt(fixedW, 10) > 390 && !node.responsiveStyles?.mobile?.width) {
        issues.push({
          id: `resp-overflow-${node.id}`,
          severity: 'warning',
          category: 'responsive',
          title: `Risque de débordement mobile (${node.name})`,
          message: `Largeur fixe de ${fixedW} sans surcharge mobile.`,
          suggestion: 'Définissez width: 100% ou max-width sur le breakpoint Mobile.',
          nodeId: node.id,
          pageId: page.id,
        });
      }

      // Éléments cachés
      if (node.hidden) {
        issues.push({
          id: `hidden-${node.id}`,
          severity: 'info',
          category: 'styles',
          title: `Élément masqué : ${node.name}`,
          message: 'Cet élément est présent dans le DOM mais masqué.',
          suggestion: 'Vérifiez s’il doit être révélé par une interaction ou supprimé.',
          nodeId: node.id,
          pageId: page.id,
        });
      }

      // Formulaires backend notice
      if (['contact-form', 'signup-form', 'login-box'].includes(node.type) && !node.content.formEndpoint) {
        issues.push({
          id: `backend-form-${node.id}`,
          severity: 'info',
          category: 'export',
          title: `Endpoint backend non configuré (${node.name})`,
          message: 'La validation côté client est active, mais l’envoi serveur nécessite un endpoint API.',
          suggestion: 'Renseignez une URL d’endpoint dans l’inspecteur si vous souhaitez recevoir les soumissions.',
          nodeId: node.id,
          pageId: page.id,
        });
      }
    }

    // 3. Interactions pointant vers des pages supprimées
    page.interactions.forEach((rule) => {
      rule.actions.forEach((act) => {
        if (act.type === 'navigatePage' && act.targetPageId && !validPageIds.has(act.targetPageId)) {
          issues.push({
            id: `link-broken-${rule.id}-${act.id}`,
            severity: 'error',
            category: 'links',
            title: `Lien d’interaction cassé (${rule.name})`,
            message: 'La page cible de navigation n’existe plus.',
            suggestion: 'Sélectionnez une page valide dans l’éditeur d’interactions.',
            pageId: page.id,
          });
        }
      });
    });

    // 4. Performance : trop d'animations continues
    const loopCount = Object.values(page.nodes).reduce(
      (sum, n) => sum + n.animations.filter((a) => a.enabled && a.iterations === 'infinite').length,
      0
    );
    if (loopCount > 10) {
      issues.push({
        id: `perf-anim-${page.id}`,
        severity: 'warning',
        category: 'performance',
        title: `${loopCount} animations continues simultanées`,
        message: 'Un grand nombre de boucles actives peut solliciter le GPU sur mobile.',
        suggestion: 'Limitez les boucles infinies aux éléments clés visibles.',
        pageId: page.id,
      });
    }
  }

  // 5. Médias inutilisés
  const unusedAssets = project.assets.filter((a) => !usedAssetIds.has(a.id));
  if (unusedAssets.length > 0) {
    issues.push({
      id: 'assets-unused',
      severity: 'info',
      category: 'assets',
      title: `${unusedAssets.length} média(s) non utilisé(s)`,
      message: `Fichiers détectés : ${unusedAssets.map((a) => a.name).slice(0, 3).join(', ')}${unusedAssets.length > 3 ? '...' : ''}`,
      suggestion: 'Décochez « Inclure les médias inutilisés » lors de l’export ZIP pour alléger le site.',
    });
  }

  // 6. Vérification export : page d'accueil
  if (!project.pages.some((p) => p.isHome)) {
    issues.push({
      id: 'export-no-home',
      severity: 'error',
      category: 'export',
      title: 'Aucune page d’accueil définie',
      message: 'L’export nécessite une page d’accueil pour générer index.html.',
      suggestion: 'Définissez une page d’accueil dans le panneau Pages.',
    });
  }

  return issues;
}

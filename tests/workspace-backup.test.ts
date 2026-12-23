import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetDbConnection } from '../src/core/storage';
import { uid } from '../src/core/utils';
import { backupService, computeProjectChecksum } from '../src/services/backupService';
import { projectService } from '../src/services/projectService';
import { useStudioStore } from '../src/store/useStudioStore';

// Polyfill minimal window timers si environnement Node pur
if (typeof globalThis.window === 'undefined') {
  (globalThis as unknown as { window: typeof globalThis }).window = globalThis;
}

describe('Module Espace Projets, Sauvegarde & Page Vierge — 15 scénarios de validation', () => {
  beforeEach(async () => {
    await resetDbConnection();
    // Nettoyer la base fake-indexeddb entre runs si besoin
    const existing = await projectService.listProjects();
    for (const p of existing) {
      await projectService.permanentlyDelete(p.id);
    }
    useStudioStore.setState({
      initialized: false,
      appView: 'hub',
      project: null,
      projects: [],
      selectedNodeIds: [],
      history: [],
      historyIndex: -1,
      saveStatus: 'saved',
      lastSavedChecksum: null,
    });
  });

  it('Scénarios 1 à 15 : isolation multiprojet, persistance après réouverture, page vierge, versions, duplication, export/réimport ZIP', async () => {
    // 0. L'application s'ouvre d'abord sur l'Espace d'accueil (pas directement dans le studio)
    await useStudioStore.getState().init();
    expect(useStudioStore.getState().appView).toBe('hub');
    expect(useStudioStore.getState().project).toBeNull();

    // 1. Créer trois projets indépendants
    await useStudioStore.getState().createProject({ template: 'blank-project', name: 'Projet Alpha' });
    const alphaId = useStudioStore.getState().project!.id;
    await useStudioStore.getState().returnToHub();

    await useStudioStore.getState().createProject({ template: 'blank-project', name: 'Projet Bêta' });
    const betaId = useStudioStore.getState().project!.id;
    await useStudioStore.getState().returnToHub();

    await useStudioStore.getState().createProject({ template: 'saas', name: 'Projet Gamma' });
    const gammaId = useStudioStore.getState().project!.id;
    await useStudioStore.getState().returnToHub();

    expect(new Set([alphaId, betaId, gammaId]).size).toBe(3);

    // 2. Ouvrir le premier projet et y ajouter des éléments, un média, une animation et une interaction
    await useStudioStore.getState().openProject(alphaId);
    expect(useStudioStore.getState().appView).toBe('studio');
    const headingId = useStudioStore.getState().addElement('heading', undefined, {
      name: 'Titre Alpha',
      content: { tag: 'h1', text: 'Bienvenue sur Alpha' },
    })!;
    expect(headingId).toBeTruthy();

    useStudioStore.getState().addNodeAnimation(headingId, {
      id: uid('an'),
      name: 'Fade In Alpha',
      category: 'entrance',
      presetId: 'fade-in',
      trigger: 'onLoad',
      duration: 600,
      delay: 0,
      iterations: 1,
      direction: 'normal',
      fillMode: 'both',
      easing: 'ease-out',
      speed: 1,
      enabled: true,
      priority: 1,
    });

    useStudioStore.getState().addInteractionRule({
      id: uid('int'),
      name: 'Clic Titre Alpha',
      enabled: true,
      sourceNodeId: headingId,
      event: 'click',
      conditions: [],
      actions: [{ id: uid('act'), type: 'showToast', value: 'Action Alpha' }],
    });

    useStudioStore.getState().addAsset({
      id: 'ast_alpha_img',
      name: 'hero-alpha.png',
      folder: '/',
      type: 'image',
      mimeType: 'image/png',
      size: 42,
      alt: 'Hero Alpha',
      url: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      isDataUrl: true,
      createdAt: Date.now(),
      tags: [],
    });

    const alphaPageBefore = useStudioStore.getState().project!.pages[0];
    expect(Object.keys(alphaPageBefore.nodes).length).toBe(2); // root + heading

    // 3. Revenir à l'accueil (déclenche le flush auto-save)
    await useStudioStore.getState().returnToHub();
    expect(useStudioStore.getState().appView).toBe('hub');
    expect(useStudioStore.getState().saveStatus).toBe('saved');

    // 4 & 5. Ouvrir le deuxième projet et vérifier qu'il est totalement indépendant
    await useStudioStore.getState().openProject(betaId);
    const betaProj = useStudioStore.getState().project!;
    expect(betaProj.name).toBe('Projet Bêta');
    expect(Object.keys(betaProj.pages[0].nodes).length).toBe(1); // uniquement root
    expect(betaProj.assets.length).toBe(0);
    expect(betaProj.pages[0].interactions.length).toBe(0);

    // 6. Fermer et rouvrir le logiciel (réinitialisation mémoire + reconnexion IndexedDB)
    await useStudioStore.getState().returnToHub();
    await resetDbConnection();
    useStudioStore.setState({
      initialized: false,
      projects: [],
      project: null,
      appView: 'hub',
    });
    await useStudioStore.getState().init();

    // 7. Vérifier que les projets sont toujours présents
    const reloaded = useStudioStore.getState().projects;
    expect(reloaded.some((p) => p.id === alphaId)).toBe(true);
    expect(reloaded.some((p) => p.id === betaId)).toBe(true);
    expect(reloaded.some((p) => p.id === gammaId)).toBe(true);

    // 8. Vérifier que les modifications d'Alpha sont conservées
    await useStudioStore.getState().openProject(alphaId);
    const alphaReopened = useStudioStore.getState().project!;
    const alphaRoot = alphaReopened.pages[0].nodes[alphaReopened.pages[0].rootNodeId];
    expect(alphaRoot.childrenIds).toContain(headingId);
    expect(alphaReopened.pages[0].nodes[headingId].content.text).toBe('Bienvenue sur Alpha');
    expect(alphaReopened.pages[0].nodes[headingId].animations.length).toBe(1);
    expect(alphaReopened.pages[0].interactions.length).toBe(1);
    expect(alphaReopened.assets.length).toBe(1);

    // 9 & 10. Créer une page vierge et vérifier qu'elle ne contient aucun élément préinstallé
    await useStudioStore.getState().returnToHub();
    await useStudioStore.getState().createProject({
      template: 'blank-page',
      name: 'Ma Page Blanche',
      initialCanvas: { width: 1280, height: 800, backgroundColor: '#ffffff' },
    });
    const blankPageProj = useStudioStore.getState().project!;
    expect(blankPageProj.pages.length).toBe(1);
    const bp = blankPageProj.pages[0];
    expect(Object.keys(bp.nodes).length).toBe(1); // root uniquement
    expect(bp.nodes[bp.rootNodeId].childrenIds.length).toBe(0);
    expect(bp.nodes[bp.rootNodeId].styles.backgroundColor).toBe('#ffffff');
    expect(bp.nodes[bp.rootNodeId].styles.width).toBe('1280px');
    expect(bp.sequences.length).toBe(0);
    expect(bp.interactions.length).toBe(0);
    expect(blankPageProj.components.length).toBe(0);
    expect(blankPageProj.menus.length).toBe(0);
    expect(blankPageProj.collections.length).toBe(0);

    // 11. Créer une version sur Alpha, modifier Alpha, comparer puis restaurer l'ancienne version
    await useStudioStore.getState().openProject(alphaId);
    useStudioStore.getState().createSnapshot('Version v1 stable');
    const snapV1 = useStudioStore.getState().project!.snapshots[0];
    const btnId = useStudioStore.getState().addElement('button', undefined, { name: 'Bouton temporaire' })!;
    expect(Object.keys(useStudioStore.getState().project!.pages[0].nodes).length).toBe(3);

    const diff = backupService.compareSnapshots(snapV1, useStudioStore.getState().project!);
    expect(diff.pagesModified[0].elementsDelta).toBe(1);

    useStudioStore.getState().restoreSnapshot(snapV1.id);
    const afterRestore = useStudioStore.getState().project!;
    expect(afterRestore.pages[0].nodes[btnId]).toBeUndefined();
    expect(afterRestore.pages[0].nodes[headingId]).toBeDefined();
    // Vérifie qu'un snapshot de sécurité automatique de l'état avant restauration a été créé
    expect(afterRestore.snapshots.some((s) => s.isAutoSafety)).toBe(true);

    // 12. Dupliquer un projet et vérifier indépendance
    const dupCopy = await useStudioStore.getState().duplicateProject(alphaId, { name: 'Alpha Copie' });
    expect(dupCopy).not.toBeNull();
    expect(dupCopy!.id).not.toBe(alphaId);
    await useStudioStore.getState().openProject(dupCopy!.id);
    useStudioStore.getState().addElement('paragraph', undefined, { name: 'Ajout Copie Uniquement' });
    await useStudioStore.getState().returnToHub();

    const originalAlpha = await projectService.getProject(alphaId);
    expect(Object.keys(originalAlpha!.pages[0].nodes).length).toBe(2);

    // 13 & 14 & 15. Exporter une sauvegarde ZIP complète, la réimporter et vérifier l'intégrité
    const { blob, filename } = await backupService.buildFullBackupArchiveBlob(originalAlpha!);
    expect(filename.endsWith('-sauvegarde.zip')).toBe(true);
    expect(blob.size).toBeGreaterThan(200);

    const importOk = await useStudioStore.getState().importBackupFile(blob, filename);
    expect(importOk).toBe(true);
    const reimported = useStudioStore.getState().project!;
    expect(reimported.id).not.toBe(alphaId);
    expect(reimported.name).toBe('Projet Alpha');
    expect(reimported.pages.length).toBe(originalAlpha!.pages.length);
    expect(reimported.pages[0].nodes[headingId].animations.length).toBe(1);
    expect(reimported.pages[0].interactions.length).toBe(1);
    expect(reimported.assets[0].name).toBe('hero-alpha.png');
    expect(projectService.validateIntegrity(reimported).valid).toBe(true);
    expect(computeProjectChecksum(reimported)).toBe(computeProjectChecksum(originalAlpha!));
  });

  it('Détection des ressources inutilisées et corbeille / restauration', async () => {
    await useStudioStore.getState().init();
    await useStudioStore.getState().createProject({ template: 'blank-project', name: 'Test Médias' });
    const pid = useStudioStore.getState().project!.id;

    useStudioStore.getState().addAsset({
      id: 'ast_used',
      name: 'used.png',
      folder: '/',
      type: 'image',
      mimeType: 'image/png',
      size: 100,
      alt: 'Used',
      url: 'data:image/png;base64,AA==',
      isDataUrl: true,
      createdAt: Date.now(),
      tags: [],
    });
    useStudioStore.getState().addAsset({
      id: 'ast_unused',
      name: 'unused.png',
      folder: '/',
      type: 'image',
      mimeType: 'image/png',
      size: 200,
      alt: 'Unused',
      url: 'data:image/png;base64,BB==',
      isDataUrl: true,
      createdAt: Date.now(),
      tags: [],
    });
    useStudioStore.getState().addElement('image', undefined, {
      content: { assetId: 'ast_used', src: 'data:image/png;base64,AA==' },
    });
    await useStudioStore.getState().returnToHub();

    const removed = await useStudioStore.getState().purgeUnusedAssetsInProject(pid);
    expect(removed).toBe(1);
    const cleaned = await projectService.getProject(pid);
    expect(cleaned!.assets.map((a) => a.id)).toEqual(['ast_used']);

    // Corbeille & restauration
    await useStudioStore.getState().trashProject(pid);
    expect((await projectService.getProject(pid))!.trashed).toBe(true);
    await useStudioStore.getState().restoreTrashedProject(pid);
    expect((await projectService.getProject(pid))!.trashed).toBe(false);
  });

  it('Auto-save avec regroupement, détection d’intégrité et aucun faux « Sauvegardé » en cas d’erreur', async () => {
    await useStudioStore.getState().init();
    useStudioStore.getState().updateUserProfile({ autoSaveDelayMs: 60 });
    await useStudioStore.getState().createProject({ template: 'blank-page', name: 'Test Autosave' });
    const p = useStudioStore.getState().project!;
    const firstChecksum = useStudioStore.getState().lastSavedChecksum;

    // Modifications multiples rapides regroupées
    const tId = useStudioStore.getState().addElement('text', undefined, { content: { text: 'v1' } })!;
    useStudioStore.getState().updateNodeContent(tId, { text: 'v2' });
    useStudioStore.getState().updateNodeContent(tId, { text: 'v3' });
    expect(useStudioStore.getState().saveStatus).toBe('dirty');

    await new Promise((r) => setTimeout(r, 150));
    expect(useStudioStore.getState().saveStatus).toBe('saved');
    expect(useStudioStore.getState().lastSavedChecksum).not.toBe(firstChecksum);

    const savedInDb = await projectService.getProject(p.id);
    expect(savedInDb!.pages[0].nodes[tId].content.text).toBe('v3');

    // Vérifier qu'une sauvegarde d'un document corrompu ne passe JAMAIS en "saved"
    const bad = await backupService.saveProjectConfirmed({ ...p, pages: [] });
    expect(bad.ok).toBe(false);
    expect(bad.error).toBeTruthy();
  });
});

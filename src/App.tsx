import { useEffect } from 'react';
import { useStudioStore } from './store/useStudioStore';
import { ProjectsHub } from './components/hub/ProjectsHub';
import { TopBar } from './components/topbar/TopBar';
import { LeftSidebar } from './components/sidebar/LeftSidebar';
import { CanvasViewport } from './components/canvas/CanvasViewport';
import { RightInspector } from './components/inspector/RightInspector';
import { TimelineStudio } from './components/timeline/TimelineStudio';
import { CodeStudio } from './components/code/CodeStudio';
import { PreviewStudio } from './components/preview/PreviewStudio';
import { StatusBar } from './components/statusbar/StatusBar';
import { ConsoleDrawer } from './components/statusbar/ConsoleDrawer';
import { ExportModal } from './components/modals/ExportModal';
import { ProjectSettingsModal } from './components/modals/ProjectSettingsModal';
import { PublishModal } from './components/modals/PublishModal';
import { ImageEditorModal } from './components/modals/ImageEditorModal';
import { ToastContainer } from './components/ui/ToastContainer';

export function App() {
  const init = useStudioStore((s) => s.init);
  const initialized = useStudioStore((s) => s.initialized);
  const appView = useStudioStore((s) => s.appView);
  const mode = useStudioStore((s) => s.mode);
  const activeModal = useStudioStore((s) => s.activeModal);
  const setActiveModal = useStudioStore((s) => s.setActiveModal);

  useEffect(() => {
    void init();
  }, [init]);

  // Protection contre la fermeture accidentelle si des modifications sont en attente
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      const st = useStudioStore.getState();
      if (st.saveStatus === 'dirty' || st.saveStatus === 'saving') {
        void st.flushPendingSave();
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  // Raccourcis clavier professionnels globaux
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable ||
          target.closest('.monaco-editor'));
      if (typing) return;

      const s = useStudioStore.getState();
      const mod = e.ctrlKey || e.metaKey;

      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        s.undo();
      } else if ((mod && e.key.toLowerCase() === 'y') || (mod && e.shiftKey && e.key.toLowerCase() === 'z')) {
        e.preventDefault();
        s.redo();
      } else if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void s.forceSave();
      } else if (mod && e.key.toLowerCase() === 'd' && s.selectedNodeIds.length) {
        e.preventDefault();
        s.duplicateNodes(s.selectedNodeIds);
      } else if (mod && e.key.toLowerCase() === 'c' && s.selectedNodeIds.length) {
        s.copyNodes(s.selectedNodeIds);
      } else if (mod && e.key.toLowerCase() === 'v' && s.clipboardNodes) {
        s.pasteNodes(s.selectedNodeIds[0] || null);
      } else if (mod && e.key.toLowerCase() === 'g' && s.selectedNodeIds.length >= 2) {
        e.preventDefault();
        s.groupNodes(s.selectedNodeIds);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && s.selectedNodeIds.length && s.mode === 'design') {
        e.preventDefault();
        s.deleteNodes(s.selectedNodeIds);
      } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && s.selectedNodeIds.length && s.mode === 'design') {
        const pg = s.project?.pages.find((p) => p.id === s.project?.activePageId);
        const node = pg?.nodes[s.selectedNodeIds[0]];
        if (node && (node.styles.position === 'absolute' || node.styles.position === 'fixed')) {
          e.preventDefault();
          const step = e.shiftKey ? 10 : 1;
          const curL = parseFloat(String(node.styles.left || '0')) || 0;
          const curT = parseFloat(String(node.styles.top || '0')) || 0;
          if (e.key === 'ArrowLeft') s.updateNodeStyles(node.id, { left: `${curL - step}px` });
          if (e.key === 'ArrowRight') s.updateNodeStyles(node.id, { left: `${curL + step}px` });
          if (e.key === 'ArrowUp') s.updateNodeStyles(node.id, { top: `${curT - step}px` });
          if (e.key === 'ArrowDown') s.updateNodeStyles(node.id, { top: `${curT + step}px` });
        }
      } else if (e.key === 'Escape') {
        s.setVectorTool('none');
        s.setContextMenu(null);
        s.setActiveModal(null);
        s.setEditingTextNodeId(null);
      } else if (e.key.toLowerCase() === 'v' && !mod) {
        s.setCanvasTool('select');
        s.setVectorTool('none');
      } else if (e.key.toLowerCase() === 'p' && mod) {
        e.preventDefault();
        s.setMode(s.mode === 'preview' ? 'design' : 'preview');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!initialized) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center gap-3" style={{ background: 'var(--k-bg-app)' }}>
        <div
          className="w-11 h-11 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-xl animate-pulse"
          style={{ background: 'linear-gradient(135deg, #6366f1 0%, #22d3ee 100%)' }}
        >
          K
        </div>
        <div className="text-[12px]" style={{ color: 'var(--k-text-muted)' }}>
          Chargement de Kadra Studio...
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full flex flex-col overflow-hidden" style={{ background: 'var(--k-bg-app)', color: 'var(--k-text)' }}>
      {appView === 'hub' ? (
        <ProjectsHub />
      ) : (
        <>
          <TopBar />
          <div className="flex-1 min-h-0 flex overflow-hidden">
            {mode !== 'preview' && <LeftSidebar />}
            <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
              {mode === 'code' ? (
                <CodeStudio />
              ) : mode === 'preview' ? (
                <PreviewStudio />
              ) : (
                <CanvasViewport />
              )}
              {mode !== 'preview' && <TimelineStudio />}
              {mode !== 'preview' && <ConsoleDrawer />}
            </div>
            {(mode === 'design' || mode === 'animation') && <RightInspector />}
          </div>
          <StatusBar />
        </>
      )}

      {activeModal === 'export' && <ExportModal onClose={() => setActiveModal(null)} />}
      {activeModal === 'settings' && <ProjectSettingsModal onClose={() => setActiveModal(null)} />}
      {activeModal === 'publish' && <PublishModal onClose={() => setActiveModal(null)} />}
      {activeModal === 'image-editor' && <ImageEditorModal onClose={() => setActiveModal(null)} />}

      <ToastContainer />
    </div>
  );
}

export default App;

import { useMemo, useState } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/editor/editor.worker.js?worker';
import jsonWorker from 'monaco-editor/language/json/json.worker.js?worker';
import cssWorker from 'monaco-editor/language/css/css.worker.js?worker';
import htmlWorker from 'monaco-editor/language/html/html.worker.js?worker';
import tsWorker from 'monaco-editor/language/typescript/ts.worker.js?worker';
import { AlertTriangle, Check, FileCode2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { generateProjectFiles, type GeneratedFile } from '../../core/codeGenerator';
import { syncHtmlBackToPage } from '../../core/htmlSync';
import { uid } from '../../core/utils';
import { selectActivePage, useStudioStore } from '../../store/useStudioStore';
import type { ExportOptions } from '../../types/studio';

// Configure Monaco en local avec workers Vite (fonctionne 100% hors-ligne sans CDN externe)
(self as unknown as { MonacoEnvironment?: { getWorker: (_: unknown, label: string) => Worker } }).MonacoEnvironment = {
  getWorker(_, label) {
    if (label === 'json') return new jsonWorker();
    if (label === 'css' || label === 'scss' || label === 'less') return new cssWorker();
    if (label === 'html' || label === 'handlebars' || label === 'razor') return new htmlWorker();
    if (label === 'typescript' || label === 'javascript') return new tsWorker();
    return new editorWorker();
  },
};
loader.config({ monaco });

export function CodeStudio() {
  const project = useStudioStore((s) => s.project);
  const page = useStudioStore(selectActivePage);
  const theme = useStudioStore((s) => s.theme);
  const upsertCustomFile = useStudioStore((s) => s.upsertCustomFile);
  const deleteCustomFile = useStudioStore((s) => s.deleteCustomFile);
  const replaceNodes = useStudioStore((s) => s.replaceActivePageNodes);
  const addLog = useStudioStore((s) => s.addLog);
  const pushToast = useStudioStore((s) => s.pushToast);

  const [format, setFormat] = useState<ExportOptions['format']>('html');
  const [selectedPath, setSelectedPath] = useState<string>('index.html');
  const [editedContent, setEditedContent] = useState<string | null>(null);
  const [syncWarnings, setSyncWarnings] = useState<string[]>([]);
  const [newFileName, setNewFileName] = useState('');

  const generatedFiles = useMemo<GeneratedFile[]>(() => {
    if (!project) return [];
    return generateProjectFiles(project, {
      format,
      scope: 'project',
      minify: false,
      separateCss: true,
      separateJs: true,
      useCssVariables: true,
      includeUnusedAssets: false,
      includeComments: true,
      includeReadme: true,
    });
  }, [project, format]);

  if (!project || !page) return null;

  const customFile = project.customFiles.find((f) => f.path === selectedPath);
  const genFile = generatedFiles.find((f) => f.path === selectedPath) || generatedFiles[0];
  const activePath = customFile ? customFile.path : genFile?.path || '';
  const activeLang = customFile ? customFile.language : genFile?.language || 'html';
  const activeValue = editedContent ?? (customFile ? customFile.content : genFile?.content || '');

  const handleSaveCustom = () => {
    if (customFile) {
      upsertCustomFile({ ...customFile, content: activeValue, isUserEdited: true });
      pushToast('success', `${customFile.path} enregistré`);
      return;
    }
    if (activeLang === 'html' && activePath.endsWith('.html')) {
      const res = syncHtmlBackToPage(activeValue, page);
      setSyncWarnings(res.warnings);
      if (res.ok && res.nodes) {
        replaceNodes(res.nodes, 'Sync HTML -> Canvas');
        addLog('info', 'Code Sync', `${res.updatedCount} mise(s) à jour appliquée(s) au canvas.`);
        pushToast('success', 'Synchronisé avec le canvas', `${res.updatedCount} propriété(s) mise(s) à jour`);
      } else {
        addLog('warn', 'Code Sync', res.warnings.join(' | '));
        pushToast('warning', 'Code conservé', 'Modifications non représentables signalées.');
      }
      if (res.warnings.length > 0) {
        upsertCustomFile({
          id: uid('cf'),
          path: `custom-${activePath.replace(/\//g, '-')}`,
          language: 'html',
          content: activeValue,
          isUserEdited: true,
          syncNote: res.warnings.join(' '),
        });
      }
    } else {
      upsertCustomFile({
        id: uid('cf'),
        path: activePath.startsWith('custom/') ? activePath : `custom/${activePath}`,
        language: activeLang === 'markdown' || activeLang === 'xml' || activeLang === 'text' ? 'css' : activeLang,
        content: activeValue,
        isUserEdited: true,
      });
      pushToast('success', 'Copie personnalisée sauvegardée (jamais écrasée)');
    }
    setEditedContent(null);
  };

  return (
    <div className="flex-1 min-w-0 min-h-0 flex overflow-hidden">
      {/* Explorateur de fichiers */}
      <div className="w-[230px] shrink-0 border-r flex flex-col" style={{ background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)' }}>
        <div className="p-2 border-b flex flex-col gap-1.5" style={{ borderColor: 'var(--k-border-subtle)' }}>
          <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--k-text-muted)' }}>
            Générateur de code
          </div>
          <select
            value={format}
            onChange={(e) => { setFormat(e.target.value as ExportOptions['format']); setEditedContent(null); }}
            className="k-input h-7 px-2 text-[11px]"
          >
            <option value="html">HTML / CSS / JS</option>
            <option value="tailwind">Tailwind CSS</option>
            <option value="react">React (TSX)</option>
            <option value="nextjs">Next.js (App Router)</option>
            <option value="vue">Vue 3 (SFC)</option>
            <option value="svg">Vecteurs SVG</option>
          </select>
        </div>

        <div className="flex-1 overflow-y-auto p-1.5 flex flex-col gap-0.5">
          <div className="px-1.5 py-1 text-[9.5px] uppercase font-semibold" style={{ color: 'var(--k-text-muted)' }}>
            Générés depuis le canvas
          </div>
          {generatedFiles.map((f) => (
            <button
              key={f.path}
              type="button"
              onClick={() => { setSelectedPath(f.path); setEditedContent(null); setSyncWarnings([]); }}
              className="flex items-center gap-1.5 px-2 py-1 rounded text-[11px] text-left cursor-pointer truncate"
              style={{
                background: activePath === f.path ? 'var(--k-accent-soft)' : 'transparent',
                color: activePath === f.path ? 'var(--k-accent)' : 'var(--k-text-secondary)',
              }}
            >
              <FileCode2 className="w-3 h-3 shrink-0 opacity-70" />
              <span className="truncate font-mono-num">{f.path}</span>
            </button>
          ))}

          <div className="px-1.5 pt-3 pb-1 text-[9.5px] uppercase font-semibold" style={{ color: 'var(--k-cyan)' }}>
            Fichiers personnalisés
          </div>
          {project.customFiles.map((cf) => (
            <div key={cf.id} className="flex items-center justify-between group">
              <button
                type="button"
                onClick={() => { setSelectedPath(cf.path); setEditedContent(null); }}
                className="flex-1 flex items-center gap-1.5 px-2 py-1 rounded text-[11px] text-left cursor-pointer truncate"
                style={{
                  background: activePath === cf.path ? 'var(--k-accent-soft)' : 'transparent',
                  color: activePath === cf.path ? 'var(--k-cyan)' : 'var(--k-text-secondary)',
                }}
              >
                <FileCode2 className="w-3 h-3 shrink-0" />
                <span className="truncate font-mono-num">{cf.path}</span>
              </button>
              <button type="button" onClick={() => deleteCustomFile(cf.id)} className="opacity-0 group-hover:opacity-100 text-rose-400 p-1 cursor-pointer">
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>

        <div className="p-2 border-t flex gap-1" style={{ borderColor: 'var(--k-border-subtle)' }}>
          <input
            value={newFileName}
            onChange={(e) => setNewFileName(e.target.value)}
            placeholder="js/extra.js"
            className="k-input flex-1 h-6 px-1.5 text-[10.5px] font-mono-num"
          />
          <button
            type="button"
            onClick={() => {
              if (!newFileName.trim()) return;
              const p = newFileName.trim();
              const lang = p.endsWith('.css') ? 'css' : p.endsWith('.html') ? 'html' : p.endsWith('.json') ? 'json' : p.endsWith('.svg') ? 'svg' : 'javascript';
              upsertCustomFile({ id: uid('cf'), path: p, language: lang, content: `// ${p}\n`, isUserEdited: true });
              setSelectedPath(p);
              setNewFileName('');
            }}
            className="h-6 px-2 rounded text-white text-[10px] cursor-pointer"
            style={{ background: 'var(--k-accent)' }}
            title="Créer un fichier"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Zone Monaco Editor */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="h-[36px] px-3 border-b flex items-center justify-between gap-2 shrink-0" style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}>
          <div className="flex items-center gap-2 text-[11.5px] font-mono-num">
            <span>{activePath}</span>
            <span className="text-[9.5px] px-1.5 py-0.5 rounded uppercase" style={{ background: 'var(--k-bg-elevated)', color: 'var(--k-text-muted)' }}>
              {activeLang}
            </span>
            {editedContent !== null && <span className="text-[10px] text-amber-400">● Non enregistré</span>}
          </div>
          <div className="flex items-center gap-1.5">
            {editedContent !== null && (
              <button
                type="button"
                onClick={() => setEditedContent(null)}
                className="h-6 px-2 rounded border text-[10.5px] cursor-pointer"
                style={{ borderColor: 'var(--k-border)' }}
              >
                Annuler
              </button>
            )}
            <button
              type="button"
              onClick={handleSaveCustom}
              className="h-6 px-2.5 rounded text-[10.5px] font-medium text-white flex items-center gap-1 cursor-pointer"
              style={{ background: 'var(--k-accent)' }}
            >
              {customFile ? <Check className="w-3 h-3" /> : <RefreshCw className="w-3 h-3" />}
              {customFile ? 'Sauvegarder' : 'Synchroniser / Conserver'}
            </button>
          </div>
        </div>

        {syncWarnings.length > 0 && (
          <div className="px-3 py-2 border-b text-[11px] flex items-start gap-2" style={{ background: 'rgba(245,158,11,0.1)', borderColor: 'rgba(245,158,11,0.3)', color: 'var(--k-amber)' }}>
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>{syncWarnings.join(' ')}</div>
          </div>
        )}

        <div className="flex-1 min-h-0">
          <Editor
            height="100%"
            language={activeLang === 'text' ? 'plaintext' : activeLang}
            theme={theme === 'dark' ? 'vs-dark' : 'light'}
            value={activeValue}
            onChange={(val) => setEditedContent(val ?? '')}
            options={{
              fontSize: 12.5,
              minimap: { enabled: true },
              wordWrap: 'on',
              automaticLayout: true,
              formatOnPaste: true,
              tabSize: 2,
              scrollBeyondLastLine: false,
            }}
          />
        </div>
      </div>
    </div>
  );
}

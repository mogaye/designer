import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, FileCode2, Info, PackageCheck } from 'lucide-react';
import { generateProjectFiles } from '../../core/codeGenerator';
import { exportProjectAsZip, exportProjectJsonFile, preCheckExport } from '../../core/exporter';
import { formatBytes } from '../../core/utils';
import { useStudioStore } from '../../store/useStudioStore';
import type { ExportOptions } from '../../types/studio';
import { Modal, ToggleSwitch } from '../ui/Primitives';

export function ExportModal({ onClose }: { onClose: () => void }) {
  const project = useStudioStore((s) => s.project);
  const pushToast = useStudioStore((s) => s.pushToast);
  const addLog = useStudioStore((s) => s.addLog);

  const [options, setOptions] = useState<ExportOptions>({
    format: 'html',
    scope: 'project',
    targetPageId: project?.activePageId,
    targetComponentId: project?.components[0]?.id,
    minify: false,
    separateCss: true,
    separateJs: true,
    useCssVariables: true,
    includeUnusedAssets: false,
    includeComments: true,
    includeReadme: true,
  });
  const [exporting, setExporting] = useState(false);

  const check = useMemo(() => (project ? preCheckExport(project, options) : null), [project, options]);
  const files = useMemo(() => (project ? generateProjectFiles(project, options) : []), [project, options]);

  if (!project || !check) return null;

  const handleExportZip = async () => {
    setExporting(true);
    try {
      const res = await exportProjectAsZip(project, options);
      addLog('info', 'Export ZIP', `Archive générée : ${res.filename} (${res.fileCount} fichiers)`);
      pushToast('success', `Export ZIP téléchargé`, `${res.filename} • ${res.fileCount} fichier(s)`);
    } catch (e) {
      pushToast('error', 'Erreur d’export', (e as Error).message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Modal
      wide
      title="Exportation complète du projet"
      subtitle="Génération propre, autonome et vérifiée avant téléchargement ZIP."
      onClose={onClose}
    >
      <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* Options */}
        <div className="md:col-span-5 flex flex-col gap-4">
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider block mb-1.5" style={{ color: 'var(--k-text-muted)' }}>
              Format de génération
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {([
                ['html', 'HTML/CSS/JS'],
                ['tailwind', 'Tailwind'],
                ['react', 'React TSX'],
                ['nextjs', 'Next.js'],
                ['vue', 'Vue 3'],
                ['svg', 'SVG'],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setOptions((o) => ({ ...o, format: id }))}
                  className="py-2 rounded-lg border text-[11px] font-medium cursor-pointer"
                  style={{
                    background: options.format === id ? 'var(--k-accent-soft)' : 'var(--k-bg-panel-alt)',
                    borderColor: options.format === id ? 'var(--k-accent)' : 'var(--k-border)',
                    color: options.format === id ? 'var(--k-accent)' : 'var(--k-text-secondary)',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider block mb-1.5" style={{ color: 'var(--k-text-muted)' }}>
              Portée
            </label>
            <select
              value={options.scope}
              onChange={(e) => setOptions((o) => ({ ...o, scope: e.target.value as ExportOptions['scope'] }))}
              className="k-input h-8 w-full px-2 text-[12px]"
            >
              <option value="project">Tout le projet (archive complète ZIP)</option>
              <option value="page">Page active uniquement</option>
              <option value="component">Composant sélectionné</option>
              <option value="assets">Uniquement les médias (assets/)</option>
              <option value="code">Uniquement le code</option>
            </select>
          </div>

          <div className="flex flex-col gap-2.5 p-3 rounded-xl border" style={{ background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)' }}>
            <ToggleSwitch checked={options.separateCss} onChange={(v) => setOptions((o) => ({ ...o, separateCss: v }))} label="CSS séparé (css/style.css, responsive, animations)" />
            <ToggleSwitch checked={options.separateJs} onChange={(v) => setOptions((o) => ({ ...o, separateJs: v }))} label="JS séparé (animations.js, interactions.js)" />
            <ToggleSwitch checked={options.useCssVariables} onChange={(v) => setOptions((o) => ({ ...o, useCssVariables: v }))} label="Exporter les variables CSS (:root tokens)" />
            <ToggleSwitch checked={options.minify} onChange={(v) => setOptions((o) => ({ ...o, minify: v }))} label="Minifier le code généré" />
            <ToggleSwitch checked={options.includeUnusedAssets} onChange={(v) => setOptions((o) => ({ ...o, includeUnusedAssets: v }))} label="Inclure les médias non utilisés" />
            <ToggleSwitch checked={options.includeReadme} onChange={(v) => setOptions((o) => ({ ...o, includeReadme: v }))} label="Inclure README.md & package.json" />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleExportZip()}
              className="flex-1 h-10 rounded-xl text-[13px] font-semibold text-white flex items-center justify-center gap-2 cursor-pointer shadow-lg hover:brightness-110"
              style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
            >
              <Download className="w-4 h-4" />
              {exporting ? 'Création du ZIP...' : 'Télécharger le ZIP'}
            </button>
            <button
              type="button"
              onClick={() => exportProjectJsonFile(project)}
              className="h-10 px-3 rounded-xl border text-[11.5px] font-medium hover:bg-[var(--k-bg-hover)] cursor-pointer"
              style={{ borderColor: 'var(--k-border-strong)' }}
              title="Sauvegarder le fichier projet modifiable"
            >
              .kadra.json
            </button>
          </div>
        </div>

        {/* Vérification & Arborescence */}
        <div className="md:col-span-7 flex flex-col gap-4">
          <div className="grid grid-cols-3 gap-2.5">
            <StatCard icon={PackageCheck} label="Fichiers inclus" value={String(check.filesCount)} color="var(--k-cyan)" />
            <StatCard icon={Info} label="Taille estimée" value={formatBytes(check.estimatedSizeBytes)} color="var(--k-accent)" />
            <StatCard
              icon={check.errorsCount > 0 ? AlertTriangle : CheckCircle2}
              label="Vérification"
              value={check.errorsCount > 0 ? `${check.errorsCount} erreur(s)` : `${check.warningsCount} alerte(s)`}
              color={check.errorsCount > 0 ? 'var(--k-rose)' : 'var(--k-emerald)'}
            />
          </div>

          {/* Arborescence générée */}
          <div className="rounded-xl border p-3 flex flex-col gap-1.5 max-h-[210px] overflow-y-auto" style={{ background: 'var(--k-bg-input)', borderColor: 'var(--k-border)' }}>
            <div className="text-[10px] uppercase font-semibold tracking-wider mb-1" style={{ color: 'var(--k-text-muted)' }}>
              Contenu de l’archive ZIP
            </div>
            {files.map((f) => (
              <div key={f.path} className="flex items-center justify-between text-[11px] font-mono-num">
                <span className="flex items-center gap-1.5">
                  <FileCode2 className="w-3.5 h-3.5 opacity-60" />
                  {f.path}
                </span>
                <span style={{ color: 'var(--k-text-muted)' }}>{formatBytes(new Blob([f.content]).size)}</span>
              </div>
            ))}
          </div>

          {/* Diagnostic pré-export */}
          <div className="rounded-xl border p-3 max-h-[160px] overflow-y-auto flex flex-col gap-1.5" style={{ background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)' }}>
            <div className="text-[10px] uppercase font-semibold tracking-wider" style={{ color: 'var(--k-text-muted)' }}>
              Contrôle automatique avant export ({check.issues.length})
            </div>
            {check.issues.length === 0 ? (
              <div className="text-[11.5px] text-emerald-400">Aucune anomalie détectée. Projet prêt pour la mise en ligne !</div>
            ) : (
              check.issues.slice(0, 8).map((iss) => (
                <div key={iss.id} className="text-[11px] flex items-start gap-2">
                  <span
                    className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                    style={{
                      background: iss.severity === 'error' ? 'var(--k-rose)' : iss.severity === 'warning' ? 'var(--k-amber)' : 'var(--k-cyan)',
                    }}
                  />
                  <div>
                    <span className="font-medium">{iss.title}</span> —{' '}
                    <span style={{ color: 'var(--k-text-muted)' }}>{iss.suggestion}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}

function StatCard({ icon: Icon, label, value, color }: { icon: typeof Info; label: string; value: string; color: string }) {
  return (
    <div className="p-3 rounded-xl border flex flex-col gap-1" style={{ background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)' }}>
      <Icon className="w-4 h-4" style={{ color }} />
      <div className="text-[10px]" style={{ color: 'var(--k-text-muted)' }}>{label}</div>
      <div className="text-[14px] font-bold font-mono-num">{value}</div>
    </div>
  );
}

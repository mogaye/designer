import { CheckCircle2, Cloud, Download, Server } from 'lucide-react';
import { generateDeployConfig } from '../../core/codeGenerator';
import { exportProjectAsZip } from '../../core/exporter';
import { downloadBlob } from '../../core/utils';
import { useStudioStore } from '../../store/useStudioStore';
import { Modal } from '../ui/Primitives';

export function PublishModal({ onClose }: { onClose: () => void }) {
  const project = useStudioStore((s) => s.project);
  const updateSettings = useStudioStore((s) => s.updateSettings);
  const pushToast = useStudioStore((s) => s.pushToast);

  if (!project) return null;
  const provider = project.settings.publishTarget.provider;
  const hasForms = project.pages.some((p) => Object.values(p.nodes).some((n) => ['contact-form', 'signup-form', 'login-box'].includes(n.type)));

  const providers = [
    { id: 'zip', label: 'Archive ZIP locale', desc: 'Autonome, prêt pour tout hébergeur' },
    { id: 'vercel', label: 'Vercel', desc: 'Génère vercel.json + déploiement Git' },
    { id: 'netlify', label: 'Netlify', desc: 'Génère netlify.toml + redirections' },
    { id: 'github', label: 'GitHub Pages', desc: 'Génère workflow GitHub Actions' },
    { id: 'ftp', label: 'FTP', desc: 'Guide de transfert sécurisé' },
    { id: 'sftp', label: 'SFTP', desc: 'Guide SSH / SFTP sécurisé' },
  ] as const;

  const cfgPreview = provider !== 'zip' ? generateDeployConfig(provider, project) : null;

  return (
    <Modal title="Publier & Déployer le site" subtitle="Générez vos configurations de déploiement sans jamais exposer vos clés dans le navigateur." onClose={onClose}>
      <div className="p-5 flex flex-col gap-4">
        {/* Statique vs Backend */}
        <div className="p-3 rounded-xl border flex items-start gap-2.5 text-[11px]" style={{ borderColor: hasForms ? 'var(--k-amber)' : 'var(--k-emerald)', background: hasForms ? 'rgba(245,158,11,0.07)' : 'rgba(16,185,129,0.07)' }}>
          {hasForms ? <Server className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" /> : <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />}
          <div>
            <strong>{hasForms ? 'Projet statique + formulaires à connecter' : 'Projet 100% statique prêt à déployer'}</strong>
            <div className="mt-0.5" style={{ color: 'var(--k-text-secondary)' }}>
              {hasForms
                ? 'Le site, ses animations et ses interactions fonctionnent sans serveur. Pour stocker les soumissions de formulaires, renseignez un endpoint backend API dans l’inspecteur.'
                : 'Aucune dépendance serveur requise. Déployable immédiatement sur n’importe quel hébergement statique HTTPS.'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {providers.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => updateSettings({ publishTarget: { ...project.settings.publishTarget, provider: p.id } })}
              className="p-2.5 rounded-xl border text-left cursor-pointer"
              style={{
                background: provider === p.id ? 'var(--k-accent-soft)' : 'var(--k-bg-panel-alt)',
                borderColor: provider === p.id ? 'var(--k-accent)' : 'var(--k-border)',
              }}
            >
              <div className="text-[11.5px] font-semibold">{p.label}</div>
              <div className="text-[9.5px] mt-0.5" style={{ color: 'var(--k-text-muted)' }}>{p.desc}</div>
            </button>
          ))}
        </div>

        {cfgPreview && (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-mono-num" style={{ color: 'var(--k-cyan)' }}>{cfgPreview.path}</span>
              <button
                type="button"
                onClick={() => {
                  downloadBlob(new Blob([cfgPreview.content], { type: 'text/plain' }), cfgPreview.path.split('/').pop() || cfgPreview.path);
                  pushToast('success', `${cfgPreview.path} téléchargé`);
                }}
                className="text-indigo-400 hover:underline cursor-pointer"
              >
                Télécharger seul
              </button>
            </div>
            <pre className="p-3 rounded-lg border text-[10.5px] font-mono-num overflow-auto max-h-40" style={{ background: 'var(--k-bg-input)', borderColor: 'var(--k-border)' }}>
              {cfgPreview.content}
            </pre>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t" style={{ borderColor: 'var(--k-border-subtle)' }}>
          <button
            type="button"
            onClick={() => void exportProjectAsZip(project, {
              format: 'html', scope: 'project', minify: true, separateCss: true, separateJs: true,
              useCssVariables: true, includeUnusedAssets: false, includeComments: false, includeReadme: true,
            }).then((r) => pushToast('success', 'Package de publication prêt', r.filename))}
            className="h-9 px-4 rounded-xl text-[12px] font-semibold text-white flex items-center gap-2 cursor-pointer"
            style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
          >
            {provider === 'zip' ? <Download className="w-4 h-4" /> : <Cloud className="w-4 h-4" />}
            Exporter le package de production (.zip)
          </button>
        </div>
      </div>
    </Modal>
  );
}

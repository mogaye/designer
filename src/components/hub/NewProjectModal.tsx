import { useMemo, useRef, useState } from 'react';
import {
  Copy,
  FilePlus2,
  FolderPlus,
  LayoutTemplate,
  Sparkles,
  Square,
  Upload,
} from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import type { ProjectInitialCanvas, ProjectType } from '../../types/studio';
import { Modal } from '../ui/Primitives';

type CreationMode = 'blank-page' | 'blank-project' | 'template' | 'duplicate' | 'import';

const THUMB_COLORS = [
  'linear-gradient(135deg,#312e81,#0891b2)',
  'linear-gradient(135deg,#7c3aed,#db2777)',
  'linear-gradient(135deg,#0f766e,#1d4ed8)',
  'linear-gradient(135deg,#be123c,#ea580c)',
  'linear-gradient(135deg,#1e293b,#334155)',
  'linear-gradient(135deg,#e2e8f0,#94a3b8)',
];

const DIMENSION_PRESETS: Array<{ id: string; label: string; w: number | 'auto'; h: number | 'auto' }> = [
  { id: 'auto', label: 'Automatique (Web responsive 1440px)', w: 'auto', h: 'auto' },
  { id: '1440x900', label: 'Grand écran (1440 × 900 px)', w: 1440, h: 900 },
  { id: '1280x800', label: 'Ordinateur (1280 × 800 px)', w: 1280, h: 800 },
  { id: '768x1024', label: 'Tablette (768 × 1024 px)', w: 768, h: 1024 },
  { id: '390x844', label: 'Mobile (390 × 844 px)', w: 390, h: 844 },
  { id: 'custom', label: 'Dimensions personnalisées', w: 1200, h: 900 },
];

export function NewProjectModal({
  onClose,
  initialMode = 'blank-page',
}: {
  onClose: () => void;
  initialMode?: CreationMode;
}) {
  const allProjects = useStudioStore((s) => s.projects);
  const projects = useMemo(() => allProjects.filter((p) => !p.trashed), [allProjects]);
  const createProject = useStudioStore((s) => s.createProject);
  const duplicateProject = useStudioStore((s) => s.duplicateProject);
  const openProject = useStudioStore((s) => s.openProject);
  const importBackupFile = useStudioStore((s) => s.importBackupFile);
  const pushToast = useStudioStore((s) => s.pushToast);

  const [mode, setMode] = useState<CreationMode>(initialMode);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [folder, setFolder] = useState('Mes projets');
  const [thumbColor, setThumbColor] = useState(THUMB_COLORS[0]);
  const [templateChoice, setTemplateChoice] = useState<ProjectType>('saas');
  const [dimPreset, setDimPreset] = useState('auto');
  const [customW, setCustomW] = useState(1200);
  const [customH, setCustomH] = useState(900);
  const [dupSourceId, setDupSourceId] = useState(projects[0]?.id || '');
  const [busy, setBusy] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCreate = async () => {
    setBusy(true);
    try {
      if (mode === 'blank-project') {
        await createProject({
          template: 'blank-project',
          name: name.trim() || 'Projet Vierge',
          description,
          folder: folder.trim() || 'Mes projets',
          thumbnailColor: thumbColor,
        });
        onClose();
      } else if (mode === 'blank-page') {
        const preset = DIMENSION_PRESETS.find((d) => d.id === dimPreset);
        const initialCanvas: ProjectInitialCanvas = {
          width: dimPreset === 'custom' ? Math.max(240, customW) : preset?.w || 'auto',
          height: dimPreset === 'custom' ? Math.max(200, customH) : preset?.h || 'auto',
          backgroundColor: '#ffffff',
        };
        await createProject({
          template: 'blank-page',
          name: name.trim() || 'Page Blanche',
          description: description.trim() || 'Page totalement blanche sans éléments préinstallés.',
          folder: folder.trim() || 'Mes projets',
          thumbnailColor: 'linear-gradient(135deg,#f8fafc,#cbd5e1)',
          initialCanvas,
        });
        onClose();
      } else if (mode === 'template') {
        await createProject({
          template: templateChoice,
          name: name.trim() || undefined,
          description,
          folder: folder.trim() || 'Mes projets',
          thumbnailColor: thumbColor,
        });
        onClose();
      } else if (mode === 'duplicate' && dupSourceId) {
        const copy = await duplicateProject(dupSourceId, {
          name: name.trim() || undefined,
          folder: folder.trim() || undefined,
        });
        if (copy) {
          await openProject(copy.id);
          onClose();
        }
      }
    } catch (err) {
      pushToast('error', 'Impossible de créer le projet', (err as Error)?.message || 'Erreur inattendue.');
    } finally {
      setBusy(false);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    const ok = await importBackupFile(file, file.name);
    setBusy(false);
    e.target.value = '';
    if (ok) onClose();
  };

  const modes: Array<{ id: CreationMode; title: string; subtitle: string; icon: typeof Square }> = [
    { id: 'blank-page', title: 'B. Page vierge blanche', subtitle: 'Surface blanche 100 % vide (0 header, 0 texte, 0 section)', icon: Square },
    { id: 'blank-project', title: 'A. Projet vierge', subtitle: 'Projet complètement vide sans modèle ni contenu', icon: FilePlus2 },
    { id: 'template', title: 'C. Depuis un modèle', subtitle: 'SaaS, Portfolio, E-commerce ou Vitrine complète', icon: LayoutTemplate },
    { id: 'duplicate', title: 'D. Dupliquer un existant', subtitle: 'Copie indépendante sans altérer l’original', icon: Copy },
    { id: 'import', title: 'E. Importer sauvegarde', subtitle: 'Fichier .kadra.json ou archive complète .zip', icon: Upload },
  ];

  return (
    <Modal
      wide
      title="Créer un nouveau projet"
      subtitle="Choisissez votre point de départ. Chaque projet est totalement isolé et sauvegardé automatiquement."
      onClose={onClose}
    >
      <div className="grid grid-cols-1 md:grid-cols-12 min-h-[430px]">
        {/* Choix du type de création */}
        <div className="md:col-span-5 border-r p-4 flex flex-col gap-2" style={{ background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)' }}>
          <div className="text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--k-text-muted)' }}>
            Méthode de création
          </div>
          {modes.map((m) => {
            const Icon = m.icon;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className="p-3 rounded-xl border text-left flex items-start gap-3 transition-all cursor-pointer"
                style={{
                  background: active ? 'var(--k-accent-soft)' : 'var(--k-bg-panel)',
                  borderColor: active ? 'var(--k-accent)' : 'var(--k-border)',
                }}
              >
                <span
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{
                    background: active ? 'var(--k-accent)' : 'var(--k-bg-elevated)',
                    color: active ? '#fff' : 'var(--k-text-secondary)',
                  }}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-[12px] font-semibold" style={{ color: 'var(--k-text)' }}>{m.title}</div>
                  <div className="text-[10.5px] mt-0.5 leading-snug" style={{ color: 'var(--k-text-muted)' }}>{m.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Formulaire détaillé */}
        <div className="md:col-span-7 p-5 flex flex-col justify-between gap-4">
          {mode === 'import' ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 p-6 rounded-2xl border border-dashed" style={{ borderColor: 'var(--k-border-strong)', background: 'var(--k-bg-input)' }}>
              <input ref={fileInputRef} type="file" accept=".json,.kadra.json,.zip" className="hidden" onChange={(e) => void handleImport(e)} />
              <Upload className="w-10 h-10" style={{ color: 'var(--k-cyan)' }} />
              <div className="text-[14px] font-semibold">Importer un projet ou une archive de sauvegarde</div>
              <p className="text-[11.5px] max-w-md" style={{ color: 'var(--k-text-muted)' }}>
                Sélectionnez un fichier <code>.kadra.json</code> ou une archive complète <code>.zip</code> générée par Kadra Studio. Toutes les pages, animations, ressources et interactions seront restaurées avec un nouvel identifiant indépendant.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => fileInputRef.current?.click()}
                className="h-9 px-4 rounded-xl text-[12px] font-semibold text-white cursor-pointer"
                style={{ background: 'var(--k-accent)' }}
              >
                {busy ? 'Restauration en cours...' : 'Choisir un fichier (.json / .zip)'}
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3.5">
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-[11px]">
                  Nom du projet
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={mode === 'blank-page' ? 'Page Blanche' : mode === 'blank-project' ? 'Projet Vierge' : 'Mon nouveau site'}
                    className="k-input h-8 px-2.5 text-[12px]"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[11px]">
                  Dossier
                  <input
                    value={folder}
                    onChange={(e) => setFolder(e.target.value)}
                    placeholder="Mes projets"
                    className="k-input h-8 px-2.5 text-[12px]"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1 text-[11px]">
                Description (optionnel)
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Notes sur l’objectif du site..."
                  className="k-input h-8 px-2.5 text-[12px]"
                />
              </label>

              {mode === 'blank-page' && (
                <div className="p-3.5 rounded-xl border flex flex-col gap-3" style={{ background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)' }}>
                  <div className="flex items-center justify-between">
                    <span className="text-[11.5px] font-semibold">Dimensions initiales de la page blanche</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white text-slate-900 font-semibold border">
                      Surface blanche #FFFFFF
                    </span>
                  </div>
                  <div className="text-[10.5px]" style={{ color: 'var(--k-text-muted)' }}>
                    Contenu initial : 0 header, 0 footer, 0 texte, 0 image, 0 animation. Vous partez d’une page totalement vierge.
                  </div>
                  <select
                    value={dimPreset}
                    onChange={(e) => setDimPreset(e.target.value)}
                    className="k-input h-8 px-2 text-[11.5px]"
                  >
                    {DIMENSION_PRESETS.map((d) => (
                      <option key={d.id} value={d.id}>{d.label}</option>
                    ))}
                  </select>
                  {dimPreset === 'custom' && (
                    <div className="grid grid-cols-2 gap-2">
                      <label className="flex flex-col gap-1 text-[10.5px]">
                        Largeur (px)
                        <input type="number" min={240} max={3840} value={customW} onChange={(e) => setCustomW(Number(e.target.value) || 1200)} className="k-input h-7 px-2 font-mono-num" />
                      </label>
                      <label className="flex flex-col gap-1 text-[10.5px]">
                        Hauteur minimale (px)
                        <input type="number" min={200} max={5000} value={customH} onChange={(e) => setCustomH(Number(e.target.value) || 900)} className="k-input h-7 px-2 font-mono-num" />
                      </label>
                    </div>
                  )}
                </div>
              )}

              {mode === 'blank-project' && (
                <div className="p-3.5 rounded-xl border text-[11px]" style={{ background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)', color: 'var(--k-text-secondary)' }}>
                  <strong className="block mb-1" style={{ color: 'var(--k-text)' }}>Projet vierge intégral</strong>
                  Aucune section, aucun menu, aucun composant, aucune animation, aucune collection CMS ni variable pré-créée. Idéal pour bâtir votre architecture de zéro.
                </div>
              )}

              {mode === 'template' && (
                <div className="grid grid-cols-2 gap-2">
                  {([
                    { id: 'saas', name: 'Landing SaaS', desc: 'Hero glow, stats, services, tarifs, FAQ, contact' },
                    { id: 'portfolio', name: 'Portfolio Créatif', desc: 'Split hero, grille réalisations & contact' },
                    { id: 'ecommerce', name: 'Boutique E-Commerce', desc: 'Catalogue produits, prix promo & panier' },
                    { id: 'demo', name: 'Vitrine Démo complète', desc: 'Timeline animée + interactions incluses' },
                  ] as const).map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setTemplateChoice(tpl.id)}
                      className="p-2.5 rounded-xl border text-left cursor-pointer"
                      style={{
                        background: templateChoice === tpl.id ? 'var(--k-accent-soft)' : 'var(--k-bg-panel-alt)',
                        borderColor: templateChoice === tpl.id ? 'var(--k-accent)' : 'var(--k-border)',
                      }}
                    >
                      <div className="flex items-center gap-1.5 text-[11.5px] font-semibold">
                        <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--k-cyan)' }} />
                        {tpl.name}
                      </div>
                      <div className="text-[10px] mt-0.5" style={{ color: 'var(--k-text-muted)' }}>{tpl.desc}</div>
                    </button>
                  ))}
                </div>
              )}

              {mode === 'duplicate' && (
                <label className="flex flex-col gap-1.5 text-[11px]">
                  Projet source à dupliquer
                  <select
                    value={dupSourceId}
                    onChange={(e) => setDupSourceId(e.target.value)}
                    className="k-input h-8 px-2 text-[11.5px]"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.pages.length} page{p.pages.length > 1 ? 's' : ''})
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {mode !== 'blank-page' && mode !== 'duplicate' && (
                <div className="flex items-center gap-2">
                  <span className="text-[11px]" style={{ color: 'var(--k-text-muted)' }}>Miniature :</span>
                  <div className="flex gap-1.5">
                    {THUMB_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setThumbColor(c)}
                        className="w-6 h-6 rounded-md border-2 cursor-pointer"
                        style={{ background: c, borderColor: thumbColor === c ? '#ffffff' : 'transparent' }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {mode !== 'import' && (
            <div className="flex justify-end gap-2 pt-3 border-t" style={{ borderColor: 'var(--k-border-subtle)' }}>
              <button type="button" onClick={onClose} className="h-9 px-3.5 rounded-xl border text-[12px] cursor-pointer" style={{ borderColor: 'var(--k-border)' }}>
                Annuler
              </button>
              <button
                type="button"
                disabled={busy || (mode === 'duplicate' && !dupSourceId)}
                onClick={() => void handleCreate()}
                className="h-9 px-4 rounded-xl text-[12px] font-semibold text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
              >
                <FolderPlus className="w-4 h-4" />
                {busy ? 'Création...' : 'Créer et ouvrir dans le studio'}
              </button>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

import { useMemo, useState } from 'react';
import { Activity, Globe, MessageSquare, Palette, Plus, Trash2, Type, Upload } from 'lucide-react';
import { GOOGLE_FONTS_CATALOG } from '../../core/constants';
import { runProjectDiagnostics } from '../../core/diagnostics';
import { uid } from '../../core/utils';
import { useStudioStore } from '../../store/useStudioStore';
import { ColorPicker, Modal, ToggleSwitch } from '../ui/Primitives';

export function ProjectSettingsModal({ onClose }: { onClose: () => void }) {
  const project = useStudioStore((s) => s.project);
  const updateSettings = useStudioStore((s) => s.updateSettings);
  const [tab, setTab] = useState<'tokens' | 'fonts' | 'seo' | 'audit' | 'collab'>('audit');
  const [commentText, setCommentText] = useState('');

  const issues = useMemo(() => (project ? runProjectDiagnostics(project) : []), [project]);

  if (!project) return null;
  const s = project.settings;

  const handleUploadLocalFont = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await new Promise<string>((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result || ''));
      r.readAsDataURL(file);
    });
    const family = file.name.replace(/\.(woff2?|ttf|otf)$/i, '');
    const ext = file.name.split('.').pop()?.toLowerCase() as 'woff2' | 'woff' | 'ttf' | 'otf';
    updateSettings({
      customFonts: [...s.customFonts, { id: uid('fnt'), family, source: 'local', weights: ['400'], dataUrl, format: ext || 'woff2' }],
    });
    e.target.value = '';
  };

  return (
    <Modal wide title="Paramètres du projet & Diagnostic" subtitle="Design Tokens, Polices, SEO, Audit qualité et Architecture collaborative." onClose={onClose}>
      <div className="flex min-h-[460px]">
        {/* Tabs */}
        <div className="w-[190px] shrink-0 border-r p-2 flex flex-col gap-1" style={{ background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)' }}>
          {([
            ['audit', 'Audit & Diagnostic', Activity],
            ['tokens', 'Design Tokens', Palette],
            ['fonts', 'Polices (Fonts)', Type],
            ['seo', 'SEO & Curseur', Globe],
            ['collab', 'Collaboration', MessageSquare],
          ] as const).map(([id, lbl, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-[11.5px] text-left cursor-pointer"
              style={{
                background: tab === id ? 'var(--k-accent-soft)' : 'transparent',
                color: tab === id ? 'var(--k-accent)' : 'var(--k-text-secondary)',
                fontWeight: tab === id ? 600 : 500,
              }}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{lbl}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 p-5 overflow-y-auto flex flex-col gap-4">
          {tab === 'audit' && (
            <>
              <div className="flex items-center justify-between">
                <h3 className="text-[13px] font-semibold">Rapport automatique SEO, Accessibilité (WCAG), Responsive & Performance</h3>
                <span className="text-[11px] font-mono-num" style={{ color: 'var(--k-text-muted)' }}>{issues.length} point(s)</span>
              </div>
              {issues.length === 0 ? (
                <div className="p-6 rounded-xl border text-center text-emerald-400" style={{ borderColor: 'var(--k-emerald)' }}>
                  Excellent ! Aucune erreur ou alerte détectée.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {issues.map((iss) => (
                    <div key={iss.id} className="p-3 rounded-xl border flex flex-col gap-1" style={{ background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)' }}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-semibold flex items-center gap-2">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ background: iss.severity === 'error' ? 'var(--k-rose)' : iss.severity === 'warning' ? 'var(--k-amber)' : 'var(--k-cyan)' }}
                          />
                          {iss.title}
                        </span>
                        <span className="text-[9.5px] uppercase px-1.5 py-0.5 rounded bg-[var(--k-bg-elevated)] font-mono-num">{iss.category}</span>
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--k-text-secondary)' }}>{iss.message}</div>
                      <div className="text-[10.5px]" style={{ color: 'var(--k-cyan)' }}>💡 {iss.suggestion}</div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'tokens' && (
            <>
              <div className="flex items-center justify-between">
                <h3 className="text-[13px] font-semibold">Variables CSS globales (:root)</h3>
                <button
                  type="button"
                  onClick={() =>
                    updateSettings({
                      designTokens: [
                        ...s.designTokens,
                        { id: uid('tok'), name: 'Nouveau token', cssVar: `--custom-${s.designTokens.length + 1}`, category: 'color', value: '#6366f1' },
                      ],
                    })
                  }
                  className="h-7 px-2.5 rounded-md text-white text-[11px] flex items-center gap-1 cursor-pointer"
                  style={{ background: 'var(--k-accent)' }}
                >
                  <Plus className="w-3.5 h-3.5" /> Ajouter
                </button>
              </div>
              <div className="flex flex-col gap-2">
                {s.designTokens.map((tk) => (
                  <div key={tk.id} className="grid grid-cols-12 gap-2 items-center p-2 rounded-lg border" style={{ background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)' }}>
                    <input
                      value={tk.name}
                      onChange={(e) => updateSettings({ designTokens: s.designTokens.map((x) => (x.id === tk.id ? { ...x, name: e.target.value } : x)) })}
                      className="k-input h-6 px-2 text-[11px] col-span-3"
                    />
                    <input
                      value={tk.cssVar}
                      onChange={(e) => updateSettings({ designTokens: s.designTokens.map((x) => (x.id === tk.id ? { ...x, cssVar: e.target.value } : x)) })}
                      className="k-input h-6 px-2 text-[11px] font-mono-num col-span-4"
                    />
                    <div className="col-span-4">
                      {tk.category === 'color' ? (
                        <ColorPicker
                          value={tk.value}
                          onChange={(v) => updateSettings({ designTokens: s.designTokens.map((x) => (x.id === tk.id ? { ...x, value: v } : x)) })}
                        />
                      ) : (
                        <input
                          value={tk.value}
                          onChange={(e) => updateSettings({ designTokens: s.designTokens.map((x) => (x.id === tk.id ? { ...x, value: e.target.value } : x)) })}
                          className="k-input h-6 w-full px-2 text-[11px] font-mono-num"
                        />
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => updateSettings({ designTokens: s.designTokens.filter((x) => x.id !== tk.id) })}
                      className="col-span-1 text-rose-400 flex justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'fonts' && (
            <>
              <div className="flex items-center justify-between">
                <h3 className="text-[13px] font-semibold">Polices actives ({s.customFonts.length})</h3>
                <label className="h-7 px-2.5 rounded-md border text-[11px] flex items-center gap-1.5 hover:bg-[var(--k-bg-hover)] cursor-pointer" style={{ borderColor: 'var(--k-border-strong)' }}>
                  <Upload className="w-3.5 h-3.5" /> Importer WOFF2 / TTF
                  <input type="file" accept=".woff,.woff2,.ttf,.otf" className="hidden" onChange={(e) => void handleUploadLocalFont(e)} />
                </label>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {GOOGLE_FONTS_CATALOG.map((gf) => {
                  const active = s.customFonts.some((f) => f.family === gf.family);
                  return (
                    <button
                      key={gf.family}
                      type="button"
                      onClick={() => {
                        if (active) {
                          updateSettings({ customFonts: s.customFonts.filter((f) => f.family !== gf.family) });
                        } else {
                          updateSettings({
                            customFonts: [...s.customFonts, { id: uid('fnt'), family: gf.family, source: 'google', weights: gf.weights }],
                          });
                        }
                      }}
                      className="px-2.5 py-1.5 rounded-lg border text-[11px] cursor-pointer"
                      style={{
                        background: active ? 'var(--k-accent-soft)' : 'var(--k-bg-panel-alt)',
                        borderColor: active ? 'var(--k-accent)' : 'var(--k-border)',
                        color: active ? 'var(--k-accent)' : 'var(--k-text-secondary)',
                      }}
                    >
                      {active ? '✓ ' : '+ '}{gf.family}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'seo' && (
            <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1 text-[11px]">
                Titre global du site
                <input value={s.siteTitle} onChange={(e) => updateSettings({ siteTitle: e.target.value })} className="k-input h-8 px-2.5" />
              </label>
              <label className="flex flex-col gap-1 text-[11px]">
                URL de base (canonique / sitemap)
                <input value={s.baseUrl} onChange={(e) => updateSettings({ baseUrl: e.target.value })} className="k-input h-8 px-2.5 font-mono-num" />
              </label>
              <label className="flex flex-col gap-1 text-[11px]">
                Curseur personnalisé sur le site exporté
                <select value={s.customCursor || 'none'} onChange={(e) => updateSettings({ customCursor: e.target.value as typeof s.customCursor })} className="k-input h-8 px-2">
                  <option value="none">Curseur système standard</option>
                  <option value="dot">Point lumineux</option>
                  <option value="ring">Anneau fluide</option>
                  <option value="spotlight">Halo spotlight</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-[11px]">
                robots.txt
                <textarea value={s.robotsTxt} onChange={(e) => updateSettings({ robotsTxt: e.target.value })} rows={4} className="k-input p-2 font-mono-num text-[11px]" />
              </label>
              <ToggleSwitch checked={s.enableSmoothScroll} onChange={(v) => updateSettings({ enableSmoothScroll: v })} label="Activer le défilement fluide (smooth scroll)" />
              <ToggleSwitch checked={s.enableReducedMotionSupport} onChange={(v) => updateSettings({ enableReducedMotionSupport: v })} label="Respecter prefers-reduced-motion (accessibilité)" />
            </div>
          )}

          {tab === 'collab' && (
            <div className="flex flex-col gap-3">
              <div className="p-3 rounded-xl border text-[11px] leading-relaxed" style={{ borderColor: 'var(--k-cyan)', background: 'rgba(34,211,238,0.06)', color: 'var(--k-text-secondary)' }}>
                <strong style={{ color: 'var(--k-cyan)' }}>Architecture prête pour la collaboration :</strong>{' '}
                Le logiciel fonctionne 100% hors-ligne aujourd’hui. La synchronisation temps réel multi-utilisateurs, les rôles serveur et les liens de partage nécessitent un backend WebSocket + PostgreSQL (prérequis documentés). Les annotations locales ci-dessous fonctionnent dès maintenant et sont sauvegardées avec le projet.
              </div>
              <div className="flex gap-2">
                <input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Ajouter un commentaire / note sur le projet..."
                  className="k-input flex-1 h-8 px-2.5 text-[11.5px]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!commentText.trim()) return;
                    updateSettings({
                      collaborationStub: {
                        ...s.collaborationStub,
                        comments: [
                          { id: uid('cm'), author: 'Propriétaire (local)', text: commentText.trim(), pageId: project.activePageId, createdAt: Date.now() },
                          ...s.collaborationStub.comments,
                        ],
                      },
                    });
                    setCommentText('');
                  }}
                  className="h-8 px-3 rounded-lg text-white text-[11.5px] font-medium cursor-pointer"
                  style={{ background: 'var(--k-accent)' }}
                >
                  Ajouter
                </button>
              </div>
              <div className="flex flex-col gap-2">
                {s.collaborationStub.comments.map((c) => (
                  <div key={c.id} className="p-2.5 rounded-lg border text-[11px]" style={{ background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)' }}>
                    <div className="flex justify-between text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
                      <strong style={{ color: 'var(--k-text)' }}>{c.author}</strong>
                      <span>{new Date(c.createdAt).toLocaleString('fr-FR')}</span>
                    </div>
                    <div className="mt-1">{c.text}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

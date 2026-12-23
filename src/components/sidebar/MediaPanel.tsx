import { useRef, useState } from 'react';
import { Crop, Film, FileAudio, Image as ImageIcon, Search, Sparkles, Trash2, Upload, Type } from 'lucide-react';
import { formatBytes, uid } from '../../core/utils';
import { selectActivePage, useStudioStore } from '../../store/useStudioStore';
import type { MediaAsset, MediaType } from '../../types/studio';

function detectMediaType(file: File): MediaType {
  if (file.type.includes('svg')) return 'svg';
  if (file.type.startsWith('image/')) return 'image';
  if (file.type.startsWith('video/')) return 'video';
  if (file.type.startsWith('audio/')) return 'audio';
  if (/\.(woff2?|ttf|otf)$/i.test(file.name)) return 'font';
  return 'lottie';
}

export function MediaPanel() {
  const project = useStudioStore((s) => s.project);
  const page = useStudioStore(selectActivePage);
  const addAsset = useStudioStore((s) => s.addAsset);
  const deleteAsset = useStudioStore((s) => s.deleteAsset);
  const addElement = useStudioStore((s) => s.addElement);
  const updateNodeContent = useStudioStore((s) => s.updateNodeContent);
  const selectedIds = useStudioStore((s) => s.selectedNodeIds);
  const setActiveModal = useStudioStore((s) => s.setActiveModal);

  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  if (!project || !page) return null;

  const usedAssetIds = new Set<string>();
  project.pages.forEach((p) =>
    Object.values(p.nodes).forEach((n) => {
      if (n.content.assetId) usedAssetIds.add(n.content.assetId);
    })
  );

  const handleFiles = async (files: FileList | null) => {
    if (!files) return;
    for (const file of Array.from(files)) {
      const mType = detectMediaType(file);
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.readAsDataURL(file);
      });
      const asset: MediaAsset = {
        id: uid('ast'),
        name: file.name,
        folder: '/',
        type: mType,
        mimeType: file.type || 'application/octet-stream',
        size: file.size,
        alt: file.name.replace(/\.[^.]+$/, ''),
        url: dataUrl,
        isDataUrl: true,
        createdAt: Date.now(),
        tags: [],
      };
      addAsset(asset);
    }
  };

  const applyAsset = (asset: MediaAsset) => {
    const sel = selectedIds[0] ? page.nodes[selectedIds[0]] : null;
    if (sel && ['image', 'masked-image', 'overlay-image', 'video', 'bg-video', 'audio'].includes(sel.type)) {
      updateNodeContent(sel.id, { src: asset.url, assetId: asset.id });
    } else if (asset.type === 'image' || asset.type === 'svg') {
      addElement('image', undefined, {
        name: asset.name,
        content: { src: asset.url, assetId: asset.id },
        accessibility: { alt: asset.alt },
      });
    } else if (asset.type === 'video') {
      addElement('video', undefined, { name: asset.name, content: { src: asset.url, assetId: asset.id, controls: true } });
    } else if (asset.type === 'audio') {
      addElement('audio', undefined, { name: asset.name, content: { src: asset.url, assetId: asset.id, text: asset.name } });
    }
  };

  const visible = project.assets.filter((a) => {
    if (filterType === 'unused' && usedAssetIds.has(a.id)) return false;
    if (filterType !== 'all' && filterType !== 'unused' && a.type !== filterType) return false;
    if (query && !a.name.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="p-2.5 flex flex-col gap-3">
      {/* Zone drag-and-drop */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); void handleFiles(e.dataTransfer.files); }}
        onClick={() => inputRef.current?.click()}
        className="p-4 rounded-xl border border-dashed text-center cursor-pointer transition-colors flex flex-col items-center gap-1.5"
        style={{
          borderColor: dragOver ? 'var(--k-cyan)' : 'var(--k-border-strong)',
          background: dragOver ? 'rgba(34,211,238,0.1)' : 'var(--k-bg-panel)',
        }}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*,video/*,audio/*,.woff,.woff2,.ttf,.otf,.json,.svg"
          className="hidden"
          onChange={(e) => { void handleFiles(e.target.files); e.target.value = ''; }}
        />
        <Upload className="w-5 h-5" style={{ color: 'var(--k-accent)' }} />
        <div className="text-[11px] font-medium">Importer des médias</div>
        <div className="text-[9.5px]" style={{ color: 'var(--k-text-muted)' }}>
          PNG, JPG, WebP, SVG, GIF, MP4, MP3, WOFF2, Lottie JSON
        </div>
      </div>

      {/* Filtres */}
      <div className="flex flex-col gap-1.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2 top-1.5 opacity-50" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher un fichier..." className="k-input w-full h-6 pl-7 pr-2 text-[11px]" />
        </div>
        <div className="flex flex-wrap gap-1">
          {[
            ['all', 'Tous'],
            ['image', 'Images'],
            ['video', 'Vidéos'],
            ['audio', 'Audio'],
            ['font', 'Polices'],
            ['unused', 'Inutilisés'],
          ].map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilterType(k)}
              className="text-[9.5px] px-1.5 py-0.5 rounded border cursor-pointer"
              style={{
                background: filterType === k ? 'var(--k-accent-soft)' : 'transparent',
                borderColor: filterType === k ? 'var(--k-accent)' : 'var(--k-border)',
                color: filterType === k ? 'var(--k-accent)' : 'var(--k-text-muted)',
              }}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="text-[10.5px] text-center py-6" style={{ color: 'var(--k-text-muted)' }}>
          Aucun média dans cette vue.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {visible.map((a) => {
            const unused = !usedAssetIds.has(a.id);
            return (
              <div
                key={a.id}
                className="rounded-lg border overflow-hidden group flex flex-col"
                style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}
              >
                <button
                  type="button"
                  onClick={() => applyAsset(a)}
                  className="h-20 w-full flex items-center justify-center overflow-hidden k-checkerboard cursor-pointer relative"
                  title="Cliquer pour insérer ou appliquer à la sélection"
                >
                  {a.type === 'image' || a.type === 'svg' ? (
                    <img src={a.url} alt={a.alt} className="w-full h-full object-cover" />
                  ) : a.type === 'video' ? (
                    <Film className="w-6 h-6 opacity-70" />
                  ) : a.type === 'audio' ? (
                    <FileAudio className="w-6 h-6 opacity-70" />
                  ) : a.type === 'font' ? (
                    <Type className="w-6 h-6 opacity-70" />
                  ) : (
                    <Sparkles className="w-6 h-6 opacity-70" />
                  )}
                  {unused && (
                    <span className="absolute top-1 left-1 text-[8px] px-1 rounded bg-amber-500/90 text-black font-bold">
                      Inutilisé
                    </span>
                  )}
                </button>
                <div className="p-1.5 flex items-center justify-between gap-1">
                  <div className="min-w-0">
                    <div className="text-[10px] font-medium truncate">{a.name}</div>
                    <div className="text-[9px] font-mono-num" style={{ color: 'var(--k-text-muted)' }}>
                      {formatBytes(a.size)}
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    {a.type === 'image' && (
                      <button
                        type="button"
                        onClick={() => setActiveModal('image-editor', a.id)}
                        className="p-1 rounded hover:bg-[var(--k-bg-hover)] cursor-pointer"
                        title="Rogner / Redimensionner / Optimiser"
                      >
                        <Crop className="w-3 h-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteAsset(a.id)}
                      className="p-1 rounded hover:bg-rose-500/20 text-rose-400 cursor-pointer"
                      title="Supprimer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="text-[9.5px] flex items-center gap-1 pt-1" style={{ color: 'var(--k-text-muted)' }}>
        <ImageIcon className="w-3 h-3" />
        <span>Les médias importés sont inclus automatiquement dans l’export ZIP.</span>
      </div>
    </div>
  );
}

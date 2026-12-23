import { useEffect, useRef, useState } from 'react';
import { useStudioStore } from '../../store/useStudioStore';
import { Modal } from '../ui/Primitives';

export function ImageEditorModal({ onClose }: { onClose: () => void }) {
  const project = useStudioStore((s) => s.project);
  const assetId = useStudioStore((s) => s.editingAssetId);
  const replaceAssetEverywhere = useStudioStore((s) => s.replaceAssetEverywhere);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const asset = project?.assets.find((a) => a.id === assetId);
  const [scale, setScale] = useState(100);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [quality, setQuality] = useState(0.86);
  const [outFmt, setOutFmt] = useState<'image/webp' | 'image/jpeg' | 'image/png'>('image/webp');

  useEffect(() => {
    if (!asset || !canvasRef.current) return;
    const img = new Image();
    img.onload = () => {
      const c = canvasRef.current!;
      const w = Math.max(32, Math.round((img.width * scale) / 100));
      const h = Math.max(32, Math.round((img.height * scale) / 100));
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d')!;
      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%)`;
      ctx.drawImage(img, 0, 0, w, h);
    };
    img.src = asset.url;
  }, [asset, scale, brightness, contrast, saturate]);

  if (!asset) return null;

  const handleSave = () => {
    const c = canvasRef.current;
    if (!c) return;
    const dataUrl = c.toDataURL(outFmt, quality);
    const ext = outFmt === 'image/webp' ? 'webp' : outFmt === 'image/jpeg' ? 'jpg' : 'png';
    replaceAssetEverywhere(asset.id, {
      ...asset,
      name: asset.name.replace(/\.[^.]+$/, `.${ext}`),
      mimeType: outFmt,
      url: dataUrl,
      size: Math.round((dataUrl.length * 3) / 4),
      width: c.width,
      height: c.height,
      isDataUrl: true,
    });
    onClose();
  };

  return (
    <Modal title={`Optimiser / Convertir — ${asset.name}`} subtitle="Redimensionnement, filtres et conversion WebP / JPG / PNG directement dans le navigateur." onClose={onClose}>
      <div className="p-5 flex flex-col gap-4">
        <div className="max-h-[280px] overflow-auto flex items-center justify-center p-2 rounded-xl border k-checkerboard" style={{ borderColor: 'var(--k-border)' }}>
          <canvas ref={canvasRef} className="max-w-full max-h-[260px] rounded" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px]">
          <label className="flex flex-col gap-1">Échelle ({scale}%)<input type="range" min={10} max={150} value={scale} onChange={(e) => setScale(Number(e.target.value))} /></label>
          <label className="flex flex-col gap-1">Luminosité ({brightness}%)<input type="range" min={50} max={150} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} /></label>
          <label className="flex flex-col gap-1">Contraste ({contrast}%)<input type="range" min={50} max={150} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} /></label>
          <label className="flex flex-col gap-1">Saturation ({saturate}%)<input type="range" min={0} max={200} value={saturate} onChange={(e) => setSaturate(Number(e.target.value))} /></label>
        </div>
        <div className="flex items-center justify-between gap-3 pt-2 border-t" style={{ borderColor: 'var(--k-border-subtle)' }}>
          <div className="flex items-center gap-2 text-[11px]">
            <select value={outFmt} onChange={(e) => setOutFmt(e.target.value as typeof outFmt)} className="k-input h-7 px-2">
              <option value="image/webp">WebP (optimal)</option>
              <option value="image/jpeg">JPEG</option>
              <option value="image/png">PNG</option>
            </select>
            <span>Qualité {Math.round(quality * 100)}%</span>
            <input type="range" min={0.4} max={1} step={0.02} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-24" />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="h-8 px-3 rounded-lg border text-[11.5px] cursor-pointer" style={{ borderColor: 'var(--k-border)' }}>Annuler</button>
            <button type="button" onClick={handleSave} className="h-8 px-4 rounded-lg text-white text-[11.5px] font-semibold cursor-pointer" style={{ background: 'var(--k-accent)' }}>
              Remplacer partout
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

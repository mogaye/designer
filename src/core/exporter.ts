import JSZip from 'jszip';
import type { DiagnosticIssue, ExportOptions, StudioProject } from '../types/studio';
import { generateDeployConfig, generateProjectFiles } from './codeGenerator';
import { runProjectDiagnostics } from './diagnostics';
import { downloadBlob, slugify } from './utils';

export interface ExportPreCheck {
  filesCount: number;
  estimatedSizeBytes: number;
  issues: DiagnosticIssue[];
  errorsCount: number;
  warningsCount: number;
}

export function preCheckExport(project: StudioProject, options: ExportOptions): ExportPreCheck {
  const files = generateProjectFiles(project, options);
  const issues = runProjectDiagnostics(project);
  const codeBytes = files.reduce((sum, f) => sum + new Blob([f.content]).size, 0);
  const assetBytes = project.assets.reduce((sum, a) => sum + (a.size || 0), 0);
  return {
    filesCount: files.length + (options.scope === 'project' || options.scope === 'assets' ? project.assets.length : 0),
    estimatedSizeBytes: codeBytes + (options.includeUnusedAssets ? assetBytes : Math.round(assetBytes * 0.7)),
    issues,
    errorsCount: issues.filter((i) => i.severity === 'error').length,
    warningsCount: issues.filter((i) => i.severity === 'warning').length,
  };
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array | null {
  const parts = dataUrl.split(',');
  if (parts.length < 2) return null;
  if (parts[0].includes('base64')) {
    const bin = atob(parts[1]);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  }
  return new TextEncoder().encode(decodeURIComponent(parts[1]));
}

export async function exportProjectAsZip(
  project: StudioProject,
  options: ExportOptions
): Promise<{ filename: string; fileCount: number }> {
  const zip = new JSZip();
  const rootFolderName = slugify(project.name) || 'kadra-site';
  const root = zip.folder(rootFolderName)!;
  let fileCount = 0;

  if (options.scope !== 'assets') {
    const files = generateProjectFiles(project, options);
    files.forEach((f) => {
      root.file(f.path, f.content);
      fileCount += 1;
    });

    // Fichiers de déploiement si cible configurée
    if (project.settings.publishTarget.provider !== 'zip') {
      const cfg = generateDeployConfig(project.settings.publishTarget.provider, project);
      root.file(cfg.path, cfg.content);
      fileCount += 1;
    }
  }

  // Inclusion des assets binaires utilisés (ou tous)
  if (options.scope === 'project' || options.scope === 'assets' || options.scope === 'page') {
    const usedIds = new Set<string>();
    project.pages.forEach((p) => {
      Object.values(p.nodes).forEach((n) => {
        if (n.content.assetId) usedIds.add(n.content.assetId);
      });
    });

    for (const asset of project.assets) {
      if (!options.includeUnusedAssets && options.scope !== 'assets' && !usedIds.has(asset.id)) {
        continue;
      }
      const subDir =
        asset.type === 'image' || asset.type === 'svg'
          ? 'assets/images'
          : asset.type === 'video'
            ? 'assets/videos'
            : asset.type === 'audio'
              ? 'assets/audio'
              : asset.type === 'font'
                ? 'assets/fonts'
                : 'assets/icons';
      if (asset.url.startsWith('data:')) {
        const bytes = dataUrlToUint8Array(asset.url);
        if (bytes) {
          root.file(`${subDir}/${slugify(asset.name)}`, bytes);
          fileCount += 1;
        }
      }
    }
  }

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  const filename = `${rootFolderName}-${options.format}.zip`;
  downloadBlob(blob, filename);
  return { filename, fileCount };
}

export function exportProjectJsonFile(project: StudioProject): void {
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
  downloadBlob(blob, `${slugify(project.name)}.kadra.json`);
}

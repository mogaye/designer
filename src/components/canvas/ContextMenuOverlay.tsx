import {
  ArrowDownToLine,
  ArrowUpToLine,
  Clipboard,
  Component,
  Copy,
  EyeOff,
  Lock,
  Paintbrush,
  Sparkles,
  Trash2,
  Ungroup,
} from 'lucide-react';
import { selectActivePage, useStudioStore } from '../../store/useStudioStore';

export function ContextMenuOverlay() {
  const cm = useStudioStore((s) => s.contextMenu);
  const page = useStudioStore(selectActivePage);
  const setContextMenu = useStudioStore((s) => s.setContextMenu);
  const duplicateNodes = useStudioStore((s) => s.duplicateNodes);
  const copyNodes = useStudioStore((s) => s.copyNodes);
  const pasteNodes = useStudioStore((s) => s.pasteNodes);
  const copyStyles = useStudioStore((s) => s.copyStyles);
  const pasteStyles = useStudioStore((s) => s.pasteStyles);
  const deleteNodes = useStudioStore((s) => s.deleteNodes);
  const updateNode = useStudioStore((s) => s.updateNode);
  const reorderNodeZ = useStudioStore((s) => s.reorderNodeZ);
  const createComponent = useStudioStore((s) => s.createComponentFromNode);
  const ungroupNode = useStudioStore((s) => s.ungroupNode);
  const setActiveLeftTool = useStudioStore((s) => s.setActiveLeftTool);
  const clipboardStyles = useStudioStore((s) => s.clipboardStyles);
  const clipboardNodes = useStudioStore((s) => s.clipboardNodes);

  if (!cm || !cm.nodeId || !page) return null;
  const node = page.nodes[cm.nodeId];
  if (!node) return null;
  const isRoot = node.id === page.rootNodeId;

  const close = () => setContextMenu(null);

  const items = [
    { icon: Copy, label: 'Dupliquer', disabled: isRoot, action: () => duplicateNodes([node.id]) },
    { icon: Copy, label: 'Copier élément', disabled: isRoot, action: () => copyNodes([node.id]) },
    { icon: Clipboard, label: 'Coller dans', disabled: !clipboardNodes, action: () => pasteNodes(node.id) },
    { icon: Paintbrush, label: 'Copier les styles', disabled: false, action: () => copyStyles(node.id) },
    { icon: Paintbrush, label: 'Coller les styles', disabled: !clipboardStyles, action: () => pasteStyles([node.id]) },
    { icon: ArrowUpToLine, label: 'Mettre au premier plan', disabled: isRoot, action: () => reorderNodeZ(node.id, 'front') },
    { icon: ArrowDownToLine, label: 'Mettre en arrière-plan', disabled: isRoot, action: () => reorderNodeZ(node.id, 'back') },
    { icon: Component, label: 'Convertir en composant', disabled: isRoot, action: () => createComponent(node.id, node.name, 'global') },
    { icon: Sparkles, label: 'Ajouter une animation', disabled: isRoot, action: () => setActiveLeftTool('animations') },
    ...(node.type === 'group' ? [{ icon: Ungroup, label: 'Dégrouper', disabled: false, action: () => ungroupNode(node.id) }] : []),
    { icon: Lock, label: node.locked ? 'Déverrouiller' : 'Verrouiller', disabled: isRoot, action: () => updateNode(node.id, { locked: !node.locked }) },
    { icon: EyeOff, label: node.hidden ? 'Afficher' : 'Masquer', disabled: isRoot, action: () => updateNode(node.id, { hidden: !node.hidden }) },
    { icon: Trash2, label: 'Supprimer', disabled: isRoot, danger: true, action: () => deleteNodes([node.id]) },
  ];

  return (
    <div className="fixed inset-0 z-[150]" onClick={close} onContextMenu={(e) => { e.preventDefault(); close(); }}>
      <div
        className="fixed w-56 rounded-xl border shadow-2xl p-1.5 flex flex-col gap-0.5"
        style={{
          left: Math.min(window.innerWidth - 240, cm.x),
          top: Math.min(window.innerHeight - 380, cm.y),
          background: 'var(--k-bg-panel)',
          borderColor: 'var(--k-border-strong)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider truncate border-b mb-0.5" style={{ borderColor: 'var(--k-border-subtle)', color: 'var(--k-text-muted)' }}>
          {node.name}
        </div>
        {items.map((it) => {
          const Icon = it.icon;
          return (
            <button
              key={it.label}
              type="button"
              disabled={it.disabled}
              onClick={() => {
                it.action();
                close();
              }}
              className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-[11px] text-left hover:bg-[var(--k-bg-hover)] disabled:opacity-30 cursor-pointer disabled:cursor-default"
              style={{ color: (it as { danger?: boolean }).danger ? 'var(--k-rose)' : 'var(--k-text)' }}
            >
              <Icon className="w-3.5 h-3.5 opacity-80" />
              <span>{it.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

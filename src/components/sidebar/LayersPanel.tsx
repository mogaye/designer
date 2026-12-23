import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  Group,
  Lock,
  Search,
  Trash2,
  Ungroup,
  Unlock,
  Box,
  Sparkles,
} from 'lucide-react';
import { selectActivePage, useStudioStore } from '../../store/useStudioStore';

export function LayersPanel() {
  const page = useStudioStore(selectActivePage);
  const selectedIds = useStudioStore((s) => s.selectedNodeIds);
  const selectNodes = useStudioStore((s) => s.selectNodes);
  const updateNode = useStudioStore((s) => s.updateNode);
  const deleteNodes = useStudioStore((s) => s.deleteNodes);
  const duplicateNodes = useStudioStore((s) => s.duplicateNodes);
  const groupNodes = useStudioStore((s) => s.groupNodes);
  const ungroupNode = useStudioStore((s) => s.ungroupNode);
  const reparentNode = useStudioStore((s) => s.reparentNode);

  const [query, setQuery] = useState('');
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState('');

  if (!page) return null;

  const matchesQuery = (id: string): boolean => {
    if (!query.trim()) return true;
    const node = page.nodes[id];
    if (!node) return false;
    if (node.name.toLowerCase().includes(query.toLowerCase())) return true;
    return node.childrenIds.some(matchesQuery);
  };

  const renderTree = (id: string, depth = 0) => {
    const node = page.nodes[id];
    if (!node || !matchesQuery(id)) return null;
    const isSel = selectedIds.includes(id);
    const hasChildren = node.childrenIds.length > 0;
    const isDrop = dropTargetId === id;

    return (
      <div key={id}>
        <div
          draggable={id !== page.rootNodeId}
          onDragStart={(e) => {
            e.stopPropagation();
            setDragId(id);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (dragId && dragId !== id) setDropTargetId(id);
          }}
          onDragLeave={() => setDropTargetId(null)}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (dragId && dragId !== id) {
              reparentNode(dragId, id);
            }
            setDragId(null);
            setDropTargetId(null);
          }}
          onClick={(e) => selectNodes([id], e.shiftKey || e.metaKey || e.ctrlKey)}
          onDoubleClick={() => {
            setRenamingId(id);
            setRenameVal(node.name);
          }}
          className="flex items-center gap-1 pr-1.5 h-[26px] text-[11px] cursor-pointer group border-l-2 transition-colors"
          style={{
            paddingLeft: `${8 + depth * 12}px`,
            background: isSel ? 'var(--k-accent-soft)' : isDrop ? 'rgba(34,211,238,0.16)' : 'transparent',
            borderLeftColor: isSel ? 'var(--k-accent)' : isDrop ? 'var(--k-cyan)' : 'transparent',
            color: node.hidden ? 'var(--k-text-muted)' : isSel ? 'var(--k-text)' : 'var(--k-text-secondary)',
            opacity: node.hidden ? 0.55 : 1,
          }}
        >
          {hasChildren ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                updateNode(id, { collapsed: !node.collapsed }, 'Replier calque', true);
              }}
              className="w-3.5 h-3.5 flex items-center justify-center shrink-0"
            >
              {node.collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          ) : (
            <span className="w-3.5 shrink-0" />
          )}

          <Box className="w-3 h-3 shrink-0 opacity-60" />

          {renamingId === id ? (
            <input
              autoFocus
              value={renameVal}
              onChange={(e) => setRenameVal(e.target.value)}
              onBlur={() => {
                if (renameVal.trim()) updateNode(id, { name: renameVal.trim() }, 'Renommer calque');
                setRenamingId(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  if (renameVal.trim()) updateNode(id, { name: renameVal.trim() }, 'Renommer calque');
                  setRenamingId(null);
                }
                if (e.key === 'Escape') setRenamingId(null);
              }}
              className="k-input h-5 px-1 text-[11px] flex-1 min-w-0"
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <span className="truncate flex-1">{node.name}</span>
          )}

          {node.animations.length > 0 && (
            <span title={`${node.animations.length} animation(s)`}>
              <Sparkles className="w-2.5 h-2.5 shrink-0" style={{ color: 'var(--k-cyan)' }} />
            </span>
          )}

          {id !== page.rootNodeId && (
            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  updateNode(id, { hidden: !node.hidden }, 'Masquer/Afficher');
                }}
                className="p-0.5 rounded hover:bg-[var(--k-bg-hover)]"
                title={node.hidden ? 'Afficher' : 'Masquer'}
              >
                {node.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  updateNode(id, { locked: !node.locked }, 'Verrouiller/Déverrouiller');
                }}
                className="p-0.5 rounded hover:bg-[var(--k-bg-hover)]"
                title={node.locked ? 'Déverrouiller' : 'Verrouiller'}
              >
                {node.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
              </button>
            </div>
          )}
        </div>

        {hasChildren && !node.collapsed && node.childrenIds.map((cid) => renderTree(cid, depth + 1))}
      </div>
    );
  };

  const singleSel = selectedIds.length === 1 ? page.nodes[selectedIds[0]] : null;

  return (
    <div className="flex flex-col h-full">
      <div className="p-2 border-b flex flex-col gap-2" style={{ borderColor: 'var(--k-border-subtle)' }}>
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2 top-1.5 opacity-50" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrer les calques..."
            className="k-input w-full h-6 pl-7 pr-2 text-[11px]"
          />
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={selectedIds.length < 2}
            onClick={() => groupNodes(selectedIds)}
            className="flex-1 h-6 rounded border text-[10px] flex items-center justify-center gap-1 disabled:opacity-35 hover:bg-[var(--k-bg-hover)] cursor-pointer"
            style={{ borderColor: 'var(--k-border)' }}
            title="Grouper la multi-sélection (Ctrl+G)"
          >
            <Group className="w-3 h-3" /> Grouper
          </button>
          <button
            type="button"
            disabled={!singleSel || singleSel.type !== 'group'}
            onClick={() => singleSel && ungroupNode(singleSel.id)}
            className="flex-1 h-6 rounded border text-[10px] flex items-center justify-center gap-1 disabled:opacity-35 hover:bg-[var(--k-bg-hover)] cursor-pointer"
            style={{ borderColor: 'var(--k-border)' }}
            title="Dégrouper"
          >
            <Ungroup className="w-3 h-3" /> Dégrouper
          </button>
          <button
            type="button"
            disabled={!selectedIds.length}
            onClick={() => duplicateNodes(selectedIds)}
            className="w-6 h-6 rounded border flex items-center justify-center disabled:opacity-35 hover:bg-[var(--k-bg-hover)] cursor-pointer"
            style={{ borderColor: 'var(--k-border)' }}
            title="Dupliquer"
          >
            <Copy className="w-3 h-3" />
          </button>
          <button
            type="button"
            disabled={!selectedIds.length}
            onClick={() => deleteNodes(selectedIds)}
            className="w-6 h-6 rounded border flex items-center justify-center disabled:opacity-35 hover:bg-rose-500/20 text-rose-400 cursor-pointer"
            style={{ borderColor: 'var(--k-border)' }}
            title="Supprimer"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-1">{renderTree(page.rootNodeId)}</div>
    </div>
  );
}

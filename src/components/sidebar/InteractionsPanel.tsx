import { useState } from 'react';
import { Plus, Trash2, Workflow, Variable } from 'lucide-react';
import { uid } from '../../core/utils';
import { selectActivePage, useStudioStore } from '../../store/useStudioStore';
import type { ConditionOperator, InteractionActionType, InteractionEvent } from '../../types/studio';

const EVENTS: Array<{ id: InteractionEvent; label: string }> = [
  { id: 'click', label: 'Au clic' },
  { id: 'dblclick', label: 'Au double-clic' },
  { id: 'mouseenter', label: 'Au survol' },
  { id: 'mouseleave', label: 'Sortie survol' },
  { id: 'scroll', label: 'Au scroll' },
  { id: 'viewportEnter', label: 'Entrée écran' },
  { id: 'viewportExit', label: 'Sortie écran' },
  { id: 'load', label: 'Au chargement' },
  { id: 'delay', label: 'Après un délai' },
  { id: 'submit', label: 'Soumission form.' },
  { id: 'custom', label: 'Événement perso' },
];

const ACTIONS: Array<{ id: InteractionActionType; label: string }> = [
  { id: 'show', label: 'Afficher élément' },
  { id: 'hide', label: 'Masquer élément' },
  { id: 'toggle', label: 'Basculer visibilité' },
  { id: 'move', label: 'Déplacer (X,Y)' },
  { id: 'resize', label: 'Redimensionner' },
  { id: 'setColor', label: 'Changer couleur' },
  { id: 'setText', label: 'Modifier texte' },
  { id: 'playAnimation', label: 'Lancer animation' },
  { id: 'stopAnimation', label: 'Arrêter animation' },
  { id: 'changeImage', label: 'Changer image' },
  { id: 'openModal', label: 'Ouvrir popup/modal' },
  { id: 'closeModal', label: 'Fermer popup/modal' },
  { id: 'openLink', label: 'Ouvrir lien' },
  { id: 'navigatePage', label: 'Changer de page' },
  { id: 'scrollToSection', label: 'Scroll vers section' },
  { id: 'setVariable', label: 'Définir variable' },
  { id: 'computeVariable', label: 'Calculer variable' },
  { id: 'addClass', label: 'Ajouter classe CSS' },
  { id: 'removeClass', label: 'Retirer classe CSS' },
  { id: 'setState', label: 'Activer un état' },
  { id: 'clearState', label: 'Désactiver état' },
  { id: 'showToast', label: 'Afficher notification' },
];

const OPS: Array<{ id: ConditionOperator; label: string }> = [
  { id: 'eq', label: 'est égal à' },
  { id: 'neq', label: 'différent de' },
  { id: 'gt', label: 'supérieur à' },
  { id: 'lt', label: 'inférieur à' },
  { id: 'contains', label: 'contient' },
  { id: 'isVisible', label: 'est visible' },
  { id: 'isFormValid', label: 'formulaire valide' },
  { id: 'isLoggedIn', label: 'connecté' },
];

export function InteractionsPanel() {
  const project = useStudioStore((s) => s.project);
  const page = useStudioStore(selectActivePage);
  const selectedIds = useStudioStore((s) => s.selectedNodeIds);
  const addRule = useStudioStore((s) => s.addInteractionRule);
  const updateRule = useStudioStore((s) => s.updateInteractionRule);
  const deleteRule = useStudioStore((s) => s.deleteInteractionRule);
  const addVariable = useStudioStore((s) => s.addVariable);
  const updateVariable = useStudioStore((s) => s.updateVariable);
  const deleteVariable = useStudioStore((s) => s.deleteVariable);

  const [tab, setTab] = useState<'rules' | 'vars'>('rules');
  const [newVarName, setNewVarName] = useState('');

  if (!project || !page) return null;
  const allNodes = Object.values(page.nodes);

  const handleAddRule = () => {
    const src = selectedIds[0] || allNodes.find((n) => n.type === 'button')?.id || page.rootNodeId;
    addRule({
      id: uid('int'),
      name: `Règle ${page.interactions.length + 1}`,
      enabled: true,
      sourceNodeId: src,
      event: 'click',
      conditions: [],
      actions: [{ id: uid('act'), type: 'showToast', value: 'Interaction déclenchée !', secondaryValue: 'info' }],
    });
  };

  return (
    <div className="p-2.5 flex flex-col gap-3">
      <div className="flex p-0.5 rounded-lg border" style={{ background: 'var(--k-bg-input)', borderColor: 'var(--k-border)' }}>
        <button
          type="button"
          onClick={() => setTab('rules')}
          className="flex-1 py-1 rounded-md text-[10.5px] font-medium flex items-center justify-center gap-1 cursor-pointer"
          style={{ background: tab === 'rules' ? 'var(--k-accent-soft)' : 'transparent', color: tab === 'rules' ? 'var(--k-accent)' : 'var(--k-text-muted)' }}
        >
          <Workflow className="w-3 h-3" /> Logique ({page.interactions.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('vars')}
          className="flex-1 py-1 rounded-md text-[10.5px] font-medium flex items-center justify-center gap-1 cursor-pointer"
          style={{ background: tab === 'vars' ? 'var(--k-accent-soft)' : 'transparent', color: tab === 'vars' ? 'var(--k-accent)' : 'var(--k-text-muted)' }}
        >
          <Variable className="w-3 h-3" /> Variables ({project.variables.length})
        </button>
      </div>

      {tab === 'rules' ? (
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={handleAddRule}
            className="h-7 rounded-lg text-white text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer"
            style={{ background: 'var(--k-accent)' }}
          >
            <Plus className="w-3.5 h-3.5" /> Nouvelle interaction sans code
          </button>

          {page.interactions.map((rule) => (
            <div
              key={rule.id}
              className="p-2.5 rounded-xl border flex flex-col gap-2 text-[10.5px]"
              style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}
            >
              <div className="flex items-center justify-between gap-1">
                <input
                  value={rule.name}
                  onChange={(e) => updateRule(rule.id, { name: e.target.value })}
                  className="bg-transparent font-semibold outline-none flex-1 min-w-0 text-[11.5px]"
                />
                <input
                  type="checkbox"
                  checked={rule.enabled}
                  onChange={(e) => updateRule(rule.id, { enabled: e.target.checked })}
                  title="Activer/Désactiver"
                />
                <button type="button" onClick={() => deleteRule(rule.id)} className="text-rose-400 p-0.5 rounded hover:bg-rose-500/20 cursor-pointer">
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>

              {/* QUAND */}
              <div className="p-2 rounded-lg border-l-2 flex flex-col gap-1" style={{ background: 'var(--k-bg-panel-alt)', borderLeftColor: 'var(--k-cyan)' }}>
                <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: 'var(--k-cyan)' }}>
                  QUAND (Événement)
                </span>
                <select
                  value={rule.sourceNodeId}
                  onChange={(e) => updateRule(rule.id, { sourceNodeId: e.target.value })}
                  className="k-input h-6 px-1 text-[10.5px]"
                >
                  <option value="page">Page entière</option>
                  {allNodes.map((n) => (
                    <option key={n.id} value={n.id}>{n.name}</option>
                  ))}
                </select>
                <select
                  value={rule.event}
                  onChange={(e) => updateRule(rule.id, { event: e.target.value as InteractionEvent })}
                  className="k-input h-6 px-1 text-[10.5px]"
                >
                  {EVENTS.map((ev) => (
                    <option key={ev.id} value={ev.id}>{ev.label}</option>
                  ))}
                </select>
              </div>

              {/* SI (Conditions) */}
              <div className="p-2 rounded-lg border-l-2 flex flex-col gap-1" style={{ background: 'var(--k-bg-panel-alt)', borderLeftColor: 'var(--k-amber)' }}>
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: 'var(--k-amber)' }}>
                    SI (Conditions IF / AND / OR)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateRule(rule.id, {
                        conditions: [
                          ...rule.conditions,
                          { id: uid('c'), logicWithPrev: 'AND', source: 'variable', targetId: project.variables[0]?.id || '', operator: 'eq', value: '' },
                        ],
                      })
                    }
                    className="text-[9.5px] text-amber-400 hover:underline cursor-pointer"
                  >
                    + Condition
                  </button>
                </div>
                {rule.conditions.map((c, idx) => (
                  <div key={c.id} className="flex flex-col gap-1 border-t pt-1" style={{ borderColor: 'var(--k-border-subtle)' }}>
                    <div className="flex gap-1 items-center">
                      {idx > 0 && (
                        <select
                          value={c.logicWithPrev}
                          onChange={(e) => {
                            const next = rule.conditions.map((x) => (x.id === c.id ? { ...x, logicWithPrev: e.target.value as 'AND' | 'OR' } : x));
                            updateRule(rule.id, { conditions: next });
                          }}
                          className="k-input h-5 px-1 text-[9.5px] font-bold"
                        >
                          <option value="AND">ET</option>
                          <option value="OR">OU</option>
                        </select>
                      )}
                      <select
                        value={c.targetId}
                        onChange={(e) => {
                          const next = rule.conditions.map((x) => (x.id === c.id ? { ...x, targetId: e.target.value } : x));
                          updateRule(rule.id, { conditions: next });
                        }}
                        className="k-input h-5 px-1 text-[10px] flex-1"
                      >
                        {project.variables.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                      </select>
                      <button
                        type="button"
                        onClick={() => updateRule(rule.id, { conditions: rule.conditions.filter((x) => x.id !== c.id) })}
                        className="text-rose-400 text-[10px]"
                      >
                        ×
                      </button>
                    </div>
                    <div className="flex gap-1">
                      <select
                        value={c.operator}
                        onChange={(e) => {
                          const next = rule.conditions.map((x) => (x.id === c.id ? { ...x, operator: e.target.value as ConditionOperator } : x));
                          updateRule(rule.id, { conditions: next });
                        }}
                        className="k-input h-5 px-1 text-[10px] flex-1"
                      >
                        {OPS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                      </select>
                      <input
                        value={c.value}
                        onChange={(e) => {
                          const next = rule.conditions.map((x) => (x.id === c.id ? { ...x, value: e.target.value } : x));
                          updateRule(rule.id, { conditions: next });
                        }}
                        placeholder="Valeur..."
                        className="k-input h-5 px-1.5 text-[10px] flex-1"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* ALORS (Actions) */}
              <div className="p-2 rounded-lg border-l-2 flex flex-col gap-1.5" style={{ background: 'var(--k-bg-panel-alt)', borderLeftColor: 'var(--k-emerald)' }}>
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: 'var(--k-emerald)' }}>
                    ALORS (Actions)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateRule(rule.id, {
                        actions: [...rule.actions, { id: uid('a'), type: 'toggle', targetNodeId: allNodes[0]?.id }],
                      })
                    }
                    className="text-[9.5px] text-emerald-400 hover:underline cursor-pointer"
                  >
                    + Action
                  </button>
                </div>
                {rule.actions.map((a) => (
                  <div key={a.id} className="flex flex-col gap-1 border-t pt-1" style={{ borderColor: 'var(--k-border-subtle)' }}>
                    <div className="flex gap-1 items-center">
                      <select
                        value={a.type}
                        onChange={(e) => {
                          const next = rule.actions.map((x) => (x.id === a.id ? { ...x, type: e.target.value as InteractionActionType } : x));
                          updateRule(rule.id, { actions: next });
                        }}
                        className="k-input h-6 px-1 text-[10px] flex-1"
                      >
                        {ACTIONS.map((ac) => <option key={ac.id} value={ac.id}>{ac.label}</option>)}
                      </select>
                      <button
                        type="button"
                        onClick={() => updateRule(rule.id, { actions: rule.actions.filter((x) => x.id !== a.id) })}
                        className="text-rose-400 text-[10px] px-1"
                      >
                        ×
                      </button>
                    </div>
                    {a.type === 'navigatePage' ? (
                      <select
                        value={a.targetPageId || ''}
                        onChange={(e) => {
                          const next = rule.actions.map((x) => (x.id === a.id ? { ...x, targetPageId: e.target.value } : x));
                          updateRule(rule.id, { actions: next });
                        }}
                        className="k-input h-5 px-1 text-[10px]"
                      >
                        {project.pages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    ) : ['setVariable', 'computeVariable'].includes(a.type) ? (
                      <div className="flex gap-1">
                        <select
                          value={a.variableId || ''}
                          onChange={(e) => {
                            const next = rule.actions.map((x) => (x.id === a.id ? { ...x, variableId: e.target.value } : x));
                            updateRule(rule.id, { actions: next });
                          }}
                          className="k-input h-5 px-1 text-[10px] flex-1"
                        >
                          {project.variables.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                        </select>
                        <input
                          value={a.value || ''}
                          onChange={(e) => {
                            const next = rule.actions.map((x) => (x.id === a.id ? { ...x, value: e.target.value } : x));
                            updateRule(rule.id, { actions: next });
                          }}
                          placeholder="Valeur"
                          className="k-input h-5 px-1.5 text-[10px] w-16"
                        />
                      </div>
                    ) : ['showToast', 'openLink', 'setText', 'setColor'].includes(a.type) ? (
                      <input
                        value={a.value || ''}
                        onChange={(e) => {
                          const next = rule.actions.map((x) => (x.id === a.id ? { ...x, value: e.target.value } : x));
                          updateRule(rule.id, { actions: next });
                        }}
                        placeholder="Valeur / message / URL / couleur..."
                        className="k-input h-5 px-1.5 text-[10px]"
                      />
                    ) : (
                      <select
                        value={a.targetNodeId || ''}
                        onChange={(e) => {
                          const next = rule.actions.map((x) => (x.id === a.id ? { ...x, targetNodeId: e.target.value } : x));
                          updateRule(rule.id, { actions: next });
                        }}
                        className="k-input h-5 px-1 text-[10px]"
                      >
                        {allNodes.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
                      </select>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="flex gap-1">
            <input value={newVarName} onChange={(e) => setNewVarName(e.target.value)} placeholder="Nom variable..." className="k-input flex-1 h-7 px-2 text-[11px]" />
            <button
              type="button"
              onClick={() => {
                if (!newVarName.trim()) return;
                addVariable({ id: uid('var'), name: newVarName.trim(), type: 'string', initialValue: '' });
                setNewVarName('');
              }}
              className="h-7 px-2.5 rounded text-white text-[11px] cursor-pointer"
              style={{ background: 'var(--k-accent)' }}
            >
              +
            </button>
          </div>
          {project.variables.map((v) => (
            <div key={v.id} className="p-2 rounded-lg border flex flex-col gap-1.5" style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}>
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono-num text-[11px] font-semibold" style={{ color: 'var(--k-cyan)' }}>
                  {`{{${v.name}}}`}
                </span>
                <button type="button" onClick={() => deleteVariable(v.id)} className="text-rose-400 p-0.5 rounded hover:bg-rose-500/20 cursor-pointer">
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
              <div className="flex gap-1">
                <select value={v.type} onChange={(e) => updateVariable(v.id, { type: e.target.value as typeof v.type })} className="k-input h-6 px-1 text-[10px]">
                  <option value="string">Texte</option>
                  <option value="number">Nombre</option>
                  <option value="boolean">Booléen</option>
                  <option value="color">Couleur</option>
                </select>
                <input value={v.initialValue} onChange={(e) => updateVariable(v.id, { initialValue: e.target.value })} placeholder="Valeur initiale" className="k-input flex-1 h-6 px-2 text-[10.5px]" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

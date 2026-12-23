import type { InteractionRule, ProjectVariable, StudioPage } from '../types/studio';

/**
 * Génère le runtime autonome JavaScript d'interactions visuelles (js/interactions.js).
 * Exécute événements, conditions IF/ELSE/AND/OR/NOT, variables, modales, navigation,
 * formulaires, accordéons, onglets et comptes à rebours sans aucune dépendance externe.
 */
export function generateInteractionsRuntimeJs(
  page: StudioPage,
  allPages: StudioPage[],
  variables: ProjectVariable[]
): string {
  const pageSlugMap: Record<string, string> = {};
  allPages.forEach((p) => {
    pageSlugMap[p.id] = p.isHome ? 'index.html' : `pages/${p.seo.slug || p.id}.html`;
  });

  const rules: InteractionRule[] = page.interactions.filter((r) => r.enabled);

  return `// Kadra Studio — Runtime d'interactions & logique sans code
(function () {
  const INITIAL_VARS = ${JSON.stringify(
    variables.reduce<Record<string, string | number | boolean>>((acc, v) => {
      if (v.type === 'number') acc[v.id] = parseFloat(v.initialValue) || 0;
      else if (v.type === 'boolean') acc[v.id] = v.initialValue === 'true';
      else acc[v.id] = v.initialValue;
      return acc;
    }, {}),
    null,
    2
  )};
  const VAR_NAMES = ${JSON.stringify(
    variables.reduce<Record<string, string>>((acc, v) => {
      acc[v.id] = v.name;
      return acc;
    }, {}),
    null,
    2
  )};
  const PAGE_MAP = ${JSON.stringify(pageSlugMap, null, 2)};
  const RULES = ${JSON.stringify(rules, null, 2)};
  const state = { vars: Object.assign({}, INITIAL_VARS), loggedIn: false };

  function getEl(id) {
    if (!id) return null;
    if (id === 'page') return document.body;
    return document.querySelector('.k-node-' + id) || document.getElementById(id);
  }

  function showToast(msg, type) {
    let box = document.getElementById('k-toast-box');
    if (!box) {
      box = document.createElement('div');
      box.id = 'k-toast-box';
      box.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:99999;display:flex;flex-direction:column;gap:8px;';
      document.body.appendChild(box);
    }
    const item = document.createElement('div');
    item.textContent = msg;
    const bg = type === 'error' ? '#e11d48' : type === 'success' ? '#059669' : '#1e293b';
    item.style.cssText = 'background:' + bg + ';color:#fff;padding:10px 16px;border-radius:10px;font-size:13px;box-shadow:0 10px 30px rgba(0,0,0,0.35);transition:opacity 250ms;';
    box.appendChild(item);
    setTimeout(() => { item.style.opacity = '0'; setTimeout(() => item.remove(), 260); }, 2800);
  }

  function evalCondition(cond) {
    let res = false;
    let current = '';
    if (cond.source === 'variable') current = state.vars[cond.targetId];
    else if (cond.source === 'element') {
      const el = getEl(cond.targetId);
      res = el ? getComputedStyle(el).display !== 'none' && getComputedStyle(el).opacity !== '0' : false;
      return cond.negate ? !res : res;
    } else if (cond.source === 'auth') {
      res = !!state.loggedIn;
      return cond.negate ? !res : res;
    } else if (cond.source === 'form') {
      const form = getEl(cond.targetId);
      res = form && typeof form.checkValidity === 'function' ? form.checkValidity() : false;
      return cond.negate ? !res : res;
    }
    const target = cond.value;
    switch (cond.operator) {
      case 'eq': res = String(current) === String(target); break;
      case 'neq': res = String(current) !== String(target); break;
      case 'gt': res = Number(current) > Number(target); break;
      case 'lt': res = Number(current) < Number(target); break;
      case 'gte': res = Number(current) >= Number(target); break;
      case 'lte': res = Number(current) <= Number(target); break;
      case 'contains': res = String(current).toLowerCase().includes(String(target).toLowerCase()); break;
      case 'exists': res = current !== undefined && current !== null && String(current) !== ''; break;
      default: res = true;
    }
    return cond.negate ? !res : res;
  }

  function evalConditions(conditions) {
    if (!conditions || !conditions.length) return true;
    let acc = evalCondition(conditions[0]);
    for (let i = 1; i < conditions.length; i++) {
      const v = evalCondition(conditions[i]);
      acc = conditions[i].logicWithPrev === 'OR' ? (acc || v) : (acc && v);
    }
    return acc;
  }

  function runActions(actions) {
    if (!actions) return;
    let totalDelay = 0;
    actions.forEach((act) => {
      if (act.type === 'delayStep') { totalDelay += Number(act.delayMs || act.value || 300); return; }
      const exec = () => {
        const el = getEl(act.targetNodeId);
        switch (act.type) {
          case 'show': if (el) { el.style.display = ''; el.style.opacity = '1'; el.style.visibility = 'visible'; el.classList.remove('k-exited'); } break;
          case 'hide': if (el) { el.style.display = 'none'; } break;
          case 'toggle': if (el) { el.style.display = getComputedStyle(el).display === 'none' ? '' : 'none'; } break;
          case 'move': if (el) { el.style.transform = 'translate(' + (act.value || '0px') + ', ' + (act.secondaryValue || '0px') + ')'; } break;
          case 'resize': if (el) { if (act.value) el.style.width = act.value; if (act.secondaryValue) el.style.height = act.secondaryValue; } break;
          case 'setColor': if (el && act.value) { if (act.secondaryValue === 'bg') el.style.backgroundColor = act.value; else el.style.color = act.value; } break;
          case 'setText': if (el) el.textContent = act.value || ''; break;
          case 'changeImage': if (el && act.value) { const img = el.tagName === 'IMG' ? el : el.querySelector('img'); if (img) img.src = act.value; } break;
          case 'openModal': if (el) { el.style.display = 'flex'; el.setAttribute('data-open', 'true'); } break;
          case 'closeModal': if (el) { el.style.display = 'none'; el.setAttribute('data-open', 'false'); } break;
          case 'openLink': if (act.value) window.open(act.value, act.secondaryValue === '_self' ? '_self' : '_blank'); break;
          case 'navigatePage': if (act.targetPageId && PAGE_MAP[act.targetPageId]) window.location.href = PAGE_MAP[act.targetPageId]; break;
          case 'scrollToSection': if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); break;
          case 'setVariable':
            if (act.variableId) {
              state.vars[act.variableId] = act.value;
              updateVarBindings();
            }
            break;
          case 'computeVariable':
            if (act.variableId) {
              const cur = Number(state.vars[act.variableId]) || 0;
              const delta = Number(act.value) || 1;
              if (act.secondaryValue === 'sub') state.vars[act.variableId] = cur - delta;
              else if (act.secondaryValue === 'mul') state.vars[act.variableId] = cur * delta;
              else state.vars[act.variableId] = cur + delta;
              updateVarBindings();
            }
            break;
          case 'addClass': if (el && act.value) el.classList.add(act.value); break;
          case 'removeClass': if (el && act.value) el.classList.remove(act.value); break;
          case 'setState': if (el && act.value) el.setAttribute('data-state', act.value); break;
          case 'clearState': if (el) el.removeAttribute('data-state'); break;
          case 'playAnimation': if (el) { el.style.animationPlayState = 'running'; el.classList.remove('k-exited'); } break;
          case 'stopAnimation': if (el) { el.style.animationPlayState = 'paused'; } break;
          case 'emitCustomEvent': if (act.value) window.dispatchEvent(new CustomEvent(act.value)); break;
          case 'showToast': showToast(act.value || 'Action exécutée', act.secondaryValue || 'info'); break;
        }
      };
      if (totalDelay > 0 || (act.delayMs && act.delayMs > 0)) {
        setTimeout(exec, totalDelay + Number(act.delayMs || 0));
      } else {
        exec();
      }
    });
  }

  function updateVarBindings() {
    document.querySelectorAll('[data-k-var]').forEach((el) => {
      const vid = el.getAttribute('data-k-var');
      if (vid && vid in state.vars) el.textContent = String(state.vars[vid]);
    });
    Object.keys(VAR_NAMES).forEach((vid) => {
      document.querySelectorAll('[data-k-var-name="' + VAR_NAMES[vid] + '"]').forEach((el) => {
        el.textContent = String(state.vars[vid]);
      });
    });
  }

  function bindRules() {
    RULES.forEach((rule) => {
      const handler = () => {
        if (evalConditions(rule.conditions)) runActions(rule.actions);
        else if (rule.elseActions && rule.elseActions.length) runActions(rule.elseActions);
      };
      if (rule.event === 'load') {
        if (rule.delayMs) setTimeout(handler, rule.delayMs);
        else handler();
      } else if (rule.event === 'delay') {
        setTimeout(handler, rule.delayMs || 1000);
      } else if (rule.event === 'custom' && rule.customEventName) {
        window.addEventListener(rule.customEventName, handler);
      } else if (rule.event === 'viewportEnter' || rule.event === 'viewportExit') {
        const target = getEl(rule.sourceNodeId);
        if (!target) return;
        const obs = new IntersectionObserver((entries) => {
          entries.forEach((en) => {
            if (rule.event === 'viewportEnter' && en.isIntersecting) handler();
            if (rule.event === 'viewportExit' && !en.isIntersecting) handler();
          });
        }, { threshold: 0.2 });
        obs.observe(target);
      } else if (rule.event === 'scroll') {
        window.addEventListener('scroll', handler, { passive: true });
      } else {
        const target = getEl(rule.sourceNodeId);
        if (!target) return;
        target.addEventListener(rule.event, (e) => {
          if (rule.event === 'submit') e.preventDefault();
          handler();
        });
      }
    });
  }

  // Widgets natifs interactifs (accordéon, onglets, formulaires, menu hamburger, retour en haut, countdown)
  function initNativeWidgets() {
    document.querySelectorAll('[data-k-widget="accordion"] [data-k-acc-trigger]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = btn.closest('[data-k-acc-item]');
        if (!item) return;
        const body = item.querySelector('[data-k-acc-body]');
        if (!body) return;
        const open = body.style.display !== 'none';
        body.style.display = open ? 'none' : 'block';
        btn.setAttribute('aria-expanded', String(!open));
      });
    });

    document.querySelectorAll('[data-k-widget="tabs"]').forEach((wrap) => {
      const btns = wrap.querySelectorAll('[data-k-tab-btn]');
      const panels = wrap.querySelectorAll('[data-k-tab-panel]');
      btns.forEach((b, i) => {
        b.addEventListener('click', () => {
          btns.forEach((x) => x.classList.remove('is-active'));
          panels.forEach((p, pi) => { p.style.display = pi === i ? 'block' : 'none'; });
          b.classList.add('is-active');
        });
      });
    });

    document.querySelectorAll('form[data-k-form]').forEach((form) => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!form.checkValidity()) {
          form.reportValidity();
          showToast(form.getAttribute('data-k-error') || 'Veuillez vérifier les champs requis.', 'error');
          return;
        }
        const endpoint = form.getAttribute('data-k-endpoint');
        if (endpoint) {
          fetch(endpoint, { method: form.getAttribute('method') || 'POST', body: new FormData(form) })
            .then(() => showToast(form.getAttribute('data-k-success') || 'Formulaire envoyé !', 'success'))
            .catch(() => showToast('Erreur réseau (backend requis).', 'error'));
        } else {
          showToast(form.getAttribute('data-k-success') || 'Soumission validée côté client (configurez une API backend pour l’envoi réel).', 'success');
          form.reset();
        }
      });
    });

    document.querySelectorAll('[data-k-widget="back-to-top"]').forEach((btn) => {
      btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    });

    document.querySelectorAll('[data-k-widget="countdown"]').forEach((el) => {
      const targetStr = el.getAttribute('data-k-target');
      const targetTime = targetStr ? new Date(targetStr).getTime() : Date.now() + 7 * 86400000;
      const tick = () => {
        const diff = Math.max(0, targetTime - Date.now());
        const d = Math.floor(diff / 86400000);
        const h = Math.floor((diff % 86400000) / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        const s = Math.floor((diff % 60000) / 1000);
        el.textContent = d + 'j ' + String(h).padStart(2, '0') + 'h ' + String(m).padStart(2, '0') + 'm ' + String(s).padStart(2, '0') + 's';
      };
      tick();
      setInterval(tick, 1000);
    });
  }

  function init() {
    initNativeWidgets();
    bindRules();
    updateVarBindings();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
`;
}

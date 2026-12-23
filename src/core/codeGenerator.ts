import type { ExportOptions, StudioComponent, StudioNode, StudioPage, StudioProject } from '../types/studio';
import { compilePageAnimationsCss, generateAnimationsRuntimeJs } from './animationEngine';
import { generateInteractionsRuntimeJs } from './interactionEngine';
import { compileBackgroundLayers, compileShadowLayers, styleObjectToCss } from './styleCompiler';
import { escapeHtml, slugify } from './utils';

export interface GeneratedFile {
  path: string;
  content: string;
  language: 'html' | 'css' | 'javascript' | 'json' | 'markdown' | 'svg' | 'xml' | 'text';
}

function resolveNodeEffectiveStyles(node: StudioNode) {
  const bg = compileBackgroundLayers(node.backgroundLayers);
  const sh = node.shadowLayers && node.shadowLayers.length > 0 ? { boxShadow: compileShadowLayers(node.shadowLayers) } : {};
  return { ...node.styles, ...bg, ...sh };
}

function formatCssTokens(project: StudioProject): string {
  const lines = project.settings.designTokens.map((t) => `  ${t.cssVar}: ${t.value};`);
  return `:root {\n${lines.join('\n')}\n}`;
}

function minifySimple(code: string, type: 'css' | 'js' | 'html'): string {
  if (type === 'css') {
    return code
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\s+/g, ' ')
      .replace(/\s*([{}:;,>])\s*/g, '$1')
      .trim();
  }
  if (type === 'html') {
    return code.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').trim();
  }
  return code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

function buildFontImportsHtml(project: StudioProject): string {
  const google = project.settings.customFonts.filter((f) => f.source === 'google');
  if (!google.length) return '';
  const fams = google
    .map((f) => `family=${encodeURIComponent(f.family)}:wght@${(f.weights || ['400', '700']).join(';')}`)
    .join('&');
  return `<link rel="preconnect" href="https://fonts.googleapis.com">\n  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n  <link href="https://fonts.googleapis.com/css2?${fams}&display=swap" rel="stylesheet">`;
}

function buildLocalFontFaceCss(project: StudioProject): string {
  return project.settings.customFonts
    .filter((f) => f.source === 'local' && f.dataUrl)
    .map(
      (f) =>
        `@font-face { font-family: "${f.family}"; src: url("${f.dataUrl}") format("${f.format || 'woff2'}"); font-display: swap; }`
    )
    .join('\n');
}

export function generatePageCss(page: StudioPage, project: StudioProject, useCssVariables = true): string {
  const blocks: string[] = [];
  blocks.push(`/* === Feuille de styles générée par Kadra Studio (${page.name}) === */`);
  if (useCssVariables) blocks.push(formatCssTokens(project));
  const localFonts = buildLocalFontFaceCss(project);
  if (localFonts) blocks.push(localFonts);

  const rootBg = page.nodes[page.rootNodeId]?.styles?.backgroundColor || '#090b12';
  const rootColor = page.nodes[page.rootNodeId]?.styles?.color || '#f8fafc';
  blocks.push(`*, *::before, *::after { box-sizing: border-box; }`);
  blocks.push(`html { scroll-behavior: ${project.settings.enableSmoothScroll ? 'smooth' : 'auto'}; }`);
  blocks.push(`body { margin: 0; font-family: Inter, system-ui, -apple-system, sans-serif; background: ${rootBg}; color: ${rootColor}; overflow-x: hidden; }`);
  blocks.push(`img { max-width: 100%; display: block; }`);
  blocks.push(`a { color: inherit; }`);

  // Styles de base par nœud
  for (const node of Object.values(page.nodes)) {
    const css = styleObjectToCss(resolveNodeEffectiveStyles(node));
    if (css) {
      blocks.push(`.k-node-${node.id} {\n${css}\n}`);
    }
    if (node.hidden) {
      blocks.push(`.k-node-${node.id} { display: none !important; }`);
    }
    // États (hover, active, focus, custom)
    for (const [stateId, stateStyle] of Object.entries(node.stateStyles || {})) {
      if (!stateStyle || Object.keys(stateStyle).length === 0) continue;
      const sc = styleObjectToCss(stateStyle);
      if (!sc) continue;
      if (['hover', 'active', 'focus', 'focus-visible', 'disabled'].includes(stateId)) {
        blocks.push(`.k-node-${node.id}:${stateId} {\n${sc}\n}`);
      } else {
        blocks.push(`.k-node-${node.id}[data-state="${stateId}"] {\n${sc}\n}`);
      }
    }
  }

  if (project.settings.globalCss) {
    blocks.push(`/* === CSS Global === */\n${project.settings.globalCss}`);
  }
  if (page.customCss) {
    blocks.push(`/* === CSS Page === */\n${page.customCss}`);
  }

  return blocks.join('\n\n');
}

export function generateResponsiveCss(page: StudioPage, project: StudioProject): string {
  const ordered = [...project.settings.breakpoints].filter((b) => !b.isBase).sort((a, b) => b.width - a.width);
  const chunks: string[] = [`/* === Styles Responsive (${page.name}) === */`];

  for (const bp of ordered) {
    const rules: string[] = [];
    for (const node of Object.values(page.nodes)) {
      const ov = node.responsiveStyles?.[bp.id];
      if (ov && Object.keys(ov).length > 0) {
        const decls = styleObjectToCss(ov, '    ');
        if (decls) rules.push(`  .k-node-${node.id} {\n${decls}\n  }`);
      }
      if (node.responsiveHidden?.[bp.id] === true) {
        rules.push(`  .k-node-${node.id} { display: none !important; }`);
      } else if (node.responsiveHidden?.[bp.id] === false) {
        rules.push(`  .k-node-${node.id} { display: revert !important; }`);
      }
    }
    if (rules.length > 0) {
      const maxW = bp.maxWidth || bp.width;
      chunks.push(`@media (max-width: ${maxW}px) {\n${rules.join('\n')}\n}`);
    }
  }

  return chunks.join('\n\n');
}

function renderTextContent(node: StudioNode): string {
  const raw = node.content.text || '';
  if (node.content.textEffect === 'char-reveal') {
    return raw
      .split('')
      .map((ch, i) => `<span class="k-text-char" style="animation-delay:${i * 28}ms">${ch === ' ' ? '&nbsp;' : escapeHtml(ch)}</span>`)
      .join('');
  }
  if (node.content.textEffect === 'wave') {
    return raw
      .split('')
      .map((ch, i) => `<span class="k-text-wave-char" style="animation-delay:${i * 60}ms">${ch === ' ' ? '&nbsp;' : escapeHtml(ch)}</span>`)
      .join('');
  }
  return escapeHtml(raw);
}

function resolveAssetSrc(src: string | undefined, assetId: string | undefined, project: StudioProject, relativePrefix = ''): string {
  if (assetId) {
    const asset = project.assets.find((a) => a.id === assetId);
    if (asset) {
      if (asset.isDataUrl) return asset.url;
      return `${relativePrefix}assets/${asset.type === 'image' ? 'images' : asset.type === 'video' ? 'videos' : asset.type === 'audio' ? 'audio' : 'fonts'}/${slugify(asset.name)}`;
    }
  }
  return src || '';
}

function renderNodeHtml(nodeId: string, page: StudioPage, project: StudioProject, depth = 0, relativePrefix = ''): string {
  const node = page.nodes[nodeId];
  if (!node) return '';
  if (node.content.customHtmlOverride) {
    return `${'  '.repeat(depth)}${node.content.customHtmlOverride}`;
  }
  const ind = '  '.repeat(depth);
  const clsParts = [`k-node-${node.id}`];
  if (node.content.customClasses) clsParts.push(node.content.customClasses);
  if (node.content.textEffect === 'gradient-flow') clsParts.push('k-text-gradient-flow');
  if (node.content.textEffect === 'blur-reveal') clsParts.push('k-text-blur-reveal');
  const cls = clsParts.join(' ');
  const idAttr = node.accessibility.htmlId ? ` id="${escapeHtml(node.accessibility.htmlId)}"` : '';
  const ariaParts: string[] = [];
  if (node.accessibility.role) ariaParts.push(`role="${escapeHtml(node.accessibility.role)}"`);
  if (node.accessibility.ariaLabel) ariaParts.push(`aria-label="${escapeHtml(node.accessibility.ariaLabel)}"`);
  if (node.accessibility.ariaHidden) ariaParts.push(`aria-hidden="true"`);
  if (node.accessibility.tabIndex !== undefined) ariaParts.push(`tabindex="${node.accessibility.tabIndex}"`);
  if (node.content.customAttributes) {
    Object.entries(node.content.customAttributes).forEach(([k, v]) => {
      ariaParts.push(`${k}="${escapeHtml(v)}"`);
    });
  }
  const extraAttrs = ariaParts.length ? ' ' + ariaParts.join(' ') : '';
  const childrenHtml = node.childrenIds.map((cid) => renderNodeHtml(cid, page, project, depth + 1, relativePrefix)).join('\n');

  switch (node.type) {
    case 'image':
    case 'masked-image': {
      const src = resolveAssetSrc(node.content.src, node.content.assetId, project, relativePrefix);
      return `${ind}<img${idAttr} class="${cls}" src="${escapeHtml(src)}" alt="${escapeHtml(node.accessibility.alt || node.name)}" loading="lazy"${extraAttrs} />`;
    }
    case 'overlay-image': {
      const src = resolveAssetSrc(node.content.src, node.content.assetId, project, relativePrefix);
      return `${ind}<div${idAttr} class="${cls}" style="position:relative;overflow:hidden"${extraAttrs}><img src="${escapeHtml(src)}" alt="${escapeHtml(node.accessibility.alt || node.name)}" style="width:100%;height:100%;object-fit:cover" /><div style="position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,.7),transparent);display:flex;align-items:flex-end;padding:24px;color:#fff;font-weight:600">${escapeHtml(node.content.text || '')}</div></div>`;
    }
    case 'video':
    case 'bg-video': {
      const src = resolveAssetSrc(node.content.src, node.content.assetId, project, relativePrefix);
      const flags = [
        node.content.controls ? 'controls' : '',
        node.content.autoplay ? 'autoplay' : '',
        node.content.loop ? 'loop' : '',
        node.content.muted ? 'muted playsinline' : '',
      ].filter(Boolean).join(' ');
      return `${ind}<video${idAttr} class="${cls}" ${src ? `src="${escapeHtml(src)}"` : ''} ${node.content.poster ? `poster="${escapeHtml(node.content.poster)}"` : ''} ${flags}${extraAttrs}></video>`;
    }
    case 'audio': {
      const src = resolveAssetSrc(node.content.src, node.content.assetId, project, relativePrefix);
      return `${ind}<div${idAttr} class="${cls}"${extraAttrs}><div style="margin-bottom:8px;font-weight:600">${escapeHtml(node.content.text || 'Audio')}</div><audio controls style="width:100%" ${src ? `src="${escapeHtml(src)}"` : ''}></audio></div>`;
    }
    case 'shape':
    case 'svg': {
      const vec = node.content.vector;
      if (vec) {
        const paths = vec.paths
          .map(
            (p) =>
              `<path d="${escapeHtml(p.d)}" fill="${escapeHtml(p.fill || 'none')}" stroke="${escapeHtml(p.stroke || 'none')}" stroke-width="${p.strokeWidth ?? 0}" ${p.opacity !== undefined ? `opacity="${p.opacity}"` : ''} />`
          )
          .join('');
        return `${ind}<div${idAttr} class="${cls}"${extraAttrs}><svg viewBox="${escapeHtml(vec.viewBox)}" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">${paths}</svg></div>`;
      }
      return `${ind}<div${idAttr} class="${cls}"${extraAttrs}></div>`;
    }
    case 'heading':
    case 'paragraph':
    case 'text':
    case 'blockquote':
    case 'badge':
    case 'tag': {
      const tag = node.content.tag || (node.type === 'heading' ? 'h2' : node.type === 'paragraph' ? 'p' : node.type === 'blockquote' ? 'blockquote' : 'span');
      return `${ind}<${tag}${idAttr} class="${cls}"${extraAttrs}>${renderTextContent(node)}</${tag}>`;
    }
    case 'richtext':
      return `${ind}<div${idAttr} class="${cls}"${extraAttrs}>${node.content.html || ''}</div>`;
    case 'codeblock':
      return `${ind}<pre${idAttr} class="${cls}"${extraAttrs}><code>${escapeHtml(node.content.text || '')}</code></pre>`;
    case 'unordered-list':
    case 'ordered-list': {
      const tag = node.type === 'ordered-list' ? 'ol' : 'ul';
      const lis = (node.content.items || []).map((i) => `<li>${escapeHtml(i.title)}</li>`).join('');
      return `${ind}<${tag}${idAttr} class="${cls}"${extraAttrs}>${lis}</${tag}>`;
    }
    case 'link':
      return `${ind}<a${idAttr} class="${cls}" href="${escapeHtml(node.content.href || '#')}"${node.content.target === '_blank' ? ' target="_blank" rel="noopener"' : ''}${extraAttrs}>${renderTextContent(node)}</a>`;
    case 'button':
    case 'buy-btn':
    case 'floating-btn':
      return `${ind}<button${idAttr} type="button" class="${cls}"${extraAttrs}>${renderTextContent(node)}</button>`;
    case 'back-to-top':
      return `${ind}<button${idAttr} type="button" class="${cls}" data-k-widget="back-to-top"${extraAttrs}>${escapeHtml(node.content.text || '↑ Haut')}</button>`;
    case 'submit-btn':
      return `${ind}<button${idAttr} type="submit" class="${cls}"${extraAttrs}>${escapeHtml(node.content.text || 'Envoyer')}</button>`;
    case 'counter':
      return `${ind}<div${idAttr} class="${cls}"${extraAttrs}><div style="font-size:36px;font-weight:800;letter-spacing:-0.03em">${escapeHtml(node.content.text || '0')}</div><div style="font-size:13px;color:#94a3b8">${escapeHtml(node.content.badgeText || '')}</div></div>`;
    case 'divider':
      return `${ind}<hr${idAttr} class="${cls}" style="border:none"${extraAttrs} />`;
    case 'accordion': {
      const itemsHtml = (node.content.items || [])
        .map(
          (it, idx) =>
            `${ind}  <div data-k-acc-item style="border:1px solid rgba(148,163,184,0.18);border-radius:12px;overflow:hidden;background:#121622">\n` +
            `${ind}    <button type="button" data-k-acc-trigger aria-expanded="${idx === 0}" style="width:100%;display:flex;justify-content:space-between;align-items:center;padding:16px 20px;background:none;border:none;color:#f8fafc;font-weight:600;font-size:15px;cursor:pointer;text-align:left">${escapeHtml(it.title)}<span>+</span></button>\n` +
            `${ind}    <div data-k-acc-body style="display:${idx === 0 ? 'block' : 'none'};padding:0 20px 18px;color:#94a3b8;line-height:1.6;font-size:14px">${escapeHtml(it.body)}</div>\n` +
            `${ind}  </div>`
        )
        .join('\n');
      return `${ind}<div${idAttr} class="${cls}" data-k-widget="accordion"${extraAttrs}>\n${itemsHtml}\n${ind}</div>`;
    }
    case 'tabs': {
      const items = node.content.items || [];
      const btns = items
        .map((it, idx) => `<button type="button" data-k-tab-btn class="${idx === 0 ? 'is-active' : ''}" style="padding:10px 16px;border:none;background:${idx === 0 ? 'rgba(99,102,241,0.2)' : 'transparent'};color:#f8fafc;border-radius:8px;cursor:pointer;font-weight:600">${escapeHtml(it.title)}</button>`)
        .join('');
      const panels = items
        .map((it, idx) => `<div data-k-tab-panel style="display:${idx === 0 ? 'block' : 'none'};padding:20px;color:#cbd5e1;line-height:1.6">${escapeHtml(it.body)}</div>`)
        .join('');
      return `${ind}<div${idAttr} class="${cls}" data-k-widget="tabs"${extraAttrs}><div style="display:flex;gap:6px;border-bottom:1px solid rgba(148,163,184,0.16);padding-bottom:8px">${btns}</div>${panels}</div>`;
    }
    case 'table': {
      const ths = (node.content.tableHeaders || []).map((h) => `<th style="text-align:left;padding:12px 16px;border-bottom:1px solid rgba(148,163,184,0.18)">${escapeHtml(h)}</th>`).join('');
      const trs = (node.content.tableRows || []).map((r) => `<tr>${r.map((c) => `<td style="padding:12px 16px;border-bottom:1px solid rgba(148,163,184,0.1);color:#cbd5e1">${escapeHtml(c)}</td>`).join('')}</tr>`).join('');
      return `${ind}<table${idAttr} class="${cls}" style="width:100%;border-collapse:collapse;background:#121622"${extraAttrs}><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>`;
    }
    case 'progress':
      return `${ind}<div${idAttr} class="${cls}"${extraAttrs}><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><span>${escapeHtml(node.content.text || '')}</span><span>${node.content.progressValue ?? 0}%</span></div><div style="height:8px;border-radius:999px;background:rgba(148,163,184,0.2);overflow:hidden"><div style="height:100%;width:${node.content.progressValue ?? 0}%;background:linear-gradient(90deg,#6366f1,#22d3ee)"></div></div></div>`;
    case 'countdown':
      return `${ind}<div${idAttr} class="${cls}"${extraAttrs}><div style="font-size:12px;color:#a5b4fc">${escapeHtml(node.content.text || '')}</div><div data-k-widget="countdown" data-k-target="${escapeHtml(node.content.countdownTarget || '')}" style="font-size:24px;font-weight:700;font-variant-numeric:tabular-nums">--j --h --m --s</div></div>`;
    case 'product-card': {
      const imgSrc = resolveAssetSrc(node.content.src, node.content.assetId, project, relativePrefix);
      return `${ind}<article${idAttr} class="${cls}"${extraAttrs}><img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(node.content.text || 'Produit')}" style="width:100%;height:200px;object-fit:cover;border-radius:12px" /><span style="font-size:11px;color:#a5b4fc;font-weight:600">${escapeHtml(node.content.badgeText || '')}</span><h3 style="margin:0;font-size:18px">${escapeHtml(node.content.text || '')}</h3><div style="display:flex;gap:8px;align-items:baseline"><strong style="font-size:20px">${escapeHtml(node.content.price || '')}</strong><span style="text-decoration:line-through;color:#64748b;font-size:14px">${escapeHtml(node.content.salePrice || '')}</span></div><button type="button" style="padding:10px 16px;border-radius:10px;border:none;background:#6366f1;color:#fff;font-weight:600;cursor:pointer">Ajouter au panier</button></article>`;
    }
    case 'price':
      return `${ind}<div${idAttr} class="${cls}"${extraAttrs}>${escapeHtml(node.content.text || '')}</div>`;
    case 'sale-price':
      return `${ind}<div${idAttr} class="${cls}"${extraAttrs}><strong style="font-size:28px;color:#f8fafc">${escapeHtml(node.content.price || '')}</strong><span style="text-decoration:line-through;color:#64748b">${escapeHtml(node.content.salePrice || '')}</span></div>`;
    case 'reviews':
      return `${ind}<div${idAttr} class="${cls}"${extraAttrs}><div style="color:#facc15;margin-bottom:8px">${'★'.repeat(Math.round(node.content.rating || 5))}</div><p style="margin:0 0 10px;line-height:1.6">${escapeHtml(node.content.text || '')}</p><div style="font-size:13px;color:#94a3b8">${escapeHtml(node.content.badgeText || '')}</div></div>`;
    case 'contact-form':
    case 'signup-form':
    case 'login-box': {
      const endpointAttr = node.content.formEndpoint ? ` data-k-endpoint="${escapeHtml(node.content.formEndpoint)}"` : '';
      return (
        `${ind}<form${idAttr} class="${cls}" data-k-form="true" method="${node.content.formMethod || 'POST'}"${endpointAttr} data-k-success="${escapeHtml(node.content.formSuccessMsg || 'Envoyé !')}" data-k-error="${escapeHtml(node.content.formErrorMsg || 'Vérifiez vos champs.')}"${extraAttrs}>\n` +
        `${ind}  <h3 style="margin:0 0 4px;font-size:20px">${escapeHtml(node.content.text || 'Formulaire')}</h3>\n` +
        (node.type === 'contact-form'
          ? `${ind}  <label style="display:flex;flex-direction:column;gap:6px;font-size:13px">Nom<input type="text" name="nom" required placeholder="Votre nom" style="padding:10px 12px;border-radius:8px;border:1px solid rgba(148,163,184,0.22);background:#0c0f16;color:#fff"/></label>\n`
          : '') +
        `${ind}  <label style="display:flex;flex-direction:column;gap:6px;font-size:13px">Email<input type="email" name="email" required placeholder="vous@exemple.fr" style="padding:10px 12px;border-radius:8px;border:1px solid rgba(148,163,184,0.22);background:#0c0f16;color:#fff"/></label>\n` +
        (node.type === 'login-box'
          ? `${ind}  <label style="display:flex;flex-direction:column;gap:6px;font-size:13px">Mot de passe<input type="password" name="password" required placeholder="••••••••" style="padding:10px 12px;border-radius:8px;border:1px solid rgba(148,163,184,0.22);background:#0c0f16;color:#fff"/></label>\n`
          : node.type === 'contact-form'
            ? `${ind}  <label style="display:flex;flex-direction:column;gap:6px;font-size:13px">Message<textarea name="message" rows="4" required placeholder="Votre message..." style="padding:10px 12px;border-radius:8px;border:1px solid rgba(148,163,184,0.22);background:#0c0f16;color:#fff"></textarea></label>\n`
            : '') +
        `${ind}  <button type="submit" style="padding:12px 20px;border-radius:10px;border:none;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;font-weight:600;cursor:pointer">${node.type === 'login-box' ? 'Se connecter' : 'Envoyer'}</button>\n` +
        `${ind}</form>`
      );
    }
    case 'input':
    case 'email-input':
    case 'password-input':
    case 'tel-input':
    case 'number-input':
    case 'date-input':
    case 'file-upload': {
      const iType =
        node.type === 'email-input' ? 'email' :
        node.type === 'password-input' ? 'password' :
        node.type === 'tel-input' ? 'tel' :
        node.type === 'number-input' ? 'number' :
        node.type === 'date-input' ? 'date' :
        node.type === 'file-upload' ? 'file' : 'text';
      return `${ind}<label${idAttr} class="${cls}" style="display:flex;flex-direction:column;gap:6px;font-size:13px"${extraAttrs}><span>${escapeHtml(node.content.text || '')}</span><input type="${iType}" name="${escapeHtml(node.content.inputName || node.id)}" placeholder="${escapeHtml(node.content.placeholder || '')}" ${node.content.required ? 'required' : ''} style="padding:10px 12px;border-radius:8px;border:1px solid rgba(148,163,184,0.22);background:#0c0f16;color:#fff" /></label>`;
    }
    case 'textarea':
      return `${ind}<label${idAttr} class="${cls}" style="display:flex;flex-direction:column;gap:6px;font-size:13px"${extraAttrs}><span>${escapeHtml(node.content.text || '')}</span><textarea name="${escapeHtml(node.content.inputName || node.id)}" placeholder="${escapeHtml(node.content.placeholder || '')}" rows="4" style="padding:10px 12px;border-radius:8px;border:1px solid rgba(148,163,184,0.22);background:#0c0f16;color:#fff"></textarea></label>`;
    case 'select':
    case 'dropdown': {
      const opts = (node.content.options || []).map((o) => `<option>${escapeHtml(o)}</option>`).join('');
      return `${ind}<label${idAttr} class="${cls}" style="display:flex;flex-direction:column;gap:6px;font-size:13px"${extraAttrs}><span>${escapeHtml(node.content.text || '')}</span><select style="padding:10px 12px;border-radius:8px;border:1px solid rgba(148,163,184,0.22);background:#0c0f16;color:#fff">${opts}</select></label>`;
    }
    case 'checkbox':
    case 'radio':
      return `${ind}<label${idAttr} class="${cls}"${extraAttrs}><input type="${node.type}" /><span>${escapeHtml(node.content.text || '')}</span></label>`;
    case 'form':
      return `${ind}<form${idAttr} class="${cls}" data-k-form="true"${extraAttrs}>\n${childrenHtml}\n${ind}</form>`;
    case 'notification':
      return `${ind}<div${idAttr} class="${cls}" role="status"${extraAttrs}>${escapeHtml(node.content.text || '')}</div>`;
    case 'icon':
      return `${ind}<span${idAttr} class="${cls}" aria-label="${escapeHtml(node.content.iconName || 'icon')}"${extraAttrs}>✦</span>`;
    default: {
      const tag = node.content.tag || (
        node.type === 'section' ? 'section' :
        node.type === 'header' ? 'header' :
        node.type === 'footer' ? 'footer' :
        node.type === 'nav' ? 'nav' :
        node.type === 'main' ? 'main' :
        node.type === 'article' ? 'article' :
        node.type === 'aside' ? 'aside' :
        node.type === 'figure' ? 'figure' : 'div'
      );
      if (!childrenHtml) {
        return `${ind}<${tag}${idAttr} class="${cls}"${extraAttrs}>${node.content.text ? escapeHtml(node.content.text) : ''}</${tag}>`;
      }
      return `${ind}<${tag}${idAttr} class="${cls}"${extraAttrs}>\n${childrenHtml}\n${ind}</${tag}>`;
    }
  }
}

export function generateStandalonePageHtml(
  page: StudioPage,
  project: StudioProject,
  options?: { inlineAssets?: boolean; minify?: boolean; relativePrefix?: string }
): string {
  const inline = options?.inlineAssets ?? false;
  const prefix = options?.relativePrefix ?? (page.isHome ? '' : '../');
  const css = generatePageCss(page, project, true);
  const respCss = generateResponsiveCss(page, project);
  const animCss = compilePageAnimationsCss(page.nodes, page.sequences);
  const animJs = generateAnimationsRuntimeJs(page.nodes, page.sequences, project.settings.customCursor);
  const intJs = generateInteractionsRuntimeJs(page, project.pages, project.variables);
  const customCss = project.customFiles.filter((f) => f.language === 'css').map((f) => f.content).join('\n');
  const customJs = project.customFiles.filter((f) => f.language === 'javascript').map((f) => f.content).join('\n');

  const body = renderNodeHtml(page.rootNodeId, page, project, 1, prefix);
  const seo = page.seo;
  const fontImports = buildFontImportsHtml(project);
  const schemaTag = seo.schemaJsonLd ? `<script type="application/ld+json">${seo.schemaJsonLd}</script>` : '';

  const stylesBlock = inline
    ? `<style>\n${css}\n${respCss}\n${animCss}\n${customCss}\n</style>`
    : `<link rel="stylesheet" href="${prefix}css/style.css">\n  <link rel="stylesheet" href="${prefix}css/responsive.css">\n  <link rel="stylesheet" href="${prefix}css/animations.css">`;

  const scriptsBlock = inline
    ? `<script>\n${animJs}\n${intJs}\n${project.settings.globalJs || ''}\n${page.customJs || ''}\n${customJs}\n</script>`
    : `<script src="${prefix}js/animations.js" defer></script>\n  <script src="${prefix}js/interactions.js" defer></script>\n  <script src="${prefix}js/main.js" defer></script>`;

  const html = `<!doctype html>
<html lang="${escapeHtml(project.settings.language || 'fr')}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(seo.title || page.name)}</title>
  <meta name="description" content="${escapeHtml(seo.description || project.settings.siteDescription)}">
  ${seo.canonical ? `<link rel="canonical" href="${escapeHtml(seo.canonical)}">` : ''}
  ${seo.noIndex ? `<meta name="robots" content="noindex,nofollow">` : ''}
  <meta property="og:title" content="${escapeHtml(seo.ogTitle || seo.title || page.name)}">
  <meta property="og:description" content="${escapeHtml(seo.ogDescription || seo.description || '')}">
  ${seo.ogImage ? `<meta property="og:image" content="${escapeHtml(seo.ogImage)}">` : ''}
  <meta name="twitter:card" content="${escapeHtml(seo.twitterCard || 'summary_large_image')}">
  ${fontImports}
  ${stylesBlock}
  ${schemaTag}
  ${page.customHead || ''}
</head>
<body>
${body}
  ${scriptsBlock}
</body>
</html>`;

  return options?.minify ? minifySimple(html, 'html') : html;
}

export function generateReactComponent(page: StudioPage, project: StudioProject): string {
  const compName = slugify(page.name).split('-').map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join('') || 'Page';
  const html = renderNodeHtml(page.rootNodeId, page, project, 2, '/');
  // Conversion propre HTML -> JSX basique fiable
  const jsx = html
    .replace(/class="/g, 'className="')
    .replace(/for="/g, 'htmlFor="')
    .replace(/tabindex="/g, 'tabIndex="')
    .replace(/style="([^"]*)"/g, (_, s: string) => {
      const entries = s
        .split(';')
        .map((d) => d.trim())
        .filter(Boolean)
        .map((d) => {
          const i = d.indexOf(':');
          if (i < 0) return '';
          const prop = d.slice(0, i).trim().replace(/-([a-z])/g, (__, c) => c.toUpperCase());
          const val = d.slice(i + 1).trim();
          return `${prop}: ${JSON.stringify(val)}`;
        })
        .filter(Boolean);
      return `style={{ ${entries.join(', ')} }}`;
    });

  return `import React from 'react';
import './style.css';
import './responsive.css';
import './animations.css';

export function ${compName}Page() {
  return (
${jsx}
  );
}

export default ${compName}Page;
`;
}

export function generateVueComponent(page: StudioPage, project: StudioProject): string {
  const body = renderNodeHtml(page.rootNodeId, page, project, 1, '/');
  const css = `${generatePageCss(page, project, true)}\n\n${generateResponsiveCss(page, project)}\n\n${compilePageAnimationsCss(page.nodes, page.sequences)}`;
  return `<template>
${body}
</template>

<script setup lang="ts">
// Composant généré par Kadra Studio (${page.name})
</script>

<style scoped>
${css}
</style>
`;
}

export function generateTailwindHtml(page: StudioPage, project: StudioProject): string {
  const body = renderNodeHtml(page.rootNodeId, page, project, 1, page.isHome ? '' : '../');
  const css = `${generatePageCss(page, project, true)}\n\n${generateResponsiveCss(page, project)}\n\n${compilePageAnimationsCss(page.nodes, page.sequences)}`;
  return `<!doctype html>
<html lang="${escapeHtml(project.settings.language || 'fr')}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(page.seo.title || page.name)}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
${css}
  </style>
</head>
<body class="bg-[#090b12] text-slate-50 antialiased">
${body}
</body>
</html>`;
}

export function generateComponentSvg(component: StudioComponent): string {
  const vecNode = Object.values(component.nodes).find((n) => n.content.vector);
  if (vecNode?.content.vector) {
    const v = vecNode.content.vector;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v.viewBox}">${v.paths.map((p) => `<path d="${p.d}" fill="${p.fill || 'none'}" stroke="${p.stroke || 'none'}" stroke-width="${p.strokeWidth ?? 0}"/>`).join('')}</svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 120"><rect width="400" height="120" rx="16" fill="#131722" stroke="#6366f1"/><text x="200" y="66" text-anchor="middle" fill="#f8fafc" font-family="system-ui" font-size="18">${escapeHtml(component.name)}</text></svg>`;
}

export function generateSitemapXml(project: StudioProject): string {
  const base = (project.settings.baseUrl || 'https://exemple.fr').replace(/\/$/, '');
  const urls = project.pages
    .filter((p) => !p.is404 && !p.seo.noIndex)
    .map((p) => `  <url>\n    <loc>${base}/${p.isHome ? '' : `pages/${p.seo.slug || slugify(p.name)}.html`}</loc>\n    <changefreq>weekly</changefreq>\n  </url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;
}

export function generateProjectFiles(project: StudioProject, options: ExportOptions): GeneratedFile[] {
  const files: GeneratedFile[] = [];
  const activePages =
    options.scope === 'page' && options.targetPageId
      ? project.pages.filter((p) => p.id === options.targetPageId)
      : project.pages;
  const mainPage = activePages[0] || project.pages[0];

  if (options.scope === 'component' && options.targetComponentId) {
    const comp = project.components.find((c) => c.id === options.targetComponentId);
    if (comp) {
      files.push({
        path: `components/${slugify(comp.name)}.json`,
        content: JSON.stringify(comp, null, 2),
        language: 'json',
      });
      files.push({
        path: `components/${slugify(comp.name)}.svg`,
        content: generateComponentSvg(comp),
        language: 'svg',
      });
    }
    return files;
  }

  if (options.format === 'svg') {
    const vecNodes = Object.values(mainPage.nodes).filter((n) => n.content.vector);
    if (vecNodes.length === 0) {
      files.push({
        path: `${slugify(mainPage.name)}.svg`,
        content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 400"><rect width="800" height="400" fill="#090b12"/><text x="400" y="205" text-anchor="middle" fill="#a5b4fc" font-family="system-ui" font-size="22">${escapeHtml(mainPage.name)} — Aucun calque vectoriel SVG</text></svg>`,
        language: 'svg',
      });
    } else {
      vecNodes.forEach((vn, idx) => {
        const v = vn.content.vector!;
        files.push({
          path: `svg/${slugify(vn.name)}-${idx + 1}.svg`,
          content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v.viewBox}">${v.paths.map((p) => `<path d="${p.d}" fill="${p.fill || 'none'}" stroke="${p.stroke || 'none'}" stroke-width="${p.strokeWidth ?? 0}"/>`).join('')}</svg>`,
          language: 'svg',
        });
      });
    }
    return files;
  }

  // CSS & JS communs basés sur la page principale ou fusionnés
  const allCss = activePages.map((p) => generatePageCss(p, project, options.useCssVariables)).join('\n\n');
  const allResp = activePages.map((p) => generateResponsiveCss(p, project)).join('\n\n');
  const allAnimCss = activePages.map((p) => compilePageAnimationsCss(p.nodes, p.sequences)).join('\n\n');
  const customCss = project.customFiles.filter((f) => f.language === 'css').map((f) => f.content).join('\n\n');
  const customJs = project.customFiles.filter((f) => f.language === 'javascript').map((f) => f.content).join('\n\n');

  const finalCss = options.minify ? minifySimple(`${allCss}\n${customCss}`, 'css') : `${allCss}\n${customCss}`;
  const finalResp = options.minify ? minifySimple(allResp, 'css') : allResp;
  const finalAnimCss = options.minify ? minifySimple(allAnimCss, 'css') : allAnimCss;

  if (options.format === 'html' || options.format === 'tailwind') {
    for (const pg of activePages) {
      const path = pg.isHome ? 'index.html' : `pages/${pg.seo.slug || slugify(pg.name)}.html`;
      const content =
        options.format === 'tailwind'
          ? generateTailwindHtml(pg, project)
          : generateStandalonePageHtml(pg, project, { inlineAssets: !options.separateCss, minify: options.minify });
      files.push({ path, content, language: 'html' });
    }
    if (options.separateCss) {
      files.push({ path: 'css/style.css', content: finalCss, language: 'css' });
      files.push({ path: 'css/responsive.css', content: finalResp, language: 'css' });
      files.push({ path: 'css/animations.css', content: finalAnimCss, language: 'css' });
    }
    if (options.separateJs) {
      const mergedNodes = Object.assign({}, ...activePages.map((p) => p.nodes));
      const mergedSeqs = activePages.flatMap((p) => p.sequences);
      const animJs = generateAnimationsRuntimeJs(mergedNodes, mergedSeqs, project.settings.customCursor);
      const intJs = generateInteractionsRuntimeJs(mainPage, project.pages, project.variables);
      files.push({ path: 'js/animations.js', content: options.minify ? minifySimple(animJs, 'js') : animJs, language: 'javascript' });
      files.push({ path: 'js/interactions.js', content: options.minify ? minifySimple(intJs, 'js') : intJs, language: 'javascript' });
      files.push({
        path: 'js/main.js',
        content: `// Point d'entrée principal — ${project.name}\n${project.settings.globalJs || ''}\n${customJs}\n`,
        language: 'javascript',
      });
    }
  } else if (options.format === 'react' || options.format === 'nextjs') {
    const ext = options.format === 'nextjs' ? 'tsx' : 'tsx';
    files.push({ path: 'src/styles/style.css', content: finalCss, language: 'css' });
    files.push({ path: 'src/styles/responsive.css', content: finalResp, language: 'css' });
    files.push({ path: 'src/styles/animations.css', content: finalAnimCss, language: 'css' });
    activePages.forEach((pg) => {
      const base = pg.isHome ? 'Home' : slugify(pg.name).split('-').map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join('');
      const path = options.format === 'nextjs' ? `app/${pg.isHome ? '' : `${pg.seo.slug || slugify(pg.name)}/`}page.${ext}` : `src/pages/${base}.${ext}`;
      files.push({ path, content: generateReactComponent(pg, project), language: 'javascript' });
    });
  } else if (options.format === 'vue') {
    activePages.forEach((pg) => {
      const base = pg.isHome ? 'Home' : slugify(pg.name).split('-').map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join('');
      files.push({ path: `src/views/${base}.vue`, content: generateVueComponent(pg, project), language: 'html' });
    });
    files.push({ path: 'src/assets/style.css', content: finalCss, language: 'css' });
    files.push({ path: 'src/assets/responsive.css', content: finalResp, language: 'css' });
    files.push({ path: 'src/assets/animations.css', content: finalAnimCss, language: 'css' });
  }

  // Composants JSON exportés
  project.components.forEach((c) => {
    files.push({ path: `components/${slugify(c.name)}.json`, content: JSON.stringify(c, null, 2), language: 'json' });
  });

  // SEO files
  files.push({ path: 'sitemap.xml', content: generateSitemapXml(project), language: 'xml' });
  files.push({ path: 'robots.txt', content: project.settings.robotsTxt || 'User-agent: *\nAllow: /\n', language: 'text' });

  // Config de déploiement & backend notice
  const hasForms = activePages.some((p) => Object.values(p.nodes).some((n) => ['contact-form', 'signup-form', 'login-box', 'form'].includes(n.type)));

  files.push({
    path: 'package.json',
    language: 'json',
    content: JSON.stringify(
      {
        name: slugify(project.name),
        private: true,
        version: '1.0.0',
        description: project.description,
        scripts:
          options.format === 'react' || options.format === 'vue'
            ? { dev: 'vite', build: 'vite build', preview: 'vite preview' }
            : options.format === 'nextjs'
              ? { dev: 'next dev', build: 'next build', start: 'next start' }
              : { start: 'npx serve .' },
        dependencies:
          options.format === 'react'
            ? { react: '^19.0.0', 'react-dom': '^19.0.0' }
            : options.format === 'nextjs'
              ? { next: '^15.0.0', react: '^19.0.0', 'react-dom': '^19.0.0' }
              : options.format === 'vue'
                ? { vue: '^3.5.0' }
                : {},
      },
      null,
      2
    ),
  });

  if (options.includeReadme) {
    files.push({
      path: 'README.md',
      language: 'markdown',
      content: `# ${project.name}

Projet généré avec **Kadra Studio** (format : \`${options.format.toUpperCase()}\`).

## Lancer le projet localement

${options.format === 'html' || options.format === 'tailwind'
  ? '- Double-cliquez simplement sur `index.html`, ou exécutez `npx serve .` pour un serveur local.'
  : '- Installez les dépendances : `npm install`\n- Lancez le serveur de développement : `npm run dev`'}

## Structure générée

- \`index.html\` / \`pages/\` : pages du site
- \`css/style.css\`, \`css/responsive.css\`, \`css/animations.css\` : styles, breakpoints et keyframes
- \`js/animations.js\`, \`js/interactions.js\`, \`js/main.js\` : runtimes autonomes (scroll, curseur, logique sans code)
- \`assets/\` : médias inclus
- \`sitemap.xml\` & \`robots.txt\` : référencement naturel

${hasForms ? '## Note Backend\n\nCe projet contient un ou plusieurs formulaires. La validation côté client fonctionne hors ligne ; pour enregistrer ou envoyer les soumissions, configurez un endpoint API (`data-k-endpoint`) sur votre serveur.' : ''}
`,
    });
  }

  return files;
}

export function generateDeployConfig(provider: 'vercel' | 'netlify' | 'github' | 'ftp' | 'sftp', project: StudioProject): GeneratedFile {
  if (provider === 'vercel') {
    return {
      path: 'vercel.json',
      language: 'json',
      content: JSON.stringify({ cleanUrls: true, trailingSlash: false, redirects: project.settings.redirects.map((r) => ({ source: r.from, destination: r.to, permanent: r.status === 301 })) }, null, 2),
    };
  }
  if (provider === 'netlify') {
    const redirects = project.settings.redirects.map((r) => `${r.from} ${r.to} ${r.status}`).join('\n');
    return {
      path: 'netlify.toml',
      language: 'text',
      content: `[build]\n  publish = "."\n\n${redirects ? `[[redirects]]\n  from = "${project.settings.redirects[0].from}"\n  to = "${project.settings.redirects[0].to}"\n  status = ${project.settings.redirects[0].status}\n` : ''}`,
    };
  }
  if (provider === 'github') {
    return {
      path: '.github/workflows/deploy.yml',
      language: 'text',
      content: `name: Deploy Pages\non:\n  push:\n    branches: ["${project.settings.publishTarget.branch || 'main'}"]\npermissions:\n  contents: read\n  pages: write\n  id-token: write\njobs:\n  deploy:\n    environment:\n      name: github-pages\n      url: \${{ steps.deployment.outputs.page_url }}\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/upload-pages-artifact@v3\n        with:\n          path: .\n      - id: deployment\n        uses: actions/deploy-pages@v4\n`,
    };
  }
  return {
    path: `DEPLOY_${provider.toUpperCase()}.md`,
    language: 'markdown',
    content: `# Déploiement ${provider.toUpperCase()}\n\n1. Exportez l'archive ZIP complète.\n2. Décompressez les fichiers dans un dossier local.\n3. Connectez-vous en ${provider.toUpperCase()} à \`${project.settings.publishTarget.host || 'votre-serveur.fr'}\`.\n4. Transférez le contenu vers le dossier public (\`public_html/\` ou \`www/\`).\n\n> Note sécurité : les identifiants FTP/SFTP ne sont jamais stockés dans le navigateur.`,
  };
}

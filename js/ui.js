/* ==========================================================================
   Abri — aides d'interface (DOM)
   Icônes SVG intégrées (aucune police ni CDN), constructeur d'éléments `h`,
   encarts, notifications et téléchargement de fichiers locaux.
   ========================================================================== */
(function (root) {
  'use strict';

  const Abri = root.Abri;
  if (!Abri) return;

  const ICONS = {
    dot: '<circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/>',
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 19a2.5 2.5 0 0 1 2.5-2.5H20"/>',
    alert: '<path d="M12 3 2.5 20h19z"/><path d="M12 9v5"/><circle cx="12" cy="17" r=".7" fill="currentColor" stroke="none"/>',
    drop: '<path d="M12 3s6 6.3 6 11a6 6 0 0 1-12 0c0-4.7 6-11 6-11z"/>',
    leaf: '<path d="M5 20c0-8 5-14 15-15 0 10-5 15-13 15"/><path d="M5 20c2-4 5-7 9-9"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 4.6a3.2 3.2 0 0 1 0 6.4"/><path d="M18 14.9c1.8.7 3 2.5 3 5.1"/>',
    box: '<path d="M3 8 12 3l9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/>',
    radio: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M7 8l10-5"/><circle cx="8.5" cy="14" r="2"/><path d="M14 12.5h4"/><path d="M14 16h4"/>',
    settings: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    print: '<path d="M7 8V3h10v5"/><rect x="4" y="8" width="16" height="9" rx="2"/><path d="M7 14h10v7H7z"/>',
    'arrow-left': '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
    check: '<path d="m4.5 12.5 5 5 10-11"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r=".7" fill="currentColor" stroke="none"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    flame: '<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .5 1.2 1.2 1.8 2 2 0-3 .5-5.5 1-8z"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    shield: '<path d="M12 3 4.5 6v6c0 4.2 3 7.6 7.5 9 4.5-1.4 7.5-4.8 7.5-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    play: '<path d="M7 4.5v15l12-7.5z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    phone: '<path d="M6.5 3.5 9 4l1.5 4-2 1.5a12 12 0 0 0 6 6L16 13.5 20 15l.5 2.5c0 1-.8 2-2 2C10 19.5 4.5 14 3.5 6c0-1.2 1-2.2 2-2.5z"/>',
    'map-pin': '<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    edit: '<path d="M4 20h4l11-11-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    rotate: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="18" r="1" fill="currentColor" stroke="none"/>',
    'wifi-off': '<path d="M3 4l18 16"/><path d="M8.5 9.2A11 11 0 0 1 20 9.5"/><path d="M5 12.5a15 15 0 0 1 1.8-1.5"/><path d="M8.8 15.4a6 6 0 0 1 6.4-1"/><circle cx="12" cy="19" r="1" fill="currentColor" stroke="none"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4c4-2 8 2 14 0v10c-6 2-10-2-14 0"/>'
  };

  function icon(name, size) {
    const body = ICONS[name] || ICONS.dot;
    const s = size || 20;
    return '<svg class="icon" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + body + '</svg>';
  }

  function iconEl(name, size) {
    const wrap = document.createElement('span');
    wrap.innerHTML = icon(name, size);
    return wrap.firstElementChild;
  }

  function appendChildren(el, children) {
    children.forEach(function (child) {
      if (child == null || child === false || child === true) return;
      if (Array.isArray(child)) { appendChildren(el, child); return; }
      if (child.nodeType) { el.appendChild(child); return; }
      el.appendChild(document.createTextNode(String(child)));
    });
  }

  /**
   * Crée un élément : h('div', { class: 'card', onclick: fn }, 'texte', enfant).
   * Attributs spéciaux : class, html (innerHTML), text (textContent), dataset, style (objet), on* (écouteurs).
   */
  function h(tag, attrs) {
    const el = document.createElement(tag);
    let rest = Array.prototype.slice.call(arguments, 2);
    if (attrs != null && (typeof attrs !== 'object' || attrs.nodeType || Array.isArray(attrs))) {
      rest.unshift(attrs);
    } else if (attrs && typeof attrs === 'object') {
      Object.keys(attrs).forEach(function (k) {
        const v = attrs[k];
        if (v == null || v === false) return;
        if (k === 'class' || k === 'className') el.className = v;
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'dataset') { Object.keys(v).forEach(function (dk) { el.dataset[dk] = v[dk]; }); }
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (k.indexOf('on') === 0 && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
        else if (v === true) el.setAttribute(k, '');
        else el.setAttribute(k, String(v));
      });
    }
    appendChildren(el, rest);
    return el;
  }

  function clear(el) {
    if (el) el.replaceChildren();
  }

  const CALLOUT_ICONS = { danger: 'alert', warn: 'alert', ok: 'check', info: 'info', neutral: 'info' };

  /** Encart d'information : callout({ tone: 'danger'|'warn'|'info'|'ok', title, text, html }) */
  function callout(opts) {
    const o = opts || {};
    const tone = CALLOUT_ICONS[o.tone] ? o.tone : 'info';
    const bodyChildren = [];
    if (o.title) bodyChildren.push(h('div', { class: 'callout-title', text: o.title }));
    if (o.html != null) bodyChildren.push(h('div', { class: 'callout-text', html: o.html }));
    else if (o.text != null) bodyChildren.push(h('div', { class: 'callout-text', text: o.text }));
    return h('div', { class: 'callout callout-' + tone },
      h('span', { class: 'callout-icon', html: icon(CALLOUT_ICONS[tone], 19) }),
      h('div', { class: 'callout-body' }, bodyChildren)
    );
  }

  let toastTimer = null;
  /** Notification éphémère en bas de l'écran. */
  function toast(message, opts) {
    const o = opts || {};
    let el = document.getElementById('toast');
    if (!el) {
      el = h('div', { id: 'toast', class: 'toast', role: 'status', 'aria-live': 'polite' });
      document.body.appendChild(el);
    }
    el.textContent = String(message);
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-visible'); }, o.duration || 2600);
  }

  /** Télécharge un contenu texte généré localement (Blob), sans serveur. */
  function download(filename, content, mime) {
    const blob = new Blob([content], { type: mime || 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  Abri.ui = {
    h: h,
    icon: icon,
    iconEl: iconEl,
    clear: clear,
    callout: callout,
    toast: toast,
    download: download,
    escapeHtml: Abri.util.escapeHtml
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);

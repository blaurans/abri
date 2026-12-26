/* ==========================================================================
   Abri — application : thème, navigation, routeur (hash), recherche,
   statut hors-ligne (service worker) et installation (PWA).
   ========================================================================== */
(function (root) {
  'use strict';

  const doc = root.document;
  if (!doc) return;

  const Abri = root.Abri;
  if (!Abri) return;

  const h = Abri.ui.h;
  const icon = Abri.ui.icon;

  const THEME_KEY = 'settings.theme';
  const state = {
    current: null,
    cleanup: null,
    installPrompt: null,
    sw: { supported: false, registered: false, ready: false, controlled: false }
  };
  let firstRender = true;

  /* ======================================================================
     Thème
     ====================================================================== */
  const lightQuery = root.matchMedia ? root.matchMedia('(prefers-color-scheme: light)') : null;

  function themePreference() {
    const saved = Abri.store.get(THEME_KEY, 'dark');
    return saved === 'light' || saved === 'auto' ? saved : 'dark';
  }

  function effectiveTheme(pref) {
    if (pref === 'auto') return lightQuery && lightQuery.matches ? 'light' : 'dark';
    return pref === 'light' ? 'light' : 'dark';
  }

  function applyTheme(pref) {
    const effective = effectiveTheme(pref);
    doc.documentElement.setAttribute('data-theme', effective);
    const meta = doc.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', effective === 'light' ? '#f3eee0' : '#0e110d');
    const btn = doc.getElementById('theme-btn');
    if (btn) {
      btn.innerHTML = icon(effective === 'dark' ? 'sun' : 'moon', 20);
      btn.setAttribute('aria-label', effective === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre');
      btn.title = effective === 'dark' ? 'Thème clair' : 'Thème sombre';
    }
  }

  Abri.theme = {
    preference: themePreference,
    current: function () { return effectiveTheme(themePreference()); },
    set: function (pref) {
      const value = pref === 'light' || pref === 'auto' ? pref : 'dark';
      Abri.store.set(THEME_KEY, value);
      applyTheme(value);
      Abri.bus.emit('abri:theme', { preference: value, effective: effectiveTheme(value) });
    },
    toggle: function () {
      Abri.theme.set(effectiveTheme(themePreference()) === 'dark' ? 'light' : 'dark');
    }
  };

  if (lightQuery && lightQuery.addEventListener) {
    lightQuery.addEventListener('change', function () {
      if (themePreference() === 'auto') applyTheme('auto');
    });
  }

  /* ======================================================================
     PWA / hors-ligne
     ====================================================================== */
  function updateInstallButton() {
    const btn = doc.getElementById('install-btn');
    if (!btn) return;
    btn.hidden = !state.installPrompt;
  }

  Abri.pwa = {
    status: function () {
      const protocol = root.location.protocol;
      return {
        protocol: protocol,
        file: protocol === 'file:',
        swSupported: state.sw.supported,
        registered: state.sw.registered,
        ready: state.sw.ready,
        controlled: state.sw.controlled,
        canInstall: !!state.installPrompt,
        online: typeof navigator.onLine === 'boolean' ? navigator.onLine : true,
        version: Abri.version
      };
    },

    promptInstall: async function () {
      const evt = state.installPrompt;
      if (!evt) return 'unavailable';
      state.installPrompt = null;
      updateInstallButton();
      try {
        evt.prompt();
        const choice = await evt.userChoice;
        return choice && choice.outcome ? choice.outcome : 'dismissed';
      } catch (e) {
        return 'dismissed';
      }
    },

    update: async function () {
      if (!('serviceWorker' in navigator)) return 'unsupported';
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (!reg) return 'unsupported';
        await reg.update();
        return 'checked';
      } catch (e) {
        return 'error';
      }
    }
  };

  function setPill(mode) {
    const pill = doc.getElementById('offline-pill');
    if (!pill) return;
    const label = pill.querySelector('.pill-label');
    let text = 'Local';
    let title = 'Préparation du cache hors-ligne…';
    pill.classList.remove('is-ok');
    if (mode === 'ready') {
      text = 'Hors-ligne prêt';
      title = 'Toutes les pages et ressources sont enregistrées sur cet appareil.';
      pill.classList.add('is-ok');
    } else if (mode === 'local') {
      text = '100 % local';
      title = 'Application ouverte depuis un fichier : aucune connexion nécessaire.';
      pill.classList.add('is-ok');
    } else if (mode === 'unsupported') {
      text = 'Local';
      title = 'Le cache hors-ligne n’est pas disponible ici, mais l’application ne fait aucune requête externe.';
    }
    if (label) label.textContent = text;
    pill.title = title;
    pill.dataset.mode = mode;
    Abri.bus.emit('abri:pwa', Abri.pwa.status());
  }

  function initServiceWorker() {
    if (root.location.protocol === 'file:') {
      state.sw = { supported: false, registered: false, ready: false, controlled: false };
      setPill('local');
      return;
    }
    if (!('serviceWorker' in navigator)) {
      setPill('unsupported');
      return;
    }
    state.sw.supported = true;
    setPill('pending');
    const hadController = !!navigator.serviceWorker.controller;

    navigator.serviceWorker.addEventListener('controllerchange', function () {
      state.sw.controlled = true;
      if (hadController) root.location.reload();
    });

    navigator.serviceWorker.register('sw.js').then(function (reg) {
      state.sw.registered = true;
      return navigator.serviceWorker.ready.then(function () {
        state.sw.ready = true;
        state.sw.controlled = !!navigator.serviceWorker.controller;
        setPill('ready');
        if (reg && reg.addEventListener) {
          reg.addEventListener('updatefound', function () {
            Abri.bus.emit('abri:pwa', Abri.pwa.status());
          });
        }
      });
    }).catch(function (err) {
      console.warn('[Abri] Service worker indisponible :', err);
      setPill('unsupported');
    });
  }

  function initPwa() {
    root.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      state.installPrompt = e;
      updateInstallButton();
      Abri.bus.emit('abri:pwa', Abri.pwa.status());
    });
    root.addEventListener('appinstalled', function () {
      state.installPrompt = null;
      updateInstallButton();
      Abri.ui.toast('Abri est installé sur cet appareil.');
      Abri.bus.emit('abri:pwa', Abri.pwa.status());
    });
    root.addEventListener('online', function () {
      Abri.bus.emit('abri:online', { online: true });
      Abri.bus.emit('abri:pwa', Abri.pwa.status());
    });
    root.addEventListener('offline', function () {
      Abri.bus.emit('abri:online', { online: false });
      Abri.bus.emit('abri:pwa', Abri.pwa.status());
    });
    initServiceWorker();
  }

  /* ======================================================================
     Navigation latérale
     ====================================================================== */
  function renderNav() {
    const nav = doc.getElementById('nav');
    if (!nav) return;
    const frag = doc.createDocumentFragment();
    frag.appendChild(h('div', { class: 'sidenav-head' },
      h('span', { class: 'sidenav-title', text: 'Navigation' }),
      h('button', { type: 'button', class: 'icon-btn', id: 'nav-close', 'aria-label': 'Fermer le menu', html: icon('close', 20) })
    ));
    Abri.views.grouped().forEach(function (group) {
      const wrap = h('div', { class: 'nav-group', role: 'group', 'aria-label': group.label },
        h('div', { class: 'nav-group-title', text: group.label })
      );
      group.views.forEach(function (v) {
        wrap.appendChild(h('a', { class: 'nav-link', href: '#/' + v.id, dataset: { view: v.id } },
          h('span', { class: 'nav-ico', html: icon(v.icon, 18) }),
          h('span', { class: 'nav-label', text: v.label })
        ));
      });
      frag.appendChild(wrap);
    });
    frag.appendChild(h('div', { class: 'nav-foot' },
      h('div', { html: icon('shield', 15) + ' <span>Aucune connexion requise</span>' }),
      h('div', { class: 'nav-version', text: 'Abri v' + Abri.version })
    ));
    nav.replaceChildren(frag);
  }

  function setNav(open) {
    const isOpen = !!open;
    doc.body.classList.toggle('nav-open', isOpen);
    const toggle = doc.getElementById('nav-toggle');
    if (toggle) toggle.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) {
      const close = doc.getElementById('nav-close');
      if (close) close.focus();
    }
  }

  function updateActiveNav(viewId) {
    const links = doc.querySelectorAll('.nav-link');
    Array.prototype.forEach.call(links, function (a) {
      if (viewId && a.dataset.view === viewId) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  /* ======================================================================
     Routeur (hash)
     ====================================================================== */
  function parseHash() {
    const raw = String(root.location.hash || '').replace(/^#\/?/, '');
    const parts = raw.split('/').filter(Boolean).map(function (p) {
      try { return decodeURIComponent(p); } catch (e) { return p; }
    });
    return { id: parts[0] || '', param: parts[1] || '', parts: parts };
  }

  function navigate(hash) {
    const target = String(hash || '#/');
    if (root.location.hash === target) renderRoute();
    else root.location.hash = target;
  }

  function notFound(id) {
    return h('section', { class: 'page-head' },
      h('div', { class: 'eyebrow', text: 'Page introuvable' }),
      h('h1', { text: 'Cette page n’existe pas.' }),
      h('p', { class: 'lede', text: 'Le lien demandé (' + (id || 'inconnu') + ') ne correspond à aucun espace d’Abri.' }),
      h('div', { class: 'hero-actions' },
        h('a', { class: 'btn btn-primary', href: '#/', html: icon('home', 18) + ' Revenir à l’accueil' })
      )
    );
  }

  function mountError(view, err) {
    console.error('[Abri] Erreur de la vue « ' + view.id + ' » :', err);
    return h('section', { class: 'page-head' },
      h('div', { class: 'eyebrow', text: 'Erreur d’affichage' }),
      h('h1', { text: 'Cet espace n’a pas pu s’afficher.' }),
      h('p', { class: 'lede', text: 'Une erreur interne est survenue dans « ' + view.label + ' ». Vos données enregistrées ne sont pas affectées.' }),
      h('div', { class: 'hero-actions' },
        h('a', { class: 'btn btn-primary', href: '#/', html: icon('home', 18) + ' Revenir à l’accueil' })
      )
    );
  }

  function renderRoute() {
    const container = doc.getElementById('vue');
    if (!container) return;
    const parsed = parseHash();
    const view = parsed.id ? Abri.views.get(parsed.id) : Abri.views.get('accueil');

    if (state.cleanup) {
      try { state.cleanup(); } catch (e) { console.warn('[Abri] Nettoyage de vue :', e); }
      state.cleanup = null;
    }
    container.replaceChildren();
    setNav(false);
    closeSearch();

    const ctx = {
      param: parsed.param,
      parts: parsed.parts.slice(1),
      route: parsed,
      navigate: navigate,
      refresh: function () { renderRoute(); }
    };

    if (view) {
      state.current = view;
      doc.title = view.label + ' — Abri';
      try {
        const result = view.mount(container, ctx);
        if (typeof result === 'function') state.cleanup = result;
      } catch (err) {
        container.replaceChildren(mountError(view, err));
      }
      updateActiveNav(view.id);
    } else {
      state.current = null;
      doc.title = 'Page introuvable — Abri';
      container.appendChild(notFound(parsed.id));
      updateActiveNav(null);
    }

    if (!firstRender) {
      try { container.focus({ preventScroll: true }); } catch (e) { /* ignoré */ }
      try { root.scrollTo(0, 0); } catch (e) { /* ignoré */ }
    }
    firstRender = false;
    Abri.bus.emit('abri:route', { view: view ? view.id : null, param: parsed.param });
  }

  Abri.app = {
    navigate: navigate,
    current: function () { return state.current; },
    refresh: function () { renderRoute(); }
  };

  /* ======================================================================
     Recherche (superposition)
     ====================================================================== */
  let searchActive = -1;
  let searchShown = [];

  function setActiveResult(index) {
    const list = doc.getElementById('search-results');
    if (!list) return;
    const items = list.querySelectorAll('.search-result');
    if (!items.length) { searchActive = -1; return; }
    searchActive = ((index % items.length) + items.length) % items.length;
    Array.prototype.forEach.call(items, function (item, i) {
      item.classList.toggle('is-active', i === searchActive);
    });
    const active = items[searchActive];
    if (active && active.scrollIntoView) active.scrollIntoView({ block: 'nearest' });
  }

  function renderSearch() {
    const input = doc.getElementById('search-input');
    const list = doc.getElementById('search-results');
    const hint = doc.getElementById('search-hint');
    if (!input || !list || !hint) return;
    const q = input.value.trim();
    let entries;
    if (!q) {
      entries = Abri.search.all().filter(function (e) {
        return e.id.indexOf('view:') === 0 && e.id !== 'view:accueil';
      });
      hint.textContent = 'Accès rapide — tapez un mot-clé : eau, brûlure, radio, réserve…';
    } else {
      entries = Abri.search.query(q, 20);
      hint.textContent = entries.length ? '' : 'Aucun résultat pour « ' + q + ' ». Essayez : eau, feu, brûlure, radio, réserve…';
    }
    hint.hidden = !hint.textContent;
    list.replaceChildren();
    searchShown = entries;
    searchActive = entries.length ? 0 : -1;
    entries.forEach(function (entry, i) {
      const link = h('a', {
        class: 'search-result' + (i === 0 ? ' is-active' : ''),
        href: entry.route,
        dataset: { index: String(i) }
      },
        h('span', { class: 'sr-kind', text: entry.section || 'Page' }),
        h('span', { class: 'sr-main' },
          h('strong', { text: entry.title }),
          entry.subtitle ? h('small', { text: entry.subtitle }) : null
        )
      );
      link.addEventListener('click', function (ev) {
        ev.preventDefault();
        closeSearch();
        navigate(entry.route);
      });
      link.addEventListener('mouseenter', function () { setActiveResult(i); });
      list.appendChild(h('li', {}, link));
    });
  }

  function openSearch(initial) {
    const layer = doc.getElementById('search-layer');
    const input = doc.getElementById('search-input');
    if (!layer || !input) return;
    layer.hidden = false;
    input.value = initial || '';
    renderSearch();
    setTimeout(function () {
      try { input.focus(); input.select(); } catch (e) { /* ignoré */ }
    }, 20);
  }

  function closeSearch() {
    const layer = doc.getElementById('search-layer');
    if (!layer || layer.hidden) return;
    layer.hidden = true;
  }

  function isSearchOpen() {
    const layer = doc.getElementById('search-layer');
    return !!(layer && !layer.hidden);
  }

  function initSearch() {
    const layer = doc.getElementById('search-layer');
    const input = doc.getElementById('search-input');
    if (!layer || !input) return;
    const ico = doc.getElementById('search-ico');
    if (ico) ico.innerHTML = icon('search', 18);
    const closeBtn = doc.getElementById('search-close');
    if (closeBtn) {
      closeBtn.innerHTML = icon('close', 20);
      closeBtn.addEventListener('click', closeSearch);
    }
    const openBtn = doc.getElementById('search-open');
    if (openBtn) openBtn.addEventListener('click', function () { openSearch(''); });
    layer.addEventListener('mousedown', function (e) {
      if (e.target === layer) closeSearch();
    });
    input.addEventListener('input', renderSearch);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActiveResult(searchActive + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActiveResult(searchActive - 1); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        const items = doc.querySelectorAll('#search-results .search-result');
        if (items[searchActive]) items[searchActive].click();
      }
    });
  }

  /* ======================================================================
     Écouteurs globaux & démarrage
     ====================================================================== */
  function bindChrome() {
    const skipLink = doc.querySelector('.skip-link');
    if (skipLink) skipLink.addEventListener('click', function () {
      const main = doc.getElementById('vue');
      if (main) main.focus();
    });

    const themeBtn = doc.getElementById('theme-btn');
    if (themeBtn) themeBtn.addEventListener('click', function () { Abri.theme.toggle(); });

    const installBtn = doc.getElementById('install-btn');
    if (installBtn) installBtn.addEventListener('click', function () {
      Abri.pwa.promptInstall().then(function (outcome) {
        if (outcome === 'accepted') Abri.ui.toast('Installation lancée.');
      });
    });

    const navToggle = doc.getElementById('nav-toggle');
    if (navToggle) navToggle.addEventListener('click', function () {
      setNav(!doc.body.classList.contains('nav-open'));
    });
    const navScrim = doc.getElementById('nav-scrim');
    if (navScrim) navScrim.addEventListener('click', function () { setNav(false); });
    const nav = doc.getElementById('nav');
    if (nav) {
      nav.addEventListener('click', function (e) {
        const target = e.target && e.target.closest ? e.target.closest('.nav-link, #nav-close') : null;
        if (!target) return;
        if (target.id === 'nav-close') { setNav(false); return; }
        if (root.location.hash === target.getAttribute('href')) {
          setNav(false);
          renderRoute();
        } else {
          setNav(false);
        }
      });
    }

    doc.addEventListener('keydown', function (e) {
      const open = isSearchOpen();
      if (e.key === 'Escape') {
        if (open) { closeSearch(); return; }
        if (doc.body.classList.contains('nav-open')) { setNav(false); return; }
      }
      if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k') {
        e.preventDefault();
        if (open) closeSearch(); else openSearch('');
        return;
      }
      if (e.key === '/' && !open && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const t = e.target;
        const tag = t && t.tagName ? t.tagName.toUpperCase() : '';
        const editing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable);
        if (!editing) {
          e.preventDefault();
          openSearch('');
        }
      }
    });

    root.addEventListener('hashchange', renderRoute);
  }

  function boot() {
    applyTheme(themePreference());
    renderNav();
    initSearch();
    bindChrome();
    initPwa();
    renderRoute();
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else boot();
})(typeof globalThis !== 'undefined' ? globalThis : this);

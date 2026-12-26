/* ==========================================================================
   Abri — noyau (sans DOM, testable sous Node)
   Expose window.Abri : bus d'événements, stockage local, registre de vues,
   registre de fiches, recherche plein texte et utilitaires.
   ========================================================================== */
(function (root) {
  'use strict';

  const Abri = root.Abri || (root.Abri = {});
  const VERSION = '0.1.0';

  Abri.version = VERSION;
  Abri.GROUPS = [
    { id: 'decouvrir', label: 'Découvrir' },
    { id: 'outils', label: 'Outils' },
    { id: 'organisation', label: 'Organisation' },
    { id: 'app', label: 'Application' }
  ];

  /* ---------- Bus d'événements ---------- */
  const listeners = new Map();

  Abri.bus = {
    on(evt, fn) {
      if (typeof fn !== 'function') return function () {};
      let set = listeners.get(evt);
      if (!set) {
        set = new Set();
        listeners.set(evt, set);
      }
      set.add(fn);
      return function () { Abri.bus.off(evt, fn); };
    },
    off(evt, fn) {
      const set = listeners.get(evt);
      if (set) set.delete(fn);
    },
    emit(evt, detail) {
      const set = listeners.get(evt);
      if (!set) return;
      Array.from(set).forEach(function (fn) {
        try { fn(detail); } catch (err) { console.error('[Abri] écouteur « ' + evt + ' » :', err); }
      });
    }
  };

  /* ---------- Utilitaires ---------- */
  function normalize(value) {
    return String(value == null ? '' : value)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  Abri.util = {
    normalize: normalize,

    clamp(value, min, max) {
      const n = Number(value);
      if (!Number.isFinite(n)) return min;
      return Math.min(max, Math.max(min, n));
    },

    /** Arrondit un nombre au pas donné (0.1 par défaut). */
    roundTo(value, step) {
      const s = Number(step) > 0 ? Number(step) : 1;
      return Math.round((Number(value) || 0) / s) * s;
    },

    debounce(fn, ms) {
      let timer = null;
      return function () {
        const args = arguments;
        const self = this;
        clearTimeout(timer);
        timer = setTimeout(function () { fn.apply(self, args); }, ms == null ? 150 : ms);
      };
    },

    formatNumber(value, digits, locale) {
      const n = Number(value);
      if (!Number.isFinite(n)) return '—';
      const opts = { minimumFractionDigits: digits || 0, maximumFractionDigits: digits == null ? 1 : digits };
      try { return n.toLocaleString(locale || 'fr-FR', opts); } catch (e) { return String(n); }
    },

    /** Date ISO (AAAA-MM-JJ) → « 26 déc. 2026 » ; renvoie '' si invalide. */
    formatDate(iso, locale) {
      if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(String(iso))) return '';
      const parts = String(iso).split('-').map(Number);
      const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
      if (d.getUTCFullYear() !== parts[0] || d.getUTCMonth() !== parts[1] - 1 || d.getUTCDate() !== parts[2]) return '';
      try {
        return d.toLocaleDateString(locale || 'fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
      } catch (e) {
        return String(iso);
      }
    },

    /** Date locale d'aujourd'hui au format AAAA-MM-JJ. */
    todayISO() {
      const d = new Date();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return d.getFullYear() + '-' + m + '-' + day;
    },

    /** Ajoute (ou retire si négatif) des jours à une date ISO. */
    addDays(iso, days) {
      const parts = String(iso || '').split('-').map(Number);
      const d = new Date(Date.UTC(parts[0] || 1970, (parts[1] || 1) - 1, parts[2] || 1));
      d.setUTCDate(d.getUTCDate() + Number(days || 0));
      return d.toISOString().slice(0, 10);
    },

    uid(prefix) {
      return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
    },

    /** Échappement HTML minimal pour toute chaîne insérée via innerHTML. */
    escapeHtml(value) {
      return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }
  };

  /* ---------- Stockage local ---------- */
  const STORE_PREFIX = 'abri:';
  const memory = new Map();

  function storageAvailable() {
    try {
      if (typeof localStorage === 'undefined' || !localStorage) return false;
      const probe = STORE_PREFIX + '__probe';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      return true;
    } catch (e) {
      return false;
    }
  }

  let persistent = storageAvailable();

  const store = {
    prefix: STORE_PREFIX,

    get(key, fallback) {
      const k = STORE_PREFIX + key;
      let raw = null;
      if (persistent) {
        try { raw = localStorage.getItem(k); } catch (e) { raw = null; persistent = false; }
      }
      if (raw == null && memory.has(k)) raw = memory.get(k);
      if (raw == null) return fallback === undefined ? null : fallback;
      try { return JSON.parse(raw); } catch (e) { return fallback === undefined ? null : fallback; }
    },

    set(key, value) {
      const k = STORE_PREFIX + key;
      const raw = JSON.stringify(value === undefined ? null : value);
      memory.set(k, raw);
      if (persistent) {
        try { localStorage.setItem(k, raw); } catch (e) { persistent = false; }
      }
      Abri.bus.emit('abri:store', { key: key });
      return value;
    },

    remove(key) {
      const k = STORE_PREFIX + key;
      memory.delete(k);
      if (persistent) {
        try { localStorage.removeItem(k); } catch (e) { persistent = false; }
      }
      Abri.bus.emit('abri:store', { key: key });
    },

    keys() {
      const found = new Set();
      for (const k of memory.keys()) found.add(k);
      if (persistent) {
        try {
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.indexOf(STORE_PREFIX) === 0) found.add(k);
          }
        } catch (e) { persistent = false; }
      }
      return Array.from(found)
        .map(function (k) { return k.slice(STORE_PREFIX.length); })
        .filter(function (k) { return k && k.indexOf('__') !== 0; })
        .sort();
    },

    /** Tout exporter (sauvegarde lisible, sans aucune donnée technique du navigateur). */
    exportAll() {
      const data = {};
      store.keys().forEach(function (k) { data[k] = store.get(k); });
      return { app: 'abri', version: VERSION, exportedAt: new Date().toISOString(), data: data };
    },

    /** Importer une sauvegarde Abri ; remplace les clés présentes dans le fichier. */
    importAll(payload) {
      if (!payload || typeof payload !== 'object' || payload.app !== 'abri' || !payload.data || typeof payload.data !== 'object' || Array.isArray(payload.data)) {
        throw new Error('Sauvegarde Abri invalide');
      }
      const keys = Object.keys(payload.data).filter(function (k) { return k && k.indexOf('__') !== 0; });
      store.clearAll();
      keys.forEach(function (k) { store.set(k, payload.data[k]); });
      return { imported: keys.length };
    },

    clearAll() {
      store.keys().forEach(function (k) {
        const full = STORE_PREFIX + k;
        memory.delete(full);
        if (persistent) {
          try { localStorage.removeItem(full); } catch (e) { persistent = false; }
        }
      });
      Abri.bus.emit('abri:store', { key: '*' });
    },

    /** État du stockage, utile pour l'écran Réglages. */
    info() {
      const keys = store.keys();
      let bytes = 0;
      keys.forEach(function (k) {
        const raw = persistent ? localStorage.getItem(STORE_PREFIX + k) : memory.get(STORE_PREFIX + k);
        if (raw) bytes += raw.length * 2;
      });
      return { persistent: persistent, keys: keys.length, bytesApprox: bytes };
    }
  };

  Abri.store = store;

  /* ---------- Recherche ---------- */
  const searchEntries = [];
  const searchIds = new Set();

  const search = {
    add(entry) {
      if (!entry || !entry.title || !entry.route) return;
      const id = entry.id || entry.route;
      if (searchIds.has(id)) return;
      searchIds.add(id);
      searchEntries.push({
        id: id,
        title: String(entry.title),
        subtitle: entry.subtitle ? String(entry.subtitle) : '',
        section: entry.section ? String(entry.section) : '',
        text: entry.text ? String(entry.text) : '',
        keywords: Array.isArray(entry.keywords) ? entry.keywords.map(String) : [],
        route: String(entry.route)
      });
    },

    all() { return searchEntries.slice(); },

    get(id) { return searchEntries.find(function (e) { return e.id === id; }) || null; },

    /** Recherche insensible à la casse et aux accents, tous les mots doivent apparaître. */
    query(q, limit) {
      const needle = normalize(q);
      const max = limit == null ? 12 : limit;
      if (!needle) return [];
      const terms = needle.split(' ').filter(Boolean);
      const scored = [];
      searchEntries.forEach(function (entry) {
        const title = normalize(entry.title);
        const haystack = normalize([entry.title, entry.subtitle, entry.text, entry.keywords.join(' ')].join(' '));
        for (let i = 0; i < terms.length; i++) {
          if (haystack.indexOf(terms[i]) === -1) return;
        }
        let score = 0;
        if (title === needle) score += 100;
        else if (title.indexOf(needle) === 0) score += 60;
        else if (title.indexOf(needle) !== -1) score += 35;
        terms.forEach(function (t) { if (title.indexOf(t) !== -1) score += 12; });
        score += Math.min(8, entry.text.length / 250);
        scored.push({ entry: entry, score: score });
      });
      scored.sort(function (a, b) {
        return b.score - a.score || a.entry.title.localeCompare(b.entry.title, 'fr');
      });
      return scored.slice(0, max).map(function (s) { return s.entry; });
    }
  };

  Abri.search = search;

  /* ---------- Vues ---------- */
  const viewList = [];

  const views = {
    register(view) {
      if (!view || !view.id || !view.label || typeof view.mount !== 'function') {
        console.warn('[Abri] vue invalide ignorée :', view && (view.id || view.label));
        return false;
      }
      if (viewList.some(function (v) { return v.id === view.id; })) {
        console.warn('[Abri] vue en double ignorée :', view.id);
        return false;
      }
      const group = Abri.GROUPS.some(function (g) { return g.id === view.group; }) ? view.group : 'outils';
      const v = {
        id: String(view.id),
        label: String(view.label),
        icon: view.icon || 'dot',
        group: group,
        order: Number.isFinite(view.order) ? view.order : 100,
        description: view.description ? String(view.description) : '',
        keywords: Array.isArray(view.keywords) ? view.keywords.map(String) : [],
        featured: !!view.featured,
        mount: view.mount
      };
      viewList.push(v);
      const groupLabel = (Abri.GROUPS.find(function (g) { return g.id === group; }) || {}).label || 'Page';
      search.add({
        id: 'view:' + v.id,
        title: v.label,
        subtitle: v.description,
        section: groupLabel,
        text: [v.label, v.description, v.keywords.join(' ')].join(' '),
        route: '#/' + v.id
      });
      return true;
    },

    all() {
      return viewList.slice().sort(function (a, b) {
        return a.order - b.order || a.label.localeCompare(b.label, 'fr');
      });
    },

    get(id) {
      return viewList.find(function (v) { return v.id === id; }) || null;
    },

    has(id) {
      return viewList.some(function (v) { return v.id === id; });
    },

    grouped() {
      return Abri.GROUPS.map(function (g) {
        return {
          id: g.id,
          label: g.label,
          views: views.all().filter(function (v) { return v.group === g.id; })
        };
      }).filter(function (g) { return g.views.length > 0; });
    }
  };

  Abri.views = views;

  /* ---------- Fiches savoir ---------- */
  const guideCategories = [];
  const guideSheets = [];

  function sectionText(section) {
    if (!section || typeof section !== 'object') return '';
    const parts = [section.heading, section.text];
    if (Array.isArray(section.bullets)) parts.push(section.bullets.join(' '));
    if (Array.isArray(section.steps)) {
      section.steps.forEach(function (st) {
        parts.push(typeof st === 'string' ? st : [st && st.title, st && st.text].filter(Boolean).join(' '));
      });
    }
    if (section.callout) parts.push([section.callout.title, section.callout.text].filter(Boolean).join(' '));
    if (section.table && Array.isArray(section.table.rows)) {
      section.table.rows.forEach(function (row) {
        parts.push(Array.isArray(row) ? row.join(' ') : Object.values(row || {}).join(' '));
      });
    }
    return parts.filter(Boolean).join(' ');
  }

  const guides = {
    registerCategory(cat) {
      if (!cat || !cat.id || !cat.title) {
        console.warn('[Abri] catégorie de fiches invalide ignorée');
        return false;
      }
      if (guideCategories.some(function (c) { return c.id === cat.id; })) return false;
      guideCategories.push({
        id: String(cat.id),
        title: String(cat.title),
        blurb: cat.blurb ? String(cat.blurb) : '',
        icon: cat.icon || 'book',
        order: Number.isFinite(cat.order) ? cat.order : guideCategories.length * 10
      });
      guideCategories.sort(function (a, b) { return a.order - b.order; });
      return true;
    },

    registerSheet(sheet) {
      if (!sheet || !sheet.id || !sheet.title || !sheet.category || !Array.isArray(sheet.sections) || sheet.sections.length === 0) {
        console.warn('[Abri] fiche invalide ignorée :', sheet && (sheet.id || sheet.title));
        return false;
      }
      if (guideSheets.some(function (s) { return s.id === sheet.id; })) {
        console.warn('[Abri] fiche en double ignorée :', sheet.id);
        return false;
      }
      guideSheets.push(sheet);
      const text = [
        sheet.summary,
        Array.isArray(sheet.keyPoints) ? sheet.keyPoints.join(' ') : '',
        sheet.sections.map(sectionText).join(' '),
        Array.isArray(sheet.warnings) ? sheet.warnings.join(' ') : '',
        Array.isArray(sheet.keywords) ? sheet.keywords.join(' ') : ''
      ].filter(Boolean).join(' ');
      search.add({
        id: 'sheet:' + sheet.id,
        title: sheet.title,
        subtitle: sheet.summary || '',
        section: 'Fiche',
        text: text,
        keywords: Array.isArray(sheet.keywords) ? sheet.keywords : [],
        route: '#/fiches/' + sheet.id
      });
      return true;
    },

    categories() { return guideCategories.slice(); },

    getCategory(id) { return guideCategories.find(function (c) { return c.id === id; }) || null; },

    sheets() { return guideSheets.slice(); },

    getSheet(id) { return guideSheets.find(function (s) { return s.id === id; }) || null; },

    sheetsByCategory(categoryId) {
      return guideSheets.filter(function (s) { return s.category === categoryId; });
    }
  };

  Abri.guides = guides;

  /* ---------- Réinitialisation (tests) ---------- */
  Abri._reset = function () {
    viewList.length = 0;
    guideCategories.length = 0;
    guideSheets.length = 0;
    searchEntries.length = 0;
    searchIds.clear();
    listeners.clear();
    memory.clear();
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Abri;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);

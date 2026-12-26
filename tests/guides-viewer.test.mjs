import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Abri = require('../js/core.js');
require('../js/ui.js');

function fresh() {
  Abri._reset();
  delete require.cache[require.resolve('../features/guides/guides.js')];
  require('../features/guides/guides.js');
  return Abri;
}

function registerFixture() {
  Abri.guides.registerCategory({ id: 'eau', title: 'Eau', icon: 'drop', blurb: 'Boire et purifier.', order: 10 });
  Abri.guides.registerCategory({ id: 'feu', title: 'Feu & énergie', icon: 'flame', blurb: 'Chauffer et s’éclairer.', order: 30 });
  Abri.guides.registerCategory({ id: 'vide', title: 'Catégorie vide', icon: 'box', blurb: 'Rien pour l’instant.', order: 50 });

  Abri.guides.registerSheet({
    id: 'purifier-eau',
    category: 'eau',
    title: 'Purifier l’eau',
    summary: 'Faire bouillir ou javelliser une eau claire.',
    level: 'essentiel',
    minutes: 6,
    keywords: ['javel', 'bouillir'],
    keyPoints: [
      'Faire bouillir 1 minute à gros bouillons.',
      'Filtrer avant la Javel.'
    ],
    sections: [
      {
        heading: 'Faire bouillir',
        text: 'La méthode la plus sûre.',
        bullets: ['Couvrir après ébullition.'],
        steps: [
          { title: 'Filtrer', text: 'Retirer les particules.' },
          { title: 'Porter à ébullition', text: 'Compter 1 minute.' }
        ]
      },
      {
        heading: 'Désinfecter',
        text: 'Javel sur eau claire uniquement.',
        table: { head: ['Méthode', 'Limite'], rows: [['Ébullition', 'Pas les métaux'], ['Javel', 'Eau claire']] },
        callout: { tone: 'danger', title: 'Prudence', text: 'Jamais de Javel parfumée.' }
      }
    ],
    warnings: ['Ne buvez jamais une eau trouble non filtrée.'],
    sources: ['Santé publique France — L’eau du robinet (2024)'],
    related: ['stocker-eau', 'inconnue']
  });

  Abri.guides.registerSheet({
    id: 'stocker-eau',
    category: 'eau',
    title: 'Stocker l’eau',
    summary: 'Contenants propres et rotation.',
    level: 'utile',
    minutes: 4,
    keyPoints: ['Récipient propre et fermé.', 'À l’abri de la lumière.'],
    sections: [{ heading: 'Contenants', text: 'Bouteilles et bidons alimentaires.' }],
    warnings: ['Ne réutilisez pas de bidon de produit chimique.'],
    sources: ['ANSES — Eau de boisson'],
    related: ['purifier-eau']
  });

  Abri.guides.registerSheet({
    id: 'faire-du-feu',
    category: 'feu',
    title: 'Faire du feu',
    summary: 'Allumage au sec et en sécurité.',
    level: 'essentiel',
    minutes: 5,
    keyPoints: ['Préparer l’amadou.', 'Éloigner les matières inflammables.'],
    sections: [{ heading: 'Allumer', text: 'Petits bois d’abord.' }],
    warnings: ['Feu jamais laissé sans surveillance.'],
    sources: ['Sécurité civile — Feux de camp']
  });

  Abri.guides.registerSheet({
    id: 'pieces',
    category: 'feu',
    title: 'Pièces & énergie',
    summary: 'Réduire la consommation électrique.',
    level: 'utile',
    minutes: 3,
    keyPoints: ['Éteindre les veilles.', 'Éclairer par zones.'],
    sections: [{ heading: 'Éclairage', text: 'Une lampe par pièce.' }],
    warnings: ['Pas de groupe électrogène en intérieur.'],
    sources: ['ADEME — Sobriété']
  });
}

/* ---------- Mini DOM factice pour tester le rendu sans navigateur ---------- */

function createText(value) {
  return { nodeType: 3, textContent: String(value == null ? '' : value), parentNode: null };
}

function createDocument() {
  function createElement(tag) {
    const el = {
      nodeType: 1,
      tagName: String(tag).toUpperCase(),
      children: [],
      attributes: {},
      dataset: {},
      style: {},
      listeners: {},
      parentNode: null,
      value: '',
      _html: '',
      get className() { return this.attributes.class || ''; },
      set className(v) { this.attributes.class = String(v); },
      get id() { return this.attributes.id || ''; },
      set id(v) { this.attributes.id = String(v); },
      setAttribute(k, v) {
        const key = String(k);
        this.attributes[key] = String(v);
        if (key === 'value') this.value = String(v);
      },
      getAttribute(k) {
        const key = String(k);
        return Object.prototype.hasOwnProperty.call(this.attributes, key) ? this.attributes[key] : null;
      },
      hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attributes, String(k)); },
      removeAttribute(k) { delete this.attributes[String(k)]; },
      appendChild(child) {
        if (!child) return child;
        if (child.nodeType === 11) {
          child.children.slice().forEach((c) => this.appendChild(c));
          return child;
        }
        child.parentNode = this;
        this.children.push(child);
        return child;
      },
      append(...nodes) {
        nodes.forEach((n) => {
          if (typeof n === 'string') this.appendChild(createText(n));
          else if (n) this.appendChild(n);
        });
      },
      replaceChildren(...nodes) {
        this.children = [];
        this._html = '';
        this.append(...nodes);
      },
      addEventListener(type, fn) {
        if (!this.listeners[type]) this.listeners[type] = [];
        this.listeners[type].push(fn);
      },
      removeEventListener(type, fn) {
        this.listeners[type] = (this.listeners[type] || []).filter((f) => f !== fn);
      },
      dispatch(type, ev) {
        (this.listeners[type] || []).slice().forEach((fn) => fn(ev || { target: this, preventDefault() {} }));
      },
      get textContent() {
        if (!this.children.length) return '';
        return this.children.map((c) => (c.nodeType === 3 ? c.textContent : c.textContent)).join('');
      },
      set textContent(v) {
        this.children = [];
        this._html = '';
        this.appendChild(createText(v == null ? '' : v));
      },
      get innerHTML() { return this._html; },
      set innerHTML(v) {
        this.children = [];
        this._html = String(v == null ? '' : v);
      }
    };
    return el;
  }
  return {
    createElement,
    createTextNode: createText,
    createDocumentFragment() { return { nodeType: 11, children: [], appendChild(c) { this.children.push(c); return c; } }; }
  };
}

function withDom(run) {
  globalThis.document = createDocument();
  try { return run(); } finally { delete globalThis.document; }
}

function walk(node, out = []) {
  if (!node) return out;
  out.push(node);
  (node.children || []).forEach((c) => walk(c, out));
  return out;
}

function allText(node) {
  return walk(node)
    .filter((n) => n.nodeType === 3)
    .map((n) => n.textContent)
    .join(' ');
}

function byClass(root, cls) {
  return walk(root).filter((n) => n.nodeType === 1 && String(n.className).split(/\s+/).includes(cls));
}

function byTag(root, tag) {
  return walk(root).filter((n) => n.nodeType === 1 && n.tagName === tag.toUpperCase());
}

/* ====================================================================== */

test('le script se charge sans DOM et enregistre la vue avec les métadonnées exactes', () => {
  assert.equal(typeof document, 'undefined');
  fresh();
  const view = Abri.views.get('fiches');
  assert.ok(view, 'vue fiches enregistrée');
  assert.equal(view.id, 'fiches');
  assert.equal(view.label, 'Fiches savoir');
  assert.equal(view.icon, 'book');
  assert.equal(view.group, 'decouvrir');
  assert.equal(view.order, 10);
  assert.equal(view.description, 'Fiches pratiques : eau, nourriture, feu, abri, santé, catastrophes');
  assert.deepEqual(view.keywords, ['guide', 'fiches', 'savoir']);
  assert.equal(typeof view.mount, 'function');
  assert.ok(Abri.search.query('fiches savoir').some((e) => e.route === '#/fiches'));
});

test('filterSheets : recherche locale insensible aux accents, multi-mots et par catégorie', () => {
  fresh();
  registerFixture();
  const sheets = Abri.guides.sheets();
  const filter = Abri.guidesViewer.filterSheets;

  assert.equal(filter(sheets, '', 'all').length, 4);
  assert.equal(filter(sheets, '   ', 'all').length, 4);
  assert.equal(filter(sheets, 'JAVEL')[0].id, 'purifier-eau');
  assert.equal(filter(sheets, 'eau claire').length, 1);
  assert.equal(filter(sheets, 'eau claire')[0].id, 'purifier-eau');
  assert.equal(filter(sheets, 'ebullition').length, 1);
  assert.equal(filter(sheets, 'parfumee')[0].id, 'purifier-eau');
  assert.equal(filter(sheets, 'metaux')[0].id, 'purifier-eau');
  assert.equal(filter(sheets, 'surveillance')[0].id, 'faire-du-feu');
  assert.equal(filter(sheets, 'introuvable').length, 0);
  assert.equal(filter(sheets, '', 'feu').length, 2);
  assert.equal(filter(sheets, 'javel', 'feu').length, 0);
  assert.equal(filter(sheets, '', 'inconnue').length, 0);
  assert.deepEqual(filter(null, 'eau'), []);
  assert.equal(filter([null, { id: 'x', category: 'eau', title: 'Sans champs', sections: [] }], 'sans').length, 1);
  assert.equal(filter(sheets, 'feu javel').length, 0);
});

test('sheetHaystack couvre texte, listes, étapes, tableaux, encarts et avertissements', () => {
  fresh();
  registerFixture();
  const sheet = Abri.guides.getSheet('purifier-eau');
  const hay = Abri.guidesViewer.sheetHaystack(sheet);
  for (const needle of ['bouillir', 'couvrir', 'particules', 'métaux', 'prudence', 'parfumée', 'trouble']) {
    assert.match(hay, new RegExp(needle, 'i'));
  }
  assert.equal(Abri.guidesViewer.sheetHaystack(null), '');
});

test('resolveGuideTarget distingue accueil, catégorie, fiche et inconnu', () => {
  fresh();
  registerFixture();
  const cats = Abri.guides.categories();
  const sheets = Abri.guides.sheets();
  const resolve = Abri.guidesViewer.resolveGuideTarget;

  assert.equal(resolve('', cats, sheets).type, 'home');
  assert.equal(resolve(null, cats, sheets).type, 'home');
  assert.equal(resolve('eau', cats, sheets).type, 'category');
  assert.equal(resolve('eau', cats, sheets).category.id, 'eau');
  assert.equal(resolve('  vide ', cats, sheets).category.id, 'vide');
  assert.equal(resolve('purifier-eau', cats, sheets).type, 'sheet');
  assert.equal(resolve('purifier-eau', cats, sheets).sheet.id, 'purifier-eau');
  const unknown = resolve('fantome', cats, sheets);
  assert.equal(unknown.type, 'unknown');
  assert.equal(unknown.param, 'fantome');
});

test('groupByCategory ordonne les catégories, garde les vides et range les orphelines', () => {
  fresh();
  registerFixture();
  const groups = Abri.guidesViewer.groupByCategory(Abri.guides.sheets(), Abri.guides.categories());
  assert.deepEqual(groups.map((g) => g.id), ['eau', 'feu', 'vide']);
  assert.deepEqual(groups.map((g) => g.sheets.length), [2, 2, 0]);
  assert.equal(groups[1].title, 'Feu & énergie');
  assert.equal(groups[1].blurb, 'Chauffer et s’éclairer.');

  const orphans = Abri.guidesViewer.groupByCategory(
    [{ id: 'orpheline', category: 'absente', title: 'Orpheline', sections: [] }],
    Abri.guides.categories()
  );
  const last = orphans[orphans.length - 1];
  assert.equal(last.title, 'Autres fiches');
  assert.equal(last.sheets[0].id, 'orpheline');
  assert.deepEqual(Abri.guidesViewer.groupByCategory(null, null), []);
});

test('relatedSheets masque les ids inconnus, les doublons et l’auto-référence', () => {
  fresh();
  registerFixture();
  const sheets = Abri.guides.sheets();
  assert.deepEqual(
    Abri.guidesViewer.relatedSheets(Abri.guides.getSheet('purifier-eau'), sheets).map((s) => s.id),
    ['stocker-eau']
  );
  const weird = { id: 'a', related: ['a', 'stocker-eau', 'stocker-eau', 'fantome'] };
  assert.deepEqual(
    Abri.guidesViewer.relatedSheets(weird, sheets).map((s) => s.id),
    ['stocker-eau']
  );
  assert.deepEqual(Abri.guidesViewer.relatedSheets({ id: 'b', related: 'stocker-eau' }, sheets), []);
});

test('neighbors donne précédente et suivante dans la même catégorie', () => {
  fresh();
  registerFixture();
  const sheets = Abri.guides.sheets();
  const { neighbors } = Abri.guidesViewer;

  const first = neighbors(Abri.guides.getSheet('purifier-eau'), sheets);
  assert.equal(first.prev, null);
  assert.equal(first.next.id, 'stocker-eau');
  assert.equal(first.index, 0);
  assert.equal(first.total, 2);

  const second = neighbors(Abri.guides.getSheet('stocker-eau'), sheets);
  assert.equal(second.prev.id, 'purifier-eau');
  assert.equal(second.next, null);

  const otherCat = neighbors(Abri.guides.getSheet('faire-du-feu'), sheets);
  assert.equal(otherCat.prev, null);
  assert.equal(otherCat.next.id, 'pieces');

  assert.equal(neighbors({ id: 'absent', category: 'eau' }, sheets).index, -1);
  assert.deepEqual(neighbors(null, sheets), { index: -1, total: 0, prev: null, next: null });
});

test('levelLabel, minutesLabel et sectionsLabel tolèrent les valeurs absentes', () => {
  const v = Abri.guidesViewer;
  assert.equal(v.levelLabel('essentiel'), 'Essentiel');
  assert.equal(v.levelLabel('utile'), 'Utile');
  assert.equal(v.levelLabel('autre'), '');
  assert.equal(v.minutesLabel(6), '6 min de lecture');
  assert.equal(v.minutesLabel(0), '');
  assert.equal(v.minutesLabel(undefined), '');
  assert.equal(v.sectionsLabel({ sections: [{ heading: 'a' }, { heading: 'b' }] }), '2 sections');
  assert.equal(v.sectionsLabel({ sections: [{ heading: 'a' }] }), '1 section');
  assert.equal(v.sectionsLabel({}), '');
});

test('mount accueil : filtre texte, puces de catégorie et réinitialisation', () => {
  fresh();
  registerFixture();
  withDom(() => {
    const root = document.createElement('main');
    const cleanup = Abri.views.get('fiches').mount(root, { param: '' });
    assert.equal(typeof cleanup, 'function');

    const input = walk(root).find((n) => n.nodeType === 1 && n.id === 'guides-filter-input');
    assert.ok(input, 'champ de filtre présent');
    const results = byClass(root, 'guides-results')[0];
    assert.ok(results);

    assert.match(allText(results), /Purifier l’eau/);
    assert.match(allText(results), /Faire du feu/);
    assert.match(allText(results), /Catégorie vide/);
    assert.match(allText(root), /Aucune fiche publiée dans cette catégorie/);

    input.value = 'javel';
    input.dispatch('input');
    assert.match(allText(results), /Purifier l’eau/);
    assert.doesNotMatch(allText(results), /Faire du feu/);
    assert.match(allText(root), /1 fiche sur 4/);

    input.value = 'zzz-introuvable';
    input.dispatch('input');
    assert.match(allText(results), /Aucune fiche trouvée/);
    const reset = byClass(results, 'btn')[0];
    assert.ok(reset);
    reset.dispatch('click');
    assert.match(allText(results), /Faire du feu/);
    assert.equal(input.value, '');

    const chips = byClass(root, 'chip');
    const id = chips.find((c) => c.dataset.cat === 'eau');
    assert.ok(id);
    id.dispatch('click');
    assert.equal(id.getAttribute('aria-pressed'), 'true');
    assert.match(allText(results), /Purifier l’eau/);
    assert.doesNotMatch(allText(results), /Faire du feu/);

    const videChip = chips.find((c) => c.dataset.cat === 'vide');
    videChip.dispatch('click');
    assert.match(allText(results), /Catégorie vide/);
  });
});

test('mount accueil sans fiche, catégorie vide, fiche inconnue : messages clairs et retour', () => {
  fresh();
  withDom(() => {
    const root = document.createElement('main');
    Abri.views.get('fiches').mount(root, { param: '' });
    assert.match(allText(root), /pas encore disponibles/);
    assert.equal(byTag(root, 'h1').length, 1);
  });

  fresh();
  Abri.guides.registerCategory({ id: 'vide', title: 'Catégorie vide', icon: 'box', blurb: 'Rien.', order: 10 });
  withDom(() => {
    const root = document.createElement('main');
    Abri.views.get('fiches').mount(root, { param: 'vide' });
    assert.match(allText(root), /Catégorie vide/);
    assert.match(allText(root), /Aucune fiche n’est encore publiée/);
    assert.ok(walk(root).some((n) => n.nodeType === 1 && n.tagName === 'A' && n.getAttribute('href') === '#/fiches'));
  });

  fresh();
  registerFixture();
  withDom(() => {
    const root = document.createElement('main');
    Abri.views.get('fiches').mount(root, { param: 'fantome' });
    assert.match(allText(root), /Cette fiche n’est pas disponible/);
    const link = walk(root).find((n) => n.nodeType === 1 && n.tagName === 'A' && n.getAttribute('href') === '#/fiches');
    assert.ok(link, 'lien de retour vers les fiches');
  });
});

test('mount catégorie liste uniquement ses fiches avec fil d’Ariane', () => {
  fresh();
  registerFixture();
  withDom(() => {
    const root = document.createElement('main');
    Abri.views.get('fiches').mount(root, { param: 'feu' });
    assert.match(allText(root), /Faire du feu/);
    assert.match(allText(root), /Pièces & énergie/);
    assert.doesNotMatch(allText(root), /Purifier l’eau/);
    assert.equal(byTag(root, 'h1').length, 1);
    const crumb = byClass(root, 'guides-crumb')[0];
    assert.ok(crumb && crumb.getAttribute('aria-label') === 'Fil d’Ariane');
  });
});

test('mount détail : tous les blocs, liens liés valides, voisines et impression', () => {
  fresh();
  registerFixture();
  withDom(() => {
    let printed = 0;
    globalThis.print = () => { printed += 1; };
    try {
      const root = document.createElement('main');
      Abri.views.get('fiches').mount(root, { param: 'purifier-eau' });
      const text = allText(root);
      const article = byClass(root, 'guides-sheet')[0];
      assert.ok(article);
      assert.equal(byTag(root, 'h1').length, 1);
      assert.equal(byTag(root, 'h1')[0].textContent, 'Purifier l’eau');

      assert.match(text, /Essentiel/);
      assert.match(text, /6 min de lecture/);
      assert.match(text, /2 sections/);
      assert.match(text, /javel/);
      assert.match(text, /Faire bouillir 1 minute à gros bouillons\./);
      assert.match(text, /La méthode la plus sûre\./);
      assert.match(text, /Couvrir après ébullition\./);
      assert.match(text, /Filtrer/);
      assert.match(text, /Retirer les particules\./);
      assert.match(text, /Porter à ébullition/);
      assert.match(text, /Méthode/);
      assert.match(text, /Pas les métaux/);
      assert.match(text, /Prudence/);
      assert.match(text, /Jamais de Javel parfumée\./);
      assert.match(text, /Ne buvez jamais une eau trouble non filtrée\./);
      assert.match(text, /Santé publique France — L’eau du robinet \(2024\)/);
      assert.match(text, /Stocker l’eau/);

      const header = byClass(root, 'print-header')[0];
      assert.ok(header && /Abri — Fiches savoir · Eau · Purifier l’eau/.test(header.textContent));
      assert.ok(byClass(root, 'callout-danger').length >= 1);
      assert.ok(byClass(root, 'guides-keypoints').length === 1);
      assert.ok(byClass(root, 'guides-table').length === 1);

      const links = byTag(root, 'a').map((a) => a.getAttribute('href'));
      assert.ok(links.includes('#/fiches/stocker-eau'));
      assert.ok(!links.includes('#/fiches/inconnue'), 'lien lié inconnu masqué');

      const pager = byClass(root, 'guides-pager')[0];
      assert.ok(pager);
      const pagerHrefs = byTag(pager, 'a').map((a) => a.getAttribute('href'));
      assert.deepEqual(pagerHrefs, ['#/fiches/stocker-eau']);

      const printBtn = byTag(root, 'button').find((b) => /Imprimer la fiche/.test(allText(b)));
      assert.ok(printBtn, 'bouton Imprimer présent');
      assert.ok(printBtn.parentNode && /\bno-print\b/.test(printBtn.parentNode.className));
      printBtn.dispatch('click');
      assert.equal(printed, 1);

      const root2 = document.createElement('main');
      Abri.views.get('fiches').mount(root2, { param: 'stocker-eau' });
      const pager2 = byClass(root2, 'guides-pager')[0];
      assert.deepEqual(byTag(pager2, 'a').map((a) => a.getAttribute('href')), ['#/fiches/purifier-eau']);
    } finally {
      delete globalThis.print;
    }
  });
});

test('mount détail échappe les données dynamiques sans créer de balises', () => {
  fresh();
  Abri.guides.registerCategory({ id: 'test', title: 'Catégorie <b>test</b>', icon: 'book', order: 1 });
  Abri.guides.registerSheet({
    id: 'piege',
    category: 'test',
    title: '<img src=x onerror="alert(1)">',
    summary: 'Résumé <script>alert(1)</script>',
    level: 'utile',
    minutes: 2,
    keywords: ['<i>mot</i>'],
    keyPoints: ['<b>point</b>'],
    sections: [{ heading: '<b>titre</b>', text: '<script>x</script>', bullets: ['<i>puce</i>'] }],
    warnings: ['<u>alerte</u>'],
    sources: ['<span>source</span>'],
    related: []
  });
  withDom(() => {
    const root = document.createElement('main');
    Abri.views.get('fiches').mount(root, { param: 'piege' });
    assert.equal(byTag(root, 'img').length, 0);
    assert.equal(byTag(root, 'script').length, 0);
    assert.equal(byTag(root, 'b').length, 0);
    assert.equal(byTag(root, 'i').length, 0);
    assert.equal(byTag(root, 'u').length, 0);
    const text = allText(root);
    assert.match(text, /<img src=x onerror="alert\(1\)">/);
    assert.match(text, /<script>alert\(1\)<\/script>/);
    for (const n of walk(root)) {
      if (n.nodeType === 1) {
        assert.ok(!/<(script|img|b|i|u)>/.test(n.innerHTML || ''), 'innerHTML ne reçoit que des icônes SVG');
      }
    }
  });
});

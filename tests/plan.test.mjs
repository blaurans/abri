/* Tests du volet « Plan familial & checklists ».
   - fonctions pures (Abri.plan : normalisation, progression, export texte) ;
   - chargement de la vue (features/plan/plan.js) dans un contexte SANS DOM
     pour vérifier qu'elle n'explose pas au chargement (pas d'accès DOM au top niveau) ;
   - rendu et interactions via un mini DOM factice. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(rootDir, rel), 'utf8');

/* core.js expose Abri sur globalThis ET en module.exports ; plan.js s'y
   rattache et écrit Abri.plan. On repart d'un Abri propre à chaque test. */
function fresh() {
  Abri._reset();
  delete require.cache[require.resolve('../features/plan/plan.js')];
  require('../features/plan/plan.js');
  return Abri;
}

const Abri = require('../js/core.js');
require('../js/ui.js');
fresh(); // charge plan.js (Abri.plan, vue et recherche enregistrées)

/* ------------------------------------------------------------------ */
/* Checklists prédéfinies                                              */
/* ------------------------------------------------------------------ */

test('CHECKLISTS : 4 listes, ids stables, 10 à 15 items chacune', () => {
  const cls = Abri.plan.CHECKLISTS;
  assert.equal(cls.length, 4);
  assert.deepEqual(cls.map((c) => c.id), ['sac-72h', 'kit-maison', 'kit-voiture', 'documents-papiers']);
  const idsVues = new Set();
  for (const liste of cls) {
    assert.ok(liste.titre && liste.description);
    assert.ok(liste.items.length >= 10 && liste.items.length <= 15,
      `${liste.id} : ${liste.items.length} items (10–15 attendu)`);
    const vus = new Set();
    for (const item of liste.items) {
      assert.ok(item.id && item.label, `${liste.id} : item structuré`);
      assert.ok(!vus.has(item.id), `${liste.id} : id dupliqué ${item.id}`);
      vus.add(item.id);
      idsVues.add(liste.id + ':' + item.id);
    }
  }
  assert.equal(idsVues.size, cls.reduce((s, c) => s + c.items.length, 0));
});

/* ------------------------------------------------------------------ */
/* normaliserFoyer                                                     */
/* ------------------------------------------------------------------ */

test('normaliserFoyer : entrée vide ou invalide → fiche vide structurée', () => {
  for (const entree of [null, undefined, 'abc', 42, []]) {
    const f = Abri.plan.normaliserFoyer(entree);
    assert.deepEqual(f.membres, []);
    assert.deepEqual(f.contacts, []);
    assert.deepEqual(f.points, []);
    assert.equal(f.repli.lieu, '');
    assert.equal(f.consignes.animaux, '');
  }
});

test('normaliserFoyer : nettoie les champs et borne les listes', () => {
  const membres = Array.from({ length: 40 }, (_, i) => ({ prenom: 'M' + i }));
  const f = Abri.plan.normaliserFoyer({
    membres: membres.concat([null, 'bidon']),
    contacts: [{ nom: '  Marcel  ', lien: 'voisin', telephone: '06 06', ou: null }],
    points: [{ immeuble: 'hall', quartier: 'mairie', horsZone: 'tata' }],
    repli: { lieu: 'chez Paul', hote: 'Paul', acces: 'code 1234' },
    consignes: { animaux: 'chat', personnesDependantes: 'ma mère' }
  });
  assert.equal(f.membres.length, 30, 'membres bornés à 30');
  assert.equal(f.membres[0].prenom, 'M0');
  assert.ok(f.membres[30 - 1].id, 'chaque membre a un id');
  assert.equal(f.membres[29].prenom, 'M29');
  assert.equal(f.contacts[0].nom, 'Marcel', 'trim appliqué');
  assert.equal(f.contacts[0].ou, '');
  assert.equal(f.points[0].immeuble, 'hall');
  assert.equal(f.repli.lieu, 'chez Paul');
  assert.equal(f.consignes.animaux, 'chat');
});

test('normaliserFoyer : année de naissance validée, texte nettoyé', () => {
  const anneeCourante = new Date().getFullYear();
  const f = Abri.plan.normaliserFoyer({
    membres: [
      { prenom: 'A', annee: '1990' },
      { prenom: 'B', annee: '1899' },        // trop ancienne
      { prenom: 'C', annee: String(anneeCourante + 1) }, // future
      { prenom: 'D', annee: 'abc' },
      { prenom: 'E', annee: 2010.6 }
    ],
    contacts: [{ nom: 'a\r\nb', telephone: '  ' }]
  });
  assert.equal(f.membres[0].annee, '1990');
  assert.equal(f.membres[1].annee, '');
  assert.equal(f.membres[2].annee, '');
  assert.equal(f.membres[3].annee, '');
  assert.equal(f.membres[4].annee, '2011');
  assert.equal(f.contacts[0].nom, 'a b', 'retours à la ligne aplatis');
});

test('normaliserFoyer : conserve les ids existants', () => {
  const f = Abri.plan.normaliserFoyer({
    membres: [{ id: 'm-1', prenom: 'Jean' }],
    contacts: [{ id: 'c-1', nom: 'Marie' }],
    points: [{ id: 'p-1', quartier: 'square' }]
  });
  assert.equal(f.membres[0].id, 'm-1');
  assert.equal(f.contacts[0].id, 'c-1');
  assert.equal(f.points[0].id, 'p-1');
});

/* ------------------------------------------------------------------ */
/* normaliserChecklists                                                */
/* ------------------------------------------------------------------ */

test('normaliserChecklists : écarte les ids inconnus et les doublons', () => {
  const etat = Abri.plan.normaliserChecklists({
    'sac-72h': ['eau', 'eau', 'lampe', 'inconnu', null, 42],
    'kit-maison': 'pas un tableau',
    inconnue: ['x']
  });
  assert.deepEqual(etat['sac-72h'], ['eau', 'lampe']);
  assert.deepEqual(etat['kit-maison'], []);
  assert.deepEqual(etat['kit-voiture'], []);
  assert.deepEqual(etat['documents-papiers'], []);
  assert.equal(etat.inconnue, undefined);
});

test('normaliserChecklists : entrée vide → toutes les listes à vide', () => {
  for (const entree of [null, undefined, 'x', 7]) {
    const etat = Abri.plan.normaliserChecklists(entree);
    for (const liste of Abri.plan.CHECKLISTS) {
      assert.deepEqual(etat[liste.id], []);
    }
  }
});

/* ------------------------------------------------------------------ */
/* progression                                                         */
/* ------------------------------------------------------------------ */

test('progression : à vide, tout est à 0 et rien n’est prêt', () => {
  const p = Abri.plan.progression(null);
  assert.equal(p.global.done, 0);
  assert.equal(p.global.pct, 0);
  assert.equal(p.toutPret, false);
  for (const liste of Abri.plan.CHECKLISTS) {
    assert.equal(p.parListe[liste.id].done, 0);
    assert.equal(p.parListe[liste.id].complete, false);
  }
});

test('progression : compte par liste et Globale, ids inconnus ignorés', () => {
  const p = Abri.plan.progression({ 'sac-72h': ['eau', 'lampe', 'fantome'] });
  assert.equal(p.parListe['sac-72h'].done, 2);
  assert.equal(p.parListe['sac-72h'].total, Abri.plan.CHECKLISTS[0].items.length);
  assert.equal(p.global.done, 2);
  assert.ok(p.global.total > 2);
  assert.ok(p.global.pct > 0 && p.global.pct < 100);
});

test('progression : tout cocher → toutPret, pct 100', () => {
  const etat = {};
  for (const liste of Abri.plan.CHECKLISTS) {
    etat[liste.id] = liste.items.map((i) => i.id);
  }
  const p = Abri.plan.progression(etat);
  assert.equal(p.toutPret, true);
  assert.equal(p.global.pct, 100);
  for (const liste of Abri.plan.CHECKLISTS) {
    assert.equal(p.parListe[liste.id].complete, true);
    assert.equal(p.parListe[liste.id].pct, 100);
  }
});

/* ------------------------------------------------------------------ */
/* exportFoyerTexte                                                    */
/* ------------------------------------------------------------------ */

test('exportFoyerTexte : contient toutes les sections et les valeurs', () => {
  const texte = Abri.plan.exportFoyerTexte({
    membres: [{ prenom: 'Camille', annee: '1990', allergies: 'arnica', besoins: '' }],
    contacts: [{ nom: 'Marcel', lien: 'voisin', telephone: '06 01 02 03 04', ou: '2e étage' }],
    points: [{ immeuble: 'hall', quartier: 'mairie', horsZone: 'tata Léa' }],
    repli: { lieu: 'chez Paul', hote: 'Paul', acces: 'code 1234' },
    consignes: { animaux: 'chat', personnesDependantes: 'ma mère' }
  });
  for (const attendu of [
    'CARTE D’URGENCE', 'MEMBRES DU FOYER', 'Camille', '1990', 'arnica',
    'CONTACTS', 'Marcel', '06 01 02 03 04', '2e étage',
    'POINTS DE RASSEMBLEMENT', 'hall', 'mairie', 'tata Léa',
    'PLAN DE REPLI', 'chez Paul', 'code 1234',
    'CONSIGNES PARTICULIÈRES', 'chat', 'ma mère'
  ]) {
    assert.ok(texte.includes(attendu), `attendu : ${attendu}`);
  }
  assert.ok(texte.includes('ne remplace pas'), 'rappel de prudence présent');
});

test('exportFoyerTexte : fiche vide → messages explicites', () => {
  const texte = Abri.plan.exportFoyerTexte(null);
  assert.ok(texte.includes('(aucun membre renseigné)'));
  assert.ok(texte.includes('(aucun contact renseigné)'));
  assert.ok(texte.includes('(aucun point renseigné)'));
});

/* ------------------------------------------------------------------ */
/* Chargement de la vue SANS DOM (pas d'accès DOM au top niveau)       */
/* ------------------------------------------------------------------ */

test('plan.js se charge sans DOM et enregistre la vue et la recherche', () => {
  const warnings = [];
  const errors = [];
  const sandbox = {
    console: {
      log() {}, info() {}, debug() {},
      warn: (...a) => warnings.push(a.map(String).join(' ')),
      error: (...a) => errors.push(a.map(String).join(' '))
    },
    setTimeout,
    clearTimeout
    // volontairement : pas de document, pas de window
  };
  vm.createContext(sandbox);
  vm.runInContext(read('js/core.js'), sandbox, { filename: 'js/core.js' });
  vm.runInContext(read('js/ui.js'), sandbox, { filename: 'js/ui.js' });
  vm.runInContext(read('features/plan/plan.js'), sandbox, { filename: 'features/plan/plan.js' });

  const AbriSandbox = vm.runInContext('Abri', sandbox);
  assert.ok(AbriSandbox, 'Abri doit être défini');
  assert.equal(errors.length, 0, 'aucune erreur au chargement');

  // La vue est enregistrée avec les métadonnées du § 6.8.
  const vue = AbriSandbox.views.get('plan');
  assert.ok(vue, 'la vue plan doit être enregistrée');
  assert.equal(vue.label, 'Plan familial');
  assert.equal(vue.icon, 'users');
  assert.equal(vue.group, 'organisation');
  assert.equal(vue.order, 60);
  assert.equal(vue.description, 'Fiche foyer, contacts, points de rassemblement et checklists');
  assert.equal(vue.keywords.join(','), 'famille,évacuation,checklist,72h,sac');
  assert.equal(typeof vue.mount, 'function');

  // Aides pures exposées sur Abri.plan.
  for (const fn of ['normaliserFoyer', 'normaliserChecklists', 'progression', 'exportFoyerTexte']) {
    assert.equal(typeof AbriSandbox.plan[fn], 'function', `${fn} doit être une fonction`);
  }

  // Deux entrées de recherche propres au volet, préfixées « plan: ».
  const ids = AbriSandbox.search.all().map((e) => e.id);
  assert.ok(ids.includes('plan:carte'));
  assert.ok(ids.includes('plan:checklists'));
});

/* ------------------------------------------------------------------ */
/* Mini DOM factice pour tester le rendu sans navigateur               */
/* ------------------------------------------------------------------ */

function createText(value) {
  return { nodeType: 3, textContent: String(value == null ? '' : value), parentNode: null };
}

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
    checked: false,
    _html: '',
    get className() { return this.attributes.class || ''; },
    set className(v) { this.attributes.class = String(v); },
    setAttribute(k, v) {
      const key = String(k);
      this.attributes[key] = String(v);
      if (key === 'value') this.value = String(v);
      if (key === 'checked') this.checked = true;
    },
    getAttribute(k) {
      const key = String(k);
      return Object.prototype.hasOwnProperty.call(this.attributes, key) ? this.attributes[key] : null;
    },
    appendChild(child) {
      if (!child) return child;
      child.parentNode = this;
      this.children.push(child);
      return child;
    },
    replaceChildren(...nodes) {
      this.children = [];
      this._html = '';
      nodes.forEach((n) => { if (n) this.appendChild(n); });
    },
    addEventListener(type, fn) {
      if (!this.listeners[type]) this.listeners[type] = [];
      this.listeners[type].push(fn);
    },
    dispatch(type, ev) {
      const e = ev || { target: this, preventDefault() {} };
      (this.listeners[type] || []).slice().forEach((fn) => fn.call(this, e));
    },
    get textContent() {
      return this.children.map((c) => c.textContent).join('');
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

function createDocument() {
  return {
    createElement,
    createTextNode: createText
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

function byClass(node, cls) {
  return walk(node).filter((n) => n.nodeType === 1 && String(n.className).split(/\s+/).includes(cls));
}

function byTag(node, tag) {
  return walk(node).filter((n) => n.nodeType === 1 && n.tagName === tag.toUpperCase());
}

/* ------------------------------------------------------------------ */
/* Rendu de la vue                                                     */
/* ------------------------------------------------------------------ */

test('mount : structure de la vue, en-tête imprimable, checklists et carte', () => {
  fresh();
  withDom(() => {
    const el = document.createElement('main');
    const cleanup = Abri.views.get('plan').mount(el, { param: '' });
    assert.equal(typeof cleanup, 'function');

    const texte = allText(el);
    assert.match(texte, /Plan familial/);
    assert.match(texte, /Fiche foyer/);
    assert.match(texte, /Carte d’urgence/);
    assert.match(texte, /Checklists/);

    // En-tête .print-only présent.
    const entete = byClass(el, 'print-only')[0];
    assert.ok(entete, 'en-tête print-only présent');
    assert.match(entete.textContent, /Abri — Plan familial/);

    // Les 4 checklists sont rendues avec barre de progression.
    const cartes = byClass(el, 'plan-checkliste');
    assert.equal(cartes.length, 4);
    const barres = byClass(el, 'progress');
    assert.equal(barres.length, 4);

    // Progression initiale à 0.
    assert.match(allText(el), /Progression générale : 0/);

    // Contrôles imprimables masqués à l'impression.
    const btnImprimer = byTag(el, 'button').find((b) => /Imprimer/.test(allText(b)));
    assert.ok(btnImprimer);
    assert.ok(/no-print/.test(btnImprimer.parentNode.className));

    cleanup();
  });
});

test('mount : fiche foyer — ajout, saisie, suppression et persistance', () => {
  fresh();
  withDom(() => {
    const el = document.createElement('main');
    const cleanup = Abri.views.get('plan').mount(el, { param: '' });

    // Ajout d'un membre via le bouton « Ajouter un membre ».
    const btnAjouter = byTag(el, 'button').find((b) => /Ajouter un membre/.test(allText(b)));
    assert.ok(btnAjouter, 'bouton Ajouter un membre présent');
    btnAjouter.dispatch('click');

    // Le champ prénom de la nouvelle ligne existe ; on le remplit.
    const prenom = byTag(el, 'input').find((i) => i.getAttribute('aria-label') === 'Prénom');
    assert.ok(prenom, 'champ Prénom présent');
    prenom.value = 'Camille';
    prenom.dispatch('input');

    // L'aperçu carte d'urgence reprend le prénom.
    assert.match(allText(el), /Camille/);

    // Suppression de la ligne.
    const btnSuppr = byClass(el, 'plan-suppr')[0];
    assert.ok(btnSuppr, 'bouton supprimer présent');
    btnSuppr.dispatch('click');
    const reste = byTag(el, 'input').filter((i) => i.getAttribute('aria-label') === 'Prénom');
    assert.equal(reste.length, 0, 'ligne supprimée');

    cleanup();
  });
});

test('mount : checklists — cocher, tout cocher, réinitialiser et persistance', () => {
  fresh();
  withDom(() => {
    const el = document.createElement('main');
    const cleanup = Abri.views.get('plan').mount(el, { param: '' });

    // Coche le premier item de la première liste.
    const cases = byTag(el, 'input').filter((i) => i.getAttribute('type') === 'checkbox');
    assert.ok(cases.length >= 40);
    cases[0].checked = true;
    cases[0].dispatch('change');
    assert.match(allText(el), /Progression générale : 1/);

    // « Tout cocher » sur la première liste → badge de cette liste complet.
    const btnTout = byTag(el, 'button').find((b) => /Tout cocher/.test(allText(b)));
    assert.ok(btnTout);
    btnTout.dispatch('click');
    const liste0 = Abri.plan.CHECKLISTS[0];
    const etat = Abri.store.get('plan.checklists');
    assert.equal(etat[liste0.id].length, liste0.items.length);
    assert.ok(allText(el).includes(liste0.items[0].label));

    // « Réinitialiser » → liste vide à nouveau.
    const btnReset = byTag(el, 'button').find((b) => /Réinitialiser/.test(allText(b)));
    assert.ok(btnReset);
    btnReset.dispatch('click');
    assert.deepEqual(Abri.store.get('plan.checklists')[liste0.id], []);

    cleanup();
  });
});

test('mount : tout cocher sur les 4 listes → message « Tout est prêt »', () => {
  fresh();
  withDom(() => {
    const el = document.createElement('main');
    const cleanup = Abri.views.get('plan').mount(el, { param: '' });
    const btnTous = byTag(el, 'button').filter((b) => /Tout cocher/.test(allText(b)));
    assert.equal(btnTous.length, 4);
    btnTous.forEach((b) => b.dispatch('click'));
    assert.match(allText(el), /Tout est prêt/);
    assert.equal(Abri.plan.progression(Abri.store.get('plan.checklists')).toutPret, true);
    cleanup();
  });
});

test('mount : les données saisies sont persistées et relues au remontage', () => {
  fresh();
  withDom(() => {
    const el = document.createElement('main');
    const cleanup = Abri.views.get('plan').mount(el, { param: '' });

    const btnAjouter = byTag(el, 'button').find((b) => /Ajouter un membre/.test(allText(b)));
    btnAjouter.dispatch('click');
    const prenom = byTag(el, 'input').find((i) => i.getAttribute('aria-label') === 'Prénom');
    prenom.value = 'Léa';
    prenom.dispatch('input');
    cleanup(); // déclenche la sauvegarde finale

    const foyer = Abri.store.get('plan.foyer');
    assert.equal(foyer.membres.length, 1);
    assert.equal(foyer.membres[0].prenom, 'Léa');

    // Remontage : la fiche est relue.
    const el2 = document.createElement('main');
    Abri.views.get('plan').mount(el2, { param: '' });
    assert.match(allText(el2), /Léa/);
  });
});

test('mount : bouton Imprimer appelle print() et enregistre la fiche', () => {
  fresh();
  withDom(() => {
    let printed = 0;
    globalThis.print = () => { printed += 1; };
    try {
      const el = document.createElement('main');
      const cleanup = Abri.views.get('plan').mount(el, { param: '' });
      const btnImprimer = byTag(el, 'button').find((b) => /Imprimer/.test(allText(b)));
      assert.ok(btnImprimer);
      btnImprimer.dispatch('click');
      assert.equal(printed, 1);
      assert.ok(Abri.store.get('plan.foyer'), 'la fiche est enregistrée avant impression');
      cleanup();
    } finally {
      delete globalThis.print;
    }
  });
});

test('mount : le texte exporté correspond à la fiche affichée', () => {
  fresh();
  const foyer = {
    membres: [{ prenom: 'Camille', annee: '1990' }],
    contacts: [{ nom: 'Marcel', telephone: '06 01 02 03 04' }]
  };
  Abri.store.set('plan.foyer', foyer);
  withDom(() => {
    const el = document.createElement('main');
    const cleanup = Abri.views.get('plan').mount(el, { param: '' });
    const texte = allText(el);
    assert.match(texte, /Camille/);
    assert.match(texte, /Marcel/);
    const exporte = Abri.plan.exportFoyerTexte(foyer);
    assert.match(exporte, /Camille/);
    assert.match(exporte, /Marcel/);
    cleanup();
  });
});
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Abri = require('../js/core.js');

test.beforeEach(() => {
  Abri._reset();
  Abri.store.clearAll();
});

test('le noyau expose la version et les groupes', () => {
  assert.equal(typeof Abri.version, 'string');
  assert.ok(Abri.GROUPS.some((g) => g.id === 'outils'));
});

test('util.normalize retire accents, casse et espaces superflus', () => {
  assert.equal(Abri.util.normalize('  Ébullition   d’EAU '), 'ebullition d’eau');
  assert.equal(Abri.util.normalize(null), '');
});

test('util.formatDate valide les dates ISO et rejette les autres', () => {
  assert.match(Abri.util.formatDate('2026-12-26'), /26/);
  assert.equal(Abri.util.formatDate('2026-02-31'), '');
  assert.equal(Abri.util.formatDate('n’importe quoi'), '');
});

test('util.addDays traverse les mois et les années', () => {
  assert.equal(Abri.util.addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(Abri.util.addDays('2026-03-01', -1), '2026-02-28');
});

test('une vue valide est enregistrée, indexée et triée', () => {
  assert.equal(Abri.views.register({ id: 'zeta', label: 'Zêta', icon: 'box', group: 'outils', order: 20, mount() {} }), true);
  assert.equal(Abri.views.register({ id: 'alpha', label: 'Alpha', group: 'decouvrir', order: 10, mount() {} }), true);
  assert.equal(Abri.views.register({ id: 'alpha', label: 'Doublon', mount() {} }), false);
  assert.equal(Abri.views.register({ id: 'casse', label: 'Sans mount' }), false);
  assert.deepEqual(Abri.views.all().map((v) => v.id), ['alpha', 'zeta']);
  assert.equal(Abri.search.query('zeta').length, 1);
  assert.equal(Abri.search.query('ZÊTA')[0].route, '#/zeta');
});

test('la recherche est insensible aux accents et exige tous les mots', () => {
  Abri.search.add({ id: 'a', title: 'Purifier l’eau', section: 'Fiche', text: 'ébullition et javel', route: '#/fiches/eau' });
  Abri.search.add({ id: 'b', title: 'Faire du feu', section: 'Fiche', text: 'allumettes, amadou', route: '#/fiches/feu' });
  assert.equal(Abri.search.query('purifier eau')[0].id, 'a');
  assert.equal(Abri.search.query('EBULLITION')[0].id, 'a');
  assert.equal(Abri.search.query('eau feu').length, 0);
  assert.equal(Abri.search.query('').length, 0);
  assert.equal(Abri.search.query('javel').length, 1);
});

test('les fiches valides sont enregistrées et indexées, les invalides ignorées', () => {
  assert.equal(Abri.guides.registerCategory({ id: 'eau', title: 'Eau', order: 10 }), true);
  assert.equal(Abri.guides.registerCategory({ id: 'eau', title: 'Eau bis' }), false);
  assert.equal(Abri.guides.registerSheet({
    id: 'purifier',
    category: 'eau',
    title: 'Purifier l’eau',
    summary: 'Faire bouillir ou désinfecter.',
    sections: [{ heading: 'Ébullition', text: 'Un à trois minutes.' }]
  }), true);
  assert.equal(Abri.guides.registerSheet({ id: 'purifier', category: 'eau', title: 'Doublon', sections: [{ heading: 'x' }] }), false);
  assert.equal(Abri.guides.registerSheet({ id: 'vide', category: 'eau', title: 'Sans sections', sections: [] }), false);
  assert.equal(Abri.guides.sheetsByCategory('eau').length, 1);
  assert.equal(Abri.search.query('ébullition')[0].route, '#/fiches/purifier');
});

test('le stockage exporte, importe et efface les données', () => {
  Abri.store.set('plan.foyer', { adultes: 2, enfants: 1 });
  Abri.store.set('stock.items', [{ nom: 'Riz', qte: 5 }]);
  const backup = Abri.store.exportAll();
  assert.equal(backup.app, 'abri');
  assert.deepEqual(backup.data['plan.foyer'], { adultes: 2, enfants: 1 });

  Abri.store.clearAll();
  assert.equal(Abri.store.get('plan.foyer', 'absent'), 'absent');

  const result = Abri.store.importAll(backup);
  assert.equal(result.imported, 2);
  assert.deepEqual(Abri.store.get('stock.items'), [{ nom: 'Riz', qte: 5 }]);

  assert.throws(() => Abri.store.importAll({ hello: 'world' }), /invalide/);
});

test('le stockage accepte les valeurs primitives et retourne la valeur par défaut', () => {
  Abri.store.set('theme', 'light');
  assert.equal(Abri.store.get('theme', 'dark'), 'light');
  assert.equal(Abri.store.get('inconnu', 42), 42);
  Abri.store.remove('theme');
  assert.equal(Abri.store.get('theme', 'dark'), 'dark');
});

/* Tests du volet « Réserve — inventaire » (volet 9).
   - logique pure (features/stock/stock-calc.js) importée en CommonJS ;
   - chargement de la vue (features/stock/stock.js) dans un contexte SANS DOM
     pour vérifier qu'elle n'explose pas au chargement (pas d'accès DOM顶层). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const calc = require('../features/stock/stock-calc.js');

const AUJOURDHUI = '2026-12-26';

/* ------------------------------------------------------------------ */
/* Validation de date                                                  */
/* ------------------------------------------------------------------ */

test('validerDateISO : dates réelles acceptées, fausses rejetées', () => {
  assert.notEqual(calc.validerDateISO('2026-12-26'), null);
  assert.notEqual(calc.validerDateISO('2024-02-29'), null); // année bissextile
  assert.equal(calc.validerDateISO('2023-02-29'), null);    // pas bissextile
  assert.equal(calc.validerDateISO('2026-04-31'), null);    // avril a 30 jours
  assert.equal(calc.validerDateISO('2026-13-01'), null);    // mois 13
  assert.equal(calc.validerDateISO('2026-00-10'), null);    // mois 0
  assert.equal(calc.validerDateISO('2026-12-00'), null);    // jour 0
  assert.equal(calc.validerDateISO('26-12-26'), null);      // format court
  assert.equal(calc.validerDateISO('2026/12/26'), null);    // séparateurs
  assert.equal(calc.validerDateISO('2026-12-26x'), null);   // suffixe
  assert.equal(calc.validerDateISO(''), null);
  assert.equal(calc.validerDateISO(null), null);
  assert.equal(calc.validerDateISO(undefined), null);
  assert.equal(calc.validerDateISO(20261226), null);        // non chaîne
});

/* ------------------------------------------------------------------ */
/* statutPeremption — dates limites                                     */
/* ------------------------------------------------------------------ */

test('statutPeremption : hier, aujourd’hui, 60 et 61 jours', () => {
  assert.equal(calc.statutPeremption('2026-12-25', AUJOURDHUI), 'expired'); // veille
  assert.equal(calc.statutPeremption(AUJOURDHUI, AUJOURDHUI), 'soon');       // aujourd'hui inclus
  const dans60 = calc.aujourdhuiISO(new Date(Date.UTC(2026, 11, 26) ));
  // 2026-12-26 + 60 jours = 2027-02-24 ; + 61 = 2027-02-25
  assert.equal(calc.statutPeremption('2027-02-24', AUJOURDHUI), 'soon'); // exactement 60
  assert.equal(calc.statutPeremption('2027-02-25', AUJOURDHUI), 'ok');   // 61 jours
  assert.equal(calc.statutPeremption('2027-06-01', AUJOURDHUI), 'ok');
  assert.equal(dans60, AUJOURDHUI);
});

test('statutPeremption : horizon de 60 jours vérifié indépendamment', () => {
  // 10 jours de marge avec un horizon de 10 jours.
  assert.equal(calc.statutPeremption('2027-01-05', AUJOURDHUI, { horizonJours: 10 }), 'soon');
  assert.equal(calc.statutPeremption('2027-01-06', AUJOURDHUI, { horizonJours: 10 }), 'ok');
});

test('statutPeremption : sans date et date invalide → none', () => {
  assert.equal(calc.statutPeremption('', AUJOURDHUI), 'none');
  assert.equal(calc.statutPeremption(null, AUJOURDHUI), 'none');
  assert.equal(calc.statutPeremption(undefined, AUJOURDHUI), 'none');
  assert.equal(calc.statutPeremption('pas-une-date', AUJOURDHUI), 'none');
  assert.equal(calc.statutPeremption('2026-02-30', AUJOURDHUI), 'none'); // date inexistante
});

test('statutPeremption : aujourd’hui par défaut', () => {
  const aujourdHui = calc.aujourdhuiISO();
  assert.equal(calc.statutPeremption(aujourdHui), 'soon');
  assert.equal(calc.statutPeremption(calc.aujourdhuiISO(new Date(Date.now() - 86400000))), 'expired');
});

/* ------------------------------------------------------------------ */
/* labelStatut / resteJours                                             */
/* ------------------------------------------------------------------ */

test('labelStatut : libellés et tons', () => {
  assert.deepEqual(calc.labelStatut('expired'), { label: 'Expiré', tone: 'danger' });
  assert.deepEqual(calc.labelStatut('soon'), { label: 'Bientôt à consommer', tone: 'warn' });
  assert.deepEqual(calc.labelStatut('ok'), { label: 'OK', tone: 'ok' });
  assert.deepEqual(calc.labelStatut('none'), { label: 'Sans date', tone: 'none' });
});

test('resteJours : passé, jour même, futur, sans date', () => {
  assert.equal(calc.resteJours('2026-12-25', AUJOURDHUI), -1);
  assert.equal(calc.resteJours(AUJOURDHUI, AUJOURDHUI), 0);
  assert.equal(calc.resteJours('2027-01-15', AUJOURDHUI), 20);
  assert.equal(calc.resteJours('', AUJOURDHUI), null);
  assert.equal(calc.resteJours('invalide', AUJOURDHUI), null);
});

/* ------------------------------------------------------------------ */
/* normaliserArticle                                                    */
/* ------------------------------------------------------------------ */

test('normaliserArticle : nettoyage complet', () => {
  const it = calc.normaliserArticle({
    id: 'a1', nom: '  Riz basmati ', categorie: 'Féculents', quantite: '3',
    unite: ' kg ', peremption: '2027-05-01', emplacement: ' Cellier ', seuil: '30'
  });
  assert.equal(it.id, 'a1');
  assert.equal(it.nom, 'Riz basmati');
  assert.equal(it.categorie, 'Féculents');
  assert.equal(it.quantite, 3);
  assert.equal(it.unite, 'kg');
  assert.equal(it.peremption, '2027-05-01');
  assert.equal(it.emplacement, 'Cellier');
  assert.equal(it.seuil, 30);
});

test('normaliserArticle : défauts et valeurs limites', () => {
  assert.equal(calc.normaliserArticle({}), null);       // sans nom → null
  assert.equal(calc.normaliserArticle({ nom: '   ' }), null); // nom vide → null
  const min = calc.normaliserArticle({ nom: 'Sel', quantite: -5 });
  assert.equal(min.quantite, 0);          // sous le min
  assert.equal(min.categorie, 'Autre');   // catégorie inconnue
  assert.equal(min.unite, 'unité');       // unité vide → défaut
  assert.equal(min.peremption, '');       // pas de date
  assert.equal(min.seuil, null);
  const grand = calc.normaliserArticle({ nom: 'Eau', quantite: 1e9 });
  assert.equal(grand.quantite, 1000000);  // au-dessus du max
});

test('normaliserArticle : seuil invalide ignoré', () => {
  assert.equal(calc.normaliserArticle({ nom: 'X', seuil: 'abc' }).seuil, null);
  assert.equal(calc.normaliserArticle({ nom: 'X', seuil: -3 }).seuil, 0);
  assert.equal(calc.normaliserArticle({ nom: 'X', seuil: '' }).seuil, null);
});

/* ------------------------------------------------------------------ */
/* statutArticle — seuil d'alerte personnalisé                          */
/* ------------------------------------------------------------------ */

test('statutArticle : le seuil remplace l’horizon de 60 jours', () => {
  const article = { nom: 'Conserve maison', peremption: '2027-01-10', seuil: 15 };
  // 15 jours restants : dans l'horizon par défaut ET dans le seuil → soon.
  assert.equal(calc.statutArticle(article, AUJOURDHUI), 'soon');
  // 25 jours restants : au-delà du seuil (15) mais avant 60 → ok avec seuil ?
  // Non : le seuil remplace l'horizon, donc 25 > 15 → ok.
  assert.equal(calc.statutArticle({ nom: 'X', peremption: '2027-01-20', seuil: 15 }, AUJOURDHUI), 'ok');
  // Sans seuil : 25 jours → soon (horizon 60).
  assert.equal(calc.statutArticle({ nom: 'X', peremption: '2027-01-20' }, AUJOURDHUI), 'soon');
  // Expiré même avec un grand seuil.
  assert.equal(calc.statutArticle({ nom: 'X', peremption: '2026-12-01', seuil: 100 }, AUJOURDHUI), 'expired');
  // Sans date → none, même avec seuil.
  assert.equal(calc.statutArticle({ nom: 'X', peremption: '', seuil: 10 }, AUJOURDHUI), 'none');
});

/* ------------------------------------------------------------------ */
/* trierParPeremption                                                   */
/* ------------------------------------------------------------------ */

test('trierParPeremption : expirés, bientôt, lointains, sans date', () => {
  const articles = [
    { id: '1', nom: 'Yaourt', peremption: '2026-12-30' },  // soon
    { id: '2', nom: 'Pâtes', peremption: '2028-01-01' },  // ok
    { id: '3', nom: 'Lait', peremption: '2026-11-01' },   // expired
    { id: '4', nom: 'Sel', peremption: '' },              // none
    { id: '5', nom: 'Haricot', peremption: '2027-01-15' } // soon, plus loin
  ];
  const triés = calc.trierParPeremption(articles, AUJOURDHUI).map((a) => a.id);
  assert.deepEqual(triés, ['3', '1', '5', '2', '4']);
  // L'original n'est pas muté.
  assert.equal(articles[0].id, '1');
});

test('trierParPeremption : à statut égal, ordre alphabétique français', () => {
  const articles = [
    { id: '1', nom: 'Épeautre', peremption: '' },
    { id: '2', nom: 'Amande', peremption: '' }
  ];
  assert.deepEqual(calc.trierParPeremption(articles, AUJOURDHUI).map((a) => a.nom), ['Amande', 'Épeautre']);
});

test('trierParPeremption : liste vide et entrée non tableau', () => {
  assert.deepEqual(calc.trierParPeremption([], AUJOURDHUI), []);
  assert.deepEqual(calc.trierParPeremption(null, AUJOURDHUI), []);
});

/* ------------------------------------------------------------------ */
/* resume                                                               */
/* ------------------------------------------------------------------ */

test('resume : compteurs et liste de priorité', () => {
  const items = [
    calc.normaliserArticle({ nom: 'Lait', peremption: '2026-11-01' }),            // expired
    calc.normaliserArticle({ nom: 'Yaourt', peremption: '2026-12-30' }),          // soon
    calc.normaliserArticle({ nom: 'Pâtes', peremption: '2028-01-01' }),           // ok
    calc.normaliserArticle({ nom: 'Sel' }),                                       // none
    calc.normaliserArticle({ nom: 'Confiture', peremption: '2027-02-01' })        // soon
  ];
  const r = calc.resume(items, AUJOURDHUI);
  assert.equal(r.articles, 5);
  assert.equal(r.expires, 1);
  assert.equal(r.bientot, 2);
  assert.equal(r.ok, 1);
  assert.equal(r.sansDate, 1);
  // Priorité : expirés puis bientôt, date la plus proche en tête.
  assert.deepEqual(r.priorite.map((p) => p.article.nom), ['Lait', 'Yaourt', 'Confiture']);
  assert.deepEqual(r.priorite.map((p) => p.statut), ['expired', 'soon', 'soon']);
  assert.equal(r.priorite[0].reste, -55); // 2026-11-01 → 2026-12-26
});

test('resume : inventaire vide', () => {
  const r = calc.resume([], AUJOURDHUI);
  assert.equal(r.articles, 0);
  assert.equal(r.expires, 0);
  assert.equal(r.priorite.length, 0);
  assert.deepEqual(calc.resume(null, AUJOURDHUI).articles, 0);
});

test('resume : le seuil d’alerte fait entrer un article en priorité', () => {
  const items = [
    calc.normaliserArticle({ nom: 'Thon en conserve', peremption: '2027-03-01', seuil: 70 })
  ];
  const r = calc.resume(items, AUJOURDHUI);
  assert.equal(r.bientot, 1);      // 65 jours : au-delà de 60, mais seuil 70
  assert.equal(r.ok, 0);
  assert.equal(r.priorite.length, 1);
});

/* ------------------------------------------------------------------ */
/* Constantes                                                           */
/* ------------------------------------------------------------------ */

test('constantes du volet', () => {
  assert.equal(calc.JOURS_BIENTOT, 60);
  assert.deepEqual(calc.CATEGORIES, ['Eau', 'Conserves', 'Féculents', 'Protéines', 'Autre']);
});

/* ------------------------------------------------------------------ */
/* Chargement sans DOM                                                  */
/* ------------------------------------------------------------------ */

test('les scripts se chargent sans DOM et enregistrent la vue', () => {
  const sandbox = {
    console: { log() {}, info() {}, debug() {}, warn() {}, error() {} },
    URL, TextEncoder, TextDecoder,
    setTimeout, clearTimeout, setInterval, clearInterval
  };
  vm.createContext(sandbox);
  const errors = [];
  for (const rel of ['js/core.js', 'js/ui.js', 'features/stock/stock-calc.js', 'features/stock/stock.js']) {
    try { vm.runInContext(read(rel), sandbox, { filename: rel }); }
    catch (e) { errors.push(rel + ' : ' + e.message); }
  }
  assert.deepEqual(errors, [], 'aucune erreur au chargement');

  const Abri = vm.runInContext('Abri', sandbox);
  assert.ok(Abri, 'Abri doit être défini');

  // La vue est enregistrée avec les métadonnées du § 6.9.
  const vue = Abri.views.get('stock');
  assert.ok(vue, 'la vue stock doit être enregistrée');
  assert.equal(vue.label, 'Réserve');
  assert.equal(vue.icon, 'box');
  assert.equal(vue.group, 'organisation');
  assert.equal(vue.order, 70);
  assert.equal(vue.description, 'Inventaire des réserves et alertes de péremption');
  assert.equal(vue.keywords.join(','), 'inventaire,péremption,stock,conserves');
  assert.equal(typeof vue.mount, 'function');

  // Abri.stockCalc est exposé après chargement des deux scripts.
  assert.ok(Abri.stockCalc && typeof Abri.stockCalc.resume === 'function');

  // Une entrée de recherche propre au volet, préfixée « stock: ».
  const ids = Abri.search.all().map((e) => e.id);
  assert.ok(ids.includes('stock:peremption'));
});
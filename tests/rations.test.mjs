/* Tests du volet « Outil Rations & réserves ».
   - logique pure (features/rations/rations-calc.js) importée en CommonJS ;
   - chargement de la vue (features/rations/rations.js) dans un contexte SANS DOM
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

const calc = require('../features/rations/rations-calc.js');

/* ------------------------------------------------------------------ */
/* Entier / bornes                                                     */
/* ------------------------------------------------------------------ */

test('entier : bornes, arrondis et valeurs invalides', () => {
  assert.equal(calc.entier('5', 0, 50, 1), 5);
  assert.equal(calc.entier(-3, 0, 50, 1), 0);       // sous le min
  assert.equal(calc.entier(99, 0, 50, 1), 50);       // au-dessus du max
  assert.equal(calc.entier('abc', 0, 50, 7), 7);     // non numérique → fallback
  assert.equal(calc.entier(null, 1, 365, 7), 7);
  assert.equal(calc.entier(undefined, 1, 365, 7), 7);
  assert.equal(calc.entier(3.6, 0, 50, 0), 4);       // arrondi
  assert.equal(calc.entier(2.4, 0, 50, 0), 2);
});

/* ------------------------------------------------------------------ */
/* Tranches d'âge                                                      */
/* ------------------------------------------------------------------ */

test('kcalEnfant suit les tranches documentées', () => {
  assert.equal(calc.kcalEnfant(0), 1400);
  assert.equal(calc.kcalEnfant(3), 1400);   // borne haute de 1–3
  assert.equal(calc.kcalEnfant(4), 1600);
  assert.equal(calc.kcalEnfant(6), 1600);
  assert.equal(calc.kcalEnfant(7), 1800);
  assert.equal(calc.kcalEnfant(10), 1800);
  assert.equal(calc.kcalEnfant(11), 2100);
  assert.equal(calc.kcalEnfant(14), 2100);
  assert.equal(calc.kcalEnfant(15), 2400);
  assert.equal(calc.kcalEnfant(17), 2400);
  assert.equal(calc.kcalEnfant(30), calc.KCAL_ADULTE); // au-dessus de 17 → adulte
});

/* ------------------------------------------------------------------ */
/* besoinsRations — cas nominaux et précision                          */
/* ------------------------------------------------------------------ */

test('besoinsRations : un adulte en activité normale, 7 jours', () => {
  const b = calc.besoinsRations({ adultes: 1, enfants: [], jours: 7, activite: 'normale' });
  assert.equal(b.kcalAdulte, 2100);
  assert.equal(b.kcalParJour, 2100);
  assert.equal(b.kcalTotales, 2100 * 7);
  assert.equal(b.repas, 21);           // 3 repas/jour × 7
  assert.equal(b.personnes, 1);
  // 14 700 kcal / 3 500 = 4,2 kg
  assert.ok(Math.abs(b.kgSecs - 4.2) < 0.01);
});

test('besoinsRations : chaque niveau d’activité a la bonne valeur', () => {
  assert.equal(calc.besoinsRations({ activite: 'repos' }).kcalAdulte, 1800);
  assert.equal(calc.besoinsRations({ activite: 'normale' }).kcalAdulte, 2100);
  assert.equal(calc.besoinsRations({ activite: 'effort' }).kcalAdulte, 2750);
});

test('besoinsRations : activité inconnue retombe sur « normale »', () => {
  const b = calc.besoinsRations({ activite: 'marathon' });
  assert.equal(b.activite, 'normale');
  assert.equal(b.kcalAdulte, 2100);
});

test('besoinsRations : foyer avec adultes et enfants', () => {
  // 2 adultes normale + 1 enfant de 5 ans (1600) sur 10 jours.
  const b = calc.besoinsRations({ adultes: 2, enfants: [5], jours: 10, activite: 'normale' });
  assert.equal(b.adultes, 2);
  assert.equal(b.enfants, 1);
  assert.deepEqual(b.ages, [5]);
  assert.equal(b.kcalParJour, 2 * 2100 + 1600);
  assert.equal(b.kcalTotales, (2 * 2100 + 1600) * 10);
  assert.equal(b.personnes, 3);
});

test('besoinsRations : nombre d’enfants sans âge → 8 ans chacun', () => {
  const b = calc.besoinsRations({ adultes: 1, enfants: 2, jours: 7 });
  assert.equal(b.enfants, 2);
  assert.deepEqual(b.ages, [8, 8]);
  assert.equal(calc.kcalEnfant(8), 1800);
  assert.equal(b.kcalParJour, 2100 + 2 * 1800);
});

test('besoinsRations : ajustement en pourcentage', () => {
  const b = calc.besoinsRations({ adultes: 1, enfants: [], jours: 1, activite: 'normale', ajustementPct: 20 });
  assert.equal(b.kcalParJour, 2100 * 1.2); // 2520
  const neg = calc.besoinsRations({ adultes: 1, jours: 1, ajustementPct: -10 });
  assert.equal(neg.kcalParJour, 1890); // 2100 × 0.9
});

test('besoinsRations : ajustement borné à -50 et +100', () => {
  assert.equal(calc.besoinsRations({ ajustementPct: 500 }).ajustementPct, 100);
  assert.equal(calc.besoinsRations({ ajustementPct: -500 }).ajustementPct, -50);
  assert.equal(calc.besoinsRations({ ajustementPct: 'x' }).ajustementPct, 0);
});

test('besoinsRations : jours bornés à 1..365', () => {
  assert.equal(calc.besoinsRations({ jours: 0 }).jours, 1);
  assert.equal(calc.besoinsRations({ jours: 999 }).jours, 365);
  assert.equal(calc.besoinsRations({ jours: 'abc' }).jours, 7);
});

test('besoinsRations : adultes bornés à 0..50', () => {
  assert.equal(calc.besoinsRations({ adultes: -1 }).adultes, 0);
  assert.equal(calc.besoinsRations({ adultes: 200 }).adultes, 50);
});

test('besoinsRations : entrées absentes → valeurs par défaut', () => {
  const b = calc.besoinsRations();
  assert.equal(b.adultes, 1);
  assert.equal(b.jours, 7);
  assert.equal(b.activite, 'normale');
  assert.equal(b.ajustementPct, 0);
  assert.equal(b.enfants, 0);
});

test('besoinsRations : aucun bruit flottant sur les valeurs d’affichage', () => {
  // 2 adultes effort + ajustement 10 % sur 7 jours produit des décimaux.
  const b = calc.besoinsRations({ adultes: 2, enfants: [4, 9], jours: 7, activite: 'effort', ajustementPct: 10 });
  for (const v of [b.kcalParJour, b.kcalTotales, b.kgSecs]) {
    assert.ok(Number.isFinite(v), 'valeur finie attendue');
    // Arrondi au dixième : pas plus d'un chiffre après la virgule.
    assert.equal(v, Math.round(v * 10) / 10, 'arrondi au dixième');
  }
});

/* ------------------------------------------------------------------ */
/* Cohérence kcal ↔ masse de denrées sèches                             */
/* ------------------------------------------------------------------ */

test('kgSecs = kcalTotales / 3 500 (denrées sèches moyennes)', () => {
  const b = calc.besoinsRations({ adultes: 3, enfants: [2, 12], jours: 30, activite: 'effort', ajustementPct: 25 });
  const attendu = b.kcalTotales / calc.KCAL_PAR_KG_SECS;
  assert.ok(Math.abs(b.kgSecs - attendu) < 0.05);
});

/* ------------------------------------------------------------------ */
/* Répartition par familles                                            */
/* ------------------------------------------------------------------ */

test('repartitionFamilles : les parts somment à 1', () => {
  const f = calc.repartitionFamilles(100000);
  const sommeParts = f.reduce((s, x) => s + x.part, 0);
  assert.ok(Math.abs(sommeParts - 1) < 1e-9);
  // La somme des kcal par famille = total demandé.
  const sommeKcal = f.reduce((s, x) => s + x.kcal, 0);
  assert.ok(Math.abs(sommeKcal - 100000) < 1e-6);
});

test('repartitionFamilles : quantités positives et en kg', () => {
  const f = calc.repartitionFamilles(50000);
  for (const x of f) {
    assert.ok(x.quantite > 0);
    assert.equal(x.unite, 'kg');
  }
});

test('repartitionFamilles : sans argument retombe sur le besoin par défaut', () => {
  const f = calc.repartitionFamilles();
  const attendu = calc.besoinsRations({}).kcalTotales;
  const sommeKcal = f.reduce((s, x) => s + x.kcal, 0);
  assert.ok(Math.abs(sommeKcal - attendu) < 1e-6);
  // Valeur invalide → même repli.
  const g = calc.repartitionFamilles('abc');
  assert.ok(Math.abs(g.reduce((s, x) => s + x.kcal, 0) - attendu) < 1e-6);
});

/* ------------------------------------------------------------------ */
/* Panier de base : cohérence d'ordre de grandeur                       */
/* ------------------------------------------------------------------ */

test('panierBase : total ≈ 7 jours pour un adulte en activité normale', () => {
  const total = calc.panierKcalTotal();
  const besoin7j = calc.besoinsRations({ adultes: 1, jours: 7, activite: 'normale' }).kcalTotales; // 14 700
  // On tolère un écart raisonnable (le panier est un arrondi grand public).
  assert.ok(total > 10000 && total < 20000, `total ${total} dans un ordre de grandeur plausible`);
  // Proportionné au besoin d'un adulte sur 7 jours (facteur ~0,7 à ~1,4).
  assert.ok(total > besoin7j * 0.6 && total < besoin7j * 1.5);
});

test('panierBase : lignes structurées, kcal positifs', () => {
  const p = calc.panierBase();
  assert.ok(p.length >= 6);
  for (const ligne of p) {
    assert.ok(ligne.item && typeof ligne.item === 'string');
    assert.ok(Number.isFinite(ligne.kcal) && ligne.kcal > 0);
    assert.ok(Number.isFinite(ligne.quantite) && ligne.quantite > 0);
    assert.ok(ligne.unite);
  }
});

test('panierKcalTotal tolère une entrée invalide', () => {
  assert.ok(calc.panierKcalTotal(null) > 0);
  assert.ok(calc.panierKcalTotal('abc') > 0);
});

/* ------------------------------------------------------------------ */
/* Normalisation des entrées persistées                                 */
/* ------------------------------------------------------------------ */

test('normaliserEntrees : nettoie une entrée quelconque', () => {
  const n = calc.normaliserEntrees({ adultes: '3', enfants: [4, 99, -1, '7'], jours: 14, activite: 'repos', ajustementPct: 'beurk' });
  assert.equal(n.adultes, 3);
  assert.deepEqual(n.enfants, [4, 7]);          // 99 et -1 écartés, 7 converti
  assert.equal(n.jours, 14);
  assert.equal(n.activite, 'repos');
  assert.equal(n.ajustementPct, 0);
});

test('normaliserEntrees : entrée vide/nullable → défauts', () => {
  const n = calc.normaliserEntrees(null);
  assert.equal(n.adultes, 1);
  assert.equal(n.jours, 7);
  assert.equal(n.activite, 'normale');
  assert.deepEqual(n.enfants, []);
});

/* ------------------------------------------------------------------ */
/* Module UMD exposé sur Abri.rationsCalc                               */
/* ------------------------------------------------------------------ */

test('le module expose bien ses fonctions principales', () => {
  for (const fn of ['besoinsRations', 'repartitionFamilles', 'panierBase', 'panierKcalTotal', 'normaliserEntrees', 'kcalEnfant', 'entier']) {
    assert.equal(typeof calc[fn], 'function', `${fn} doit être une fonction`);
  }
  assert.ok(Array.isArray(calc.ACTIVITES) && calc.ACTIVITES.length === 3);
});

/* ------------------------------------------------------------------ */
/* Chargement de la vue SANS DOM (pas d'accès DOM au top niveau)        */
/* ------------------------------------------------------------------ */

test('rations.js se charge sans DOM et enregistre la vue et la recherche', () => {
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
  vm.runInContext(read('features/rations/rations-calc.js'), sandbox, { filename: 'features/rations/rations-calc.js' });
  vm.runInContext(read('features/rations/rations.js'), sandbox, { filename: 'features/rations/rations.js' });

  const Abri = vm.runInContext('Abri', sandbox);
  assert.ok(Abri, 'Abri doit être défini');
  assert.equal(errors.length, 0, 'aucune erreur au chargement');

  // La vue est enregistrée avec les métadonnées du § 6.5.
  const vue = Abri.views.get('rations');
  assert.ok(vue, 'la vue rations doit être enregistrée');
  assert.equal(vue.label, 'Rations & réserves');
  assert.equal(vue.icon, 'leaf');
  assert.equal(vue.group, 'outils');
  assert.equal(vue.order, 40);
  assert.equal(vue.description, 'Estimer les calories et les quantités à stocker');
  // Comparaison par éléments : le tableau provient d'un contexte vm (autre realm).
  assert.equal(vue.keywords.join(','), 'manger,calories,conserves,stock');
  assert.equal(typeof vue.mount, 'function');

  // Abri.rationsCalc est exposé après chargement des deux scripts.
  assert.ok(Abri.rationsCalc && typeof Abri.rationsCalc.besoinsRations === 'function');

  // Deux entrées de recherche propres au volet, préfixées « rations: ».
  const ids = Abri.search.all().map((e) => e.id);
  assert.ok(ids.includes('rations:panier'));
  assert.ok(ids.includes('rations:stockage'));
});
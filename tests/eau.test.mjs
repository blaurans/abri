import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const calc = require('../features/eau/eau-calc.js');

test('consigne d’ébullition : 1 minute jusqu’à 2 000 m, 3 minutes au-dessus', () => {
  assert.equal(calc.consigneEbullition(0).minutes, 1);
  assert.equal(calc.consigneEbullition(0).hauteAltitude, false);
  assert.equal(calc.consigneEbullition(1999).minutes, 1);
  assert.equal(calc.consigneEbullition(2000).minutes, 1);
  const haute = calc.consigneEbullition(2001);
  assert.equal(haute.ok, true);
  assert.equal(haute.minutes, 3);
  assert.equal(haute.hauteAltitude, true);
  assert.match(haute.consigne, /3 minutes/);
  assert.equal(calc.consigneEbullition(4500).minutes, 3);
  assert.equal(calc.consigneEbullition('2500').minutes, 3);
});

test('consigne d’ébullition : altitude négative ramenée à 0, entrées invalides refusées', () => {
  const neg = calc.consigneEbullition(-50);
  assert.equal(neg.ok, true);
  assert.equal(neg.altitudeM, 0);
  assert.equal(neg.minutes, 1);
  assert.equal(calc.consigneEbullition(undefined).minutes, 1);

  for (const invalide of ['abc', NaN, Infinity, -Infinity]) {
    const res = calc.consigneEbullition(invalide);
    assert.equal(res.ok, false);
    assert.ok(res.error);
  }
});

test('dose d’eau de Javel : repères CDC (1 % → 0,5 mL/L ; 5 % → 0,1 mL/L ; 30 min)', () => {
  const unPourCent = calc.doseJavel({ volumeLitres: 1, concentration: 1, clarte: 'claire' });
  assert.equal(unPourCent.ok, true);
  assert.equal(unPourCent.ml, 0.5);
  assert.equal(unPourCent.gouttes, 10);
  assert.equal(unPourCent.tempsContactMinutes, 30);
  assert.equal(unPourCent.facteur, 1);
  assert.equal(unPourCent.mgChloreParLitre, 5);

  const cinqPourCent = calc.doseJavel({ volumeLitres: 1, concentration: 5, clarte: 'claire' });
  assert.equal(cinqPourCent.ok, true);
  assert.equal(cinqPourCent.ml, 0.1);
  assert.equal(cinqPourCent.gouttes, 2);
});

test('dose d’eau de Javel : volume, concentration et arrondis', () => {
  const javel26 = calc.doseJavel({ volumeLitres: 1, concentration: 2.6, clarte: 'claire' });
  assert.equal(javel26.ok, true);
  assert.equal(javel26.ml, 0.19);
  assert.equal(javel26.gouttes, 4);

  const dixLitres = calc.doseJavel({ volumeLitres: 10, concentration: 2.6, clarte: 'claire' });
  assert.equal(dixLitres.ml, 1.92);
  assert.equal(dixLitres.gouttes, 38);

  const grand = calc.doseJavel({ volumeLitres: 1000, concentration: 9.6, clarte: 'claire' });
  assert.equal(grand.ml, 52.08);
  assert.equal(grand.gouttes, 1042);

  // La dose double avec le volume.
  const double = calc.doseJavel({ volumeLitres: 2, concentration: 2.6, clarte: 'claire' });
  assert.equal(double.ml, 0.38);
  assert.equal(double.ml, calc.arrondir(javel26.ml * 2, 2));

  // Chaîne avec virgule acceptée.
  const virgule = calc.doseJavel({ volumeLitres: '1,5', concentration: '2,6', clarte: 'claire' });
  assert.equal(virgule.ok, true);
  assert.equal(virgule.ml, 0.29);
});

test('dose d’eau de Javel : eau trouble ou très froide → dose doublée (sans quadrupler)', () => {
  const trouble = calc.doseJavel({ volumeLitres: 1, concentration: 2.6, clarte: 'trouble' });
  assert.equal(trouble.ok, true);
  assert.equal(trouble.facteur, 2);
  assert.equal(trouble.ml, 0.38);
  assert.equal(trouble.gouttes, 8);
  assert.equal(trouble.mgChloreParLitre, 10);
  assert.equal(trouble.tempsContactMinutes, 30);

  const froide = calc.doseJavel({ volumeLitres: 1, concentration: 2.6, clarte: 'claire', froide: true });
  assert.equal(froide.facteur, 2);
  assert.equal(froide.ml, 0.38);

  const deuxFacteurs = calc.doseJavel({ volumeLitres: 1, concentration: 2.6, clarte: 'trouble', froide: true });
  assert.equal(deuxFacteurs.facteur, 2);
  assert.equal(deuxFacteurs.ml, 0.38);

  const alias = calc.doseJavel(1, 2.6, 'trouble-filtree');
  assert.equal(alias.ok, true);
  assert.equal(alias.clarte, 'trouble');
  assert.equal(alias.facteur, 2);
});

test('dose d’eau de Javel : une eau trouble non filtrée est refusée', () => {
  const res = calc.doseJavel({ volumeLitres: 5, concentration: 2.6, clarte: 'non-filtree' });
  assert.equal(res.ok, false);
  assert.equal(res.code, 'eau-trouble-non-filtree');
  assert.match(res.error, /filtr/i);
  assert.equal(res.ml, undefined);
});

test('dose d’eau de Javel : entrées invalides', () => {
  const volumesInvalides = [0, -1, NaN, 'abc', null, undefined, Infinity];
  for (const volume of volumesInvalides) {
    const res = calc.doseJavel({ volumeLitres: volume, concentration: 2.6, clarte: 'claire' });
    assert.equal(res.ok, false, 'volume invalide : ' + volume);
  }
  const concentrationsInvalides = [0, -2, 0.9, 20.1, 100, NaN, 'abc', null];
  for (const concentration of concentrationsInvalides) {
    const res = calc.doseJavel({ volumeLitres: 1, concentration: concentration, clarte: 'claire' });
    assert.equal(res.ok, false, 'concentration invalide : ' + concentration);
  }
  assert.equal(calc.doseJavel({ volumeLitres: 1, concentration: 1, clarte: 'claire' }).ok, true);
  assert.equal(calc.doseJavel({ volumeLitres: 1, concentration: 20, clarte: 'claire' }).ok, true);
  assert.equal(calc.doseJavel({ volumeLitres: 1, concentration: 2.6, clarte: 'boueuse' }).ok, false);
  assert.equal(calc.doseJavel({ volumeLitres: 1, concentration: 2.6 }).ok, true);
});

test('besoins du foyer : minimum vital et confort', () => {
  const minimum = calc.besoinsEau({ adultes: 2, enfants: 1, jours: 3, scenario: 'minimum' });
  assert.equal(minimum.ok, true);
  assert.equal(minimum.personnes, 3);
  assert.equal(minimum.litresParPersonneJour, 3);
  assert.equal(minimum.parJourMin, 9);
  assert.equal(minimum.parJourMax, 9);
  assert.equal(minimum.totalMin, 27);
  assert.equal(minimum.totalMax, 27);
  assert.deepEqual(minimum.equivalentsMax, {
    packs1_5: 18,
    bidons5: 6,
    jerricans10: 3,
    jerricans20: 2
  });
  assert.deepEqual(minimum.equivalents, minimum.equivalentsMax);
  assert.equal(minimum.totalMax, 27);

  const confort = calc.besoinsEau({ adultes: 2, enfants: 0, jours: 3, scenario: 'confort' });
  assert.equal(confort.ok, true);
  assert.equal(confort.litresParPersonneJour, 5);
  assert.equal(confort.parJourMax, 10);
  assert.equal(confort.totalMax, 30);
  assert.deepEqual(confort.equivalentsMax, {
    packs1_5: 20,
    bidons5: 6,
    jerricans10: 3,
    jerricans20: 2
  });
});

test('besoins du foyer : animaux en fourchette de 0,5 à 2 L par jour', () => {
  const res = calc.besoinsEau({ adultes: 2, enfants: 0, jours: 2, animaux: 1, scenario: 'minimum' });
  assert.equal(res.ok, true);
  assert.equal(res.personnes, 2);
  assert.equal(res.animauxJourMin, 0.5);
  assert.equal(res.animauxJourMax, 2);
  assert.equal(res.parJourMin, 6.5);
  assert.equal(res.parJourMax, 8);
  assert.equal(res.totalMin, 13);
  assert.equal(res.totalMax, 16);
  assert.deepEqual(res.equivalentsMin, {
    packs1_5: 9,
    bidons5: 3,
    jerricans10: 2,
    jerricans20: 1
  });
  assert.deepEqual(res.equivalentsMax, {
    packs1_5: 11,
    bidons5: 4,
    jerricans10: 2,
    jerricans20: 1
  });
  // Les équivalents couvrent bien le besoin (arrondi supérieur).
  for (const taille of [1.5, 5, 10, 20]) {
    assert.ok(res.equivalentsMax.packs1_5 * 1.5 >= res.totalMax || taille !== 1.5);
  }
});

test('besoins du foyer : arrondis de contenants sans dépassement flottant', () => {
  const exact = calc.besoinsEau({ adultes: 1, enfants: 0, jours: 1, scenario: 'minimum' });
  assert.equal(exact.totalMax, 3);
  assert.deepEqual(exact.equivalentsMax, {
    packs1_5: 2,
    bidons5: 1,
    jerricans10: 1,
    jerricans20: 1
  });

  const cinq = calc.besoinsEau({ adultes: 1, enfants: 0, jours: 1, scenario: 'confort' });
  assert.equal(cinq.totalMax, 5);
  assert.deepEqual(cinq.equivalentsMax, {
    packs1_5: 4,
    bidons5: 1,
    jerricans10: 1,
    jerricans20: 1
  });

  // 4 L : 4 / 1,5 = 2,666… → 3 packs ; 4/5 → 1 bidon.
  const quatre = calc.besoinsEau(2, 0, 1);
  assert.equal(quatre.ok, true);
  assert.equal(quatre.totalMax, 6);
  assert.equal(quatre.equivalentsMax.packs1_5, 4);
});

test('besoins du foyer : entrées invalides et valeurs par défaut', () => {
  assert.equal(calc.besoinsEau({ adultes: 0, enfants: 0, jours: 3 }).ok, false);
  assert.equal(calc.besoinsEau({ adultes: -1, enfants: 0, jours: 3 }).ok, false);
  assert.equal(calc.besoinsEau({ adultes: 1.5, enfants: 0, jours: 3 }).ok, false);
  assert.equal(calc.besoinsEau({ adultes: 'abc', jours: 3 }).ok, false);
  assert.equal(calc.besoinsEau({ adultes: 1, jours: 0 }).ok, false);
  assert.equal(calc.besoinsEau({ adultes: 1, jours: -2 }).ok, false);
  assert.equal(calc.besoinsEau({ adultes: 1, jours: 2.5 }).ok, false);
  assert.equal(calc.besoinsEau({ adultes: 1, jours: 3, animaux: -1 }).ok, false);
  assert.equal(calc.besoinsEau({ adultes: 1, jours: 3, scenario: 'luxe' }).ok, false);

  const defaut = calc.besoinsEau({ adultes: 1, jours: 2 });
  assert.equal(defaut.ok, true);
  assert.equal(defaut.enfants, 0);
  assert.equal(defaut.animaux, 0);
  assert.equal(defaut.scenario, 'minimum');
  assert.equal(defaut.totalMax, 6);

  const positionnel = calc.besoinsEau(2, 1, 1, 0, 'confort');
  assert.equal(positionnel.ok, true);
  assert.equal(positionnel.totalMax, 15);
});

test('arrondi décimal', () => {
  assert.equal(calc.arrondir(0.1923, 2), 0.19);
  assert.equal(calc.arrondir(1.005, 2), 1.01);
  assert.equal(calc.arrondir(2.5, 0), 3);
  assert.equal(calc.arrondir(0.1 + 0.2, 1), 0.3);
  assert.ok(Number.isNaN(calc.arrondir('abc', 2)));
});

test('sources officielles citées dans le module', () => {
  assert.ok(Array.isArray(calc.SOURCES));
  assert.ok(calc.SOURCES.length >= 2);
  assert.ok(calc.SOURCES.some((s) => s.organisme === 'CDC'));
  assert.ok(calc.SOURCES.some((s) => /OMS/.test(s.organisme)));
  assert.equal(calc.CONSTANTES.CONTACT_JAVEL_MIN, 30);
});

test('chargement sans DOM : module de calcul sur Abri et vue Eau enregistrée', () => {
  assert.equal(typeof document, 'undefined');
  require('../js/core.js');
  require('../js/ui.js');
  // Le module de calcul a déjà été chargé plus haut (avant Abri) : on le recharge
  // pour qu'il s'expose sur Abri.eauCalc comme dans le navigateur.
  delete require.cache[require.resolve('../features/eau/eau-calc.js')];
  require('../features/eau/eau-calc.js');
  require('../features/eau/eau.js');

  const Abri = globalThis.Abri;
  assert.ok(Abri);
  assert.equal(typeof Abri.eauCalc.doseJavel, 'function');
  assert.equal(typeof Abri.eauCalc.besoinsEau, 'function');
  assert.equal(typeof Abri.eauCalc.consigneEbullition, 'function');

  const vue = Abri.views.get('eau');
  assert.ok(vue);
  assert.equal(vue.id, 'eau');
  assert.equal(vue.label, 'Eau');
  assert.equal(vue.icon, 'drop');
  assert.equal(vue.group, 'outils');
  assert.equal(vue.order, 30);
  assert.equal(vue.description, 'Purifier l’eau et calculer les besoins du foyer');
  assert.deepEqual(vue.keywords, ['javel', 'ébullition', 'potable', 'stockage']);
  assert.equal(typeof vue.mount, 'function');

  const entree = Abri.search.get('eau:javel');
  assert.ok(entree);
  assert.equal(entree.route, '#/eau');
});

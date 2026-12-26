import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const calc = require('../features/energie/energie-calc.js');

/* ---------- Bilan de consommation ---------- */

test('consommation : lampe 8 W × 4 h + radio 3 W × 5 h + téléphone 10 Wh = 57 Wh/jour', () => {
  const res = calc.consommation([
    { nom: 'Lampe LED', puissanceW: 8, heuresParJour: 4 },
    { nom: 'Radio', puissanceW: 3, heuresParJour: 5 },
    { nom: 'Smartphone (1 charge)', energieWh: 10 }
  ]);
  assert.equal(res.ok, true);
  assert.equal(res.totalWhJour, 57);
  assert.equal(res.wattsMoyens, 2.4); // 57 / 24 = 2,375
  assert.equal(res.kwhParMois, 1.71); // 57 × 30 / 1000
  assert.equal(res.appareils.length, 3);
  assert.equal(res.appareils[0].energieWh, 32);
  assert.equal(res.appareils[2].puissanceW, null); // saisie en Wh : pas de puissance
});

test('consommation : préréglages exacts du cahier des charges', () => {
  assert.equal(calc.PREREGLAGES.length, 6);
  const ids = calc.PREREGLAGES.map((p) => p.id);
  assert.deepEqual(ids, ['lampe', 'smartphone', 'radio', 'powerbank', 'ordinateur', 'frigo']);

  const liste = calc.PREREGLAGES.map((p) => ({
    nom: p.nom,
    puissanceW: p.puissanceW,
    energieWh: p.energieWh,
    heuresParJour: p.heuresParJour
  }));
  const res = calc.consommation(liste);
  assert.equal(res.ok, true);
  // 32 + 10 + 15 + 74 + 135 + 480 = 746 Wh/jour
  assert.equal(res.totalWhJour, 746);
  assert.equal(res.wattsMoyens, 31.1); // 746 / 24 = 31,083…
  assert.equal(res.kwhParMois, 22.38); // 746 × 30 / 1000
});

test('consommation : réfrigérateur 60 W × 8 h = 480 Wh, intermittent compté à la baisse', () => {
  const res = calc.consommation([{ nom: 'Frigo', puissanceW: 60, heuresParJour: 8 }]);
  assert.equal(res.totalWhJour, 480);
  assert.equal(res.wattsMoyens, 20);
});

test('consommation : liste vide = 0, virgules décimales acceptées, chaînes numériques', () => {
  const vide = calc.consommation([]);
  assert.equal(vide.ok, true);
  assert.equal(vide.totalWhJour, 0);
  assert.equal(vide.wattsMoyens, 0);
  assert.equal(vide.kwhParMois, 0);

  const virgule = calc.consommation([
    { nom: 'Lampe', puissanceW: '2,5', heuresParJour: '4' },
    { nom: 'Batterie', energieWh: '74' }
  ]);
  assert.equal(virgule.ok, true);
  assert.equal(virgule.totalWhJour, 84);
});

test('consommation : heures par jour facultatives (0 par défaut), nom par défaut', () => {
  const res = calc.consommation([{ puissanceW: 10 }]);
  assert.equal(res.ok, true);
  assert.equal(res.totalWhJour, 0);
  assert.equal(res.appareils[0].nom, 'Appareil 1');
  assert.equal(res.appareils[0].heuresParJour, 0);
});

test('consommation : entrées invalides refusées', () => {
  assert.equal(calc.consommation(null).ok, false);
  assert.equal(calc.consommation('lampe').ok, false);
  assert.equal(calc.consommation([null]).ok, false);
  assert.equal(calc.consommation([{ nom: 'X', puissanceW: 0 }]).ok, false);
  assert.equal(calc.consommation([{ nom: 'X', puissanceW: -5, heuresParJour: 2 }]).ok, false);
  assert.equal(calc.consommation([{ nom: 'X', puissanceW: 'abc', heuresParJour: 2 }]).ok, false);
  assert.equal(calc.consommation([{ nom: 'X', puissanceW: 10, heuresParJour: 25 }]).ok, false);
  assert.equal(calc.consommation([{ nom: 'X', puissanceW: 10, heuresParJour: -1 }]).ok, false);
  assert.equal(calc.consommation([{ nom: 'X' }]).ok, false);
  assert.equal(calc.consommation([{ nom: 'X', energieWh: -1 }]).ok, false);
  assert.equal(calc.consommation([{ nom: 'X', energieWh: NaN }]).ok, false);
  assert.equal(calc.consommation([{ nom: 'X', puissanceW: 10, heuresParJour: 2, energieWh: 50 }]).ok, true); // W prioritaire
});

/* ---------- Autonomie ---------- */

test('autonomie : 12 V × 100 Ah LiFePO4, 300 Wh/jour → 3,6 h', () => {
  const res = calc.autonomie({
    tensionV: 12,
    capaciteAh: 100,
    type: 'lifepo4',
    consommationWhJour: 300
  });
  assert.equal(res.ok, true);
  assert.equal(res.energieNominaleWh, 1200);
  assert.equal(res.energieUtileWh, 1080); // × 0,9
  assert.equal(res.energieRestitueeWh, 1080); // sans onduleur
  assert.equal(res.heures, 3.6);
  assert.equal(res.jours, 0);
  assert.equal(res.heuresRestantes, 3.6);
  assert.equal(res.insuffisant, false);
  assert.equal(res.alerte, null);
  assert.equal(res.typeBatterie, 'lifepo4');
});

test('autonomie : sortie 230 V par onduleur → × 0,85, jour/heure décomposés', () => {
  const res = calc.autonomie({
    tensionV: 12,
    capaciteAh: 100,
    type: 'lifepo4',
    sortie230V: true,
    consommationWhJour: 40
  });
  assert.equal(res.ok, true);
  assert.equal(res.energieRestitueeWh, 918); // 1080 × 0,85
  assert.equal(res.heures, 23); // 918 / 40 = 22,95 → arrondi 23
  assert.equal(res.jours, 0);
  assert.equal(res.heuresRestantes, 23);

  // Exactement une journée et un reste : 12 V × 100 Ah LiFePO4 = 1080 Wh utiles, 40 Wh/jour → 27 h.
  const jour = calc.autonomie({ tensionV: 12, capaciteAh: 100, type: 'lifepo4', consommationWhJour: 40 });
  assert.equal(jour.heures, 27);
  assert.equal(jour.jours, 1);
  assert.equal(jour.heuresRestantes, 3);
});

test('autonomie : plomb/AGM ≈ 50 %, Li-ion ≈ 85 %, profondeur personnalisée', () => {
  const plomb = calc.autonomie({ tensionV: 12, capaciteAh: 100, type: 'plomb', consommationWhJour: 300 });
  assert.equal(plomb.energieUtileWh, 600);
  assert.equal(plomb.heures, 2);

  const agm = calc.autonomie({ tensionV: 12, capaciteAh: 100, type: 'agm', consommationWhJour: 300 });
  assert.equal(agm.energieUtileWh, 600);

  const liion = calc.autonomie({ tensionV: 12, capaciteAh: 100, type: 'liion', consommationWhJour: 300 });
  assert.equal(liion.energieUtileWh, 1020);

  const perso = calc.autonomie({ tensionV: 12, capaciteAh: 100, profondeurUtilePct: 80, consommationWhJour: 300 });
  assert.equal(perso.ok, true);
  assert.equal(perso.energieUtileWh, 960);
  assert.equal(perso.heures, 3.2);

  // Alias de types : accents, casse, « Lithium-ion », « plomb ouvert ».
  assert.equal(calc.autonomie({ tensionV: 12, capaciteAh: 100, type: 'LiFePO4', consommationWhJour: 300 }).energieUtileWh, 1080);
  assert.equal(calc.autonomie({ tensionV: 12, capaciteAh: 100, type: 'AGM', consommationWhJour: 300 }).energieUtileWh, 600);
  assert.equal(calc.autonomie({ tensionV: 12, capaciteAh: 100, type: 'lithium-ion', consommationWhJour: 300 }).energieUtileWh, 1020);
  assert.equal(calc.autonomie({ tensionV: 12, capaciteAh: 100, type: 'plomb ouvert', consommationWhJour: 300 }).energieUtileWh, 600);
});

test('autonomie : cas limites — décharge utile ≤ 100 %, valeurs extrêmes', () => {
  assert.equal(calc.autonomie({ tensionV: 12, capaciteAh: 100, profondeurUtilePct: 100, consommationWhJour: 300 }).energieUtileWh, 1200);
  const petit = calc.autonomie({ tensionV: 5, capaciteAh: 2, type: 'liion', consommationWhJour: 5 });
  assert.equal(petit.ok, true);
  assert.equal(petit.energieNominaleWh, 10);
  assert.equal(petit.energieUtileWh, 8.5);
});

test('autonomie : alerte si la batterie ne couvre pas une journée', () => {
  const res = calc.autonomie({
    tensionV: 12,
    capaciteAh: 20,
    type: 'liion',
    consommationWhJour: 300
  });
  assert.equal(res.ok, true);
  assert.equal(res.insuffisant, true);
  assert.ok(res.alerte);
  assert.match(res.alerte, /insuffisante/i);
  assert.equal(res.heures, 0.7); // 240 × 0,85 = 204 ; 204 / 300 = 0,68
});

test('autonomie : entrées invalides refusées', () => {
  const base = { tensionV: 12, capaciteAh: 100, type: 'lifepo4', consommationWhJour: 300 };
  for (const tensionV of [0, -12, NaN, 'abc', null, undefined, Infinity]) {
    assert.equal(calc.autonomie({ ...base, tensionV: tensionV }).ok, false);
  }
  for (const capacite of [0, -100, NaN, 'abc', null]) {
    assert.equal(calc.autonomie({ ...base, capaciteAh: capacite }).ok, false);
  }
  assert.equal(calc.autonomie({ ...base, type: 'super-batterie' }).ok, false);
  assert.equal(calc.autonomie({ tensionV: 12, capaciteAh: 100 }).ok, false); // ni type ni profondeur
  assert.equal(calc.autonomie({ ...base, profondeurUtilePct: 0 }).ok, false);
  assert.equal(calc.autonomie({ ...base, profondeurUtilePct: 101 }).ok, false);
  for (const conso of [0, -300, NaN, 'abc']) {
    assert.equal(calc.autonomie({ ...base, consommationWhJour: conso }).ok, false);
  }
  assert.equal(calc.autonomie({ ...base, sortie230V: true, rendementOnduleur: 0.2 }).ok, false);
  assert.equal(calc.autonomie({ ...base, sortie230V: true, rendementOnduleur: 1.2 }).ok, false);
  assert.equal(calc.autonomie({ ...base, sortie230V: true }).ok, true); // 0,85 par défaut
});

/* ---------- Solaire ---------- */

test('solaire : 100 Wc × 2 h × 0,75 = 150 Wh/jour, 2 panneaux de 100 Wc pour 300 Wh', () => {
  const res = calc.solaire({
    puissanceCreteWc: 100,
    heuresPleinSoleil: 2,
    consommationWhJour: 300
  });
  assert.equal(res.ok, true);
  assert.equal(res.productionWhJour, 150);
  assert.equal(res.panneaux100Wc, 2);
  assert.equal(res.couverture, 50);
  assert.equal(res.deficit, true);
  assert.equal(res.heuresRecharge, null);
});

test('solaire : été ≈ 4,5 h → 337,5 Wh, un seul panneau suffit pour 300 Wh', () => {
  const res = calc.solaire({
    puissanceCreteWc: 100,
    heuresPleinSoleil: 4.5,
    consommationWhJour: 300
  });
  assert.equal(res.ok, true);
  assert.equal(res.productionWhJour, 337.5);
  assert.equal(res.panneaux100Wc, 1);
  assert.equal(res.couverture, 113); // 112,5 arrondi
  assert.equal(res.deficit, false);
});

test('solaire : temps de recharge d’une batterie utile', () => {
  const res = calc.solaire({
    puissanceCreteWc: 100,
    heuresPleinSoleil: 2,
    consommationWhJour: 150,
    capaciteUtileWh: 1080
  });
  assert.equal(res.ok, true);
  assert.equal(res.heuresRecharge, 14.4); // 1080 / (100 × 0,75)
  assert.equal(res.joursRecharge, 7.2); // 1080 / 150
});

test('solaire : consommation nulle → recharge seule, pas de panneaux imposés', () => {
  const res = calc.solaire({
    puissanceCreteWc: 200,
    heuresPleinSoleil: 4,
    consommationWhJour: 0,
    capaciteUtileWh: 500
  });
  assert.equal(res.ok, true);
  assert.equal(res.productionWhJour, 600);
  assert.equal(res.panneaux100Wc, 0);
  assert.equal(res.heuresRecharge, 3.3); // 500 / (200 × 0,75) = 3,33…
  assert.equal(res.deficit, false);
});

test('solaire : arrondi supérieur strict du nombre de panneaux', () => {
  // 301 Wh / 150 Wh = 2,006… → 3 panneaux.
  const res = calc.solaire({ puissanceCreteWc: 100, heuresPleinSoleil: 2, consommationWhJour: 301 });
  assert.equal(res.panneaux100Wc, 3);
  // Exactement 150 Wh → 1 panneau (pas 2).
  const juste = calc.solaire({ puissanceCreteWc: 100, heuresPleinSoleil: 2, consommationWhJour: 150 });
  assert.equal(juste.panneaux100Wc, 1);
});

test('solaire : entrées invalides refusées', () => {
  const base = { puissanceCreteWc: 100, heuresPleinSoleil: 2, consommationWhJour: 300 };
  for (const wc of [0, -100, NaN, 'abc', null]) {
    assert.equal(calc.solaire({ ...base, puissanceCreteWc: wc }).ok, false);
  }
  for (const hps of [0, -2, NaN, 'abc', null]) {
    assert.equal(calc.solaire({ ...base, heuresPleinSoleil: hps }).ok, false);
  }
  for (const conso of [-1, NaN, 'abc']) {
    assert.equal(calc.solaire({ ...base, consommationWhJour: conso }).ok, false);
  }
  assert.equal(calc.solaire(base).ok, true); // consommation manquante → 0
  assert.equal(calc.solaire({ ...base, rendement: 0 }).ok, false);
  assert.equal(calc.solaire({ ...base, rendement: 1.5 }).ok, false);
  assert.equal(calc.solaire({ ...base, capaciteUtileWh: -100 }).ok, false);
  assert.equal(calc.solaire({ ...base, capaciteUtileWh: 'abc' }).ok, false);
});

test('solaire : champs facultatifs absents/null/vides = non fournis (rendement 0,75, pas de recharge)', () => {
  const base = { puissanceCreteWc: 100, heuresPleinSoleil: 2, consommationWhJour: 150 };
  // champ absent, null, undefined et chaîne vide : tous traités comme « non fourni ».
  const variantes = [undefined, null, ''];
  variantes.forEach(function (capacite) {
    const res = calc.solaire({ ...base, capaciteUtileWh: capacite });
    assert.equal(res.ok, true);
    assert.equal(res.rendement, 0.75); // rendement par défaut
    assert.equal(res.productionWhJour, 150);
    assert.equal(res.capaciteUtileWh, 0);
    assert.equal(res.heuresRecharge, null); // pas de recharge calculée
    assert.equal(res.joursRecharge, null);
  });
  // Idem pour le rendement : champ absent, null ou '' retombent sur le défaut 0,75.
  assert.equal(calc.solaire(base).rendement, 0.75);
  assert.equal(calc.solaire({ ...base, rendement: null }).rendement, 0.75);
  assert.equal(calc.solaire({ ...base, rendement: '' }).rendement, 0.75);
});

test('solaire : NaN sur un champ facultatif est refusé (la vue mappe vers null, jamais NaN)', () => {
  const base = { puissanceCreteWc: 100, heuresPleinSoleil: 2, consommationWhJour: 150 };
  assert.equal(calc.solaire({ ...base, capaciteUtileWh: NaN }).ok, false);
  assert.equal(calc.solaire({ ...base, rendement: NaN }).ok, false);
});

/* ---------- Utilitaires et module ---------- */

test('normaliserTypeBatterie : formes attendues, inconnu refusé', () => {
  assert.equal(calc.normaliserTypeBatterie('LiFePO4'), 'lifepo4');
  assert.equal(calc.normaliserTypeBatterie('li-ion'), 'liion');
  assert.equal(calc.normaliserTypeBatterie('AGM'), 'agm');
  assert.equal(calc.normaliserTypeBatterie('plomb'), 'plomb');
  assert.equal(calc.normaliserTypeBatterie(''), null);
  assert.equal(calc.normaliserTypeBatterie('inconnu'), null);
  assert.equal(calc.normaliserTypeBatterie(null), null);
});

test('arrondir décimal', () => {
  assert.equal(calc.arrondir(0.1923, 2), 0.19);
  assert.equal(calc.arrondir(1.005, 2), 1.01);
  assert.equal(calc.arrondir(2.5, 0), 3);
  assert.ok(Number.isNaN(calc.arrondir('abc', 2)));
});

test('sources citées dans le module', () => {
  assert.ok(Array.isArray(calc.SOURCES));
  assert.ok(calc.SOURCES.length >= 2);
  assert.ok(calc.SOURCES.some((s) => /ADEME/.test(s.organisme)));
  assert.ok(calc.SOURCES.some((s) => /INRS/.test(s.organisme)));
  assert.equal(calc.CONSTANTES.RENDEMENT_SOLAIRES_DEFAUT, 0.75);
  assert.equal(calc.CONSTANTES.RENDEMENT_ONDULEUR_DEFAUT, 0.85);
});

test('chargement sans DOM : module sur Abri et vue Énergie enregistrée', () => {
  assert.equal(typeof document, 'undefined');
  require('../js/core.js');
  require('../js/ui.js');
  // Recharger le module de calcul après la création d'Abri pour qu'il
  // s'expose sur Abri.energieCalc comme dans le navigateur.
  delete require.cache[require.resolve('../features/energie/energie-calc.js')];
  require('../features/energie/energie-calc.js');
  require('../features/energie/energie.js');

  const Abri = globalThis.Abri;
  assert.ok(Abri);
  assert.equal(typeof Abri.energieCalc.consommation, 'function');
  assert.equal(typeof Abri.energieCalc.autonomie, 'function');
  assert.equal(typeof Abri.energieCalc.solaire, 'function');

  const vue = Abri.views.get('energie');
  assert.ok(vue);
  assert.equal(vue.id, 'energie');
  assert.equal(vue.label, 'Énergie');
  assert.equal(vue.icon, 'bolt');
  assert.equal(vue.group, 'outils');
  assert.equal(vue.order, 50);
  assert.equal(vue.description, 'Batteries, panneaux solaires et autonomie électrique');
  assert.deepEqual(vue.keywords, ['batterie', 'solaire', 'watts', 'autonomie']);
  assert.equal(typeof vue.mount, 'function');

  assert.ok(Abri.search.get('energie:bilan'));
  assert.ok(Abri.search.get('energie:autonomie'));
  assert.ok(Abri.search.get('energie:solaire'));
  assert.equal(Abri.search.get('energie:solaire').route, '#/energie');
});
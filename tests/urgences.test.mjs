import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

/* Le module s'enregistre sur Abri : on charge le noyau avant, comme dans le
   navigateur (core.js puis ui.js), puis le script de la vue. */
require('../js/core.js');
require('../js/ui.js');
const ur = require('../features/urgences/urgences.js');

/* ---------- Métronome RCP ---------- */

test('métronome RCP : 110 bpm par défaut, intervalle = 60000 / 110', () => {
  assert.equal(ur.BPM_CPR, 110);
  assert.ok(Math.abs(ur.INTERVALLE_CPR_MS - 60000 / 110) < 1e-9);
  assert.ok(Math.abs(ur.INTERVALLE_CPR_MS - 545.4545) < 0.01);
  assert.equal(ur.intervalleCpr(110), 60000 / 110);
  assert.equal(ur.intervalleCpr(100), 600);
  assert.equal(ur.intervalleCpr(120), 500);
});

test('métronome RCP : intervalleCpr retombe sur 110 bpm si l’entrée est invalide', () => {
  assert.equal(ur.intervalleCpr(0), 60000 / 110);
  assert.equal(ur.intervalleCpr(-5), 60000 / 110);
  assert.equal(ur.intervalleCpr('abc'), 60000 / 110);
  assert.equal(ur.intervalleCpr(null), 60000 / 110);
  assert.equal(ur.intervalleCpr(undefined), 60000 / 110);
  assert.equal(ur.intervalleCpr(NaN), 60000 / 110);
});

test('ordonnanceur de temps forts : un bip sur deux avec subdivision 2, le premier est fort', () => {
  const ordon = ur.createurOrdonnanceur(2);
  const motifs = [];
  for (let i = 0; i < 6; i++) motifs.push(ordon());
  assert.deepEqual(motifs, [true, false, true, false, true, false]);

  const chaque = ur.createurOrdonnanceur(1);
  assert.deepEqual([chaque(), chaque(), chaque()], [true, true, true]);

  /* Subdivision invalide ramenée à 1. */
  const defaut = ur.createurOrdonnanceur(0);
  assert.equal(defaut(), true);
});

test('ordonnanceur de métronome : planifie les temps, alterne fort/faible, s’arrête proprement', (t, done) => {
  const taches = [];
  let maintenant = 0;
  const horloge = () => maintenant;
  const ticks = [];

  const m = ur.createurMetronome({
    bpm: 110,
    subdivision: 2,
    horloge: horloge,
    planifier: function (fn, delai) {
      const t = { fn: fn, a: maintenant + delai };
      taches.push(t);
      return t;
    },
    annulerPlan: function (t) { t.annule = true; },
    onTick: function (info) { ticks.push(info); }
  });

  assert.equal(m.bpm, 110);
  assert.equal(m.estActif(), false);
  m.demarrer();
  assert.equal(m.estActif(), true);
  assert.equal(taches.length, 1);

  /* Le premier temps est planifié ~80 ms plus tard (pré-délai). */
  assert.ok(taches[0].a > maintenant);
  maintenant = taches[0].a;
  taches[0].fn();
  assert.equal(ticks.length, 1);
  assert.equal(ticks[0].fort, true);
  assert.equal(taches.length, 2);

  /* Temps faible puis temps fort : l’alternance suit la subdivision. */
  maintenant = taches[1].a;
  taches[1].fn();
  assert.equal(ticks.length, 2);
  assert.equal(ticks[1].fort, false);
  maintenant = taches[2].a;
  taches[2].fn();
  assert.equal(ticks.length, 3);
  assert.equal(ticks[2].fort, true);

  /* Arrêt : plus aucun rappel programmé ne déclenche de tick. */
  m.arreter();
  assert.equal(m.estActif(), false);
  assert.equal(taches[3].annule, true);
  const avant = ticks.length;
  maintenant += 10000;
  taches[3].fn(); // tardif : doit être ignoré
  assert.equal(ticks.length, avant);
  done();
});

test('ordonnanceur de métronome : le rythme reste exact dans la durée', (t, done) => {
  let maintenant = 0;
  const taches = [];
  const m = ur.createurMetronome({
    bpm: 120, // une demi-seconde par temps
    horloge: () => maintenant,
    planifier: function (fn, delai) {
      const t = { fn: fn, a: maintenant + delai };
      taches.push(t);
      return t;
    },
    annulerPlan: function (t) { t.annule = true; },
    onTick: function () {}
  });
  m.demarrer();
  /* 10 temps d'affilée en exécutant chaque tâche à son heure planifiée. */
  for (let i = 0; i < 10; i++) {
    maintenant = taches[i].a;
    taches[i].fn();
  }
  const dernier = taches[9];
  const duree = dernier.a - taches[0].a;
  /* 10 temps à 120/min : 9 intervalles de 500 ms = 4500 ms. */
  assert.ok(Math.abs(duree - 4500) < 50, 'durée inattendue : ' + duree);
  m.arreter();
  done();
});

test('métronome audio : fonctionne sans AudioContext (mode visuel seul)', () => {
  const bips = [];
  const m = ur.creerMetronomeAudio({
    bpm: 110,
    onBeat: function (info) { bips.push(info); }
  });
  /* Pas d'AudioContext dans Node : demarrer() doit renvoyer false (visuel seul). */
  const audible = m.demarrer();
  assert.equal(audible, false);
  assert.equal(m.aDuSon(), false);
  m.arreter();
  /* detruire() ne doit pas lever d'erreur sans contexte. */
  m.detruire();
});

test('métronome audio : intervalle cohérent avec le bpm demandé', () => {
  const m = ur.creerMetronomeAudio({ bpm: 100 });
  assert.equal(m.intervalleMs, 600);
  const m2 = ur.creerMetronomeAudio({ bpm: 120 });
  assert.equal(m2.intervalleMs, 500);
  const parDefaut = ur.creerMetronomeAudio({});
  assert.equal(parDefaut.bpm, 110);
});

test('compteur de compressions : un comptage par temps, fort ou faible', (t, done) => {
  /* Le bpm = rythme des compressions : chaque temps du métronome (bip aigu
     comme bip grave) compte pour une compression. On vérifie d'abord le
     compteur et son libellé, puis le branchement onBeat du métronome. */
  const comptage = ur.createurCompteur();
  assert.equal(comptage.valeur(), 0);
  assert.equal(comptage.incrementer(), 1);
  assert.equal(comptage.incrementer(), 2);
  comptage.reinitialiser();
  assert.equal(comptage.valeur(), 0);

  assert.equal(ur.libelleCompressions(0), 'Aucune compression');
  assert.equal(ur.libelleCompressions(1), '1 compression au compteur');
  assert.equal(ur.libelleCompressions(110), '110 compressions au compteur');

  /* Branchement identique à la vue : le onBeat de creerMetronomeAudio
     incrémente le compteur sans condition (ni fort, ni faible). */
  const bips = [];
  const m = ur.creerMetronomeAudio({
    bpm: 110,
    onBeat: function (info) {
      bips.push(info);
      comptage.incrementer();
    }
  });
  m.demarrer();
  m.arreter();
  m.detruire();
  assert.equal(m.aDuSon(), false); // pas d'AudioContext en Node
  done();
});

test('comptage sur chaque temps via createurMetronome : le bpm donne les compressions/min', (t, done) => {
  /* Comme dans la vue : onTick rappelle onBeat, qui incrémente le compteur
     pour CHAQUE temps (le garde « temps forts uniquement » est supprimé). */
  let maintenant = 0;
  const taches = [];
  const comptage = ur.createurCompteur();
  const bips = [];

  const m = ur.createurMetronome({
    bpm: 110,
    subdivision: 2,
    horloge: () => maintenant,
    planifier: function (fn, delai) {
      const t = { fn: fn, a: maintenant + delai };
      taches.push(t);
      return t;
    },
    annulerPlan: function (t) { t.annule = true; },
    onTick: function (info) {
      bips.push(info);
      comptage.incrementer(); // chaque temps = une compression
    }
  });

  m.demarrer();
  for (let i = 0; i < 20; i++) {
    maintenant = taches[i].a;
    taches[i].fn();
  }
  m.arreter();

  assert.equal(bips.length, 20);
  assert.equal(comptage.valeur(), 20);
  const forts = bips.filter((b) => b.fort).length;
  assert.equal(forts, 10, 'la moitié des bips est aiguë mais toutes comptent');
  assert.equal(ur.libelleCompressions(comptage.valeur()), '20 compressions au compteur');
  done();
});

test('métronome audio : cycles démarrer/arrêter/détruire sans contexte subsistant', () => {
  /* Node n'a pas d'AudioContext : demarrer() retombe en mode visuel seul.
     Plusieurs cycles ne doivent jamais lever d'erreur ni laisser de trace. */
  for (let cycle = 0; cycle < 3; cycle++) {
    const m = ur.creerMetronomeAudio({ bpm: 110 });
    m.demarrer();
    assert.equal(m.aDuSon(), false);
    m.arreter();
    m.detruire();
    assert.equal(m.estActif(), false);
    m.detruire(); // second démontage : sans effet, sans erreur
  }
});

/* ---------- Numéros d'urgence ---------- */

test('validation : la liste France par défaut est acceptée', () => {
  const res = ur.validerNumeros(ur.numerosFrance());
  assert.equal(res.ok, true);
  assert.equal(res.numeros.length, 5);
  const nums = res.numeros.map((n) => n.numero);
  assert.deepEqual(nums, ['112', '15', '17', '18', '114']);
});

test('validation : pays vérifiés — Belgique, Suisse, Québec', () => {
  const be = ur.validerNumeros(ur.numerosBelgique());
  assert.equal(be.ok, true);
  assert.deepEqual(be.numeros.map((n) => n.numero), ['112', '101']);

  const ch = ur.validerNumeros(ur.numerosSuisse());
  assert.equal(ch.ok, true);
  assert.deepEqual(ch.numeros.map((n) => n.numero), ['117', '118', '144', '145']);

  const qc = ur.validerNumeros(ur.numerosQuebec());
  assert.equal(qc.ok, true);
  assert.deepEqual(qc.numeros.map((n) => n.numero), ['911', '811', '1-800-463-5060']);
});

test('validation : numéros acceptés (indicatif, tirets, espaces)', () => {
  assert.equal(ur.validerNumeros([{ label: 'A', numero: '+33 1 45 42 59 59' }]).ok, true);
  assert.equal(ur.validerNumeros([{ label: 'A', numero: '1-800-463-5060' }]).ok, true);
  assert.equal(ur.validerNumeros([{ label: 'A', numero: '01.45.42.59.59' }]).ok, true);
  assert.equal(ur.validerNumeros([{ label: 'A', numero: '112' }]).ok, true);
});

test('validation : entrées refusées avec un message clair', () => {
  const refus = [
    null,
    undefined,
    'liste',
    [],
    [{ label: '', numero: '112' }],
    [{ label: 'A', numero: '' }],
    [{ label: 'A', numero: 'abc' }],
    [{ label: 'A', numero: '1' }],
    [{ label: 'A'.repeat(81), numero: '112' }],
    [{ label: 'A', numero: '112' }, { label: 'B', numero: '112' }],
    Array.from({ length: 9 }, (_, i) => ({ label: 'N' + i, numero: String(100 + i) }))
  ];
  for (const liste of refus) {
    const res = ur.validerNumeros(liste);
    assert.equal(res.ok, false, 'devait être refusé : ' + JSON.stringify(liste));
    assert.ok(res.error && res.error.length > 0);
  }
});

test('telHref : construit les liens tel: avec ou sans indicatif', () => {
  assert.equal(ur.telHref('112'), 'tel:112');
  assert.equal(ur.telHref('+33 1 45 42 59 59'), 'tel:+33145425959');
  assert.equal(ur.telHref('1-800-463-5060'), 'tel:18004635060');
  assert.equal(ur.telHref(''), '');
  assert.equal(ur.telHref(null), '');
  assert.equal(ur.telHref('abc'), '');
});

test('préréglages : quatre pays, ids stables, numéros non vides', () => {
  assert.deepEqual(ur.PRESET_IDS, ['france', 'belgique', 'suisse', 'quebec']);
  for (const id of ur.PRESET_IDS) {
    const preset = ur.PRESETS[id];
    assert.equal(typeof preset.label, 'string');
    const liste = preset.construire();
    assert.ok(liste.length >= 2);
    for (const n of liste) {
      assert.ok(n.label && n.label.length > 0);
      assert.ok(n.numero && /\d/.test(n.numero));
    }
  }
  const defaut = ur.presetDefaut();
  assert.equal(defaut.presetId, 'france');
  assert.equal(defaut.numeros[0].numero, '112');
});

/* ---------- Protocoles ---------- */

test('protocoles : structure complète, ids uniques et français soigné', () => {
  assert.ok(Array.isArray(ur.PROTOCOLES));
  const attends = [
    'arret-cardiaque',
    'hemorragie',
    'etouffement',
    'perte-connaissance',
    'brulure',
    'hypothermie',
    'convulsions',
    'intoxication'
  ];
  const ids = ur.PROTOCOLES.map((p) => p.id);
  assert.deepEqual(ids.slice().sort(), attends.slice().sort());
  assert.equal(new Set(ids).size, ids.length, 'ids en double');

  for (const p of ur.PROTOCOLES) {
    assert.ok(p.titre && p.titre.length > 5, 'titre manquant : ' + p.id);
    assert.ok(p.quand && p.quand.length > 10, '« quand » manquant : ' + p.id);
    assert.ok(Array.isArray(p.etapes) && p.etapes.length >= 4, 'étapes insuffisantes : ' + p.id);
    for (const e of p.etapes) assert.ok(typeof e === 'string' && e.length > 10);
    assert.ok(Array.isArray(p.sources) && p.sources.length >= 1, 'sources manquantes : ' + p.id);
    /* Alerte rouge (danger) présente sur tous les protocoles sensibles. */
    assert.ok(typeof p.danger === 'string' && p.danger.length > 10, 'danger manquant : ' + p.id);
    assert.ok(typeof p.alerte === 'string' && p.alerte.length > 10, 'alerte manquante : ' + p.id);
  }
});

test('protocole d’arrêt cardiaque : alerter, RCP et DAE, 30/2 ou compression seule', () => {
  const p = ur.PROTOCOLES.find((x) => x.id === 'arret-cardiaque');
  const texte = p.etapes.join(' ');
  assert.match(texte, /15/);
  assert.match(texte, /112/);
  assert.match(texte, /DAE|défibrillateur/i);
  assert.match(texte, /110|100 à 120/);
  assert.match(texte, /30 compressions/);
  assert.match(texte, /compression/i);
});

test('protocole brûlure : refroidir à l’eau tempérée au moins 15 minutes', () => {
  const p = ur.PROTOCOLES.find((x) => x.id === 'brulure');
  const texte = p.etapes.join(' ');
  assert.match(texte, /eau tempérée/i);
  assert.match(texte, /15 minutes/);
  /* Interdits explicites : beurre, glace, percer les cloques. */
  assert.match(texte, /Ne percez jamais les cloques/);
  assert.match(texte, /ni beurre/);
});

test('sources : organismes officiels cités, au moins cinq références', () => {
  assert.ok(Array.isArray(ur.SOURCES));
  assert.ok(ur.SOURCES.length >= 5);
  const organismes = ur.SOURCES.map((s) => s.organisme).join(' ');
  assert.match(organismes, /Santé publique France/);
  assert.match(organismes, /Croix-Rouge/);
  for (const s of ur.SOURCES) {
    assert.ok(s.organisme && s.titre);
    /* Pas d'URL inventée : les sources sont des libellés. */
    assert.doesNotMatch(s.titre, /https?:\/\//);
  }
});

/* ---------- Chargement sans DOM ---------- */

test('chargement sans DOM : le script s’exécute, la vue est enregistrée', () => {
  assert.equal(typeof document, 'undefined');
  const Abri = globalThis.Abri;
  assert.ok(Abri);
  const vue = Abri.views.get('urgences');
  assert.ok(vue, 'vue « urgences » absente');
  assert.equal(vue.id, 'urgences');
  assert.equal(vue.label, 'Urgences');
  assert.equal(vue.icon, 'alert');
  assert.equal(vue.group, 'decouvrir');
  assert.equal(vue.order, 20);
  assert.equal(vue.description, 'Gestes qui sauvent, métronome RCP et numéros utiles');
  assert.deepEqual(vue.keywords, ['secours', 'samu', 'rcp', '112', 'premiers secours']);
  assert.equal(typeof vue.mount, 'function');

  assert.equal(typeof Abri.urgences.intervalleCpr, 'function');
  assert.equal(typeof Abri.urgences.validerNumeros, 'function');
  assert.equal(Abri.urgences.PROTOCOLES.length, 8);
});

test('chargement sans DOM : entrées de recherche enregistrées', () => {
  const Abri = globalThis.Abri;
  const nums = Abri.search.get('urgences:numeros');
  assert.ok(nums);
  assert.equal(nums.route, '#/urgences');
  const rcp = Abri.search.get('urgences:rcp');
  assert.ok(rcp);
  assert.equal(rcp.route, '#/urgences');
});
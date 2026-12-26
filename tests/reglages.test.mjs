/* Tests du volet « Réglages & données » (volet 11).
   - logique pure (features/reglages/reglages.js, UMD) importée en CommonJS ;
   - chargement de la vue dans un contexte SANS DOM pour vérifier l'absence
     d'accès DOM au chargement et l'enregistrement de la vue ;
   - aller-retour export/import via Abri.store + validerSauvegarde. */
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

const calc = require('../features/reglages/reglages.js');

/* ------------------------------------------------------------------ */
/* nomFichierSauvegarde                                                */
/* ------------------------------------------------------------------ */

test('nomFichierSauvegarde : format abri-sauvegarde-AAAA-MM-JJ.json', () => {
  assert.equal(calc.nomFichierSauvegarde('2026-12-26T10:00:00'), 'abri-sauvegarde-2026-12-26.json');
  assert.equal(calc.nomFichierSauvegarde(new Date(2026, 0, 5)), 'abri-sauvegarde-2026-01-05.json');
  // Sans date ou date invalide → aujourd'hui, toujours un nom valide.
  const attendu = calc.nomFichierSauvegarde();
  assert.match(attendu, /^abri-sauvegarde-\d{4}-\d{2}-\d{2}\.json$/);
  assert.equal(calc.nomFichierSauvegarde('pas-une-date'), attendu);
  assert.equal(calc.nomFichierSauvegarde(null), attendu);
  // Moins de 10 → pas de zero de padding manuel : padStart gère.
  assert.match(calc.nomFichierSauvegarde(new Date(2026, 8, 9)), /^abri-sauvegarde-2026-09-09\.json$/);
});

/* ------------------------------------------------------------------ */
/* validerSauvegarde                                                   */
/* ------------------------------------------------------------------ */

test('validerSauvegarde : sauvegarde Abri valide', () => {
  const r = calc.validerSauvegarde({
    app: 'abri', version: '0.1.0', exportedAt: '2026-12-26T00:00:00.000Z',
    data: { 'eau.inputs': { a: 1 }, 'plan.foyer': {} }
  });
  assert.equal(r.ok, true);
  assert.equal(r.imported, 2);
});

test('validerSauvegarde : rejets clairs', () => {
  assert.equal(calc.validerSauvegarde(null).ok, false);
  assert.equal(calc.validerSauvegarde(undefined).ok, false);
  assert.equal(calc.validerSauvegarde([]).ok, false);            // tableau
  assert.equal(calc.validerSauvegarde({}).ok, false);
  assert.equal(calc.validerSauvegarde({ app: 'autre', data: {} }).ok, false);
  assert.equal(calc.validerSauvegarde({ app: 'abri' }).ok, false);            // data absent
  assert.equal(calc.validerSauvegarde({ app: 'abri', data: [] }).ok, false);  // data tableau
  assert.equal(calc.validerSauvegarde({ app: 'abri', data: 'x' }).ok, false); // data non objet
  assert.equal(calc.validerSauvegarde({ app: 'abri', data: {} }).ok, false);  // aucune donnée
  assert.equal(calc.validerSauvegarde({ app: 'abri', data: { __probe: 1 } }).ok, false); // clés techniques seules
  // Les messages d'erreur sont des chaînes non vides.
  for (const p of [null, {}, { app: 'x' }, { app: 'abri' }]) {
    const r = calc.validerSauvegarde(p);
    assert.equal(typeof r.erreur, 'string');
    assert.ok(r.erreur.length > 5);
  }
});

test('validerSauvegarde : clés vides ignorées dans le compte', () => {
  const r = calc.validerSauvegarde({ app: 'abri', data: { '': 1, 'eau.inputs': {} } });
  assert.equal(r.ok, true);
  assert.equal(r.imported, 1);
});

/* ------------------------------------------------------------------ */
/* formaterOctets / messageMiseAJour                                   */
/* ------------------------------------------------------------------ */

test('formaterOctets : o, Ko, Mo et valeurs invalides', () => {
  assert.equal(calc.formaterOctets(0), '0 o');
  assert.equal(calc.formaterOctets(512), '512 o');
  assert.equal(calc.formaterOctets(1024), '1,0 Ko');
  assert.equal(calc.formaterOctets(1536), '1,5 Ko');
  assert.equal(calc.formaterOctets(1024 * 1024), '1,0 Mo');
  assert.equal(calc.formaterOctets(-5), '—');
  assert.equal(calc.formaterOctets('abc'), '—');
  assert.equal(calc.formaterOctets(null), '0 o'); // null → 0, pas une erreur
});

test('messageMiseAJour : les trois états connus', () => {
  assert.match(calc.messageMiseAJour('checked'), /Vérification/);
  assert.match(calc.messageMiseAJour('unsupported'), /indisponible/i);
  assert.match(calc.messageMiseAJour('error'), /échoué/);
  assert.equal(typeof calc.messageMiseAJour('inconnu'), 'string');
});

/* ------------------------------------------------------------------ */
/* Export/import via Abri.store (contexte sans DOM)                    */
/* ------------------------------------------------------------------ */

test('aller-retour export/import : sauvegarde valide puis importAll', () => {
  const sandbox = {
    console: { log() {}, info() {}, debug() {}, warn() {}, error() {} },
    URL, TextEncoder, TextDecoder,
    setTimeout, clearTimeout, setInterval, clearInterval
  };
  vm.createContext(sandbox);
  for (const rel of ['js/core.js', 'js/ui.js', 'features/reglages/reglages.js']) {
    vm.runInContext(read(rel), sandbox, { filename: rel });
  }
  const Abri = vm.runInContext('Abri', sandbox);
  assert.ok(Abri);

  // Données de départ → export → validation → import.
  Abri.store.set('eau.inputs', { volume: 10 });
  Abri.store.set('plan.foyer', { membres: [] });
  const sauvegarde = Abri.store.exportAll();
  assert.equal(sauvegarde.app, 'abri');
  const verif = calc.validerSauvegarde(sauvegarde);
  assert.equal(verif.ok, true);
  assert.equal(verif.imported, 2);

  Abri.store.clearAll();
  assert.equal(Abri.store.info().keys, 0);
  const res = Abri.store.importAll(sauvegarde);
  assert.equal(res.imported, 2);
  // Objets créés dans le bac à sable vm : comparaison par sérialisation.
  assert.equal(JSON.stringify(Abri.store.get('eau.inputs')), JSON.stringify({ volume: 10 }));
  assert.equal(JSON.stringify(Abri.store.get('plan.foyer')), JSON.stringify({ membres: [] }));
});

/* ------------------------------------------------------------------ */
/* Chargement sans DOM et métadonnées de la vue                        */
/* ------------------------------------------------------------------ */

test('la vue se charge sans DOM et déclare les métadonnées du § 6.11', () => {
  const sandbox = {
    console: { log() {}, info() {}, debug() {}, warn() {}, error() {} },
    URL, TextEncoder, TextDecoder,
    setTimeout, clearTimeout, setInterval, clearInterval
  };
  vm.createContext(sandbox);
  const errors = [];
  for (const rel of ['js/core.js', 'js/ui.js', 'features/reglages/reglages.js']) {
    try { vm.runInContext(read(rel), sandbox, { filename: rel }); }
    catch (e) { errors.push(rel + ' : ' + e.message); }
  }
  assert.deepEqual(errors, [], 'aucune erreur au chargement');

  const Abri = vm.runInContext('Abri', sandbox);
  assert.ok(Abri, 'Abri doit être défini');

  const vue = Abri.views.get('reglages');
  assert.ok(vue, 'la vue reglages doit être enregistrée');
  assert.equal(vue.label, 'Réglages & données');
  assert.equal(vue.icon, 'settings');
  assert.equal(vue.group, 'app');
  assert.equal(vue.order, 90);
  assert.equal(vue.description, 'Thème, sauvegarde et restauration, état hors-ligne');
  assert.equal(vue.keywords.join(','), 'sauvegarde,export,thème,hors-ligne,installer');
  assert.equal(typeof vue.mount, 'function');

  // Logique pure exposée sur Abri aussi.
  assert.ok(Abri.reglagesCalc && typeof Abri.reglagesCalc.validerSauvegarde === 'function');

  // Entrée de recherche propre au volet, préfixée « reglages: ».
  const ids = Abri.search.all().map((e) => e.id);
  assert.ok(ids.includes('reglages:sauvegarde'));
});

test('reglages.js se charge même sans Abri défini (pas d’effet de bord)', () => {
  const sandbox = {
    console: { log() {}, info() {}, debug() {}, warn() {}, error() {} },
    URL, TextEncoder, TextDecoder,
    setTimeout, clearTimeout, setInterval, clearInterval
  };
  vm.createContext(sandbox);
  // Pas de core.js : root.Abri est absent.
  vm.runInContext(read('features/reglages/reglages.js'), sandbox, { filename: 'reglages.js' });
  assert.equal(vm.runInContext('typeof Abri', sandbox), 'undefined');
});

/* ------------------------------------------------------------------ */
/* Non-régression : remise à zéro de l’input après import (this ≠ input) */
/* ------------------------------------------------------------------ */

test('import : la remise à vide vise champFichier, jamais « this » dans les handlers FileReader', () => {
  const src = read('features/reglages/reglages.js');
  // Dans lecteur.onload / lecteur.onerror, « this » désigne le FileReader,
  // pas l’input : la remise à zéro doit référencer la constante champFichier.
  const readerBlock = src.slice(src.indexOf('lecteur.onload'), src.indexOf('lecteur.readAsText'));
  assert.ok(readerBlock.includes('champFichier'), 'bloc FileReader trouvé');
  assert.equal((readerBlock.match(/champFichier\.value = '';/g) || []).length, 4,
    'les 4 remise à zéro (JSON invalide, validation KO, après confirm, onerror)');
  assert.ok(!readerBlock.includes('this.value'),
    'aucun « this.value » dans les handlers FileReader (ciblerait le FileReader)');
});
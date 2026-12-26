import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Abri = require('../js/core.js');
globalThis.Abri = Abri;
require('../features/guides/data-vital.js');

const CATEGORIES = [
  { id: 'eau', title: 'Eau', icon: 'drop', order: 10 },
  { id: 'nourriture', title: 'Nourriture', icon: 'leaf', order: 20 },
  { id: 'feu', title: 'Feu & énergie', icon: 'flame', order: 30 },
  { id: 'abri', title: 'Abri & chaleur', icon: 'home', order: 40 },
  { id: 'hygiene', title: 'Hygiène & santé', icon: 'heart', order: 50 }
];

const SHEETS = [
  'purifier-eau', 'stocker-eau', 'trouver-eau',
  'conserver-aliments', 'reserves-alimentaires', 'cuisiner-sans-energie',
  'faire-du-feu', 'economiser-energie',
  'se-proteger-du-froid', 'se-rafraichir', 'abri-urgence',
  'hygiene-sans-eau-courante', 'trousse-de-secours', 'sante-mentale-entraide'
];

const BY_CATEGORY = {
  eau: ['purifier-eau', 'stocker-eau', 'trouver-eau'],
  nourriture: ['conserver-aliments', 'reserves-alimentaires', 'cuisiner-sans-energie'],
  feu: ['faire-du-feu', 'economiser-energie'],
  abri: ['se-proteger-du-froid', 'se-rafraichir', 'abri-urgence'],
  hygiene: ['hygiene-sans-eau-courante', 'trousse-de-secours', 'sante-mentale-entraide']
};

function allText() {
  const chunks = [];
  const walk = (value) => {
    if (typeof value === 'string') chunks.push(value);
    else if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === 'object') Object.values(value).forEach(walk);
  };
  Abri.guides.categories().forEach(walk);
  Abri.guides.sheets().forEach(walk);
  return chunks.join('\n');
}

test('le fichier de données se charge sans DOM', () => {
  assert.equal(typeof document, 'undefined');
  assert.equal(typeof window, 'undefined');
  const source = readFileSync(fileURLToPath(new URL('../features/guides/data-vital.js', import.meta.url)), 'utf8');
  assert.doesNotMatch(source, /\b(document|window|fetch|XMLHttpRequest)\b/);
  assert.doesNotMatch(source, /https?:\/\//);
});

test('les cinq catégories attendues sont enregistrées avec icône et ordre', () => {
  const cats = Abri.guides.categories();
  assert.deepEqual(cats.map((c) => c.id), CATEGORIES.map((c) => c.id));
  for (const expected of CATEGORIES) {
    const cat = Abri.guides.getCategory(expected.id);
    assert.ok(cat, `catégorie ${expected.id} absente`);
    assert.equal(cat.title, expected.title);
    assert.equal(cat.icon, expected.icon);
    assert.equal(cat.order, expected.order);
    assert.equal(typeof cat.blurb, 'string');
    assert.ok(cat.blurb.length >= 15, `blurb trop court pour ${expected.id}`);
  }
});

test('les quatorze fiches attendues sont présentes, à leur place', () => {
  const sheets = Abri.guides.sheets();
  assert.equal(sheets.length, 14);
  assert.deepEqual(sheets.map((s) => s.id).sort(), SHEETS.slice().sort());
  for (const [catId, ids] of Object.entries(BY_CATEGORY)) {
    assert.deepEqual(
      Abri.guides.sheetsByCategory(catId).map((s) => s.id).sort(),
      ids.slice().sort(),
      `fiches de la catégorie ${catId}`
    );
  }
});

test('chaque fiche respecte le contrat de contenu et de sécurité', () => {
  const catIds = new Set(Abri.guides.categories().map((c) => c.id));
  const sheetIds = new Set(Abri.guides.sheets().map((s) => s.id));

  for (const sheet of Abri.guides.sheets()) {
    const label = `fiche ${sheet.id}`;
    assert.ok(catIds.has(sheet.category), `${label} : catégorie inconnue`);
    assert.equal(typeof sheet.title, 'string');
    assert.ok(sheet.title.length >= 6, `${label} : titre trop court`);
    assert.equal(typeof sheet.summary, 'string');
    assert.ok(sheet.summary.length >= 40, `${label} : résumé trop court`);
    assert.ok(['essentiel', 'utile'].includes(sheet.level), `${label} : niveau invalide`);
    assert.ok(Number.isInteger(sheet.minutes), `${label} : minutes non entières`);
    assert.ok(sheet.minutes >= 4 && sheet.minutes <= 8, `${label} : minutes hors de 4 à 8`);
    assert.ok(Array.isArray(sheet.keywords) && sheet.keywords.length >= 3, `${label} : mots-clés manquants`);
    assert.equal(new Set(sheet.keywords).size, sheet.keywords.length, `${label} : mots-clés en double`);
    sheet.keywords.forEach((k) => assert.ok(typeof k === 'string' && k.trim().length > 0));

    assert.ok(Array.isArray(sheet.keyPoints), `${label} : points clés absents`);
    assert.ok(sheet.keyPoints.length >= 3 && sheet.keyPoints.length <= 5, `${label} : 3 à 5 points clés attendus`);
    for (const point of sheet.keyPoints) {
      assert.ok(typeof point === 'string' && point.length >= 30, `${label} : point clé trop court`);
      assert.match(point, /[.!?»]$/, `${label} : point clé sans ponctuation finale`);
    }

    assert.ok(Array.isArray(sheet.sections), `${label} : sections absentes`);
    assert.ok(sheet.sections.length >= 2 && sheet.sections.length <= 5, `${label} : 2 à 5 sections attendues`);
    for (const [index, section] of sheet.sections.entries()) {
      const where = `${label} section ${index + 1}`;
      assert.equal(typeof section, 'object');
      assert.ok(typeof section.heading === 'string' && section.heading.trim().length > 2, `${where} : titre absent`);
      const hasContent = Boolean(
        (typeof section.text === 'string' && section.text.trim().length > 20) ||
        (Array.isArray(section.bullets) && section.bullets.length > 0) ||
        (Array.isArray(section.steps) && section.steps.length > 0) ||
        (section.table && Array.isArray(section.table.rows) && section.table.rows.length > 0) ||
        (section.callout && section.callout.text)
      );
      assert.ok(hasContent, `${where} : contenu absent`);
      if (section.bullets) {
        assert.ok(Array.isArray(section.bullets));
        section.bullets.forEach((b) => assert.ok(typeof b === 'string' && b.trim().length > 10, `${where} : puce invalide`));
      }
      if (section.steps) {
        assert.ok(Array.isArray(section.steps) && section.steps.length >= 2, `${where} : étapes attendues`);
        section.steps.forEach((st) => {
          assert.ok(typeof st === 'object' && st !== null, `${where} : étape invalide`);
          assert.ok(typeof st.title === 'string' && st.title.trim().length > 0, `${where} : étape sans titre`);
          assert.ok(typeof st.text === 'string' && st.text.trim().length > 5, `${where} : étape sans texte`);
        });
      }
      if (section.table) {
        assert.ok(Array.isArray(section.table.head) && section.table.head.length >= 2, `${where} : en-têtes de tableau`);
        assert.ok(Array.isArray(section.table.rows) && section.table.rows.length >= 1, `${where} : lignes de tableau`);
        section.table.rows.forEach((row) => {
          assert.ok(Array.isArray(row), `${where} : ligne de tableau invalide`);
          assert.equal(row.length, section.table.head.length, `${where} : ligne de tableau incomplète`);
        });
      }
      if (section.callout) {
        assert.ok(['info', 'warn', 'danger', 'ok'].includes(section.callout.tone), `${where} : ton de callout invalide`);
        assert.ok(typeof section.callout.text === 'string' && section.callout.text.length > 10, `${where} : callout sans texte`);
      }
    }

    assert.ok(Array.isArray(sheet.warnings) && sheet.warnings.length >= 1, `${label} : avertissements absents`);
    sheet.warnings.forEach((w) => assert.ok(typeof w === 'string' && w.trim().length > 20, `${label} : avertissement trop court`));

    assert.ok(Array.isArray(sheet.sources) && sheet.sources.length >= 1 && sheet.sources.length <= 3, `${label} : 1 à 3 sources attendues`);
    sheet.sources.forEach((s) => {
      assert.ok(typeof s === 'string' && s.includes('—'), `${label} : source sans organisme`);
      assert.doesNotMatch(s, /https?:\/\//, `${label} : une source ne doit pas contenir d’URL`);
    });

    assert.ok(Array.isArray(sheet.related) && sheet.related.length >= 1, `${label} : fiches liées absentes`);
    for (const rel of sheet.related) {
      assert.ok(sheetIds.has(rel), `${label} : fiche liée inconnue « ${rel} »`);
    }
  }
});

test('le contenu est cohérent : vouvoiement, typographie et absence d’URL', () => {
  const text = allText();
  assert.doesNotMatch(text, /https?:\/\//);
  // Bas de casse uniquement, borné par des lettres (les accents ne sont pas des « word characters »)
  assert.doesNotMatch(text, /(?:^|[^a-zàâäéèêëîïôöùûüç])(tu|ton|ta|tes|toi)(?![a-zàâäéèêëîïôöùûüç])/i, 'le vouvoiement est attendu partout');
  assert.ok(text.includes('vous'), 'les textes doivent s’adresser au lecteur avec « vous »');
  // Apostrophes courbes dans les textes visibles
  const visible = [Abri.guides.categories(), Abri.guides.sheets()];
  const stringValues = [];
  const collect = (v) => {
    if (typeof v === 'string') stringValues.push(v);
    else if (Array.isArray(v)) v.forEach(collect);
    else if (v && typeof v === 'object') Object.values(v).forEach(collect);
  };
  collect(visible);
  assert.ok(stringValues.every((s) => !s.includes("'")), 'les apostrophes des textes doivent être courbes (’)');
});

test('la fiche Purifier l’eau couvre les méthodes et fournit un tableau d’efficacité', () => {
  const sheet = Abri.guides.getSheet('purifier-eau');
  assert.ok(sheet);
  assert.equal(sheet.category, 'eau');
  assert.equal(sheet.level, 'essentiel');
  const text = JSON.stringify(sheet).toLowerCase();
  for (const word of ['bouillir', 'javel', 'filtre', 'uv', 'distillation', 'chlore actif', '2 000 m']) {
    assert.ok(text.includes(word), `mot attendu dans purifier-eau : ${word}`);
  }
  const table = sheet.sections.find((s) => s.table);
  assert.ok(table, 'tableau d’efficacité absent');
  assert.ok(table.table.rows.length >= 5);
  assert.match(table.table.head.join(' '), /Efficacité/i);
});

test('les thèmes sensibles sont traités avec les avertissements requis', () => {
  const checks = {
    'conserver-aliments': /botulisme/i,
    'cuisiner-sans-energie': /monoxyde de carbone/i,
    'se-proteger-du-froid': /hypothermie/i,
    'se-rafraichir': /coup de chaleur/i
  };
  for (const [id, pattern] of Object.entries(checks)) {
    const sheet = Abri.guides.getSheet(id);
    assert.match(JSON.stringify(sheet), pattern, `warning attendu dans ${id}`);
    assert.match(sheet.warnings.join(' ').toLowerCase(), /(appel|secours|avis|remplac)/, `${id} : avertissement de recours aux secours/avis`);
  }
  for (const sheet of Abri.guides.sheets()) {
    assert.match(
      JSON.stringify(sheet).toLowerCase(),
      /(ne remplace|ne remplacent)/,
      `fiche ${sheet.id} : mention « ne remplace pas » attendue`
    );
  }
});

test('l’index de recherche global retrouve des fiches clés', () => {
  assert.ok(Abri.search.query('javel').some((e) => e.route === '#/fiches/purifier-eau'));
  assert.ok(Abri.search.query('couverture de survie').some((e) => e.route.startsWith('#/fiches/')));
  assert.ok(Abri.search.query('3114').some((e) => e.route === '#/fiches/sante-mentale-entraide'));
});

test('le lien vers Premiers gestes est conditionnel à la présence de la fiche du volet 2', () => {
  const citing = ['se-proteger-du-froid', 'se-rafraichir', 'trousse-de-secours', 'sante-mentale-entraide'];
  for (const id of citing) {
    const sheet = Abri.guides.getSheet(id);
    assert.ok(!sheet.related.includes('premiers-gestes'), `${id} ne doit pas afficher de lien mort`);
  }
  assert.equal(Abri.guides.registerSheet({
    id: 'premiers-gestes',
    category: 'eau',
    title: 'Premiers gestes d’urgence',
    summary: 'Alerter, protéger et transmettre aux secours.',
    sections: [{ heading: 'Alerter', text: 'Appelez le 15 ou le 112.' }]
  }), true);
  for (const id of citing) {
    const sheet = Abri.guides.getSheet(id);
    assert.ok(sheet.related.includes('premiers-gestes'), `${id} doit renvoyer vers premiers-gestes une fois la fiche présente`);
  }
});

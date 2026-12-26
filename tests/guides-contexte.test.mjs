import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const CATEGORIES = [
  { id: 'catastrophes', icon: 'alert', order: 60 },
  { id: 'communication', icon: 'radio', order: 70 },
  { id: 'societe', icon: 'users', order: 80 }
];

const SHEET_IDS = [
  'premiers-gestes',
  'seisme',
  'inondation',
  'tempete-vent',
  'incendie',
  'risque-nucleaire',
  'grand-froid-canicule',
  'communication-sans-reseau',
  'eau-du-robinet-non-potable',
  'papiers-argent-et-entraide'
];

const VITAL_IDS = [
  'purifier-eau',
  'stocker-eau',
  'trouver-eau',
  'trousse-de-secours',
  'se-proteger-du-froid',
  'se-rafraichir',
  'abri-urgence',
  'conserver-aliments',
  'cuisiner-sans-energie',
  'hygiene-sans-eau-courante'
];

/** Charge le noyau puis les données dans un contexte sans DOM, comme un navigateur. */
function loadContexte({ seedVital = false } = {}) {
  const warnings = [];
  const errors = [];
  const sandbox = {
    console: {
      log() {},
      info() {},
      debug() {},
      warn: (...args) => warnings.push(args.map(String).join(' ')),
      error: (...args) => errors.push(args.map(String).join(' '))
    },
    setTimeout,
    clearTimeout
  };
  vm.createContext(sandbox);
  vm.runInContext(read('js/core.js'), sandbox, { filename: 'js/core.js' });
  const Abri = vm.runInContext('Abri', sandbox);

  if (seedVital) {
    Abri.guides.registerCategory({
      id: 'vital-test',
      title: 'Éléments vitaux (simulation)',
      icon: 'drop',
      blurb: 'Fiches du volet 1 simulées pour vérifier les liens.',
      order: 10
    });
    for (const id of VITAL_IDS) {
      Abri.guides.registerSheet({
        id,
        category: 'vital-test',
        title: id,
        summary: 'Fiche de test simulant le volet éléments vitaux.',
        sections: [{ heading: 'Test', text: 'Contenu de test.' }]
      });
    }
  }

  vm.runInContext(read('features/guides/data-contexte.js'), sandbox, {
    filename: 'features/guides/data-contexte.js'
  });
  return { Abri, warnings, errors };
}

function collectStrings(value, out = []) {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => collectStrings(v, out));
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (k === 'id' || k === 'category' || k === 'level' || k === 'icon' || k === 'tone') continue;
      collectStrings(v, out);
    }
  }
  return out;
}

function sheetBody(sheet) {
  return JSON.stringify({
    summary: sheet.summary,
    keyPoints: sheet.keyPoints,
    sections: sheet.sections,
    warnings: sheet.warnings,
    sources: sheet.sources
  });
}

test('les catégories sont enregistrées avec les métadonnées imposées', () => {
  const { Abri, warnings, errors } = loadContexte();
  assert.deepEqual(errors, []);
  assert.deepEqual(warnings, []);
  const cats = Abri.guides.categories();
  assert.equal(cats.length, 3);
  assert.deepEqual(Array.from(cats, (c) => c.id), CATEGORIES.map((c) => c.id));
  assert.deepEqual(Array.from(cats, (c) => c.icon), CATEGORIES.map((c) => c.icon));
  assert.deepEqual(Array.from(cats, (c) => c.order), CATEGORIES.map((c) => c.order));
  assert.equal(cats[0].title, 'Catastrophes');
  assert.equal(cats[1].title, 'Communication & signaux');
  assert.equal(cats[2].title, 'Vie quotidienne sans réseau');
  for (const cat of cats) {
    assert.ok(cat.blurb.length >= 20, `blurb de ${cat.id} trop court`);
  }
});

test('les 10 fiches attendues sont présentes avec un id unique et une catégorie valide', () => {
  const { Abri, warnings } = loadContexte();
  assert.deepEqual(warnings, []);
  const sheets = Abri.guides.sheets();
  assert.equal(sheets.length, 10);
  assert.deepEqual(Array.from(sheets, (s) => s.id).sort(), [...SHEET_IDS].sort());
  assert.equal(new Set(Array.from(sheets, (s) => s.id)).size, 10);
  const catIds = new Set(Abri.guides.categories().map((c) => c.id));
  for (const sheet of sheets) {
    assert.ok(catIds.has(sheet.category), `${sheet.id} : catégorie inconnue`);
    assert.ok(sheet.title.length >= 5, `${sheet.id} : titre manquant`);
    assert.ok(sheet.summary.length >= 30, `${sheet.id} : résumé trop court`);
    assert.ok(['essentiel', 'utile'].includes(sheet.level), `${sheet.id} : niveau invalide`);
    assert.ok(Number.isInteger(sheet.minutes) && sheet.minutes >= 4 && sheet.minutes <= 8, `${sheet.id} : minutes hors 4–8`);
    assert.ok(Array.isArray(sheet.keywords) && sheet.keywords.length >= 3, `${sheet.id} : mots-clés manquants`);
    assert.ok(Array.isArray(sheet.keyPoints) && sheet.keyPoints.length >= 3 && sheet.keyPoints.length <= 5,
      `${sheet.id} : 3 à 5 points clés attendus`);
    for (const point of sheet.keyPoints) assert.ok(point.length >= 20, `${sheet.id} : point clé trop court`);
    assert.ok(Array.isArray(sheet.sections) && sheet.sections.length >= 2 && sheet.sections.length <= 5,
      `${sheet.id} : 2 à 5 sections attendues`);
    assert.ok(Array.isArray(sheet.warnings) && sheet.warnings.length >= 1, `${sheet.id} : avertissement manquant`);
    for (const w of sheet.warnings) assert.ok(w.length >= 25, `${sheet.id} : avertissement trop court`);
    assert.ok(Array.isArray(sheet.sources) && sheet.sources.length >= 1 && sheet.sources.length <= 3,
      `${sheet.id} : 1 à 3 sources attendues`);
    for (const source of sheet.sources) {
      assert.match(source, /—/, `${sheet.id} : source au format « Organisme — Titre »`);
      assert.ok(source.length >= 15, `${sheet.id} : source trop courte`);
    }
  }
});

test('chaque section est structurée, non vide et cohérente', () => {
  const { Abri } = loadContexte();
  const validTones = new Set(['info', 'warn', 'danger', 'ok']);
  for (const sheet of Abri.guides.sheets()) {
    sheet.sections.forEach((section, index) => {
      const where = `${sheet.id} section ${index + 1}`;
      assert.ok(section && typeof section === 'object', `${where} : objet attendu`);
      assert.ok(typeof section.heading === 'string' && section.heading.length >= 4, `${where} : titre manquant`);
      const hasContent =
        (typeof section.text === 'string' && section.text.length >= 40) ||
        (Array.isArray(section.bullets) && section.bullets.length > 0) ||
        (Array.isArray(section.steps) && section.steps.length > 0) ||
        (section.table && Array.isArray(section.table.rows) && section.table.rows.length > 0);
      assert.ok(hasContent, `${where} : contenu manquant`);
      if (section.text != null) {
        assert.equal(typeof section.text, 'string', `${where} : texte invalide`);
        assert.ok(section.text.length >= 40, `${where} : paragraphe trop court`);
      }
      if (section.bullets != null) {
        assert.ok(Array.isArray(section.bullets) && section.bullets.length >= 2, `${where} : puces attendues`);
        section.bullets.forEach((b, i) => assert.ok(typeof b === 'string' && b.length >= 20, `${where} puce ${i + 1}`));
      }
      if (section.steps != null) {
        assert.ok(Array.isArray(section.steps) && section.steps.length >= 2, `${where} : étapes attendues`);
        section.steps.forEach((st, i) => {
          assert.ok(st && typeof st.title === 'string' && st.title.length >= 3, `${where} étape ${i + 1} : titre`);
          assert.ok(typeof st.text === 'string' && st.text.length >= 20, `${where} étape ${i + 1} : texte`);
        });
      }
      if (section.callout != null) {
        assert.ok(validTones.has(section.callout.tone), `${where} : tonalité de callout inconnue`);
        assert.ok(typeof section.callout.title === 'string' && section.callout.title.length >= 3, `${where} : callout sans titre`);
        assert.ok(typeof section.callout.text === 'string' && section.callout.text.length >= 30, `${where} : callout sans texte`);
      }
      if (section.table != null) {
        assert.ok(Array.isArray(section.table.head) && section.table.head.length >= 2, `${where} : en-tête de tableau`);
        assert.ok(Array.isArray(section.table.rows) && section.table.rows.length >= 2, `${where} : lignes de tableau`);
        for (const row of section.table.rows) {
          assert.equal(row.length, section.table.head.length, `${where} : ligne de tableau incomplète`);
        }
      }
    });
  }
});

test('le contenu est en français soigné, sans URL et sans apostrophe droite', () => {
  const { Abri } = loadContexte();
  for (const sheet of Abri.guides.sheets()) {
    const strings = collectStrings({
      title: sheet.title,
      summary: sheet.summary,
      keyPoints: sheet.keyPoints,
      sections: sheet.sections,
      warnings: sheet.warnings,
      sources: sheet.sources,
      keywords: sheet.keywords
    });
    for (const str of strings) {
      assert.ok(!/https?:\/\//i.test(str), `${sheet.id} : URL interdite dans « ${str.slice(0, 60)} »`);
      assert.ok(!/\bwww\./i.test(str), `${sheet.id} : URL interdite dans « ${str.slice(0, 60)} »`);
      assert.ok(!str.includes('"') && !str.includes(String.fromCharCode(39)),
        `${sheet.id} : guillemet droit ou apostrophe droite dans « ${str.slice(0, 60)} »`);
      const tutoiement = /(?:^|[\s(«“])(tu|te|ton|ta|tes|toi)(?=[\s,.;:!?)»”]|$)/iu;
      assert.ok(!tutoiement.test(str), `${sheet.id} : tutoiement détecté dans « ${str.slice(0, 80)} »`);
    }
  }
});

test('les liens « related » ne citent que des fiches existantes et jamais la fiche elle-même', () => {
  const { Abri, warnings } = loadContexte();
  assert.deepEqual(warnings, []);
  const sheets = Abri.guides.sheets();
  const ids = new Set(sheets.map((s) => s.id));
  for (const sheet of sheets) {
    assert.ok(Array.isArray(sheet.related) && sheet.related.length >= 1, `${sheet.id} : fiche liée attendue`);
    for (const rel of sheet.related) {
      assert.ok(ids.has(rel), `${sheet.id} : fiche liée introuvable « ${rel} »`);
      assert.notEqual(rel, sheet.id, `${sheet.id} : auto-référence interdite`);
    }
  }
  assert.ok(Array.from(Abri.guides.getSheet('premiers-gestes').related).includes('seisme'));
  assert.ok(Array.from(Abri.guides.getSheet('eau-du-robinet-non-potable').related).includes('inondation'));
});

test('les renvois vers les fiches vitales sont conservés quand data-vital est chargé avant', () => {
  const { Abri, warnings, errors } = loadContexte({ seedVital: true });
  assert.deepEqual(warnings, []);
  assert.deepEqual(errors, []);
  const byId = Object.fromEntries(Abri.guides.sheets().map((s) => [s.id, s]));
  const expectRelated = {
    'premiers-gestes': ['trousse-de-secours'],
    seisme: ['abri-urgence'],
    inondation: ['purifier-eau'],
    'tempete-vent': ['abri-urgence'],
    incendie: ['cuisiner-sans-energie'],
    'risque-nucleaire': ['trousse-de-secours'],
    'grand-froid-canicule': ['se-proteger-du-froid', 'se-rafraichir'],
    'communication-sans-reseau': ['abri-urgence'],
    'eau-du-robinet-non-potable': ['purifier-eau', 'stocker-eau'],
    'papiers-argent-et-entraide': ['trousse-de-secours', 'abri-urgence']
  };
  for (const [id, expected] of Object.entries(expectRelated)) {
    for (const rel of expected) {
      assert.ok(byId[id].related.includes(rel), `${id} : renvoi attendu vers ${rel}`);
    }
  }
  const allIds = new Set(Array.from(Abri.guides.sheets(), (s) => s.id));
  for (const sheet of Abri.guides.sheets()) {
    if (!SHEET_IDS.includes(sheet.id)) continue;
    assert.ok(Array.isArray(sheet.related), `${sheet.id} : related manquant`);
    for (const rel of sheet.related) {
      assert.ok(allIds.has(rel), `${sheet.id} : lien mort ${rel}`);
      assert.notEqual(rel, sheet.id);
    }
  }
});

test('les consignes sensibles de sécurité sont présentes', () => {
  const { Abri } = loadContexte();
  const byId = Object.fromEntries(Abri.guides.sheets().map((s) => [s.id, s]));

  const gestes = sheetBody(byId['premiers-gestes']);
  assert.match(gestes, /#\/urgences/);
  assert.match(gestes, /formation/i);
  assert.ok(!/30 compressions|2 insufflations|bouche-à-bouche/i.test(gestes),
    'premiers-gestes ne doit pas détailler la réanimation');

  const nucleaire = sheetBody(byId['risque-nucleaire']);
  assert.match(nucleaire, /iode/i);
  assert.match(nucleaire, /uniquement sur ordre des autorités/i);
  const nucWarn = byId['risque-nucleaire'].warnings.join(' ');
  assert.match(nucWarn, /jamais.*iode|iode.*jamais/i);
  assert.match(nucWarn, /autorités/i);
  assert.match(nucleaire, /Ne prenez pas.*iode|jamais.*iode/i);
  assert.match(nucleaire, /confinement/i);

  const eau = sheetBody(byId['eau-du-robinet-non-potable']);
  assert.match(eau, /ne buvez pas|ne buvez jamais/i);
  assert.match(eau, /javel/i);
  assert.match(byId['eau-du-robinet-non-potable'].warnings.join(' '), /ne buvez jamais/i);

  const incendie = sheetBody(byId.incendie);
  assert.match(incendie, /extincteur/i);
  assert.match(incendie, /ascenseur/i);
  assert.match(incendie, /fumée/i);

  const inondation = sheetBody(byId.inondation);
  assert.match(inondation, /route inondée|sous-sol/i);
  assert.match(inondation, /eau du robinet/i);

  const froid = sheetBody(byId['grand-froid-canicule']);
  assert.match(froid, /monoxyde de carbone/i);
  assert.match(froid, /coup de chaleur/i);
  assert.match(froid, /hypothermie/i);
});

test('les fiches sont indexées dans la recherche globale avec leur route', () => {
  const { Abri } = loadContexte();
  for (const id of SHEET_IDS) {
    assert.equal(Abri.guides.getSheet(id).id, id);
    assert.equal(Abri.search.get('sheet:' + id).route, '#/fiches/' + id);
  }
  assert.ok(Abri.search.query('inondation').some((r) => r.route === '#/fiches/inondation'));
  assert.ok(Abri.search.query('iode').some((r) => r.route === '#/fiches/risque-nucleaire'));
  assert.ok(Abri.search.query('canicule').some((r) => r.route === '#/fiches/grand-froid-canicule'));
  assert.ok(Abri.search.query('point de rassemblement').some((r) => r.route === '#/fiches/communication-sans-reseau'));
  assert.ok(Abri.search.query('eau du robinet').some((r) => r.route === '#/fiches/eau-du-robinet-non-potable'));
});

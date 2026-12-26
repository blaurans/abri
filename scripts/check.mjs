#!/usr/bin/env node
/* ==========================================================================
   Abri — vérification d'intégration.
   - références de index.html présentes sur disque ;
   - chargement de tous les scripts dans un contexte isolé (comme un navigateur) ;
   - fiches : catégories connues, liens « related » résolus, champs clés ;
   - vues attendues présentes ;
   - sw.js à jour.
   Sans --final : les manques liés aux volets pas encore fusionnés sont des
   avertissements. Avec --final : tout manque est une erreur.
   ========================================================================== */
import vm from 'node:vm';
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildSw } from './build-sw.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REQUIRED_VIEWS = ['accueil', 'fiches', 'urgences', 'eau', 'rations', 'energie', 'plan', 'stock', 'radio', 'reglages'];

export async function check({ root = ROOT, final = false } = {}) {
  const rootAbs = path.resolve(root);
  const errors = [];
  const warnings = [];
  const note = (msg) => (final ? errors : warnings).push(msg);

  /* 1. Références de index.html */
  const html = await readFile(path.join(rootAbs, 'index.html'), 'utf8');
  for (const m of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
    const ref = m[1];
    if (/^(https?:|data:|mailto:|blob:)/.test(ref)) {
      errors.push(`index.html référence une ressource externe interdite : ${ref}`);
      continue;
    }
    try { await access(path.join(rootAbs, ref)); }
    catch (e) { errors.push(`index.html référence un fichier absent : ${ref}`); }
  }

  /* 2. Chargement des scripts dans un bac à sable type navigateur */
  const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]).filter((s) => !/^https?:/.test(s));
  const sandbox = {
    console: {
      log: () => {},
      info: () => {},
      debug: () => {},
      warn: (...args) => warnings.push('avertissement au chargement : ' + args.map(String).join(' ')),
      error: (...args) => errors.push('erreur console au chargement : ' + args.map(String).join(' '))
    },
    URL,
    TextEncoder,
    TextDecoder,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval
  };
  vm.createContext(sandbox);
  for (const rel of scripts) {
    let code;
    try { code = await readFile(path.join(rootAbs, rel), 'utf8'); }
    catch (e) { errors.push(`script introuvable : ${rel}`); continue; }
    try { vm.runInContext(code, sandbox, { filename: rel }); }
    catch (e) { errors.push(`échec au chargement de ${rel} : ${e.message}`); }
  }

  const Abri = sandbox.Abri;
  const counts = { sheets: 0, categories: 0, views: 0, tests: 0 };
  if (!Abri) {
    errors.push('Abri n’est pas défini après le chargement des scripts');
  } else {
    const views = Abri.views.all();
    counts.views = views.length;
    for (const id of REQUIRED_VIEWS) {
      if (!Abri.views.has(id)) note(`vue manquante : ${id}`);
    }
    if (Abri.views.has('accueil') && Abri.views.get('accueil').group !== 'decouvrir') {
      errors.push('la vue accueil doit appartenir au groupe « decouvrir »');
    }

    const cats = Abri.guides.categories();
    const sheets = Abri.guides.sheets();
    counts.categories = cats.length;
    counts.sheets = sheets.length;
    const catIds = new Set(cats.map((c) => c.id));
    const sheetIds = new Set(sheets.map((s) => s.id));

    for (const cat of cats) {
      const n = sheets.filter((s) => s.category === cat.id).length;
      if (n === 0) note(`catégorie sans fiche : ${cat.id}`);
    }
    for (const sheet of sheets) {
      if (!catIds.has(sheet.category)) errors.push(`fiche ${sheet.id} : catégorie inconnue « ${sheet.category} »`);
      for (const rel of Array.isArray(sheet.related) ? sheet.related : []) {
        if (!sheetIds.has(rel)) errors.push(`fiche ${sheet.id} : fiche liée introuvable « ${rel} »`);
      }
      if (!sheet.summary || String(sheet.summary).trim().length < 20) errors.push(`fiche ${sheet.id} : résumé absent ou trop court`);
      if (!Array.isArray(sheet.keyPoints) || sheet.keyPoints.length < 2) errors.push(`fiche ${sheet.id} : au moins 2 points clés attendus`);
      if (!Array.isArray(sheet.warnings) || sheet.warnings.length < 1) errors.push(`fiche ${sheet.id} : au moins un avertissement attendu`);
      if (!Array.isArray(sheet.sources) || sheet.sources.length < 1) errors.push(`fiche ${sheet.id} : au moins une source attendue`);
      if (!Number.isFinite(sheet.minutes) || sheet.minutes <= 0) note(`fiche ${sheet.id} : durée de lecture (minutes) manquante`);
      if (sheet.level !== 'essentiel' && sheet.level !== 'utile') note(`fiche ${sheet.id} : niveau « essentiel » ou « utile » attendu`);
      sheet.sections.forEach((section, i) => {
        if (!section || typeof section !== 'object') errors.push(`fiche ${sheet.id} : section ${i + 1} invalide`);
        else if (!section.heading && !section.text && !section.bullets && !section.steps && !section.table) {
          errors.push(`fiche ${sheet.id} : section ${i + 1} vide`);
        }
      });
    }
    if (sheets.length < 18) note(`seulement ${sheets.length} fiches (18 attendues au minimum)`);
    if (cats.length < 6) note(`seulement ${cats.length} catégories de fiches (6 attendues au minimum)`);

    /* 3. Service worker à jour */
    try {
      const built = await buildSw({ root: rootAbs, write: false });
      const current = await readFile(path.join(rootAbs, 'sw.js'), 'utf8').catch(() => '');
      if (current !== built.source) note('sw.js n’est pas à jour : lancez `npm run build:sw`');
    } catch (e) {
      errors.push('génération du service worker impossible : ' + e.message);
    }
  }

  return { errors, warnings, counts };
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  const final = process.argv.includes('--final');
  const { errors, warnings, counts } = await check({ final });
  console.log(`Abri — vérification ${final ? 'finale' : 'intermédiaire'} : ${counts.views} vues, ${counts.sheets} fiches, ${counts.categories} catégories.`);
  for (const w of warnings) console.log('  avertissement : ' + w);
  for (const e of errors) console.log('  ERREUR : ' + e);
  if (errors.length) {
    console.error(`${errors.length} erreur(s)${final ? '' : ' bloquante(s)'}.`);
    process.exit(1);
  }
  console.log(warnings.length ? `OK (${warnings.length} avertissement(s)).` : 'OK.');
}

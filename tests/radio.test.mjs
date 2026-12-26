/* Tests du volet « Radio & signaux ».
   - logique pure (features/radio/morse.js) importée en CommonJS ;
   - données de la vue (features/radio/radio.js) chargées dans un contexte
     SANS DOM pour vérifier l'absence d'accès DOM au chargement, la vue
     enregistrée (§ 6.10) et les entrées de recherche. */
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

const morse = require('../features/radio/morse.js');

/* ------------------------------------------------------------------ */
/* Table Morse : 26 lettres + 10 chiffres                              */
/* ------------------------------------------------------------------ */

test('la table contient les 26 lettres et les 10 chiffres', () => {
  const lettres = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const chiffres = '0123456789'.split('');
  for (const l of lettres) assert.ok(morse.TABLE[l], `lettre ${l} manquante`);
  for (const c of chiffres) assert.ok(morse.TABLE[c], `chiffre ${c} manquant`);
  assert.equal(lettres.filter((l) => morse.TABLE[l]).length, 26);
  assert.equal(chiffres.filter((c) => morse.TABLE[c]).length, 10);
  // La table inversée reconnaît chaque code.
  for (const ch of [...lettres, ...chiffres]) {
    assert.equal(morse.INVERSE[morse.TABLE[ch]], ch);
  }
});

test('codes officiels vérifiés (échantillon)', () => {
  assert.equal(morse.TABLE.S, '...');
  assert.equal(morse.TABLE.O, '---');
  assert.equal(morse.TABLE.A, '.-');
  assert.equal(morse.TABLE['0'], '-----');
  assert.equal(morse.TABLE['9'], '----.');
  assert.equal(morse.TABLE['?'], '..--..');
});

/* ------------------------------------------------------------------ */
/* Encodage                                                            */
/* ------------------------------------------------------------------ */

test('encoder : SOS', () => {
  assert.equal(morse.encoder('SOS'), '... --- ...');
  assert.equal(morse.encoder('sos'), '... --- ...'); // insensible à la casse
});

test('encoder : plusieurs mots séparés par /', () => {
  assert.equal(morse.encoder('AU SECOURS'), '.- ..- / ... . -.-. --- ..- .-. ...');
});

test('encoder : chiffres', () => {
  assert.equal(morse.encoder('112'), '.---- .---- ..---');
  assert.equal(morse.encoder('73'), '--... ...--');
});

test('encoder : ponctuation essentielle', () => {
  assert.equal(morse.encoder('A.B'), '.- .-.-.- -...');
  assert.equal(morse.encoder("O'"), '--- .----.');
});

test('encoder : accents translittérés', () => {
  // Élysée → ELYSEE (6 caractères : É l y s é e).
  assert.equal(morse.encoder('Élysée'), '. .-.. -.-- ... . .');
  assert.equal(morse.encoder('café'), '-.-. .- ..-. .');
  assert.equal(morse.encoder('œuvre'), '--- . ..- ...- .-. .'); // œ → OE
});

test('encoder : caractères inconnus ignorés par défaut', () => {
  assert.equal(morse.encoder('A-B'), '.- -...');   // tiret hors table ignoré
  assert.equal(morse.encoder('A#B'), '.- -...');
  assert.equal(morse.encoder('SOS!'), '... --- ...');
});

test('encoder : ignoreInconnus false标记 les inconnus', () => {
  assert.equal(morse.encoder('A-B', { ignoreInconnus: false }), '.- [-] -...');
});

test('encoder : texte vide ou nullable', () => {
  assert.equal(morse.encoder(''), '');
  assert.equal(morse.encoder(null), '');
  assert.equal(morse.encoder('   '), '');
  assert.equal(morse.encoder('???'), '..--.. ..--.. ..--..'); // ? est dans la table
});

/* ------------------------------------------------------------------ */
/* Décodage                                                            */
/* ------------------------------------------------------------------ */

test('decoder : SOS et aller-retour', () => {
  assert.equal(morse.decoder('... --- ...'), 'SOS');
  const texte = 'AU SECOURS DEMAIN';
  assert.equal(morse.decoder(morse.encoder(texte)), texte);
});

test('decoder : chiffres', () => {
  assert.equal(morse.decoder('.---- .---- ..---'), '112');
  assert.equal(morse.decoder(morse.encoder('911')), '911');
});

test('decoder : séparateurs de mots — barre oblique, pipe, 7 espaces', () => {
  // Sans séparateur, les codes d'un même mot sont collés : '.- .-.' = A + R.
  assert.equal(morse.decoder('... --- ... / .- .-.'), 'SOS AR');
  assert.equal(morse.decoder('... | .-.'), 'S R');   // '|' = séparateur de mots
  // 7 espaces consécutifs = séparateur de mots (convention télégraphiste).
  assert.equal(morse.decoder('...       .-.'), 'S R');
  // 7 points sans espace = un seul symbole inconnu → §.
  assert.equal(morse.decoder('.......'), '§');
});

test('decoder : code inconnu remplacé par §', () => {
  assert.equal(morse.decoder('-.-.-'), '§'); // code hors table
  assert.equal(morse.decoder('... -.-.- ...'), 'S§S');
});

test('decoder : entrées vides ou invalides', () => {
  assert.equal(morse.decoder(''), '');
  assert.equal(morse.decoder(null), '');
  assert.equal(morse.decoder('   /   /   '), '');
});

test('translitterer : diacritiques et substituts', () => {
  // Les accents sont retirés, la casse conservée (ç → c, É → E) ; les
  // ligatures sont mappées avant (Œ → OE).
  assert.equal(morse.translitterer('ÉÀÙçŒ'), 'EAUcOE');
  assert.equal(morse.translitterer('ß'), 'ss');
  assert.equal(morse.translitterer(null), '');
});

/* ------------------------------------------------------------------ */
/* Durée estimée                                                       */
/* ------------------------------------------------------------------ */

test('dureeMs : point 60 ms, trait 180 ms (convention du brief)', () => {
  // E = point seul → 60 ms.
  assert.equal(morse.dureeMs('E'), 60);
  // T = trait seul → 180 ms.
  assert.equal(morse.dureeMs('T'), 180);
  // A = .- → point + pause intra (60) + trait = 60 + 60 + 180 = 300 ms.
  assert.equal(morse.dureeMs('A'), 300);
  // M = -- → 180 + 60 + 180 = 420 ms.
  assert.equal(morse.dureeMs('M'), 420);
});

test('dureeMs : SOS complet', () => {
  // Un mot « SOS » : S(300) + pause(180) + O(660) + pause(180) + S(300) = 1620.
  //   S = '...' → 3×60 + 2×60 (pauses intra-lettre) = 300
  //   O = '---' → 3×180 + 2×60 = 660
  assert.equal(morse.dureeMs('SOS'), 1620);
  // Deux mots ajoutent 420 ms (pause inter-mots).
  assert.equal(morse.dureeMs('SOS E'), 1620 + 420 + 60);
});

test('dureeMs : texte vide → 0, option wpm', () => {
  assert.equal(morse.dureeMs(''), 0);
  assert.equal(morse.dureeMs(null), 0);
  // À 60 wpm, 1 unité = 20 ms → E = 20 ms.
  assert.equal(morse.dureeMs('E', { wpm: 60 }), 20);
  // Options personnalisées : point 100 ms.
  assert.equal(morse.dureeMs('E', { pointMs: 100 }), 100);
});

test('compterUnites cohérent avec dureeMs', () => {
  // E = 1 unité → 60 ms ; T = 3 unités → 180 ms.
  assert.equal(morse.compterUnites(morse.encoder('E')), 1);
  assert.equal(morse.compterUnites(morse.encoder('T')), 3);
  assert.equal(morse.dureeMs('E'), morse.compterUnites(morse.encoder('E')) * 60);
});

/* ------------------------------------------------------------------ */
/* Alphabet OTAN                                                       */
/* ------------------------------------------------------------------ */

test('OTAN : 26 lettres + 10 chiffres, valeurs standard', () => {
  assert.equal(morse.OTAN.length, 36);
  const lettres = morse.OTAN.filter((e) => /^[A-Z]$/.test(e[0]));
  const chiffres = morse.OTAN.filter((e) => /^[0-9]$/.test(e[0]));
  assert.equal(lettres.length, 26);
  assert.equal(chiffres.length, 10);
  const map = Object.fromEntries(morse.OTAN);
  assert.equal(map.A, 'Alpha');
  assert.equal(map.Z, 'Zulu');
  assert.equal(map['3'], 'Tree');
  assert.equal(map['8'], 'Eight');
  assert.equal(map['9'], 'Niner');
});

test('otan : lookup et cas inconnus', () => {
  assert.equal(morse.otan('a'), 'Alpha');
  assert.equal(morse.otan('5'), 'Five');
  assert.equal(morse.otan('é'), null);
  assert.equal(morse.otan(null), null);
  assert.equal(morse.otan(''), null);
});

/* ------------------------------------------------------------------ */
/* Fréquences des canaux                                               */
/* ------------------------------------------------------------------ */

test('freqCB : formules et bornes (26,965 + 0,010 × (n − 1) MHz)', () => {
  assert.equal(morse.freqCB(1), 26.965);
  assert.equal(morse.freqCB(2), 26.975);
  assert.equal(morse.freqCB(40), 27.355);
  // Hors plage → null.
  assert.equal(morse.freqCB(0), null);
  assert.equal(morse.freqCB(41), null);
  assert.equal(morse.freqCB(2.5), null);
  assert.equal(morse.freqCB('abc'), null);
});

test('freqPMR : formules et bornes (446,00625 + 0,0125 × (n − 1) MHz)', () => {
  assert.equal(morse.freqPMR(1), 446.00625);
  assert.equal(morse.freqPMR(2), 446.01875);
  assert.equal(morse.freqPMR(16), 446.19375);
  assert.equal(morse.freqPMR(0), null);
  assert.equal(morse.freqPMR(17), null);
  assert.equal(morse.freqPMR('x'), null);
});

test('freqPMR : 16 canaux officiels vérifiés un à un', () => {
  const officiels = [
    446.00625, 446.01875, 446.03125, 446.04375,
    446.05625, 446.06875, 446.08125, 446.09375,
    446.10625, 446.11875, 446.13125, 446.14375,
    446.15625, 446.16875, 446.18125, 446.19375
  ];
  for (let i = 0; i < 16; i++) {
    assert.equal(morse.freqPMR(i + 1), officiels[i], `canal PMR ${i + 1}`);
  }
});

/* ------------------------------------------------------------------ */
/* Module UMD                                                          */
/* ------------------------------------------------------------------ */

test('le module expose ses fonctions principales', () => {
  for (const fn of ['encoder', 'decoder', 'translitterer', 'compterUnites', 'dureeMs', 'otan', 'freqCB', 'freqPMR']) {
    assert.equal(typeof morse[fn], 'function', `${fn} doit être une fonction`);
  }
});

/* ------------------------------------------------------------------ */
/* Chargement de la vue SANS DOM (pas d'accès DOM au top niveau)       */
/* ------------------------------------------------------------------ */

test('radio.js se charge sans DOM, enregistre la vue et la recherche', () => {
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
  vm.runInContext(read('js/ui.js'), sandbox, { filename: 'js/ui.js' });
  vm.runInContext(read('features/radio/morse.js'), sandbox, { filename: 'features/radio/morse.js' });
  vm.runInContext(read('features/radio/radio.js'), sandbox, { filename: 'features/radio/radio.js' });

  const Abri = vm.runInContext('Abri', sandbox);
  assert.ok(Abri, 'Abri doit être défini');
  assert.equal(errors.length, 0, 'aucune erreur au chargement');

  // La vue est enregistrée avec les métadonnées du § 6.10.
  const vue = Abri.views.get('radio');
  assert.ok(vue, 'la vue radio doit être enregistrée');
  assert.equal(vue.label, 'Radio & signaux');
  assert.equal(vue.icon, 'radio');
  assert.equal(vue.group, 'organisation');
  assert.equal(vue.order, 80);
  assert.equal(vue.description, 'Fréquences utiles, alphabet phonétique, Morse et signaux de détresse');
  assert.equal(vue.keywords.join(','), 'morse,fréquence,pmr,cb,vhf,sos');
  assert.equal(typeof vue.mount, 'function');

  // Abri.morse exposé, Abri.radio disponible.
  assert.ok(Abri.morse && typeof Abri.morse.encoder === 'function');
  assert.ok(Abri.radio && Array.isArray(Abri.radio.FREQUENCES));
  assert.ok(Abri.radio.SIGNAUX.length >= 4);

  // Deux entrées de recherche propres au volet, préfixées « radio: ».
  const ids = Abri.search.all().map((e) => e.id);
  assert.ok(ids.includes('radio:morse'));
  assert.ok(ids.includes('radio:frequences'));
});

test('données de la vue : fréquences et signaux structurés', () => {
  const vmSandbox = { console: { log() {}, warn() {}, error() {} }, setTimeout, clearTimeout };
  vm.createContext(vmSandbox);
  vm.runInContext(read('js/core.js'), vmSandbox);
  vm.runInContext(read('features/radio/morse.js'), vmSandbox);
  vm.runInContext(read('features/radio/radio.js'), vmSandbox);
  const Abri = vmSandbox.Abri;

  for (const f of Abri.radio.FREQUENCES) {
    assert.ok(f.bande && f.freq && f.usage, 'chaque fréquence a bande, freq et usage');
  }
  const bandes = Abri.radio.FREQUENCES.map((f) => f.bande).join('|');
  assert.ok(bandes.includes('PMR446'));
  assert.ok(bandes.includes('CB'));
  assert.ok(bandes.includes('marine'));

  for (const s of Abri.radio.SIGNAUX) {
    assert.ok(s.type && s.description && s.source, 'chaque signal a type, description et source');
  }
  const types = Abri.radio.SIGNAUX.map((s) => s.type).join('|');
  assert.ok(types.includes('SOS'));
  assert.ok(types.includes('MAYDAY'));
  assert.ok(types.includes('PAN PAN'));
});
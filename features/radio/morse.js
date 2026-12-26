/* ==========================================================================
   Abri — code Morse, alphabet phonétique OTAN et fréquences de canaux
   (volet « Radio & signaux »).

   Module de logique PURE : aucun DOM, aucun accès réseau. UMD : importable
   sous Node (`require`) et exposé sur `Abri.morse`.

   Valeurs documentées :
   - Morse : table internationale (ITU), ponctuation essentielle retenue
     . , ? ' @ = ; les autres signes sont ignorés à l'encodage (documenté).
   - Durée : convention du brief — point 60 ms, trait 180 ms, pause entre
     éléments d'une lettre 60 ms, entre lettres 180 ms, entre mots 420 ms.
     Option `wpm` (mots/minute, mot de référence « paris » = 50 unités) pour
     dériver la durée d'unité : 1 unité = 1200 / wpm ms.
   - OTAN : alphabet phonétique standard de l'OTAN / UIT (3 = Tree, 8 = Eight…).
   - PMR446 : 446,00625 + 0,0125 × (canal − 1) MHz, 16 canaux (ERC 70-03).
   - CB 27 MHz : 26,965 + 0,010 × (canal − 1) MHz, 40 canaux (CEPT / ARRE).
   ========================================================================== */
(function (root) {
  'use strict';

  /* ---------- Table Morse internationale ---------- */
  var TABLE = {
    A: '.-',    B: '-...',  C: '-.-.',  D: '-..',   E: '.',
    F: '..-.',  G: '--.',   H: '....',  I: '..',    J: '.---',
    K: '-.-',   L: '.-..',  M: '--',    N: '-.',    O: '---',
    P: '.--.',  Q: '--.-',  R: '.-.',   S: '...',   T: '-',
    U: '..-',   V: '...-',  W: '.--',   X: '-..-',  Y: '-.--',
    Z: '--..',
    '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
    '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
    '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.',
    '@': '.--.-.', '=': '-...-'
  };

  /* Table inversée : code Morse → caractère. */
  var INVERSE = {};
  Object.keys(TABLE).forEach(function (ch) { INVERSE[TABLE[ch]] = ch; });

  /* ---------- Translittération ----------
     Substitutions avant suppression des diacritiques (NFD). */
  /* Substitutions appliquées avant la suppression des diacritiques (NFD).
     Ecrites en echappements unicode pour rester lisibles et robustes. */
  var SUBSTITUTIONS = [
    ['\u00c6', 'AE'], ['\u00e6', 'ae'],   // Æ æ
    ['\u0152', 'OE'], ['\u0153', 'oe'],   // Œ œ
    ['\u00df', 'ss'],                     // ß
    ['\u00ab', '"'], ['\u00bb', '"'],     // « »
    ['\u201c', '"'], ['\u201d', '"'],     // “ ”
    ['\u2018', "'"], ['\u2019', "'"],     // ‘ ’
    ['\u2026', '...'],                    // …
    ['\u2013', '-'], ['\u2014', '-'],     // – —
    ['\u00a0', ' ']                       // espace insécable
  ];

  /** Retire les diacritiques et remappe les caractères hors Latin de base. */
  function translitterer(texte) {
    var s = String(texte == null ? '' : texte);
    // Les ligatures et caractères specials d'abord (Œ, Æ, ß…) : le NFD ne
    // les décompose pas.
    for (var i = 0; i < SUBSTITUTIONS.length; i++) {
      s = s.split(SUBSTITUTIONS[i][0]).join(SUBSTITUTIONS[i][1]);
    }
    s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return s;
  }

  /* ---------- Encodage texte → Morse ----------
   - Mots séparés par « / » (séparateur de mot usuel en Morse écrit).
   - Caractères hors table (symboles, emoji…) : ignorés par défaut ;
     avec `{ ignoreInconnus: false }` conservés et marqués [x]. */
  function encoder(texte, options) {
    var opts = options || {};
    var sepMot = opts.separateurMot == null ? '/' : String(opts.separateurMot);
    var mots = translitterer(texte).toUpperCase().split(/\s+/).filter(Boolean);
    var encode = [];
    for (var i = 0; i < mots.length; i++) {
      var lettres = [];
      var mot = mots[i];
      for (var j = 0; j < mot.length; j++) {
        var ch = mot[j];
        var code = TABLE[ch];
        if (code) lettres.push(code);
        else if (opts.ignoreInconnus === false) lettres.push('[' + ch + ']');
      }
      if (lettres.length) encode.push(lettres.join(' '));
    }
    return encode.join(' ' + sepMot + ' ');
  }

  /* ---------- Décodage Morse → texte ----------
   - Séparateurs de mots acceptés : « / », « | », ou 7 espaces consécutifs.
   - Code Morse hors table remplacé par « § » (documenté, jamais inventé).
   - Les majuscules/accents ne sont pas restaurés : le décodage rend des
     minuscules… non : la table stocke des majuscules, le texte décodé est
     donc en majuscules, sans accents (limite documentée). */
  function decoder(morse) {
    var s = String(morse == null ? '' : morse);
    s = s.replace(/[|｜]/g, '/');
    s = s.replace(/ {7,}/g, ' / ');
    var mots = s.split('/').map(function (m) { return m.trim(); }).filter(Boolean);
    var decoded = [];
    mots.forEach(function (mot) {
      var symboles = mot.split(/\s+/).filter(Boolean);
      var lettres = [];
      symboles.forEach(function (sym) {
        lettres.push(INVERSE[sym] || '§');
      });
      if (lettres.length) decoded.push(lettres.join(''));
    });
    return decoded.join(' ');
  }

  /* ---------- Durée estimée ----------
   Modèle temporel (convention du brief) :
     point = 60 ms, trait = 180 ms,
     pause intra-lettre = 1 point (60 ms), inter-lettres = 3 points (180 ms),
     inter-mots = 7 points (420 ms).
   Option `wpm` : 1 unité = 1200 / wpm ms (« paris » à 60 bpm = 24 ms). */
  var POINT_MS = 60;
  var TRAIT_MS = 180;
  var PAUSE_LETTRE_MS = 180;
  var PAUSE_MOT_MS = 420;

  /** Nombre d'unités (points) du code Morse d'un texte. 0 si texte vide.
   *  Unités : éléments (point 1, trait 3) + pauses intra-lettre (1),
   *  inter-lettres (3) et inter-mots (7). */
  function compterUnites(morse) {
    var s = String(morse == null ? '' : morse);
    var mots = s.split('/').map(function (m) { return m.trim(); }).filter(Boolean);
    var unites = 0;
    mots.forEach(function (mot, mi) {
      var symboles = mot.split(/\s+/).filter(Boolean);
      for (var si = 0; si < symboles.length; si++) {
        var sym = symboles[si];
        for (var k = 0; k < sym.length; k++) {
          unites += sym[k] === '-' ? 3 : 1;
          if (k < sym.length - 1) unites += 1; // pause intra-lettre
        }
        if (si > 0) unites += 3; // pause inter-lettres
      }
      if (mi > 0) unites += 7;   // pause inter-mots
    });
    return unites;
  }

  /**
   * Durée estimée d'un texte au Morse, en millisecondes.
   * @param {string} texte
   * @param {{wpm?:number, pointMs?:number, traitMs?:number,
   *          pauseLettreMs?:number, pauseMotMs?:number}} [options]
   */
  function dureeMs(texte, options) {
    var opts = options || {};
    var pointMs = POINT_MS;
    var wpm = Number(opts.wpm);
    if (Number.isFinite(wpm) && wpm > 0) pointMs = 1200 / wpm;
    else if (Number.isFinite(Number(opts.pointMs)) && Number(opts.pointMs) > 0) pointMs = Number(opts.pointMs);
    var traitMs = Number.isFinite(Number(opts.traitMs)) && Number(opts.traitMs) > 0 ? Number(opts.traitMs) : 3 * pointMs;
    var pauseLettre = Number.isFinite(Number(opts.pauseLettreMs)) && Number(opts.pauseLettreMs) > 0 ? Number(opts.pauseLettreMs) : 3 * pointMs;
    var pauseMot = Number.isFinite(Number(opts.pauseMotMs)) && Number(opts.pauseMotMs) > 0 ? Number(opts.pauseMotMs) : 7 * pointMs;

    var morse = encoder(texte);
    if (!morse) return 0;
    var mots = morse.split('/').map(function (m) { return m.trim(); }).filter(Boolean);
    var total = 0;
    mots.forEach(function (mot, mi) {
      var symboles = mot.split(/\s+/).filter(Boolean);
      for (var si = 0; si < symboles.length; si++) {
        var sym = symboles[si];
        for (var k = 0; k < sym.length; k++) {
          total += sym[k] === '-' ? traitMs : pointMs;
          if (k < sym.length - 1) total += pointMs; // pause intra-lettre
        }
        if (si > 0) total += pauseLettre;
      }
      if (mi > 0) total += pauseMot;
    });
    return Math.round(total);
  }

  /* ---------- Alphabet phonétique OTAN ---------- */
  var OTAN = [
    ['A', 'Alpha'],   ['B', 'Bravo'],    ['C', 'Charlie'],  ['D', 'Delta'],
    ['E', 'Echo'],    ['F', 'Foxtrot'],  ['G', 'Golf'],     ['H', 'Hotel'],
    ['I', 'India'],   ['J', 'Juliett'],  ['K', 'Kilo'],     ['L', 'Lima'],
    ['M', 'Mike'],    ['N', 'November'], ['O', 'Oscar'],    ['P', 'Papa'],
    ['Q', 'Quebec'],  ['R', 'Romeo'],    ['S', 'Sierra'],   ['T', 'Tango'],
    ['U', 'Uniform'], ['V', 'Victor'],   ['W', 'Whiskey'],  ['X', 'X-ray'],
    ['Y', 'Yankee'],  ['Z', 'Zulu'],
    ['0', 'Zero'],    ['1', 'One'],      ['2', 'Two'],      ['3', 'Tree'],
    ['4', 'Four'],    ['5', 'Five'],     ['6', 'Six'],      ['7', 'Seven'],
    ['8', 'Eight'],   ['9', 'Niner']
  ];

  /** Nom phonétique OTAN d'un caractère (lettre ou chiffre), sinon null. */
  function otan(caractere) {
    if (caractere == null) return null;
    var c = String(caractere).trim().toUpperCase();
    for (var i = 0; i < OTAN.length; i++) {
      if (OTAN[i][0] === c) return OTAN[i][1];
    }
    return null;
  }

  /* ---------- Fréquences des canaux ----------
     CB 27 MHz (40 canaux, France/CEPT) : 26,965 + 0,010 × (canal − 1) MHz.
     PMR446 (16 canaux, Europe)        : 446,00625 + 0,0125 × (canal − 1) MHz.
     Hors plage : null (jamais de valeur inventée). */
  var CB_MIN = 1;
  var CB_MAX = 40;
  var PMR_MIN = 1;
  var PMR_MAX = 16;

  function freqCB(canal) {
    var c = Number(canal);
    if (!Number.isInteger(c) || c < CB_MIN || c > CB_MAX) return null;
    return Math.round((26.965 + 0.010 * (c - 1)) * 10000) / 10000;
  }

  function freqPMR(canal) {
    var c = Number(canal);
    if (!Number.isInteger(c) || c < PMR_MIN || c > PMR_MAX) return null;
    return Math.round((446.00625 + 0.0125 * (c - 1)) * 100000) / 100000;
  }

  var api = {
    TABLE: TABLE,
    INVERSE: INVERSE,
    OTAN: OTAN,
    CB_MIN: CB_MIN,
    CB_MAX: CB_MAX,
    PMR_MIN: PMR_MIN,
    PMR_MAX: PMR_MAX,
    POINT_MS: POINT_MS,
    TRAIT_MS: TRAIT_MS,
    PAUSE_LETTRE_MS: PAUSE_LETTRE_MS,
    PAUSE_MOT_MS: PAUSE_MOT_MS,
    encoder: encoder,
    decoder: decoder,
    translitterer: translitterer,
    compterUnites: compterUnites,
    dureeMs: dureeMs,
    otan: otan,
    freqCB: freqCB,
    freqPMR: freqPMR
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root && root.Abri) root.Abri.morse = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
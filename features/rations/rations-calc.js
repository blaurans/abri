/* ==========================================================================
   Abri — calculs de réserves alimentaires (volet « Outil Rations & réserves »).
   Module de logique pure : UMD (Node + Abri.rationsCalc), sans DOM.

   Hypothèses (volontairement simples et prudentes) :
   - Besoins indicatifs d'un adulte en situation de sécurité domestique :
     ~1 800 kcal/jour au repos, ~2 000–2 200 kcal/jour d'activité normale,
     ~2 500–3 000 kcal/jour en effort soutenu (valeurs médianes).
   - Enfants : ~1 400 kcal/jour (1–3 ans), ~1 600 kcal/jour (4–6 ans),
     ~1 800 kcal/jour (7–10 ans), ~2 100 kcal/jour (11–14 ans),
     ~2 400 kcal/jour (15–17 ans, assimilé à un adulte en activité normale).
   - Denrées sèches moyennes : ~3 500 kcal/kg (ordre de grandeur ; la vraie
     valeur dépend de la composition du stock — riz/pâtes ~3 500, conserve
     ~1 000–1 500, huile ~9 000 kcal/kg…).
   - Ces chiffres sont des REPÈRES de planification, pas une prescription
     nutritionnelle ni un avis médical.
   ========================================================================== */
(function (root) {
  'use strict';

  /* ---------- Constantes ---------- */

  /** kcal/jour par niveau d'activité d'un adulte (médiane de la fourchette). */
  var ACTIVITES = [
    { id: 'repos', label: 'Repos (sédentaire)', kcal: 1800 },
    { id: 'normale', label: 'Activité normale', kcal: 2100 },
    { id: 'effort', label: 'Effort soutenu', kcal: 2750 }
  ];

  /** Tranches d'âge des enfants → kcal/jour indicatives. */
  var TRANCHES = [
    { max: 3, kcal: 1400 },
    { max: 6, kcal: 1600 },
    { max: 10, kcal: 1800 },
    { max: 14, kcal: 2100 },
    { max: 17, kcal: 2400 }
  ];
  var KCAL_ADULTE = 2100; // assimilé à un adulte en activité normale

  var KCAL_PAR_KG_SECS = 3500; // denrées sèches moyennes
  var REPAS_PAR_JOUR = 3;
  var JOURS_MAX = 365;

  /* ---------- Helpers d'entrées ---------- */

  /**
   * Convertit une saisie en entier dans [min, max].
   * Renvoie `fallback` si la valeur n'est pas un nombre fini.
   */
  function entier(value, min, max, fallback) {
    if (value === null || value === undefined || value === '') return fallback;
    var n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    n = Math.round(n);
    if (n < min) n = min;
    if (n > max) n = max;
    return n;
  }

  /** Âge → kcal/jour selon la tranche. */
  function kcalEnfant(age) {
    var a = Number(age);
    if (!Number.isFinite(a) || a < 0) a = 0;
    for (var i = 0; i < TRANCHES.length; i++) {
      if (a <= TRANCHES[i].max) return TRANCHES[i].kcal;
    }
    return KCAL_ADULTE;
  }

  /* ---------- Besoins du foyer ---------- */

  /**
   * Calcule les besoins de repères du foyer.
   * @param {object} entree
   *   adultes        — nombre d'adultes (entier, 0..50 ; défaut 1)
   *   enfants        — tableau d'âges (entiers 0..17, max 30) OU nombre d'enfants
   *                    (âges alors estimés à 8 ans) ; défaut []
   *   jours          — durée couverte, 1..365 ; défaut 7
   *   activite       — 'repos' | 'normale' | 'effort' ; défaut 'normale'
   *   ajustementPct  — ajustement en % (-50..+100) ; défaut 0
   * @returns {{
   *   adultes:number, enfants:number, ages:number[], jours:number,
   *   activite:string, ajustementPct:number,
   *   kcalAdulte:number, kcalMoyenEnfant:number,
   *   kcalParJour:number, kcalTotales:number,
   *   kgSecs:number, repas:number, personnes:number
   * }}
   */
  function besoinsRations(entree) {
    var e = entree || {};

    var adultes = entier(e.adultes, 0, 50, 1);
    var jours = entier(e.jours, 1, JOURS_MAX, 7);
    var ajustementPct = Number(e.ajustementPct);
    if (!Number.isFinite(ajustementPct)) ajustementPct = 0;
    ajustementPct = Math.min(100, Math.max(-50, ajustementPct));

    var activite = ACTIVITES.some(function (a) { return a.id === e.activite; }) ? e.activite : 'normale';
    var kcalAdulte = ACTIVITES.find(function (a) { return a.id === activite; }).kcal;

    // Enfants : tableau d'âges, ou nombre (âges inconnus → 8 ans).
    var ages = [];
    var src = e.enfants;
    if (Array.isArray(src)) {
      src.slice(0, 30).forEach(function (a) {
        var n = Number(a);
        if (Number.isFinite(n) && n >= 0 && n <= 17) ages.push(Math.round(n));
      });
    } else {
      var nb = entier(src, 0, 30, 0);
      for (var i = 0; i < nb; i++) ages.push(8);
    }

    var kcalParJourAdulte = kcalAdulte * (1 + ajustementPct / 100);
    var kcalEnfants = ages.reduce(function (somme, a) {
      return somme + kcalEnfant(a) * (1 + ajustementPct / 100);
    }, 0);

    var kcalParJour = adultes * kcalParJourAdulte + kcalEnfants;
    var kcalTotales = kcalParJour * jours;
    var kgSecs = kcalTotales / KCAL_PAR_KG_SECS;

    // Arrondis d'affichage : pas de bruit flottant (2 310,0000000000005…).
    var r1 = function (n) { return Math.round(n * 10) / 10; };

    return {
      adultes: adultes,
      enfants: ages.length,
      ages: ages,
      jours: jours,
      activite: activite,
      ajustementPct: ajustementPct,
      kcalAdulte: kcalAdulte,
      kcalMoyenEnfant: ages.length ? Math.round(kcalEnfants / ages.length) : 0,
      kcalParJour: r1(kcalParJour),
      kcalTotales: r1(kcalTotales),
      kgSecs: r1(kgSecs),
      repas: jours * REPAS_PAR_JOUR,
      personnes: adultes + ages.length
    };
  }

  /* ---------- Répartition indicative par familles ---------- */

  var FAMILLES = [
    { id: 'feculents', label: 'Féculents (riz, pâtes, farine…)', part: 0.45, kcalParKg: 3500, unite: 'kg' },
    { id: 'legumes-secs', label: 'Légumes secs & conserves (lentilles, haricots, maïs…)', part: 0.15, kcalParKg: 2500, unite: 'kg' },
    { id: 'matieres-grasses', label: 'Matières grasses (huile, beurre…)', part: 0.20, kcalParKg: 8500, unite: 'kg' },
    { id: 'proteines', label: 'Protéines (conserves de viande/poisson, œufs en poudre, fromage…)', part: 0.12, kcalParKg: 2000, unite: 'kg' },
    { id: 'sucres-lait', label: 'Sucres & lait (sucre, lait en poudre, miel, chocolat…)', part: 0.08, kcalParKg: 3800, unite: 'kg' }
  ];

  /**
   * Répartition indicative des kcal totales par famille d'aliments.
   * @param {number} kcalTotales — kcal à couvrir (défaut : besoin « normale » 7 j, 1 adulte)
   * @returns {Array<{id,label,part,kcal,quantite,unite}>}
   */
  function repartitionFamilles(kcalTotales) {
    var total = Number(kcalTotales);
    if (!Number.isFinite(total) || total <= 0) {
      var b = besoinsRations({});
      total = b.kcalTotales;
    }
    return FAMILLES.map(function (f) {
      var kcal = total * f.part;
      return {
        id: f.id,
        label: f.label,
        part: f.part,
        kcal: kcal,
        quantite: kcal / f.kcalParKg,
        unite: f.unite
      };
    });
  }

  /* ---------- Panier de base : 7 jours pour 1 adulte ---------- */

  /**
   * Panier indicatif « 7 jours pour 1 adulte » (~15 000 kcal, adulte en
   * activité normale, soit ~2 100 kcal/jour). Ordre de grandeur cohérent
   * avec besoinsRations + repartitionFamilles ; ce n'est pas une
   * prescription nutritionnelle.
   * @returns {Array<{item, kcal, quantite, unite}>}
   */
  function panierBase() {
    return [
      { item: 'Riz ou pâtes sèches', kcal: 4000, quantite: 1.15, unite: 'kg' },
      { item: 'Lentilles ou haricots secs', kcal: 2000, quantite: 0.8, unite: 'kg' },
      { item: 'Huile (olive, colza, tournesol)', kcal: 2500, quantite: 0.29, unite: 'L' },
      { item: 'Conserves de tomates et légumes', kcal: 1500, quantite: 5, unite: 'boîtes' },
      { item: 'Conserves de viande ou de poisson', kcal: 1800, quantite: 4, unite: 'boîtes' },
      { item: 'Lait en poudre (ou UHT)', kcal: 1500, quantite: 0.4, unite: 'kg' },
      { item: 'Sucre, miel ou confiture', kcal: 1000, quantite: 0.26, unite: 'kg' },
      { item: 'Biscuits secs, tartines ou céréales', kcal: 700, quantite: 0.2, unite: 'kg' },
      { item: 'Bouillon cube, sel, épices', kcal: 100, quantite: 1, unite: 'lot' }
    ];
  }

  /** Total de kcal du panier (≈ 15 100 kcal, cohérent avec 7 j pour 1 adulte). */
  function panierKcalTotal(panier) {
    var list = Array.isArray(panier) ? panier : panierBase();
    return list.reduce(function (somme, ligne) {
      var k = Number(ligne && ligne.kcal);
      return somme + (Number.isFinite(k) ? k : 0);
    }, 0);
  }

  /* ---------- Normalisation des entrées persistées ---------- */

  /**
   * Nettoie des entrées lues depuis le stockage (rations.inputs) en
   * réutilisant les bornes de besoinsRations. Tolérant : toute forme
   * invalide retombe sur les valeurs par défaut.
   */
  function normaliserEntrees(entrees) {
    var e = entrees && typeof entrees === 'object' ? entrees : {};
    var ages = [];
    if (Array.isArray(e.enfants)) {
      e.enfants.slice(0, 30).forEach(function (a) {
        var n = Number(a);
        if (Number.isFinite(n) && n >= 0 && n <= 17) ages.push(Math.round(n));
      });
    }
    return {
      adultes: entier(e.adultes, 0, 50, 1),
      enfants: ages,
      jours: entier(e.jours, 1, JOURS_MAX, 7),
      activite: ACTIVITES.some(function (a) { return a.id === e.activite; }) ? e.activite : 'normale',
      ajustementPct: Math.min(100, Math.max(-50, Number(e.ajustementPct) || 0))
    };
  }

  var api = {
    ACTIVITES: ACTIVITES,
    TRANCHES: TRANCHES,
    KCAL_ADULTE: KCAL_ADULTE,
    KCAL_PAR_KG_SECS: KCAL_PAR_KG_SECS,
    REPAS_PAR_JOUR: REPAS_PAR_JOUR,
    FAMILLES: FAMILLES,
    entier: entier,
    kcalEnfant: kcalEnfant,
    besoinsRations: besoinsRations,
    repartitionFamilles: repartitionFamilles,
    panierBase: panierBase,
    panierKcalTotal: panierKcalTotal,
    normaliserEntrees: normaliserEntrees
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.Abri) root.Abri.rationsCalc = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
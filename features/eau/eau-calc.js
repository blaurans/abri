/* Abri — calculs d'eau (volet « Outils Eau & Réserves »).
   Module UMD pur, sans DOM : utilisable sous Node (require) et exposé sur Abri.eauCalc.

   Sources et règles retenues (vérifiées pendant le développement, décembre 2026) :

   — Ébullition : CDC, « How to Make Water Safe in an Emergency », page révisée le
     16 décembre 2026 : amener l'eau claire à gros bouillons 1 minute ; au-dessus de
     6 500 pieds (≈ 1 980 m), poursuivre 3 minutes. Le seuil est arrondi ici à
     2 000 m, conformément à la consigne française retenue par le volet.
     Refroidir à couvert avant de boire.

   — Eau de Javel : CDC, même page (révisée le 16 décembre 2026) :
     • pour une eau claire, 2 gouttes (0,1 mL) de Javel à 5–9 % de chlore actif par
       litre, ou 10 gouttes (0,5 mL) de Javel à 1 % par litre ;
     • laisser agir au moins 30 minutes ;
     • si l'eau est trouble, colorée ou très froide, doubler la dose.
     On en déduit une règle linéaire conservative en concentration : dose de base
     (mL) = volume (L) × 0,5 / concentration en chlore actif (%).
     Vérifications : 1 % → 0,5 mL/L (table CDC) ; 5 % → 0,1 mL/L (table CDC) ;
     2,6 % → 0,192 mL/L, soit ≈ 4 gouttes/L (proche des 2–4 gouttes/L françaises).
     Cette base vise 5 mg de chlore actif par litre ; elle est doublée pour une eau
     trouble (filtrée au préalable) ou très froide, comme le prévoit le CDC.
     Une goutte est estimée à 0,05 mL (20 gouttes/mL, cohérent avec « 2 gouttes =
     0,1 mL » du CDC) ; la taille réelle d'une goutte varie selon le compte-gouttes.

   — Durée de contact minimale de 30 minutes et absence d'efficacité suffisante sur
     l'eau trouble non filtrée : OMS, « Directives relatives à la qualité de l'eau
     potable », 4e éd. (2017), reprises par Oxfam WASH, « Chloration en situation
     d'urgence » (temps de contact minimal 30 min ; dose doublée au-delà de 10 NTU,
     après filtration ou décantation ; le chlore n'élimine pas Cryptosporidium).

   — Conservation : CPias Normandie, « Désinfection avec l'eau de Javel » (2017) :
     une solution diluée doit être utilisée dans les 24 heures ; la Javel perd son
     efficacité avec le temps et la chaleur.

   Avertissement : cet outil est une aide et ne remplace ni les consignes des
   autorités sanitaires (ARS, préfecture) ni un avis médical. */
(function (root) {
  'use strict';

  const SOURCES = [
    {
      organisme: 'CDC',
      titre: 'How to Make Water Safe in an Emergency',
      date: 'page révisée le 16 décembre 2026',
      resume: 'Ébullition 1 min (3 min au-dessus de 6 500 pieds) ; Javel 5–9 % : 2 gouttes (0,1 mL) par litre, 1 % : 0,5 mL par litre ; contact 30 min ; dose doublée si eau trouble, colorée ou très froide.'
    },
    {
      organisme: 'OMS / Oxfam WASH',
      titre: 'Directives relatives à la qualité de l’eau potable (4e éd., 2017) — Chloration en situation d’urgence',
      date: 'consultées en décembre 2026',
      resume: 'Contact minimal 30 min ; dose doublée pour l’eau trouble après filtration ou décantation ; le chlore n’élimine pas Cryptosporidium.'
    },
    {
      organisme: 'CPias Normandie',
      titre: 'Désinfection avec l’eau de Javel',
      date: '2017',
      resume: 'Solution diluée à utiliser dans les 24 heures ; conservation à l’abri de la lumière et de la chaleur.'
    }
  ];

  const CONSTANTES = {
    SEUIL_ALTITUDE_M: 2000,
    EBULLITION_MIN: 1,
    EBULLITION_HAUTE_ALTITUDE_MIN: 3,
    CONTACT_JAVEL_MIN: 30,
    CHLORE_LIBRE_CIBLE_MG_L: 5,
    GOUTTE_ML: 0.05,
    JAVEL_CONCENTRATION_MIN: 1,
    JAVEL_CONCENTRATION_MAX: 20,
    EAU_MINIMALE_L_PAR_PERSONNE_JOUR: 3,
    EAU_CONFORT_L_PAR_PERSONNE_JOUR: 5,
    ANIMAUX_MIN_L_PAR_JOUR: 0.5,
    ANIMAUX_MAX_L_PAR_JOUR: 2,
    PACK_L: 1.5,
    BIDON_L: 5,
    JERRICAN_10_L: 10,
    JERRICAN_20_L: 20
  };

  /** Arrondi décimal sûr (évite les artefacts binaires du type 1.005). */
  function arrondir(valeur, decimales) {
    const n = Number(valeur);
    if (!Number.isFinite(n)) return NaN;
    const d = Number.isInteger(decimales) && decimales >= 0 && decimales <= 10 ? decimales : 2;
    const facteur = Math.pow(10, d);
    return Math.round((n + (n >= 0 ? 1 : -1) * Number.EPSILON) * facteur) / facteur;
  }

  function versNombre(valeur) {
    if (typeof valeur === 'string') {
      const s = valeur.trim().replace(',', '.');
      if (!s) return NaN;
      return Number(s);
    }
    if (valeur == null || valeur === '') return NaN;
    return Number(valeur);
  }

  /* ---------- Ébullition ---------- */

  /**
   * Consigne d'ébullition selon l'altitude (mètres).
   * 1 minute à gros bouillons jusqu'à 2 000 m inclus ; 3 minutes au-dessus.
   */
  function consigneEbullition(altitude) {
    const brut = altitude == null || altitude === '' ? 0 : versNombre(altitude);
    if (!Number.isFinite(brut)) {
      return { ok: false, error: 'Altitude invalide : indiquez un nombre de mètres.' };
    }
    const altitudeM = Math.max(0, brut);
    const minutes = altitudeM > CONSTANTES.SEUIL_ALTITUDE_M
      ? CONSTANTES.EBULLITION_HAUTE_ALTITUDE_MIN
      : CONSTANTES.EBULLITION_MIN;
    return {
      ok: true,
      altitudeM: arrondir(altitudeM, 0),
      minutes: minutes,
      hauteAltitude: altitudeM > CONSTANTES.SEUIL_ALTITUDE_M,
      consigne: minutes === 1
        ? 'Faites bouillir l’eau claire 1 minute à gros bouillons.'
        : 'Au-dessus de 2 000 m, faites bouillir l’eau claire 3 minutes à gros bouillons.',
      refroidissement: 'Laissez refroidir à couvert, puis stockez dans un récipient propre et fermé.',
      source: SOURCES[0].organisme + ' — ' + SOURCES[0].titre + ' (' + SOURCES[0].date + ')'
    };
  }

  /* ---------- Eau de Javel ---------- */

  function normaliserClarte(valeur) {
    if (valeur == null || valeur === '') return 'claire';
    const v = String(valeur).trim().toLowerCase();
    if (v === 'claire' || v === 'clear') return 'claire';
    if (v === 'trouble' || v === 'trouble-filtree' || v === 'trouble-filtrée' || v === 'filtree' || v === 'filtrée') return 'trouble';
    if (v === 'non-filtree' || v === 'non-filtrée' || v === 'trouble-non-filtree' || v === 'trouble-non-filtrée') return 'non-filtree';
    return null;
  }

  /**
   * Dose d'eau de Javel pour désinfecter une eau destinée à la boisson.
   * Accepte un objet { volumeLitres, concentration, clarte, froide } ou des arguments
   * positionnels (volumeLitres, concentration, clarte, froide).
   * clarte : 'claire' | 'trouble' (trouble ou colorée, à filtrer au préalable) |
   *          'non-filtree' (refusée : on ne désinfecte jamais une eau trouble non filtrée).
   */
  function doseJavel(params, concentrationArg, clarteArg, froideArg) {
    let volumeLitres, concentration, clarteBrute, froide;
    if (params && typeof params === 'object' && !Array.isArray(params)) {
      volumeLitres = params.volumeLitres;
      concentration = params.concentration;
      clarteBrute = params.clarte;
      froide = params.froide;
    } else {
      volumeLitres = params;
      concentration = concentrationArg;
      clarteBrute = clarteArg;
      froide = froideArg;
    }

    const volume = versNombre(volumeLitres);
    if (!Number.isFinite(volume) || volume <= 0) {
      return { ok: false, error: 'Volume d’eau invalide : indiquez un volume positif en litres.' };
    }

    const conc = versNombre(concentration);
    if (!Number.isFinite(conc) || conc < CONSTANTES.JAVEL_CONCENTRATION_MIN || conc > CONSTANTES.JAVEL_CONCENTRATION_MAX) {
      return {
        ok: false,
        error: 'Concentration en chlore actif invalide : lisez le pourcentage sur l’étiquette (entre 1 % et 20 %).'
      };
    }

    const clarte = normaliserClarte(clarteBrute);
    if (!clarte) {
      return { ok: false, error: 'Clarté de l’eau invalide : choisissez « claire » ou « trouble ».' };
    }
    if (clarte === 'non-filtree') {
      return {
        ok: false,
        code: 'eau-trouble-non-filtree',
        error: 'Ne désinfectez jamais à l’eau de Javel une eau trouble non filtrée : filtrez-la ou laissez-la décanter d’abord, puis recommencez le calcul.'
      };
    }

    const estTrouble = clarte === 'trouble';
    const estFroide = froide === true || froide === 'true' || froide === 1 || froide === 'oui';
    const facteur = estTrouble || estFroide ? 2 : 1;
    const mgChloreParLitre = CONSTANTES.CHLORE_LIBRE_CIBLE_MG_L * facteur;

    // dose (mL) = volume (L) × 5 mg/L / (10 × concentration %) × facteur
    const mlBaseParLitre = 0.5 / conc;
    const mlExact = volume * mlBaseParLitre * facteur;
    const ml = arrondir(mlExact, 2);
    const gouttes = Math.max(1, Math.round(mlExact / CONSTANTES.GOUTTE_ML));
    const baseAffichee = arrondir(mlBaseParLitre, 4);

    return {
      ok: true,
      volumeLitres: arrondir(volume, 2),
      concentration: arrondir(conc, 2),
      clarte: clarte,
      trouble: estTrouble,
      froide: estFroide,
      facteur: facteur,
      mlBaseParLitre: baseAffichee,
      ml: ml,
      gouttes: gouttes,
      mgChloreParLitre: mgChloreParLitre,
      tempsContactMinutes: CONSTANTES.CONTACT_JAVEL_MIN,
      formule: {
        referenceMgL: CONSTANTES.CHLORE_LIBRE_CIBLE_MG_L,
        facteur: facteur,
        baseMlParLitre: baseAffichee,
        calcul: 'volume (L) × ' + baseAffichee + ' mL/L × ' + facteur + ' = ' + ml + ' mL'
      },
      goutteNote: 'Équivalent indicatif : 1 goutte ≈ 0,05 mL (20 gouttes/mL). La taille des gouttes varie selon le compte-gouttes : mesurez de préférence le volume en millilitres avec une seringue ou une cuillère doseuse propre.',
      source: SOURCES[0].organisme + ' — ' + SOURCES[0].titre + ' (' + SOURCES[0].date + ') ; ' + SOURCES[1].organisme + ' (' + SOURCES[1].titre + ')'
    };
  }

  /* ---------- Besoins du foyer ---------- */

  function estEntierPositifOuNul(n) {
    return Number.isFinite(n) && Number.isInteger(n) && n >= 0;
  }

  function contenantsNecessaires(litres) {
    const marge = 1e-9;
    return {
      packs1_5: Math.ceil(litres / CONSTANTES.PACK_L - marge),
      bidons5: Math.ceil(litres / CONSTANTES.BIDON_L - marge),
      jerricans10: Math.ceil(litres / CONSTANTES.JERRICAN_10_L - marge),
      jerricans20: Math.ceil(litres / CONSTANTES.JERRICAN_20_L - marge)
    };
  }

  /**
   * Besoins en eau du foyer.
   * Accepte un objet { adultes, enfants, jours, animaux, scenario } ou des arguments
   * positionnels (adultes, enfants, jours, animaux, scenario).
   * scenario : 'minimum' (3 L/personne/jour) | 'confort' (5 L/personne/jour).
   * Animaux (facultatif) : fourchette de 0,5 à 2 L par animal et par jour.
   */
  function besoinsEau(params, enfantsArg, joursArg, animauxArg, scenarioArg) {
    let adultesBruts, enfantsBruts, joursBruts, animauxBruts, scenarioBrut;
    if (params && typeof params === 'object' && !Array.isArray(params)) {
      adultesBruts = params.adultes;
      enfantsBruts = params.enfants;
      joursBruts = params.jours;
      animauxBruts = params.animaux;
      scenarioBrut = params.scenario;
    } else {
      adultesBruts = params;
      enfantsBruts = enfantsArg;
      joursBruts = joursArg;
      animauxBruts = animauxArg;
      scenarioBrut = scenarioArg;
    }

    const adultes = adultesBruts == null || adultesBruts === '' ? 0 : versNombre(adultesBruts);
    const enfants = enfantsBruts == null || enfantsBruts === '' ? 0 : versNombre(enfantsBruts);
    const jours = joursBruts == null || joursBruts === '' ? NaN : versNombre(joursBruts);
    const animaux = animauxBruts == null || animauxBruts === '' ? 0 : versNombre(animauxBruts);
    const scenario = scenarioBrut == null || scenarioBrut === '' ? 'minimum' : String(scenarioBrut).trim().toLowerCase();

    if (!estEntierPositifOuNul(adultes) || !estEntierPositifOuNul(enfants) || !estEntierPositifOuNul(animaux)) {
      return { ok: false, error: 'Les nombres d’adultes, d’enfants et d’animaux doivent être des entiers positifs ou nuls.' };
    }
    if (!Number.isFinite(jours) || !Number.isInteger(jours) || jours < 1) {
      return { ok: false, error: 'Le nombre de jours doit être un entier supérieur ou égal à 1.' };
    }
    if (scenario !== 'minimum' && scenario !== 'confort') {
      return { ok: false, error: 'Scénario invalide : choisissez « minimum » ou « confort ».' };
    }
    const personnes = adultes + enfants;
    if (personnes < 1) {
      return { ok: false, error: 'Indiquez au moins un adulte ou un enfant.' };
    }

    const litresParPersonneJour = scenario === 'confort'
      ? CONSTANTES.EAU_CONFORT_L_PAR_PERSONNE_JOUR
      : CONSTANTES.EAU_MINIMALE_L_PAR_PERSONNE_JOUR;

    const litresPersonnesJour = personnes * litresParPersonneJour;
    const animauxJourMin = animaux * CONSTANTES.ANIMAUX_MIN_L_PAR_JOUR;
    const animauxJourMax = animaux * CONSTANTES.ANIMAUX_MAX_L_PAR_JOUR;
    const parJourMin = arrondir(litresPersonnesJour + animauxJourMin, 2);
    const parJourMax = arrondir(litresPersonnesJour + animauxJourMax, 2);
    const totalMin = arrondir(parJourMin * jours, 2);
    const totalMax = arrondir(parJourMax * jours, 2);
    const equivalentsMin = contenantsNecessaires(totalMin);
    const equivalentsMax = contenantsNecessaires(totalMax);

    return {
      ok: true,
      adultes: adultes,
      enfants: enfants,
      personnes: personnes,
      jours: jours,
      animaux: animaux,
      scenario: scenario,
      litresParPersonneJour: litresParPersonneJour,
      litresPersonnesJour: arrondir(litresPersonnesJour, 2),
      animauxJourMin: arrondir(animauxJourMin, 2),
      animauxJourMax: arrondir(animauxJourMax, 2),
      parJourMin: parJourMin,
      parJourMax: parJourMax,
      totalMin: totalMin,
      totalMax: totalMax,
      equivalentsMin: equivalentsMin,
      equivalentsMax: equivalentsMax,
      equivalents: equivalentsMax
    };
  }

  const api = {
    SOURCES: SOURCES,
    CONSTANTES: CONSTANTES,
    arrondir: arrondir,
    consigneEbullition: consigneEbullition,
    doseJavel: doseJavel,
    besoinsEau: besoinsEau,
    contenantsNecessaires: contenantsNecessaires
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.Abri) root.Abri.eauCalc = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

/* Abri — calculs d'énergie (volet « Outil Énergie »).
   Module UMD pur, sans DOM : utilisable sous Node (require) et exposé sur Abri.energieCalc.

   Repères et hypothèses retenues :

   — Bilan de consommation : une lampe LED de 8 W allumée 4 heures par jour consomme
     8 × 4 = 32 Wh par jour. L'énergie moyenne d'un foyer se déduit du total quotidien
     rapporté à 24 heures ; le repère mensuel est arrêté à 30 jours.

   — Profondeur de décharge utile des batteries (fraction de la capacité nominale
     que l'on peut raisonnablement utiliser sans abîmer la batterie) :
     • LiFePO4 (lithium-fer-phosphate) : ≈ 0,85 à 0,9 — usure limitée même en décharge
       profonde, mais on retient 0,9 par prudence ;
     • Li-ion : ≈ 0,8 à 0,9 — 0,85 par défaut ;
     • Plomb ouvert et plomb étanche (AGM, gel) : ≈ 0,5 — au-delà, la durée de vie
       chute fortement.
   Ces valeurs sont des ordres de grandeur courants (fabricants, ADEME) ; la fiche
   technique de la batterie primer toujours.

   — Onduleur : pour restituer du 230 V alternatif, l'onduleur consomme une part de
     l'énergie (rendement typique ≈ 0,85, variable selon la charge et l'appareil).

   — Solaire : production estimée = puissance crête (Wc) × heures de plein soleil
     équivalentes × rendement global. En France métropolitaine, on retient ≈ 2 heures
     de plein soleil équivalent en hiver et 4 à 5 heures en été (ADEME, Météo-France) ;
     le rendement global (panneaux, régulateur, batteries, chaleur) est pris à 0,75
     faute de données précises sur l'installation.

   Avertissement : ces calculs sont des estimates d'appoint. Ils ne remplacent ni les
   caractéristiques des équipements, ni l'avis d'un professionnel pour toute
   installation électrique. */
(function (root) {
  'use strict';

  const SOURCES = [
    {
      organisme: 'ADEME',
      titre: 'Photovoltaïque : produire et consommer son électricité (fiches techniques)',
      date: 'repères courant 2026',
      resume: 'Heures de plein soleil équivalentes en France métropolitaine : ≈ 2 h en hiver, 4 à 5 h en été ; rendements d’installation à prendre avec marge.'
    },
    {
      organisme: 'INRS',
      titre: 'Monoxyde de carbone : le gaz toxique',
      date: 'fiche de prévention',
      resume: 'Un groupe électrogène, même « inverseur », doit jamais fonctionner en intérieur ou dans un espace clos : le monoxyde de carbone est inodore et mortel.'
    },
    {
      organisme: 'Fabricants de batteries (LiFePO4, Li-ion, AGM) et ADEME',
      titre: 'Profondeur de décharge et durée de vie',
      date: 'repères courant 2026',
      resume: 'Décharge utile typique : ≈ 0,85–0,9 pour LiFePO4 et Li-ion, ≈ 0,5 pour le plomb (ouvert, AGM, gel).'
    }
  ];

  const CONSTANTES = {
    HEURES_PAR_JOUR: 24,
    JOURS_PAR_MOIS: 30,
    RENDEMENT_ONDULEUR_DEFAUT: 0.85,
    RENDEMENT_SOLAIRES_DEFAUT: 0.75,
    PUISSANCE_PANNEAU_REFERENCE_WC: 100,
    HEURES_PLEIN_SOLEIL_HIVER: 2,
    HEURES_PLEIN_SOLEIL_ETE: 4
  };

  /* Types de batteries : profondeur de décharge utile retenue. */
  const TYPES_BATTERIE = {
    lifepo4: { label: 'LiFePO4 (lithium-fer-phosphate)', profondeurUtile: 0.9 },
    liion: { label: 'Li-ion (cellules 18650, powerbanks…)', profondeurUtile: 0.85 },
    plomb: { label: 'Plomb ouvert', profondeurUtile: 0.5 },
    agm: { label: 'Plomb étanche (AGM, gel)', profondeurUtile: 0.5 }
  };

  /* Préréglages d'appareils réalistes pour le bilan de consommation. */
  const PREREGLAGES = [
    { id: 'lampe', nom: 'Lampe LED', puissanceW: 8, heuresParJour: 4, note: '8 W × 4 h = 32 Wh par jour' },
    { id: 'smartphone', nom: 'Smartphone (1 charge)', energieWh: 10, note: '≈ 10 Wh par charge complète' },
    { id: 'radio', nom: 'Radio', puissanceW: 3, heuresParJour: 5, note: '3 W × 5 h = 15 Wh par jour' },
    { id: 'powerbank', nom: 'Recharge de powerbank 20 000 mAh', energieWh: 74, note: '20 000 mAh ≈ 74 Wh à 3,7 V' },
    { id: 'ordinateur', nom: 'Ordinateur portable', puissanceW: 45, heuresParJour: 3, note: '45 W × 3 h = 135 Wh par jour' },
    { id: 'frigo', nom: 'Petit réfrigérateur (en moyenne)', puissanceW: 60, heuresParJour: 8, note: '60 W × 8 h ≈ 480 Wh par jour' }
  ];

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

  /* ---------- Bilan de consommation ---------- */

  /**
   * Normalise un appareil du bilan.
   * Accepte { nom, puissanceW, heuresParJour } ou { nom, energieWh }.
   * La puissance (W) est prioritaire sur l'énergie (Wh) si les deux sont fournies.
   */
  function normaliserAppareil(appareil, index) {
    const prefixe = 'Appareil ' + (index + 1);
    if (!appareil || typeof appareil !== 'object' || Array.isArray(appareil)) {
      return { ok: false, erreur: prefixe + ' : ligne invalide.' };
    }

    let nom = typeof appareil.nom === 'string' ? appareil.nom.trim() : '';
    if (!nom) nom = prefixe;
    if (nom.length > 60) nom = nom.slice(0, 60);

    const brutPuissance = appareil.puissanceW;
    const aPuissance = brutPuissance != null && String(brutPuissance).trim() !== '';
    let puissanceW = null;
    let heuresParJour = 0;
    let energieWh = NaN;

    if (aPuissance) {
      puissanceW = versNombre(brutPuissance);
      if (!Number.isFinite(puissanceW) || puissanceW <= 0 || puissanceW > 20000) {
        return { ok: false, erreur: prefixe + ' : puissance invalide (indiquez des watts positifs, entre 0 et 20 000 W).' };
      }
      const brutHeures = appareil.heuresParJour;
      if (brutHeures != null && String(brutHeures).trim() !== '') {
        heuresParJour = versNombre(brutHeures);
        if (!Number.isFinite(heuresParJour) || heuresParJour < 0 || heuresParJour > 24) {
          return { ok: false, erreur: prefixe + ' : durée invalide (indiquez des heures par jour entre 0 et 24).' };
        }
      }
      energieWh = puissanceW * heuresParJour;
    } else {
      energieWh = versNombre(appareil.energieWh);
      if (!Number.isFinite(energieWh) || energieWh <= 0 || energieWh > 100000) {
        return { ok: false, erreur: prefixe + ' : indiquez une puissance en watts (avec des heures par jour) ou une énergie en Wh par jour.' };
      }
    }

    return {
      ok: true,
      appareil: {
        nom: nom,
        puissanceW: puissanceW == null ? null : arrondir(puissanceW, 2),
        heuresParJour: arrondir(heuresParJour, 2),
        energieWh: arrondir(energieWh, 2)
      }
    };
  }

  /**
   * Bilan de consommation d'une liste d'appareils.
   * Chaque appareil : { nom, puissanceW, heuresParJour } ou { nom, energieWh }.
   * Renvoie { ok, appareils, totalWhJour, wattsMoyens, kwhParMois } ou { ok: false, error }.
   */
  function consommation(liste) {
    if (!Array.isArray(liste)) {
      return { ok: false, error: 'Liste d’appareils invalide : fournissez un tableau d’appareils.' };
    }

    const appareils = [];
    for (let i = 0; i < liste.length; i++) {
      const res = normaliserAppareil(liste[i], i);
      if (!res.ok) return { ok: false, error: res.erreur };
      appareils.push(res.appareil);
    }

    let total = 0;
    appareils.forEach(function (a) { total += a.puissanceW != null ? a.puissanceW * a.heuresParJour : a.energieWh; });

    return {
      ok: true,
      appareils: appareils,
      totalWhJour: arrondir(total, 2),
      wattsMoyens: arrondir(total / CONSTANTES.HEURES_PAR_JOUR, 1),
      kwhParMois: arrondir((total * CONSTANTES.JOURS_PAR_MOIS) / 1000, 2)
    };
  }

  /* ---------- Autonomie d'une batterie ---------- */

  function normaliserTypeBatterie(valeur) {
    if (valeur == null || valeur === '') return null;
    const s = String(valeur)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
    if (s === 'lifepo4' || s === 'lifeposphate' || s === 'li_fepo4') return 'lifepo4';
    if (s === 'liion' || s === 'lithiumion' || s === 'lithium') return 'liion';
    if (s === 'plomb' || s === 'plombouvert' || s === 'pledacide') return 'plomb';
    if (s === 'agm' || s === 'gel' || s === 'plombetanche') return 'agm';
    return null;
  }

  function estVrai(valeur) {
    return valeur === true || valeur === 'true' || valeur === 1 || valeur === 'oui';
  }

  /**
   * Autonomie d'une batterie pour une consommation donnée.
   * { tensionV, capaciteAh, type | profondeurUtilePct, sortie230V, rendementOnduleur, consommationWhJour }
   * — type : 'lifepo4' | 'liion' | 'plomb' | 'agm' (ou profondeurUtilePct personnalisé, 1 à 100).
   * — sortie230V : applique le rendement d'onduleur (0,85 par défaut).
   */
  function autonomie(params) {
    const p = params && typeof params === 'object' && !Array.isArray(params) ? params : {};

    const tensionV = versNombre(p.tensionV);
    if (!Number.isFinite(tensionV) || tensionV <= 0 || tensionV > 1000) {
      return { ok: false, error: 'Tension invalide : indiquez la tension de la batterie en volts (12, 24, 48 ou personnalisée).' };
    }
    const capaciteAh = versNombre(p.capaciteAh);
    if (!Number.isFinite(capaciteAh) || capaciteAh <= 0 || capaciteAh > 10000) {
      return { ok: false, error: 'Capacité invalide : indiquez la capacité de la batterie en ampères-heures (Ah).' };
    }

    let profondeurUtile = null;
    let typeBatterie = null;
    if (p.profondeurUtilePct != null && String(p.profondeurUtilePct).trim() !== '') {
      const pct = versNombre(p.profondeurUtilePct);
      if (!Number.isFinite(pct) || pct <= 0 || pct > 100) {
        return { ok: false, error: 'Profondeur de décharge invalide : indiquez un pourcentage entre 1 et 100, ou choisissez un type de batterie.' };
      }
      profondeurUtile = pct / 100;
    } else {
      typeBatterie = normaliserTypeBatterie(p.type);
      if (!typeBatterie) {
        return { ok: false, error: 'Type de batterie inconnu : choisissez LiFePO4, Li-ion, plomb ou AGM, ou saisissez une profondeur de décharge personnalisée.' };
      }
      profondeurUtile = TYPES_BATTERIE[typeBatterie].profondeurUtile;
    }

    const sortie230V = estVrai(p.sortie230V);
    let rendementOnduleur = 1;
    if (sortie230V) {
      if (p.rendementOnduleur != null && String(p.rendementOnduleur).trim() !== '') {
        const r = versNombre(p.rendementOnduleur);
        if (!Number.isFinite(r) || r <= 0.5 || r > 1) {
          return { ok: false, error: 'Rendement d’onduleur invalide : indiquez une valeur entre 0,5 et 1 (0,85 par défaut).' };
        }
        rendementOnduleur = r;
      } else {
        rendementOnduleur = CONSTANTES.RENDEMENT_ONDULEUR_DEFAUT;
      }
    }

    const consommationWhJour = versNombre(p.consommationWhJour);
    if (!Number.isFinite(consommationWhJour) || consommationWhJour <= 0) {
      return { ok: false, error: 'Consommation invalide : indiquez une consommation positive en Wh par jour.' };
    }

    const energieNominale = tensionV * capaciteAh;
    const energieUtile = energieNominale * profondeurUtile;
    const energieRestituee = energieUtile * rendementOnduleur;
    const heures = energieRestituee / consommationWhJour;
    const jours = Math.floor(heures / CONSTANTES.HEURES_PAR_JOUR);
    const heuresRestantes = arrondir(heures - jours * CONSTANTES.HEURES_PAR_JOUR, 1);
    const insuffisant = energieRestituee < consommationWhJour;

    let formule =
      tensionV + ' V × ' + arrondir(capaciteAh, 2) + ' Ah = ' + arrondir(energieNominale, 0) + ' Wh nominaux' +
      ' ; × ' + arrondir(profondeurUtile, 2) + ' (décharge utile) = ' + arrondir(energieUtile, 0) + ' Wh utiles' +
      (rendementOnduleur < 1
        ? ' ; × ' + arrondir(rendementOnduleur, 2) + ' (onduleur 230 V) = ' + arrondir(energieRestituee, 0) + ' Wh réellement disponibles'
        : ' ; sans onduleur (restitution en courant continu)') +
      ' ; ÷ ' + arrondir(consommationWhJour, 1) + ' Wh par jour = ' + arrondir(heures, 1) + ' heures d’autonomie.';

    return {
      ok: true,
      tensionV: arrondir(tensionV, 2),
      capaciteAh: arrondir(capaciteAh, 2),
      typeBatterie: typeBatterie,
      typeLabel: typeBatterie ? TYPES_BATTERIE[typeBatterie].label : 'profondeur de décharge personnalisée',
      profondeurUtile: arrondir(profondeurUtile, 3),
      sortie230V: sortie230V,
      rendementOnduleur: arrondir(rendementOnduleur, 2),
      consommationWhJour: arrondir(consommationWhJour, 1),
      energieNominaleWh: arrondir(energieNominale, 1),
      energieUtileWh: arrondir(energieUtile, 1),
      energieRestitueeWh: arrondir(energieRestituee, 1),
      heures: arrondir(heures, 1),
      jours: jours,
      heuresRestantes: heuresRestantes,
      insuffisant: insuffisant,
      alerte: insuffisant
        ? 'Énergie insuffisante : la batterie ne couvre pas même une journée de consommation. Réduisez les usages, ajoutez de l’énergie (panneaux solaires, une autre batterie) ou cherchez un point de recharge partagé.'
        : null,
      formule: formule
    };
  }

  /* ---------- Recharge solaire ---------- */

  /**
   * Production et recharge d'un panneau (ou assembly) solaire.
   * { puissanceCreteWc, heuresPleinSoleil, rendement, consommationWhJour, capaciteUtileWh }
   *
   * Champ facultatif (capaciteUtileWh, rendement) : null, undefined ou chaîne
   * vide = « non fourni » → valeur par défaut (rendement 0,75) ou pas de
   * recharge calculée (capacité). En revanche NaN, 'abc' ou une valeur négative
   * sont des saisies invalides et font échouer le calcul : la vue mappe ses
   * champs vides vers null, jamais vers NaN.
   */
  function solaire(params) {
    const p = params && typeof params === 'object' && !Array.isArray(params) ? params : {};

    const wc = versNombre(p.puissanceCreteWc);
    if (!Number.isFinite(wc) || wc <= 0 || wc > 100000) {
      return { ok: false, error: 'Puissance crête invalide : indiquez la puissance du panneau en watts-crête (Wc), par exemple 100, 200 ou 300.' };
    }
    const hps = versNombre(p.heuresPleinSoleil);
    if (!Number.isFinite(hps) || hps <= 0 || hps > 24) {
      return { ok: false, error: 'Heures de plein soleil invalides : indiquez entre 0,5 et 12 heures par jour (≈ 2 h en hiver, 4 à 5 h en été en France métropolitaine).' };
    }
    let rendement = CONSTANTES.RENDEMENT_SOLAIRES_DEFAUT;
    if (p.rendement != null && String(p.rendement).trim() !== '') {
      const r = versNombre(p.rendement);
      if (!Number.isFinite(r) || r <= 0 || r > 1) {
        return { ok: false, error: 'Rendement invalide : indiquez un rendement entre 1 % et 100 % (0,75 par défaut).' };
      }
      rendement = r;
    }
    const consommationWhJour = versNombre(p.consommationWhJour);
    if (!Number.isFinite(consommationWhJour) || consommationWhJour < 0) {
      return { ok: false, error: 'Consommation invalide : indiquez une consommation positive en Wh par jour (0 si vous ne faites que recharger une batterie).' };
    }

    const productionWhJour = wc * hps * rendement;

    const marge = 1e-9;
    const productionParPanneau100 = CONSTANTES.PUISSANCE_PANNEAU_REFERENCE_WC * hps * rendement;
    const panneaux100Wc = consommationWhJour > 0
      ? Math.max(1, Math.ceil(consommationWhJour / productionParPanneau100 - marge))
      : 0;

    const capaciteUtile = p.capaciteUtileWh == null || String(p.capaciteUtileWh).trim() === ''
      ? 0
      : versNombre(p.capaciteUtileWh);
    if (!Number.isFinite(capaciteUtile) || capaciteUtile < 0) {
      return { ok: false, error: 'Capacité de la batterie invalide : indiquez une capacité positive en Wh utiles (ou laissez le champ vide).' };
    }

    let heuresRecharge = null;
    let joursRecharge = null;
    if (capaciteUtile > 0) {
      heuresRecharge = arrondir(capaciteUtile / (wc * rendement), 1);
      joursRecharge = arrondir(capaciteUtile / productionWhJour, 2);
    }

    const deficit = consommationWhJour > 0 && productionWhJour < consommationWhJour;

    return {
      ok: true,
      puissanceCreteWc: arrondir(wc, 1),
      heuresPleinSoleil: arrondir(hps, 2),
      rendement: arrondir(rendement, 2),
      productionWhJour: arrondir(productionWhJour, 1),
      panneaux100Wc: panneaux100Wc,
      consommationWhJour: arrondir(consommationWhJour, 1),
      couverture: arrondir(consommationWhJour > 0 ? (productionWhJour / consommationWhJour) * 100 : 100, 0),
      deficit: deficit,
      capaciteUtileWh: arrondir(capaciteUtile, 1),
      heuresRecharge: heuresRecharge,
      joursRecharge: joursRecharge,
      formule:
        wc + ' Wc × ' + arrondir(hps, 2) + ' h de plein soleil × ' + arrondir(rendement, 2) + ' = ' +
        arrondir(productionWhJour, 0) + ' Wh par jour' +
        (heuresRecharge != null
          ? ' ; ' + arrondir(capaciteUtile, 0) + ' Wh utiles de batterie rechargés en ≈ ' + heuresRecharge + ' h de plein soleil (≈ ' + joursRecharge + ' jour' + (joursRecharge > 1 ? 's' : '') + ')'
          : '') + '.'
    };
  }

  const api = {
    SOURCES: SOURCES,
    CONSTANTES: CONSTANTES,
    TYPES_BATTERIE: TYPES_BATTERIE,
    PREREGLAGES: PREREGLAGES,
    arrondir: arrondir,
    consommation: consommation,
    autonomie: autonomie,
    solaire: solaire,
    normaliserAppareil: normaliserAppareil,
    normaliserTypeBatterie: normaliserTypeBatterie
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.Abri) root.Abri.energieCalc = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
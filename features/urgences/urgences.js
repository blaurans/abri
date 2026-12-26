/* ==========================================================================
   Abri — vue Urgences (volet « Urgences »).
   Numéros d'urgence configurables (clé urgences.numeros), carte d'urgence
   imprimable, métronome RCP (110/min) et protocoles des gestes qui sauvent.
   Aucun accès au DOM au chargement du script : la logique pure (validation,
   intervalle du métronome, ordonnanceur) est exportée pour les tests Node.
   ========================================================================== */
(function (root) {
  'use strict';

  const Abri = root.Abri;
  if (!Abri) return;

  const NUMEROS_KEY = 'urgences.numeros';

  /* ---------- Constantes médicales (sources citées dans SOURCES) ---------- */

  /* Rythme des compressions recommandé : 100 à 120 par minute
     (recommandations ERC/AHA). 110/min est le milieu de la fourchette. */
  const BPM_CPR = 110;
  const INTERVALLE_CPR_MS = 60000 / BPM_CPR; // ≈ 545,45 ms entre deux temps

  /* Clic du métronome : bip aigu sur le temps fort, bip grave sur le temps
     faible. Oscillateur très court : aucun fichier audio externe. */
  const FREQUENCE_TEMPS_FORT = 1320;
  const FREQUENCE_TEMPS_FAIBLE = 880;
  const DUREE_BIP = 0.05; // 50 ms

  const SOURCES = [
    { organisme: 'Santé publique France', titre: 'Numéros d’urgence : 112 (européen), 15 (SAMU), 17 (Police), 18 (Pompiers), 114 (par SMS)' },
    { organisme: 'Gouvernement de la Belgique', titre: 'Urgences : 112 (pompiers, ambulance) et 101 (police)' },
    { organisme: 'Confédération suisse', titre: 'Urgences en Suisse : 112, 117 (police), 118 (pompiers), 144 (ambulance), 145 (toxicologie)' },
    { organisme: 'Santé Québec', titre: 'Numéros d’urgence : 911 et Info-Santé 811' },
    { organisme: 'European Resuscitation Council', titre: 'Recommandations de réanimation : 100 à 120 compressions/thoraciques par minute' },
    { organisme: 'American Heart Association', titre: 'Réanimation cardio-pulmonaire : rythme des compressions 100 à 120 par minute' },
    { organisme: 'Croix-Rouge française', titre: 'Gestes qui sauvent : protection, alarme, secours — PLS, brûlure, étouffement, hémorragie' },
    { organisme: 'Sécurité civile', titre: 'Conduite à tenir en attendant les secours' }
  ];

  /* ---------- Numéros d'urgence : préréglages ---------- */

  function numerosFrance() {
    return [
      { label: 'Urgences — 112', numero: '112' },
      { label: 'SAMU — urgences médicales', numero: '15' },
      { label: 'Police — secours', numero: '17' },
      { label: 'Pompiers — secours', numero: '18' },
      { label: 'Urgences par SMS (sourds et malentendants)', numero: '114' }
    ];
  }

  function numerosBelgique() {
    return [
      { label: 'Urgences — 112 (pompiers, ambulance)', numero: '112' },
      { label: 'Police', numero: '101' }
    ];
  }

  function numerosSuisse() {
    return [
      { label: 'Police', numero: '117' },
      { label: 'Pompiers', numero: '118' },
      { label: 'Ambulance — urgences médicales', numero: '144' },
      { label: 'Toxicologie — intoxications (Tox Info Suisse)', numero: '145' }
    ];
  }

  function numerosQuebec() {
    return [
      { label: 'Urgences — police, pompiers, ambulance', numero: '911' },
      { label: 'Info-Santé (infirmière, 24 h/24)', numero: '811' },
      { label: 'Centre antipoison du Québec', numero: '1-800-463-5060' }
    ];
  }

  const PRESETS = {
    france: { label: 'France', construire: numerosFrance },
    belgique: { label: 'Belgique', construire: numerosBelgique },
    suisse: { label: 'Suisse', construire: numerosSuisse },
    quebec: { label: 'Canada / Québec', construire: numerosQuebec }
  };

  const PRESET_IDS = Object.keys(PRESETS);

  function presetDefaut() {
    return { presetId: 'france', numeros: numerosFrance() };
  }

  /**
   * Valide et normalise une liste de numéros.
   * Renvoie { ok: true, numeros: [{ label, numero }] } ou
   * { ok: false, error } avec un message d'erreur en français.
   */
  function validerNumeros(liste) {
    if (!Array.isArray(liste)) return { ok: false, error: 'La liste de numéros est manquante.' };
    if (liste.length === 0) return { ok: false, error: 'Ajoutez au moins un numéro.' };
    if (liste.length > 8) return { ok: false, error: 'Huit numéros au maximum.' };

    const numeros = [];
    const numerosVus = {};
    for (let i = 0; i < liste.length; i++) {
      const entree = liste[i] || {};
      const label = String(entree.label == null ? '' : entree.label).trim();
      const numero = String(entree.numero == null ? '' : entree.numero).trim();

      if (!label) return { ok: false, error: 'Chaque numéro doit avoir un libellé.' };
      if (label.length > 80) return { ok: false, error: 'Libellé trop long (80 caractères maximum).' };
      if (!numero) return { ok: false, error: 'Chaque numéro doit comporter un numéro de téléphone.' };

      /* Chiffres, espaces, points, tirets ; indicatif +xx accepté. Les numéros
         courts d'urgence (15, 17, 18, 112, 114, 911…) sont acceptés dès
         2 chiffres, les autres en comportent au moins 3. */
      if (!/^\+?\d[\d\s.\-]*\d$/.test(numero) && !/^\+?\d$/.test(numero)) {
        return { ok: false, error: 'Numéro invalide : « ' + numero + ' ». Chiffres, espaces, points et tirets uniquement.' };
      }
      const chiffres = numero.replace(/\D/g, '');
      const minimum = chiffres.length <= 3 ? 2 : 3;
      if (chiffres.length < minimum || chiffres.length > 15) {
        return { ok: false, error: 'Numéro « ' + numero + ' » : entre ' + minimum + ' et 15 chiffres attendus.' };
      }
      if (numerosVus[numero]) return { ok: false, error: 'Le numéro « ' + numero + ' » figure deux fois.' };
      numerosVus[numero] = true;

      numeros.push({ label: label, numero: numero });
    }
    return { ok: true, numeros: numeros };
  }

  /** Construit le href tel: d'un numéro (indicatif international si +xx). */
  function telHref(numero) {
    const brut = String(numero == null ? '' : numero).trim();
    if (!brut) return '';
    const chiffres = brut.replace(/\D/g, '');
    if (!chiffres) return '';
    return brut.charAt(0) === '+' ? 'tel:+' + chiffres : 'tel:' + chiffres;
  }

  function lireEtatNumeros() {
    const brut = Abri.store.get(NUMEROS_KEY, null);
    if (brut && typeof brut === 'object' && Array.isArray(brut.numeros)) {
      const presetId = PRESET_IDS.indexOf(brut.presetId) !== -1 ? brut.presetId : 'perso';
      const verifie = validerNumeros(brut.numeros);
      if (verifie.ok) return { presetId: presetId, numeros: verifie.numeros };
    }
    return presetDefaut();
  }

  function sauvierEtatNumeros(etat) {
    Abri.store.set(NUMEROS_KEY, { presetId: etat.presetId, numeros: etat.numeros });
  }

  /* ---------- Métronome RCP : logique pure ---------- */

  /** Intervalle entre deux temps (temps forts), en millisecondes. */
  function intervalleCpr(bpm) {
    const n = Number(bpm);
    return 60000 / (Number.isFinite(n) && n > 0 ? n : BPM_CPR);
  }

  /**
   * Compteur de compressions : le bpm donne directement le rythme des
   * compressions (110/min = 110 compressions/min), donc chaque temps du
   * métronome compte pour une compression. Les bips grave/aigu ne sont
   * qu'un accent rythmique.
   */
  function createurCompteur() {
    let total = 0;
    return {
      incrementer: function () { total += 1; return total; },
      reinitialiser: function () { total = 0; },
      valeur: function () { return total; }
    };
  }

  /** Libellé du compteur de compressions (zéro, une, plusieurs). */
  function libelleCompressions(n) {
    const total = Math.max(0, Math.floor(Number(n) || 0));
    return total === 0
      ? 'Aucune compression'
      : total + ' compression' + (total > 1 ? 's' : '') + ' au compteur';
  }

  /**
   * Crée un ordonnanceur de temps : tick() renvoie true une fois sur
   * `subdivision` temps (le temps fort, marqué par le bip aigu), false sinon.
   */
  function createurOrdonnanceur(subdivision) {
    const sub = Math.max(1, Math.floor(Number(subdivision) || 1));
    let compteur = 0;
    return function tick() {
      compteur += 1;
      /* Le premier temps est un temps fort (bip aigu). */
      return (compteur - 1) % sub === 0;
    };
  }

  /**
   * Ordonnanceur de métronome, indépendant de l'audio : il planifie chaque
   * temps et rappelle onTick({ temps, fort }). La référence horaire est
   * `getContexte` (AudioContext.currentTime) ou `horloge` (ms) sinon.
   */
  function createurMetronome(opts) {
    const o = opts || {};
    const bpm = Number(o.bpm) > 0 ? Number(o.bpm) : BPM_CPR;
    const subdivision = Math.max(1, Math.floor(Number(o.subdivision) || 2));
    const onTick = typeof o.onTick === 'function' ? o.onTick : function () {};
    const getContexte = typeof o.getContexte === 'function' ? o.getContexte : null;
    const horloge = typeof o.horloge === 'function' ? o.horloge : function () { return Date.now(); };
    const planifier = typeof o.planifier === 'function'
      ? o.planifier
      : function (fn, delai) { return setTimeout(fn, delai); };
    const annulerPlan = typeof o.annulerPlan === 'function'
      ? o.annulerPlan
      : function (id) { clearTimeout(id); };

    const periode = 60 / bpm; // secondes entre deux temps
    let temps = 0;
    let prochainTemps = 0;
    let reference = 0;
    let identifiant = null;
    let actif = false;
    const ordon = createurOrdonnanceur(subdivision);

    function maintenant() {
      const ctx = getContexte ? getContexte() : null;
      return ctx ? ctx.currentTime : horloge() / 1000;
    }

    function planifierSuivant() {
      let delta = reference + prochainTemps * periode - maintenant();
      if (delta < -periode / 2) {
        /* Retard accumulé : on repart au temps suivant plutôt que de rattraper. */
        temps += 1;
        prochainTemps = temps;
        reference = maintenant() - 0.05;
        delta = 0;
      }
      identifiant = planifier(function () {
        if (!actif) return;
        temps += 1;
        prochainTemps = temps;
        onTick({ temps: temps, fort: ordon(), when: maintenant() });
        planifierSuivant();
      }, Math.max(0, delta * 1000));
    }

    return {
      bpm: bpm,
      subdivision: subdivision,
      intervalleMs: 60000 / bpm,
      estActif: function () { return actif; },
      demarrer: function () {
        if (actif) return;
        actif = true;
        temps = 0;
        prochainTemps = 0;
        reference = maintenant() + 0.08; // léger pré-délai pour le premier temps
        planifierSuivant();
      },
      arreter: function () {
        actif = false;
        if (identifiant != null) {
          annulerPlan(identifiant);
          identifiant = null;
        }
      }
    };
  }

  /**
   * Métronome audio : un clic très court par temps via un oscillateur
   * (aucun fichier externe). Sans AudioContext disponible, retombe en
   * mode visuel seul (le pulse continue d'être appelé par onBeat).
   */
  function creerMetronomeAudio(opts) {
    const o = opts || {};
    let contexte = null;
    let master = null;
    let volume = Number.isFinite(Number(o.volume)) ? Math.min(1, Math.max(0, Number(o.volume))) : 0.6;
    let muet = o.muet === true;

    const m = createurMetronome({
      bpm: o.bpm,
      subdivision: o.subdivision,
      getContexte: function () { return contexte; },
      horloge: function () { return Date.now(); },
      onTick: function (info) {
        const visuel = typeof o.onBeat === 'function' ? o.onBeat : function () {};
        visuel(info);
        if (!contexte || muet || contexte.state === 'closed') return;
        const t = Math.max(info.when, contexte.currentTime + 0.005);
        const osc = contexte.createOscillator();
        const enveloppe = contexte.createGain();
        const niveau = (info.fort ? 0.5 : 0.25) * volume * 0.4;
        osc.type = 'square';
        osc.frequency.setValueAtTime(info.fort ? FREQUENCE_TEMPS_FORT : FREQUENCE_TEMPS_FAIBLE, t);
        enveloppe.gain.setValueAtTime(0.0001, t);
        enveloppe.gain.exponentialRampToValueAtTime(Math.max(0.0002, niveau), t + 0.004);
        enveloppe.gain.exponentialRampToValueAtTime(0.0001, t + DUREE_BIP);
        osc.connect(enveloppe);
        enveloppe.connect(master);
        osc.start(t);
        osc.stop(t + DUREE_BIP + 0.02);
      }
    });

    return {
      bpm: m.bpm,
      intervalleMs: m.intervalleMs,
      estActif: m.estActif,
      /* Renvoie true si le clic est audible, false en mode visuel seul. */
      demarrer: function () {
        if (contexte == null) {
          const Ctx = (typeof AudioContext !== 'undefined') && AudioContext
            ? AudioContext
            : (typeof webkitAudioContext !== 'undefined' ? webkitAudioContext : null);
          if (Ctx) {
            try {
              contexte = new Ctx();
              master = contexte.createGain();
              master.gain.value = 1;
              master.connect(contexte.destination);
            } catch (e) {
              contexte = null;
              master = null;
            }
          }
        }
        if (contexte && contexte.state === 'suspended' && typeof contexte.resume === 'function') {
          try { contexte.resume(); } catch (e) { /* repris au prochain démarrer */ }
        }
        m.demarrer();
        return contexte != null && !muet;
      },
      arreter: function () { m.arreter(); },
      /* Ferme le contexte (démontage de la vue). */
      detruire: function () {
        m.arreter();
        if (contexte && typeof contexte.close === 'function' && contexte.state !== 'closed') {
          try { contexte.close(); } catch (e) { /* déjà fermé */ }
        }
        contexte = null;
        master = null;
      },
      setVolume: function (v) {
        const n = Number(v);
        volume = Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0.6;
      },
      setMuet: function (v) { muet = v === true; },
      aDuSon: function () { return contexte != null && !muet; }
    };
  }

  /* ---------- Protocoles des gestes qui sauvent ---------- */
  /* Rappels issus des recommandations publiques (Croix-Rouge française, ERC,
     Santé publique France, sécurité civile). Ces rappels ne remplacent ni une
     formation ni les consignes des secours téléphonés. */

  const PROTOCOLES = [
    {
      id: 'arret-cardiaque',
      titre: 'Arrêt cardiaque de l’adulte',
      quand: 'La personne ne répond pas et ne respire pas, ou ne respire que très anormalement (halètement, grognements).',
      danger: 'Vérifiez d’abord qu’il n’y a aucun danger pour vous (circulation, électricité, feu, gaz). Ne déplacez la victime que si le lieu est dangereux.',
      alerte: 'Une personne qui ne respire pas normalement est en arrêt cardiaque : chaque minute compte. Alertez, puis commencez les compressions.',
      etapes: [
        'Protection : écartez le danger, puis vérifiez si la personne répond en lui parlant et en lui tapotant doucement les épaules.',
        'Alarme : faites appeler le 15, le 18 ou le 112 (114 par SMS si vous ne pouvez pas parler) et demandez un défibrillateur (DAE). Restez en ligne : l’opérateur guide.',
        'Examen : penchez-vous vers elle, regardez, écoutez et sentez sa respiration pendant 10 secondes. Pas de respiration ou respiration anormale : arrêt cardiaque.',
        'Position : allongez-la sur le dos, sur une surface dure, et agenouillez-vous près de sa poitrine.',
        'Compressions : posez la base d’une main au centre du bas du sternum, l’autre main par-dessus, doigts entrelacés, bras tendus, épaules à la verticale des mains.',
        'Profondeur et rythme : enfoncez d’au moins 5 cm (5 à 6 cm), à environ 110 compressions par minute (fourchette recommandée : 100 à 120). Le métronome de cet outil donne le rythme.',
        'Relâchement : laissez le thorax remonter complètement entre chaque compression, sans décoller les mains.',
        'Insufflations (si vous êtes formé(e)) : 30 compressions puis 2 insufflations de 1 seconde chacune, en voyant le thorax se soulever. Sinon, compressions seules, sans interruption.',
        'Relève : échangez avec un second secouriste toutes les 2 minutes pour éviter la fatigue, avec une interruption minimale.',
        'DAE : dès son arrivée, allumez-le et suivez ses instructions ; il analyse le rythme et guide les compressions.',
        'Continuez jusqu’à l’arrivée des secours ou jusqu’à ce que la personne respire normalement.'
      ],
      sources: [
        'European Resuscitation Council — Recommandations de réanimation (100–120/min, 5–6 cm chez l’adulte)',
        'Croix-Rouge française — Gestes qui sauvent : alarme et réanimation'
      ]
    },
    {
      id: 'hemorragie',
      titre: 'Hémorragie externe',
      quand: 'Saignement abondant qui coule, qui gicle ou qui trempe les vêtements et le sol.',
      danger: 'Protégez-vous si possible (gants, film plastique, sac propre) et évitez le contact direct avec le sang.',
      alerte: 'Une hémorragie non maîtrisée met la vie en danger en quelques minutes : compressez immédiatement, très fort.',
      etapes: [
        'Faites allonger ou asseoir la victime selon ce qu’elle supporte, et appelez le 15, le 18 ou le 112.',
        'Découvrez la plaie pour identifier le point de saignement ; retirez bijoux et vêtements serrés à proximité.',
        'Compression directe : posez le plat de la main, un pansement stérile ou un linge propre directement sur la plaie, et appuyez fort sans relâcher.',
        'Si le premier linge trempe, ne l’enlevez pas : empilez un linge par-dessus et continuez à appuyer.',
        'Panchez si vous avez de quoi faire : serrez autour de la compression pour entretenir la pression.',
        'Garrot : en dernier recours seulement, si un membre saigne abondamment et que la compression directe est insuffisante. Notez l’heure de pose et ne le desserrez jamais : ce sont les secours qui s’en chargent.',
        'Surveillez la victime : pâleur, peau froide et moite, somnolence sont des signes de choc — allongez-la, couvrez-la et surveillez sa respiration.',
        'Ne retirez jamais un objet planté dans la plaie : compressez autour et laissez les secours décider.'
      ],
      sources: [
        'Croix-Rouge française — Gestes qui sauvent : hémorragie',
        'Sécurité civile — Compression directe et garrot'
      ]
    },
    {
      id: 'etouffement',
      titre: 'Étouffement de l’adulte',
      quand: 'La personne ne peut plus parler, tousser ni respirer ; elle porte les mains à la gorge, le visage rougit puis pâlit.',
      danger: 'N’essayez pas de retirer l’objet avec le doigt à l’aveugle : vous risquez de le repousser plus profondément.',
      alerte: 'Tant que la personne tousse, encouragez-la à tousser : la toux est le meilleur moyen d’éliminer l’obstruction.',
      etapes: [
        'Obstruction partielle (elle tousse, elle parle) : encouragez-la à tousser fort, ne tapez pas dans le dos, restez auprès d’elle ; appelez le 15 si la situation s’aggrave.',
        'Obstruction complète (plus aucun bruit aérien, plus de parole) : faites alerter le 15, le 18 ou le 112 pendant que vous agissez.',
        'Penchez-la en avant, soutenez sa poitrine d’une main, et donnez 5 claques fermes entre les omoplates avec le plat de l’autre main.',
        'Si rien ne sort : placez-vous derrière elle, bras autour de sa taille, poing fermé au-dessus du nombril sous le sternum, et pratiquez 5 compressions abdominales vers l’intérieur et vers le haut.',
        'Alternez 5 claques dorsales et 5 compressions abdominales jusqu’à ce que l’objet sorte ou que la personne perde connaissance.',
        'Si elle s’effondre : allongez-la sur le sol, appelez les secours si ce n’est pas fait, et commencez la réanimation ; regardez dans la bouche à chaque cycle et retirez l’objet seulement s’il est visible.',
        'Femme enceinte ou personne obèse : compressez le bas du sternum (comme un massage cardiaque) plutôt que l’abdomen.'
      ],
      sources: [
        'Croix-Rouge française — Gestes qui sauvent : étouffement',
        'Santé publique France — recommandations d’alerte'
      ]
    },
    {
      id: 'perte-connaissance',
      titre: 'Perte de connaissance — position latérale de sécurité',
      quand: 'La personne ne répond pas mais respire normalement.',
      danger: 'Ne donnez jamais à boire ni de médicament à une personne inconsciente. En cas de chute ou d’accident, ne moviez pas la tête et le cou sauf danger immédiat.',
      alerte: 'Une personne inconsciente qui respire peut vomir : la PLS maintient ses voies respiratoires dégagées.',
      etapes: [
        'Vérifiez la conscience : parlez-lui, tapotez ses épaules. Faites alerter le 15, le 18 ou le 112.',
        'Ouvrez les voies aériennes : inclinez doucement la tête en arrière en soulevant le menton, sans appuyer sur la partie molle sous le menton.',
        'Observez, écoutez et sentez la respiration pendant 10 secondes : elle doit être normale.',
        'PLS — agenouillez-vous près d’elle : le bras le plus proche de vous à angle droit, paume vers le haut ; dos de l’autre main contre sa joue ; pliez la jambe éloignée et faites-la rouler vers vous d’un seul mouvement ; bouche ouverte vers le sol.',
        'Couvrez-la et surveillez sa respiration en continu jusqu’à l’arrivée des secours.',
        'Si elle cesse de respirer : remettez-la sur le dos et commencez la réanimation (voir « Arrêt cardiaque »).',
        'Suspicion de traumatisme du crâne ou de la colonne : ne la roulez pas, couvrez-la, surveillez sa respiration et suivez les consignes des secours au téléphone.'
      ],
      sources: [
        'Croix-Rouge française — Gestes qui sauvent : position latérale de sécurité',
        'Sécurité civile — PLS'
      ]
    },
    {
      id: 'brulure',
      titre: 'Brûlure',
      quand: 'Peau rouge et douloureuse, cloques, ou brûlure profonde (peau blanchâtre, noirâtre, indolore) après chaleur, produit chimique, électricité ou soleil.',
      danger: 'Brûlure électrique : ne touchez pas la victime avant d’avoir coupé le courant. Brûlure chimique : protégez vos mains et retirez les vêtements souillés, sauf s’ils collent à la peau.',
      alerte: 'Refroidissez au plus vite : eau tempérée (15 à 25 °C), au moins 15 minutes, dès les premières secondes.',
      etapes: [
        'Éloignez la source de chaleur ou coupez-la ; aérez en cas de gaz ou de vapeurs.',
        'Refroidissez la brûlure à l’eau tempérée du robinet (15 à 25 °C, jamais glacée) pendant au moins 15 minutes, à environ 15 cm de la peau.',
        'Retirez bagues, montres et vêtements non collés à la peau, avant que la zone ne gonfle.',
        'Ne percez jamais les cloques et n’appliquez rien : ni beurre, ni huile, ni dentifrice, ni glace.',
        'Couvrez ensuite d’un linge propre et non adhérent, sans serrer.',
        'Appelez le 15 si la brûlure est plus grande que la paume de la victime, si elle touche le visage, le cou, les mains, les pieds, les articulations ou les parties génitales, si elle est profonde, électrique ou chimique, ou si la victime est un nourrisson, un enfant ou une personne âgée.',
        'Surveillez la victime : pâleur, froid et somnolence peuvent signaler un choc ; couvrez-la et rassurez-la en attendant les secours.'
      ],
      sources: [
        'Croix-Rouge française — Gestes qui sauvent : brûlure (eau tempérée 15–25 °C, au moins 15 minutes)',
        'Santé publique France — brûlures : gestes recommandés'
      ]
    },
    {
      id: 'hypothermie',
      titre: 'Hypothermie',
      quand: 'Corps froid, frissons, chair de poule, engourdissement, puis confusion, lenteur des gestes et somnolence après le froid ou la pluie.',
      danger: 'Ne frottez pas la peau, ne placez pas de chaleur vive (bouillotte brûlante) directement et ne donnez jamais d’alcool : ces gestes aggravent l’hypothermie.',
      alerte: 'Si la personne devient somnolente, raide ou perd connaissance : couvrez-la, appelez le 15 ou le 112 et cessez de la réchauffer activement.',
      etapes: [
        'Mettez la personne à l’abri du froid, du vent et de l’humidité.',
        'Retirez les vêtements mouillés et gelés et remplacez-les par des vêtements secs ou une couverture.',
        'Couvrez bien, tête comprise : une couverture de survie doit envelopper entièrement la personne ; un bonnet aide beaucoup.',
        'Si la personne est bien consciente et capable de boire : donnez une boisson chaude et sucrée, sans alcool.',
        'Allongez-la et ne la faites pas marcher si elle est confuse ou très faible : l’effort peut aggraver la chute de température.',
        'Si elle ne répond plus mais respire : placez-la en PLS (voir la fiche correspondante), couvrez-la et appelez le 15 ou le 112.',
        'N’appliquez pas de chaleur vive sur les membres froids : un réchauffement brutal peut provoquer un effondrement.'
      ],
      sources: [
        'Santé publique France — hypothermie : signes et conduite à tenir',
        'Croix-Rouge française — Gestes qui sauvent : exposition au froid'
      ]
    },
    {
      id: 'convulsions',
      titre: 'Convulsions et crise d’épilepsie',
      quand: 'Secouvements involontaires du corps, raideur, perte de conscience, regard figé, mastication.',
      danger: 'N’essayez pas d’ouvrir la bouche de force ni de mettre un objet entre les dents : c’est dangereux pour la victime comme pour vous.',
      alerte: 'Une crise qui dure plus de 5 minutes, ou des crises qui se suivent sans reprise de conscience : ce sont des urgences vitales.',
      etapes: [
        'Protégez la tête : glissez un vêtement plié ou un coussin sous elle et éloignez les objets durs ou tranchants autour d’elle.',
        'Desserrez les vêtements serrés autour du cou ; ne mettez rien dans sa bouche.',
        'Ne retenez pas ses mouvements par la force : laissez la crise se dérouler et chronométrez sa durée si possible.',
        'À la fin de la crise, quand elle se détend : mettez-la en PLS si elle est inconsciente mais respire ; sinon, surveillez sa respiration.',
        'Rassurez-la et restez avec elle jusqu’à reprise complète : confusion et fatigue sont normales après une crise.',
        'Appelez le 15 ou le 112 si : la crise dure plus de 5 minutes, si les crises se suivent, si la personne est enceinte, diabétique ou blessée, ou si elle ne reprend pas conscience.'
      ],
      sources: [
        'Croix-Rouge française — Gestes qui sauvent : crise d’épilepsie',
        'Santé publique France — épilepsie : conduite à tenir'
      ]
    },
    {
      id: 'intoxication',
      titre: 'Intoxication et ingestion',
      quand: 'Ingestion de produit ménager, de médicament, de plante ou de substance inconnue ; exposition à un gaz (monoxyde de carbone) ou à un produit toxique.',
      danger: 'Gaz et monoxyde de carbone : ne pénétrez pas dans le local sans aérer ni protection — appelez d’abord les secours. N’administrez ni lait ni « remède » sans avis médical.',
      alerte: 'Gardez l’emballage ou identifiez le produit : les secours et le centre antipoison ont besoin de savoir de quoi il s’agit.',
      etapes: [
        'Éloignez la personne de la source : sortez-la du local gazé, aérez, retirez les vêtements souillés si la peau a été touchée.',
        'Appelez immédiatement le 15 ou le 112, ou le centre antipoison de votre pays (France : 01 45 42 59 59 ; Belgique : 070 245 245 ; Québec : 1 800 463-5060).',
        'Rapportez le produit ou son emballage, ou décrivez ce qui a été avalé, la quantité et l’heure.',
        'Si la personne est consciente : suivez exactement les conseils donnés au téléphone ; ne la faites pas vomir, sauf indication du centre antipoison.',
        'Si elle est inconsciente mais respire : PLS, couvrez-la, restez auprès d’elle.',
        'Si elle ne respire plus : commencez la réanimation (voir « Arrêt cardiaque »).',
        'Projection sur les yeux ou la peau : rincez à l’eau douce pendant plusieurs minutes, sans frotter, puis appelez les secours.'
      ],
      sources: [
        'Centres antipoison — France : 01 45 42 59 59 ; Belgique : 070 245 245 ; Québec : 1 800 463-5060',
        'Croix-Rouge française — Gestes qui sauvent : intoxication'
      ]
    }
  ];

  const PROFIL = {
    id: 'urgences',
    label: 'Urgences',
    icon: 'alert',
    group: 'decouvrir',
    order: 20,
    description: 'Gestes qui sauvent, métronome RCP et numéros utiles',
    keywords: ['secours', 'samu', 'rcp', '112', 'premiers secours']
  };

  /* ==========================================================================
     Rendu (DOM uniquement dans mount et les gestionnaires d'événements).
     ========================================================================== */

  /* ---------- Numéros d'urgence ---------- */

  function carteNumeros(etat) {
    const ui = Abri.ui;
    const zonePays = ui.h('div', { class: 'chips' });
    const zoneLignes = ui.h('div', { class: 'urgences-numeros' });
    const zoneErreur = ui.h('div', { class: 'urgences-erreur', role: 'alert' });

    function majErreur() {
      const verif = validerNumeros(etat.numeros);
      zoneErreur.textContent = verif.ok ? '' : verif.error;
    }

    function rendre() {
      ui.clear(zonePays);
      PRESET_IDS.forEach(function (id) {
        zonePays.appendChild(ui.h('button', {
          type: 'button', class: 'chip', 'aria-pressed': String(etat.presetId === id),
          text: PRESETS[id].label,
          onClick: function () {
            etat.presetId = id;
            etat.numeros = PRESETS[id].construire();
            sauvierEtatNumeros(etat);
            rendre();
          }
        }));
      });
      zonePays.appendChild(ui.h('button', {
        type: 'button', class: 'chip', 'aria-pressed': String(etat.presetId === 'perso'),
        text: 'Personnalisé',
        onClick: function () {
          etat.presetId = 'perso';
          sauvierEtatNumeros(etat);
          rendre();
        }
      }));

      ui.clear(zoneLignes);
      etat.numeros.forEach(function (n, i) {
        const lien = ui.h('a', {
          class: 'btn btn-ghost btn-icon btn-small', href: telHref(n.numero),
          'aria-label': 'Appeler « ' + (n.label || 'numéro') + ' » (' + n.numero + ')'
        }, ui.h('span', { html: ui.icon('phone', 16) }));
        const champLabel = ui.h('input', {
          type: 'text', value: n.label, 'aria-label': 'Libellé du numéro ' + (i + 1),
          onInput: function () {
            n.label = champLabel.value;
            sauvierEtatNumeros(etat);
            lien.href = telHref(n.numero);
            lien.setAttribute('aria-label', 'Appeler « ' + (n.label || 'numéro') + ' » (' + n.numero + ')');
            majErreur();
          }
        });
        const champNumero = ui.h('input', {
          type: 'text', value: n.numero, inputmode: 'tel', 'aria-label': 'Numéro de téléphone ' + (i + 1),
          onInput: function () {
            n.numero = champNumero.value;
            sauvierEtatNumeros(etat);
            lien.href = telHref(n.numero);
            lien.setAttribute('aria-label', 'Appeler « ' + (n.label || 'numéro') + ' » (' + n.numero + ')');
            majErreur();
          }
        });
        zoneLignes.appendChild(ui.h('div', { class: 'urgence-numero-ligne' },
          ui.h('div', { class: 'field' }, champLabel),
          ui.h('div', { class: 'input-group' }, champNumero, lien),
          ui.h('button', {
            type: 'button', class: 'icon-btn', 'aria-label': 'Supprimer ce numéro',
            onClick: function () {
              etat.numeros.splice(i, 1);
              etat.presetId = 'perso';
              sauvierEtatNumeros(etat);
              rendre();
            }
          }, ui.h('span', { html: ui.icon('trash', 16) }))
        ));
      });

      const boutonAjout = ui.h('button', {
        type: 'button', class: 'btn btn-ghost btn-small mt-1',
        onClick: function () {
          if (etat.numeros.length >= 8) {
            ui.toast('Huit numéros au maximum.');
            return;
          }
          etat.numeros.push({ label: '', numero: '' });
          etat.presetId = 'perso';
          sauvierEtatNumeros(etat);
          rendre();
        }
      }, ui.h('span', { html: ui.icon('plus', 15) }), ui.h('span', { text: 'Ajouter un numéro' }));

      if (etat.numeros.length >= 8) {
        boutonAjout.disabled = true;
        boutonAjout.setAttribute('aria-disabled', 'true');
        boutonAjout.title = 'Limite atteinte : huit numéros au maximum.';
        zoneLignes.appendChild(ui.h('p', {
          class: 'small muted mt-1',
          text: 'Limite atteinte : huit numéros au maximum. Supprimez un numéro pour en ajouter un autre.'
        }));
      }
      zoneLignes.appendChild(boutonAjout);

      majErreur();
    }

    rendre();

    return ui.h('section', { class: 'card urgences-carte' },
      ui.h('div', { class: 'urgences-carte-head' },
        ui.h('span', { class: 'card-icon', html: ui.icon('phone', 21) }),
        ui.h('div', {},
          ui.h('h2', { class: 'urgences-titre', text: 'Numéros d’urgence' }),
          ui.h('p', { class: 'muted small', text: 'Choisissez le préréglage de votre pays, puis adaptez les libellés et les numéros si besoin. Le 112 fonctionne partout dans l’Union européenne.' })
        )
      ),
      zonePays,
      ui.h('div', { class: 'mt-2' }, zoneLignes),
      zoneErreur,
      ui.h('p', { class: 'small muted mt-2', text: 'En l’absence de réseau mobile, un appel d’urgence peut emprunter un autre réseau disponible. En France, le 114 reçoit les SMS des personnes sourdes ou malentendantes. Vérifiez les numéros officiels de votre pays : en cas de doute, composez le 112.' })
    );
  }

  /* ---------- Carte d'urgence imprimable ---------- */

  function carteUrgence(etat) {
    const ui = Abri.ui;
    const lignes = etat.numeros.map(function (n) {
      return ui.h('div', { class: 'urgence-carte-ligne' },
        ui.h('span', { class: 'urgence-carte-numero', text: n.numero || '—' }),
        ui.h('span', { class: 'urgence-carte-label', text: n.label || ' ' })
      );
    });

    const champs = ['Adresse', 'Point de rassemblement', 'Contact (nom et numéro)', 'Allergies, traitements, besoins particuliers', 'Animaux'];

    return ui.h('section', { class: 'card urgences-carte' },
      ui.h('div', { class: 'urgences-carte-head' },
        ui.h('span', { class: 'card-icon', html: ui.icon('print', 21) }),
        ui.h('div', {},
          ui.h('h2', { class: 'urgences-titre', text: 'Carte d’urgence' }),
          ui.h('p', { class: 'muted small', text: 'Imprimez-la et gardez-la sur vous ou dans un lieu visible. Complétez les champs à la main.' })
        )
      ),
      ui.h('div', { class: 'btn-row mt-2 no-print' },
        ui.h('button', {
          type: 'button', class: 'btn btn-ghost btn-small',
          onClick: function () { if (typeof window !== 'undefined' && window.print) window.print(); }
        }, ui.h('span', { html: ui.icon('print', 16) }), ui.h('span', { text: 'Imprimer' })),
        ui.h('a', { class: 'btn btn-ghost btn-small', href: '#/plan' },
          ui.h('span', { html: ui.icon('users', 16) }), ui.h('span', { text: 'Plan familial' }))
      ),
      ui.h('div', { class: 'urgence-carte-imprimable' },
        ui.h('h3', { class: 'urgence-carte-titre', text: 'Abri — Carte d’urgence' }),
        ui.h('div', { class: 'urgence-carte-numeros' }, lignes),
        ui.h('div', { class: 'urgence-carte-champs' },
          champs.map(function (libelle) {
            return ui.h('div', { class: 'urgence-champ' },
              ui.h('span', { class: 'urgence-champ-label', text: libelle }),
              ui.h('span', { class: 'urgence-champ-trait', 'aria-hidden': 'true' })
            );
          })
        )
      )
    );
  }

  /* ---------- Métronome RCP ---------- */

  function carteMetronome() {
    const ui = Abri.ui;
    const bpmDefaut = BPM_CPR;

    const zones = {
      bpm: ui.h('input', { id: 'urgences-bpm', type: 'number', min: 60, max: 160, step: 1, value: String(bpmDefaut), 'aria-label': 'Rythme en battements par minute' }),
      son: ui.h('input', { id: 'urgences-son', type: 'checkbox', checked: true }),
      volume: ui.h('input', { id: 'urgences-volume', type: 'range', min: 0, max: 100, step: 5, value: '60', 'aria-label': 'Volume du clic' }),
      mode: ui.h('select', { id: 'urgences-mode', 'aria-label': 'Mode de compression' }),
      btn: ui.h('button', { type: 'button', class: 'btn btn-primary', text: 'Démarrer' })
    };
    zones.mode.appendChild(ui.h('option', { value: '30-2', text: '30 compressions pour 2 insufflations (formés)' }));
    zones.mode.appendChild(ui.h('option', { value: 'continue', text: 'Compression seule continue (non formé)' }));

    const pulse = ui.h('span', { class: 'urgences-pulse', 'aria-hidden': 'true' });
    const etatTexte = ui.h('div', { class: 'urgences-metro-etat', role: 'status', 'aria-live': 'polite' });
    const compteur = ui.h('div', { class: 'urgences-compteur small muted', text: 'Aucune compression' });

    /* Le bpm est directement le rythme des compressions (110/min = 110
       compressions/min) : chaque temps du métronome compte pour une
       compression ; les bips grave/aigu restent purement rythmiques. */
    const comptage = createurCompteur();
    let running = false;

    function majCompteur() {
      compteur.textContent = libelleCompressions(comptage.valeur());
    }

    function creerAvec(bpm) {
      return creerMetronomeAudio({
        bpm: bpm,
        subdivision: 2,
        volume: Number(zones.volume.value) / 100,
        muet: !zones.son.checked,
        onBeat: function () {
          pulse.classList.remove('is-active');
          void pulse.offsetWidth; // relance l'animation CSS
          pulse.classList.add('is-active');
          comptage.incrementer();
          majCompteur();
        }
      });
    }

    let metro = creerAvec(bpmDefaut);

    function bpmChoisi() {
      const brut = Number(zones.bpm.value);
      const borne = Number.isFinite(brut) ? Math.min(160, Math.max(60, Math.round(brut))) : bpmDefaut;
      zones.bpm.value = String(borne);
      return borne;
    }

    zones.bpm.addEventListener('input', function () {
      if (running) {
        /* Redémarre le métronome au nouveau rythme. */
        const nouveau = creerAvec(bpmChoisi());
        metro.arreter();
        metro.detruire();
        metro = nouveau;
        metro.demarrer();
      }
      etatTexte.textContent = running
        ? 'En marche — ' + bpmChoisi() + ' compressions par minute (intervalle ' + Math.round(intervalleCpr(bpmChoisi())) + ' ms).'
        : 'Prêt — ' + bpmChoisi() + ' compressions par minute (intervalle ' + Math.round(intervalleCpr(bpmChoisi())) + ' ms).';
    });
    zones.son.addEventListener('change', function () { metro.setMuet(!zones.son.checked); });
    zones.volume.addEventListener('input', function () { metro.setVolume(Number(zones.volume.value) / 100); });

    zones.btn.addEventListener('click', function () {
      if (!running) {
        running = true;
        comptage.reinitialiser();
        majCompteur();
        metro.detruire(); // ferme un contexte audio éventuel restant
        metro = creerAvec(bpmChoisi());
        const audible = metro.demarrer();
        zones.btn.textContent = 'Arrêter';
        zones.btn.setAttribute('aria-label', 'Arrêter le métronome');
        etatTexte.textContent = audible
          ? 'En marche — ' + metro.bpm + '/min. Suivez le clic et le pulse.'
          : 'En marche (mode visuel seul, aucun son disponible) — ' + metro.bpm + '/min.';
      } else {
        running = false;
        /* detruire(), pas seulement arreter() : ferme le contexte audio pour
           qu'aucun ne subsiste après plusieurs cycles démarrer/arrêter. */
        metro.detruire();
        zones.btn.textContent = 'Démarrer';
        zones.btn.setAttribute('aria-label', 'Démarrer le métronome');
        etatTexte.textContent = 'Arrêté après ' + libelleCompressions(comptage.valeur()).replace(' au compteur', '') + '.';
      }
    });

    etatTexte.textContent = 'Prêt — ' + bpmDefaut + ' compressions par minute (intervalle ' + Math.round(INTERVALLE_CPR_MS) + ' ms).';

    return {
      carte: ui.h('section', { class: 'card urgences-carte urgences-metro' },
        ui.h('div', { class: 'urgences-carte-head' },
          ui.h('span', { class: 'card-icon', html: ui.icon('heart', 21) }),
          ui.h('div', {},
            ui.h('h2', { class: 'urgences-titre', text: 'Métronome RCP' }),
            ui.h('p', { class: 'muted small', text: 'Donne le rythme des compressions : ' + BPM_CPR + ' par minute, au milieu de la fourchette recommandée de 100 à 120. Un bip grave annonce le temps, un bip aigu le temps fort.' })
          )
        ),
        ui.h('div', { class: 'urgences-metro-zone mt-2' },
          pulse,
          ui.h('div', { class: 'urgences-metro-info' }, etatTexte, compteur)
        ),
        ui.h('div', { class: 'form-grid mt-2' },
          ui.h('div', { class: 'field' },
            ui.h('label', { for: 'urgences-bpm', text: 'Rythme (battements/min)' }),
            zones.bpm,
            ui.h('div', { class: 'field-hint', text: 'Fourchette recommandée : 100 à 120 compressions par minute. Le réglage par défaut, 110/min, est le milieu.' })
          ),
          ui.h('div', { class: 'field' },
            ui.h('label', { for: 'urgences-mode', text: 'Mode de compression' }),
            zones.mode,
            ui.h('div', { class: 'field-hint', text: 'Compression seule continue si vous n’êtes pas formé(e) aux insufflations : compressez sans vous arrêter.' })
          )
        ),
        ui.h('div', { class: 'flex flex-wrap items-center gap-2 mt-2 no-print' },
          zones.btn,
          ui.h('label', { class: 'check', for: 'urgences-son' }, zones.son, ui.h('span', { text: 'Clic sonore' })),
          ui.h('div', { class: 'urgences-volume' },
            ui.h('label', { class: 'small muted', for: 'urgences-volume', text: 'Volume' }),
            zones.volume
          )
        ),
        ui.callout({
          tone: 'info',
          title: 'Pas de son ? Le mode visuel suffit',
          text: 'Si votre appareil ne produit aucun son, le pulse visuel continue de marquer le rythme : la compression suit chaque flash. Vous pouvez aussi compter à voix haute entre chaque compression.'
        }),
        ui.callout({
          tone: 'warn',
          title: 'Rappel',
          text: 'Chez l’adulte : enfoncez le thorax d’au moins 5 à 6 cm et laissez-le remonter complètement entre chaque compression. Ce métronome est une aide au rythme : il ne remplace ni une formation ni les consignes des secours.'
        })
      ),
      detruire: function () {
        running = false;
        metro.arreter();
        metro.detruire();
      }
    };
  }

  /* ---------- Protocoles ---------- */

  function carteProtocoles() {
    const ui = Abri.ui;
    const conteneur = ui.h('div', { class: 'urgences-protocoles' });

    PROTOCOLES.forEach(function (p) {
      const etapes = ui.h('ol', { class: 'steps' }, p.etapes.map(function (e) { return ui.h('li', { text: e }); }));
      const sources = ui.h('ul', { class: 'bullets small muted' },
        p.sources.map(function (s) { return ui.h('li', { text: s }); }));

      conteneur.appendChild(ui.h('details', { class: 'card urgences-carte urgences-protocole' },
        ui.h('summary', { class: 'urgences-protocole-tete' },
          ui.h('span', { class: 'urgences-protocole-titre', text: p.titre }),
          ui.h('span', { class: 'urgences-protocole-chevron', html: ui.icon('arrow-right', 16) })
        ),
        ui.h('div', { class: 'mt-1' },
          ui.h('p', { class: 'urgences-protocole-quand' },
            ui.h('strong', { text: 'Quand l’appliquer : ' }), p.quand),
          p.danger ? ui.callout({ tone: 'danger', title: 'Danger', text: p.danger }) : null,
          p.alerte ? ui.callout({ tone: 'warn', title: 'À retenir', text: p.alerte }) : null,
          ui.h('h3', { class: 'urgences-sous-titre mt-2', text: 'Les gestes' }),
          etapes,
          ui.h('div', { class: 'mt-2' }, sources)
        )
      ));
    });

    return ui.h('section', { class: 'urgences-section' },
      ui.h('div', { class: 'section-head' },
        ui.h('h2', { text: 'Gestes qui sauvent' }),
        ui.h('p', { class: 'muted small', text: 'Ouvrez une situation pour lire les gestes dans l’ordre. En cas de doute, appelez les secours et suivez leurs consignes au téléphone.' })
      ),
      conteneur
    );
  }

  /* ---------- Sources et limites ---------- */

  function carteSources() {
    const ui = Abri.ui;
    return ui.h('section', { class: 'card card-subtle urgences-carte' },
      ui.h('h2', { class: 'urgences-titre', text: 'Sources et limites' }),
      ui.h('ul', { class: 'bullets small' }, SOURCES.map(function (s) {
        return ui.h('li', {}, ui.h('strong', { text: s.organisme }), ' — ', s.titre);
      })),
      ui.callout({
        tone: 'warn',
        title: 'Ces rappels ne remplacent pas une formation',
        text: 'Ils sont des repères de grand public destinés à être utilisés en attendant les secours. Ils ne remplacent ni une formation aux premiers secours, ni l’avis des secours médicaux ou sanitaires. En cas de doute, appelez le 112 (ou le numéro d’urgence de votre pays) et suivez leurs consignes.'
      }),
      ui.h('p', { class: 'small muted', text: 'Application sans connexion : numéros et recommandations sont embarqués hors-ligne ; ils ont été vérifiés en ligne pendant le développement.' })
    );
  }

  /* ---------- Vue ---------- */

  function mount(el, ctx) {
    const ui = Abri.ui;
    const etat = lireEtatNumeros();
    let metro = null;

    function construire() {
      if (metro) { metro.detruire(); metro = null; }
      ui.clear(el);

      const racine = ui.h('div', { class: 'urgences-vue' });
      racine.appendChild(ui.h('div', { class: 'print-only print-header', text: 'Abri — Urgences : numéros, gestes qui sauvent et métronome RCP' }));

      racine.appendChild(ui.h('header', { class: 'page-head' },
        ui.h('div', { class: 'eyebrow', html: ui.icon('alert', 15) + '<span>Découvrir</span>' }),
        ui.h('h1', { text: 'Urgences' }),
        ui.h('p', { class: 'lede', text: 'Les numéros à composer, les gestes qui sauvent et un métronome pour le massage cardiaque — le tout hors-ligne.' }),
        ui.h('div', { class: 'btn-row mt-2 no-print' },
          ui.h('a', { class: 'btn btn-danger btn-small', href: telHref('112') },
            ui.h('span', { html: ui.icon('phone', 16) }), ui.h('span', { text: 'Appeler le 112' })),
          ui.h('a', { class: 'btn btn-ghost btn-small', href: '#/plan' },
            ui.h('span', { html: ui.icon('users', 16) }), ui.h('span', { text: 'Plan familial' }))
        )
      ));

      racine.appendChild(carteNumeros(etat));
      racine.appendChild(carteUrgence(etat));

      metro = carteMetronome();
      racine.appendChild(metro.carte);

      racine.appendChild(carteProtocoles());
      racine.appendChild(carteSources());

      el.appendChild(racine);
    }

    construire();

    /* Nettoyage au démontage : le métronome est arrêté et son contexte audio fermé. */
    return function () {
      if (metro) { metro.detruire(); metro = null; }
    };
  }

  Abri.views.register({
    id: PROFIL.id,
    label: PROFIL.label,
    icon: PROFIL.icon,
    group: PROFIL.group,
    order: PROFIL.order,
    description: PROFIL.description,
    keywords: PROFIL.keywords,
    mount: mount
  });

  if (Abri.search && typeof Abri.search.add === 'function') {
    Abri.search.add({
      id: 'urgences:numeros',
      title: 'Numéros d’urgence',
      subtitle: '112, 15, 17, 18, 114 — préréglages France, Belgique, Suisse, Québec',
      section: 'Outil',
      text: 'numéros urgence 112 samu 15 police 17 pompiers 18 114 sms carte urgence imprimable',
      keywords: ['numéros', '112', 'urgence'],
      route: '#/urgences'
    });
    Abri.search.add({
      id: 'urgences:rcp',
      title: 'Métronome RCP',
      subtitle: '110 compressions par minute, clic sonore ou pulse visuel',
      section: 'Outil',
      text: 'rcp massage cardiaque métronome compressions 110 rythme réanimation',
      keywords: ['rcp', 'métronome', 'massage cardiaque'],
      route: '#/urgences'
    });
  }

  /* ---------- API exposée (tests Node, aucun effet dans le navigateur) ---------- */

  const api = {
    PROFIL: PROFIL,
    PROTOCOLES: PROTOCOLES,
    PRESETS: PRESETS,
    PRESET_IDS: PRESET_IDS,
    SOURCES: SOURCES,
    NUMEROS_KEY: NUMEROS_KEY,
    BPM_CPR: BPM_CPR,
    INTERVALLE_CPR_MS: INTERVALLE_CPR_MS,
    FREQUENCE_TEMPS_FORT: FREQUENCE_TEMPS_FORT,
    FREQUENCE_TEMPS_FAIBLE: FREQUENCE_TEMPS_FAIBLE,
    intervalleCpr: intervalleCpr,
    createurCompteur: createurCompteur,
    libelleCompressions: libelleCompressions,
    createurOrdonnanceur: createurOrdonnanceur,
    createurMetronome: createurMetronome,
    creerMetronomeAudio: creerMetronomeAudio,
    validerNumeros: validerNumeros,
    telHref: telHref,
    presetDefaut: presetDefaut,
    numerosFrance: numerosFrance,
    numerosBelgique: numerosBelgique,
    numerosSuisse: numerosSuisse,
    numerosQuebec: numerosQuebec
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  Abri.urgences = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
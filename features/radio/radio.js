/* ==========================================================================
   Abri — vue Radio, Morse & signaux (volet « Radio & signaux »).
   Morse (texte → morse et morse → texte, écoute Web Audio), alphabet
   phonétique OTAN, fréquences utiles et signaux de détresse.
   Aucun accès au DOM au chargement : les données et fonctions pures sont
   définies au niveau supérieur, le DOM n'est touché que dans mount().
   Les données sont en grande partie conformes aux standards internationaux :
   - Morse : recommandation UIT (point 60 ms, trait 180 ms) ;
   - OTAN : alphabet phonétique standard de l'OTAN ;
   - PMR446 : ERC/ECT Report 70-03 (446,00625 + 0,0125 × (n − 1) MHz) ;
   - CB 27 MHz : réglementation française (40 canaux, 26,965 + 0,010 × (n − 1)) ;
   - VHF marine canal 16 (156,800 MHz), 121,500 MHz (urgence aéronautique),
     406 MHz (balises de détresse), 112 (numéro d'urgence européen).
   ========================================================================== */
(function (root) {
  'use strict';

  const Abri = root.Abri;
  if (!Abri) return;

  const ui = Abri.ui;
  const morse = Abri.morse;

  /* ======================================================================
     Données pures (testables sous Node, sans DOM)
     ====================================================================== */

  /* Fréquences et canaux utiles — France et Europe.
     Portées indicatives : la portée réelle dépend de l'antenne, du relief
     et de la météo. Ces fréquences sont en ÉCOUTE ou en usage libre sous
     conditions ; n'émettre sans autorisation que sur les bandes libres. */
  const FREQUENCES = [
    {
      bande: 'PMR446',
      freq: '446,00625 à 446,19375 MHz',
      usage: 'Petites radios grand public sans licence (16 canaux, 0,5 W maximum).',
      portee: 'Quelques centaines de mètres en ville, 1 à 5 km en terrain dégagé.',
      note: 'Usage libre en Europe à puissance ≤ 0,5 W, sans relais.'
    },
    {
      bande: 'CB 27 MHz',
      freq: '26,965 à 27,405 MHz',
      usage: '40 canaux, communication locale entre particuliers (4 W max).',
      portee: 'Quelques kilomètres, davantage en terrain ouvert.',
      note: 'En France, usage libre sans examen, puissance ≤ 4 W.'
    },
    {
      bande: 'VHF marine',
      freq: 'Canal 16 : 156,800 MHz',
      usage: 'Appel et détresse maritimes (écoute permanente).',
      portee: 'En portée visuelle, quelques dizaines de kilomètres.',
      note: 'Canal 16 réservé à l’appel, la détresse et la sécurité ; après l’appel, passer sur un canal de travail.'
    },
    {
      bande: 'Urgence aéronautique',
      freq: '121,500 MHz',
      usage: 'Fréquence de détresse et d’appel aéronautique civile.',
      portee: 'Variable selon les stations ; grande portée en l’air.',
      note: 'Fréquence d’urgence internationale, surveillée par les services de la navigation aérienne.'
    },
    {
      bande: 'Balises de détresse',
      freq: '406 MHz',
      usage: 'Balises de détresse (EPIRB, PLB) : signal localisé par satellite.',
      portee: 'Couverture mondiale via le système Cospas-Sarsat.',
      note: 'Émission réservée aux balises homologuées : ne jamais émettre sur 406 MHz avec un émetteur ordinaire.'
    },
    {
      bande: 'Numéro d’urgence 112',
      freq: '112 (numéro de téléphone, pas une fréquence radio)',
      usage: 'Numéro d’urgence européen, joignable même sans réseau opérateur dans de nombreux pays.',
      portee: '—',
      note: 'Sans réseau mobile, un appel peut échouer : le 112 reste le réflexe européen. Le 114 (SMS) s’adresse aux personnes sourdes ou malentendantes.'
    }
  ];

  /* Signaux de détresse — standards internationaux (COLREG annexe IV,
     Convention SOLAS, Code international de signalisation). */
  const SIGNAUX = [
    {
      type: 'SOS (Morse)',
      description: '… — — — … : trois points, trois traits, trois points, émis en continu.',
      usage: 'Signal de détresse international, reconnu dans le monde entier.',
      source: 'Règlement radiotélégraphique international (UIT).'
    },
    {
      type: 'MAYDAY (voix)',
      description: '« MAYDAY, MAYDAY, MAYDAY » répété trois fois, suivi de l’identification, de la position, de la nature du danger et de l’aide demandée.',
      usage: 'Détresse imminente et grave (navire, aéronef). Voix en anglais ou dans la langue de la station appelante.',
      source: 'Convention SOLAS ; radiotéléphonie VHF marine.'
    },
    {
      type: 'PAN PAN (voix)',
      description: '« PAN PAN, PAN PAN, PAN PAN » répété trois fois : urgence priorité, mais danger de mort immédiat pas certain.',
      usage: 'Urgence médicale ou panne grave sans danger vital immédiat.',
      source: 'Convention SOLAS ; radiotéléphonie VHF marine.'
    },
    {
      type: 'SÉCURITÉ (voix)',
      description: '« SÉCURITÉ, SÉCURITÉ, SÉCURITÉ » répété trois fois : message important sur la sécurité de la navigation ou bulletin météo.',
      usage: 'Avertissement de sécurité, sans détresse.',
      source: 'Convention SOLAS.'
    },
    {
      type: 'Signaux visuels (COLREG annexe IV)',
      description: 'Fumée orange, feu libre sur surface combustible, parachute rouge, signal lumineux rouge, bras levés en Y…',
      usage: 'Attirer l’attention d’un navire ou d’un aéronef en détresse.',
      source: 'COLREG 1972, annexe IV — signaux de détresse visuels.'
    },
    {
      type: 'Sifflet et miroir',
      description: '6 sifflets ou coups par minute, miroir orienté vers un aéronef ou un navire.',
      usage: 'Détresse terrestre, repérage visuel.',
      source: 'Recommandations des autorités de secours (Sécurité civile, FFES).'
    }
  ];

  /* ---------- Alphabet OTAN ----------
     Source : OTAN, alphabet phonétique standard (doc STANAG 2026 / OACI).
     Les chiffres suivent l'usage OACI (3 = Tree, 8 = Eight…). */
  function ottan() {
    return (morse && morse.OTAN) ? morse.OTAN : [];
  }

  /* ======================================================================
     État mémorisé (radio.morse)
     ====================================================================== */

  const STORE_MORSE = 'radio.morse';

  function chargerEtat() {
    const brut = Abri.store.get(STORE_MORSE, null);
    const s = brut && typeof brut === 'object' ? brut : {};
    return {
      texte: typeof s.texte === 'string' ? s.texte.slice(0, 2000) : '',
      morse: typeof s.morse === 'string' ? s.morse.slice(0, 2000) : ''
    };
  }

  function sauverEtat(etat) {
    Abri.store.set(STORE_MORSE, { texte: etat.texte, morse: etat.morse });
  }

  /* ======================================================================
     Montage (DOM)
     ====================================================================== */

  function enregistrerRecherche() {
    if (Abri._radioSearchAdded) return;
    Abri._radioSearchAdded = true;
    Abri.search.add({
      id: 'radio:morse',
      title: 'Envoyer un message Morse',
      subtitle: 'Encoder, écouter et décoder du Morse, dont le SOS',
      section: 'Outil',
      text: 'morse sos détresse point trait alphabet ottan ecouter decoder signal lumineux',
      keywords: ['morse', 'sos', 'détresse'],
      route: '#/radio'
    });
    Abri.search.add({
      id: 'radio:frequences',
      title: 'Fréquences et canaux utiles',
      subtitle: 'PMR446, CB 27 MHz, VHF marine canal 16 et signaux de détresse',
      section: 'Outil',
      text: 'pmr cb vhf marine canal 16 121,5 406 112 fréquence portée antenne mayday pan pan sécurité',
      keywords: ['pmr', 'cb', 'vhf', 'canal 16', 'mayday'],
      route: '#/radio'
    });
  }

  /* ---------- Bloc Morse : texte → morse, écoute, morse → texte ----------
     Les champs sont mémorisés (radio.morse). La lecture Web Audio est
     entièrement nettoyée au démontage : minuteur, pulse, contexte audio. */

  function carteMorse(etat) {
    const sortieMorse = ui.h('output', {
      class: 'radio-sortie mono',
      'aria-live': 'polite',
      'aria-label': 'Résultat en code Morse'
    });

    const champTexte = ui.h('textarea', {
      id: 'radio-texte',
      class: 'radio-champ-texte',
      rows: 3,
      placeholder: 'SOS, au secours…',
      'aria-label': 'Texte à encoder en Morse',
      onInput: function () {
        etat.texte = champTexte.value;
        sauverEtat(etat);
      }
    });

    const zoneBruyante = ui.h('div', {
      class: 'radio-lecture',
      'aria-hidden': 'true'
    });

    let audioCtx = null;
    let timerLecture = null;
    let pulseTimer = null;
    let enLecture = false;

    function obtenirAudio() {
      if (audioCtx) return audioCtx;
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      try { audioCtx = new AC(); } catch (e) { audioCtx = null; }
      return audioCtx;
    }

    function stopLecture() {
      enLecture = false;
      if (timerLecture) { clearTimeout(timerLecture); timerLecture = null; }
      if (pulseTimer) { clearTimeout(pulseTimer); pulseTimer = null; }
      zoneBruyante.classList.remove('radio-pulse-on');
      btnEcout.textContent = 'Écouter';
      btnEcout.disabled = false;
      btnStop.style.display = 'none';
    }

    /** Émet un bip (point ou trait) s'il y a un contexte audio. */
    function bip(ctx, dureeMs) {
      try {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 600;
        const t0 = ctx.currentTime;
        const t1 = t0 + dureeMs / 1000;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.4, t0 + 0.008);
        g.gain.setValueAtTime(0.4, Math.max(t0 + 0.008, t1 - 0.008));
        g.gain.exponentialRampToValueAtTime(0.0001, t1);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t1 + 0.02);
        osc.onended = function () {
          try { osc.disconnect(); } catch (e) { /* ignoré */ }
          try { g.disconnect(); } catch (e) { /* ignoré */ }
        };
      } catch (e) { /* mode visuel seul */ }
    }

    /**
     * Lecture du code Morse. Si aucun AudioContext n'est disponible (ou en
     * cas d'échec), bascule automatiquement en mode visuel seul : le pulse
     * lumineux reste affiché.
     */
    function lireMorse(code) {
      const ctx = obtenirAudio();
      const symboles = [];
      code.split(' ').forEach(function (mot) {
        if (mot === '') return;
        if (mot === '/') { symboles.push({ type: 'mot' }); return; }
        mot.split('').forEach(function (c) { symboles.push({ type: c }); });
        symboles.push({ type: 'lettre' });
      });

      enLecture = true;
      btnEcout.textContent = 'Lecture…';
      btnEcout.disabled = true;
      btnStop.style.display = '';

      const POINT = 60;
      const TRAIT = 180;
      const PAUSE_LETTRE = 180;
      const PAUSE_MOT = 420;

      let i = 0;

      function afficherPulse(ms) {
        zoneBruyante.classList.add('radio-pulse-on');
        if (pulseTimer) clearTimeout(pulseTimer);
        pulseTimer = setTimeout(function () {
          zoneBruyante.classList.remove('radio-pulse-on');
          pulseTimer = null;
        }, Math.max(50, ms - 20));
      }

      function etape() {
        if (!enLecture) return;
        if (i >= symboles.length) { stopLecture(); return; }
        const s = symboles[i];
        let pause = 0;
        if (s.type === '.') {
          if (ctx) bip(ctx, POINT);
          afficherPulse(POINT);
          pause = POINT;
        } else if (s.type === '-') {
          if (ctx) bip(ctx, TRAIT);
          afficherPulse(TRAIT);
          pause = TRAIT;
        } else if (s.type === 'lettre') {
          pause = PAUSE_LETTRE;
        } else if (s.type === 'mot') {
          pause = PAUSE_MOT;
        }
        i++;
        timerLecture = setTimeout(etape, pause);
      }

      etape();
    }

    function encoderTexte() {
      const code = morse ? morse.encoder(champTexte.value) : '';
      ui.clear(sortieMorse);
      if (!code) {
        sortieMorse.appendChild(document.createTextNode('— aucun caractère à encoder —'));
        return;
      }
      sortieMorse.appendChild(document.createTextNode(code));
    }

    const btnEncoder = ui.h('button', {
      class: 'btn btn-primary',
      type: 'button',
      onClick: encoderTexte
    }, 'Encoder en Morse');

    const btnEcout = ui.h('button', {
      class: 'btn',
      type: 'button',
      onClick: function () {
        if (enLecture) { stopLecture(); return; }
        const code = morse ? morse.encoder(champTexte.value) : '';
        if (!code) {
          sortieMorse.textContent = '— tapez d’abord un texte à encoder —';
          return;
        }
        sortieMorse.textContent = code;
        lireMorse(code);
      }
    }, 'Écouter');

    const btnStop = ui.h('button', {
      class: 'btn btn-ghost',
      type: 'button',
      style: { display: 'none' },
      'aria-label': 'Arrêter la lecture Morse',
      onClick: stopLecture
    }, 'Arrêter');

    const champMorse = ui.h('textarea', {
      id: 'radio-morse-entree',
      rows: 2,
      placeholder: '… --- …  (lettres séparées par des espaces, mots par /)',
      'aria-label': 'Code Morse à décoder',
      onInput: function () {
        etat.morse = champMorse.value;
        sauverEtat(etat);
      }
    });

    const sortieDecodee = ui.h('output', {
      class: 'radio-sortie',
      'aria-live': 'polite',
      'aria-label': 'Texte décodé'
    });

    function decoderCode() {
      const texte = morse ? morse.decoder(champMorse.value) : '';
      ui.clear(sortieDecodee);
      sortieDecodee.appendChild(document.createTextNode(texte || '— collez un code Morse —'));
    }

    const btnDecoder = ui.h('button', {
      class: 'btn',
      type: 'button',
      onClick: decoderCode
    }, 'Décoder');

    /* Valeurs mémorisées (radio.morse) réinjectées dans les champs. */
    champTexte.value = etat.texte || '';
    champMorse.value = etat.morse || '';
    if (etat.texte) encoderTexte();
    if (etat.morse) decoderCode();

    const carte = ui.h('section', { class: 'card radio-carte', 'aria-labelledby': 'radio-morse-titre' },
      ui.h('div', { class: 'card-title', id: 'radio-morse-titre' }, 'Morse : envoyer et recevoir'),
      ui.h('p', { class: 'muted small' },
        'Écrivez un texte, obtenez le code Morse, écoutez-le. Le SOS international : trois points, trois traits, trois points.'),
      ui.h('div', { class: 'field' },
        ui.h('label', { for: 'radio-texte', class: 'label', text: 'Texte à encoder' }),
        champTexte,
        ui.h('div', { class: 'field-hint' }, 'Les accents sont translittérés (é → e). Les caractères inconnus sont ignorés.')
      ),
      ui.h('div', { class: 'btn-row no-print' }, btnEncoder, btnEcout, btnStop),
      zoneBruyante,
      sortieMorse,
      ui.h('div', { class: 'divider' }),
      ui.h('div', { class: 'field' },
        ui.h('label', { for: 'radio-morse-entree', class: 'label', text: 'Code Morse à décoder' }),
        champMorse,
        ui.h('div', { class: 'field-hint' }, 'Mots séparés par / ou par 7 espaces. Un code inconnu devient §.')
      ),
      ui.h('div', { class: 'btn-row no-print' }, btnDecoder),
      sortieDecodee,
      ui.h('p', { class: 'muted small' },
        'Point 60 ms, trait 180 ms (convention UIT). L’écoute utilise le son de l’appareil ; sans son disponible, le pulse visuel suffit.')
    );

    /* Nettoyage au démontage : arrêt de la lecture, fermeture du contexte. */
    function nettoyerLecture() {
      stopLecture();
      if (audioCtx && typeof audioCtx.close === 'function') {
        try { audioCtx.close(); } catch (e) { /* ignoré */ }
      }
      audioCtx = null;
    }

    return { carte: carte, nettoyer: nettoyerLecture };
  }

  /* ---------- Tableau OTAN ---------- */

  function carteOtan() {
    const lignes = ottan().map(function (entree) {
      return ui.h('tr', {},
        ui.h('td', { class: 'mono', text: entree[0] }),
        ui.h('td', { text: entree[1] })
      );
    });

    return ui.h('section', { class: 'card radio-carte', 'aria-labelledby': 'radio-otan-titre' },
      ui.h('div', { class: 'card-title', id: 'radio-otan-titre' }, 'Alphabet phonétique OTAN'),
      ui.h('p', { class: 'muted small' },
        'Épelle les mots difficiles à la radio : « Alpha, Bravo, Charlie… ». Utile pour donner un nom, un indicatif ou une position.'),
      ui.h('div', { class: 'table-wrap' },
        ui.h('table', { 'aria-label': 'Alphabet phonétique OTAN' },
          ui.h('thead', {}, ui.h('tr', {}, ui.h('th', { text: 'Lettre' }), ui.h('th', { text: 'Mot' }))),
          ui.h('tbody', {}, lignes)
        )
      )
    );
  }

  /* ---------- Fréquences ---------- */

  function carteFrequences() {
    const lignes = FREQUENCES.map(function (f) {
      return ui.h('tr', {},
        ui.h('td', { class: 'radio-bande', text: f.bande }),
        ui.h('td', { class: 'mono', text: f.freq }),
        ui.h('td', {}, f.usage, f.note ? ui.h('div', { class: 'small muted', text: f.note }) : null),
        ui.h('td', { text: f.portee })
      );
    });

    return ui.h('section', { class: 'card radio-carte', 'aria-labelledby': 'radio-freq-titre' },
      ui.h('div', { class: 'card-title', id: 'radio-freq-titre' }, 'Fréquences et canaux utiles'),
      ui.callout({
        tone: 'warn',
        title: 'Réglementation',
        text: 'Vérifiez la réglementation locale avant d’émettre. N’émettez jamais sans autorisation sur une bande réservée ; les valeurs ci-dessous sont des repères d’écoute et d’usage libre sous conditions.'
      }),
      ui.h('div', { class: 'table-wrap' },
        ui.h('table', { 'aria-label': 'Fréquences utiles' },
          ui.h('thead', {}, ui.h('tr', {},
            ui.h('th', { text: 'Bande' }),
            ui.h('th', { text: 'Fréquence' }),
            ui.h('th', { text: 'Usage' }),
            ui.h('th', { text: 'Portée' })
          )),
          ui.h('tbody', {}, lignes)
        )
      ),
      ui.h('p', { class: 'muted small' }, 'Sources : ERC/ECT Report 70-03 (PMR446), réglementation française (CB), UIT (VHF marine 156,800 MHz), Convention SOLAS et COLREG.')
    );
  }

  /* ---------- Signaux de détresse ---------- */

  function carteSignaux() {
    const blocs = SIGNAUX.map(function (s) {
      return ui.h('div', { class: 'radio-signal' },
        ui.h('div', { class: 'card-title', text: s.type }),
        ui.h('p', { text: s.description }),
        s.usage ? ui.h('p', { class: 'soft', text: s.usage }) : null,
        ui.h('p', { class: 'muted small', text: s.source })
      );
    });

    return ui.h('section', { class: 'card radio-carte', 'aria-labelledby': 'radio-signaux-titre' },
      ui.h('div', { class: 'card-title', id: 'radio-signaux-titre' }, 'Signaux de détresse'),
      ui.callout({
        tone: 'danger',
        title: 'En cas de danger de mort immédiat',
        text: 'Appelez d’abord les secours si le réseau fonctionne (112 en Europe). Ces signaux servent à être repéré quand rien d’autre ne marche.'
      }),
      blocs
    );
  }

  /* ---------- En-tête d'impression ---------- */

  function enteteImpression() {
    return ui.h('div', { class: 'print-only print-header' }, 'Abri — Radio, Morse & signaux');
  }

  /* ---------- Bouton imprimer ---------- */

  function btnImprimer() {
    return ui.h('button', {
      class: 'btn no-print',
      type: 'button',
      'aria-label': 'Imprimer cette page',
      onClick: function () { root.print(); }
    }, ui.iconEl('print', 18), 'Imprimer');
  }

  /* ---------- Vue ---------- */

  function monter(el) {
    ui.clear(el);

    el.appendChild(enteteImpression());

    el.appendChild(ui.h('header', { class: 'page-head' },
      ui.h('div', { class: 'eyebrow' }, 'Organisation'),
      ui.h('h1', { class: 'page-title', text: 'Radio & signaux' }),
      ui.h('p', { class: 'lede' },
        'Fréquences utiles, alphabet phonétique, Morse et signaux de détresse pour communiquer sans réseau.')
    ));

    el.appendChild(ui.h('div', { class: 'btn-row justify-between' },
      btnImprimer(),
      ui.h('a', { class: 'btn btn-ghost', href: '#/plan', text: 'Plan familial' })
    ));

    const etat = chargerEtat();
    const morseVue = carteMorse(etat);
    el.appendChild(morseVue.carte);

    el.appendChild(carteOtan());
    el.appendChild(carteFrequences());
    el.appendChild(carteSignaux());

    el.appendChild(ui.h('footer', { class: 'footer small muted' },
      'Contenu indicatif. Les fréquences et puissances peuvent varier selon les pays : vérifiez la réglementation locale.'
    ));

    return morseVue.nettoyer;
  }

  /* ---------- Enregistrement de la vue (et de la recherche, au niveau
     supérieur conformément au § 4.8 : aucun DOM n'est touché ici) ---------- */

  if (Abri.views && Abri.views.register) {
    Abri.views.register({
      id: 'radio',
      label: 'Radio & signaux',
      icon: 'radio',
      group: 'organisation',
      order: 80,
      description: 'Fréquences utiles, alphabet phonétique, Morse et signaux de détresse',
      keywords: ['morse', 'fréquence', 'pmr', 'cb', 'vhf', 'sos'],
      mount: monter
    });
  }

  if (Abri.search && typeof Abri.search.add === 'function') {
    enregistrerRecherche();
  }

  /* ---------- Exposition pour les tests ---------- */

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { FREQUENCES: FREQUENCES, SIGNAUX: SIGNAUX, ottan: ottan };
  } else if (Abri) {
    Abri.radio = { FREQUENCES: FREQUENCES, SIGNAUX: SIGNAUX, ottan: ottan };
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
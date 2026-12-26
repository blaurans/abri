/* Abri — vue Énergie (volet « Outil Énergie »).
   Bilan de consommation, autonomie de batterie et recharge solaire.
   Aucun accès au DOM au chargement : tout est construit dans mount(). */
(function (root) {
  'use strict';

  const Abri = root.Abri;
  if (!Abri) return;

  const ui = Abri.ui;
  const calc = Abri.energieCalc;
  const CLE_APPAREILS = 'energie.appareils';
  const CLE_ENTREES = 'energie.inputs';

  /* ---------- État ---------- */

  function nombreOu(valeur, defaut) {
    if (typeof valeur === 'string') valeur = valeur.trim().replace(',', '.');
    if (valeur == null || valeur === '') return defaut;
    const n = Number(valeur);
    return Number.isFinite(n) ? n : defaut;
  }

  function appareilDepuisStockage(a) {
    if (!a || typeof a !== 'object') return null;
    return {
      nom: typeof a.nom === 'string' ? a.nom : '',
      mode: a.mode === 'wh' ? 'wh' : 'w',
      valeur: a.valeur == null ? '' : String(a.valeur),
      heures: a.heures == null ? '' : String(a.heures)
    };
  }

  function appareilsParDefaut() {
    return [
      { nom: 'Lampe LED', mode: 'w', valeur: '8', heures: '4' },
      { nom: 'Radio', mode: 'w', valeur: '3', heures: '5' },
      { nom: 'Smartphone (1 charge)', mode: 'wh', valeur: '10', heures: '' }
    ];
  }

  function chargerEtat() {
    const brut = Abri.store.get(CLE_ENTREES, null);
    const s = brut && typeof brut === 'object' ? brut : {};
    const au = s.autonomie && typeof s.autonomie === 'object' ? s.autonomie : {};
    const so = s.solaire && typeof s.solaire === 'object' ? s.solaire : {};

    let appareils = null;
    const stockes = Abri.store.get(CLE_APPAREILS, null);
    if (Array.isArray(stockes)) {
      appareils = stockes.map(appareilDepuisStockage).filter(Boolean);
    }
    if (!appareilOkPourBilan(appareils)) {
      appareils = appareilsParDefaut();
    }

    return {
      onglet: s.onglet === 'autonomie' ? 'autonomie' : s.onglet === 'solaire' ? 'solaire' : 'bilan',
      appareils: appareils,
      autonomie: {
        tensionV: String(nombreOu(au.tensionV, 12)),
        capaciteAh: String(nombreOu(au.capaciteAh, 100)),
        type: ['lifepo4', 'liion', 'plomb', 'agm'].indexOf(au.type) !== -1 ? au.type : 'lifepo4',
        personnalise: au.personnalise === true,
        profondeurPct: String(nombreOu(au.profondeurPct, 90)),
        sortie230V: au.sortie230V === true,
        consommation: String(nombreOu(au.consommation, 300))
      },
      solaire: {
        wc: String(nombreOu(so.wc, 100)),
        hps: String(nombreOu(so.hps, 2)),
        rendementPct: String(nombreOu(so.rendementPct, 75)),
        consommation: String(nombreOu(so.consommation, 300)),
        capaciteUtile: so.capaciteUtile == null ? '' : String(so.capaciteUtile)
      }
    };
  }

  /* Une liste persistée n'est valable que si c'est un tableau d'objets ;
     une liste vide volontairement effacée est conservée telle quelle. */
  function appareilOkPourBilan(appareils) {
    return Array.isArray(appareils);
  }

  function sauverAppareils(etat) {
    Abri.store.set(CLE_APPAREILS, etat.appareils.map(function (a) {
      return { nom: a.nom, mode: a.mode, valeur: a.valeur, heures: a.heures };
    }));
  }

  function sauverEtat(etat) {
    Abri.store.set(CLE_ENTREES, {
      onglet: etat.onglet,
      autonomie: etat.autonomie,
      solaire: etat.solaire
    });
  }

  function lireNombre(input) {
    if (!input) return NaN;
    const brut = String(input.value == null ? '' : input.value).trim().replace(',', '.');
    if (brut === '') return NaN;
    return Number(brut);
  }

  /* Champ facultatif d'un calcul : toute valeur non finie (champ vide, saisie
     aberrante) devient null, jamais NaN — les points d'appel du calcul ne
     doivent jamais recevoir NaN sur un champ facultatif. */
  function valeurOuNull(input) {
    const n = lireNombre(input);
    return Number.isFinite(n) ? n : null;
  }

  function formater(valeur, decimales) {
    const n = Number(valeur);
    if (!Number.isFinite(n)) return '—';
    try {
      return n.toLocaleString('fr-FR', { maximumFractionDigits: decimales == null ? 1 : decimales });
    } catch (e) {
      return String(n);
    }
  }

  function champAvecInput(opts) {
    const children = [ui.h('label', { for: opts.id, text: opts.label }), opts.input];
    if (opts.hint) children.push(ui.h('div', { class: 'field-hint', text: opts.hint }));
    return ui.h('div', { class: 'field' }, children);
  }

  function carte(titre, sousTitre, icone, ...contenu) {
    return ui.h('section', { class: 'card energie-carte' },
      ui.h('div', { class: 'energie-carte-head' },
        icone ? ui.h('span', { class: 'card-icon', html: ui.icon(icone, 21) }) : null,
        ui.h('div', {},
          ui.h('h2', { class: 'energie-titre', text: titre }),
          sousTitre ? ui.h('p', { class: 'muted small', text: sousTitre }) : null
        )
      ),
      contenu
    );
  }

  /* ---------- Onglet « Bilan de consommation » ---------- */

  function entreeBilanPourCalc(a) {
    if (!a) return null;
    const nom = String(a.nom || '').trim() || 'Appareil';
    if (a.mode === 'wh') {
      const wh = nombreOu(a.valeur, NaN);
      if (!Number.isFinite(wh) || wh <= 0) return null;
      return { nom: nom, energieWh: wh };
    }
    const w = nombreOu(a.valeur, NaN);
    if (!Number.isFinite(w) || w <= 0) return null;
    return { nom: nom, puissanceW: w, heuresParJour: nombreOu(a.heures, 0) };
  }

  function monterBilan(conteneur, etat) {
    const liste = etat.appareils;
    const resultat = ui.h('div', { class: 'energie-resultat', 'aria-live': 'polite' });
    const zoneListe = ui.h('div', { class: 'energie-liste' });

    /* On ne reconstruit la liste qu'aux ajouts/suppressions : la saisie
       d'une ligne ne rafraîchit que le résultat, pour ne pas perdre le focus. */
    function majResultat() {
      ui.clear(resultat);
      const entrees = [];
      liste.forEach(function (a) {
        const e = entreeBilanPourCalc(a);
        if (e) entrees.push(e);
      });
      const res = calc.consommation(entrees);
      if (!res.ok) {
        resultat.appendChild(ui.callout({ tone: 'warn', title: 'Bilan impossible', text: res.error }));
        return;
      }
      if (!entrees.length) {
        resultat.appendChild(ui.h('div', { class: 'empty-state' },
          ui.h('strong', { text: 'Bilan vide' }),
          'Renseignez au moins un appareil pour obtenir une estimation.'
        ));
        return;
      }

      resultat.appendChild(ui.h('div', { class: 'energie-stats' },
        ui.h('div', { class: 'energie-stat energie-stat-principal' },
          ui.h('span', { class: 'energie-stat-valeur', text: formater(res.totalWhJour, 0) + ' Wh' }),
          ui.h('span', { class: 'energie-stat-label', text: 'par jour (' + formater(res.totalWhJour / 1000, 2) + ' kWh)' })
        ),
        ui.h('div', { class: 'energie-stat' },
          ui.h('span', { class: 'energie-stat-valeur', text: formater(res.wattsMoyens, 1) + ' W' }),
          ui.h('span', { class: 'energie-stat-label', text: 'de puissance moyenne continue (sur 24 h)' })
        ),
        ui.h('div', { class: 'energie-stat' },
          ui.h('span', { class: 'energie-stat-valeur', text: formater(res.kwhParMois, 2) + ' kWh' }),
          ui.h('span', { class: 'energie-stat-label', text: 'par mois, à titre indicatif (base 30 jours)' })
        )
      ));

      const lignes = res.appareils.map(function (a) {
        return ui.h('tr', {},
          ui.h('th', { scope: 'row', text: a.nom }),
          ui.h('td', { class: 'num', text: a.puissanceW == null ? '—' : formater(a.puissanceW, 1) + ' W' }),
          ui.h('td', { class: 'num', text: a.puissanceW == null ? '—' : formater(a.heuresParJour, 1) + ' h' }),
          ui.h('td', { class: 'num', text: formater(a.energieWh, 0) + ' Wh' })
        );
      });
      resultat.appendChild(ui.h('div', { class: 'table-wrap' },
        ui.h('table', {},
          ui.h('thead', {},
            ui.h('tr', {},
              ui.h('th', { scope: 'col', text: 'Appareil' }),
              ui.h('th', { scope: 'col', class: 'num', text: 'Puissance' }),
              ui.h('th', { scope: 'col', class: 'num', text: 'Durée / jour' }),
              ui.h('th', { scope: 'col', class: 'num', text: 'Énergie / jour' })
            )
          ),
          ui.h('tbody', {}, lignes)
        )
      ));

      resultat.appendChild(ui.h('p', { class: 'energie-note small muted', text: 'Estimation indicative : la puissance indiquée par les fabricants est un maximum ; l’usage réel dépend des appareils et des réglages. Les appareils fonctionnant par intermittence (réfrigérateur, pompes…) consomment moins que puissance × durée.' }));
    }

    function majTout() {
      sauverAppareils(etat);
      rendreListe();
      majResultat();
    }

    function ligneAppareil(a, index) {
      const nomInput = ui.h('input', {
        type: 'text',
        value: a.nom,
        placeholder: 'Nom de l’appareil',
        'aria-label': 'Nom de l’appareil, ligne ' + (index + 1),
        onInput: function () {
          a.nom = nomInput.value;
          sauverAppareils(etat);
          majResultat();
        }
      });

      const modeSelect = ui.h('select', {
        'aria-label': 'Unité de saisie, ligne ' + (index + 1),
        onChange: function () {
          a.mode = modeSelect.value === 'wh' ? 'wh' : 'w';
          sauverAppareils(etat);
          rendreListe();
          majResultat();
        }
      },
        ui.h('option', { value: 'w', selected: a.mode === 'w', text: 'Puissance (W)' }),
        ui.h('option', { value: 'wh', selected: a.mode === 'wh', text: 'Énergie / jour (Wh)' })
      );

      const valeurInput = ui.h('input', {
        type: 'number',
        inputmode: 'decimal',
        min: 0,
        step: 'any',
        value: a.valeur,
        placeholder: a.mode === 'wh' ? 'Wh / jour' : 'Watts',
        'aria-label': (a.mode === 'wh' ? 'Énergie par jour en Wh, ligne ' : 'Puissance en watts, ligne ') + (index + 1),
        onInput: function () {
          a.valeur = valeurInput.value;
          sauverAppareils(etat);
          majResultat();
        }
      });

      const heuresInput = ui.h('input', {
        type: 'number',
        inputmode: 'decimal',
        min: 0,
        max: 24,
        step: 'any',
        value: a.heures,
        placeholder: 'h / jour',
        'aria-label': 'Heures d’utilisation par jour, ligne ' + (index + 1),
        disabled: a.mode === 'wh',
        onInput: function () {
          a.heures = heuresInput.value;
          sauverAppareils(etat);
          majResultat();
        }
      });

      const supprimer = ui.h('button', {
        type: 'button',
        class: 'icon-btn energie-supprimer',
        'aria-label': 'Supprimer la ligne ' + (index + 1),
        title: 'Supprimer cet appareil',
        html: ui.icon('trash', 18),
        onClick: function () {
          const i = liste.indexOf(a);
          if (i !== -1) liste.splice(i, 1);
          majTout();
        }
      });

      return ui.h('div', { class: 'energie-ligne' }, nomInput, modeSelect, valeurInput, heuresInput, supprimer);
    }

    function rendreListe() {
      ui.clear(zoneListe);
      if (!liste.length) {
        zoneListe.appendChild(ui.h('div', { class: 'empty-state' },
          ui.h('strong', { text: 'Aucun appareil pour le moment' }),
          'Ajoutez un appareil ci-dessous ou partez d’un préréglage.'
        ));
        return;
      }
      liste.forEach(function (a, index) {
        zoneListe.appendChild(ligneAppareil(a, index));
      });
    }

    function ajouterAppareil(mode) {
      liste.push({ nom: '', mode: mode === 'wh' ? 'wh' : 'w', valeur: '', heures: '' });
      majTout();
    }

    function ajouterPreset(preset) {
      if (preset.energieWh != null) {
        liste.push({ nom: preset.nom, mode: 'wh', valeur: String(preset.energieWh), heures: '' });
      } else {
        liste.push({ nom: preset.nom, mode: 'w', valeur: String(preset.puissanceW), heures: String(preset.heuresParJour) });
      }
      majTout();
    }

    const presets = ui.h('div', { class: 'chips mt-2' });
    calc.PREREGLAGES.forEach(function (p) {
      presets.appendChild(ui.h('button', {
        type: 'button',
        class: 'chip',
        text: '+ ' + p.nom,
        title: p.note || '',
        'aria-label': 'Ajouter le préréglage ' + p.nom,
        onClick: function () { ajouterPreset(p); }
      }));
    });

    const boutons = ui.h('div', { class: 'btn-row mt-2 no-print' },
      ui.h('button', {
        type: 'button',
        class: 'btn btn-ghost btn-small',
        onClick: function () { ajouterAppareil('w'); }
      }, ui.h('span', { html: ui.icon('plus', 16) }), ui.h('span', { text: 'Appareil personnalisé (W)' })),
      ui.h('button', {
        type: 'button',
        class: 'btn btn-ghost btn-small',
        onClick: function () { ajouterAppareil('wh'); }
      }, ui.h('span', { html: ui.icon('plus', 16) }), ui.h('span', { text: 'Batterie ou charge en Wh' })),
      ui.h('button', {
        type: 'button',
        class: 'btn btn-ghost btn-small',
        onClick: function () {
          liste.splice(0, liste.length);
          appareilsParDefaut().forEach(function (a) { liste.push(a); });
          majTout();
        }
      }, ui.h('span', { html: ui.icon('rotate', 16) }), ui.h('span', { text: 'Réinitialiser' }))
    );

    conteneur.appendChild(carte(
      'Bilan de consommation',
      'Adaptez la liste à votre foyer : chaque appareil ajoute sa consommation au total quotidien. Les données restent sur cet appareil.',
      'list',
      ui.h('div', { class: 'energie-sous-titre mt-2', text: 'Préréglages courants' }),
      presets,
      boutons,
      zoneListe,
      ui.h('div', { class: 'energie-sous-titre mt-2', text: 'Résultat' }),
      resultat
    ));

    rendreListe();
    majResultat();
  }

  /* ---------- Onglet « Autonomie batterie » ---------- */

  function monterAutonomie(conteneur, etat) {
    const au = etat.autonomie;
    const resultat = ui.h('div', { class: 'energie-resultat', 'aria-live': 'polite' });

    function maj() {
      ui.clear(resultat);
      const res = calc.autonomie({
        tensionV: lireNombre(tensionInput),
        capaciteAh: lireNombre(capaciteInput),
        type: au.personnalise ? null : typeSelect.value,
        // Champ facultatif : valeur non finie → null (jamais NaN) ; avec « personnalise »
        // coché et le champ vide, calc retombe sur le type sélectionné.
        profondeurUtilePct: au.personnalise ? valeurOuNull(profondeurInput) : null,
        sortie230V: sortie230Input.checked,
        consommationWhJour: lireNombre(consommationInput)
      });
      if (!res.ok) {
        resultat.appendChild(ui.callout({ tone: 'warn', title: 'Calcul impossible', text: res.error }));
        return;
      }

      if (res.insuffisant) {
        resultat.appendChild(ui.callout({ tone: 'danger', title: 'Autonomie insuffisante', text: res.alerte }));
      } else {
        resultat.appendChild(ui.callout({
          tone: 'ok',
          title: 'Autonomie estimée',
          text: formater(res.heures, 1) + ' heures, soit ' + res.jours + ' jour' + (res.jours > 1 ? 's' : '') +
            ' et ' + formater(res.heuresRestantes, 1) + ' heure' + (res.heuresRestantes > 1 ? 's' : '') +
            ' pour cette consommation.'
        }));
      }

      resultat.appendChild(ui.h('div', { class: 'energie-stats' },
        ui.h('div', { class: 'energie-stat' },
          ui.h('span', { class: 'energie-stat-valeur', text: formater(res.energieNominaleWh, 0) + ' Wh' }),
          ui.h('span', { class: 'energie-stat-label', text: 'énergie nominale (tension × capacité)' })
        ),
        ui.h('div', { class: 'energie-stat' },
          ui.h('span', { class: 'energie-stat-valeur', text: formater(res.energieUtileWh, 0) + ' Wh' }),
          ui.h('span', { class: 'energie-stat-label', text: 'énergie utile (décharge × ' + formater(res.profondeurUtile, 2) + ')' })
        ),
        ui.h('div', { class: 'energie-stat' },
          ui.h('span', { class: 'energie-stat-valeur', text: formater(res.energieRestitueeWh, 0) + ' Wh' }),
          ui.h('span', { class: 'energie-stat-label', text: res.sortie230V ? 'énergie restituée après onduleur' : 'énergie réellement disponible' })
        )
      ));

      resultat.appendChild(ui.h('p', { class: 'energie-note small', text: 'Calcul détaillé : ' + res.formule }));
      resultat.appendChild(ui.h('p', { class: 'energie-note small muted', text: 'Type retenu : ' + res.typeLabel + '. La profondeur de décharge utile est un ordre de grandeur : la fiche technique de votre batterie primer toujours. À froid, les batteries lithium perdent une partie de leur capacité.' }));
    }

    const tensionInput = ui.h('input', {
      type: 'number', inputmode: 'decimal', min: 0.1, max: 1000, step: 'any',
      value: au.tensionV,
      onInput: function () { au.tensionV = tensionInput.value; sauverEtat(etat); maj(); }
    });
    const capaciteInput = ui.h('input', {
      type: 'number', inputmode: 'decimal', min: 0.1, max: 10000, step: 'any',
      value: au.capaciteAh,
      onInput: function () { au.capaciteAh = capaciteInput.value; sauverEtat(etat); maj(); }
    });
    const typeSelect = ui.h('select', {
      id: 'energie-type-batterie',
      onChange: function () { au.type = typeSelect.value; sauverEtat(etat); maj(); }
    },
      Object.keys(calc.TYPES_BATTERIE).map(function (cle) {
        return ui.h('option', {
          value: cle,
          selected: au.type === cle,
          text: calc.TYPES_BATTERIE[cle].label + ' — ' + Math.round(calc.TYPES_BATTERIE[cle].profondeurUtile * 100) + ' % utile'
        });
      })
    );
    const profondeurInput = ui.h('input', {
      id: 'energie-profondeur',
      type: 'number', inputmode: 'decimal', min: 1, max: 100, step: 'any',
      value: au.profondeurPct,
      hidden: !au.personnalise,
      onInput: function () { au.profondeurPct = profondeurInput.value; sauverEtat(etat); maj(); }
    });
    const personnaliseInput = ui.h('input', {
      id: 'energie-profondeur-personnalisee',
      type: 'checkbox',
      checked: au.personnalise,
      onChange: function () {
        au.personnalise = personnaliseInput.checked;
        profondeurInput.hidden = !au.personnalise;
        typeSelect.hidden = au.personnalise;
        sauverEtat(etat);
        maj();
      }
    });
    const sortie230Input = ui.h('input', {
      id: 'energie-sortie-230',
      type: 'checkbox',
      checked: au.sortie230V,
      onChange: function () { au.sortie230V = sortie230Input.checked; sauverEtat(etat); maj(); }
    });
    const consommationInput = ui.h('input', {
      id: 'energie-consommation-autonomie',
      type: 'number', inputmode: 'decimal', min: 0.1, step: 'any',
      value: au.consommation,
      onInput: function () { au.consommation = consommationInput.value; sauverEtat(etat); maj(); }
    });

    maj();

    conteneur.appendChild(carte(
      'Autonomie d’une batterie',
      'Estimez combien de temps une batterie alimente vos appareils, en courant continu ou via un onduleur 230 V.',
      'bolt',
      ui.h('div', { class: 'form-grid mt-2' },
        champAvecInput({ id: 'energie-tension', label: 'Tension de la batterie (V)', input: tensionInput, hint: '12 V (voiture, camping-car), 24 V ou 48 V selon l’installation.' }),
        champAvecInput({ id: 'energie-capacite', label: 'Capacité (Ah)', input: capaciteInput, hint: 'Lisez la capacité sur la batterie ou la fiche technique.' })
      ),
      ui.h('div', { class: 'field mt-2' },
        ui.h('label', { for: 'energie-type-batterie', text: 'Type de batterie' }),
        typeSelect,
        ui.h('div', { class: 'field-hint', text: 'Décharge utile retenue : LiFePO4 ≈ 90 %, Li-ion ≈ 85 %, plomb et AGM ≈ 50 %.' })
      ),
      ui.h('label', { class: 'check', for: 'energie-profondeur-personnalisee' }, personnaliseInput, ui.h('span', { text: 'Profondeur de décharge personnalisée' })),
      ui.h('div', { class: 'field', hidden: !au.personnalise },
        ui.h('label', { for: 'energie-profondeur', text: 'Profondeur de décharge utile (%)' }),
        profondeurInput,
        ui.h('div', { class: 'field-hint', text: 'Indiquez la valeur du fabricant, par exemple 80 pour 80 %.' })
      ),
      ui.h('label', { class: 'check', for: 'energie-sortie-230' }, sortie230Input, ui.h('span', { text: 'Sortie 230 V par onduleur (perte ≈ 15 %)' })),
      ui.h('div', { class: 'field mt-2' },
        ui.h('label', { for: 'energie-consommation-autonomie', text: 'Consommation à couvrir (Wh / jour)' }),
        ui.h('div', { class: 'input-group' }, consommationInput, ui.h('span', { class: 'unit', text: 'Wh / jour' })),
        ui.h('div', { class: 'field-hint', text: 'Reprennez le total du bilan de consommation, ou saisissez une valeur (ex. 300 Wh pour lampe + radio + recharge de téléphone).' })
      ),
      resultat
    ));
  }

  /* ---------- Onglet « Recharge solaire » ---------- */

  function monterSolaire(conteneur, etat) {
    const so = etat.solaire;
    const resultat = ui.h('div', { class: 'energie-resultat', 'aria-live': 'polite' });
    const chipsHps = [];

    function majChipsHps() {
      chipsHps.forEach(function (c) {
        c.btn.setAttribute('aria-pressed', String(c.hps === so.hps));
      });
    }

    function maj() {
      ui.clear(resultat);
      const rendPct = valeurOuNull(rendementInput);
      const res = calc.solaire({
        puissanceCreteWc: lireNombre(wcInput),
        heuresPleinSoleil: lireNombre(hpsInput),
        rendement: rendPct == null ? null : rendPct / 100,
        consommationWhJour: lireNombre(consommationInput),
        capaciteUtileWh: valeurOuNull(capaciteInput)
      });
      if (!res.ok) {
        resultat.appendChild(ui.callout({ tone: 'warn', title: 'Calcul impossible', text: res.error }));
        return;
      }

      if (res.deficit) {
        resultat.appendChild(ui.callout({
          tone: 'warn',
          title: 'Production inférieure à la consommation',
          text: 'Avec ces réglages, les panneaux produiraient ' + formater(res.couverture, 0) + ' % de ce que vous consommez. Ajoutez des panneaux, réduisez les usages ou complétez par une autre source.'
        }));
      }

      const stats = [
        ui.h('div', { class: 'energie-stat energie-stat-principal' },
          ui.h('span', { class: 'energie-stat-valeur', text: formater(res.productionWhJour, 0) + ' Wh' }),
          ui.h('span', { class: 'energie-stat-label', text: 'produits par jour avec ce panneau' })
        ),
        ui.h('div', { class: 'energie-stat' },
          ui.h('span', { class: 'energie-stat-valeur', text: res.panneaux100Wc > 0 ? String(res.panneaux100Wc) : '—' }),
          ui.h('span', { class: 'energie-stat-label', text: res.panneaux100Wc > 0 ? 'panneau' + (res.panneaux100Wc > 1 ? 'x' : '') + ' de 100 Wc pour couvrir la consommation' : 'saisissez une consommation pour estimer le nombre de panneaux' })
        )
      ];
      if (res.heuresRecharge != null) {
        stats.push(ui.h('div', { class: 'energie-stat' },
          ui.h('span', { class: 'energie-stat-valeur', text: formater(res.heuresRecharge, 1) + ' h' }),
          ui.h('span', { class: 'energie-stat-label', text: 'de plein soleil pour recharger la batterie (' + formater(res.joursRecharge, 2) + ' jour' + (res.joursRecharge > 1 ? 's' : '') + ')' })
        ));
      }
      resultat.appendChild(ui.h('div', { class: 'energie-stats' }, stats));

      resultat.appendChild(ui.h('p', { class: 'energie-note small', text: 'Calcul : ' + res.formule }));
      resultat.appendChild(ui.h('p', { class: 'energie-note small muted', text: 'Repères France métropolitaine : ≈ 2 heures de plein soleil équivalent en hiver, 4 à 5 heures en été. Rendement global retenu : 75 % (panneaux, régulateur, batteries, chaleur, orientation). Un panneau orienté plein sud et incliné ≈ 30° produit davantage qu’un panneau posé à plat.' }));
    }

    const wcInput = ui.h('input', {
      id: 'energie-wc',
      type: 'number', inputmode: 'decimal', min: 1, max: 100000, step: 'any',
      value: so.wc,
      onInput: function () { so.wc = wcInput.value; sauverEtat(etat); maj(); }
    });
    const hpsInput = ui.h('input', {
      id: 'energie-hps',
      type: 'number', inputmode: 'decimal', min: 0.5, max: 12, step: 'any',
      value: so.hps,
      onInput: function () {
        so.hps = hpsInput.value;
        majChipsHps();
        sauverEtat(etat);
        maj();
      }
    });
    const rendementInput = ui.h('input', {
      id: 'energie-rendement',
      type: 'number', inputmode: 'decimal', min: 1, max: 100, step: 'any',
      value: so.rendementPct,
      onInput: function () { so.rendementPct = rendementInput.value; sauverEtat(etat); maj(); }
    });
    const consommationInput = ui.h('input', {
      id: 'energie-consommation-solaire',
      type: 'number', inputmode: 'decimal', min: 0, step: 'any',
      value: so.consommation,
      onInput: function () { so.consommation = consommationInput.value; sauverEtat(etat); maj(); }
    });
    const capaciteInput = ui.h('input', {
      id: 'energie-capacite-utile',
      type: 'number', inputmode: 'decimal', min: 0, step: 'any',
      value: so.capaciteUtile,
      placeholder: 'facultatif',
      onInput: function () { so.capaciteUtile = capaciteInput.value; sauverEtat(etat); maj(); }
    });

    [['2', 'Hiver ≈ 2 h'], ['4.5', 'Été ≈ 4,5 h']].forEach(function (opt) {
      const btn = ui.h('button', {
        type: 'button',
        class: 'chip',
        text: opt[1],
        'aria-pressed': String(so.hps === opt[0]),
        onClick: function () {
          so.hps = opt[0];
          hpsInput.value = opt[0];
          majChipsHps();
          sauverEtat(etat);
          maj();
        }
      });
      chipsHps.push({ hps: opt[0], btn: btn });
    });

    maj();

    conteneur.appendChild(carte(
      'Recharge solaire',
      'Estimez la production d’un panneau et le temps de recharge d’une batterie.',
      'sun',
      ui.h('div', { class: 'form-grid mt-2' },
        champAvecInput({ id: 'energie-wc', label: 'Puissance crête du panneau (Wc)', input: wcInput, hint: 'Exemples courants : 100, 200 ou 300 Wc. Additionnez les panneaux pour une assembly.' }),
        champAvecInput({ id: 'energie-hps', label: 'Heures de plein soleil équivalentes / jour', input: hpsInput, hint: 'Ajustable : ≈ 2 h en hiver, 4 à 5 h en été en France métropolitaine.' })
      ),
      ui.h('div', { class: 'field mt-1' },
        ui.h('span', { class: 'label', text: 'Saison rapide' }),
        ui.h('div', { class: 'chips' }, chipsHps.map(function (c) { return c.btn; }))
      ),
      ui.h('div', { class: 'form-grid mt-2' },
        champAvecInput({ id: 'energie-rendement', label: 'Rendement global (%)', input: rendementInput, hint: '75 % par défaut : pertes du panneau, du régulateur, des batteries et de la chaleur.' }),
        champAvecInput({ id: 'energie-consommation-solaire', label: 'Consommation à couvrir (Wh / jour)', input: consommationInput, hint: '0 si vous ne faites que recharger une batterie.' })
      ),
      ui.h('div', { class: 'field mt-2' },
        ui.h('label', { for: 'energie-capacite-utile', text: 'Capacité utile de la batterie à recharger (Wh, facultatif)' }),
        ui.h('div', { class: 'input-group' }, capaciteInput, ui.h('span', { class: 'unit', text: 'Wh' })),
        ui.h('div', { class: 'field-hint', text: 'Énergie réellement stockée : tension × capacité × profondeur de décharge (voir l’onglet Autonomie).' })
      ),
      resultat
    ));
  }

  /* ---------- Avertissements & rappels ---------- */

  function carteAvertissements() {
    return carte(
      'Avertissements de sécurité',
      null,
      'alert',
      ui.callout({
        tone: 'danger',
        title: 'Jamais de groupe électrogène en intérieur',
        text: 'Un groupe électrogène — même « inverseur » — produit du monoxyde de carbone, un gaz inodore et mortel. Ne le faites jamais tourner à l’intérieur, dans un garage fermé, une cave ou près d’une ouverture. Utilisez-le exclusivement à l’extérieur, loin des portes et fenêtres.'
      }),
      ui.callout({
        tone: 'warn',
        title: 'Batteries : froid, courts-circuits et surcharge',
        text: 'Le froid réduit fortement la capacité des batteries (surtout lithium) : stockez-les à l’abri du gel. Protégez les bornes contre les objets métalliques (court-circuit), ne mélangez pas des batteries de tensions ou de technologies différentes et respectez les fusibles. Une batterie gonflée ou qui fuit se met au rebut en toute sécurité.'
      }),
      ui.callout({
        tone: 'warn',
        title: '230 volts : sans bricolage',
        text: 'Ne bricolez jamais une installation 230 V sans compétence : risque d’électrocution et d’incendie. Pour du 12 V vers 230 V, utilisez un onduleur certifié, et confiez toute installation fixe à un professionnel.'
      }),
      ui.callout({
        tone: 'info',
        title: 'Rendements variables',
        text: 'Les valeurs de ce calculateur sont des repères : rendements d’onduleur, de panneaux et de batteries variables selon la température, l’âge des équipements et l’orientation. Vérifiez toujours les fiches techniques.'
      })
    );
  }

  function carteRappels() {
    return carte(
      'Pour aller plus loin',
      null,
      null,
      ui.h('ul', { class: 'bullets small' },
        ui.h('li', {}, ui.h('a', { href: '#/fiches/economiser-energie', text: 'Fiche « Économiser l’énergie »' }), ' : sobriété, éclairage et gestion des priorités.'),
        ui.h('li', {}, ui.h('a', { href: '#/fiches/faire-du-feu', text: 'Fiche « Faire du feu »' }), ' : chauffage et cuisson quand l’électricité manque.'),
        ui.h('li', {}, ui.h('a', { href: '#/stock', text: 'Inventaire des réserves' }), ' : suivez l’eau, la nourriture et le matériel dont vous disposez.'),
        ui.h('li', {}, ui.h('a', { href: '#/plan', text: 'Plan familial' }), ' : prévoyez qui fait quoi et où l’on se retrouve en cas de coupure longue.')
      )
    );
  }

  /* ---------- Vue ---------- */

  function mount(el, ctx) {
    const etat = chargerEtat();
    ui.clear(el);

    if (!calc) {
      el.appendChild(ui.callout({ tone: 'danger', title: 'Outil indisponible', text: 'Le module de calcul d’énergie n’a pas été chargé.' }));
      return;
    }

    const racine = ui.h('div', { class: 'energie-vue' });
    racine.appendChild(ui.h('div', { class: 'print-only print-header', text: 'Abri — Énergie : bilan, autonomie et solaire' }));

    racine.appendChild(ui.h('header', { class: 'page-head' },
      ui.h('div', { class: 'eyebrow', html: ui.icon('bolt', 15) + '<span>Outil</span>' }),
      ui.h('h1', { text: 'Énergie' }),
      ui.h('p', { class: 'lede', text: 'Estimez votre consommation, l’autonomie de vos batteries et la production solaire : de quoi préparer une coupure d’électricité durable.' }),
      ui.h('div', { class: 'btn-row mt-2 no-print' },
        ui.h('button', {
          type: 'button',
          class: 'btn btn-ghost btn-small',
          onClick: function () { if (typeof window !== 'undefined' && window.print) window.print(); }
        }, ui.h('span', { html: ui.icon('print', 16) }), ui.h('span', { text: 'Imprimer' }))
      )
    ));

    const panneau = ui.h('div', { class: 'energie-panneau' });
    const onglets = [
      { id: 'bilan', label: 'Bilan de consommation' },
      { id: 'autonomie', label: 'Autonomie batterie' },
      { id: 'solaire', label: 'Recharge solaire' }
    ];
    const boutons = onglets.map(function (o) {
      return ui.h('button', {
        type: 'button',
        class: 'energie-onglet',
        'aria-pressed': String(etat.onglet === o.id),
        text: o.label,
        onClick: function () { activer(o.id); }
      });
    });

    function majOnglets() {
      boutons.forEach(function (b, i) {
        b.setAttribute('aria-pressed', String(onglets[i].id === etat.onglet));
      });
    }

    function monterOnglet(id) {
      ui.clear(panneau);
      if (id === 'autonomie') monterAutonomie(panneau, etat);
      else if (id === 'solaire') monterSolaire(panneau, etat);
      else monterBilan(panneau, etat);
    }

    function activer(id) {
      etat.onglet = id === 'autonomie' ? 'autonomie' : id === 'solaire' ? 'solaire' : 'bilan';
      sauverEtat(etat);
      majOnglets();
      monterOnglet(etat.onglet);
    }

    racine.appendChild(ui.h('div', { class: 'energie-onglets no-print', role: 'group', 'aria-label': 'Sections de l’outil Énergie' }, boutons));
    racine.appendChild(panneau);

    const pied = ui.h('div', { class: 'energie-pied' });
    pied.appendChild(carteAvertissements());
    pied.appendChild(carteRappels());
    racine.appendChild(pied);

    el.appendChild(racine);

    majOnglets();
    monterOnglet(etat.onglet);
  }

  Abri.views.register({
    id: 'energie',
    label: 'Énergie',
    icon: 'bolt',
    group: 'outils',
    order: 50,
    description: 'Batteries, panneaux solaires et autonomie électrique',
    keywords: ['batterie', 'solaire', 'watts', 'autonomie'],
    mount: mount
  });

  if (Abri.search && typeof Abri.search.add === 'function') {
    Abri.search.add({
      id: 'energie:bilan',
      title: 'Bilan de consommation électrique',
      subtitle: 'Wh par jour, watts moyens et repère mensuel pour un foyer',
      section: 'Outil',
      text: 'consommation bilan watt heure lampe radio smartphone ordinateur réfrigérateur powerbank watts moyens kilowattheures',
      keywords: ['consommation', 'watts', 'bilan'],
      route: '#/energie'
    });
    Abri.search.add({
      id: 'energie:autonomie',
      title: 'Autonomie d’une batterie',
      subtitle: 'Énergie nominale, décharge utile et autonomie en heures',
      section: 'Outil',
      text: 'autonomie batterie 12 V 24 V 48 V ampères-heures Ah LiFePO4 lithium plomb AGM profondeur de décharge onduleur 230 V',
      keywords: ['autonomie', 'batterie', 'onduleur'],
      route: '#/energie'
    });
    Abri.search.add({
      id: 'energie:solaire',
      title: 'Recharge solaire',
      subtitle: 'Production d’un panneau et temps de recharge de batterie',
      section: 'Outil',
      text: 'solaire panneau watt crête Wc heures plein soleil rendement recharge batterie France hiver été',
      keywords: ['solaire', 'panneau', 'recharge'],
      route: '#/energie'
    });
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
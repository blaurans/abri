/* Abri — vue Eau (volet « Outils Eau & Réserves »).
   Purifier l'eau (ébullition, eau de Javel, rappels filtres/UV/distillation)
   et calculer les besoins du foyer. Aucun accès au DOM au chargement. */
(function (root) {
  'use strict';

  const Abri = root.Abri;
  if (!Abri) return;

  const ui = Abri.ui;
  const calc = Abri.eauCalc;
  const STORE_KEY = 'eau.inputs';

  const DEFAUTS = {
    onglet: 'purifier',
    ebullition: { altitude: 0 },
    javel: { volume: 1, concentration: 2.6, clarte: 'claire', froide: false },
    besoins: { adultes: 2, enfants: 0, jours: 3, animaux: 0, scenario: 'minimum' }
  };

  function nombreOu(valeur, defaut) {
    if (typeof valeur === 'string') valeur = valeur.trim().replace(',', '.');
    if (valeur == null || valeur === '') return defaut;
    const n = Number(valeur);
    return Number.isFinite(n) ? n : defaut;
  }

  function chargerEtat() {
    const brut = Abri.store.get(STORE_KEY, null);
    const s = brut && typeof brut === 'object' ? brut : {};
    const eb = s.ebullition && typeof s.ebullition === 'object' ? s.ebullition : {};
    const ja = s.javel && typeof s.javel === 'object' ? s.javel : {};
    const be = s.besoins && typeof s.besoins === 'object' ? s.besoins : {};
    const clartes = ['claire', 'trouble', 'non-filtree'];
    return {
      onglet: s.onglet === 'besoins' ? 'besoins' : 'purifier',
      ebullition: {
        altitude: nombreOu(eb.altitude, DEFAUTS.ebullition.altitude)
      },
      javel: {
        volume: nombreOu(ja.volume, DEFAUTS.javel.volume),
        concentration: nombreOu(ja.concentration, DEFAUTS.javel.concentration),
        clarte: clartes.indexOf(ja.clarte) !== -1 ? ja.clarte : DEFAUTS.javel.clarte,
        froide: ja.froide === true || ja.froide === 'true'
      },
      besoins: {
        adultes: nombreOu(be.adultes, DEFAUTS.besoins.adultes),
        enfants: nombreOu(be.enfants, DEFAUTS.besoins.enfants),
        jours: nombreOu(be.jours, DEFAUTS.besoins.jours),
        animaux: nombreOu(be.animaux, DEFAUTS.besoins.animaux),
        scenario: be.scenario === 'confort' ? 'confort' : 'minimum'
      }
    };
  }

  function sauver(etat) {
    Abri.store.set(STORE_KEY, etat);
  }

  function lireNombre(input) {
    if (!input) return NaN;
    const brut = String(input.value == null ? '' : input.value).trim().replace(',', '.');
    if (brut === '') return NaN;
    return Number(brut);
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

  function formaterLitres(valeur) {
    const n = Number(valeur);
    if (!Number.isFinite(n)) return '—';
    const decimales = Math.abs(n - Math.round(n)) < 1e-9 ? 0 : 2;
    return formater(n, decimales);
  }

  function champAvecInput(opts) {
    const children = [ui.h('label', { for: opts.id, text: opts.label }), opts.input];
    if (opts.hint) children.push(ui.h('div', { class: 'field-hint', text: opts.hint }));
    return ui.h('div', { class: 'field' }, children);
  }

  /* ---------- Onglet « Purifier l'eau » ---------- */

  function monterPurifier(conteneur, etat) {
    conteneur.appendChild(carteEbullition(etat));
    conteneur.appendChild(carteJavel(etat));
    conteneur.appendChild(carteAvertissements());
    conteneur.appendChild(carteRappels());
    conteneur.appendChild(carteSources());
  }

  function carteEbullition(etat) {
    const resultat = ui.h('div', { class: 'eau-resultat', 'aria-live': 'polite' });
    const input = ui.h('input', {
      id: 'eau-altitude',
      type: 'number',
      inputmode: 'numeric',
      min: 0,
      max: 5000,
      step: 50,
      value: String(etat.ebullition.altitude),
      onInput: function () {
        etat.ebullition.altitude = input.value;
        sauver(etat);
        majEbullition(resultat, input.value);
      }
    });

    function majEbullition(zone, valeur) {
      ui.clear(zone);
      const res = calc.consigneEbullition(valeur === '' ? 0 : valeur);
      if (!res.ok) {
        zone.appendChild(ui.callout({ tone: 'warn', title: 'Altitude à vérifier', text: res.error }));
        return;
      }
      zone.appendChild(ui.h('div', { class: 'eau-stats' },
        ui.h('div', { class: 'eau-stat eau-stat-principal' },
          ui.h('span', { class: 'eau-stat-valeur', text: res.minutes + ' min' }),
          ui.h('span', { class: 'eau-stat-label', text: res.hauteAltitude ? 'à gros bouillons (altitude > 2 000 m)' : 'à gros bouillons (jusqu’à 2 000 m)' })
        ),
        ui.h('div', { class: 'eau-stat' },
          ui.h('span', { class: 'eau-stat-valeur eau-stat-texte', text: 'Eau claire' }),
          ui.h('span', { class: 'eau-stat-label', text: 'filtrer ou laisser décanter avant de faire bouillir' })
        )
      ));
      zone.appendChild(ui.callout({
        tone: 'ok',
        title: res.consigne,
        text: res.refroidissement
      }));
      zone.appendChild(ui.h('p', { class: 'eau-source-note small muted', text: 'Repère : ' + res.source + '. L’ébullition est la méthode la plus sûre pour détruire les microbes ; elle ne débarrasse pas l’eau des produits chimiques ni des carburants.' }));
    }

    majEbullition(resultat, etat.ebullition.altitude);

    return ui.h('section', { class: 'card eau-carte' },
      ui.h('div', { class: 'eau-carte-head' },
        ui.h('span', { class: 'card-icon', html: ui.icon('flame', 21) }),
        ui.h('div', {},
          ui.h('h2', { class: 'eau-titre', text: 'Faire bouillir l’eau' }),
          ui.h('p', { class: 'muted small', text: 'La méthode la plus sûre pour rendre une eau claire propre à la boisson.' })
        )
      ),
      ui.h('div', { class: 'form-grid mt-2' },
        champAvecInput({
          id: 'eau-altitude',
          label: 'Altitude (m)',
          input: input,
          hint: '0 m au niveau de la mer ; au-dessus de 2 000 m, l’eau bout à plus basse température : poursuivez 3 minutes.'
        })
      ),
      resultat
    );
  }

  function carteJavel(etat) {
    const resultat = ui.h('div', { class: 'eau-resultat', 'aria-live': 'polite' });

    function majJavel() {
      ui.clear(resultat);
      const res = calc.doseJavel({
        volumeLitres: lireNombre(volumeInput),
        concentration: lireNombre(concInput),
        clarte: clarteSelect.value,
        froide: froideInput.checked
      });
      if (!res.ok) {
        const estRefus = res.code === 'eau-trouble-non-filtree';
        resultat.appendChild(ui.callout({
          tone: estRefus ? 'danger' : 'warn',
          title: estRefus ? 'Eau trouble non filtrée : ne pas chlorer ainsi' : 'Calcul impossible',
          text: res.error
        }));
        return;
      }

      const badges = [];
      if (res.facteur === 2) badges.push(ui.h('span', { class: 'badge badge-warn', text: 'Dose doublée' }));
      badges.push(ui.h('span', { class: 'badge badge-info', text: 'Repère CDC' }));
      badges.push(ui.h('span', { class: 'badge', text: 'Contact ' + res.tempsContactMinutes + ' min' }));

      resultat.appendChild(ui.h('div', { class: 'eau-resultat-tete' },
        ui.h('div', { class: 'card-title', text: 'Dose à ajouter' }),
        ui.h('div', { class: 'flex flex-wrap gap-1' }, badges)
      ));

      resultat.appendChild(ui.h('div', { class: 'eau-stats' },
        ui.h('div', { class: 'eau-stat eau-stat-principal' },
          ui.h('span', { class: 'eau-stat-valeur', text: formater(res.ml, 2) + ' mL' }),
          ui.h('span', { class: 'eau-stat-label', text: 'd’eau de Javel à ' + formater(res.concentration, 2) + ' % de chlore actif' })
        ),
        ui.h('div', { class: 'eau-stat' },
          ui.h('span', { class: 'eau-stat-valeur', text: '≈ ' + formater(res.gouttes, 0) + ' goutte' + (res.gouttes > 1 ? 's' : '') }),
          ui.h('span', { class: 'eau-stat-label', text: 'équivalent indicatif (1 goutte ≈ 0,05 mL)' })
        ),
        ui.h('div', { class: 'eau-stat' },
          ui.h('span', { class: 'eau-stat-valeur', text: res.tempsContactMinutes + ' min' }),
          ui.h('span', { class: 'eau-stat-label', text: 'de contact minimum avant de boire' })
        )
      ));

      const etapes = [];
      etapes.push('Pour ' + formater(res.volumeLitres, 2) + ' L d’eau ' + (res.clarte === 'claire' ? 'claire' : 'trouble ou colorée, filtrée au préalable') + (res.froide ? ' et très froide' : '') + ', ajoutez ' + formater(res.ml, 2) + ' mL de Javel à ' + formater(res.concentration, 2) + ' % de chlore actif (≈ ' + res.gouttes + ' goutte' + (res.gouttes > 1 ? 's' : '') + ').');
      etapes.push('Mélangez bien, couvrez et laissez agir au moins ' + res.tempsContactMinutes + ' minutes (davantage si l’eau est très froide).');
      etapes.push('Stockez dans un récipient propre et fermé, à l’abri de la lumière.');

      resultat.appendChild(ui.h('ol', { class: 'steps mt-2' }, etapes.map(function (t) { return ui.h('li', { text: t }); })));

      resultat.appendChild(ui.h('p', { class: 'eau-detail small', text: 'Calcul : ' + res.formule.calcul + ' (base ' + res.formule.referenceMgL + ' mg de chlore actif par litre, × ' + res.formule.facteur + '). ' + res.goutteNote }));

      resultat.appendChild(ui.h('p', { class: 'eau-source-note small muted', text: 'Sources : ' + res.source + '.' }));
    }

    const volumeInput = ui.h('input', {
      id: 'eau-volume',
      type: 'number',
      inputmode: 'decimal',
      min: 0.1,
      max: 10000,
      step: 0.5,
      value: String(etat.javel.volume),
      onInput: function () {
        etat.javel.volume = volumeInput.value;
        sauver(etat);
        majJavel();
      }
    });

    const concInput = ui.h('input', {
      id: 'eau-concentration',
      type: 'number',
      inputmode: 'decimal',
      min: 1,
      max: 20,
      step: 0.1,
      value: String(etat.javel.concentration),
      list: 'eau-concentrations',
      onInput: function () {
        etat.javel.concentration = concInput.value;
        sauver(etat);
        majJavel();
      }
    });

    const clarteSelect = ui.h('select', {
      id: 'eau-clarte',
      onChange: function () {
        etat.javel.clarte = clarteSelect.value;
        sauver(etat);
        majJavel();
      }
    },
      ui.h('option', { value: 'claire', selected: etat.javel.clarte === 'claire', text: 'Eau claire' }),
      ui.h('option', { value: 'trouble', selected: etat.javel.clarte === 'trouble', text: 'Trouble ou colorée, déjà filtrée' }),
      ui.h('option', { value: 'non-filtree', selected: etat.javel.clarte === 'non-filtree', text: 'Trouble, non filtrée (déconseillé)' })
    );

    const froideInput = ui.h('input', {
      id: 'eau-froide',
      type: 'checkbox',
      checked: etat.javel.froide,
      onChange: function () {
        etat.javel.froide = froideInput.checked;
        sauver(etat);
        majJavel();
      }
    });

    majJavel();

    return ui.h('section', { class: 'card eau-carte' },
      ui.h('div', { class: 'eau-carte-head' },
        ui.h('span', { class: 'card-icon', html: ui.icon('drop', 21) }),
        ui.h('div', {},
          ui.h('h2', { class: 'eau-titre', text: 'Désinfecter à l’eau de Javel' }),
          ui.h('p', { class: 'muted small', text: 'Lisez la concentration en chlore actif sur l’étiquette de votre flacon : ne l’inventez pas et ne la confondez pas avec le degré chlorométrique.' })
        )
      ),
      ui.h('div', { class: 'form-grid mt-2' },
        ui.h('div', { class: 'field' },
          ui.h('label', { for: 'eau-volume', text: 'Volume d’eau à traiter' }),
          ui.h('div', { class: 'input-group' }, volumeInput, ui.h('span', { class: 'unit', text: 'litres' })),
          ui.h('div', { class: 'field-hint', text: 'Mesurez le volume avec un récipient propre et gradué.' })
        ),
        ui.h('div', { class: 'field' },
          ui.h('label', { for: 'eau-concentration', text: 'Concentration en chlore actif' }),
          ui.h('div', { class: 'input-group' }, concInput, ui.h('span', { class: 'unit', text: '%' })),
          ui.h('div', { class: 'field-hint', text: 'Exemples courants en France : 2,6 % (bouteille prête à l’emploi) ou 9,6 % (berlingot, à diluer selon l’étiquette).' }),
          ui.h('datalist', { id: 'eau-concentrations' },
            ui.h('option', { value: '2.6' }),
            ui.h('option', { value: '9.6' }),
            ui.h('option', { value: '5' })
          )
        ),
        ui.h('div', { class: 'field' },
          ui.h('label', { for: 'eau-clarte', text: 'Clarté de l’eau' }),
          clarteSelect,
          ui.h('div', { class: 'field-hint', text: 'Une eau trouble ou colorée doit d’abord être filtrée ou laissée décanter ; la dose est alors doublée.' })
        )
      ),
      ui.h('label', { class: 'check mt-1', for: 'eau-froide' }, froideInput, ui.h('span', { text: 'L’eau est très froide (dose également doublée)' })),
      resultat
    );
  }

  function carteAvertissements() {
    return ui.h('section', { class: 'card eau-carte eau-avertissements' },
      ui.h('h2', { class: 'eau-titre', text: 'Avertissements de sécurité' }),
      ui.callout({
        tone: 'danger',
        title: 'Ne mélangez jamais les produits',
        text: 'N’ajoutez jamais d’autre produit à l’eau de Javel (acide, vinaigre, ammoniaque, désinfestant, autre désinfectant) : le mélange peut dégager des gaz toxiques. N’utilisez que de l’eau de Javel non parfumée, sans additif ni colorant.'
      }),
      ui.callout({
        tone: 'danger',
        title: 'Jamais sur une eau trouble non filtrée',
        text: 'Filtrez d’abord l’eau à travers un tissu propre, un filtre à café ou un filtre adapté, ou laissez-la décanter et prélevez l’eau claire. Une eau trouble ou colorée non filtrée peut contenir des particules qui protègent les microbes et consomment le chlore.'
      }),
      ui.callout({
        tone: 'warn',
        title: 'Eau à l’odeur de chlore',
        text: 'Une légère odeur de chlore est normale. Si l’odeur est forte ou piquante, ne buvez pas cette eau : préparez une nouvelle solution avec une dose mesurée plutôt que d’en rajouter « au jugé ».'
      }),
      ui.callout({
        tone: 'warn',
        title: 'Conservation de l’eau de Javel',
        text: 'Un flacon fermé se conserve à l’abri de la lumière et de la chaleur ; sa teneur en chlore actif diminue avec le temps. Une solution diluée doit être utilisée dans les 24 heures. Préparez juste la quantité nécessaire.'
      }),
      ui.callout({
        tone: 'info',
        title: 'Ne remplace pas un avis sanitaire',
        text: 'Ces doses sont des repères d’urgence pour une eau claire destinée à la boisson. En cas de coupure d’eau ou de pollution suspectée, suivez les consignes de l’ARS, de la préfecture ou de votre mairie. En cas de doute, buvez de l’eau embouteillée ou faites bouillir l’eau. L’eau de Javel n’élimine pas tous les parasites (notamment Cryptosporidium) ; ne l’utilisez pas sur une eau contenant des carburants ou des produits chimiques.'
      })
    );
  }

  function carteRappels() {
    const lignes = [
      ['Filtres (tissu, filtre à eau portatif)', 'Retiennent les particules et beaucoup de bactéries/parasites si le filtre est adapté (pores ≤ 1 µm pour Giardia/Cryptosporidium, ≤ 0,3 µm pour les bactéries).', 'Ne retiennent pas les virus pour la plupart : complétez par une ébullition ou une désinfection chimique. Un filtre ne doit pas servir à l’eau trouble sans être entretenu.'],
      ['UV (lampe ou appareil portatif)', 'Détruisent les microbes dans une eau claire et limpide, sans produire de goût.', 'N’agissent pas dans une eau trouble (les particules bloquent les rayons) : filtrez d’abord. Efficacité conditionnée à la dose et au temps d’exposition de l’appareil ; pas de protection contre une recontamination.'],
      ['Distillation', 'Élimine les microbes et sépare la plupart des sels et contaminants dissous.', 'Consomme beaucoup d’énergie et de temps ; certains composés volatils (carburants, solvants…) peuvent passer avec la vapeur. C’est un recours, pas la méthode de première intention.']
    ];

    const table = ui.h('div', { class: 'table-wrap' },
      ui.h('table', {},
        ui.h('thead', {},
          ui.h('tr', {},
            ui.h('th', { scope: 'col', text: 'Méthode' }),
            ui.h('th', { scope: 'col', text: 'Ce qu’elle fait' }),
            ui.h('th', { scope: 'col', text: 'Limites' })
          )
        ),
        ui.h('tbody', {}, lignes.map(function (l) {
          return ui.h('tr', {},
            ui.h('th', { scope: 'row', text: l[0] }),
            ui.h('td', { text: l[1] }),
            ui.h('td', { text: l[2] })
          );
        }))
      )
    );

    return ui.h('section', { class: 'card eau-carte' },
      ui.h('h2', { class: 'eau-titre', text: 'Rappels : filtres, UV et distillation' }),
      ui.h('p', { class: 'muted small', text: 'Ces méthodes ne se valent pas et ne remplacent pas l’ébullition pour une eau de qualité inconnue. En cas de doute sur l’origine de l’eau, préférez l’ébullition.' }),
      table,
      ui.h('p', { class: 'small' },
        ui.h('a', { href: '#/fiches/purifier-eau', text: 'Lire la fiche complète « Purifier l’eau »' })
      )
    );
  }

  function carteSources() {
    return ui.h('section', { class: 'card card-subtle eau-carte' },
      ui.h('h2', { class: 'eau-titre', text: 'Sources et date de vérification' }),
      ui.h('ul', { class: 'bullets small' }, calc.SOURCES.map(function (s) {
        return ui.h('li', {},
          ui.h('strong', { text: s.organisme + ' — ' + s.titre }),
          ' (' + s.date + '). ' + s.resume
        );
      })),
      ui.h('p', { class: 'small muted', text: 'Règles vérifiées en décembre 2026. L’application fonctionne hors-ligne : ces références sont citées sans lien externe.' })
    );
  }

  /* ---------- Onglet « Besoins du foyer » ---------- */

  function monterBesoins(conteneur, etat) {
    const resultat = ui.h('div', { class: 'eau-resultat', 'aria-live': 'polite' });
    const chips = [];

    function majBesoins() {
      ui.clear(resultat);
      const res = calc.besoinsEau({
        adultes: lireNombre(adultesInput),
        enfants: lireNombre(enfantsInput),
        jours: lireNombre(joursInput),
        animaux: animauxInput.value.trim() === '' ? 0 : lireNombre(animauxInput),
        scenario: etat.besoins.scenario
      });
      if (!res.ok) {
        resultat.appendChild(ui.callout({ tone: 'warn', title: 'Calcul impossible', text: res.error }));
        return;
      }

      const estFourchette = res.animaux > 0;
      const totalTexte = estFourchette
        ? formaterLitres(res.totalMin) + ' à ' + formaterLitres(res.totalMax) + ' L'
        : formaterLitres(res.totalMax) + ' L';
      const jourTexte = estFourchette
        ? formaterLitres(res.parJourMin) + ' à ' + formaterLitres(res.parJourMax) + ' L'
        : formaterLitres(res.parJourMax) + ' L';

      resultat.appendChild(ui.h('div', { class: 'card-title mt-2', text: 'Besoins estimés' }));
      resultat.appendChild(ui.h('div', { class: 'eau-stats' },
        ui.h('div', { class: 'eau-stat eau-stat-principal' },
          ui.h('span', { class: 'eau-stat-valeur', text: totalTexte }),
          ui.h('span', { class: 'eau-stat-label', text: 'pour ' + res.personnes + ' personne' + (res.personnes > 1 ? 's' : '') + ' pendant ' + res.jours + ' jour' + (res.jours > 1 ? 's' : '') + (res.animaux > 0 ? ' (+ ' + res.animaux + ' animal' + (res.animaux > 1 ? 'x' : '') + ')' : '') })
        ),
        ui.h('div', { class: 'eau-stat' },
          ui.h('span', { class: 'eau-stat-valeur', text: jourTexte }),
          ui.h('span', { class: 'eau-stat-label', text: 'par jour' })
        ),
        ui.h('div', { class: 'eau-stat' },
          ui.h('span', { class: 'eau-stat-valeur', text: res.litresParPersonneJour + ' L' }),
          ui.h('span', { class: 'eau-stat-label', text: 'par personne et par jour (' + (res.scenario === 'confort' ? 'confort' : 'minimum vital') + ')' })
        )
      ));

      if (estFourchette) {
        resultat.appendChild(ui.callout({
          tone: 'info',
          title: 'Fourchette pour les animaux',
          text: 'Les animaux sont comptés entre ' + formaterLitres(res.animauxJourMin) + ' et ' + formaterLitres(res.animauxJourMax) + ' L par jour au total (0,5 à 2 L par animal selon sa taille). Les équivalents de contenants ci-dessous sont calculés sur la borne haute, pour couvrir le besoin.'
        }));
      }

      resultat.appendChild(ui.h('div', { class: 'eau-contenants' },
        [
          ['Packs de 1,5 L', res.equivalentsMax.packs1_5, 'pack' + (res.equivalentsMax.packs1_5 > 1 ? 's' : '')],
          ['Bidons de 5 L', res.equivalentsMax.bidons5, 'bidon' + (res.equivalentsMax.bidons5 > 1 ? 's' : '')],
          ['Jerricans de 10 L', res.equivalentsMax.jerricans10, 'jerrican' + (res.equivalentsMax.jerricans10 > 1 ? 's' : '')],
          ['Jerricans de 20 L', res.equivalentsMax.jerricans20, 'jerrican' + (res.equivalentsMax.jerricans20 > 1 ? 's' : '')]
        ].map(function (c) {
          return ui.h('div', { class: 'eau-contenant' },
            ui.h('span', { class: 'eau-contenant-valeur', text: formater(c[1], 0) }),
            ui.h('span', { class: 'eau-contenant-label', text: c[0] }),
            ui.h('span', { class: 'eau-contenant-note', text: 'à prévoir (arrondi supérieur)' })
          );
        })
      ));

      resultat.appendChild(ui.h('p', { class: 'eau-detail small', text: 'Détail : ' + res.personnes + ' personne' + (res.personnes > 1 ? 's' : '') + ' × ' + res.litresParPersonneJour + ' L × ' + res.jours + ' jour' + (res.jours > 1 ? 's' : '') + ' = ' + formaterLitres(res.totalMin === res.totalMax ? res.totalMax : res.litresPersonnesJour * res.jours) + ' L' + (estFourchette ? ' pour les personnes, plus l’eau des animaux.' : '.') }));
    }

    const adultesInput = ui.h('input', {
      id: 'eau-adultes', type: 'number', inputmode: 'numeric', min: 0, max: 50, step: 1,
      value: String(etat.besoins.adultes),
      onInput: function () { etat.besoins.adultes = adultesInput.value; sauver(etat); majBesoins(); }
    });
    const enfantsInput = ui.h('input', {
      id: 'eau-enfants', type: 'number', inputmode: 'numeric', min: 0, max: 50, step: 1,
      value: String(etat.besoins.enfants),
      onInput: function () { etat.besoins.enfants = enfantsInput.value; sauver(etat); majBesoins(); }
    });
    const joursInput = ui.h('input', {
      id: 'eau-jours', type: 'number', inputmode: 'numeric', min: 1, max: 365, step: 1,
      value: String(etat.besoins.jours),
      onInput: function () { etat.besoins.jours = joursInput.value; sauver(etat); majBesoins(); }
    });
    const animauxInput = ui.h('input', {
      id: 'eau-animaux', type: 'number', inputmode: 'numeric', min: 0, max: 100, step: 1,
      value: String(etat.besoins.animaux),
      onInput: function () { etat.besoins.animaux = animauxInput.value; sauver(etat); majBesoins(); }
    });

    [['minimum', 'Minimum vital — 3 L/personne/jour'], ['confort', 'Confort — 5 L/personne/jour']].forEach(function (opt) {
      const btn = ui.h('button', {
        type: 'button',
        class: 'chip',
        'aria-pressed': String(etat.besoins.scenario === opt[0]),
        text: opt[1],
        onClick: function () {
          etat.besoins.scenario = opt[0];
          sauver(etat);
          chips.forEach(function (c) { c.btn.setAttribute('aria-pressed', String(c.id === opt[0])); });
          majBesoins();
        }
      });
      chips.push({ id: opt[0], btn: btn });
    });

    majBesoins();

    conteneur.appendChild(ui.h('section', { class: 'card eau-carte' },
      ui.h('div', { class: 'eau-carte-head' },
        ui.h('span', { class: 'card-icon', html: ui.icon('users', 21) }),
        ui.h('div', {},
          ui.h('h2', { class: 'eau-titre', text: 'Calculer les besoins du foyer' }),
          ui.h('p', { class: 'muted small', text: 'Estimez le volume à stocker pour boire, cuisiner et assurer l’hygiène de base.' })
        )
      ),
      ui.h('div', { class: 'form-grid mt-2' },
        champAvecInput({ id: 'eau-adultes', label: 'Adultes', input: adultesInput }),
        champAvecInput({ id: 'eau-enfants', label: 'Enfants', input: enfantsInput }),
        champAvecInput({ id: 'eau-jours', label: 'Nombre de jours', input: joursInput }),
        champAvecInput({ id: 'eau-animaux', label: 'Animaux (facultatif)', input: animauxInput, hint: '0,5 à 2 L par animal et par jour selon sa taille.' })
      ),
      ui.h('div', { class: 'field mt-2' },
        ui.h('span', { class: 'label', text: 'Scénario' }),
        ui.h('div', { class: 'chips' }, chips.map(function (c) { return c.btn; }))
      ),
      resultat
    ));

    conteneur.appendChild(ui.h('section', { class: 'card card-subtle eau-carte' },
      ui.h('h2', { class: 'eau-titre', text: 'Hypothèses de calcul' }),
      ui.h('ul', { class: 'bullets small' },
        ui.h('li', { text: 'Minimum vital : 3 litres par personne et par jour (boisson, cuisson et hygiène de base). Confort : 5 litres par personne et par jour.' }),
        ui.h('li', { text: 'Les enfants sont comptés comme une personne à part entière dans cette estimation simple ; adaptez à la hausse par forte chaleur, en cas d’effort ou de besoins médicaux.' }),
        ui.h('li', { text: 'Animaux : fourchette de 0,5 à 2 L par animal et par jour selon la taille (petit animal à grand chien).' }),
        ui.h('li', { text: 'Les équivalents de contenants arrondissent au supérieur pour couvrir le besoin ; les packs de 1,5 L, bidons de 5 L et jerricans de 10 et 20 L sont des exemples courants.' }),
        ui.h('li', { text: 'Cette estimation ne couvre pas la lessive, le nettoyage ni l’arrosage : ajoutez une réserve séparée si nécessaire.' })
      ),
      ui.h('p', { class: 'small' },
        ui.h('a', { href: '#/fiches/purifier-eau', text: 'Purifier l’eau : la fiche pratique' }),
        ' · ',
        ui.h('a', { href: '#/stock', text: 'Inventaire des réserves' })
      )
    ));
  }

  /* ---------- Vue ---------- */

  function mount(el, ctx) {
    const etat = chargerEtat();
    ui.clear(el);

    if (!calc) {
      el.appendChild(ui.callout({ tone: 'danger', title: 'Outil indisponible', text: 'Le module de calcul d’eau n’a pas été chargé.' }));
      return;
    }

    const racine = ui.h('div', { class: 'eau-vue' });
    racine.appendChild(ui.h('div', { class: 'print-only print-header', text: 'Abri — Eau : purification et besoins du foyer' }));

    racine.appendChild(ui.h('header', { class: 'page-head' },
      ui.h('div', { class: 'eyebrow', html: ui.icon('drop', 15) + '<span>Outil</span>' }),
      ui.h('h1', { text: 'Eau' }),
      ui.h('p', { class: 'lede', text: 'Purifier l’eau et calculer les besoins du foyer : consignes d’ébullition, dose d’eau de Javel et volumes à stocker.' }),
      ui.h('div', { class: 'btn-row mt-2 no-print' },
        ui.h('button', {
          type: 'button',
          class: 'btn btn-ghost btn-small',
          onClick: function () { if (typeof window !== 'undefined' && window.print) window.print(); }
        }, ui.h('span', { html: ui.icon('print', 16) }), ui.h('span', { text: 'Imprimer' })),
        ui.h('a', { class: 'btn btn-ghost btn-small', href: '#/fiches/purifier-eau' }, ui.h('span', { html: ui.icon('book', 16) }), ui.h('span', { text: 'Fiche « Purifier l’eau »' }))
      )
    ));

    const panneau = ui.h('div', { class: 'eau-panneau' });
    const onglets = [
      { id: 'purifier', label: 'Purifier l’eau' },
      { id: 'besoins', label: 'Besoins du foyer' }
    ];
    const boutons = onglets.map(function (o) {
      return ui.h('button', {
        type: 'button',
        class: 'eau-onglet',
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

    function activer(id) {
      etat.onglet = id === 'besoins' ? 'besoins' : 'purifier';
      sauver(etat);
      majOnglets();
      ui.clear(panneau);
      if (etat.onglet === 'besoins') monterBesoins(panneau, etat);
      else monterPurifier(panneau, etat);
    }

    racine.appendChild(ui.h('div', { class: 'eau-onglets no-print', role: 'group', 'aria-label': 'Sections de l’outil Eau' }, boutons));
    racine.appendChild(panneau);
    el.appendChild(racine);

    majOnglets();
    if (etat.onglet === 'besoins') monterBesoins(panneau, etat);
    else monterPurifier(panneau, etat);
  }

  Abri.views.register({
    id: 'eau',
    label: 'Eau',
    icon: 'drop',
    group: 'outils',
    order: 30,
    description: 'Purifier l’eau et calculer les besoins du foyer',
    keywords: ['javel', 'ébullition', 'potable', 'stockage'],
    mount: mount
  });

  if (Abri.search && typeof Abri.search.add === 'function') {
    Abri.search.add({
      id: 'eau:javel',
      title: 'Désinfecter l’eau à l’eau de Javel',
      subtitle: 'Dose selon volume, concentration en chlore actif et clarté',
      section: 'Outil',
      text: 'javel chlore actif dilution eau potable désinfection dose gouttes 30 minutes eau trouble filtrée',
      keywords: ['javel', 'désinfection', 'chlore', 'gouttes'],
      route: '#/eau'
    });
    Abri.search.add({
      id: 'eau:ebullition',
      title: 'Faire bouillir l’eau selon l’altitude',
      subtitle: '1 minute à gros bouillons, 3 minutes au-dessus de 2 000 m',
      section: 'Outil',
      text: 'ébullition bouillir eau potable altitude microbes 2000 mètres 1 minute 3 minutes',
      keywords: ['ébullition', 'bouillir', 'altitude', 'potable'],
      route: '#/eau'
    });
    Abri.search.add({
      id: 'eau:besoins',
      title: 'Besoins en eau du foyer',
      subtitle: 'Litres par jour, réserves et équivalents en packs ou jerricans',
      section: 'Outil',
      text: 'besoins eau foyer adultes enfants jours animaux minimum vital confort packs bidons jerricans stockage',
      keywords: ['besoins', 'stockage', 'foyer', 'jerrican'],
      route: '#/eau'
    });
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);

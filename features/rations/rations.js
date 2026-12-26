/* ==========================================================================
   Abri — vue Rations & réserves (volet « Outil Rations & réserves »).
   Estimation des calories et des quantités à stocker, panier de base 7 jours,
   conseils de conservation. Entrées mémorisées (rations.inputs).
   Aucune requête externe ; aucun accès DOM au chargement de ce fichier.
   ========================================================================== */
(function (root) {
  'use strict';

  const Abri = root.Abri;
  if (!Abri) return;

  const STORE_KEY = 'rations.inputs';
  const MAX_ENFANTS = 10;

  /** Relit les entrées mémorisées (rations.inputs) en valeurs sûres. */
  function lireEntrees() {
    const brut = Abri.store.get(STORE_KEY, null);
    const obj = brut && typeof brut === 'object' ? brut : {};
    let ages = [];
    if (Array.isArray(obj.ages)) {
      ages = obj.ages
        .map(Number)
        .filter(function (n) { return Number.isFinite(n) && n >= 0 && n <= 17; })
        .map(Math.round)
        .slice(0, MAX_ENFANTS);
    } else if (!Array.isArray(obj.enfants) && Number(obj.enfants || 0) > 0) {
      // Ancien format « nombre d'enfants » sans âge : âge neutre de 8 ans.
      const nb = Math.min(MAX_ENFANTS, Math.round(Number(obj.enfants) || 0));
      for (let i = 0; i < nb; i++) ages.push(8);
    }
    const normalise = Abri.rationsCalc.normaliserEntrees({ adultes: obj.adultes, jours: obj.jours, activite: obj.activite, ajustementPct: obj.ajustementPct });
    return { adultes: normalise.adultes, jours: normalise.jours, activite: normalise.activite, ajustementPct: normalise.ajustementPct, ages: ages };
  }

  function formater(n, digits) {
    return Abri.util.formatNumber(n, digits == null ? 0 : digits);
  }

  function mount(el) {
    const h = Abri.ui.h;
    const icon = Abri.ui.icon;
    const calc = Abri.rationsCalc;

    const entrees = lireEntrees();
    let ages = entrees.ages.slice();

    function sauvegarder() {
      Abri.store.set(STORE_KEY, {
        adultes: entrees.adultes,
        jours: entrees.jours,
        activite: entrees.activite,
        ajustementPct: entrees.ajustementPct,
        enfants: ages.length || undefined,
        ages: ages
      });
    }
    const debouncedSave = Abri.util.debounce(sauvegarder, 300);

    /* ---------- Champs du formulaire ---------- */

    const champAdultes = h('input', {
      type: 'number', inputmode: 'numeric', min: '0', max: '50', step: '1',
      value: String(entrees.adultes),
      'aria-label': 'Nombre d’adultes',
      onInput: function () {
        entrees.adultes = calc.entier(this.value, 0, 50, 1);
        this.value = String(entrees.adultes);
        majTout(); debouncedSave();
      }
    });

    const champJours = h('input', {
      type: 'number', inputmode: 'numeric', min: '1', max: '365', step: '1',
      value: String(entrees.jours),
      'aria-label': 'Durée à couvrir, en jours',
      onInput: function () {
        entrees.jours = calc.entier(this.value, 1, 365, 7);
        this.value = String(entrees.jours);
        majTout(); debouncedSave();
      }
    });

    const champAjustement = h('input', {
      type: 'number', inputmode: 'numeric', min: '-50', max: '100', step: '5',
      value: String(entrees.ajustementPct),
      'aria-label': 'Ajustement en pourcentage',
      onInput: function () {
        const n = Number(this.value);
        entrees.ajustementPct = Number.isFinite(n) ? Math.min(100, Math.max(-50, Math.round(n))) : 0;
        this.value = String(entrees.ajustementPct);
        majTout(); debouncedSave();
      }
    });

    const chipsActivite = calc.ACTIVITES.map(function (a) {
      const chip = h('button', {
        type: 'button', class: 'chip', 'aria-pressed': String(entrees.activite === a.id),
        text: a.label + ' · ' + formater(a.kcal) + ' kcal/j',
        onClick: function () {
          entrees.activite = a.id;
          chipsActivite.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
          majTout(); debouncedSave();
        }
      });
      return chip;
    });

    /* ---------- Enfants : une rangée par âge ---------- */

    const conteneurAges = h('div', { class: 'rations-ages', 'aria-label': 'Âges des enfants' });
    const boutonRetirer = h('button', {
      type: 'button', class: 'btn btn-ghost btn-small',
      html: icon('close', 15) + ' Retirer le dernier',
      onClick: function () {
        ages.pop();
        rendreAges();
        majTout(); debouncedSave();
      }
    });

    function rendreAges() {
      Abri.ui.clear(conteneurAges);
      ages.forEach(function (age, i) {
        conteneurAges.appendChild(h('div', { class: 'rations-age-row' },
          h('label', { class: 'input-group rations-age-input' },
            h('input', {
              type: 'number', inputmode: 'numeric', min: '0', max: '17', step: '1',
              value: String(age),
              'aria-label': 'Âge de l’enfant ' + (i + 1),
              onInput: function () {
                ages[i] = calc.entier(this.value, 0, 17, 8);
                majTout(); debouncedSave();
              }
            }),
            h('span', { class: 'unit', text: 'ans' })
          )
        ));
      });
      boutonRetirer.hidden = ages.length === 0;
    }

    function ajouterEnfant() {
      if (ages.length >= MAX_ENFANTS) {
        Abri.ui.toast('Dix enfants au maximum dans ce calcul.');
        return;
      }
      ages.push(8);
      rendreAges();
      majTout(); debouncedSave();
    }

    /* ---------- Résultat ---------- */

    const resultatStats = h('div', { class: 'grid grid-3 rations-stats' });
    const resultatDetail = h('div', { class: 'mt-2' });
    const repartitionConteneur = h('div', { class: 'mt-2' });

    function majTout() {
      const b = calc.besoinsRations({
        adultes: entrees.adultes,
        enfants: ages,
        jours: entrees.jours,
        activite: entrees.activite,
        ajustementPct: entrees.ajustementPct
      });

      Abri.ui.clear(resultatStats);
      [
        { valeur: formater(b.kcalParJour) + ' kcal', label: 'par jour pour le foyer' },
        { valeur: formater(b.kcalTotales), label: 'kcal pour ' + b.jours + ' jour' + (b.jours > 1 ? 's' : '') },
        { valeur: formater(b.kgSecs, 1) + ' kg', label: 'de denrées sèches (≈ 3 500 kcal/kg)' }
      ].forEach(function (s) {
        resultatStats.appendChild(h('div', { class: 'stat card-subtle' },
          h('div', { class: 'stat-value', text: s.valeur }),
          h('div', { class: 'stat-label', text: s.label })
        ));
      });

      Abri.ui.clear(resultatDetail);
      const activiteLabel = calc.ACTIVITES.find(function (a) { return a.id === b.activite; }).label;
      resultatDetail.appendChild(h('p', {
        class: 'small muted',
        text: b.adultes + ' adulte' + (b.adultes > 1 ? 's' : '') + ' · ' +
          b.enfants + ' enfant' + (b.enfants > 1 ? 's' : '') +
          (b.enfants ? ' (' + b.ages.map(function (a) { return a + ' an' + (a > 1 ? 's' : ''); }).join(', ') + ')' : '') +
          ' · ' + activiteLabel + ' (' + formater(b.kcalAdulte) + ' kcal/jour/adulte)' +
          (b.ajustementPct ? ' · ajustement ' + (b.ajustementPct > 0 ? '+' : '') + b.ajustementPct + ' %' : '') +
          ' · ' + formater(b.repas) + ' repas sur la période.'
      }));
      resultatDetail.appendChild(h('p', {
        class: 'small muted mt-1',
        text: 'Repères indicatifs pour planifier des réserves — pas une prescription nutritionnelle. ' +
          'Chez les enfants et les personnes fragiles, les besoins réels varient : en cas de doute, suivez ' +
          'les consignes des autorités et l’avis d’un professionnel de santé.'
      }));

      Abri.ui.clear(repartitionConteneur);
      const familles = calc.repartitionFamilles(b.kcalTotales);
      repartitionConteneur.appendChild(h('div', { class: 'table-wrap' },
        h('table', {},
          h('thead', {}, h('tr', {},
            h('th', { text: 'Famille d’aliments' }),
            h('th', { class: 'nowrap', text: 'Part' }),
            h('th', { class: 'nowrap', text: 'Quantité (repère)' })
          )),
          h('tbody', {}, familles.map(function (f) {
            return h('tr', {},
              h('td', { text: f.label }),
              h('td', { class: 'nowrap', text: Math.round(f.part * 100) + ' %' }),
              h('td', { class: 'nowrap', text: formater(f.quantite, 1) + ' ' + f.unite })
            );
          }))
        )
      ));
      repartitionConteneur.appendChild(h('p', {
        class: 'small muted mt-1',
        text: 'Répartition indicative calculée sur ' + formater(b.kcalTotales) + ' kcal au total, ' +
          'à ajuster selon ce que le foyer mange réellement et ce qu’il parvient à stocker.'
      }));
    }

    /* ---------- Panier de base ---------- */

    const panier = calc.panierBase();
    const panierKcal = calc.panierKcalTotal(panier);
    const panierTable = h('div', { class: 'table-wrap' },
      h('table', {},
        h('thead', {}, h('tr', {},
          h('th', { text: 'Denrée' }),
          h('th', { class: 'nowrap', text: 'Quantité (repère)' }),
          h('th', { class: 'nowrap', text: 'kcal ≈' })
        )),
        h('tbody', {}, panier.map(function (ligne) {
          return h('tr', {},
            h('td', { text: ligne.item }),
            h('td', { class: 'nowrap', text: formater(ligne.quantite, ligne.quantite < 1 ? 2 : 1) + ' ' + ligne.unite }),
            h('td', { class: 'nowrap mono', text: formater(ligne.kcal) })
          );
        })),
        h('tfoot', {}, h('tr', {},
          h('td', { text: 'Total pour 1 adulte, 7 jours' }),
          h('td', {}),
          h('td', { class: 'mono nowrap', text: formater(panierKcal) + ' kcal' })
        ))
      )
    );

    /* ---------- Assemblage ---------- */

    el.appendChild(h('div', {},
      h('header', { class: 'page-head' },
        h('div', { class: 'eyebrow', html: icon('leaf', 15) + ' Outils' }),
        h('h1', { text: 'Rations & réserves' }),
        h('p', {
          class: 'lede',
          text: 'Estimez les calories nécessaires à votre foyer et les quantités de denrées à stocker. ' +
            'Ces chiffres sont des repères pour préparer, pas un régime à suivre.'
        })
      ),

      /* ---------- Calculateur ---------- */
      h('section', { class: 'section', 'aria-label': 'Besoins du foyer' },
        h('div', { class: 'section-head' },
          h('h2', { text: 'Besoins du foyer' })
        ),
        h('div', { class: 'card grid grid-side' },
          h('div', {},
            h('div', { class: 'form-grid' },
              h('label', { class: 'field' },
                h('span', { class: 'label', text: 'Adultes' }),
                champAdultes
              ),
              h('label', { class: 'field' },
                h('span', { class: 'label', text: 'Jours à couvrir' }),
                champJours,
                h('span', { class: 'field-hint', text: '72 heures minimum ; 2 semaines, puis 3 mois idéalement.' })
              )
            ),
            h('div', { class: 'field mt-2' },
              h('span', { class: 'label', text: 'Enfants (âge en années)' }),
              conteneurAges,
              h('div', { class: 'btn-row mt-1' },
                h('button', { type: 'button', class: 'btn btn-small', onClick: ajouterEnfant, html: icon('plus', 15) + ' Ajouter un enfant' }),
                boutonRetirer
              ),
              h('span', { class: 'field-hint', text: 'Repères par tranche : 1 400 kcal/jour (1–3 ans), 1 600 (4–6 ans), 1 800 (7–10 ans), 2 100 (11–14 ans), 2 400 (15–17 ans).' })
            ),
            h('div', { class: 'field mt-2' },
              h('span', { class: 'label', text: 'Activité des adultes' }),
              h('div', { class: 'chips', role: 'group', 'aria-label': 'Niveau d’activité' }, chipsActivite)
            ),
            h('label', { class: 'field mt-2' },
              h('span', { class: 'label', text: 'Ajustement (%)' }),
              champAjustement,
              h('span', { class: 'field-hint', text: 'Marge pour l’appétit, le froid, la fatigue ou une convalescence (−50 à +100 %).' })
            )
          ),
          h('div', { class: 'rations-resultat' },
            h('div', { class: 'card-title', text: 'Résultat' }),
            resultatStats,
            resultatDetail
          )
        ),
        h('div', { class: 'card mt-2', 'aria-label': 'Répartition indicative par familles' },
          h('div', { class: 'card-title', text: 'Répartition indicative par familles d’aliments' }),
          repartitionConteneur
        )
      ),

      /* ---------- Panier de base ---------- */
      h('section', { class: 'section', 'aria-label': 'Panier de base 7 jours' },
        h('div', { class: 'section-head' },
          h('h2', { text: 'Panier de base — 7 jours pour 1 adulte' })
        ),
        h('div', { class: 'card' },
          h('p', {
            class: 'small soft',
            text: 'Liste indicative d’environ ' + formater(panierKcal) + ' kcal pour une semaine pour un adulte en activité normale. ' +
              'Adaptez-la à votre foyer, à vos goûts et aux allergies connues.'
          }),
          panierTable,
          h('div', { class: 'btn-row mt-2 no-print' },
            h('button', {
              type: 'button', class: 'btn btn-ghost',
              html: icon('print', 16) + ' Imprimer',
              onClick: function () { root.print(); }
            })
          )
        )
      ),

      /* ---------- Conseils de stockage ---------- */
      h('section', { class: 'section', 'aria-label': 'Conseils de stockage et de rotation' },
        h('div', { class: 'section-head' },
          h('h2', { text: 'Conseils de stockage' })
        ),
        h('div', { class: 'card grid grid-2' },
          h('div', {},
            h('h3', { class: 'card-title', text: 'Rotation et suivi' }),
            h('ul', { class: 'bullets' },
              h('li', {}, 'Notez la date d’achat sur chaque paquet et consommez d’abord ce qui périme le plus tôt.'),
              h('li', {}, 'Inscrivez vos réserves dans l’inventaire pour être alerté avant expiration.'),
              h('li', {}, 'Vérifiez et renouvelez les stocks sensibles (eau, conserves maison, médicaments) tous les 6 à 12 mois.'),
              h('li', {}, 'Conservez au frais, au sec et à l’abri de la lumière ; surélevez les paquets du sol et protégez-les des rongeurs.')
            )
          ),
          h('div', {},
            h('h3', { class: 'card-title', text: 'Niveaux de réserve' }),
            h('ul', { class: 'bullets' },
              h('li', {}, h('strong', { text: '72 heures' }), ' : sac d’évacuation et réserve minimum par personne.'),
              h('li', {}, h('strong', { text: '2 semaines' }), ' : objectif réaliste pour une coupure prolongée à la maison.'),
              h('li', {}, h('strong', { text: '3 mois' }), ' : autonomie confortable, à bâtir par rotations successives.'),
              h('li', {}, 'L’eau se planifie à part : ', h('a', { href: '#/eau', text: 'outil Eau' }), ' (minimum vital, 3 L par personne et par jour).')
            )
          )
        ),
        Abri.ui.callout({
          tone: 'warn',
          title: 'Repères, pas consignes',
          text: 'Ces calculs sont des repères de planification. Ils ne remplacent ni un avis médical ni les consignes des autorités.'
        }),
        h('p', { class: 'small mt-1' },
          h('a', { href: '#/fiches/reserves-alimentaires', text: 'Fiche « Réserve d’aliments »' }),
          ' pour le détail, et l’',
          h('a', { href: '#/stock', text: 'inventaire Réserve' }),
          ' pour suivre ce que vous possédez déjà.'
        )
      )
    ));

    rendreAges();
    majTout();

    return function cleanup() {
      // Sauvegarde finale au démontage (le debounce peut ne pas s’être déclenché).
      sauvegarder();
    };
  }

  Abri.views.register({
    id: 'rations',
    label: 'Rations & réserves',
    icon: 'leaf',
    group: 'outils',
    order: 40,
    description: 'Estimer les calories et les quantités à stocker',
    keywords: ['manger', 'calories', 'conserves', 'stock'],
    mount: mount
  });

  Abri.search.add({
    id: 'rations:panier',
    title: 'Panier de base 7 jours',
    subtitle: 'Denrées indicatives pour une semaine pour un adulte',
    section: 'Outil',
    text: 'panier base 7 jours un adulte riz pâtes lentilles huile conserves lait poudre sucre kcal',
    keywords: ['panier', 'semaine', 'denrées'],
    route: '#/rations'
  });

  Abri.search.add({
    id: 'rations:stockage',
    title: 'Stocker et faire tourner les réserves',
    subtitle: 'Rotation, dates, lieux frais et secs, rongeurs',
    section: 'Outil',
    text: 'stockage conservation rotation dates rongeurs frais sec 72 heures 2 semaines 3 mois rations',
    keywords: ['conservation', 'rotation', 'rongeurs'],
    route: '#/rations'
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
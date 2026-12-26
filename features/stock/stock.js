/* ==========================================================================
   Abri — vue Inventaire des réserves (volet « Réserve »).
   Suivi des stocks : nom, catégorie, quantité, date de péremption,
   emplacement et seuil d'alerte ; statuts de péremption, compteurs, tri,
   recherche et impression. Données persistées dans `stock.items`.
   Aucune requête externe ; aucun accès DOM au chargement de ce fichier.
   ========================================================================== */
(function (root) {
  'use strict';

  const Abri = root.Abri;
  if (!Abri) return;

  const STORE_KEY = '***';
  const MAX_ITEMS = 500;

  /* ---------- Lecture / écriture du stockage ---------- */

  function lireItems() {
    const brut = Abri.store.get(STORE_KEY, null);
    if (!Array.isArray(brut)) return [];
    const calc = Abri.stockCalc;
    const vus = new Set();
    const items = [];
    brut.forEach(function (b) {
      const it = calc.normaliserArticle(b);
      if (!it) return;
      if (!it.id || vus.has(it.id)) it.id = Abri.util.uid('item');
      vus.add(it.id);
      items.push(it);
    });
    return items.slice(0, MAX_ITEMS);
  }

  /* ---------- Formateurs ---------- */

  function formaterDate(iso) {
    return Abri.util.formatDate(iso);
  }

  function formaterQuantite(n) {
    return Abri.util.formatNumber(n, 0);
  }

  function formaterReste(reste) {
    if (reste == null) return '';
    if (reste < 0) return 'expiré depuis ' + Math.abs(reste) + ' jour' + (Math.abs(reste) > 1 ? 's' : '');
    if (reste === 0) return 'péremption aujourd’hui';
    return 'dans ' + reste + ' jour' + (reste > 1 ? 's' : '');
  }

  /* ---------- Vue ---------- */

  function mount(el) {
    const h = Abri.ui.h;
    const icon = Abri.ui.icon;
    const calc = Abri.stockCalc;

    let items = lireItems();
    let filtre = '';
    let categorieFiltre = '';
    let triParPeremption = true;

    function sauvegarder() {
      Abri.store.set(STORE_KEY, items);
    }

    /* ---------- Formulaire d'ajout ---------- */

    const champNom = h('input', {
      type: 'text', maxlength: '80', placeholder: 'Ex. Riz basmati',
      'aria-label': 'Nom de l’article', required: 'required'
    });
    const champCategorie = h('select', { 'aria-label': 'Catégorie de l’article' },
      calc.CATEGORIES.map(function (c) {
        return h('option', { value: c, text: c });
      })
    );
    const champQuantite = h('input', {
      type: 'number', inputmode: 'numeric', min: '0', step: '1', value: '1',
      'aria-label': 'Quantité'
    });
    const champUnite = h('input', {
      type: 'text', maxlength: '12', placeholder: 'L, kg, boîtes…', value: 'unité',
      'aria-label': 'Unité (libre)'
    });
    const champPeremption = h('input', {
      type: 'date', 'aria-label': 'Date de péremption (facultative)'
    });
    const champEmplacement = h('input', {
      type: 'text', maxlength: '60', placeholder: 'Ex. Cellier, étagère 2',
      'aria-label': 'Emplacement (facultatif)'
    });
    const champSeuil = h('input', {
      type: 'number', inputmode: 'numeric', min: '0', max: '3650', step: '1',
      placeholder: '60', 'aria-label': 'Seuil d’alerte en jours (facultatif)'
    });

    function ajouterArticle(event) {
      event.preventDefault();
      const brut = normaliserArticle({
        id: Abri.util.uid('item'),
        nom: champNom.value,
        categorie: champCategorie.value,
        quantite: champQuantite.value,
        unite: champUnite.value,
        peremption: champPeremption.value,
        emplacement: champEmplacement.value,
        seuil: champSeuil.value
      });
      if (!brut) {
        Abri.ui.toast('Indiquez au moins un nom d’article.');
        champNom.focus();
        return;
      }
      if (items.length >= MAX_ITEMS) {
        Abri.ui.toast('Quinte cents articles au maximum.');
        return;
      }
      items.push(brut);
      sauvegarder();
      event.target.reset();
      champNom.value = '';
      champUnite.value = 'unité';
      champQuantite.value = '1';
      rendre();
      Abri.ui.toast('Article ajouté à l’inventaire.');
    }

    /**
     * Normalise un article issu du formulaire (ou d'une édition) :
     * renvoie l'article nettoyé ou null si le nom est vide.
     */
    function normaliserArticle(entree) {
      const it = calc.normaliserArticle({
        id: entree.id,
        nom: entree.nom,
        categorie: entree.categorie,
        quantite: entree.quantite,
        unite: entree.unite,
        peremption: entree.peremption,
        emplacement: entree.emplacement,
        seuil: entree.seuil
      });
      return it;
    }

    /* ---------- Édition en ligne ---------- */

    let editeId = null;

    function formulaireEdition(article, zone) {
      const nom = h('input', { type: 'text', maxlength: '80', value: article.nom, 'aria-label': 'Nom' });
      const categorie = h('select', { 'aria-label': 'Catégorie' },
        calc.CATEGORIES.map(function (c) {
          return h('option', { value: c, text: c, selected: c === article.categorie ? 'selected' : null });
        })
      );
      const quantite = h('input', { type: 'number', inputmode: 'numeric', min: '0', step: '1', value: String(article.quantite), 'aria-label': 'Quantité' });
      const unite = h('input', { type: 'text', maxlength: '12', value: article.unite, 'aria-label': 'Unité' });
      const peremption = h('input', { type: 'date', value: article.peremption || '', 'aria-label': 'Date de péremption' });
      const emplacement = h('input', { type: 'text', maxlength: '60', value: article.emplacement || '', 'aria-label': 'Emplacement' });
      const seuil = h('input', { type: 'number', inputmode: 'numeric', min: '0', max: '3650', step: '1', value: article.seuil == null ? '' : String(article.seuil), 'aria-label': 'Seuil d’alerte en jours' });

      function enregistrer() {
        const it = normaliserArticle({
          id: article.id,
          nom: nom.value,
          categorie: categorie.value,
          quantite: quantite.value,
          unite: unite.value,
          peremption: peremption.value,
          emplacement: emplacement.value,
          seuil: seuil.value
        });
        if (!it) {
          Abri.ui.toast('Le nom ne peut pas être vide.');
          nom.focus();
          return;
        }
        const i = items.findIndex(function (x) { return x.id === article.id; });
        if (i !== -1) items[i] = it;
        editeId = null;
        sauvegarder();
        rendre();
        Abri.ui.toast('Article modifié.');
      }

      Abri.ui.clear(zone);
      zone.appendChild(h('div', { class: 'stock-edit grid grid-2' },
        h('label', { class: 'field' }, h('span', { class: 'label', text: 'Nom' }), nom),
        h('label', { class: 'field' }, h('span', { class: 'label', text: 'Catégorie' }), categorie),
        h('label', { class: 'field' }, h('span', { class: 'label', text: 'Quantité' }), quantite),
        h('label', { class: 'field' }, h('span', { class: 'label', text: 'Unité' }), unite),
        h('label', { class: 'field' }, h('span', { class: 'label', text: 'Péremption' }), peremption),
        h('label', { class: 'field' }, h('span', { class: 'label', text: 'Emplacement' }), emplacement),
        h('label', { class: 'field' }, h('span', { class: 'label', text: 'Seuil d’alerte (jours)' }), seuil),
        h('div', { class: 'btn-row mt-1 field-row-end' },
          h('button', { type: 'button', class: 'btn btn-primary btn-small', text: 'Enregistrer', onClick: enregistrer }),
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-small', text: 'Annuler',
            onClick: function () { editeId = null; rendre(); }
          })
        )
      ));
    }

    /* ---------- Suppression avec confirmation ---------- */

    function supprimer(article) {
      const ok = root.confirm
        ? root.confirm('Retirer « ' + article.nom + ' » de l’inventaire ? Cette action est définitive.')
        : true;
      if (!ok) return;
      items = items.filter(function (x) { return x.id !== article.id; });
      if (editeId === article.id) editeId = null;
      sauvegarder();
      rendre();
      Abri.ui.toast('Article retiré de l’inventaire.');
    }

    /* ---------- Filtrage et tri ---------- */

    function articlesVisibles() {
      const aujourdHui = calc.aujourdhuiISO();
      const needle = Abri.util.normalize(filtre);
      let liste = items.filter(function (it) {
        if (categorieFiltre && it.categorie !== categorieFiltre) return false;
        if (!needle) return true;
        const haystack = Abri.util.normalize([it.nom, it.categorie, it.emplacement].join(' '));
        return needle.split(' ').every(function (terme) { return haystack.indexOf(terme) !== -1; });
      });
      if (triParPeremption) {
        liste = calc.trierParPeremption(liste, aujourdHui);
      } else {
        liste = liste.slice().sort(function (a, b) {
          return a.nom.localeCompare(b.nom, 'fr');
        });
      }
      return liste;
    }

    /* ---------- Rendu ---------- */

    const zoneCompteurs = h('div', { class: 'stock-compteurs grid grid-2 mt-2' });
    const zoneAlerte = h('div', { class: 'mt-2' });
    const zonePriorite = h('div', { class: 'mt-2' });
    const zoneListe = h('div', { class: 'mt-2' });
    const boutonTri = h('button', {
      type: 'button', class: 'btn btn-ghost btn-small',
      html: icon('calendar', 15) + ' Trier par péremption',
      'aria-pressed': 'true',
      onClick: function () {
        triParPeremption = !triParPeremption;
        this.setAttribute('aria-pressed', String(triParPeremption));
        this.innerHTML = icon('calendar', 15) + (triParPeremption ? ' Trier par péremption' : ' Trier par nom');
        rendre();
      }
    });

    function badgeStatut(statut) {
      const info = calc.labelStatut(statut);
      const classe = { danger: 'badge-danger', warn: 'badge-warn', ok: 'badge-ok', none: '' }[info.tone] || '';
      return h('span', { class: 'badge ' + classe, text: info.label });
    }

    function rendreCompteurs(resume) {
      Abri.ui.clear(zoneCompteurs);
      const cartes = [
        { valeur: resume.articles, label: resume.articles > 1 ? 'articles suivis' : 'article suivi' },
        { valeur: resume.expires, label: 'expiré' + (resume.expires > 1 ? 's' : ''), tone: resume.expires > 0 ? 'danger' : '' },
        { valeur: resume.bientot, label: 'à consommer bientôt', tone: resume.bientot > 0 ? 'warn' : '' },
        { valeur: resume.sansDate, label: 'sans date' }
      ];
      cartes.forEach(function (c) {
        zoneCompteurs.appendChild(h('div', { class: 'stat card-subtle' + (c.tone ? ' stock-stat-' + c.tone : '') },
          h('div', { class: 'stat-value', text: String(c.valeur) }),
          h('div', { class: 'stat-label', text: c.label })
        ));
      });
    }

    function rendreAlerte(resume) {
      Abri.ui.clear(zoneAlerte);
      if (resume.expires === 0 && resume.bientot === 0) {
        if (resume.articles > 0) {
          zoneAlerte.appendChild(Abri.ui.callout({
            tone: 'ok', title: 'Rien à signaler',
            text: 'Aucun article expiré et aucune péremption dans les 60 prochains jours.'
          }));
        }
        return;
      }
      const parties = [];
      if (resume.expires > 0) parties.push(resume.expires + ' article' + (resume.expires > 1 ? 's' : '') + ' expiré' + (resume.expires > 1 ? 's' : ''));
      if (resume.bientot > 0) parties.push(resume.bientot + ' à consommer dans les 60 prochains jours');
      zoneAlerte.appendChild(Abri.ui.callout({
        tone: resume.expires > 0 ? 'danger' : 'warn',
        title: resume.expires > 0 ? 'Des articles sont expirés' : 'Péremption proche',
        text: 'À traiter en priorité : ' + parties.join(' et ') +
          '. Vérifiez l’aspect et l’odeur avant consommation ; dans le doute, ne consommez pas.'
      }));
    }

    function rendrePriorite(resume) {
      Abri.ui.clear(zonePriorite);
      if (resume.priorite.length === 0) return;
      const today = calc.aujourdhuiISO();
      zonePriorite.appendChild(h('section', { class: 'card stock-priorite', 'aria-label': 'À consommer en priorité' },
        h('div', { class: 'card-title', html: icon('clock', 16) + ' À consommer en priorité' }),
        h('div', { class: 'table-wrap' },
          h('table', {},
            h('thead', {}, h('tr', {},
              h('th', { text: 'Article' }),
              h('th', { class: 'nowrap', text: 'Statut' }),
              h('th', { class: 'nowrap', text: 'Péremption' }),
              h('th', { class: 'nowrap', text: 'Reste' })
            )),
            h('tbody', {}, resume.priorite.map(function (p) {
              return h('tr', {},
                h('td', { text: p.article.nom + (p.article.quantite ? ' (' + formaterQuantite(p.article.quantite) + ' ' + p.article.unite + ')' : '') }),
                h('td', {}, badgeStatut(p.statut)),
                h('td', { class: 'nowrap', text: formaterDate(p.article.peremption) }),
                h('td', { class: 'nowrap small', text: formaterReste(p.reste != null ? p.reste : calc.resteJours(p.article.peremption, today)) })
              );
            }))
          )
        )
      ));
    }

    function rendreListe(liste) {
      Abri.ui.clear(zoneListe);
      if (items.length === 0) {
        zoneListe.appendChild(h('div', { class: 'empty-state' },
          h('strong', { text: 'Votre inventaire est vide' }),
          'Ajoutez vos premières réserves : eau, conserves, féculents… Notez la date de péremption ',
          'pour être alerté avant qu’elles n’expirent.',
          h('p', { class: 'small mt-2' },
            'Pas sûr de quoi stocker ? Consultez la ',
            h('a', { href: '#/fiches/reserves-alimentaires', text: 'fiche « Réserve d’aliments »' }),
            ' et l’', h('a', { href: '#/rations', text: 'outil Rations' }), ' pour estimer vos besoins.'
          )
        ));
        return;
      }
      if (liste.length === 0) {
        zoneListe.appendChild(h('div', { class: 'empty-state' },
          h('strong', { text: 'Aucun article ne correspond' }),
          'Modifiez la recherche ou choisissez une autre catégorie.'
        ));
        return;
      }

      const aujourdHui = calc.aujourdhuiISO();
      zoneListe.appendChild(h('div', { class: 'table-wrap' },
        h('table', { class: 'stock-table' },
          h('thead', {}, h('tr', {},
            h('th', { text: 'Article' }),
            h('th', { class: 'stock-col-cat', text: 'Catégorie' }),
            h('th', { class: 'nowrap', text: 'Quantité' }),
            h('th', { class: 'stock-col-date', text: 'Péremption' }),
            h('th', { class: 'stock-col-statut', text: 'Statut' }),
            h('th', { class: 'stock-col-empl', text: 'Emplacement' }),
            h('th', { class: 'stock-col-actions no-print', text: 'Actions' })
          )),
          h('tbody', {}, liste.map(function (article) {
            if (editeId === article.id) {
              return h('tr', { class: 'stock-row-edit' }, h('td', { colspan: '7' },
                h('div', { class: 'stock-edit-zone' })
              ));
            }
            const statut = calc.statutArticle(article, aujourdHui);
            return h('tr', { class: 'stock-row' },
              h('td', { class: 'stock-nom', text: article.nom }),
              h('td', { class: 'stock-col-cat small soft', text: article.categorie }),
              h('td', { class: 'nowrap', text: formaterQuantite(article.quantite) + ' ' + article.unite }),
              h('td', { class: 'nowrap small', text: article.peremption ? formaterDate(article.peremption) : '—' }),
              h('td', {}, badgeStatut(statut)),
              h('td', { class: 'stock-col-empl small soft', text: article.emplacement || '—' }),
              h('td', { class: 'no-print' },
                h('div', { class: 'btn-row' },
                  h('button', {
                    type: 'button', class: 'icon-btn', 'aria-label': 'Modifier ' + article.nom,
                    html: icon('edit', 16),
                    onClick: function () {
                      editeId = article.id;
                      rendre();
                      const zone = zoneListe.querySelector('.stock-edit-zone');
                      if (zone) formulaireEdition(article, zone);
                    }
                  }),
                  h('button', {
                    type: 'button', class: 'icon-btn stock-delete', 'aria-label': 'Supprimer ' + article.nom,
                    html: icon('trash', 16),
                    onClick: function () { supprimer(article); }
                  })
                )
              )
            );
          }))
        )
      ));
    }

    function rendre() {
      const aujourdHui = calc.aujourdhuiISO();
      const resume = calc.resume(items, aujourdHui);
      rendreCompteurs(resume);
      rendreAlerte(resume);
      rendrePriorite(resume);
      rendreListe(articlesVisibles());
    }

    /* ---------- Recherche ---------- */

    const chipsCategories = [''].concat(calc.CATEGORIES).map(function (c) {
      const chip = h('button', {
        type: 'button', class: 'chip', 'aria-pressed': String(c === categorieFiltre),
        text: c === '' ? 'Toutes' : c,
        onClick: function () {
          categorieFiltre = c;
          chipsCategories.forEach(function (x) { x.setAttribute('aria-pressed', String(x === chip)); });
          rendre();
        }
      });
      return chip;
    });

    /* ---------- Assemblage ---------- */

    el.appendChild(h('div', {},
      h('header', { class: 'page-head' },
        h('div', { class: 'eyebrow', html: icon('box', 15) + ' Organisation' }),
        h('h1', { text: 'Réserve — inventaire' }),
        h('p', {
          class: 'lede',
          text: 'Suivez ce que votre foyer a en stock et soyez alerté avant les péremptions. ' +
            'Tout reste sur votre appareil, sans connexion.'
        })
      ),
      h('div', { class: 'print-only stock-print-head' }, 'Abri — Inventaire des réserves'),

      /* Formulaire d'ajout */
      h('section', { class: 'section', 'aria-label': 'Ajouter un article' },
        h('div', { class: 'section-head' }, h('h2', { text: 'Ajouter un article' })),
        h('form', { class: 'card no-print', onSubmit: ajouterArticle },
          h('div', { class: 'form-grid' },
            h('label', { class: 'field stock-field-nom' },
              h('span', { class: 'label', text: 'Nom' }), champNom),
            h('label', { class: 'field' },
              h('span', { class: 'label', text: 'Catégorie' }), champCategorie),
            h('label', { class: 'field' },
              h('span', { class: 'label', text: 'Quantité' }), champQuantite),
            h('label', { class: 'field' },
              h('span', { class: 'label', text: 'Unité' }), champUnite,
              h('span', { class: 'field-hint', text: 'Libre : L, kg, boîtes, paquets…' })),
            h('label', { class: 'field' },
              h('span', { class: 'label', text: 'Date de péremption' }), champPeremption,
              h('span', { class: 'field-hint', text: 'Facultative ; « bientôt » = dans les 60 jours.' })),
            h('label', { class: 'field' },
              h('span', { class: 'label', text: 'Emplacement' }), champEmplacement,
              h('span', { class: 'field-hint', text: 'Facultatif : cellier, étagère, placard…' })),
            h('label', { class: 'field' },
              h('span', { class: 'label', text: 'Seuil d’alerte (jours)' }), champSeuil,
              h('span', { class: 'field-hint', text: 'Facultatif : alerte plus tôt que 60 jours si besoin.' }))
          ),
          h('div', { class: 'btn-row mt-2' },
            h('button', { type: 'submit', class: 'btn btn-primary', html: icon('plus', 16) + ' Ajouter à l’inventaire' })
          )
        )
      ),

      /* Inventaire */
      h('section', { class: 'section', 'aria-label': 'Inventaire' },
        h('div', { class: 'section-head' },
          h('h2', { text: 'Inventaire' }),
          h('div', { class: 'btn-row no-print' },
            boutonTri,
            h('button', {
              type: 'button', class: 'btn btn-ghost btn-small',
              html: icon('print', 15) + ' Imprimer',
              onClick: function () { root.print(); }
            })
          )
        ),
        zoneCompteurs,
        zoneAlerte,
        zonePriorite,
        h('div', { class: 'flex flex-wrap gap-1 items-center mt-2 no-print' },
          h('input', {
            type: 'search', class: 'stock-search', placeholder: 'Rechercher un article…',
            'aria-label': 'Rechercher dans l’inventaire',
            onInput: function () {
              filtre = this.value;
              rendre();
            }
          }),
          h('div', { class: 'chips', role: 'group', 'aria-label': 'Filtrer par catégorie' }, chipsCategories)
        ),
        zoneListe
      ),

      /* Conseils */
      h('section', { class: 'section', 'aria-label': 'Conseils' },
        h('div', { class: 'card' },
          h('div', { class: 'card-title', text: 'Bien tenir son inventaire' }),
          h('ul', { class: 'bullets small' },
            h('li', {}, 'Notez la date de péremption dès l’achat : c’est elle qui déclenche les alertes.'),
            h('li', {}, 'Consommez d’abord ce qui périme le plus tôt (liste « À consommer en priorité » ci-dessus).'),
            h('li', {}, 'Un seuil d’alerte personnalisé est utile pour les produits sensibles (conserves maison, médicaments).'),
            h('li', {}, 'Faites tourner vos réserves : selon la fiche ',
              h('a', { href: '#/fiches/reserves-alimentaires', text: '« Réserve d’aliments »' }),
              ', révisez les stocks sensibles tous les 6 à 12 mois.')
          ),
          h('p', { class: 'small mt-1' },
            'Estimer vos besoins avant de constituer les réserves : ',
            h('a', { href: '#/rations', text: 'outil Rations & réserves' }), '. ',
            'L’eau se planifie à part : ', h('a', { href: '#/eau', text: 'outil Eau' }), '.'
          )
        ),
        Abri.ui.callout({
          tone: 'info',
          title: 'Inventaire indicatif',
          text: 'Cet inventaire est un outil d’organisation personnelle. Il ne remplace ni les consignes ' +
            'des autorités ni l’avis d’un professionnel de santé.'
        })
      )
    ));

    rendre();
  }

  Abri.views.register({
    id: 'stock',
    label: 'Réserve',
    icon: 'box',
    group: 'organisation',
    order: 70,
    description: 'Inventaire des réserves et alertes de péremption',
    keywords: ['inventaire', 'péremption', 'stock', 'conserves'],
    mount: mount
  });

  Abri.search.add({
    id: 'stock:peremption',
    title: 'Alertes de péremption',
    subtitle: 'Suivre les dates et consommer en priorité',
    section: 'Outil',
    text: 'péremption date limite expiré bientôt alerte inventaire consommer priorité rotation stock',
    keywords: ['péremption', 'date limite'],
    route: '#/stock'
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
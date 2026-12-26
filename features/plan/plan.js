/* ==========================================================================
   Abri — vue Plan familial (volet « Plan familial »).
   Fiche foyer persistée (plan.foyer) : membres, contacts, points de
   rassemblement, plan de repli, consignes particulières.
   Quatre checklists prédéfinies (plan.checklists) avec progression.
   Aperçu « carte d'urgence » imprimable.
   Les fonctions pures (normalisation, progression, export texte) sont
   factorisées et exposées sur Abri.plan pour les tests.
   Aucun accès au DOM au chargement de ce fichier.
   ========================================================================== */
(function (root) {
  'use strict';

  const Abri = root.Abri;
  if (!Abri) return;

  const STORE_FOYER = 'plan.foyer';
  const STORE_CHECKLISTS = 'plan.checklists';

  /* ======================================================================
     Données et fonctions pures (testables sous Node, sans DOM)
     ====================================================================== */

  /** Checklists prédéfinies — ids stables, contenu réaliste (10 à 15 items). */
  const CHECKLISTS = [
    {
      id: 'sac-72h',
      titre: 'Sac d’évacuation 72 h',
      description: 'Un sac par personne, prêt à prendre et rangé près de la sortie.',
      items: [
        { id: 'eau', label: 'Eau en bouteilles : 3 litres par personne et par jour' },
        { id: 'nourriture', label: 'Nourriture qui se conserve sans froid (barres, biscuits, conserves)' },
        { id: 'lampe', label: 'Lampe de poche et piles de rechange' },
        { id: 'radio', label: 'Radio à piles (pour les consignes officielles)' },
        { id: 'batterie', label: 'Batterie externe chargée et câbles de téléphone' },
        { id: 'trousse', label: 'Trousse de secours et médicaments personnels du foyer' },
        { id: 'documents', label: 'Copies des documents importants dans une pochette étanche' },
        { id: 'vetements', label: 'Vêtements chauds, coupe-vent et couverture de survie' },
        { id: 'chaussures', label: 'Chaussures fermées et solides, à portée de main' },
        { id: 'hygiene', label: 'Kit d’hygiène : gel, essuie-tout, papier, sacs poubelles' },
        { id: 'outils', label: 'Sifflet, couteau multifonction, gants' },
        { id: 'especes', label: 'Argent en espèces, en petites coupures' },
        { id: 'contacts', label: 'Liste des contacts d’urgence sur papier' }
      ]
    },
    {
      id: 'kit-maison',
      titre: 'Kit maison (eau, nourriture, énergie)',
      description: 'La réserve à la maison pour tenir plusieurs jours sans réseau ni électricité.',
      items: [
        { id: 'eau', label: 'Eau à boire : au moins 3 litres par personne et par jour, en réserve' },
        { id: 'nourriture', label: 'Nourriture non périssable, avec rotation des dates' },
        { id: 'ouvre-boite', label: 'Ouvre-boîte manuel' },
        { id: 'rechaud', label: 'Réchaud de camping et cartouches de gaz (jamais en intérieur)' },
        { id: 'feux', label: 'Allumettes au sec, briquet, amadou' },
        { id: 'eclairage', label: 'Éclairage : lampes LED et bougies, avec précaution' },
        { id: 'batteries', label: 'Batteries externes chargées et radio à piles' },
        { id: 'trousse', label: 'Trousse de secours complète' },
        { id: 'hygiene', label: 'Produits d’hygiène et sacs poubelles (toilettes sèches si besoin)' },
        { id: 'couvertures', label: 'Couvertures de rechange et thermomètre' },
        { id: 'outils', label: 'Outils de base, ruban adhésif, cordes' },
        { id: 'extincteur', label: 'Extincteur polyvalent, vérifié' },
        { id: 'numeriques', label: 'Numéros d’urgence notés sur papier (pas seulement dans le téléphone)' }
      ]
    },
    {
      id: 'kit-voiture',
      titre: 'Kit voiture',
      description: 'Pour une évacuation ou une immobilisation prolongée sur la route.',
      items: [
        { id: 'eau', label: 'Eau en bouteilles, à portée de main' },
        { id: 'snacks', label: 'Barres snack et fruits secs' },
        { id: 'couverture', label: 'Couverture ou polaire de rechange' },
        { id: 'chaussures', label: 'Paire de chaussures fermées et solides' },
        { id: 'lampe', label: 'Lampe de poche à LED' },
        { id: 'demarrage', label: 'Câbles de démarrage ou booster portable' },
        { id: 'gilet', label: 'Gilet réfléchissant' },
        { id: 'triangle', label: 'Triangle de signalisation ou feu détresse' },
        { id: 'pelle', label: 'Petite pelle, sable ou litière pour dégager' },
        { id: 'chargeur', label: 'Chargeur de téléphone allume-cigare' },
        { id: 'especes', label: 'Espèces pour les péages et stations hors-ligne' }
      ]
    },
    {
      id: 'documents-papiers',
      titre: 'Documents & papiers',
      description: 'Les originaux et les copies, à garder au même endroit que les clés.',
      items: [
        { id: 'identite', label: 'Cartes d’identité et passeports (+ copies)' },
        { id: 'sante', label: 'Carte Vitale, carnet de santé, ordonnances en cours' },
        { id: 'assurances', label: 'Contrats d’assurance habitation et automobile' },
        { id: 'banque', label: 'Coordonnées bancaires (RIB) et avis d’imposition' },
        { id: 'actes', label: 'Actes : naissance, mariage, jugement si besoin' },
        { id: 'justificatif', label: 'Justificatif de domicile récent' },
        { id: 'factures', label: 'Contrats énergie et téléphone (numéros de client)' },
        { id: 'contacts', label: 'Liste des contacts d’urgence et du médecin traitant' },
        { id: 'copie-hors', label: 'Copies rangées hors du domicile (coffre, proche de confiance)' },
        { id: 'inventaire', label: 'Inventaire photo des biens assurés et des réserves' },
        { id: 'cles', label: 'Doubles de clés de la maison et de la voiture' }
      ]
    }
  ];

  function asArray(value) {
    return Array.isArray(value) ? value : [];
  }

  function texte(value) {
    return value == null ? '' : String(value);
  }

  /** Chaîne courte propre : trim, sans retour à la ligne, longueur bornée. */
  function champTexte(value, max) {
    return texte(value).replace(/[\r\n]+/g, ' ').trim().slice(0, max || 200);
  }

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  /** Année de naissance valide (1900 → année courante), sinon ''. */
  function entierAnnee(value) {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) return '';
    const annee = Math.round(n);
    const anneeCourante = new Date().getFullYear();
    if (annee < 1900 || annee > anneeCourante) return '';
    return String(annee);
  }

  /**
   * Normalise la fiche foyer lue du stockage (ou saisie) : chaque sous-liste
   * est bornée, chaque champ texte nettoyé. Tolérant : toute forme invalide
   * retombe sur une fiche vide.
   * @param {object} brut
   * @returns {{membres:Array, contacts:Array, points:Array, repli:object, consignes:object}}
   */
  function normaliserFoyer(brut) {
    const f = brut && typeof brut === 'object' ? brut : {};
    return {
      membres: asArray(f.membres).slice(0, 30).map(function (m) {
        const o = m && typeof m === 'object' ? m : {};
        return {
          id: texte(o.id) || uid('membre'),
          prenom: champTexte(o.prenom, 60),
          annee: entierAnnee(o.annee),
          allergies: champTexte(o.allergies, 200),
          besoins: champTexte(o.besoins, 200)
        };
      }),
      contacts: asArray(f.contacts).slice(0, 30).map(function (c) {
        const o = c && typeof c === 'object' ? c : {};
        return {
          id: texte(o.id) || uid('contact'),
          nom: champTexte(o.nom, 80),
          lien: champTexte(o.lien, 60),
          telephone: champTexte(o.telephone, 30),
          ou: champTexte(o.ou, 120)
        };
      }),
      points: asArray(f.points).slice(0, 10).map(function (p) {
        const o = p && typeof p === 'object' ? p : {};
        return {
          id: texte(o.id) || uid('point'),
          immeuble: champTexte(o.immeuble, 120),
          quartier: champTexte(o.quartier, 120),
          horsZone: champTexte(o.horsZone, 120)
        };
      }),
      repli: (function () {
        const r = f.repli && typeof f.repli === 'object' ? f.repli : {};
        return {
          lieu: champTexte(r.lieu, 150),
          hote: champTexte(r.hote, 80),
          acces: champTexte(r.acces, 200)
        };
      })(),
      consignes: (function () {
        const c = f.consignes && typeof f.consignes === 'object' ? f.consignes : {};
        return {
          animaux: champTexte(c.animaux, 200),
          personnesDependantes: champTexte(c.personnesDependantes, 200)
        };
      })()
    };
  }

  /**
   * Normalise l'état des checklists : { [listeId]: [itemId, ...] }.
   * Les ids inconnus ou en double sont écartés, les listes manquantes
   * complétées par une liste vide.
   * @param {object} brut
   * @returns {object}
   */
  function normaliserChecklists(brut) {
    const b = brut && typeof brut === 'object' && !Array.isArray(brut) ? brut : {};
    const etat = {};
    CHECKLISTS.forEach(function (liste) {
      const connus = {};
      liste.items.forEach(function (item) { connus[item.id] = true; });
      const vus = {};
      etat[liste.id] = asArray(b[liste.id])
        .map(texte)
        .filter(function (id) {
          if (!connus[id] || vus[id]) return false;
          vus[id] = true;
          return true;
        });
    });
    return etat;
  }

  /**
   * Progression des checklists : par liste et globale.
   * @param {object} etat — sortie de normaliserChecklists
   * @returns {{parListe:object, global:{done,total,pct}, toutPret:boolean}}
   */
  function progression(etat) {
    const e = normaliserChecklists(etat);
    const parListe = {};
    let total = 0;
    let fait = 0;
    CHECKLISTS.forEach(function (liste) {
      const cochees = e[liste.id].length;
      const nb = liste.items.length;
      parListe[liste.id] = {
        done: cochees,
        total: nb,
        pct: nb > 0 ? Math.round((cochees / nb) * 100) : 0,
        complete: nb > 0 && cochees === nb
      };
      total += nb;
      fait += cochees;
    });
    return {
      parListe: parListe,
      global: { done: fait, total: total, pct: total > 0 ? Math.round((fait / total) * 100) : 0 },
      toutPret: CHECKLISTS.every(function (l) { return parListe[l.id].complete; })
    };
  }

  /**
   * Export texte de la fiche foyer (carte d'urgence lisible, imprimable
   * ou téléchargeable).
   * @param {object} foyer — sortie de normaliserFoyer
   * @returns {string}
   */
  function exportFoyerTexte(foyer) {
    const f = normaliserFoyer(foyer);
    const lignes = [];
    lignes.push('ABRI — CARTE D’URGENCE DU FOYER');
    lignes.push('');

    lignes.push('MEMBRES DU FOYER');
    if (!f.membres.length) lignes.push('(aucun membre renseigné)');
    f.membres.forEach(function (m) {
      const parts = [m.prenom || '(sans prénom)'];
      if (m.annee) parts.push('née en ' + m.annee);
      if (m.allergies) parts.push('allergies : ' + m.allergies);
      if (m.besoins) parts.push('besoins : ' + m.besoins);
      lignes.push('- ' + parts.join(' — '));
    });
    lignes.push('');

    lignes.push('CONTACTS');
    if (!f.contacts.length) lignes.push('(aucun contact renseigné)');
    f.contacts.forEach(function (c) {
      const parts = [c.nom || '(sans nom)'];
      if (c.lien) parts.push(c.lien);
      if (c.telephone) parts.push('tél. ' + c.telephone);
      if (c.ou) parts.push('où : ' + c.ou);
      lignes.push('- ' + parts.join(' — '));
    });
    lignes.push('');

    lignes.push('POINTS DE RASSEMBLEMENT');
    if (!f.points.length) lignes.push('(aucun point renseigné)');
    f.points.forEach(function (p) {
      lignes.push('- Immeuble : ' + (p.immeuble || '—'));
      lignes.push('  Quartier : ' + (p.quartier || '—'));
      lignes.push('  Hors zone : ' + (p.horsZone || '—'));
    });
    lignes.push('');

    lignes.push('PLAN DE REPLI');
    lignes.push('- Lieu : ' + (f.repli.lieu || '—'));
    lignes.push('- Hôte : ' + (f.repli.hote || '—'));
    lignes.push('- Accès : ' + (f.repli.acces || '—'));
    lignes.push('');

    lignes.push('CONSIGNES PARTICULIÈRES');
    lignes.push('- Animaux : ' + (f.consignes.animaux || '—'));
    lignes.push('- Personnes dépendantes : ' + (f.consignes.personnesDependantes || '—'));
    lignes.push('');
    lignes.push('Ce plan est un outil de préparation personnelle. Il ne remplace pas');
    lignes.push('les consignes des autorités ni les recommandations des secours.');
    return lignes.join('\n');
  }

  /** Aides pures exposées sur Abri.plan (factorisées pour les tests). */
  Abri.plan = {
    CHECKLISTS: CHECKLISTS,
    STORE_FOYER: STORE_FOYER,
    STORE_CHECKLISTS: STORE_CHECKLISTS,
    normaliserFoyer: normaliserFoyer,
    normaliserChecklists: normaliserChecklists,
    progression: progression,
    exportFoyerTexte: exportFoyerTexte
  };

  /* ======================================================================
     Vue
     ====================================================================== */

  function mount(el, ctx) {
    const h = Abri.ui.h;
    const icon = Abri.ui.icon;
    const ui = Abri.ui;

    let foyer = normaliserFoyer(Abri.store.get(STORE_FOYER, null));
    let checklists = normaliserChecklists(Abri.store.get(STORE_CHECKLISTS, null));

    function sauvegarderFoyer() {
      Abri.store.set(STORE_FOYER, foyer);
    }
    function sauvegarderChecklists() {
      Abri.store.set(STORE_CHECKLISTS, checklists);
    }
    const debouncedFoyer = Abri.util.debounce(sauvegarderFoyer, 400);
    const debouncedChecklists = Abri.util.debounce(sauvegarderChecklists, 400);

    /* ---------- Petits constructeurs ---------- */

    function champ(labelText, valeur, onInput, opts) {
      const o = opts || {};
      const attrs = {
        type: o.type || 'text',
        value: valeur == null ? '' : String(valeur),
        placeholder: o.placeholder || '',
        'aria-label': o.ariaLabel || labelText,
        onInput: function () { onInput(this.value); }
      };
      if (o.inputmode) attrs.inputmode = o.inputmode;
      if (o.maxlength) attrs.maxlength = o.maxlength;
      return h('label', { class: 'field' },
        h('span', { class: 'label', text: labelText }),
        h('input', attrs)
      );
    }

    function zoneTexte(labelText, valeur, onInput, opts) {
      const o = opts || {};
      const ta = h('textarea', {
        rows: o.rows || 2,
        'aria-label': o.ariaLabel || labelText,
        placeholder: o.placeholder || '',
        onInput: function () { onInput(this.value); }
      });
      ta.value = valeur == null ? '' : String(valeur);
      return h('label', { class: 'field' },
        h('span', { class: 'label', text: labelText }),
        ta
      );
    }

    function boutonSupprimer(ariaLabel, onRemove) {
      return h('button', {
        type: 'button',
        class: 'icon-btn plan-suppr no-print',
        'aria-label': ariaLabel,
        title: ariaLabel,
        html: icon('trash', 17),
        onClick: onRemove
      });
    }

    /** Bouton icône + texte (le texte reste lisible pour les tests et le copier-coller). */
    function bouton(texte, nomIco, classNames, onClick) {
      return h('button', { type: 'button', class: classNames, onClick: onClick },
        nomIco ? h('span', { class: 'plan-btn-ico', 'aria-hidden': 'true', html: icon(nomIco, 16) }) : null,
        h('span', { text: texte })
      );
    }

    function boutonAjouter(label, onAdd) {
      return bouton(label, 'plus', 'btn btn-ghost btn-small', onAdd);
    }

    function sousSection(titre, aide, corps, bouton) {
      return h('div', { class: 'plan-sous-section' },
        h('div', { class: 'plan-sous-head' },
          h('h3', { class: 'card-title', text: titre }),
          aide ? h('p', { class: 'small muted', text: aide }) : null
        ),
        corps,
        bouton ? h('div', { class: 'btn-row mt-1' }, bouton) : null
      );
    }

    /* ---------- État commun ---------- */

    const carteConteneur = h('div', { class: 'plan-carte' });
    const checklistsConteneur = h('div', { class: 'plan-checklists' });
    const resumeGlobal = h('div', { class: 'plan-resume' });

    function majTout() {
      rendreCarte();
      rendreChecklists();
    }

    function toucher() {
      debouncedFoyer();
      majTout();
    }

    /* ---------- Section fiche foyer ---------- */

    function rendreMembres() {
      const corps = h('div', { class: 'plan-lignes' });
      foyer.membres.forEach(function (m, index) {
        corps.appendChild(h('div', { class: 'plan-ligne plan-ligne-membre' },
          h('div', { class: 'form-grid' },
            champ('Prénom', m.prenom, function (v) { m.prenom = v; toucher(); }, { placeholder: 'Camille', maxlength: 60 }),
            champ('Année de naissance', m.annee, function (v) { m.annee = entierAnnee(v); toucher(); }, { type: 'number', inputmode: 'numeric', placeholder: '1990', maxlength: 4 })
          ),
          h('div', { class: 'form-grid mt-1' },
            champ('Allergies et traitements', m.allergies, function (v) { m.allergies = v; toucher(); }, { placeholder: 'Pénicilline…', maxlength: 200 }),
            champ('Besoins particuliers', m.besoins, function (v) { m.besoins = v; toucher(); }, { placeholder: 'Mobilité, enfants en bas âge…', maxlength: 200 })
          ),
          boutonSupprimer('Supprimer ' + (m.prenom || 'ce membre') + ' du foyer', function () {
            foyer.membres.splice(index, 1);
            rendreFoyer();
            toucher();
          })
        ));
      });
      return sousSection('Membres du foyer', 'Qui vit avec vous, et ce qu’il faut savoir en cas d’évacuation.', corps,
        boutonAjouter('Ajouter un membre', function () {
          if (foyer.membres.length >= 30) { ui.toast('Trente membres au maximum.'); return; }
          foyer.membres.push({ id: uid('membre'), prenom: '', annee: '', allergies: '', besoins: '' });
          rendreFoyer();
          toucher();
        })
      );
    }

    function rendreContacts() {
      const corps = h('div', { class: 'plan-lignes' });
      foyer.contacts.forEach(function (c, index) {
        corps.appendChild(h('div', { class: 'plan-ligne' },
          h('div', { class: 'form-grid' },
            champ('Nom', c.nom, function (v) { c.nom = v; toucher(); }, { maxlength: 80 }),
            champ('Lien', c.lien, function (v) { c.lien = v; toucher(); }, { placeholder: 'voisin, collègue…', maxlength: 60 }),
            champ('Téléphone', c.telephone, function (v) { c.telephone = v; toucher(); }, { type: 'tel', inputmode: 'tel', maxlength: 30 }),
            champ('Où le trouver ?', c.ou, function (v) { c.ou = v; toucher(); }, { placeholder: 'adresse, repère…', maxlength: 120 })
          ),
          boutonSupprimer('Supprimer ce contact', function () {
            foyer.contacts.splice(index, 1);
            rendreFoyer();
            toucher();
          })
        ));
      });
      return sousSection('Contacts d’urgence', 'Les personnes à prévenir, et où les joindre.', corps,
        boutonAjouter('Ajouter un contact', function () {
          if (foyer.contacts.length >= 30) { ui.toast('Trente contacts au maximum.'); return; }
          foyer.contacts.push({ id: uid('contact'), nom: '', lien: '', telephone: '', ou: '' });
          rendreFoyer();
          toucher();
        })
      );
    }

    function rendrePoints() {
      const corps = h('div', { class: 'plan-lignes' });
      foyer.points.forEach(function (p, index) {
        corps.appendChild(h('div', { class: 'plan-ligne' },
          h('div', { class: 'form-grid' },
            champ('Dans l’immeuble', p.immeuble, function (v) { p.immeuble = v; toucher(); }, { placeholder: 'ex. hall, parking visiteurs', maxlength: 120 }),
            champ('Dans le quartier', p.quartier, function (v) { p.quartier = v; toucher(); }, { placeholder: 'ex. square, mairie', maxlength: 120 }),
            champ('Hors zone', p.horsZone, function (v) { p.horsZone = v; toucher(); }, { placeholder: 'ex. chez tata Léa, à 20 km', maxlength: 120 })
          ),
          boutonSupprimer('Supprimer ce point de rassemblement', function () {
            foyer.points.splice(index, 1);
            rendreFoyer();
            toucher();
          })
        ));
      });
      return sousSection('Points de rassemblement', 'Où se retrouver si les chemins habituels sont coupés.', corps,
        boutonAjouter('Ajouter un point', function () {
          if (foyer.points.length >= 10) { ui.toast('Dix points au maximum.'); return; }
          foyer.points.push({ id: uid('point'), immeuble: '', quartier: '', horsZone: '' });
          rendreFoyer();
          toucher();
        })
      );
    }

    function rendreRepli() {
      const corps = h('div', { class: 'plan-champs' },
        champ('Lieu du repli', foyer.repli.lieu, function (v) { foyer.repli.lieu = v; toucher(); }, { placeholder: 'Adresse complète', maxlength: 150 }),
        champ('Hôte', foyer.repli.hote, function (v) { foyer.repli.hote = v; toucher(); }, { placeholder: 'Qui accueille le foyer ?', maxlength: 80 }),
        zoneTexte('Accès', foyer.repli.acces, function (v) { foyer.repli.acces = v; toucher(); }, { placeholder: 'Codes, clés, contraintes d’accès…', maxlength: 200 })
      );
      return sousSection('Plan de repli', 'La solution si la maison n’est plus habitable.', corps, null);
    }

    function rendreConsignes() {
      const corps = h('div', { class: 'plan-champs' },
        zoneTexte('Animaux', foyer.consignes.animaux, function (v) { foyer.consignes.animaux = v; toucher(); }, { placeholder: 'Espèces, cage, transporteur, vaccins…', maxlength: 200 }),
        zoneTexte('Personnes dépendantes', foyer.consignes.personnesDependantes, function (v) { foyer.consignes.personnesDependantes = v; toucher(); }, { placeholder: 'Bébé, personne âgée, mobilité réduite…', maxlength: 200 })
      );
      return sousSection('Consignes particulières', 'Tout ce qui change la façon d’évacuer votre foyer.', corps, null);
    }

    const corpsFoyer = h('div', {});

    function rendreFoyer() {
      ui.clear(corpsFoyer);
      corpsFoyer.appendChild(rendreMembres());
      corpsFoyer.appendChild(h('div', { class: 'divider' }));
      corpsFoyer.appendChild(rendreContacts());
      corpsFoyer.appendChild(h('div', { class: 'divider' }));
      corpsFoyer.appendChild(rendrePoints());
      corpsFoyer.appendChild(h('div', { class: 'divider' }));
      corpsFoyer.appendChild(rendreRepli());
      corpsFoyer.appendChild(h('div', { class: 'divider' }));
      corpsFoyer.appendChild(rendreConsignes());
      corpsFoyer.appendChild(h('div', { class: 'btn-row mt-2 no-print' },
        bouton('Enregistrer', 'check', 'btn btn-primary', function () {
          sauvegarderFoyer();
          ui.toast('Fiche foyer enregistrée.');
        })
      ));
    }

    /* ---------- Carte d'urgence (aperçu imprimable) ---------- */

    function ligneCarte(label, valeur) {
      return h('div', { class: 'plan-carte-ligne' },
        h('span', { class: 'plan-carte-label', text: label }),
        h('span', { class: 'plan-carte-valeur', text: valeur || '—' })
      );
    }

    function rendreCarte() {
      ui.clear(carteConteneur);
      const f = normaliserFoyer(foyer);

      carteConteneur.appendChild(h('h3', { class: 'plan-carte-titre', text: 'Carte d’urgence — ' + (f.membres.length ? f.membres.map(function (m) { return m.prenom; }).filter(Boolean).join(', ') : 'foyer') }));

      carteConteneur.appendChild(h('h4', { class: 'plan-carte-section', text: 'Membres du foyer' }));
      if (!f.membres.length) {
        carteConteneur.appendChild(h('p', { class: 'small muted', text: 'Aucun membre renseigné.' }));
      } else {
        f.membres.forEach(function (m) {
          const details = [m.annee ? 'née en ' + m.annee : '', m.allergies, m.besoins].filter(Boolean).join(' — ');
          carteConteneur.appendChild(ligneCarte(m.prenom || '(sans prénom)', details));
        });
      }

      carteConteneur.appendChild(h('h4', { class: 'plan-carte-section', text: 'Contacts' }));
      if (!f.contacts.length) {
        carteConteneur.appendChild(h('p', { class: 'small muted', text: 'Aucun contact renseigné.' }));
      } else {
        f.contacts.forEach(function (c) {
          const details = [c.lien, c.telephone, c.ou].filter(Boolean).join(' — ');
          carteConteneur.appendChild(ligneCarte(c.nom || '(sans nom)', details));
        });
      }

      carteConteneur.appendChild(h('h4', { class: 'plan-carte-section', text: 'Points de rassemblement' }));
      if (!f.points.length) {
        carteConteneur.appendChild(h('p', { class: 'small muted', text: 'Aucun point renseigné.' }));
      } else {
        f.points.forEach(function (p, i) {
          carteConteneur.appendChild(ligneCarte('Point ' + (i + 1), ['immeuble : ' + (p.immeuble || '—'), 'quartier : ' + (p.quartier || '—'), 'hors zone : ' + (p.horsZone || '—')].join(' · ')));
        });
      }

      carteConteneur.appendChild(h('h4', { class: 'plan-carte-section', text: 'Plan de repli' }));
      carteConteneur.appendChild(ligneCarte('Lieu', f.repli.lieu));
      carteConteneur.appendChild(ligneCarte('Hôte', f.repli.hote));
      carteConteneur.appendChild(ligneCarte('Accès', f.repli.acces));

      carteConteneur.appendChild(h('h4', { class: 'plan-carte-section', text: 'Consignes particulières' }));
      carteConteneur.appendChild(ligneCarte('Animaux', f.consignes.animaux));
      carteConteneur.appendChild(ligneCarte('Personnes dépendantes', f.consignes.personnesDependantes));
    }

    /* ---------- Checklists ---------- */

    function rendreChecklists() {
      ui.clear(checklistsConteneur);
      const prog = progression(checklists);

      ui.clear(resumeGlobal);
      resumeGlobal.appendChild(h('span', { class: 'small muted', text: 'Progression générale : ' + prog.global.done + ' / ' + prog.global.total + ' éléments prêts (' + prog.global.pct + ' %).' }));
      if (prog.toutPret) {
        resumeGlobal.appendChild(h('span', { class: 'badge badge-ok', text: 'Tout est prêt' }));
      }

      CHECKLISTS.forEach(function (liste) {
        const etatListe = checklists[liste.id] || [];
        const cochees = {};
        etatListe.forEach(function (id) { cochees[id] = true; });
        const p = prog.parListe[liste.id];

        const barre = h('div', {
          class: 'progress' + (p.complete ? ' is-ok' : ''),
          role: 'progressbar',
          'aria-valuemin': '0',
          'aria-valuemax': String(p.total),
          'aria-valuenow': String(p.done),
          'aria-label': 'Progression de « ' + liste.titre + ' »'
        }, h('span', { style: { width: p.pct + '%' } }));

        const items = h('div', { class: 'plan-check-items' });
        liste.items.forEach(function (item) {
          const cases = h('input', {
            type: 'checkbox',
            checked: !!cochees[item.id],
            'aria-label': item.label,
            onChange: function () {
              const courant = checklists[liste.id] || [];
              if (this.checked) {
                if (courant.indexOf(item.id) === -1) courant.push(item.id);
              } else {
                const i = courant.indexOf(item.id);
                if (i !== -1) courant.splice(i, 1);
              }
              checklists[liste.id] = courant;
              debouncedChecklists();
              rendreChecklists();
            }
          });
          items.appendChild(h('label', { class: 'check' }, cases, h('span', { text: item.label })));
        });

        checklistsConteneur.appendChild(h('div', { class: 'card plan-checkliste' },
          h('div', { class: 'plan-check-head' },
            h('div', {},
              h('h3', { class: 'card-title', text: liste.titre }),
              h('p', { class: 'small muted', text: liste.description })
            ),
            h('span', { class: 'badge' + (p.complete ? ' badge-ok' : ''), text: p.done + ' / ' + p.total })
          ),
          barre,
          p.complete
            ? h('p', { class: 'small mt-1 plan-check-ok', text: 'Tout est prêt pour cette liste. Revérifiez les dates et l’eau une fois par saison.' })
            : null,
          items,
          h('div', { class: 'btn-row mt-1 no-print' },
            h('button', {
              type: 'button',
              class: 'btn btn-ghost btn-small',
              text: 'Tout cocher',
              onClick: function () {
                checklists[liste.id] = liste.items.map(function (it) { return it.id; });
                sauvegarderChecklists();
                rendreChecklists();
              }
            }),
            h('button', {
              type: 'button',
              class: 'btn btn-ghost btn-small',
              text: 'Réinitialiser',
              onClick: function () {
                checklists[liste.id] = [];
                sauvegarderChecklists();
                rendreChecklists();
              }
            })
          )
        ));
      });
    }

    /* ---------- Assemblage ---------- */

    el.appendChild(h('div', {},
      h('header', { class: 'print-only print-header', text: 'Abri — Plan familial' }),
      h('header', { class: 'page-head' },
        h('div', { class: 'eyebrow', html: icon('users', 15) + ' Organisation' }),
        h('h1', { text: 'Plan familial' }),
        h('p', {
          class: 'lede',
          text: 'La fiche de votre foyer et quatre checklists prêtes à l’emploi. Tout reste sur cet appareil ; ' +
            'la carte d’urgence s’imprime et se glisse dans un sac ou le carnet de bord.'
        })
      ),

      /* Fiche foyer */
      h('section', { class: 'section plan-form-section', 'aria-label': 'Fiche foyer' },
        h('div', { class: 'section-head' },
          h('h2', { text: 'Fiche foyer' })
        ),
        h('div', { class: 'card plan-fiche' },
          h('p', {
            class: 'small soft',
            text: 'Remplissez cette fiche une fois, calmement. Elle est enregistrée automatiquement sur cet appareil, et sert de carte d’urgence imprimable.'
          }),
          corpsFoyer
        )
      ),

      /* Carte d'urgence */
      h('section', { class: 'section plan-carte-section', 'aria-label': 'Carte d’urgence' },
        h('div', { class: 'section-head' },
          h('h2', { text: 'Carte d’urgence' })
        ),
        h('div', { class: 'card' },
          carteConteneur,
          h('div', { class: 'btn-row mt-2 no-print' },
            bouton('Imprimer', 'print', 'btn btn-primary', function () { sauvegarderFoyer(); root.print(); }),
            bouton('Télécharger (.txt)', 'download', 'btn btn-ghost', function () {
              sauvegarderFoyer();
              ui.download('abri-plan-familial-' + Abri.util.todayISO() + '.txt', exportFoyerTexte(foyer), 'text/plain;charset=utf-8');
              ui.toast('Fiche téléchargée.');
            })
          )
        )
      ),

      /* Checklists */
      h('section', { class: 'section plan-checklists-section', 'aria-label': 'Checklists' },
        h('div', { class: 'section-head' },
          h('h2', { text: 'Checklists' })
        ),
        resumeGlobal,
        checklistsConteneur
      ),

      /* Renvois */
      h('section', { class: 'section', 'aria-label': 'Pour aller plus loin' },
        h('div', { class: 'card' },
          h('div', { class: 'card-title', text: 'Pour aller plus loin' }),
          h('ul', { class: 'bullets' },
            h('li', {}, h('a', { href: '#/stock', text: 'Réserve' }), ' — inventoriez l’eau et la nourriture que vous avez déjà.'),
            h('li', {}, h('a', { href: '#/urgences', text: 'Urgences' }), ' — numéros, gestes qui sauvent et métronome RCP.'),
            h('li', {}, h('a', { href: '#/radio', text: 'Radio & signaux' }), ' — fréquences utiles, Morse et signaux de détresse.'),
            h('li', {}, h('a', { href: '#/rations', text: 'Rations & réserves' }), ' — estimez les quantités à stocker.'),
            h('li', {}, h('a', { href: '#/fiches/abri-urgence', text: 'Fiche « Abri d’urgence »' }), ' — plan familial, confinement, évacuation.')
          )
        )
      ),

      Abri.ui.callout({
        tone: 'info',
        title: 'Un document vivant',
        text: 'Relisez et mettez à jour ce plan au moins une fois par an, et après chaque changement dans le foyer (naissance, départ, nouveau traitement).'
      })
    ));

    rendreFoyer();
    majTout();

    return function cleanup() {
      // Sauvegarde finale : le debounce peut ne pas s’être déclenché.
      sauvegarderFoyer();
      sauvegarderChecklists();
    };
  }

  Abri.views.register({
    id: 'plan',
    label: 'Plan familial',
    icon: 'users',
    group: 'organisation',
    order: 60,
    description: 'Fiche foyer, contacts, points de rassemblement et checklists',
    keywords: ['famille', 'évacuation', 'checklist', '72h', 'sac'],
    mount: mount
  });

  Abri.search.add({
    id: 'plan:carte',
    title: 'Carte d’urgence du foyer',
    subtitle: 'Membres, contacts et points de rassemblement à imprimer',
    section: 'Outil',
    text: 'carte urgence foyer membres contacts points rassemblement plan repli imprimer',
    keywords: ['carte', 'urgence', 'imprimer'],
    route: '#/plan'
  });

  Abri.search.add({
    id: 'plan:checklists',
    title: 'Checklists : sac 72 h, kit maison, voiture, documents',
    subtitle: 'Quatre listes prêtes à cocher, enregistrées sur l’appareil',
    section: 'Outil',
    text: 'checklist sac evacuation 72h kit maison voiture documents papiers progression',
    keywords: ['checklist', 'sac', '72h', 'documents'],
    route: '#/plan'
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
/* ==========================================================================
   Abri — vue Réglages & données (volet « Réglages & données »).
   Thème (sombre / clair / auto), état hors-ligne & installation (PWA),
   export / import / effacement des données, détails du stockage et à propos.
   Logique pure exposée sur Abri.reglagesCalc (testable sous Node).
   Aucune requête externe ; aucun accès DOM au chargement de ce fichier.
   ========================================================================== */
(function (root) {
  'use strict';

  /* ------------------------------------------------------------------
     Logique pure — exportée sous Node (module.exports) et sur Abri.reglagesCalc.
     ------------------------------------------------------------------ */

  /** Nom du fichier de sauvegarde : abri-sauvegarde-AAAA-MM-JJ.json. */
  function nomFichierSauvegarde(dateISO) {
    let d = dateISO == null || dateISO === '' ? new Date() : new Date(dateISO);
    if (isNaN(d.getTime())) d = new Date(); // date invalide → aujourd'hui
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return 'abri-sauvegarde-' + y + '-' + m + '-' + day + '.json';
  }

  /**
   * Valide le contenu d'une sauvegarde Abri AVANT tout remplacement.
   * Renvoie { ok: true, imported } ou { ok: false, erreur }.
   */
  function validerSauvegarde(payload) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return { ok: false, erreur: 'Le fichier n’est pas une sauvegarde Abri (objet JSON attendu).' };
    }
    if (payload.app !== 'abri') {
      return { ok: false, erreur: 'Ce fichier n’est pas une sauvegarde Abri (champ « app » absent ou différent de « abri »).' };
    }
    if (!payload.data || typeof payload.data !== 'object' || Array.isArray(payload.data)) {
      return { ok: false, erreur: 'La section « data » de la sauvegarde est absente ou invalide.' };
    }
    const cles = Object.keys(payload.data).filter(function (k) { return k && k.indexOf('__') !== 0; });
    if (cles.length === 0) {
      return { ok: false, erreur: 'La sauvegarde ne contient aucune donnée à restaurer.' };
    }
    return { ok: true, imported: cles.length };
  }

  /** Résumé lisible de la taille d'un stockage (octets → Ko / Mo). */
  function formaterOctets(bytes) {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n < 0) return '—';
    if (n < 1024) return n + ' o';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1).replace('.', ',') + ' Ko';
    return (n / (1024 * 1024)).toFixed(1).replace('.', ',') + ' Mo';
  }

  /** Libellé d'un résultat de recherche de mise à jour PWA. */
  function messageMiseAJour(resultat) {
    const m = {
      checked: 'Vérification effectuée : Abri reste à jour ou une nouvelle version est en cours de téléchargement.',
      unsupported: 'Recherche de mise à jour indisponible dans ce contexte (pas de service worker).',
      error: 'La vérification a échoué : réessayez plus tard.'
    };
    return m[resultat] || 'Résultat inconnu.';
  }

  const api = {
    nomFichierSauvegarde: nomFichierSauvegarde,
    validerSauvegarde: validerSauvegarde,
    formaterOctets: formaterOctets,
    messageMiseAJour: messageMiseAJour
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.Abri) root.Abri.reglagesCalc = api;

  /* ------------------------------------------------------------------
     Vue (nécessite Abri ; ignorée sans lui)
     ------------------------------------------------------------------ */

  const Abri = root.Abri;
  if (!Abri) return;

  /* ------------------------------------------------------------------
     Utilitaires d'affichage
     ------------------------------------------------------------------ */

  function todayISO() {
    return Abri.util.todayISO();
  }

  /* ------------------------------------------------------------------
     Vue
     ------------------------------------------------------------------ */

  function mount(el, ctx) {
    const h = Abri.ui.h;
    const icon = Abri.ui.icon;

    /* ---------- Apparence (thème) ---------- */

    const THEME_OPTIONS = [
      { value: 'dark', label: 'Sombre', hint: 'Confort en faible luminosité, sobriété d’écran.' },
      { value: 'light', label: 'Clair', hint: 'Lisibilité en journée ou en pleine lumière.' },
      { value: 'auto', label: 'Auto', hint: 'Suit la préférence du système (jour / nuit).' }
    ];

    const boutonsTheme = [];
    function rendreTheme() {
      const pref = Abri.theme.preference();
      const effective = Abri.theme.current();
      boutonsTheme.forEach(function (btn) {
        const actif = btn.dataset.pref === pref;
        btn.setAttribute('aria-pressed', String(actif));
        btn.classList.toggle('is-active', actif);
      });
      if (zoneThemeEtat) {
        Abri.ui.clear(zoneThemeEtat);
        zoneThemeEtat.appendChild(h('p', {
          class: 'small soft',
          text: 'Préférence enregistrée : ' +
            (THEME_OPTIONS.find(function (o) { return o.value === pref; }) || {}).label +
            ' — affichage actuel : ' + (effective === 'dark' ? 'sombre' : 'clair') + '.'
        }));
      }
    }

    THEME_OPTIONS.forEach(function (opt) {
      const btn = h('button', {
        type: 'button', class: 'chip reglages-theme-chip', dataset: { pref: opt.value },
        text: opt.label, 'aria-pressed': 'false',
        title: opt.hint,
        onClick: function () { Abri.theme.set(opt.value); }
      });
      boutonsTheme.push(btn);
    });

    const zoneThemeEtat = h('div', {});

    /* ---------- Hors-ligne & installation ---------- */

    const zonePwa = h('div', { class: 'reglages-pwa-state' });
    const zonePwaActions = h('div', { class: 'btn-row mt-2' });
    const boutonInstaller = h('button', {
      type: 'button', class: 'btn btn-primary btn-small',
      html: icon('download', 15) + ' Installer l’application',
      hidden: true,
      onClick: function () {
        Promise.resolve(Abri.pwa.promptInstall()).then(function (outcome) {
          if (outcome === 'accepted') Abri.ui.toast('Installation lancée.');
          else if (outcome === 'dismissed') Abri.ui.toast('Installation annulée.');
          else Abri.ui.toast('L’installation n’est pas disponible ici.');
          rendrePwa();
        });
      }
    });
    const boutonMaj = h('button', {
      type: 'button', class: 'btn btn-ghost btn-small',
      html: icon('rotate', 15) + ' Rechercher une mise à jour',
      onClick: function () {
        Promise.resolve(Abri.pwa.update()).then(function (res) {
          Abri.ui.toast(messageMiseAJour(res));
          rendrePwa();
        });
      }
    });

    function ligne(label, valeur, tone) {
      return h('div', { class: 'reglages-row' },
        h('span', { class: 'reglages-row-label soft', text: label }),
        h('span', { class: 'reglages-row-value' + (tone ? ' badge badge-' + tone : ''), text: valeur })
      );
    }

    function rendrePwa() {
      let s;
      try { s = Abri.pwa.status(); } catch (e) { s = null; }
      Abri.ui.clear(zonePwa);
      Abri.ui.clear(zonePwaActions);
      if (!s) {
        zonePwa.appendChild(h('p', { class: 'small soft', text: 'État indisponible.' }));
        return;
      }
      zonePwa.appendChild(h('div', { class: 'reglages-rows' },
        ligne('Protocole', s.file ? 'fichier local (file://)' : 'serveur local (http/https)'),
        ligne('Cache hors-ligne', s.ready ? 'prêt' : (s.swSupported ? 'en préparation…' : 'non pris en charge ici'),
          s.ready ? 'ok' : (s.swSupported ? 'info' : 'info')),
        ligne('Installation', s.canInstall ? 'disponible' : 'non proposée par le navigateur',
          s.canInstall ? 'ok' : ''),
        ligne('Réseau', s.online ? 'connecté' : 'hors connexion — Abri fonctionne quand même',
          s.online ? '' : 'info'),
        ligne('Version', 'v' + s.version)
      ));
      zonePwaActions.appendChild(boutonInstaller);
      zonePwaActions.appendChild(boutonMaj);
      boutonInstaller.hidden = !s.canInstall;
    }

    /* ---------- Données : stockage, export, import, effacement ---------- */

    const zoneStockage = h('div', {});

    function rendreStockage() {
      Abri.ui.clear(zoneStockage);
      let info;
      try { info = Abri.store.info(); } catch (e) { info = null; }
      if (!info) {
        zoneStockage.appendChild(h('p', { class: 'small soft', text: 'Détails du stockage indisponibles.' }));
        return;
      }
      zoneStockage.appendChild(h('div', { class: 'reglages-rows' },
        ligne('Éléments enregistrés', String(info.keys)),
        ligne('Taille approximative', formaterOctets(info.bytesApprox)),
        ligne('Mode', info.persistent ? 'persistant (localStorage)' : 'mémoire (non persistant)',
          info.persistent ? 'ok' : 'warn')
      ));
      if (!info.persistent) {
        zoneStockage.appendChild(h('p', {
          class: 'small mt-1',
          text: 'Le stockage local est indisponible : les données ne survivront pas à la fermeture de l’onglet. ' +
            'Exportez-les régulièrement.'
        }));
      }
    }

    function exporter() {
      try {
        const contenu = JSON.stringify(Abri.store.exportAll(), null, 2);
        Abri.ui.download(nomFichierSauvegarde(todayISO()), contenu, 'application/json;charset=utf-8');
        Abri.ui.toast('Sauvegarde téléchargée.');
      } catch (e) {
        Abri.ui.toast('Export impossible : ' + (e && e.message ? e.message : 'erreur inconnue'));
      }
    }

    /* Import : confirmation, lecture FileReader, validation, importAll. */
    let importErrorText = null;

    function afficherErreurImport(message) {
      importErrorText = message;
      Abri.ui.clear(zoneImportErreur);
      zoneImportErreur.appendChild(Abri.ui.callout({
        tone: 'danger', title: 'Import impossible', text: message
      }));
    }

    const champFichier = h('input', {
      type: 'file', accept: 'application/json,.json',
      'aria-label': 'Choisir un fichier de sauvegarde Abri (.json)',
      class: 'reglages-file',
      onChange: function () {
        const fichier = this.files && this.files[0];
        if (!fichier) return;
        const lecteur = new FileReader();
        lecteur.onload = function () {
          let payload = null;
          try { payload = JSON.parse(String(lecteur.result)); }
          catch (e) { afficherErreurImport('Le fichier n’est pas du JSON valide.'); champFichier.value = ''; return; }
          const verif = validerSauvegarde(payload);
          if (!verif.ok) { afficherErreurImport(verif.erreur); champFichier.value = ''; return; }
          const ok = root.confirm
            ? root.confirm('Remplacer toutes les données actuelles par cette sauvegarde (' +
              verif.imported + ' élément' + (verif.imported > 1 ? 's' : '') + ') ? Cette action est définitive.')
            : true;
          champFichier.value = '';
          if (!ok) return;
          try {
            const res = Abri.store.importAll(payload);
            importErrorText = null;
            Abri.ui.clear(zoneImportErreur);
            Abri.ui.toast(res.imported + ' élément' + (res.imported > 1 ? 's' : '') + ' restauré' + (res.imported > 1 ? 's' : '') + '.');
            Abri.app.refresh();
            rendreStockage();
          } catch (e) {
            afficherErreurImport('Import impossible : ' + (e && e.message ? e.message : 'erreur inconnue'));
          }
        };
        lecteur.onerror = function () {
          afficherErreurImport('Le fichier n’a pas pu être lu.');
          champFichier.value = '';
        };
        lecteur.readAsText(fichier);
      }
    });

    const zoneImportErreur = h('div', { class: 'mt-1' });

    /* ---------- Tout effacer (double confirmation) ---------- */

    const zoneEffacement = h('div', { class: 'mt-2' });
    let effaceeEtape = 0; // 0 = rien, 1 = question, 2 = saisie

    function effacerTout() {
      Abri.store.clearAll();
      Abri.theme.set('dark');
      Abri.ui.toast('Toutes les données ont été effacées.');
      Abri.app.refresh();
      rendreStockage();
      rendrePwa();
    }

    function rendreEffacement() {
      Abri.ui.clear(zoneEffacement);
      if (effaceeEtape === 0) {
        zoneEffacement.appendChild(h('div', { class: 'btn-row' },
          h('button', {
            type: 'button', class: 'btn btn-danger btn-small',
            html: icon('trash', 15) + ' Tout effacer',
            onClick: function () { effaceeEtape = 1; rendreEffacement(); }
          })
        ));
        return;
      }
      if (effaceeEtape === 1) {
        zoneEffacement.appendChild(Abri.ui.callout({
          tone: 'danger', title: 'Effacer toutes les données ?',
          text: 'Cela supprime définitivement les réglages, inventaires, fiches familiales et tout ce que ' +
            'vous avez enregistré dans Abri. Pensez à exporter une sauvegarde avant. Thème ramené sur « sombre ».'
        }));
        zoneEffacement.appendChild(h('div', { class: 'btn-row mt-1' },
          h('button', {
            type: 'button', class: 'btn btn-danger btn-small', text: 'Continuer…',
            onClick: function () { effaceeEtape = 2; rendreEffacement(); }
          }),
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-small', text: 'Annuler',
            onClick: function () { effaceeEtape = 0; rendreEffacement(); }
          })
        ));
        return;
      }
      const champSaisie = h('input', {
        type: 'text', autocomplete: 'off', spellcheck: 'false',
        placeholder: 'SUPPRIMER', 'aria-label': 'Tapez SUPPRIMER pour confirmer l’effacement'
      });
      const boutonConfirmer = h('button', {
        type: 'button', class: 'btn btn-danger btn-small', text: 'Effacer définitivement',
        disabled: 'disabled',
        onClick: function () { effacerTout(); }
      });
      champSaisie.addEventListener('input', function () {
        if (champSaisie.value.trim() === 'SUPPRIMER') boutonConfirmer.removeAttribute('disabled');
        else boutonConfirmer.setAttribute('disabled', 'disabled');
      });
      zoneEffacement.appendChild(h('div', { class: 'card card-subtle reglages-confirm' },
        h('div', { class: 'card-title', text: 'Dernière confirmation' }),
        h('label', { class: 'field' },
          h('span', { class: 'label', text: 'Tapez SUPPRIMER pour confirmer' }), champSaisie),
        h('div', { class: 'btn-row mt-1' },
          boutonConfirmer,
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-small', text: 'Annuler',
            onClick: function () { effaceeEtape = 0; rendreEffacement(); }
          })
        )
      ));
    }

    /* ---------- À propos ---------- */

    function rendreAPropos() {
      const vues = Abri.views.all().filter(function (v) { return v.id !== 'accueil'; }).length;
      const fiches = Abri.guides.sheets().length;
      return h('div', {},
        h('div', { class: 'reglages-rows' },
          ligne('Version', 'v' + Abri.version),
          ligne('Espaces disponibles', String(vues)),
          ligne('Fiches pratiques', String(fiches))
        ),
        h('p', {
          class: 'small mt-2',
          text: 'Abri ne fait aucune requête réseau : toutes les ressources, icônes et données sont ' +
            'chargées depuis votre appareil. Aucune information personnelle ne quitte cet appareil.'
        }),
        Abri.ui.callout({
          tone: 'warn',
          title: 'Outil d’aide et de mémoire',
          text: 'Abri aide à préparer et à organiser, mais il ne remplace ni les consignes des autorités, ' +
            'ni l’avis d’un professionnel de santé, ni une formation. En cas d’urgence, composez les numéros d’urgence.'
        })
      );
    }

    /* ---------- Re-render complet (thème, PWA, données) ---------- */

    function rendreTout() {
      rendreTheme();
      rendrePwa();
      rendreStockage();
      rendreEffacement();
    }

    /* ---------- Écouteurs du noyau ---------- */

    const offTheme = Abri.bus.on('abri:theme', rendreTheme);
    const offPwa = Abri.bus.on('abri:pwa', rendrePwa);
    const offStore = Abri.bus.on('abri:store', function () { rendreStockage(); });

    /* ---------- Assemblage ---------- */

    el.appendChild(h('div', {},
      h('header', { class: 'page-head' },
        h('div', { class: 'eyebrow', html: icon('settings', 15) + ' Application' }),
        h('h1', { text: 'Réglages & données' }),
        h('p', {
          class: 'lede',
          text: 'Thème, sauvegarde et restauration, état hors-ligne. Tout reste sur votre appareil.'
        })
      ),

      /* Apparence */
      h('section', { class: 'section', 'aria-label': 'Apparence' },
        h('div', { class: 'section-head' }, h('h2', { text: 'Apparence' })),
        h('div', { class: 'card' },
          h('div', { class: 'chips no-print', role: 'group', 'aria-label': 'Choix du thème', boutonsTheme }),
          zoneThemeEtat
        )
      ),

      /* Hors-ligne & installation */
      h('section', { class: 'section', 'aria-label': 'Hors-ligne et installation' },
        h('div', { class: 'section-head' }, h('h2', { text: 'Hors-ligne & installation' })),
        h('div', { class: 'card' },
          zonePwa,
          zonePwaActions,
          h('div', { class: 'divider' }),
          h('div', { class: 'card-title', text: 'Relancer Abri plus tard' }),
          h('ul', { class: 'bullets small' },
            h('li', {}, 'Application installée : ouvrez Abri depuis l’écran d’accueil ou le menu Démarrer, comme une application classique.'),
            h('li', {}, 'Serveur local : dans le dossier de l’application, lancez « npm run serve » puis ouvrez http://127.0.0.1:8080 (nécessite Node.js une seule fois).'),
            h('li', {}, 'Fichier local : double-cliquez sur index.html ; Abri fonctionne aussi sans serveur, mais sans installation ni cache hors-ligne.'),
            h('li', {}, 'Une fois la page ouverte au moins une fois avec le cache prêt, Abri fonctionne même serveur arrêté et même hors connexion.')
          )
        )
      ),

      /* Données */
      h('section', { class: 'section', 'aria-label': 'Données' },
        h('div', { class: 'section-head' }, h('h2', { text: 'Données' })),
        h('div', { class: 'card' },
          h('div', { class: 'card-title', text: 'Stockage' }),
          zoneStockage,
          h('div', { class: 'divider' }),
          h('div', { class: 'card-title', text: 'Sauvegarde et restauration' }),
          h('p', {
            class: 'small soft',
            text: 'Exportez régulièrement une sauvegarde (fichier .json) et conservez-la où vous voulez : ' +
              'clé USB, autre appareil. L’import remplace toutes les données actuelles par celles du fichier.'
          }),
          h('div', { class: 'btn-row mt-1 no-print' },
            h('button', {
              type: 'button', class: 'btn btn-primary btn-small',
              html: icon('download', 15) + ' Exporter mes données',
              onClick: exporter
            }),
            h('label', { class: 'btn btn-ghost btn-small reglages-file-label' },
              icon('upload', 15), ' Importer une sauvegarde', champFichier)
          ),
          zoneImportErreur
        ),
        h('div', { class: 'card mt-2 reglages-danger', 'aria-label': 'Tout effacer' },
          h('div', { class: 'card-title', text: 'Tout effacer' }),
          h('p', {
            class: 'small soft',
            text: 'Supprime définitivement toutes les données enregistrées sur cet appareil (réglages, ' +
              'inventaire, plan familial, rations, eau, énergie, radio). Aucune récupération possible.'
          }),
          zoneEffacement
        )
      ),

      /* À propos */
      h('section', { class: 'section', 'aria-label': 'À propos' },
        h('div', { class: 'section-head' }, h('h2', { text: 'À propos' })),
        h('div', { class: 'card' }, rendreAPropos())
      )
    ));

    rendreTout();

    return function () {
      offTheme();
      offPwa();
      offStore();
    };
  }

  Abri.views.register({
    id: 'reglages',
    label: 'Réglages & données',
    icon: 'settings',
    group: 'app',
    order: 90,
    description: 'Thème, sauvegarde et restauration, état hors-ligne',
    keywords: ['sauvegarde', 'export', 'thème', 'hors-ligne', 'installer'],
    mount: mount
  });

  Abri.search.add({
    id: 'reglages:sauvegarde',
    title: 'Sauvegarde et restauration des données',
    subtitle: 'Exporter, importer ou effacer les données d’Abri',
    section: 'Réglages',
    text: 'sauvegarde export import json sauvegarder restaurer effacer données stockage hors-ligne installer thème',
    keywords: ['sauvegarde', 'export', 'import'],
    route: '#/reglages'
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
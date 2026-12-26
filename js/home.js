/* ==========================================================================
   Abri — vue Accueil
   S'adapte aux vues réellement enregistrées : chaque volet livré apparaît
   automatiquement dans les accès rapides.
   ========================================================================== */
(function (root) {
  'use strict';

  const Abri = root.Abri;
  if (!Abri) return;

  function describePwa(status) {
    if (!status) return 'Préparation du cache hors-ligne…';
    if (status.protocol === 'file:') {
      return 'Ouverte depuis un fichier local, l’application fonctionne sans connexion. Pour l’installer comme une application, servez-la depuis un petit serveur local (npm run serve).';
    }
    if (!status.swSupported) {
      return 'Ce navigateur ne gère pas le cache hors-ligne, mais l’application reste 100 % locale et ne fait aucune requête externe.';
    }
    if (status.ready) {
      return 'Le cache hors-ligne est prêt : toutes les pages, fiches et ressources sont enregistrées sur cet appareil.';
    }
    return 'Préparation du cache hors-ligne en cours…';
  }

  function mount(el) {
    const h = Abri.ui.h;
    const icon = Abri.ui.icon;

    const sheets = Abri.guides.sheets();
    const views = Abri.views.all().filter(function (v) { return v.id !== 'accueil'; });
    const toolViews = views.filter(function (v) { return v.group === 'outils' || v.group === 'organisation'; });

    /* ---------- Héros ---------- */
    const actions = [];
    if (Abri.views.has('fiches') && sheets.length > 0) {
      actions.push(h('a', { class: 'btn btn-primary', href: '#/fiches', html: icon('book', 18) + ' Ouvrir les fiches savoir' }));
    }
    if (Abri.views.has('urgences')) {
      actions.push(h('a', { class: 'btn btn-danger', href: '#/urgences', html: icon('alert', 18) + ' Urgences' }));
    }
    if (!actions.length && views.length) {
      const first = views.find(function (v) { return v.group !== 'app'; }) || views[0];
      actions.push(h('a', { class: 'btn btn-primary', href: '#/' + first.id, html: icon(first.icon, 18) + ' ' + first.label }));
    }

    const stats = [];
    if (sheets.length > 0) {
      stats.push(h('span', {}, h('strong', { text: String(sheets.length) }), ' fiches pratiques'));
    }
    if (toolViews.length > 0) {
      stats.push(h('span', {}, h('strong', { text: String(toolViews.length) }), ' outils et espaces'));
    }
    stats.push(h('span', {}, h('strong', { text: '0' }), ' requête externe'));
    stats.push(h('span', {}, 'Données ', h('strong', { text: '100 % locales' })));

    el.appendChild(h('section', { class: 'hero' },
      h('div', { class: 'eyebrow', html: icon('shield', 15) + ' Compagnon hors-ligne' }),
      h('h1', { text: 'Quand le réseau tombe, l’essentiel reste à portée.' }),
      h('p', {
        class: 'lede',
        text: 'Abri réunit les fiches pratiques et les outils de calcul utiles quand internet, l’électricité ou l’eau courante manquent — sans connexion, directement sur cet appareil.'
      }),
      actions.length ? h('div', { class: 'hero-actions' }, actions) : null,
      h('div', { class: 'hero-stats' }, stats)
    ));

    /* ---------- Accès rapides ---------- */
    if (views.length) {
      const grid = h('div', { class: 'grid grid-auto' });
      views.forEach(function (v) {
        grid.appendChild(h('a', { class: 'card card-link', href: '#/' + v.id },
          h('span', { class: 'card-icon', html: icon(v.icon, 21) }),
          h('h3', { text: v.label }),
          h('p', { text: v.description || 'Ouvrir cet espace.' })
        ));
      });
      el.appendChild(h('section', { class: 'section' },
        h('div', { class: 'section-head' },
          h('h2', { text: 'Que voulez-vous faire ?' })
        ),
        grid
      ));
    }

    /* ---------- Bandeau hors-ligne ---------- */
    const offlineText = h('p', { text: describePwa(Abri.pwa ? Abri.pwa.status() : null) });
    const points = [
      'Aucune requête vers internet',
      'Aucun compte, aucun pistage',
      'Fonctionne dans l’avion ou en zone blanche'
    ];
    const panel = h('section', { class: 'offline-panel', 'aria-label': 'Fonctionnement hors-ligne' },
      h('div', {},
        h('div', { class: 'eyebrow', text: 'Prêt pour la coupure' }),
        h('h3', { text: 'Vos outils restent sur cet appareil.' }),
        offlineText
      ),
      h('ul', { class: 'offline-points' }, points.map(function (p) {
        return h('li', { html: icon('check', 16) + ' ' + Abri.util.escapeHtml(p) });
      }))
    );
    el.append(panel);

    const unsubscribe = Abri.bus.on('abri:pwa', function (status) {
      offlineText.textContent = describePwa(status);
    });
    return function () { unsubscribe(); };
  }

  Abri.views.register({
    id: 'accueil',
    label: 'Accueil',
    icon: 'home',
    group: 'decouvrir',
    order: 0,
    description: 'Vue d’ensemble et accès rapide aux fiches et outils',
    mount: mount
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);

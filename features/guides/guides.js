/* Abri — visionneuse de fiches (volet « Fiches savoir — visionneuse & recherche »).
   Routes : #/fiches (accueil + filtre local), #/fiches/<catégorie>, #/fiches/<fiche>.
   Aucun accès au DOM au chargement : seules les aides pures et l'enregistrement
   de la vue sont exécutés ; le rendu se fait dans mount(). */
(function (root) {
  'use strict';

  const Abri = root.Abri;
  if (!Abri) return;

  const OTHER_TITLE = 'Autres fiches';

  function asArray(value) {
    return Array.isArray(value) ? value : [];
  }

  function textOf(value) {
    return value == null ? '' : String(value);
  }

  function norm(value) {
    if (Abri.util && typeof Abri.util.normalize === 'function') return Abri.util.normalize(value);
    return textOf(value)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  function cleanList(value) {
    return asArray(value).map(textOf).map(function (s) { return s.trim(); }).filter(Boolean);
  }

  /* ======================================================================
     Aides pures (exposées sur Abri.guidesViewer pour les tests)
     ====================================================================== */

  /** Texte recherchable d'une fiche : titre, résumé, mots-clés, points clés,
      sections (texte, listes, étapes, encarts, tableaux) et avertissements. */
  function sheetHaystack(sheet) {
    if (!sheet || typeof sheet !== 'object') return '';
    const parts = [sheet.title, sheet.summary];
    if (Array.isArray(sheet.keywords)) parts.push(cleanList(sheet.keywords).join(' '));
    if (Array.isArray(sheet.keyPoints)) parts.push(cleanList(sheet.keyPoints).join(' '));
    if (Array.isArray(sheet.warnings)) parts.push(cleanList(sheet.warnings).join(' '));
    asArray(sheet.sections).forEach(function (section) {
      if (typeof section === 'string') { parts.push(section); return; }
      if (!section || typeof section !== 'object') return;
      parts.push(section.heading, section.text);
      if (Array.isArray(section.bullets)) parts.push(cleanList(section.bullets).join(' '));
      if (Array.isArray(section.steps)) {
        section.steps.forEach(function (step) {
          if (step && typeof step === 'object') parts.push(step.title, step.text);
          else parts.push(step);
        });
      }
      if (section.callout && typeof section.callout === 'object') {
        parts.push(section.callout.title, section.callout.text);
      }
      if (section.table && typeof section.table === 'object') {
        if (Array.isArray(section.table.head)) parts.push(cleanList(section.table.head).join(' '));
        asArray(section.table.rows).forEach(function (row) {
          if (Array.isArray(row)) parts.push(cleanList(row).join(' '));
          else if (row && typeof row === 'object') parts.push(cleanList(Object.keys(row).map(function (k) { return row[k]; })).join(' '));
        });
      }
    });
    return parts.map(textOf).filter(Boolean).join(' ');
  }

  /** Filtre local : tous les mots de la requête doivent apparaître (accents et
      casse ignorés) ; categoryId vide, 'all' ou absent = toutes catégories. */
  function filterSheets(sheets, query, categoryId) {
    const list = asArray(sheets).filter(function (s) { return s && typeof s === 'object'; });
    const cat = categoryId && categoryId !== 'all' ? String(categoryId) : '';
    const terms = norm(query).split(' ').filter(Boolean);
    return list.filter(function (sheet) {
      if (cat && String(sheet.category) !== cat) return false;
      if (!terms.length) return true;
      const hay = norm(sheetHaystack(sheet));
      for (let i = 0; i < terms.length; i++) {
        if (hay.indexOf(terms[i]) === -1) return false;
      }
      return true;
    });
  }

  /** Regroupe les fiches par catégorie (ordre des catégories conservé, y compris
      les catégories vides) puis ajoute un groupe « Autres fiches » si besoin. */
  function groupByCategory(sheets, categories) {
    const cats = asArray(categories).filter(function (c) { return c && c.id != null; });
    const list = asArray(sheets).filter(function (s) { return s && typeof s === 'object'; });
    const known = new Set();
    const groups = cats.map(function (cat) {
      const id = String(cat.id);
      known.add(id);
      return {
        id: id,
        category: cat,
        title: textOf(cat.title) || id,
        icon: cat.icon || 'book',
        blurb: textOf(cat.blurb),
        sheets: list.filter(function (s) { return String(s.category) === id; })
      };
    });
    const orphans = list.filter(function (s) { return !known.has(String(s.category)); });
    if (orphans.length) {
      groups.push({ id: '', category: null, title: OTHER_TITLE, icon: 'book', blurb: '', sheets: orphans });
    }
    return groups;
  }

  /** Résout le paramètre de route : accueil, fiche, catégorie ou inconnu. */
  function resolveGuideTarget(param, categories, sheets) {
    const raw = param == null ? '' : String(param).trim();
    if (!raw) return { type: 'home' };
    const sheet = asArray(sheets).find(function (s) { return s && String(s.id) === raw; });
    if (sheet) return { type: 'sheet', sheet: sheet };
    const category = asArray(categories).find(function (c) { return c && String(c.id) === raw; });
    if (category) return { type: 'category', category: category };
    return { type: 'unknown', param: raw };
  }

  /** Fiches liées valides (doublons et auto-référence écartés, ordre conservé). */
  function relatedSheets(sheet, sheets) {
    if (!sheet || !Array.isArray(sheet.related)) return [];
    const list = asArray(sheets).filter(function (s) { return s && typeof s === 'object'; });
    const seen = new Set();
    const out = [];
    sheet.related.forEach(function (id) {
      const key = String(id);
      if (key === String(sheet.id) || seen.has(key)) return;
      const found = list.find(function (s) { return String(s.id) === key; });
      if (found) { seen.add(key); out.push(found); }
    });
    return out;
  }

  /** Voisines précédente / suivante dans la même catégorie. */
  function neighbors(sheet, sheets) {
    const empty = { index: -1, total: 0, prev: null, next: null };
    if (!sheet || !Array.isArray(sheets)) return empty;
    const category = String(sheet.category);
    const list = sheets.filter(function (s) { return s && String(s.category) === category; });
    const index = list.findIndex(function (s) { return String(s.id) === String(sheet.id); });
    if (index === -1) return empty;
    return {
      index: index,
      total: list.length,
      prev: index > 0 ? list[index - 1] : null,
      next: index < list.length - 1 ? list[index + 1] : null
    };
  }

  function levelLabel(level) {
    if (level === 'essentiel') return 'Essentiel';
    if (level === 'utile') return 'Utile';
    return '';
  }

  function minutesLabel(minutes) {
    const n = Number(minutes);
    if (!Number.isFinite(n) || n <= 0) return '';
    return (Math.round(n) === n ? n : Math.round(n * 10) / 10) + ' min de lecture';
  }

  function sectionsLabel(sheet) {
    const count = asArray(sheet && sheet.sections).length;
    if (!count) return '';
    return count + (count > 1 ? ' sections' : ' section');
  }

  function pluralize(count, singular, plural) {
    return count + ' ' + (count > 1 ? plural : singular);
  }

  Abri.guidesViewer = {
    sheetHaystack: sheetHaystack,
    filterSheets: filterSheets,
    groupByCategory: groupByCategory,
    resolveGuideTarget: resolveGuideTarget,
    relatedSheets: relatedSheets,
    neighbors: neighbors,
    levelLabel: levelLabel,
    minutesLabel: minutesLabel,
    sectionsLabel: sectionsLabel
  };

  /* ======================================================================
     Rendu (DOM uniquement à l'intérieur de mount et des gestionnaires)
     ====================================================================== */

  function sheetHref(id) {
    return '#/fiches/' + encodeURIComponent(textOf(id));
  }

  function categoryHref(id) {
    return '#/fiches/' + encodeURIComponent(textOf(id));
  }

  function printHeader(h, text) {
    return h('div', { class: 'print-only print-header', text: text });
  }

  function breadcrumb(h, items) {
    const nav = h('nav', { class: 'guides-crumb no-print', 'aria-label': 'Fil d’Ariane' });
    items.forEach(function (item, i) {
      if (i > 0) nav.appendChild(h('span', { class: 'guides-crumb-sep', 'aria-hidden': 'true', text: '›' }));
      if (item.href) nav.appendChild(h('a', { href: item.href, text: textOf(item.label) }));
      else nav.appendChild(h('span', { class: 'guides-crumb-current', 'aria-current': 'page', text: textOf(item.label) }));
    });
    return nav;
  }

  function levelBadge(h, sheet) {
    const label = levelLabel(sheet && sheet.level);
    if (!label) return null;
    const tone = sheet.level === 'essentiel' ? 'essentiel' : 'utile';
    return h('span', { class: 'badge guides-badge guides-badge-' + tone, text: label });
  }

  function categoryBadge(h, icon, category) {
    if (!category) return null;
    return h('a', { class: 'badge guides-badge guides-badge-cat', href: categoryHref(category.id) },
      h('span', { class: 'guides-badge-ico', html: icon(category.icon || 'book', 13) }),
      h('span', { text: textOf(category.title) || textOf(category.id) })
    );
  }

  function keywordTags(h, keywords) {
    const list = cleanList(keywords);
    if (!list.length) return null;
    return h('div', { class: 'guides-keywords', 'aria-label': 'Mots-clés' },
      list.map(function (k) { return h('span', { class: 'guides-keyword', text: k }); })
    );
  }

  function sheetCard(h, icon, sheet, category, extraClass) {
    if (!sheet || typeof sheet !== 'object') return null;
    const badges = [];
    const catBadge = category ? categoryBadge(h, icon, category) : null;
    if (catBadge) badges.push(catBadge);
    const lvl = levelBadge(h, sheet);
    if (lvl) badges.push(lvl);

    const meta = [];
    const mins = minutesLabel(sheet.minutes);
    if (mins) meta.push(mins);
    const secs = sectionsLabel(sheet);
    if (secs) meta.push(secs);

    return h('a', {
      class: 'card card-link guides-card' + (extraClass ? ' ' + extraClass : ''),
      href: sheetHref(sheet.id)
    },
      badges.length ? h('div', { class: 'guides-badges' }, badges) : null,
      h('h3', { text: textOf(sheet.title) || 'Fiche' }),
      sheet.summary ? h('p', { class: 'guides-card-summary', text: textOf(sheet.summary) }) : null,
      meta.length ? h('div', { class: 'guides-card-meta' }, meta.map(function (m) { return h('span', { text: m }); })) : null
    );
  }

  function emptyState(h, title, text, action) {
    return h('div', { class: 'empty-state guides-empty' },
      h('strong', { text: title }),
      text ? h('p', { text: text }) : null,
      action ? (action.href
        ? h('a', { class: 'btn btn-ghost', href: action.href, text: action.label })
        : h('button', { type: 'button', class: 'btn btn-ghost', onClick: action.onClick, text: action.label })) : null
    );
  }

  function mountHome(el) {
    const ui = Abri.ui;
    const h = ui.h;
    const icon = ui.icon;
    const categories = Abri.guides.categories();
    const sheets = Abri.guides.sheets();
    const groups = groupByCategory(sheets, categories);
    const state = { query: '', category: 'all' };

    el.appendChild(printHeader(h, 'Abri — Fiches savoir'));
    el.appendChild(h('section', { class: 'page-head guides-index-head' },
      h('div', { class: 'eyebrow', html: icon('book', 15) + ' Fiches savoir' }),
      h('h1', { text: 'Fiches pratiques, à garder sous la main' }),
      h('p', {
        class: 'lede',
        text: 'Des repères clairs et vérifiés pour l’eau, la nourriture, le feu, l’abri, la santé et les imprévus : de quoi agir sans réseau et sans stress, puis relire ou imprimer au calme.'
      }),
      h('div', { class: 'guides-meta' },
        h('span', { text: pluralize(sheets.length, 'fiche', 'fiches') }),
        h('span', { text: pluralize(categories.length, 'catégorie', 'catégories') })
      )
    ));

    if (!sheets.length) {
      el.appendChild(emptyState(
        h,
        'Les fiches ne sont pas encore disponibles.',
        'Les fiches pratiques d’Abri seront ajoutées prochainement. En attendant, vous pouvez utiliser les outils de calcul et préparer vos réserves.',
        { label: 'Revenir à l’accueil', href: '#/' }
      ));
      return;
    }

    const filterInput = h('input', {
      id: 'guides-filter-input',
      type: 'search',
      placeholder: 'Rechercher : eau, javel, brûlure, radio…',
      autocomplete: 'off',
      spellcheck: 'false'
    });
    const counter = h('p', { class: 'guides-count', role: 'status', 'aria-live': 'polite' });
    const chipButtons = [];

    function setChipState() {
      chipButtons.forEach(function (btn) {
        btn.setAttribute('aria-pressed', String(btn.dataset.cat === state.category));
      });
    }

    function makeChip(id, label) {
      const btn = h('button', {
        type: 'button',
        class: 'chip',
        dataset: { cat: id },
        text: label,
        'aria-pressed': 'false'
      });
      btn.addEventListener('click', function () {
        state.category = id;
        setChipState();
        renderResults();
      });
      chipButtons.push(btn);
      return btn;
    }

    filterInput.addEventListener('input', function () {
      state.query = filterInput.value;
      renderResults();
    });

    const chips = [makeChip('all', 'Toutes')];
    categories.forEach(function (cat) {
      if (cat && cat.id != null) chips.push(makeChip(String(cat.id), textOf(cat.title) || String(cat.id)));
    });
    setChipState();

    const filterBar = h('section', { class: 'card card-subtle guides-filter no-print', 'aria-label': 'Filtrer les fiches' },
      h('div', { class: 'guides-filter-head' },
        h('div', { class: 'field guides-filter-field' },
          h('label', { class: 'label', for: 'guides-filter-input', text: 'Filtrer les fiches' }),
          filterInput
        ),
        counter
      ),
      h('div', { class: 'chips guides-chips', role: 'group', 'aria-label': 'Filtrer par catégorie' }, chips)
    );

    const results = h('div', { class: 'guides-results' });
    el.appendChild(filterBar);
    el.appendChild(results);

    function resetFilters() {
      state.query = '';
      state.category = 'all';
      filterInput.value = '';
      setChipState();
      renderResults();
    }

    function renderResults() {
      ui.clear(results);
      const hasQuery = !!norm(state.query);
      const hasCategory = state.category !== 'all';
      const filtered = filterSheets(sheets, state.query, state.category);

      if (hasQuery || hasCategory) counter.textContent = pluralize(filtered.length, 'fiche', 'fiches') + ' sur ' + sheets.length;
      else counter.textContent = pluralize(sheets.length, 'fiche affichée', 'fiches affichées');

      const views = groups.map(function (group) {
        return { group: group, matches: filterSheets(group.sheets, state.query, null) };
      }).filter(function (view) {
        if (hasCategory && view.group.id !== state.category) return false;
        if (hasQuery || hasCategory) return view.matches.length > 0;
        return true;
      });

      if (!views.length) {
        const selected = hasCategory ? categories.find(function (c) { return String(c.id) === state.category; }) : null;
        if (selected && !hasQuery) {
          results.appendChild(emptyState(
            h,
            'Catégorie vide pour le moment',
            'Aucune fiche n’est encore publiée dans « ' + textOf(selected.title) + ' ». Revenez plus tard ou consultez les autres catégories.',
            { label: 'Voir toutes les fiches', onClick: resetFilters }
          ));
        } else {
          results.appendChild(emptyState(
            h,
            'Aucune fiche trouvée',
            hasQuery
              ? 'Aucune fiche ne correspond à « ' + state.query.trim() + ' ». Essayez un autre mot-clé ou élargissez la catégorie.'
              : 'Aucune fiche à afficher avec ces filtres.',
            { label: 'Réinitialiser les filtres', onClick: resetFilters }
          ));
        }
        return;
      }

      views.forEach(function (view) {
        const group = view.group;
        const list = (hasQuery || hasCategory) ? view.matches : group.sheets;
        const section = h('section', { class: 'section guides-cat-section', 'aria-label': group.title });
        const blurb = group.blurb ? h('p', { class: 'guides-cat-blurb', text: group.blurb }) : null;
        const titleBox = h('div', { class: 'guides-cat-title' },
          h('span', { class: 'guides-cat-icon', 'aria-hidden': 'true', html: icon(group.icon || 'book', 20) }),
          h('div', { class: 'guides-cat-title-text' },
            h('h2', { text: group.title }),
            blurb
          )
        );
        const headChildren = [titleBox];
        if (group.category) {
          headChildren.push(h('a', {
            class: 'btn btn-ghost btn-small guides-cat-link',
            href: categoryHref(group.id),
            text: 'Voir la catégorie'
          }));
        }
        section.appendChild(h('div', { class: 'section-head guides-cat-head' }, headChildren));

        if (!list.length) {
          section.appendChild(h('p', { class: 'guides-cat-empty', text: 'Aucune fiche publiée dans cette catégorie pour le moment.' }));
        } else {
          const grid = h('div', { class: 'grid grid-auto guides-grid' }, list.map(function (sheet) {
            return sheetCard(h, icon, sheet, null);
          }));
          section.appendChild(grid);
        }
        results.appendChild(section);
      });
    }

    renderResults();
  }

  function mountCategory(el, category) {
    const ui = Abri.ui;
    const h = ui.h;
    const icon = ui.icon;
    const allSheets = Abri.guides.sheets();
    const sheets = allSheets.filter(function (s) { return s && String(s.category) === String(category.id); });
    const catTitle = textOf(category.title) || textOf(category.id);

    el.appendChild(printHeader(h, 'Abri — Fiches savoir · ' + catTitle));
    el.appendChild(breadcrumb(h, [
      { label: 'Fiches savoir', href: '#/fiches' },
      { label: catTitle }
    ]));
    el.appendChild(h('section', { class: 'page-head guides-cat-page-head' },
      h('div', { class: 'eyebrow', html: icon(category.icon || 'book', 15) + ' Catégorie' }),
      h('h1', { text: catTitle }),
      category.blurb ? h('p', { class: 'lede', text: textOf(category.blurb) }) : null,
      h('div', { class: 'guides-meta' }, h('span', { text: pluralize(sheets.length, 'fiche', 'fiches') }))
    ));

    if (!sheets.length) {
      el.appendChild(emptyState(
        h,
        'Catégorie vide pour le moment',
        'Aucune fiche n’est encore publiée dans cette catégorie. Elle sera complétée prochainement.',
        { label: 'Retour aux fiches', href: '#/fiches' }
      ));
      return;
    }

    el.appendChild(h('section', { class: 'section guides-cat-list', 'aria-label': 'Fiches de la catégorie' },
      h('div', { class: 'grid grid-auto guides-grid' }, sheets.map(function (sheet) {
        return sheetCard(h, icon, sheet, null);
      }))
    ));
  }

  function renderTable(h, table) {
    if (!table || typeof table !== 'object') return null;
    const head = cleanList(table.head);
    const rows = asArray(table.rows).filter(function (r) { return Array.isArray(r) || (r && typeof r === 'object'); });
    if (!head.length && !rows.length) return null;

    const thead = head.length
      ? h('thead', {}, h('tr', {}, head.map(function (cell) { return h('th', { scope: 'col', text: cell }); })))
      : null;
    const bodyRows = rows.map(function (row) {
      const cells = Array.isArray(row) ? row : Object.keys(row).map(function (k) { return row[k]; });
      const width = Math.max(head.length, cells.length);
      const tds = [];
      for (let i = 0; i < width; i++) tds.push(h('td', { text: textOf(cells[i]) }));
      return h('tr', {}, tds);
    });
    return h('div', { class: 'table-wrap guides-table' }, h('table', {}, thead, h('tbody', {}, bodyRows)));
  }

  function renderSection(h, ui, section) {
    const children = [];
    if (section.heading) children.push(h('h2', { class: 'guides-section-title', text: textOf(section.heading) }));
    if (section.text) children.push(h('p', { class: 'guides-section-text', text: textOf(section.text) }));

    const bullets = cleanList(section.bullets);
    if (bullets.length) {
      children.push(h('ul', { class: 'bullets guides-bullets' }, bullets.map(function (b) {
        return h('li', { text: b });
      })));
    }

    const steps = asArray(section.steps).filter(function (s) { return s != null && s !== ''; });
    if (steps.length) {
      children.push(h('ol', { class: 'steps guides-steps' }, steps.map(function (step) {
        if (typeof step !== 'object') return h('li', { text: textOf(step) });
        return h('li', {},
          step.title ? h('strong', { text: textOf(step.title) }) : null,
          step.text ? h('span', { text: textOf(step.text) }) : null
        );
      })));
    }

    const table = renderTable(h, section.table);
    if (table) children.push(table);

    if (section.callout && typeof section.callout === 'object') {
      const c = section.callout;
      if (c.title || c.text) {
        children.push(ui.callout({
          tone: c.tone,
          title: c.title ? textOf(c.title) : '',
          text: c.text ? textOf(c.text) : ''
        }));
      }
    }

    return h('section', { class: 'guides-section' }, children);
  }

  function pagerLink(h, ui, sheet, direction) {
    const isPrev = direction === 'prev';
    return h('a', {
      class: 'card card-link guides-pager-link ' + (isPrev ? 'is-prev' : 'is-next'),
      href: sheetHref(sheet.id),
      rel: isPrev ? 'prev' : 'next'
    },
      h('span', { class: 'guides-pager-dir' },
        h('span', { class: 'guides-pager-ico', 'aria-hidden': 'true', html: ui.icon(isPrev ? 'arrow-left' : 'arrow-right', 15) }),
        h('span', { text: isPrev ? 'Précédente' : 'Suivante' })
      ),
      h('span', { class: 'guides-pager-title', text: textOf(sheet.title) || 'Fiche' })
    );
  }

  function mountDetail(el, sheet) {
    const ui = Abri.ui;
    const h = ui.h;
    const icon = ui.icon;
    const allSheets = Abri.guides.sheets();
    const categories = Abri.guides.categories();
    const category = categories.find(function (c) { return c && String(c.id) === String(sheet.category); }) || null;
    const catTitle = category ? (textOf(category.title) || textOf(category.id)) : '';
    const title = textOf(sheet.title) || 'Fiche';

    el.appendChild(printHeader(h, 'Abri — Fiches savoir' + (catTitle ? ' · ' + catTitle : '') + ' · ' + title));

    const crumbs = [{ label: 'Fiches savoir', href: '#/fiches' }];
    if (category) crumbs.push({ label: catTitle, href: categoryHref(category.id) });
    crumbs.push({ label: title });
    el.appendChild(breadcrumb(h, crumbs));

    const article = h('article', { class: 'guides-sheet' });

    const badges = [];
    const catBadge = categoryBadge(h, icon, category);
    if (catBadge) badges.push(catBadge);
    const lvl = levelBadge(h, sheet);
    if (lvl) badges.push(lvl);

    const meta = [];
    const mins = minutesLabel(sheet.minutes);
    if (mins) meta.push(mins);
    const secs = sectionsLabel(sheet);
    if (secs) meta.push(secs);

    article.appendChild(h('header', { class: 'page-head guides-sheet-head' },
      badges.length ? h('div', { class: 'guides-badges' }, badges) : null,
      h('h1', { text: title }),
      sheet.summary ? h('p', { class: 'lede', text: textOf(sheet.summary) }) : null,
      meta.length ? h('div', { class: 'guides-meta' }, meta.map(function (m) { return h('span', { text: m }); })) : null,
      keywordTags(h, sheet.keywords)
    ));

    const actions = h('div', { class: 'btn-row guides-actions no-print' },
      h('button', {
        type: 'button',
        class: 'btn btn-primary',
        onClick: function () { if (typeof root.print === 'function') root.print(); }
      },
        h('span', { class: 'guides-btn-ico', 'aria-hidden': 'true', html: icon('print', 18) }),
        h('span', { text: 'Imprimer la fiche' })
      )
    );
    if (category) {
      actions.appendChild(h('a', {
        class: 'btn btn-ghost',
        href: categoryHref(category.id)
      },
        h('span', { class: 'guides-btn-ico', 'aria-hidden': 'true', html: icon('arrow-left', 16) }),
        h('span', { text: 'Retour à la catégorie' })
      ));
    }
    article.appendChild(actions);

    const keyPoints = cleanList(sheet.keyPoints);
    if (keyPoints.length) {
      article.appendChild(h('section', { class: 'card guides-keypoints', 'aria-labelledby': 'guides-keypoints-title' },
        h('h2', { id: 'guides-keypoints-title', class: 'guides-box-title', text: 'L’essentiel à retenir' }),
        h('ul', { class: 'guides-keypoints-list' }, keyPoints.map(function (point) {
          return h('li', {},
            h('span', { class: 'guides-check', 'aria-hidden': 'true', html: icon('check', 14) }),
            h('span', { text: point })
          );
        }))
      ));
    }

    const sections = asArray(sheet.sections).filter(function (s) { return s && typeof s === 'object'; });
    if (sections.length) {
      article.appendChild(h('div', { class: 'guides-sections' }, sections.map(function (section) {
        return renderSection(h, ui, section);
      })));
    }

    const warnings = cleanList(sheet.warnings);
    if (warnings.length) {
      article.appendChild(h('section', { class: 'guides-warnings', 'aria-labelledby': 'guides-warnings-title' },
        h('h2', { id: 'guides-warnings-title', class: 'guides-block-title guides-warnings-title' },
          h('span', { class: 'guides-block-ico', 'aria-hidden': 'true', html: icon('alert', 20) }),
          h('span', { text: 'Avertissements' })
        ),
        h('div', { class: 'callout callout-danger' },
          h('span', { class: 'callout-icon', 'aria-hidden': 'true', html: icon('alert', 19) }),
          h('div', { class: 'callout-body' },
            h('ul', { class: 'guides-warnings-list' }, warnings.map(function (w) {
              return h('li', { text: w });
            }))
          )
        )
      ));
    }

    const sources = cleanList(sheet.sources);
    if (sources.length) {
      article.appendChild(h('section', { class: 'guides-sources', 'aria-labelledby': 'guides-sources-title' },
        h('h2', { id: 'guides-sources-title', class: 'guides-block-title', text: 'Sources et références' }),
        h('ul', { class: 'guides-sources-list' }, sources.map(function (s) {
          return h('li', { text: s });
        }))
      ));
    }

    const related = relatedSheets(sheet, allSheets);
    if (related.length) {
      article.appendChild(h('section', { class: 'guides-related', 'aria-labelledby': 'guides-related-title' },
        h('h2', { id: 'guides-related-title', class: 'guides-block-title', text: 'Fiches liées' }),
        h('div', { class: 'grid grid-auto guides-related-grid' }, related.map(function (other) {
          const otherCat = categories.find(function (c) { return c && String(c.id) === String(other.category); }) || null;
          return sheetCard(h, icon, other, otherCat, 'guides-related-card');
        }))
      ));
    }

    const nav = neighbors(sheet, allSheets);
    if (nav.prev || nav.next) {
      const pager = h('nav', { class: 'guides-pager no-print', 'aria-label': 'Autres fiches de la catégorie' });
      if (nav.prev) pager.appendChild(pagerLink(h, ui, nav.prev, 'prev'));
      if (nav.next) pager.appendChild(pagerLink(h, ui, nav.next, 'next'));
      article.appendChild(pager);
    }

    el.appendChild(article);
  }

  function mountUnknown(el, param) {
    const ui = Abri.ui;
    const h = ui.h;
    const icon = ui.icon;
    el.appendChild(printHeader(h, 'Abri — Fiches savoir'));
    el.appendChild(breadcrumb(h, [
      { label: 'Fiches savoir', href: '#/fiches' },
      { label: 'Fiche introuvable' }
    ]));
    el.appendChild(h('section', { class: 'page-head guides-missing' },
      h('div', { class: 'eyebrow', html: icon('alert', 15) + ' Fiche introuvable' }),
      h('h1', { text: 'Cette fiche n’est pas disponible.' }),
      h('p', {
        class: 'lede',
        text: 'La fiche demandée' + (param ? ' (« ' + param + ' »)' : '') + ' n’existe pas ou n’a pas encore été ajoutée à Abri. Vérifiez le lien ou revenez à la liste des fiches.'
      }),
      h('div', { class: 'btn-row mt-2' },
        h('a', { class: 'btn btn-primary', href: '#/fiches' },
          h('span', { class: 'guides-btn-ico', 'aria-hidden': 'true', html: icon('arrow-left', 16) }),
          h('span', { text: 'Revenir aux fiches' })
        )
      )
    ));
  }

  function mount(el, ctx) {
    if (!el) return;
    const param = ctx && ctx.param ? ctx.param : '';
    const target = resolveGuideTarget(param, Abri.guides.categories(), Abri.guides.sheets());
    if (target.type === 'sheet') mountDetail(el, target.sheet);
    else if (target.type === 'category') mountCategory(el, target.category);
    else if (target.type === 'home') mountHome(el);
    else mountUnknown(el, target.param);
    return function () { /* aucun écouteur global ni minuteur à libérer */ };
  }

  Abri.views.register({
    id: 'fiches',
    label: 'Fiches savoir',
    icon: 'book',
    group: 'decouvrir',
    order: 10,
    description: 'Fiches pratiques : eau, nourriture, feu, abri, santé, catastrophes',
    keywords: ['guide', 'fiches', 'savoir'],
    mount: mount
  });


})(typeof globalThis !== 'undefined' ? globalThis : this);

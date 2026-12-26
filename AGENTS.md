# Abri — guide de développement (AGENTS.md)

**Abri** est une application web locale, en français, qui doit fonctionner **sans internet** :
fiches pratiques de survie et outils de calcul pour quand le réseau, l'électricité ou l'eau
courante manquent. Tout est statique, sans dépendance, sans build, sans requête externe.

> À lire en entier avant de coder. Ce fichier est le contrat commun à tous les volets.

---

## 1. Règles d'or

1. **Zéro dépendance, zéro réseau à l'exécution.** Pas de CDN, pas de police externe, pas de
   `fetch` vers l'extérieur, pas de npm install. Uniquement HTML, CSS et JavaScript natifs.
2. **Pas de build.** Scripts classiques (pas de modules ES dans le navigateur), chargés en
   `<script defer>` dans l'ordre défini par `index.html`.
3. **Aucun accès au DOM au chargement d'un script.** Les scripts sont chargés dans un contexte
   Node sans DOM par `scripts/check.mjs` : au niveau supérieur, on ne fait qu'enregistrer des
   vues, des fiches, des entrées de recherche et définir des fonctions. Le DOM ne s'utilise que
   dans `mount(el, ctx)` et les gestionnaires d'événements.
4. **Respecter la propriété des fichiers** (§ 3). Ne modifiez que les fichiers de votre volet.
   Les fichiers partagés (`index.html`, `js/core.js`, `js/ui.js`, `js/app.js`, `js/home.js`,
   `css/base.css`, `css/tokens.css`, `css/print.css`, `scripts/*`, `sw.js`, `package.json`,
   `README.md`, `AGENTS.md`, `assets/*`) sont interdits à la modification.
5. **Ne pas lancer `npm run build:sw` ni modifier `sw.js`** : l'orchestrateur régénère le
   service worker à l'intégration finale. Sans cela, `node scripts/check.mjs` signale un
   avertissement « sw.js n'est pas à jour » : c'est normal et sans gravité pendant le travail.
6. **Ne pas créer de vue ni de fichier pour un autre volet.** Pendant le travail en parallèle,
   `node scripts/check.mjs` liste des vues manquantes (fiches, eau, etc.) : ce sont des
   avertissements attendus, pas des erreurs à corriger. N'utilisez jamais `--final`.
7. **Travaillez dans votre worktree**, commitez sur votre branche de tâche. Ne fusionnez rien,
   ne poussez rien.
8. **Sécurité et exactitude du contenu** : voir § 7. C'est critique pour une application de
   survie.

---

## 2. Commandes

```bash
npm test                                  # tous les tests (node --test)
node --test tests/mon-volet.test.mjs      # vos tests seulement
node scripts/check.mjs                    # vérif d'intégration intermédiaire (avertissements OK)
npm run serve                             # serveur local http://127.0.0.1:8080 (bloquant : ne pas lancer en tâche de fond dans un shell)
node scripts/build-sw.mjs                 # RÉSERVÉ à l'orchestrateur
```

- Pour un test HTTP ponctuel, importez `startServer` depuis `scripts/serve.mjs`, faites vos
  requêtes, puis `await s.close()` (le processus doit se terminer).
- `npm run serve` sert le dossier en `http://127.0.0.1:8080/` ; le service worker s'installe et
  l'application fonctionne ensuite même serveur arrêté. Ouvrir `index.html` en `file://`
  fonctionne aussi (sans service worker).
- Vérification finale (orchestrateur uniquement) : `npm run check:final`.
- Format des tests : `node:test` + `node:assert/strict`, fichiers `tests/<volet>.test.mjs`.
  Les modules de logique pure sont en CommonJS et s'importent ainsi :
  ```js
  import { createRequire } from 'node:module';
  const require = createRequire(import.meta.url);
  const calc = require('../features/eau/eau-calc.js');
  ```

---

## 3. Propriété des fichiers par volet

| Volet | Fichiers à modifier (et seulement ceux-là) | Tests à créer |
|---|---|---|
| **Fiches — éléments vitaux** (contenu) | `features/guides/data-vital.js` | `tests/guides-vital.test.mjs` |
| **Fiches — catastrophes & société** (contenu) | `features/guides/data-contexte.js` | `tests/guides-contexte.test.mjs` |
| **Visionneuse de fiches** | `features/guides/guides.js`, `features/guides/guides.css` | `tests/guides-viewer.test.mjs` |
| **Outil Eau** | `features/eau/eau-calc.js`, `features/eau/eau.js`, `features/eau/eau.css` | `tests/eau.test.mjs` |
| **Outil Rations** | `features/rations/rations-calc.js`, `features/rations/rations.js`, `features/rations/rations.css` | `tests/rations.test.mjs` |
| **Outil Énergie** | `features/energie/energie-calc.js`, `features/energie/energie.js`, `features/energie/energie.css` | `tests/energie.test.mjs` |
| **Urgences** | `features/urgences/urgences.js`, `features/urgences/urgences.css` | `tests/urgences.test.mjs` |
| **Plan familial** | `features/plan/plan.js`, `features/plan/plan.css` | `tests/plan.test.mjs` |
| **Réserve (inventaire)** | `features/stock/stock-calc.js`, `features/stock/stock.js`, `features/stock/stock.css` | `tests/stock.test.mjs` |
| **Radio & signaux** | `features/radio/morse.js`, `features/radio/radio.js`, `features/radio/radio.css` | `tests/radio.test.mjs` |
| **Réglages & données** | `features/reglages/reglages.js`, `features/reglages/reglages.css` | `tests/reglages.test.mjs` |

Tous ces fichiers sont **déjà référencés** dans `index.html` (CSS dans `<head>`, JS en `defer`
avant `js/home.js` et `js/app.js`). N'ajoutez pas de nouveau fichier JS/CSS : il ne serait pas
chargé. Regroupez votre code dans les fichiers listés (ils peuvent être étoffés).

---

## 4. Contrat JavaScript

### 4.1 Forme des fichiers

Script classique en IIFE, mode strict :

```js
(function (root) {
  'use strict';
  const Abri = root.Abri;
  if (!Abri) return;
  // ... enregistrement et fonctions ...
})(typeof globalThis !== 'undefined' ? globalThis : this);
```

Modules de logique pure (`*-calc.js`, `morse.js`) : UMD exportable sous Node **et** exposé sur
`Abri`, sans aucune dépendance au DOM :

```js
(function (root) {
  'use strict';
  const api = { /* fonctions pures */ };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.Abri) root.Abri.eauCalc = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
```

L'ordre de chargement est : `js/core.js`, `js/ui.js`, puis tous les fichiers `features/*`
(les `*-calc.js`/`morse.js` avant leur vue), puis `js/home.js`, puis `js/app.js`.
Dans un test, `require()` du module de calcul suffit (pas besoin de `core.js`).

### 4.2 Vues — `Abri.views.register(view)`

```js
Abri.views.register({
  id: 'eau',                    // identifiant unique = route #/eau
  label: 'Eau',                 // libellé dans la navigation
  icon: 'drop',                 // nom d'icône (liste ci-dessous)
  group: 'outils',              // 'decouvrir' | 'outils' | 'organisation' | 'app'
  order: 30,                    // ordre dans le groupe
  description: 'Purifier l’eau et calculer les besoins du foyer', // 1 phrase, affichée sur l'accueil
  keywords: ['javel', 'eau de boisson'], // optionnel, pour la recherche
  mount(el, ctx) {
    // Construire l'interface dans el (conteneur vide). Retourner éventuellement une fonction de nettoyage.
    // ctx = { param, parts, route, navigate(hash), refresh() }
    //   #/eau            -> ctx.param === ''
    //   #/fiches/xyz     -> ctx.param === 'xyz' (vue fiches)
  }
});
```

La vue est automatiquement ajoutée à la navigation, à l'accueil et à la recherche globale.
Toute navigation interne se fait par lien `href="#/<id>"` ou `ctx.navigate('#/<id>')`.

### 4.3 `Abri.ui`

| Fonction | Rôle |
|---|---|
| `h(tag, attrs, ...children)` | Crée un élément DOM. `attrs` : `class`, `text` (textContent), `html` (innerHTML), `dataset`, `style` (objet), `onClick`/`onInput`/… (écouteurs), tout autre attribut. Les enfants peuvent être chaînes, nœuds, tableaux, `null`. |
| `icon(name, size?)` | Renvoie le HTML SVG d'une icône (chaîne). |
| `iconEl(name, size?)` | Renvoie un nœud SVG. |
| `callout({ tone, title, text, html })` | Encart. `tone` : `'info'` (défaut), `'warn'`, `'danger'`, `'ok'`. |
| `toast(message, { duration? })` | Notification éphémère en bas de l'écran. |
| `download(filename, content, mime?)` | Télécharge un fichier généré localement (Blob). |
| `clear(el)` | Vide un élément. |
| `escapeHtml(str)` | Échappe `& < > " '`. À utiliser pour toute chaîne dynamique passée à `html` ; préférer `text` ou `h()`. |

Icônes disponibles : `dot, home, book, alert, drop, leaf, bolt, heart, users, box, radio,
settings, search, sun, moon, menu, close, print, arrow-left, arrow-right, download, upload,
check, plus, trash, info, clock, flame, compass, shield, play, pause, stop, bell, phone,
map-pin, calendar, edit, rotate, list, wifi-off, flag`.

### 4.4 `Abri.util`

`normalize(s)` (minuscules, sans accents), `clamp(n, min, max)`, `roundTo(n, step)`,
`debounce(fn, ms)`, `formatNumber(n, digits)` (format fr), `formatDate('AAAA-MM-JJ')` →
« 26 déc. 2026 » (ou `''` si invalide), `todayISO()`, `addDays(iso, n)`, `uid(prefix)`,
`escapeHtml(s)`.

### 4.5 Stockage local — `Abri.store`

Toutes les données utilisateur passent par `Abri.store` (localStorage, préfixe `abri:` ajouté
automatiquement ; repli mémoire si indisponible). Les valeurs sont sérialisées en JSON.

```js
Abri.store.get('eau.last', null);   // valeur ou fallback
Abri.store.set('eau.last', { ... }); // persiste et émet 'abri:store' { key: 'eau.last' }
Abri.store.remove('eau.last');
Abri.store.exportAll();             // { app:'abri', version, exportedAt, data:{...} }
Abri.store.importAll(sauvegarde);   // remplace tout ; lève une Error si invalide
```

Clés réservées par volet (ne pas empiéter sur celles des autres) :
`settings.theme` (noyau) · `eau.*` · `rations.*` · `energie.*` · `urgences.*` · `plan.*` ·
`stock.*` · `radio.*` · `reglages.*` (aucune clé propre nécessaire).
Les export/import/effacement globaux sont déjà gérés par la vue Réglages.

### 4.6 Bus d'événements — `Abri.bus`

`Abri.bus.on(evt, fn)` renvoie une fonction de désabonnement ; `Abri.bus.off(evt, fn)`;
`Abri.bus.emit(evt, detail)`. Événements émis par le noyau : `abri:store` `{ key }`,
`abri:theme` `{ preference, effective }`, `abri:pwa` `(status)`, `abri:online` `{ online }`,
`abri:route` `{ view, param }`. Retournez toujours la fonction de désabonnement depuis
`mount` si vous vous abonnez (`return () => { ... };`).

### 4.7 Thème, PWA, application

```js
Abri.theme.preference();            // 'dark' | 'light' | 'auto'
Abri.theme.current();               // 'dark' | 'light' effectif
Abri.theme.set('light');            // persiste + applique + émet abri:theme
Abri.theme.toggle();

Abri.pwa.status();                  // { protocol, file, swSupported, registered, ready, controlled, canInstall, online, version }
Abri.pwa.promptInstall();           // 'accepted' | 'dismissed' | 'unavailable'
Abri.pwa.update();                  // 'checked' | 'unsupported' | 'error'

Abri.app.navigate('#/eau');         // navigation
Abri.app.current();                 // vue courante ou null
Abri.app.refresh();                 // remonte la vue courante
```

### 4.8 Recherche — `Abri.search`

Les vues et les fiches y sont ajoutées automatiquement. Pour indexer un contenu propre à un
outil (ex. « Purifier l'eau à la javel » → `#/eau`), appelez au niveau supérieur :

```js
Abri.search.add({
  id: 'eau:javel',          // unique, préfixé par votre volet
  title: 'Désinfecter à l’eau de Javel',
  subtitle: 'Doses et temps de contact',
  section: 'Outil',         // étiquette courte affichée dans les résultats
  text: 'javel chlore dilution eau potable …',
  keywords: ['javel', 'désinfection'],
  route: '#/eau'
});
```

### 4.9 Fiches — `Abri.guides`

Les fiches sont enregistrées par les fichiers de données (volets contenu) et affichées par la
visionneuse (volet `guides.js`). **Contrat de données** :

```js
Abri.guides.registerCategory({
  id: 'eau',                 // kebab-case, unique
  title: 'Eau',
  icon: 'drop',              // icône de la liste § 4.3
  blurb: 'Trouver, stocker et rendre l’eau potable.', // 1 phrase
  order: 10
});

Abri.guides.registerSheet({
  id: 'purifier-eau',        // kebab-case unique (tous fichiers confondus)
  category: 'eau',           // doit exister
  title: 'Purifier l’eau',
  summary: 'Une à deux phrases : ce que la fiche permet de faire.',
  level: 'essentiel',        // 'essentiel' | 'utile'
  minutes: 3,                // entier > 0, durée de lecture estimée
  keywords: ['bouillir', 'javel', 'filtre'],
  keyPoints: [               // 3 à 5 points clés, phrases complètes
    'Faire bouillir 1 minute à gros bouillons suffit à rendre l’eau saine.',
    'Au-dessus de 2 000 m d’altitude, poursuivre 3 minutes.',
    'L’eau de Javel ne s’utilise que si l’étiquette indique une concentration en chlore actif.'
  ],
  sections: [                // au moins 1 section, chacune non vide
    {
      heading: 'Faire bouillir',
      text: 'Facultatif : paragraphe d’introduction.',
      steps: [               // facultatif — étapes numérotées
        { title: 'Filtrer', text: 'Retirer les particules visibles.' },
        { title: 'Porter à ébullition', text: '…' }
      ],
      bullets: ['…'],        // facultatif — liste à puces
      callout: { tone: 'warn', title: 'Attention', text: '…' }, // facultatif
      table: { head: ['Méthode', 'Efficacité'], rows: [['Ébullition', 'Très élevée']] } // facultatif
    }
  ],
  warnings: ['…'],           // au moins 1 avertissement de sécurité ou limite
  sources: ['Organisme — Titre de la référence (année)'], // au moins 1, sans URL inventée
  related: ['conservation-eau'] // ids d'autres fiches, qui doivent exister
});
```

- Une même fiche ne peut être enregistrée qu'une fois ; un id en double est ignoré (et signalé).
- `related` ne cite que des ids existants (vérifiés par `scripts/check.mjs`).
- La visionneuse affiche tous ces champs ; `level`, `minutes`, `keywords`, `table`, `callout`,
  `steps`, `bullets`, `sources`, `related` sont exploités et tolérants aux absences.

---

## 5. Design system & conventions CSS

Réutilisez les classes de `css/base.css` (ne les redéfinissez pas) et mettez vos styles propres
dans votre fichier CSS, avec des classes préfixées par votre volet (`.eau-…`, `.guides-…`).
**Couleurs uniquement via les variables CSS** (`var(--bg)`, `var(--surface)`, `var(--surface-2)`,
`var(--surface-3)`, `var(--line)`, `var(--line-strong)`, `var(--text)`, `var(--text-soft)`,
`var(--muted)`, `var(--accent)`, `var(--accent-soft)`, `var(--accent-line)`, `var(--ok)`,
`var(--danger)`, `var(--info)`, `var(--warn)`, et leurs variantes `-soft`) pour que les thèmes
sombre **et** clair restent lisibles. Aucune couleur en dur, sauf rgba noir/blanc translucide.

Classes utilitaires disponibles (voir `css/base.css`) :

- Mise en page : `.page-head`, `.eyebrow`, `.lede`, `.section`, `.section-head`, `.card`,
  `.card-subtle`, `.card-title`, `.card-icon`, `.grid`, `.grid-2`, `.grid-3`, `.grid-auto`,
  `.grid-side`, `.flex`, `.flex-wrap`, `.items-center`, `.justify-between`, `.gap-1/.gap-2`,
  `.mt-1/.mt-2/.mt-3`, `.mb-1/.mb-2`, `.muted`, `.soft`, `.small`, `.mono`, `.nowrap`,
  `.center`.
- Boutons : `.btn`, `.btn-primary`, `.btn-ghost`, `.btn-danger`, `.btn-small`, `.btn-block`,
  `.btn-icon`, `.icon-btn`, `.btn-row`.
- Formulaires : `.field`, `.field-row`, `.field-hint`, `.form-grid`, `.input-group` (+ `.unit`),
  `.check` (label avec case à cocher), `.label`. Les `input`, `select`, `textarea` sont déjà stylés.
- Affichage : `.badge` + `.badge-ok/.badge-warn/.badge-danger/.badge-info`, `.chips` + `.chip`
  (`aria-pressed="true"` pour l'état actif), `.callout` + `.callout-info/.callout-warn/.callout-danger/.callout-ok`,
  `.bullets`, `.steps` (ol), `.table-wrap` (wrapper de table), `.progress` (`> span` avec
  `style.width`), `.stat` (`.stat-value`, `.stat-label`), `.empty-state`, `.divider`.
- Utilitaires : `.no-print` (masqué à l'impression), `.print-only` (visible seulement à
  l'impression), `.sr-only`, `.is-active`.
- Impression : `window.print()` imprime la vue courante ; la barre, la navigation, les boutons
  et `.no-print` sont masqués. Ajoutez `no-print` sur les contrôles interactifs et fournissez
  un en-tête `.print-only` si utile (ex. « Abri — Plan familial »).

Exigences : mobile d'abord (testez à 390 px de large), zones tactiles ≥ 40 px, contrastes
soignés, focus visibles (ne supprimez pas `:focus-visible`), `aria-label` sur les boutons
icônes, messages d'erreur en texte (pas seulement couleur), `prefers-reduced-motion` respecté
(déjà géré globalement). Le rendu doit être soigné et cohérent avec l'accueil : sobre, éditorial,
chaleureux (serif pour les titres via `var(--font-serif)`, sans-serif pour le texte).

---

## 6. Spécifications par volet

### 6.1 Fiches — éléments vitaux (`features/guides/data-vital.js`)

- **Catégories à créer** (ids imposés, ordre) :
  1. `eau` — Eau (icône `drop`, ordre 10)
  2. `nourriture` — Nourriture (icône `leaf`, ordre 20)
  3. `feu` — Feu & énergie (icône `flame`, ordre 30)
  4. `abri` — Abri & chaleur (icône `home`, ordre 40)
  5. `hygiene` — Hygiène & santé (icône `heart`, ordre 50)
- **Fiches attendues (≈ 14, ids imposés)** — contenu détaillé, pratique, vérifié :
  - `eau` : `purifier-eau` (ébullition, javel, filtres, UV, distillation ; tableau d'efficacité),
    `stocker-eau` (contenants, propreté, durée, rotation, lumière), `trouver-eau` (sources,
    rosée, pluie, neige, eau de pluie, eau non potable à ne jamais boire telle quelle).
  - `nourriture` : `conserver-aliments` (sans frigo : fermentation, séchage, salaison,
    stérilisation ; chaîne du froid), `reserves-alimentaires` (quantités, rotation, 72 h →
    plusieurs semaines), `cuisiner-sans-energie` (réchaud, sécurité monoxyde, cuisson bois).
  - `feu` : `faire-du-feu` (allumage, amadou, sécurité, fumée), `economiser-energie`
    (sobriété, éclairage, batterie, priorités).
  - `abri` : `se-proteger-du-froid` (hypothermie, couvertures, isolation, chauffage d'appoint
    interdit en intérieur), `se-rafraichir` (chaleur, hydratation, pièce de survie),
    `abri-urgence` (plan familial, confinement, evacuation).
  - `hygiene` : `hygiene-sans-eau-courante` (lavage des mains, toilettes sèches, déchets),
    `trousse-de-secours` (contenu, médicaments, ordonnances, conservation),
    `sante-mentale-entraide` (stress, sommeil, enfants, voisins, quand consulter).
- Ces fiches **ne remplacent pas** les protocoles d'urgence : pour les gestes qui sauvent,
  renvoyez vers `related` la fiche `premiers-gestes` (créée par le volet 6.2) et le lien
  `#/urgences` dans le texte. Ne traitez pas les gestes de réanimation dans ces fiches.
- Longueur : chaque fiche = 2 à 5 sections, 4 à 8 minutes de lecture, 3 à 5 points clés,
  au moins 1 avertissement, 1 à 3 sources. Vouvoiement, phrases courtes, étapes concrètes.
- Sources : organismes reconnus (Santé publique France, Croix-Rouge française, Sécurité civile,
  OMS, ANSM, ADEME, INRS, ministère de la Santé, ministère de l'Intérieur, Agences de l'eau,
  INRAE, ANSES…), libellé sans URL inventée.

### 6.2 Fiches — catastrophes & société (`features/guides/data-contexte.js`)

- **Catégories à créer** :
  1. `catastrophes` — Catastrophes (icône `alert`, ordre 60)
  2. `communication` — Communication & signaux (icône `radio`, ordre 70)
  3. `societe` — Vie quotidienne sans réseau (icône `users`, ordre 80)
- **Fiches attendues (≈ 10, ids imposés)** :
  - `premiers-gestes` — Premiers gestes d'urgence (alerter, protéger, examiner, transmettre ;
    renvoie vers `#/urgences` pour les protocoles détaillés ; numéros d'urgence variables selon
    les pays).
  - `seisme`, `inondation`, `tempete-vent`, `incendie` (évacuation, fumées, extincteur),
    `risque-nucleaire` (confinement, iode : uniquement sur instruction des autorités),
    `grand-froid-canicule`.
  - `communication-sans-reseau` (radio, PMR, CB, points de rassemblement, messages courts),
    `eau-du-robinet-non-potable` (consignes préfectorales, ne pas boire, usages tolérés),
    `papiers-argent-et-entraide` (copies de documents, mode dégradé, entraide de quartier,
    sécurité des personnes vulnérables).
- Même exigence de qualité : vouvoiement, 2 à 5 sections, 3 à 5 points clés, ≥ 1 avertissement,
  1 à 3 sources fiables, `related` vers les fiches existantes (`purifier-eau`,
  `trousse-de-secours`, `trousse-de-secours`… vérifiez les ids du § 6.1).

### 6.3 Visionneuse de fiches (`features/guides/guides.js`, `guides.css`)

- Vue : `{ id: 'fiches', label: 'Fiches savoir', icon: 'book', group: 'decouvrir', order: 10, description: 'Fiches pratiques : eau, nourriture, feu, abri, santé, catastrophes', keywords: ['guide','fiches','savoir'] }`.
- Routes : `#/fiches` (accueil des fiches), `#/fiches/<id-fiche>` (détail), `#/fiches/<id-categorie>` (liste de la catégorie).
- Accueil des fiches : en-tête (titre, lede, compteur de fiches), rappel de la recherche globale
  (`/` ou bouton « Rechercher une fiche » qui ouvre la recherche ? vous ne pouvez pas ouvrir
  l'overlay du noyau : affichez plutôt un champ de filtre local), champs de filtre locaux
  (texte + puces de catégories), sections par catégorie avec cartes de fiches (titre, résumé,
  badges `essentiel`/`utile`, `minutes` min, nombre de sections).
- Détail : fil d'Ariane retour à la catégorie / aux fiches, badge catégorie, titre, résumé,
  points clés en évidence, sections (texte, listes, étapes numérotées, tableaux, callouts),
  avertissements (encadré danger), sources, fiches liées (liens vers `#/fiches/<id>` ; masquer
  les ids inconnus), bouton Imprimer (`window.print()`), boutons précédent/suivant dans la
  catégorie. En-tête `.print-only` discret pour l'impression.
- Gérer proprement : aucune fiche (message d'attente), id inconnu (message + retour), catégorie
  vide. Échapper toute donnée via `text`/`h()` (les données sont locales mais restez rigoureux).
- Accessibilité : titres hiérarchisés, `aria-label` sur les boutons d'icônes, lien « retour »,
  filtres avec `aria-pressed`.
- Styles dans `guides.css` (préfixe `.guides-`), responsive, thèmes clair/sombre via variables.
- Tests `tests/guides-viewer.test.mjs` : le fichier doit s'exécuter sans DOM (vérifier qu'il
  n'explose pas dans un contexte sans `document` et que les fonctions pures exportées, si vous
  en exposez, sont correctes). Vous pouvez tester `Abri.guides` via `core.js` + chargement des
  données, et une fonction pure de filtrage/recherche locale si vous la factorisez.

### 6.4 Outil Eau (`features/eau/eau-calc.js`, `eau.js`, `eau.css`)

- Vue : `{ id: 'eau', label: 'Eau', icon: 'drop', group: 'outils', order: 30, description: 'Purifier l’eau et calculer les besoins du foyer', keywords: ['javel','ébullition','potable','stockage'] }`.
- Une seule vue avec des onglets/segments internes (boutons accessibles `aria-pressed` ou
  `role="tablist"`) ou des cartes successives. Mémorisez les derniers champs saisis
  (`Abri.store` clé `eau.inputs`).
- **Purifier l'eau** :
  - Ébullition : altitude (m) → consigne officielle (1 min à gros bouillons ; au-dessus de
    2 000 m, 3 min) + rappel de refroidir couvert.
  - Eau de Javel : volume d'eau (litres), clarté (claire / trouble ou filtrée), concentration en
    chlore actif de la javel (%, lue sur l'étiquette ; proposer 2,6 % et 9,6 % en exemples si
    vous voulez, mais l'utilisateur doit saisir le % de son flacon). Calculez le volume de Javel
    (mL, et équivalent en gouttes avec une note sur la variabilité des compte-gouttes) et le
    temps de contact. **Reposez-vous sur des recommandations officielles** (Santé publique
    France / Croix-Rouge / CDC) : recherchez la règle exacte, citez la source et la date dans
    l'outil et dans le code. Affichez les avertissements : javel non parfumée sans additif,
    jamais sur eau trouble non filtrée, produits jamais mélangés, eau à l'odeur de chlore,
    délai de conservation, ne remplace pas un avis sanitaire.
  - Rappels : filtres, UV, distillation (efficacité et limites), avec renvoi vers la fiche
    `#/fiches/purifier-eau`.
- **Besoins du foyer** : adultes, enfants, jours (et éventuellement animaux : 0,5 à 2 L/j selon
  taille — affichez une fourchette), scénario « minimum vital » (3 L/personne/jour : boisson +
  hygiène de base) ou « confort » (5 L/personne/jour) → litres par jour, litres totaux,
  équivalents en packs de 1,5 L, bidons de 5 L, jerricans de 10/20 L. Expliquez les hypothèses.
- `eau-calc.js` : fonctions pures exportées, testées (`doseJavel`, `besoinsEau`, consigne
  ébullition, arrondis). Tests `tests/eau.test.mjs` couvrent les cas normaux, limites, entrées
  invalides.
- L'outil doit être lisible et imprimable (résultats en `.card`, boutons `no-print`).

### 6.5 Outil Rations (`features/rations/rations-calc.js`, `rations.js`, `rations.css`)

- Vue : `{ id: 'rations', label: 'Rations & réserves', icon: 'leaf', group: 'outils', order: 40, description: 'Estimer les calories et les quantités à stocker', keywords: ['manger','calories','conserves','stock'] }`.
- Calculateur : adultes, enfants, jours, niveau d'activité (repos 1 800 / normale 2 000–2 200 /
  effort 2 500–3 000 kcal — présentez des valeurs simples et expliquez), et % d'ajustement
  éventuel. Sorties : kcal/personne/jour (selon âge enfant : 1 200–1 800 par tranche, documenté),
  kcal totales, masse de denrées sèches indicative (≈ 3 500 kcal/kg), nombre de repas
  (3/jour), et répartition indicative en familles (féculents, légumes secs/conserves, matières
  grasses, protéines, sucres/lait) en kg ou unités — présentée comme **repère**, pas comme
  prescription nutritionnelle. Expliquez clairement les hypothèses et limites.
- Bloc « panier de base 7 jours pour 1 adulte » : liste lisible et imprimable de denrées
  courantes avec quantités indicatives (riz/pâtes, légumes secs, conserves, huile, sucre, lait,
  sel, etc.), cohérente avec vos calculs de kcal (ordre de grandeur).
- Conseils de stockage : rotation, dates, lieux frais et secs, protection contre rongeurs,
  eau à part (renvoi `#/eau`), réserves 72 h / 2 semaines / 3 mois.
- Mémorisez les entrées (`rations.inputs`). `rations-calc.js` exporte les fonctions pures
  testées (`besoinsRations`, `panierBase`…). Tests `tests/rations.test.mjs`.
- Renvoi vers `#/stock` (inventaire) et `#/fiches/reserves-alimentaires`.

### 6.6 Outil Énergie (`features/energie/energie-calc.js`, `energie.js`, `energie.css`)

- Vue : `{ id: 'energie', label: 'Énergie', icon: 'bolt', group: 'outils', order: 50, description: 'Batteries, panneaux solaires et autonomie électrique', keywords: ['batterie','solaire','watts','autonomie'] }`.
- **Bilan de consommation** : liste d'appareils modifiable (ajout/suppression), préréglages
  réalistes (lampe LED 8 W × 4 h, smartphone ~10 Wh/charge, radio 3 W × 5 h, powerbank
  20 000 mAh ≈ 74 Wh, ordinateur portable 45 W × 3 h, petit réfrigérateur 60 W × 8 h en
  moyenne, etc.). Chaque ligne : nom, puissance (W) **ou** énergie par jour (Wh) pour les
  batteries, durée d'utilisation (h/j). Sortie : Wh/jour, W moyens, kWh/mois indicatif,
  tableau par appareil. Persistez la liste (`energie.appareils`).
- **Autonomie batterie** : tension (V : 12 V, 24 V, 48 V ou personnalisée), capacité (Ah) →
  énergie nominale (Wh = V × Ah), type (LiFePO4/Li-ion profondeur utile 80–90 %, plomb/AGM 50 %)
  ou taux de décharge utile, rendement onduleur 85 % si sortie 230 V → énergie réellement
  disponible, autonomie en jours/h à partir de la consommation, alerte si insuffisant.
  Affichez le calcul détaillé (formule + valeurs).
- **Recharge solaire** : puissance crête du panneau (Wc), heures de plein soleil équivalentes
  (2 h hiver / 4–5 h été en France métropolitaine, ajustable), rendement global 0,75 →
  Wh/jour produits ; nombre de panneaux de 100 Wc nécessaires pour couvrir la consommation ;
  temps de recharge de la batterie. Mentionnez la perte par temps couvert et l'orientation.
- Avertissements : monoxyde de carbone (jamais de groupe électrogène en intérieur), batteries
  froides, courts-circuits, pas de bricolage sur le 230 V sans compétence, rendements variables.
- `energie-calc.js` : fonctions pures testées (`consommation`, `autonomie`, `solaire`), tests
  `tests/energie.test.mjs` avec vérifications numériques précises et cas limites.

### 6.7 Urgences (`features/urgences/urgences.js`, `urgences.css`)

- Vue : `{ id: 'urgences', label: 'Urgences', icon: 'alert', group: 'decouvrir', order: 20, description: 'Gestes qui sauvent, métronome RCP et numéros utiles', keywords: ['secours','samu','rcp','112','premiers secours'] }`.
- **Numéros d'urgence configurables** (clé `urgences.numeros`) : préréglages France (15 SAMU,
  17 Police, 18 Pompiers, 112, 114 SMS, 09 72 77 22 22? — vérifiez les numéros officiels avant
  de les écrire), Belgique, Suisse, Canada/Québec ; l'utilisateur peut modifier les libellés et
  numéros. Affichez une carte d'urgence imprimable (numéros + champs utiles : adresse, point de
  rassemblement). Liens `tel:` pour appeler. Note : sans réseau mobile, les appels peuvent
  échouer ; le 112 reste le réflexe européen.
- **Métronome RCP** : 110 battements/minute (100–120 recommandé), clic sonore via Web Audio
  (oscillateur court, pas de fichier externe), pulse visuel, bouton Démarrer/Arrêter, volume ou
  choix clic/muet, indication « 30 compressions pour 2 insufflations » (ou compression seule
  continue si non formé). Doit fonctionner sans AudioContext disponible (mode visuel seul).
  Nettoyez l'intervalle et l'AudioContext au démontage.
- **Protocoles** (données structurées dans le fichier) : arrêt cardiaque adulte (alerter, RCP,
  DAE), hémorragie externe (compression directe, pansement compressif, garrot en dernier
  recours), étouffement (claques dorsales, compressions abdominales), perte de connaissance
  (PLS), brûlure (refroidir), hypothermie, convulsions, intoxication/ingestion. Vérifiez les
  recommandations officielles (Croix-Rouge française, Santé publique France, SDIS) et citez vos
  sources. Chaque protocole : titre, quand l'appliquer, étapes numérotées courtes, alerte rouge
  si danger. Avertissement clair : ces rappels ne remplacent pas une formation.
- Ajouts utiles : bouton Appeler le 112 (lien `tel:112`), fiche à imprimer, lien vers `#/plan`.
- Tests `tests/urgences.test.mjs` : fonctions pures éventuelles (validation des numéros,
  intervalle du métronome = 60000/110, structure des protocoles, ids uniques). Le script doit se
  charger sans DOM.

### 6.8 Plan familial (`features/plan/plan.js`, `plan.css`)

- Vue : `{ id: 'plan', label: 'Plan familial', icon: 'users', group: 'organisation', order: 60, description: 'Fiche foyer, contacts, points de rassemblement et checklists', keywords: ['famille','évacuation','checklist','72h','sac'] }`.
- **Fiche foyer** persistée (`plan.foyer`) : membres du foyer (prénom, âge/année de naissance,
  allergies/traitements, besoins particuliers), contacts (nom, lien, téléphone, où ?), points de
  rassemblement (immeuble, quartier, hors zone), plan de repli (lieu, hôte, accès), consignes
  particulières (animaux, personnes dépendantes). Ajout/suppression de lignes, sauvegarde
  automatique (debounce) + bouton Enregistrer avec toast. Affiche un aperçu « carte d'urgence »
  imprimable (bouton Imprimer, `no-print` sur les contrôles).
- **Checklists** (4 listes prédéfinies, ~10–15 items chacune, ids stables) : sac d'évacuation 72 h,
  kit maison (eau, nourriture, énergie), kit voiture, documents & papiers. Cases à cocher
  persistées (`plan.checklists`), barres de progression (`.progress`), boutons « tout cocher /
  réinitialiser » par liste, message quand tout est prêt. Contenu concret et réaliste (voir
  fiches `#/fiches/…`).
- Renvoi vers `#/stock` (inventaire des réserves), `#/urgences`, `#/radio`.
- Tests `tests/plan.test.mjs` : fonctions pures de normalisation / progression / export de la
  fiche (factorisées et exposées), chargement sans DOM.

### 6.9 Réserve — inventaire (`features/stock/stock-calc.js`, `stock.js`, `stock.css`)

- Vue : `{ id: 'stock', label: 'Réserve', icon: 'box', group: 'organisation', order: 70, description: 'Inventaire des réserves et alertes de péremption', keywords: ['inventaire','péremption','stock','conserves'] }`.
- **Inventaire** persisté (`stock.items`) : nom, catégorie (Eau, Conserves, Féculents, Protéines,
  Autre…), quantité (nombre) + unité (libre : L, kg, boîtes…), date de péremption (AAAA-MM-JJ,
  facultative), emplacement facultatif (facultatif), seuil d'alerte facultatif. Ajout, édition
  simple, suppression avec confirmation, recherche/filtre, tri par péremption.
- **Statuts de péremption** calculés par rapport à aujourd'hui : `expired` (date passée),
  `soon` (dans les 60 jours), `ok`, `none`. Badges colorés + compteurs en tête (articles,
  expirés, bientôt). Liste « À consommer en priorité ». Alerte visuelle et textuelle.
- Total imprimable de l'inventaire (bouton Imprimer). État vide engageant. Renvoi vers
  `#/rations` pour calculer les besoins et `#/fiches/reserves-alimentaires`.
- `stock-calc.js` : logique pure testée (`statutPeremption`, `trierParPeremption`, `resume`,
  validation de date, normalisation d'item), tests `tests/stock.test.mjs` (dates limites,
  exactement 60 jours, date invalide, article sans date, totaux).

### 6.10 Radio & signaux (`features/radio/morse.js`, `radio.js`, `radio.css`)

- Vue : `{ id: 'radio', label: 'Radio & signaux', icon: 'radio', group: 'organisation', order: 80, description: 'Fréquences utiles, alphabet phonétique, Morse et signaux de détresse', keywords: ['morse','fréquence','pmr','cb','vhf','sos'] }`.
- **Morse** (`morse.js` pur, testé) : table A–Z, 0–9 et ponctuation essentielle ; encodage
  texte → morse (séparateurs `/` entre mots), décodage morse → texte ; gestion des accents
  (translittération) et caractères inconnus ; durée estimée (paris 60 ms, tirets 180 ms,
  pauses). Dans la vue : champ texte → morse visuel + bouton « Écouter » (Web Audio, ordonnanceur
  propre, arrêt, nettoyage), et mode inverse morse → texte. Table de référence imprimable.
- **Alphabet phonétique OTAN** (Alpha, Bravo, … Zulu) en tableau.
- **Fréquences & canaux utiles** (France/Europe, avec note « vérifiez la réglementation locale,
  n'émettez jamais sans autorisation ») : PMR446 (16 canaux, 446,00625–446,19375 MHz, 12,5 kHz),
  CB 27 MHz (canaux 1–40, 26,965–27,405 MHz), VHF marine (canal 16 = 156,800 MHz, détresse et
  appel), 121,500 MHz (urgence aéronautique), 406 MHz (balises de détresse EPIRB/PLB), 112.
  Vérifiez les valeurs officielles avant publication ; citez sources et limites (portée,
  licence éventuelle). Calculez les canaux CB (fréquence = 26,965 + 0,010 × (canal − 1) MHz) et
  PMR (446,00625 + 0,0125 × (canal − 1) MHz) dans `morse.js` ou un module pur pour les tester.
- **Signaux de détresse** : sonores (3 coups répétés), visuels (feu/fumée, miroir, bras levés en
  Y / signaux au sol), radio (MAYDAY, PAN PAN, SÉCURITÉ), SOS. Vérifiez les standards
  (annexe IV du Règlement international COLREG / OMI pour les signaux de détresse).
- Tests `tests/radio.test.mjs` : encodage/décodage Morse (SOS, chiffres, accents, espaces),
  fréquences des canaux, cohérence des tables (26 lettres, 10 chiffres).

### 6.11 Réglages & données (`features/reglages/reglages.js`, `reglages.css`)

- Vue : `{ id: 'reglages', label: 'Réglages & données', icon: 'settings', group: 'app', order: 90, description: 'Thème, sauvegarde et restauration, état hors-ligne', keywords: ['sauvegarde','export','thème','hors-ligne','installer'] }`.
- **Apparence** : choix du thème (Sombre / Clair / Auto) avec `Abri.theme.set()` et indication
  du choix actif (écouter `abri:theme`).
- **Hors-ligne & installation** : état via `Abri.pwa.status()` (mettre à jour sur `abri:pwa`) :
  protocole, cache prêt ou non, version ; boutons « Installer l'application » (si
  `canInstall`, `Abri.pwa.promptInstall()`), « Rechercher une mise à jour » (`Abri.pwa.update()`
  + toast explicite : nouvelle version en cours / à jour / indisponible). Expliquer simplement
  comment lancer Abri plus tard (serveur local / application installée / fichier local).
- **Données** : bouton « Exporter mes données » → `Abri.ui.download('abri-sauvegarde-AAAA-MM-JJ.json', JSON.stringify(Abri.store.exportAll(), null, 2))` ; import par `<input type="file" accept="application/json,.json">` (FileReader) → validation `Abri.store.importAll`, message d'erreur clair en cas de fichier invalide, confirmation avant de remplacer, puis `Abri.app.refresh()` + toast du nombre d'éléments restaurés. Détails stockés (`Abri.store.info()` : nombre de clés, taille approximative, mode persistant ou mémoire). Bouton « Tout effacer » avec double confirmation (saisir SUPPRIMER ou deux confirm()), puis `Abri.store.clearAll()` et `Abri.theme.set('dark')` + `Abri.app.refresh()`.
- **À propos** : version, rappel que l'application ne fait aucune requête réseau, avertissement
  (outil d'aide et de mémoire, ne remplace pas les consignes des autorités ni une formation),
  inventaire des espaces disponibles (via `Abri.views.all()` et `Abri.guides.sheets().length`).
- Tests `tests/reglages.test.mjs` : script chargeable sans DOM ; fonctions pures de validation
  de sauvegarde/nom de fichier si exportées.

---

## 7. Contenu : exactitude, sécurité, ton

- **Public** : familles, habitants, débutants. Ton calme, concret, jamais alarmiste ni
  sensationnaliste. Vouvoiement. Pas de promotion de comportements risqués.
- **Santé & sécurité** : appuyez-vous sur des recommandations officielles reconnues (Santé
  publique France, Croix-Rouge française, Sécurité civile, SAMU/SDIS, ANSM, OMS, CDC, ADEME,
  INRS, ministères). Vous pouvez vérifier en ligne pendant le développement ; ne citez jamais
  une URL ou un chiffre inventé. En cas de doute, choix conservateur + renvoi vers les autorités.
- **Eau de Javel** : ne donnez jamais de dose sans préciser la concentration en chlore actif et
  la source officielle. Ne recommandez pas l'usage d'eau de Javel pour une eau trouble non
  filtrée, ni pour un usage prolongé sans avis sanitaire.
- **Médicaments / plantes / champignons** : pas de recommandation d'automédication ni de
  consommation de plantes sauvages (risque mortel). Renvoyez aux professionnels de santé.
- **Mentions** : chaque contenu sensible comporte un avertissement « ne remplace pas… ».
- **Sources** : libellé « Organisme — Titre (année si connue) », pas d'URL (l'app est hors-ligne).
- **Orthographe** : français soigné, typographie française (espaces insécables si utile,
  apostrophes courbes dans les textes), accents corrects.

---

## 8. Definition of done (par volet)

- [ ] Vue enregistrée avec les métadonnées exactes du § 6 (id, label, icon, group, order, description).
- [ ] Fonctionnalités demandées complètes, persistées via `Abri.store` (bonnes clés), démontage propre.
- [ ] `node scripts/check.mjs` : aucune erreur bloquante imputable à vos fichiers (avertissements de voisins OK, sw.js non régénéré OK).
- [ ] `node --test tests/<vos tests>` et `npm test` : verts.
- [ ] Zéro requête externe, zéro dépendance, aucun accès DOM au chargement, aucun fichier hors périmètre modifié.
- [ ] UI responsive (390 px → 1280 px), lisible en thème sombre et clair, accessible (clavier, libellés, focus), imprimable pour les contenus utiles.
- [ ] Rapport final court : fichiers modifiés, fonctions/API exposées, choix de sources pour les contenus sensibles, limites éventuelles.

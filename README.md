# Abri — compagnon hors-ligne

> **Quand le réseau tombe, l’essentiel reste à portée.**

Abri est une application web **100 % locale et hors-ligne** : fiches pratiques de survie
(eau, nourriture, feu, abri, hygiène, catastrophes, vie quotidienne sans réseau) et outils de
calcul (eau, rations, énergie, urgences, plan familial, inventaire, radio & Morse, réglages).
Aucune dépendance, aucune requête externe, aucun compte : tout est du HTML, CSS et JavaScript
natifs, et toutes les données restent sur votre appareil.

## Lancer Abri

- **Le plus simple** : ouvrez `index.html` dans un navigateur moderne (Chrome, Firefox, Edge,
  Safari). Tout fonctionne en `file://`, sans serveur ni connexion.
- **Installation PWA (hors-ligne garanti, même sans le dossier)** :

  ```bash
  npm run serve          # http://127.0.0.1:8080/
  ```

  Ouvrez l’adresse, puis utilisez le bouton « Installer » (ou le menu du navigateur). Le
  service worker enregistre toutes les ressources en cache : l’application fonctionne ensuite
  sans réseau et sans serveur. `npm run serve` n’utilise aucune dépendance npm.

## Développement

```bash
npm test               # tests unitaires (node:test)
npm run build:sw       # régénère sw.js (pré-cache versionné par empreinte)
npm run check          # vérification d’intégration (avertissements tolérés en cours de route)
npm run check:final    # vérification finale stricte (orchestrateur)
```

Prérequis : Node.js ≥ 20 (testé avec v26). Aucune installation de paquets nécessaire.

## Architecture

```text
index.html               coque HTML : barre, navigation, recherche, pied de page
manifest.webmanifest     manifest PWA (icônes locales)
sw.js                    service worker généré (scripts/build-sw.mjs) — ne pas éditer
css/tokens.css           jetons de design (thèmes sombre / clair)
css/base.css             reset, barre, navigation, composants communs
css/print.css            impression
js/core.js               Abri : bus, store (localStorage préfixé abri:), views, guides, search, util
js/ui.js                 Abri.ui : h(), icon(), callout(), toast(), download()
js/home.js               vue Accueil (accueil #/ ou #/accueil)
js/app.js                thème, routeur hash, navigation, recherche (/, Ctrl+K), PWA / service worker
assets/icons/            icônes SVG et PNG (générées localement)
features/guides/         fiches savoir (données, visionneuse) — routes #/fiches et #/fiches/<id>
features/eau/            outil Eau — #/eau (calc : eau-calc.js)
features/rations/        outil Rations & réserves — #/rations
features/energie/        outil Énergie — #/energie
features/urgences/       urgences, métronome RCP, numéros — #/urgences
features/plan/           plan familial & checklists — #/plan
features/stock/          inventaire des réserves & péremption — #/stock
features/radio/          radio, Morse, OTAN, fréquences — #/radio (morse.js)
features/reglages/       apparence, sauvegarde/restauration, à propos — #/reglages
scripts/serve.mjs        serveur statique local sans dépendance (startServer exporté)
scripts/build-sw.mjs     génération de sw.js (pré-cache + hash)
scripts/check.mjs        vérification d’intégration (scripts chargés sans DOM via vm)
tests/                   tests node:test
```

Tout script de fonctionnalité est un script classique (IIFE, pas de module ES dans le
navigateur) chargé en `<script defer>` par `index.html` dans un ordre défini. Le noyau ne
touche jamais au DOM au chargement, ce qui permet de tout vérifier sous Node. Chaque volet
enregistre une vue (`Abri.views.register`), éventuellement des fiches
(`Abri.guides.register…`), des entrées de recherche (`Abri.search.add`), une logique pure
exportée en UMD (`*-calc.js`, `morse.js`) et ses styles dans `features/<volet>/<volet>.css`.

Le contrat détaillé (contrat JS, clés de stockage, classes CSS, spécifications par volet,
règles de contenu et de sécurité) est dans [`AGENTS.md`](AGENTS.md).

## Données & vie privée

- Les données saisies (fiche foyer, checklists, inventaire, numéros d’urgence, appareils,
  préférences) sont stockées dans le `localStorage` du navigateur sous le préfixe `abri:`.
- Rien n’est envoyé sur le réseau ; aucune requête externe n’est effectuée.
- La vue « Réglages & données » permet d’exporter une sauvegarde JSON, de la restaurer sur un
  autre appareil et de tout effacer.

## Avertissement

Abri est un outil d’aide et de mémoire. Il ne remplace ni les consignes des autorités, ni un
avis médical, ni une formation aux premiers secours. En cas d’urgence, alertez les secours
(112 dans l’Union européenne).

# Cité de l'amour

Le site principal est en HTML, CSS, JavaScript et PHP. Le dossier **`public/` est la racine web**. La version Vue, encore partielle, est isolée dans `experiments/vue/`.

## Démarrer

Sous Windows, double-cliquer sur **`demarrer.bat`**. PHP doit être installé ; XAMPP est détecté automatiquement.

Avec Node.js et PHP :

```sh
npm run dev
```

Ouvrir **http://localhost:8000**. L'administration est à **http://localhost:8000/admin/**. Arrêter avec `Ctrl+C`.

Sans PHP, `npm run dev:static` permet un aperçu du site sans traitement des formulaires. Le site principal ne nécessite ni installation npm ni compilation pour fonctionner.

## Organisation

```text
public/                  Site servi au navigateur
  *.html                 Pages et adresses historiques conservées
  admin/                 Connexion et administration par page
  api/                   Points d'entrée des formulaires PHP
  assets/
    css/                 Styles par page, composant et mise en page
    js/                  Modules communs, pages et administration
    images/              Images, identité visuelle et parcours de foi
    videos/              Vidéos
  data/                  Contenu JSON public
server/                  Traitement PHP et vues, hors racine web
config/                  Configuration locale et exemple sans secrets
storage/                 Messages, comptes admin et révisions privés
experiments/vue/         Prototype Vue 3 / Vite
templates/               Modèles pour créer des pages
tools/                   Démarrage, contrôles, build, diagnostic et Git
docs/                    Documentation actuelle et anciens guides archivés
archive/                 Ancienne configuration et installateur de référence
vendor/                  Dépendances PHP locales
```

## Vérifier et préparer une livraison

```sh
npm run check
npm run build
```

`check` valide les liens locaux, leur casse, les JSON et la syntaxe JavaScript/PHP. `build` prépare le site dans `dist/site/` sans copier les secrets ni les journaux. Configurer le serveur pour servir **`dist/site/public/`**.

## Prototype Vue

```sh
npm ci
npm run dev:vue
npm run build:vue
npm run preview:vue
```

Le prototype partage les médias et les JSON du site principal. Sa sortie est `dist/vue/`. Plusieurs vues sont encore des ébauches ; il n'est pas la version à déployer à la place du site complet.

## Guides

- [Architecture](docs/ARCHITECTURE.md)
- [Développement et déploiement](docs/DEVELOPPEMENT.md)
- [Modifier les contenus](docs/CONTENU.md)
- [Bilan et correspondance des anciens chemins](docs/REFACTORING.md)

Pour activer les inscriptions de l’équipe, la confirmation par courriel ou SMS et l’éditeur de pages, suivre la [configuration de l’administration](docs/DEVELOPPEMENT.md#configuration-de-ladministration).

# Architecture

## Application principale

`public/` contient uniquement les ressources accessibles par HTTP. Les pages HTML restent au même niveau pour préserver les URL existantes et les ancres. Les dix pages de départements conservent leurs noms `departement-*.html`. Le modèle de nouvelle page est hors du site, dans `templates/` ; copier son contenu vers `public/` avant de le prévisualiser.

`public/index.html` est l’accueil par défaut. `public/index.php` sert ce même fichier pour que les modifications administratives s’appliquent aux deux adresses.

## JavaScript

`public/assets/js/site.js` est le point d'entrée ES module des pages publiques :

- `core/state.js` contient l'état partagé des données et carrousels.
- `core/data.js` charge les quatre JSON et les valeurs de repli.
- `features/events.js` contient les calculs des événements et dates.
- `features/renderers.js` produit les cartes et listes.
- `features/carousels.js` gère les positions et le redimensionnement.
- `features/navigation.js` gère le menu et les liens d'ancrage.
- `features/animations.js` gère l'apparition au défilement.
- `pages/` contient les comportements propres aux pages et formulaires.

## Styles

`public/assets/css/site.css` importe les feuilles dans leur ordre historique. `base/`, `layout/`, `components/` et `pages/` séparent les responsabilités. `compatibility/` regroupe les règles qui surchargeaient déjà les premières déclarations. Ne pas trier les imports : leur ordre détermine le rendu. Les règles répétées ont été conservées pour éviter une modification visuelle pendant la restructuration.

Le second import Google Fonts, placé trop tard dans l'ancienne feuille et ignoré par les navigateurs, reste commenté. Les styles de don et d'administration sont chargés séparément.

La feuille `pages/join.css` est chargée à deux positions de la cascade historique. Un seul fichier est maintenu : la copie identique `compatibility/join.css` a été supprimée. Le second import conserve la priorité des styles sur les règles intermédiaires.

## Serveur et données

Les façades `public/api/contact.php` et `public/api/join-departement.php` délèguent aux traitements dans `server/handlers/`. Les anciennes adresses `send-contact.php` et `send-join-departement.php` restent compatibles.

`public/data/` contient exclusivement les JSON publics. Les demandes d’inscription aux départements sont envoyées à `cyrille.beal@citedelamour.com` et enregistrées dans `storage/logs/`, en dehors de la racine web. Les messages de contact sont envoyés à `cyrille.beal@citedelamour.com`. Les deux formulaires utilisent PHPMailer avec les identifiants SMTP de `config/mail.php`.

Les routes `public/admin/*.php` délèguent à `server/admin/`. SQLite conserve les comptes, les jetons de réinitialisation et les limites de tentatives. Les sessions, inscriptions de l’équipe, codes de confirmation et écritures de contenu sont traités côté serveur. `storage/admin/` contient la base et les révisions, hors de la racine web.

Les dons Interac suivent un parcours distinct : `public/api/donation.php` consulte `config/donations.php` via la validation de `server/donations/interac.php`. L'endpoint GET/HEAD ne sert que les coordonnées publiques, sans stocker de données ni envoyer de courriel. `assets/js/pages/donation.js` prépare localement les instructions et utilise `features/interac.js` pour valider les montants en cents, sans arrondi. Le virement se fait ensuite dans la banque du donateur.

## Expérimentation Vue

`experiments/vue/` possède son entrée HTML, sa configuration Vite, ses composants et ses vues. Le plugin `build/shared-public-assets.js` sert en développement et copie au build les dossiers `public/assets/` et `public/data/`. Il ne copie pas les pages HTML ni les endpoints PHP. Le prototype et le site principal ont des sorties distinctes : `dist/vue/` et `dist/site/`.

## Hors application

`docs/archive/` conserve les anciennes notices comme historique ; leurs commandes et chemins peuvent être obsolètes. `archive/` conserve uniquement l'ancienne configuration Apache et l'installateur PHPMailer. Les anciennes copies d'admin, les lanceurs remplacés et les doublons de médias ont été supprimés. Aucun de ces dossiers ne doit être servi par le serveur web.

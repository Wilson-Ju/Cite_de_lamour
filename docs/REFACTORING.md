# Restructuration du projet

## Choix

Le site HTML/PHP complet reste l'application principale. Le prototype Vue est conservé séparément car plusieurs vues sont encore à migrer. Aucun contenu métier n'a été supprimé pour imposer une nouvelle technologie.

Les noms et le niveau des pages publiques restent identiques dans la nouvelle racine web `public/`. Le code serveur, sa configuration et ses journaux sont désormais hors de cette racine.

## Correspondance

| Ancien emplacement | Nouvel emplacement |
| --- | --- |
| Pages HTML à la racine | `public/` |
| `styles.css` | `public/assets/css/site.css` et feuilles importées |
| `script.js` | `public/assets/js/site.js`, `core/` et `features/` |
| Scripts de pages | `public/assets/js/pages/` |
| `admin/admin.js`, `admin/admin-styles.css` | `public/assets/js/admin/dashboard.js`, `public/assets/css/admin.css` |
| `gestion-images.js` | `public/assets/js/admin/images.js` |
| Images et vidéos à la racine | `public/assets/images/`, `public/assets/videos/` |
| Dossiers d'images au nom d'un parcours | `public/assets/images/discipleship/` |
| `data/*.json` | `public/data/*.json` |
| `index.php`, `includes/` | Façade `public/index.php`, vues `server/views/` |
| Traitements `send-*.php` | `server/handlers/`, façades `public/api/` et anciennes URLs |
| `config.mail.php` | `config/mail.php` |
| `src/`, `index-vue.html`, `vite.config.js` | `experiments/vue/` |
| Guides à la racine | `docs/archive/` ; guides actuels dans `docs/` |
| Scripts Git | `tools/git/` |
| Pages de diagnostic | `tools/diagnostics/html/` (historique, hors site) |
| Lanceurs concurrents et copies anciennes | Supprimés après vérification ; état initial dans `.local/refactor-backup/` |

## Corrections nécessaires

- Les aperçus d'images de l'administration utilisent les chemins depuis la racine publique.
- La page de gestion des images charge maintenant ses vrais CSS et JavaScript.
- Elle accepte aussi une configuration JSON sans liste d'images de départements.
- `notrevision3.jpg`, absent du projet, est remplacé par l'image existante `notrevision2.jpg`.
- Les références aux images de célébration et d'évangélisation utilisent la casse exacte des fichiers.
- Le formulaire de département renvoie un JSON valide, sans texte parasite avant la réponse.
- Les journaux des formulaires sont privés et le succès de leur écriture est vérifié.
- Les liens d'ancrage `href="#"` ne provoquent plus une erreur de sélecteur JavaScript.

## Conservation et vérification

Une copie complète de l'état initial se trouve localement dans `.local/refactor-backup/`, exclue de Git et du build. Elle contient aussi la configuration locale : la conserver privée.

L'ordre et le contenu des 32 parties CSS ont été recomposés et comparés à l'original, avec seulement les chemins d'images adaptés et un import tardif déjà inactif maintenu comme commentaire. Après déduplication, les 32 imports utilisent 31 fichiers distincts en conservant cet ordre. Les versions d'admin les plus récentes sont actives ; leurs anciennes copies et le fichier vide `se-joindre.html#don` ont été supprimés.

## Suppression des doublons

17 fichiers inutiles ont été supprimés :

- Deux copies d'images dans `archive/duplicate-assets/`, identiques aux médias publics.
- `public/assets/images/beal2 1.jpg` et `imitri.jpeg`, identiques respectivement à `beal2.jpg` et `leshommes3.jpeg`. Les pages utilisent déjà les fichiers conservés.
- `public/assets/css/compatibility/join.css`, identique à `pages/join.css`. Ses deux positions de chargement utilisent désormais le fichier conservé.
- `docs/archive/admin/GUIDE-SAUVEGARDE.md`, identique au guide conservé dans `docs/archive/` après normalisation des fins de ligne.
- `tools/diagnostics/html/admin-test-paths.html`, identique à `test-paths.html` après normalisation des fins de ligne.
- Trois anciennes copies d'administration dans `archive/legacy-admin/`, six anciens lanceurs dans `archive/launchers/` et le fichier vide dans `archive/empty-files/`.

Les façades de compatibilité PHP, les vues PHP distinctes du HTML, les dépendances et la sauvegarde initiale sont conservées. Les sorties `dist/` sont régénérées depuis les sources nettoyées.

Les URL des médias ont changé. Les liens intégrés au projet sont mis à jour ; d'éventuels liens externes directs vers d'anciennes images doivent utiliser leurs nouveaux chemins.

## Résultats de validation

- `npm run check` : 757 références locales valides, avec vérification de la casse, des JSON et de la syntaxe JavaScript/PHP.
- `npm run build` et `npm run build:vue` : réussis.
- Parcours Chrome : 19 pages HTML, accueil PHP, administration, aperçus d'images, menus et données de l'accueil ; quatre pages également vérifiées avec un écran mobile.
- Prototype Vue compilé vérifié sous `/vue/index.html`, avec ses styles, ses images, ses données et la route d'un département. Démarrage Vite et service des ressources partagées également vérifiés.
- Formulaires : réponses JSON vérifiées sur les nouveaux endpoints et leurs anciennes URL, en GET et POST invalide. Aucun courriel de test n'a été envoyé.
- Configuration, code serveur et journaux inaccessibles depuis la racine publique.
- 104 fichiers média déplacés comparés octet par octet avec la sauvegarde initiale.

Les ressources externes (polices, icônes et images hébergées ailleurs) ont été bloquées pendant le parcours automatisé ; leur disponibilité réseau n'est pas couverte par ce contrôle. Le transport réel des courriels reste à vérifier sur l'hébergement prévu.

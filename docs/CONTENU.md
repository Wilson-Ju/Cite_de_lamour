# Modifier les contenus

| Contenu | Fichier ou dossier |
| --- | --- |
| Accueil | `public/index.html` |
| Modifications publiées depuis l’éditeur visuel de l’accueil | `public/data/home-content.json` |
| Modifications publiées depuis l’éditeur des autres pages | `public/data/pages/*.json` |
| Présentation de l'église | `public/commencer-ici.html` |
| Formulaire de contact | `public/se-joindre.html`, `public/assets/js/pages/se-joindre.js` |
| Formulaire de département | `public/rejoindre-departement.html`, script du même nom dans `assets/js/pages/` |
| Formulaire de don | `public/faire_un_don.html`, `public/assets/js/pages/donation.js` |
| Pages de départements | `public/departement-*.html` |
| Programmes | `public/data/programs.json` |
| Liste des départements | `public/data/departments.json` |
| Configuration des images | `public/data/images.json` |
| Événements de l’agenda et leurs pages de détail | `public/data/events.json`, `public/evenement.php` |
| Affiches importées depuis l’administration | `public/assets/images/evenements/` |
| Images | `public/assets/images/` |
| Logos | `public/assets/images/branding/` |
| Parcours de foi en images | `public/assets/images/discipleship/` |
| Vidéos | `public/assets/videos/` |

Les chemins d'images dans les JSON sont relatifs à la racine du site, par exemple `assets/images/departementacceuil.jpeg`. Conserver la casse exacte des noms, notamment sur un serveur Linux.

## Dons par virement Interac

Le formulaire prépare les instructions d'un virement en dollars canadiens. Le donateur saisit un montant et, s'il le souhaite, son nom pour le message du virement. Il copie les coordonnées et effectue ensuite le transfert depuis sa banque.

Les coordonnées confirmées sont centralisées dans `config/donations.php` : **dons@citedelamour.com**, bénéficiaire **Cité de l'amour**, dépôt automatique activé. Elles sont publiques et incluses dans le build. Ce fichier ne doit contenir ni mot de passe ni réponse de sécurité. Les modifications sont prises en compte au chargement et revérifiées à chaque préparation d'instructions.

`public/api/donation.php` sert uniquement ces coordonnées en GET/HEAD. Les noms et montants saisis restent dans le navigateur : aucun enregistrement, courriel, virement ou reçu fiscal n'est généré par le site. La réception des fonds doit être vérifiée dans le compte bancaire de l'église.

Si les coordonnées sont absentes, invalides ou inaccessibles, la préparation est désactivée avec un bouton pour réessayer. Les boutons de copie sélectionnent le texte si le navigateur refuse l'accès au presse-papiers.

## Administration

Ouvrir `/admin/`, puis choisir une page pour utiliser son éditeur visuel. Cliquer sur un titre, un texte, une image ou un lien dans l’aperçu et modifier le contenu à droite. Les réglages sont visibles immédiatement dans l’aperçu. Cliquer sur « Enregistrer le brouillon » pour les conserver ou sur « Annuler les modifications en cours » pour revenir à la dernière version enregistrée de l’objet. Le brouillon de chaque page reste privé et peut être repris après rechargement. Cliquer sur **Publier** pour appliquer ses modifications à la page publique, ou annuler le brouillon. Les images sont publiées dans `public/assets/images/editeur/`. Le contenu publié de l’accueil est dans `public/data/home-content.json`, celui des autres pages dans `public/data/pages/`. Les modifications s’appliquent à chaque page par-dessus son contenu initial.

Dans **Administration → Programmes**, sélectionner une photo, un titre ou un horaire directement dans la section des programmes de l’accueil. Importer une image, enregistrer le brouillon et publier pour remplacer la photo. Les événements ponctuels et leurs fiches restent administrés dans **Agenda**. Le bouton **Interagir** permet d'ouvrir les menus ou panneaux de l’aperçu avant de revenir à la sélection.

Dans l’éditeur visuel, la liste « Hiérarchie de la sélection » permet de remonter à un bloc parent ou de sélectionner l’un de ses enfants. La suppression retire le bloc et ses descendants de la page lors de la publication. Le bouton « Ajouter une section » propose des sections de texte, avec image et/ou bouton, à insérer avant ou après la section sélectionnée ou à la fin de la page. Les éléments ajoutés se modifient comme les autres objets.

Les réglages de typographie permettent de choisir la police, sa taille, le gras, l’italique, le soulignement, le texte barré, le surlignage et l’alignement. Les dimensions permettent de définir la largeur en pourcentage ou pixels, la hauteur minimale ou fixe et l’espacement intérieur. Effacer un réglage rétablit sa valeur initiale. Enregistrer le brouillon avant de publier les changements structurels et visuels.

La publication conserve la version précédente dans `storage/admin/revisions/`. Si une autre personne publie pendant votre édition, reportez vos modifications sur la nouvelle version. Intégrez les contenus et images publiés à la prochaine livraison pour les conserver lors du déploiement.

Les pages détaillées de départements restent du HTML indépendant : éditer un département dans le JSON ne réécrit pas sa page.

## Alimenter l’agenda

Dans **Administration → Agenda**, ajouter le titre, la date complète, l’heure (heure de Québec), l’affiche depuis l’appareil et, si souhaité, une description. Cliquer sur « Publier l’événement ». Une page de détail est créée automatiquement et le carrousel de l’accueil affiche le lien correspondant. Pour modifier ou retirer un événement, sélectionner sa fiche dans la liste. Les affiches déjà publiées restent disponibles dans les révisions.

L’agenda affiche les événements datés d’aujourd’hui ou plus tard, par ordre de date selon l’heure de Québec. Les anciennes entrées qui contiennent seulement un jour du mois restent dans le fichier, mais ne sont pas publiées dans l’agenda tant que leur date n’est pas complétée. Les rendez-vous habituels sont présentés sous **Nos programmes**.

## Ajouter une page

Copier `templates/departement-template.html` dans `public/`, remplacer ses marqueurs, puis ajouter les liens de navigation et la donnée JSON correspondante. Charger les scripts et styles depuis `assets/`. Pour activer l’éditeur visuel, inclure le module `assets/js/features/page-content.js` et créer le fichier `public/data/pages/<nom-de-la-page>.json` contenant `{}`. Lancer `npm run check` après modification.

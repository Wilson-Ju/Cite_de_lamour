# Développement et déploiement

## Serveur local

Prérequis : PHP 8.2 ou supérieur. Node.js sert aux outils et au prototype Vue ; les dépendances verrouillées dans `package-lock.json` s'installent avec `npm ci`.

| Commande | Usage |
| --- | --- |
| `demarrer.bat` | Démarrage Windows avec PHP ou XAMPP |
| `npm run dev` | Site principal avec PHP sur le port 8000 |
| `npm run dev:static` | Aperçu statique sans PHP, fichiers PHP non exposés |
| `npm run check` | Liens, casse des fichiers, JSON, syntaxe JS et PHP |
| `npm run test:donations` | Validation des montants et de la configuration Interac |
| `npm run build` | Livraison principale dans `dist/site/` |
| `npm run dev:vue` | Prototype Vue sur le port 5173 |
| `npm run build:vue` | Compilation Vue dans `dist/vue/` |
| `npm run preview:vue` | Aperçu de la compilation Vue |

Le lanceur utilise son propre emplacement pour trouver le projet. Il fonctionne même si le terminal est ouvert dans un autre dossier. Pour changer le port sous PowerShell : `$env:PORT = '8001'`, puis `npm run dev`. Pour choisir PHP : définir `PHP_BINARY` avec le chemin de l'exécutable.

Sans Node.js :

```sh
php -S localhost:8000 -t public tools/dev/router.php
```

Arrêter le serveur avec `Ctrl+C`. Les anciens scripts qui terminaient tous les processus Python ont été supprimés.

## Livraison PHP / Apache

1. Lancer `npm run build`.
2. Copier le contenu de `dist/site/` sur le serveur en conservant `public/`, `server/`, `config/`, `storage/` et éventuellement `vendor/` au même niveau.
3. Définir le DocumentRoot Apache sur le dossier `public/` de cette livraison. Pour XAMPP, utiliser un VirtualHost pointant vers ce dossier.
4. Autoriser l'écriture PHP dans `storage/logs/`.
5. Configurer le SMTP des formulaires de contact et de demande d’inscription aux départements.

La page d'accueil est `index.html`. Le build ne copie pas `config/mail.php`, les journaux, les sauvegardes, les outils ni les archives. Conserver les journaux existants lors d'une mise à jour de livraison.

## Configuration de l’administration

1. Activer `pdo_sqlite` (SQLite 3.35 ou plus récent), `curl`, `openssl` et `mbstring` dans PHP.
2. Copier `config/admin.example.php` vers `config/admin.php`. Renseigner l’URL HTTPS complète du portail, par exemple `https://votre-domaine.example/admin/`.
3. Ajouter dans `registration_contacts` le courriel et le numéro international de chaque personne autorisée à créer un compte admin. La personne saisit ses coordonnées et confirme celle de son choix avec un code à six chiffres. Les comptes existants conservent leur accès.
4. Renseigner le SMTP dans `config/mail.php` pour les codes et la récupération par courriel. Pour les codes par SMS, configurer `twilio_account_sid`, `twilio_auth_token` et `twilio_from` avec un numéro Twilio autorisé à envoyer des SMS. [API Twilio Messaging](https://www.twilio.com/docs/messaging/api/message-resource)
5. Donner au processus PHP le droit d’écrire dans `storage/`, `public/`, `public/data/` et `public/assets/images/`, sur le même système de fichiers. Pour charger des images dans l’éditeur visuel, prévoir un dossier `upload_tmp_dir` accessible à PHP, l’extension `fileinfo`, et des limites PHP `upload_max_filesize` et `post_max_size` adaptées (images de 10 Mo au maximum). Les lanceurs de développement utilisent `storage/admin/uploads-temp/`. Conserver `config/admin.php`, `config/mail.php`, `storage/admin/`, les images et le contenu publié entre deux déploiements. Le build exclut les configurations privées et la base de comptes.

Après l’inscription, l’administrateur peut confirmer sa deuxième coordonnée dans le tableau de bord. Chaque connexion demande un code envoyé sur un canal déjà confirmé. La récupération du compte utilise le courriel confirmé. Sur Apache, activer `DirectoryIndex` pour que `/admin/` ouvre `index.php` ou configurer cet index dans le serveur.

Le formulaire « Mot de passe oublié » envoie au courriel confirmé un lien personnel à usage unique, valide 30 minutes. Ce lien ouvre le formulaire affichant le nom d’utilisateur enregistré. Pour recevoir des liens utilisables depuis le serveur local, définir `url` à `http://localhost:8000/admin/` dans `config/admin.php`.

Sur ce même serveur de développement, `'allow_local_registration' => true` permet de tester une inscription sans renseigner `registration_contacts`. Les codes utilisent les services de livraison configurés.

## Dons Interac

Le build inclut `config/donations.php`, qui contient uniquement les coordonnées publiques de réception. La configuration actuelle utilise `dons@citedelamour.com`, le bénéficiaire `Cité de l'amour` et le dépôt automatique. Aucun accès au compte bancaire n'est nécessaire pour afficher les instructions.

Pour adapter un autre environnement, les variables suivantes remplacent les valeurs du fichier :

| Variable | Valeur |
| --- | --- |
| `DONATION_INTERAC_EMAIL` | Adresse de réception confirmée |
| `DONATION_INTERAC_RECIPIENT` | Nom du bénéficiaire attendu |
| `DONATION_INTERAC_AUTODEPOSIT` | `true`, `false` ou `unknown` |

Une variable explicitement vide ou invalide désactive les instructions au lieu de réutiliser d'anciennes coordonnées. GET `api/donation.php` renvoie les instructions publiques ; HEAD ne renvoie aucun corps ; POST est refusé. En cas de configuration invalide, la réponse est HTTP 503 et n'expose pas de coordonnées.

Le formulaire principal nécessite le serveur PHP (`npm run dev`). L'aperçu statique reste disponible pour le design mais ne peut pas charger cet endpoint. Les tests utilisent uniquement des données fictives et ne font aucune opération bancaire.

Le texte relatif au dépôt automatique suit les [instructions officielles d'Interac](https://www.interac.ca/fr/paiements/personnelles/protegez-vos-paiements-personnels/). Le site ne confirme pas un paiement : le donateur effectue le virement et consulte la confirmation de sa banque.

## Configuration SMTP des formulaires publics

Le formulaire de contact envoie les messages à **cyrille.beal@citedelamour.com**. Le formulaire de demande d’inscription à un département envoie les demandes à **cyrille.beal@citedelamour.com**. Sur l’hébergement, copier `config/mail.example.php` vers `config/mail.php`, à côté de `public/`, puis renseigner les identifiants d’un compte SMTP autorisé à envoyer des messages. Les deux formulaires utilisent PHPMailer. Le compte authentifié est l’expéditeur et le courriel du visiteur est utilisé pour les réponses. `smtp_host` et `smtp_port` sont facultatifs et reprennent par défaut Gmail sur le port 587. Le port 465 utilise TLS implicite.

`config/mail.php` est ignoré par Git et exclu du build. Le conserver sur le serveur entre deux mises à jour. Le serveur doit disposer de l’extension OpenSSL et pouvoir joindre le serveur SMTP. `to_email` sert uniquement au diagnostic, qui utilise le SMTP Gmail.

La version locale de PHPMailer est décrite dans `composer.json`. `composer install` peut la réinstaller. L'ancien installateur manuel est archivé car il aurait remplacé la version locale par une version plus ancienne.

Le diagnostic n'est accessible qu'en ligne de commande. La commande suivante **envoie réellement un courriel** et doit être lancée volontairement :

```sh
php tools/diagnostics/test-smtp.php --send
```

Le formulaire affiche un succès après acceptation du message par le serveur SMTP. En cas d’échec, la saisie reste disponible et le visiteur peut utiliser le lien « Écrire par courriel ».

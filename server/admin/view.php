<?php
declare(strict_types=1);
namespace CiteDeLamour\Admin;

$titles = [
    'index' => $user ? 'Administration du site' : 'Connexion',
    'inscription' => 'Créer un compte',
    'verification' => 'Confirmer votre identité',
    'mot-de-passe-oublie' => 'Mot de passe oublié',
    'reinitialisation' => 'Choisir un nouveau mot de passe',
    'deconnexion' => 'Déconnexion',
    'pages' => isset($files[$file]) ? 'Modifier ' . $files[$file] : 'Gérer le contenu',
    'accueil' => 'Modifier la page d’accueil',
    'editeur' => 'Modifier ' . ($files[$visualPage] ?? 'la page'),
];
$title = $titles[$view] ?? 'Administration';
$csrf = '<input type="hidden" name="csrf" value="' . escape($_SESSION['csrf']) . '">';
?>
<!doctype html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <base href="<?= escape(adminPath()) ?>">
    <title><?= escape($title) ?> | Cité de l’amour</title>
    <link rel="stylesheet" href="../assets/css/admin-portal.css">
    <?php if ($visualPage): ?>
        <link rel="stylesheet" href="../assets/css/admin-home-editor.css">
        <script type="module" src="../assets/js/admin/home-editor.js"></script>
    <?php endif ?>
    <?php if ($view === 'pages' && $file === 'data/events.json'): ?>
        <link rel="stylesheet" href="../assets/css/admin-agenda.css">
    <?php endif ?>
</head>
<body>
<header class="admin-bar">
    <a class="admin-brand" href="index.php"><img src="../assets/images/branding/logo.png" alt="Cité de l’amour"> <span>Administration</span></a>
    <nav aria-label="Administration">
        <?php if ($user): ?><a href="index.php">Tableau de bord</a><?php endif ?>
        <a href="../index.html">Voir le site</a>
        <?php if ($user): ?>
            <form action="deconnexion.php" method="post"><?= $csrf ?><button type="submit">Déconnexion</button></form>
        <?php endif ?>
    </nav>
</header>
<main class="admin-content <?= $visualPage ? 'home-editor' : ($view === 'pages' || $user && $view === 'index' ? 'admin-wide' : '') ?>">
    <h1><?= escape($title) ?></h1>
    <?php if ($error !== ''): ?><p class="admin-alert" role="alert"><?= escape($error) ?></p><?php endif ?>
    <?php if ($notice !== ''): ?><p class="admin-note" role="status"><?= escape($notice) ?></p><?php endif ?>

    <?php if ($view === 'index' && !$user): ?>
        <form method="post" class="admin-panel admin-form">
            <?= $csrf ?>
            <label>Nom d’utilisateur<input name="username" autocomplete="username" required maxlength="40" value="<?= escape(input('username')) ?>"></label>
            <label>Mot de passe<input name="password" type="password" autocomplete="current-password" required></label>
            <button type="submit">Se connecter</button>
        </form>
        <div class="admin-links"><a href="inscription.php">S’inscrire</a><a href="mot-de-passe-oublie.php">Mot de passe oublié</a></div>

    <?php elseif ($view === 'inscription'): ?>
        <form method="post" class="admin-panel admin-form">
            <?= $csrf ?>
            <label>Nom d’utilisateur<input name="username" autocomplete="username" required minlength="3" maxlength="40" pattern="[A-Za-z0-9_.\-]{3,40}" value="<?= escape(input('username')) ?>"></label>
            <label>Adresse courriel<input name="email" type="email" autocomplete="email" required maxlength="254" value="<?= escape(input('email')) ?>"></label>
            <label>Numéro de téléphone<input name="phone" type="tel" autocomplete="tel" required maxlength="32" placeholder="+1 418 555 0123" value="<?= escape(input('phone')) ?>"></label>
            <label>Mot de passe (12 caractères minimum)<input name="password" type="password" autocomplete="new-password" required minlength="12" maxlength="72"></label>
            <button type="submit">Continuer</button>
        </form>
        <p><a href="index.php">Retour à la connexion</a></p>

    <?php elseif ($view === 'verification'): ?>
        <?php $choices = channels($root, $config, $pending); $challenge = $_SESSION['challenge'] ?? []; ?>
        <p>Choisissez comment recevoir votre code à six chiffres. Il est valable pendant 10 minutes.</p>
        <?php if ($pending['mode'] === 'login' && (!$pending['recipient']['email_verified'] || !$pending['recipient']['phone_verified'])): ?>
            <p>Vous pouvez confirmer votre deuxième coordonnée depuis le tableau de bord.</p>
        <?php endif ?>
        <?php if ($choices === []): ?><p class="admin-alert">Aucun canal d’envoi disponible pour ce compte. Communiquez avec l’équipe du site.</p><?php endif ?>
        <div class="admin-panel admin-form">
            <?php if ($choices !== []): ?>
                <form method="post" class="admin-form">
                    <?= $csrf ?><input type="hidden" name="action" value="send">
                    <fieldset><legend>Recevoir le code</legend>
                        <?php foreach (['email' => 'Par courriel', 'phone' => 'Par SMS'] as $channel => $label): ?>
                            <label class="admin-radio"><input type="radio" name="channel" value="<?= $channel ?>" <?= in_array($channel, $choices, true) ? 'required' : 'disabled' ?>> <?= $label ?><?= in_array($channel, $choices, true) ? '' : ' (indisponible)' ?></label>
                        <?php endforeach ?>
                    </fieldset>
                    <button type="submit">Envoyer un code</button>
                </form>
            <?php endif ?>
            <form method="post" class="admin-form">
                <?= $csrf ?><input type="hidden" name="action" value="verify">
                <label>Code de confirmation<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label>
                <button type="submit" <?= !$challenge ? 'disabled' : '' ?>>Confirmer</button>
            </form>
        </div>
        <p><a href="index.php">Retour à l’accueil admin</a></p>

    <?php elseif ($view === 'mot-de-passe-oublie'): ?>
        <p>Saisissez l’adresse courriel confirmée de votre compte pour recevoir un lien de réinitialisation.</p>
        <form method="post" class="admin-panel admin-form">
            <?= $csrf ?>
            <label>Courriel<input type="email" name="email" autocomplete="email" maxlength="254" required value="<?= escape(input('email')) ?>"></label>
            <button type="submit">Envoyer le lien de récupération</button>
        </form>
        <p><a href="index.php">Retour à la connexion</a></p>

    <?php elseif ($view === 'reinitialisation'): ?>
        <?php if ($resetAccount): ?>
            <form method="post" class="admin-panel admin-form">
                <?= $csrf ?>
                <input type="hidden" name="reset_digest" value="<?= escape($resetDigest) ?>">
                <label>Nom d’utilisateur<input name="username" autocomplete="username" value="<?= escape($resetAccount['username']) ?>" readonly></label>
                <label>Nouveau mot de passe (12 caractères minimum)<input name="password" type="password" autocomplete="new-password" required minlength="12" maxlength="72"></label>
                <label>Confirmer le nouveau mot de passe<input name="confirm_password" type="password" autocomplete="new-password" required minlength="12" maxlength="72"></label>
                <button type="submit">Modifier le mot de passe</button>
            </form>
        <?php else: ?>
            <p>Ce lien de réinitialisation est invalide, expiré ou déjà utilisé.</p>
            <p><a href="mot-de-passe-oublie.php">Demander un nouveau lien</a></p>
        <?php endif ?>

    <?php elseif ($view === 'deconnexion'): ?>
        <form method="post" class="admin-panel admin-form"><?= $csrf ?><button type="submit">Fermer la session</button></form>

    <?php elseif ($view === 'index' && $user): ?>
        <p>Bienvenue, <?= escape($user['username']) ?>. Choisissez la page ou le contenu à modifier.</p>
        <?php if (!$user['email_verified'] || !$user['phone_verified']): ?>
            <div class="admin-panel admin-account">
                <div><h2>Coordonnées de confirmation</h2>
                    <p>Courriel <?= $user['email_verified'] ? 'confirmé' : 'à confirmer' ?> · Téléphone <?= $user['phone_verified'] ? 'confirmé' : 'à confirmer' ?></p>
                    <?php if (!$user['email_verified']): ?><p>Confirmez votre courriel pour pouvoir réinitialiser votre mot de passe.</p><?php endif ?>
                </div>
                <form method="post"><?= $csrf ?><input type="hidden" name="action" value="secondary"><button type="submit">Confirmer mes coordonnées</button></form>
            </div>
        <?php endif ?>
        <section class="admin-section">
            <h2>Pages du site</h2>
            <ul class="admin-grid">
            <?php foreach ($files as $key => $label): if (str_ends_with($key, '.html')): ?>
                <li><a href="<?= escape(visualEditorRoute($key)) ?>"><?= escape($label) ?> <span aria-hidden="true">→</span></a></li>
            <?php endif; endforeach ?>
            </ul>
        </section>
        <section class="admin-section">
            <h2>Contenus partagés</h2>
            <ul class="admin-grid">
            <?php foreach ($files as $key => $label): if (str_ends_with($key, '.json')): ?>
                <li><a href="<?= $key === 'data/programs.json' ? 'accueil.php?section=programs' : 'pages.php?file=' . rawurlencode($key) ?>"><?= escape($label) ?> <span aria-hidden="true">→</span></a></li>
            <?php endif; endforeach ?>
            </ul>
        </section>

    <?php elseif ($visualPage): ?>
        <div class="editor-toolbar">
            <div class="editor-devices" aria-label="Taille de l’aperçu">
                <button type="button" data-device="desktop" aria-pressed="true">Ordinateur</button>
                <button type="button" data-device="mobile" aria-pressed="false">Téléphone</button>
                <button type="button" id="editor-interact" aria-pressed="false">Interagir</button>
                <button type="button" id="editor-add-section" disabled>+ Ajouter une section</button>
            </div>
            <div class="editor-publish">
                <span id="editor-count" role="status">Chargement…</span>
                <button type="button" id="editor-discard" class="editor-secondary" disabled>Annuler le brouillon</button>
                <button type="button" id="editor-publish" disabled>Publier</button>
            </div>
        </div>
        <p id="editor-message" role="status" hidden></p>
        <div class="editor-workspace">
            <div class="editor-preview" id="editor-preview" aria-busy="true">
                <iframe id="editor-frame" title="Aperçu de la page <?= escape($files[$visualPage]) ?>" src="../<?= escape($visualPage) ?>"
                    data-page="<?= escape($visualPage) ?>" data-label="<?= escape($files[$visualPage]) ?>" data-endpoint="<?= escape(visualEditorRoute($visualPage)) ?>"
                    data-section="<?= ($_GET['section'] ?? '') === 'programs' && $visualPage === 'index.html' ? 'programs' : '' ?>"
                    sandbox="allow-scripts allow-same-origin"></iframe>
            </div>
            <aside class="editor-inspector" aria-label="Modification de l’objet">
                <h2 id="editor-selection">Sélectionner un objet</h2>
                <p id="editor-instructions">Cliquez sur un texte, une image ou un bouton dans la page.</p>
                <p id="editor-event-link" hidden><a href="pages.php?file=data%2Fevents.json">Modifier cet événement dans l’agenda →</a></p>
                <div id="editor-structure" hidden>
                    <label for="editor-hierarchy">Hiérarchie de la sélection</label>
                    <select id="editor-hierarchy"></select>
                    <button type="button" id="editor-delete" class="editor-danger">Supprimer cet objet</button>
                </div>
                <form id="editor-section-form" class="admin-form" hidden>
                    <h3>Nouvelle section</h3>
                    <label>Contenu
                        <select name="template"><option value="text">Titre et texte</option><option value="text-image">Titre, texte et image</option><option value="text-button">Titre, texte et bouton</option><option value="text-image-button">Titre, texte, image et bouton</option></select>
                    </label>
                    <label>Emplacement
                        <select name="position"><option value="after">Après la section sélectionnée</option><option value="before">Avant la section sélectionnée</option><option value="end">En bas de la page</option></select>
                    </label>
                    <button type="submit">Créer la section en brouillon</button>
                    <button type="button" id="editor-cancel-section" class="editor-secondary">Annuler</button>
                </form>
                <form id="editor-form" class="admin-form" hidden>
                    <?= $csrf ?>
                    <div id="editor-text-field" hidden><label>Texte<textarea name="text" rows="5" maxlength="5000"></textarea></label></div>
                    <div id="editor-link-field" hidden><label>Destination du lien<input name="href" maxlength="2048" placeholder="Page, adresse web ou #section"></label></div>
                    <div id="editor-image-field" hidden>
                        <img id="editor-image-preview" alt="Image sélectionnée">
                        <label class="editor-upload" for="editor-image">Modifier l’image</label>
                        <input id="editor-image" name="image" type="file" accept="image/jpeg,image/png,image/webp,image/gif">
                        <label>Texte alternatif<input name="alt" maxlength="500"></label>
                        <small>JPG, PNG, WebP ou GIF, 10 Mo maximum.</small>
                    </div>
                    <details id="editor-colors" open>
                        <summary>Couleurs</summary>
                        <div class="editor-settings">
                            <div id="editor-text-color-field">
                                <label for="editor-text-color">Couleur du texte</label>
                                <div class="editor-color-row">
                                    <input type="color" data-color-field="text_color" aria-label="Choisir la couleur du texte">
                                    <input id="editor-text-color" name="text_color" pattern="#[0-9a-fA-F]{6}" maxlength="7" placeholder="Par défaut">
                                </div>
                            </div>
                            <div>
                                <label for="editor-background-color">Couleur de fond</label>
                                <div class="editor-color-row">
                                    <input type="color" data-color-field="background_color" aria-label="Choisir la couleur de fond">
                                    <input id="editor-background-color" name="background_color" pattern="#[0-9a-fA-F]{6}" maxlength="7" placeholder="Par défaut">
                                </div>
                            </div>
                            <small>Choisissez une couleur ou saisissez son code hexadécimal (#RRGGBB). Videz le champ pour retrouver la couleur d’origine.</small>
                        </div>
                    </details>
                    <details id="editor-typography" open>
                        <summary>Typographie</summary>
                        <div class="editor-settings">
                            <label>Police<select name="font_family"><option value="">Par défaut</option><option value="system">Système</option><option value="arial">Arial</option><option value="montserrat">Montserrat</option><option value="georgia">Georgia</option><option value="times">Times New Roman</option><option value="verdana">Verdana</option><option value="tahoma">Tahoma</option><option value="trebuchet">Trebuchet MS</option><option value="courier">Courier New</option><option value="abril">Abril Fatface</option><option value="cal">Cal Sans</option></select></label>
                            <label>Taille de police (px)<input type="number" name="font_size" min="8" max="180" step="1" placeholder="Par défaut"></label>
                            <div class="editor-settings-row">
                                <label>Épaisseur<select name="font_weight"><option value="">Par défaut</option><option value="normal">Normal</option><option value="bold">Gras</option></select></label>
                                <label>Style<select name="font_style"><option value="">Par défaut</option><option value="normal">Normal</option><option value="italic">Italique</option></select></label>
                            </div>
                            <label>Décoration<select name="text_decoration"><option value="">Par défaut</option><option value="none">Aucune</option><option value="underline">Souligné</option><option value="line-through">Barré</option><option value="underline line-through">Souligné et barré</option></select></label>
                            <label>Surlignage<select name="highlight"><option value="">Par défaut</option><option value="transparent">Aucun</option><option value="#fff08a">Jaune</option><option value="#ffc6d5">Rose</option><option value="#bce8ff">Bleu</option><option value="#c9f2d3">Vert</option><option value="#ffd4aa">Orange</option></select></label>
                            <label>Alignement<select name="text_align"><option value="">Par défaut</option><option value="left">À gauche</option><option value="center">Centré</option><option value="right">À droite</option><option value="justify">Justifié</option></select></label>
                        </div>
                    </details>
                    <details id="editor-dimensions">
                        <summary>Dimensions</summary>
                        <div class="editor-settings">
                            <div class="editor-settings-row editor-width-row">
                                <label>Largeur<input type="number" name="width_value" min="1" max="100" step="1" placeholder="Auto"></label>
                                <label>Unité<select name="width_unit"><option value="%">%</option><option value="px">px</option></select></label>
                            </div>
                            <div class="editor-settings-row">
                                <label>Hauteur (px)<input type="number" name="height" min="0" max="2400" step="1" placeholder="Auto"></label>
                                <label>Type<select name="height_mode"><option value="">Par défaut</option><option value="minimum">Minimale</option><option value="fixed">Fixe</option></select></label>
                            </div>
                            <label>Espacement intérieur (px)<input type="number" name="padding" min="0" max="240" step="1" placeholder="Par défaut"></label>
                            <small>Videz un réglage pour retrouver sa valeur initiale.</small>
                        </div>
                    </details>
                    <button type="button" id="editor-cancel-preview" class="editor-secondary" hidden>Annuler les modifications en cours</button>
                    <button type="submit" id="editor-save">Enregistrer le brouillon</button>
                </form>
                <div class="editor-inspector-footer">
                    <button type="button" class="editor-secondary" id="editor-menu" hidden>Ouvrir le menu du site</button>
                    <a href="index.php">Retour au tableau de bord</a>
                    <?php if ($visualPage === 'index.html'): ?><a href="pages.php?file=data%2Fevents.json">Gérer les événements de l’agenda</a><?php endif ?>
                </div>
            </aside>
        </div>
    <?php elseif ($view === 'pages' && $file === 'data/events.json' && is_string($source)): ?>
        <?php require __DIR__ . '/agenda-view.php'; ?>
        <p><a href="index.php">Retour au tableau de bord</a></p>

    <?php elseif ($view === 'pages'): ?>
        <?php if (is_string($source) && isset($files[$file])): ?>
            <p>L’enregistrement applique la modification à la page et conserve une copie privée de la version précédente.</p>
            <form method="post" class="admin-panel admin-form">
                <?= $csrf ?><input type="hidden" name="version" value="<?= escape($version) ?>">
                <label>Contenu <?= str_ends_with($file, '.json') ? 'JSON' : 'HTML' ?><textarea name="source" rows="24" required spellcheck="false"><?= escape($source) ?></textarea></label>
                <div class="admin-links"><button type="submit">Enregistrer</button>
                <?php if (str_ends_with($file, '.html')): ?><a href="../<?= rawurlencode($file) ?>">Voir la page</a><?php endif ?></div>
            </form>
        <?php else: ?><p>Choisissez une page dans le tableau de bord.</p><?php endif ?>
        <p><a href="index.php">Retour au tableau de bord</a></p>
    <?php endif ?>
</main>
</body>
</html>

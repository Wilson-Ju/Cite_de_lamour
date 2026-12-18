<?php
declare(strict_types=1);
namespace CiteDeLamour\Admin;

require_once __DIR__ . '/store.php';
require_once __DIR__ . '/auth.php';
require_once __DIR__ . '/providers.php';
require_once __DIR__ . '/editor.php';
require_once __DIR__ . '/uploads.php';
require_once __DIR__ . '/home-editor.php';
require_once dirname(__DIR__) . '/events.php';
require_once __DIR__ . '/agenda.php';

function adminPath(): string
{
    return rtrim(dirname($_SERVER['SCRIPT_NAME'] ?? '/admin/index.php'), '/') . '/';
}

function go(string $route): never
{
    header('Location: ' . adminPath() . $route, true, 303);
    exit;
}

function escape(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function requestLimit(\PDO $db, string $action, int $allowance = 12): void
{
    if (!limit($db, $action . ':' . ($_SERVER['REMOTE_ADDR'] ?? ''), $allowance, 900)) {
        throw new \DomainException('Trop de tentatives. Réessayez dans quelques minutes.');
    }
}

$root = dirname(__DIR__, 2);
$config = is_file($root . '/config/admin.php') ? require $root . '/config/admin.php' : [];
$config = is_array($config) ? $config : [];
$baseUrl = rtrim($config['url'] ?? '', '/') . '/';
$secure = str_starts_with($baseUrl, 'https://') || !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
header('Cache-Control: no-store');
if (parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH) === rtrim(adminPath(), '/')) {
    $query = $_SERVER['QUERY_STRING'] ?? '';
    header('Location: ' . adminPath() . ($query === '' ? '' : '?' . $query), true, 308);
    exit;
}
header('Referrer-Policy: no-referrer');
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
ini_set('session.use_strict_mode', '1');
session_name('cite_admin');
session_set_cookie_params([
    'path' => adminPath(),
    'secure' => $secure, 'httponly' => true, 'samesite' => 'Lax',
]);
session_start();

try {
    $db = database($root);
} catch (\Throwable $exception) {
    error_log('Admin : stockage indisponible (' . get_class($exception) . ').');
    http_response_code(503);
    header('Content-Type: text/plain; charset=utf-8');
    exit('L’administration est momentanément indisponible.');
}
$user = null;
if (isset($_SESSION['account_id'])) {
    $user = account($db, (int) $_SESSION['account_id']);
    if (!$user || (int) $user['version'] !== (int) ($_SESSION['version'] ?? 0)
        || time() - ($_SESSION['active_at'] ?? 0) > 1800 || time() - ($_SESSION['signed_at'] ?? 0) > 28800) {
        $_SESSION = [];
        session_regenerate_id(true);
        $user = null;
    } else {
        $_SESSION['active_at'] = time();
    }
}
$_SESSION['csrf'] ??= bin2hex(random_bytes(32));
$view = basename($_SERVER['SCRIPT_NAME'] ?? '', '.php');
$error = '';
$notice = $_SESSION['notice'] ?? '';
unset($_SESSION['notice']);
$file = is_string($_GET['file'] ?? null) ? $_GET['file'] : '';
$pending = $_SESSION['pending'] ?? null;
if ($pending && ($pending['expires'] < time() || ($pending['mode'] === 'secondary' && !$user))) {
    unset($_SESSION['pending'], $_SESSION['challenge']);
    $pending = null;
}
if (in_array($view, ['pages', 'deconnexion', 'accueil', 'editeur'], true) && !$user) go('index.php');
$files = $user ? editableFiles($root) : [];
$visualPage = null;
if (in_array($view, ['accueil', 'editeur'], true)) {
    $requested = $view === 'accueil' ? 'index.html' : ($_GET['page'] ?? '');
    if (!is_string($requested) || !str_ends_with($requested, '.html') || !isset($files[$requested])) go('index.php');
    $visualPage = $requested;
    if (isset($_GET['image']) || isset($_GET['api']) || ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
        visualEditorApi($root, (int) $user['id'], $visualPage);
    }
}
if ($view === 'verification' && !$pending) go('index.php');
if ($user && in_array($view, ['inscription', 'mot-de-passe-oublie'], true)) go('index.php');

$source = $file && isset($files[$file]) ? file_get_contents($root . '/public/' . $file) : false;
$version = is_string($source) ? hash('sha256', $source) : '';

if ($view === 'reinitialisation' && isset($_GET['jeton'])) {
    $token = $_GET['jeton'];
    unset($_SESSION['reset_digest']);
    if (is_string($token) && preg_match('/^[a-f0-9]{64}$/D', $token)) {
        $_SESSION['reset_digest'] = hash('sha256', $token);
    }
    go('reinitialisation.php');
}
$resetDigest = $_SESSION['reset_digest'] ?? '';
$resetAccount = null;
if ($view === 'reinitialisation' && $resetDigest !== '') {
    $resetAccount = query($db, 'SELECT accounts.username FROM resets JOIN accounts ON accounts.id = resets.account_id
        WHERE resets.token_hash = ? AND resets.expires > ? AND accounts.email_verified = 1',
        [$resetDigest, time()])->fetch(\PDO::FETCH_ASSOC) ?: null;
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    try {
        if (!hash_equals($_SESSION['csrf'], input('csrf'))) throw new \DomainException('La session du formulaire a expiré. Réessayez.');
        $action = input('action');
        switch ($view) {
            case 'index':
                if ($user) {
                    if ($action !== 'secondary') throw new \DomainException('Action inconnue.');
                    if ($user['email_verified'] && $user['phone_verified']) go('index.php');
                    startConfirmation('secondary', $user);
                }
                requestLimit($db, 'login');
                $username = trim(input('username'));
                $password = input('password');
                $match = query($db, 'SELECT * FROM accounts WHERE username = ?', [$username])->fetch(\PDO::FETCH_ASSOC);
                $hash = $match['password_hash'] ?? '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';
                if (strlen($password) > 72 || !password_verify($password, $hash) || !$match) {
                    throw new \DomainException('Nom d’utilisateur ou mot de passe incorrect.');
                }
                startConfirmation('login', $match);

            case 'inscription':
                requestLimit($db, 'registration', 6);
                $name = trim(input('username'));
                $emailAddress = trim(input('email'));
                $phone = preg_replace('/[ ().-]/', '', trim(input('phone')));
                if (preg_match('/^[2-9]\d{9}$/D', $phone)) $phone = '+1' . $phone;
                if (preg_match('/^1[2-9]\d{9}$/D', $phone)) $phone = '+' . $phone;
                if (!preg_match('/^[A-Za-z0-9_.-]{3,40}$/D', $name) || strlen($emailAddress) > 254
                    || !filter_var($emailAddress, FILTER_VALIDATE_EMAIL) || !preg_match('/^\+[1-9]\d{7,14}$/D', $phone)) {
                    throw new \DomainException('Vérifiez votre nom d’utilisateur, votre courriel et votre numéro de téléphone.');
                }
                if (!passwordAccepted(input('password'))) throw new \DomainException('Le mot de passe doit contenir au moins 12 caractères et au plus 72 octets.');
                requireRegistrationAccess($config, $emailAddress, $phone);
                if (query($db, 'SELECT 1 FROM accounts WHERE username = ? OR email = ? OR phone = ?', [$name, $emailAddress, $phone])->fetchColumn()) {
                    throw new \DomainException('Une de ces coordonnées est déjà utilisée.');
                }
                startConfirmation('register', [
                    'username' => $name, 'email' => $emailAddress, 'phone' => $phone,
                    'password_hash' => password_hash(input('password'), PASSWORD_DEFAULT),
                ]);

            case 'verification':
                if ($action === 'send') {
                    if ($pending['mode'] === 'register') {
                        $recipient = $pending['recipient'];
                        requireRegistrationAccess($config, $recipient['email'], $recipient['phone']);
                    }
                    $channel = input('channel');
                    sendChallenge($db, $root, $config, $pending, $channel);
                    $_SESSION['notice'] = $channel === 'email' ? 'Le code a été envoyé par courriel.' : 'Le code a été envoyé par SMS.';
                    go('verification.php');
                }
                if ($action === 'verify') {
                    requestLimit($db, 'verify', 30);
                    verifyChallenge($db, $config, $pending);
                }
                throw new \DomainException('Action inconnue.');

            case 'mot-de-passe-oublie':
                requestLimit($db, 'forgot', 6);
                $emailAddress = trim(input('email'));
                if (strlen($emailAddress) > 254 || !filter_var($emailAddress, FILTER_VALIDATE_EMAIL)) {
                    throw new \DomainException('Saisissez une adresse courriel valide.');
                }
                $match = query($db, 'SELECT id, username, email FROM accounts WHERE email = ? AND email_verified = 1', [$emailAddress])->fetch(\PDO::FETCH_ASSOC);
                if ($match && limit($db, 'reset-mail:' . strtolower($emailAddress), 3, 3600)) {
                    $linkHost = parse_url($baseUrl, PHP_URL_HOST);
                    if ($linkHost && (str_starts_with($baseUrl, 'https://')
                        || (str_starts_with($baseUrl, 'http://') && in_array($linkHost, ['localhost', '127.0.0.1'], true)))) {
                        $token = bin2hex(random_bytes(32));
                        $digest = hash('sha256', $token);
                        query($db, 'INSERT INTO resets VALUES (?, ?, ?)', [$digest, $match['id'], time() + 1800]);
                        try {
                            email($root, $match['email'], 'Réinitialisation de votre mot de passe – Cité de l’amour',
                                "Bonjour {$match['username']},\n\nVous avez demandé à réinitialiser le mot de passe de votre compte d’administration.\n\n" .
                                "Pour choisir votre nouveau mot de passe, ouvrez ce lien :\n" .
                                $baseUrl . 'reinitialisation.php?jeton=' . $token .
                                "\n\nCe lien personnel est valable 30 minutes et peut être utilisé une seule fois.\n\n" .
                                "Si vous n’êtes pas à l’origine de cette demande, vous pouvez ignorer ce courriel.\n\nCité de l’amour");
                        } catch (\Throwable $deliveryError) {
                            query($db, 'DELETE FROM resets WHERE token_hash = ?', [$digest]);
                            error_log('Admin : courriel de réinitialisation indisponible.');
                        }
                    }
                }
                $_SESSION['notice'] = 'Si cette adresse correspond à un compte avec un courriel confirmé, un lien de réinitialisation lui sera envoyé.';
                go('mot-de-passe-oublie.php');

            case 'reinitialisation':
                requestLimit($db, 'reset');
                if (!$resetAccount || !hash_equals($resetDigest, input('reset_digest'))) {
                    throw new \DomainException('Le lien est invalide ou a expiré.');
                }
                $password = input('password');
                if (!passwordAccepted($password) || $password !== input('confirm_password')) {
                    throw new \DomainException('Saisissez deux mots de passe identiques de 12 caractères au minimum et de 72 octets au maximum.');
                }
                if (!resetPassword($db, $resetDigest, password_hash($password, PASSWORD_DEFAULT))) {
                    throw new \DomainException('Le lien est invalide ou a expiré.');
                }
                $_SESSION = [];
                session_regenerate_id(true);
                $_SESSION['notice'] = 'Mot de passe modifié. Vous pouvez vous connecter.';
                go('index.php');

            case 'deconnexion':
                $_SESSION = [];
                $parameters = session_get_cookie_params();
                setcookie(session_name(), '', [
                    'expires' => time() - 3600, 'path' => $parameters['path'],
                    'secure' => $parameters['secure'], 'httponly' => true, 'samesite' => 'Lax',
                ]);
                session_destroy();
                go('index.php');

            case 'pages':
                $version = input('version');
                if ($file === 'data/events.json' && is_string($source)) {
                    if (!in_array($action, ['save-event', 'add-event', 'delete-event'], true)) throw new \DomainException('Choisissez une action dans le formulaire de l’agenda.');
                    $eventId = saveAgendaEvent($root, $source, $version, $action);
                    $_SESSION['notice'] = $action === 'delete-event' ? 'Événement retiré de l’agenda.' : 'Événement publié.';
                    go('pages.php?file=data%2Fevents.json' . ($action === 'delete-event' ? '' : '&event=' . rawurlencode($eventId)));
                }
                $newSource = $source = input('source');
                savePage($root, $file, $version, $newSource);
                $_SESSION['notice'] = 'Modifications enregistrées sur le site.';
                go('pages.php?file=' . rawurlencode($file));
        }
    } catch (\DomainException $exception) {
        $error = $exception->getMessage();
    } catch (\Throwable $exception) {
        error_log('Admin : opération indisponible (' . get_class($exception) . ').');
        $error = 'L’opération est momentanément indisponible. Réessayez dans quelques instants.';
    }
}

require __DIR__ . '/view.php';

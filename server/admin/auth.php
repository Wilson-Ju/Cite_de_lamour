<?php
declare(strict_types=1);
namespace CiteDeLamour\Admin;

function input(string $field): string
{
    $value = $_POST[$field] ?? '';
    return is_string($value) ? $value : '';
}

function isLocalDevelopment(array $config): bool
{
    $loopback = ['localhost', '127.0.0.1', '::1', '[::1]'];
    return PHP_SAPI === 'cli-server'
        && in_array(parse_url($config['url'] ?? '', PHP_URL_HOST), $loopback, true)
        && in_array(parse_url('http://' . ($_SERVER['HTTP_HOST'] ?? ''), PHP_URL_HOST), $loopback, true)
        && in_array($_SERVER['SERVER_NAME'] ?? '', $loopback, true)
        && in_array($_SERVER['REMOTE_ADDR'] ?? '', $loopback, true);
}

function requireRegistrationAccess(array $config, string $email, string $phone): void
{
    if (($config['allow_local_registration'] ?? false) === true && isLocalDevelopment($config)) return;
    foreach ($config['registration_contacts'] ?? [] as $contact) {
        if (strcasecmp($email, $contact['email'] ?? '') === 0 && $phone === ($contact['phone'] ?? '')) return;
    }
    throw new \DomainException('L’inscription à l’administration est réservée à l’équipe du site. Demandez à l’équipe d’autoriser vos coordonnées.');
}

function startConfirmation(string $mode, array $recipient): never
{
    if ($mode !== 'register') unset($recipient['password_hash']);
    session_regenerate_id(true);
    unset($_SESSION['challenge']);
    $_SESSION['pending'] = ['mode' => $mode, 'recipient' => $recipient, 'expires' => time() + 1800];
    go('verification.php');
}

function signIn(array $account, string $notice = ''): never
{
    session_regenerate_id(true);
    $_SESSION = [
        'account_id' => (int) $account['id'], 'version' => (int) $account['version'],
        'active_at' => time(), 'signed_at' => time(), 'csrf' => bin2hex(random_bytes(32)), 'notice' => $notice,
    ];
    go('index.php');
}

function passwordAccepted(string $password): bool
{
    // Keep the full password within the byte limit of bcrypt.
    return strlen($password) <= 72 && !str_contains($password, "\0") && preg_match_all('/./us', $password) >= 12;
}

function channels(string $root, array $config, array $pending): array
{
    $choices = [];
    foreach (['email' => mailReady($root), 'phone' => smsReady($config)] as $channel => $ready) {
        if (!$ready) continue;
        $flag = $channel === 'email' ? 'email_verified' : 'phone_verified';
        $verified = !empty($pending['recipient'][$flag]);
        if ($pending['mode'] === 'register' || ($pending['mode'] === 'login' && $verified)
            || ($pending['mode'] === 'secondary' && !$verified)) $choices[] = $channel;
    }
    return $choices;
}

function sendChallenge(\PDO $db, string $root, array $config, array $pending, string $channel): void
{
    if (!in_array($channel, channels($root, $config, $pending), true)) {
        throw new \DomainException('Choisissez un moyen de confirmation disponible.');
    }
    $previous = $_SESSION['challenge'] ?? [];
    if (($previous['next_send'] ?? 0) > time()) throw new \DomainException('Attendez une minute avant de demander un nouveau code.');
    $destination = $pending['recipient'][$channel];
    if (!limit($db, 'code:' . $channel . ':' . strtolower($destination), 5, 3600)
        || !limit($db, 'code-ip:' . ($_SERVER['REMOTE_ADDR'] ?? ''), 12, 3600)) {
        throw new \DomainException('Trop de demandes de code. Réessayez plus tard.');
    }
    $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    deliverCode($root, $config, $channel, $pending['recipient'], $code);
    $_SESSION['challenge'] = [
        'channel' => $channel, 'hash' => hash_hmac('sha256', $code, $_SESSION['csrf']),
        'expiry' => time() + 600, 'attempts' => 0, 'next_send' => time() + 60,
    ];
}

function verifyChallenge(\PDO $db, array $config, array $pending): never
{
    $code = trim(input('code'));
    $issued = $_SESSION['challenge'] ?? [];
    if (($issued['expiry'] ?? 0) <= time() || ($issued['attempts'] ?? 0) >= 5) {
        throw new \DomainException('Le code a expiré ou a atteint sa limite d’essais. Demandez un nouveau code.');
    }
    $_SESSION['challenge']['attempts']++;
    if (!preg_match('/^\d{6}$/D', $code) || !hash_equals($issued['hash'], hash_hmac('sha256', $code, $_SESSION['csrf']))) {
        throw new \DomainException('Le code est incorrect.');
    }
    unset($_SESSION['challenge'], $_SESSION['pending']);
    $recipient = $pending['recipient'];
    $flag = $issued['channel'] === 'email' ? 'email_verified' : 'phone_verified';
    if ($pending['mode'] === 'register') {
        requireRegistrationAccess($config, $recipient['email'], $recipient['phone']);
        try {
            query($db, 'INSERT INTO accounts (username, email, phone, password_hash, email_verified, phone_verified)
                VALUES (?, ?, ?, ?, ?, ?)', [$recipient['username'], $recipient['email'], $recipient['phone'],
                $recipient['password_hash'], (int) ($flag === 'email_verified'), (int) ($flag === 'phone_verified')]);
        } catch (\PDOException $error) {
            if ($error->getCode() !== '23000') throw $error;
            $_SESSION['notice'] = 'Une de ces coordonnées est déjà utilisée. Connectez-vous ou recommencez l’inscription.';
            go('inscription.php');
        }
        $created = account($db, (int) $db->lastInsertId());
        signIn($created, 'Votre compte a été créé et votre identité a été confirmée.');
    }
    $current = account($db, (int) $recipient['id']);
    if (!$current || (int) $current['version'] !== (int) $recipient['version']) {
        $_SESSION['notice'] = 'Recommencez votre connexion.';
        go('index.php');
    }
    if ($pending['mode'] === 'secondary') {
        query($db, "UPDATE accounts SET {$flag} = 1 WHERE id = ?", [$current['id']]);
        $_SESSION['notice'] = 'Coordonnées confirmées.';
        go('index.php');
    }
    signIn($current);
}

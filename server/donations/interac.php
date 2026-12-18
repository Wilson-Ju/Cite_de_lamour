<?php
declare(strict_types=1);

namespace CiteDeLamour\Donations;

/**
 * Validate the public receiving instructions. Nothing is sent or stored here.
 * Environment values override local configuration only when explicitly set.
 */
function normalizeInteracConfig(mixed $configuration, array $environment = []): ?array
{
    if (!is_array($configuration)) {
        return null;
    }

    $values = $configuration;
    foreach ([
        'DONATION_INTERAC_EMAIL' => 'recipient_email',
        'DONATION_INTERAC_RECIPIENT' => 'recipient_name',
    ] as $variable => $field) {
        if (array_key_exists($variable, $environment) && $environment[$variable] !== false) {
            $values[$field] = $environment[$variable];
        }
    }

    $autodeposit = $values['autodeposit'] ?? null;
    if (array_key_exists('DONATION_INTERAC_AUTODEPOSIT', $environment)
        && $environment['DONATION_INTERAC_AUTODEPOSIT'] !== false) {
        $raw = $environment['DONATION_INTERAC_AUTODEPOSIT'];
        if (!is_string($raw)) {
            return null;
        }
        $raw = strtolower(trim($raw));
        if (!in_array($raw, ['true', 'false', 'unknown'], true)) {
            return null;
        }
        $autodeposit = $raw === 'unknown' ? null : $raw === 'true';
    }
    if (!is_bool($autodeposit) && $autodeposit !== null) {
        return null;
    }

    $email = $values['recipient_email'] ?? null;
    $name = $values['recipient_name'] ?? null;
    if (!is_string($email) || !is_string($name)) {
        return null;
    }

    // Reject control/format characters and extra lines instead of hiding them.
    foreach ([$email, $name] as $value) {
        if (preg_match('//u', $value) !== 1
            || preg_match('/[\p{C}\p{Zl}\p{Zp}]/u', $value) !== 0) {
            return null;
        }
    }
    $email = trim($email);
    $name = preg_replace('/^\s+|\s+$/u', '', $name);
    if ($email === '' || strlen($email) > 254
        || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
        return null;
    }
    if ($name === '' || preg_match_all('/./us', $name) > 160) {
        return null;
    }

    return [
        'method' => 'interac',
        'currency' => 'CAD',
        'recipient' => ['name' => $name, 'email' => $email],
        'autodeposit' => $autodeposit,
    ];
}

/** Build the HTTP result without reading configuration files or global input. */
function interacResponse(string $method, mixed $configuration, array $environment = []): array
{
    if (!in_array($method, ['GET', 'HEAD'], true)) {
        return [
            'status' => 405,
            'headers' => ['Allow' => 'GET, HEAD'],
            'body' => [
                'ok' => false,
                'code' => 'method_not_allowed',
                'message' => 'Méthode non autorisée.',
            ],
        ];
    }

    $instructions = normalizeInteracConfig($configuration, $environment);
    if ($instructions === null) {
        return [
            'status' => 503,
            'headers' => [],
            'body' => [
                'ok' => false,
                'code' => 'donation_not_configured',
                'message' => 'Les coordonnées pour les dons par virement Interac ne sont pas encore disponibles. Contactez l’église pour faire un don.',
            ],
        ];
    }

    return [
        'status' => 200,
        'headers' => [],
        'body' => ['ok' => true] + $instructions,
    ];
}

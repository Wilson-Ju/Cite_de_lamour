<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require dirname(__DIR__, 2) . '/server/donations/interac.php';

use function CiteDeLamour\Donations\interacResponse;
use function CiteDeLamour\Donations\normalizeInteracConfig;

// Only fictional fixtures are used. No real configuration or donor data is read.
$base = [
    'recipient_email' => 'receiving@example.invalid',
    'recipient_name' => 'Église de démonstration',
    'autodeposit' => null,
];
$checks = 0;
function check(bool $condition, string $label): void
{
    global $checks;
    $checks++;
    if (!$condition) {
        fwrite(STDERR, "Échec : {$label}\n");
        exit(1);
    }
}

$valid = normalizeInteracConfig($base);
check($valid !== null && $valid['currency'] === 'CAD' && $valid['autodeposit'] === null, 'coordonnées valides, dépôt inconnu');
check($valid['recipient'] === ['name' => $base['recipient_name'], 'email' => $base['recipient_email']], 'coordonnées exactes');
foreach ([true, false, null] as $value) {
    check(normalizeInteracConfig(array_replace($base, ['autodeposit' => $value]))['autodeposit'] === $value, 'booléens et valeur inconnue conservés');
}
foreach ([[], null, false, 'invalid', ['recipient_email' => $base['recipient_email']]] as $configuration) {
    check(normalizeInteracConfig($configuration) === null, 'configuration absente ou mal formée');
}
foreach ([
    ['recipient_email' => ''],
    ['recipient_email' => ['receiving@example.invalid']],
    ['recipient_email' => 'invalid-address'],
    ['recipient_email' => "receiving@example.invalid\r\nother@example.invalid"],
    ['recipient_email' => str_repeat('a', 250) . '@example.invalid'],
    ['recipient_name' => ''],
    ['recipient_name' => " \u{00A0} "],
    ['recipient_name' => ['Nom']],
    ['recipient_name' => "Nom\nAutre nom"],
    ['recipient_name' => "Nom\u{200B}"],
    ['recipient_name' => "Nom\u{202E}abc"],
    ['recipient_name' => "Nom\u{2028}abc"],
    ['recipient_name' => "\xC3\x28"],
    ['recipient_name' => str_repeat('é', 161)],
    ['autodeposit' => 'false'],
    ['autodeposit' => 1],
    ['autodeposit' => []],
] as $invalid) {
    check(normalizeInteracConfig(array_replace($base, $invalid)) === null, 'valeur invalide rejetée');
}
check(normalizeInteracConfig(array_replace($base, ['recipient_name' => str_repeat('é', 160)])) !== null, 'limite de nom en caractères Unicode');
check(normalizeInteracConfig(array_replace($base, ['recipient_name' => '  Église test  ']))['recipient']['name'] === 'Église test', 'espaces extérieurs retirés');

$override = [
    'DONATION_INTERAC_EMAIL' => 'alternate@example.invalid',
    'DONATION_INTERAC_RECIPIENT' => 'Bénéficiaire de test',
    'DONATION_INTERAC_AUTODEPOSIT' => 'false',
];
$result = normalizeInteracConfig($base, $override);
check($result['recipient'] === ['name' => 'Bénéficiaire de test', 'email' => 'alternate@example.invalid'], 'priorité aux variables définies');
check($result['autodeposit'] === false, 'chaîne false ne devient pas true');
check(normalizeInteracConfig([], $override) !== null, 'configuration entièrement par environnement');
check(normalizeInteracConfig($base, ['DONATION_INTERAC_EMAIL' => false]) === $valid, 'variable absente conserve configuration locale');
check(normalizeInteracConfig($base, ['DONATION_INTERAC_EMAIL' => '']) === null, 'variable vide explicite ne réutilise pas une ancienne adresse');
foreach (['true' => true, 'false' => false, 'unknown' => null] as $input => $expected) {
    check(normalizeInteracConfig($base, ['DONATION_INTERAC_AUTODEPOSIT' => $input])['autodeposit'] === $expected, 'dépôt automatique par environnement');
}
foreach (['', 'yes', '0', '1', 'null', [], true, null] as $invalid) {
    check(normalizeInteracConfig($base, ['DONATION_INTERAC_AUTODEPOSIT' => $invalid]) === null, 'statut de dépôt environnement invalide');
}

$response = interacResponse('GET', $base + ['unused_secret' => 'not-public']);
check($response['status'] === 200 && $response['body'] === ['ok' => true] + $valid, 'réponse publique limitée aux coordonnées');
check(interacResponse('HEAD', $base)['status'] === 200, 'HEAD autorisé');
check(interacResponse('GET', [])['status'] === 503, 'configuration manquante indisponible');
check(interacResponse('GET', [])['body']['code'] === 'donation_not_configured', 'code indisponibilité stable');
foreach (['POST', 'PUT', 'DELETE', 'OPTIONS'] as $method) {
    $response = interacResponse($method, $base);
    check($response['status'] === 405 && $response['headers']['Allow'] === 'GET, HEAD', 'méthode avec écriture refusée');
    check(!isset($response['body']['recipient']), 'aucune coordonnée dans une réponse de méthode invalide');
}

echo "Interac : {$checks} vérifications réussies, sans envoi ni accès à une configuration réelle.\n";

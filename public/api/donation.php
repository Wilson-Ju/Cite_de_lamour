<?php
declare(strict_types=1);

require dirname(__DIR__, 2) . '/server/donations/interac.php';

use function CiteDeLamour\Donations\interacResponse;

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$configuration = [];
$environment = [];
if (in_array($method, ['GET', 'HEAD'], true)) {
    $configurationPath = dirname(__DIR__, 2) . '/config/donations.php';
    if (is_file($configurationPath)) {
        // Configuration must return data; never expose accidental output.
        ob_start();
        try {
            $configuration = (static function (string $path): mixed {
                return require $path;
            })($configurationPath);
        } catch (Throwable $exception) {
            $configuration = null;
        } finally {
            ob_end_clean();
        }
    }
    foreach (['DONATION_INTERAC_EMAIL', 'DONATION_INTERAC_RECIPIENT', 'DONATION_INTERAC_AUTODEPOSIT'] as $variable) {
        $environment[$variable] = getenv($variable);
    }
}

$result = interacResponse($method, $configuration, $environment);
http_response_code($result['status']);
foreach ($result['headers'] as $name => $value) {
    header($name . ': ' . $value);
}
if ($method !== 'HEAD') {
    echo json_encode($result['body'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
}

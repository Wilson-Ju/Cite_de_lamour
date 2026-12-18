<?php
declare(strict_types=1);

use function CiteDeLamour\Mail\sendContactMessage;

require_once dirname(__DIR__) . '/mail/contact.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function contactResponse(int $status, string $message): never
{
    http_response_code($status);
    echo json_encode(['ok' => $status === 200, 'sent' => $status === 200, 'message' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    header('Allow: POST');
    contactResponse(405, 'Méthode non autorisée.');
}

$fields = [];
foreach (['fullName' => 120, 'phone' => 32, 'email' => 254, 'message' => 4000] as $field => $limit) {
    $value = $_POST[$field] ?? '';
    if (!is_string($value) || strlen($value) > 4 * $limit) {
        contactResponse(422, 'Un des champs est invalide ou trop long.');
    }
    $length = preg_match_all('/./us', $value);
    if ($length === false || $length > $limit) {
        contactResponse(422, 'Un des champs est invalide ou trop long.');
    }
    $fields[$field] = trim($value);
}

$name = $fields['fullName'];
$phone = $fields['phone'];
$email = $fields['email'];
$message = $fields['message'];

if ($name === '' || preg_match('/[\r\n\x00]/', $name) || $message === '') {
    contactResponse(422, 'Indiquez votre nom complet et votre message.');
}
if ($phone === '' && $email === '') {
    contactResponse(422, 'Indiquez un numéro de téléphone ou une adresse courriel.');
}
if ($phone !== '' && !preg_match('/^(?:\+?1)?\d{10}$/D', preg_replace('/[ ()-]/', '', $phone))) {
    contactResponse(422, 'Le numéro de téléphone est invalide.');
}
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    contactResponse(422, 'L’adresse courriel est invalide.');
}

try {
    sendContactMessage($name, $phone, $email, $message);
} catch (\Throwable $error) {
    error_log('Formulaire de contact : envoi SMTP impossible (' . get_class($error) . ').');
    contactResponse(503, 'L’envoi est momentanément indisponible. Réessayez ou utilisez le lien « Écrire par courriel ».');
}

contactResponse(200, 'Votre message a été envoyé. Merci de nous avoir contactés.');

<?php
use function CiteDeLamour\Mail\sendSmtpMessage;

require_once dirname(__DIR__) . '/mail/smtp.php';

header('Content-Type: application/json; charset=utf-8');

function respond($ok, $message, $extra = []) {
  echo json_encode(array_merge([
    'ok' => $ok,
    'message' => $message
  ], $extra), JSON_UNESCAPED_UNICODE);
  exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
  respond(false, 'Méthode non autorisée.');
}

// Champs
$prenom = trim($_POST['prenom'] ?? '');
$nom = trim($_POST['nom'] ?? '');
$telephone = trim($_POST['telephone'] ?? '');
$courriel = trim($_POST['courriel'] ?? '');
$departement = trim($_POST['departement'] ?? '');

if ($prenom === '' || $nom === '' || $departement === '') {
  respond(false, 'Veuillez remplir tous les champs obligatoires (*)');
}

// Au moins un des deux (téléphone ou courriel) doit être rempli
if ($telephone === '' && $courriel === '') {
  respond(false, 'Veuillez remplir au moins un des champs : Téléphone ou Courriel.');
}

// Validation du format du téléphone si rempli
if ($telephone !== '') {
  $cleanedPhone = preg_replace('/[\s\-\(\)]/', '', $telephone);
  if (!preg_match('/^1?\d{10}$/', $cleanedPhone)) {
    respond(false, 'Format de téléphone invalide.');
  }
}

// Validation du format du courriel si rempli
if ($courriel !== '' && !filter_var($courriel, FILTER_VALIDATE_EMAIL)) {
  respond(false, 'Format de courriel invalide.');
}

// Backup log
$logDir = dirname(__DIR__, 2) . '/storage/logs';
if (!is_dir($logDir)) @mkdir($logDir, 0755, true);
$logFile = $logDir . "/join-departement.log";

$body =
"Prénom : {$prenom}\n" .
"Nom : {$nom}\n" .
"Téléphone : {$telephone}\n" .
"Courriel : {$courriel}\n" .
"Département : {$departement}\n\n" .
"Date : " . date('Y-m-d H:i:s') . "\n" .
"IP : " . ($_SERVER['REMOTE_ADDR'] ?? 'unknown') . "\n";

$recorded = @file_put_contents($logFile, "-----\n" . $body . "\n", FILE_APPEND | LOCK_EX) !== false;

$sent = false;
try {
  sendSmtpMessage(
    'cyrille.beal@citedelamour.com',
    'Nouvelle demande pour rejoindre un département',
    $body,
    'Cité de l’amour — Demande de département',
    $courriel,
    $prenom . ' ' . $nom
  );
  $sent = true;
} catch (\Throwable $error) {
  error_log('Demande de département : envoi SMTP impossible (' . get_class($error) . ').');
}

if ($sent) {
  respond(true, "Demande envoyée ✅", ['sent' => true]);
} elseif ($recorded) {
  respond(true, "L'envoi par courriel est indisponible : votre demande a été enregistrée ✅", ['sent' => false]);
} else {
  respond(false, "Votre demande n'a pas pu être enregistrée. Veuillez réessayer plus tard.", ['sent' => false]);
}

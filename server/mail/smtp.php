<?php
declare(strict_types=1);

namespace CiteDeLamour\Mail;

use PHPMailer\PHPMailer\PHPMailer;

function sendSmtpMessage(string $recipient, string $subject, string $body, string $senderName, string $replyEmail = '', string $replyName = ''): void
{
    $root = dirname(__DIR__, 2);
    $path = $root . '/config/mail.php';
    if (!is_file($path)) {
        throw new \RuntimeException('Configuration SMTP manquante.');
    }

    $config = require $path;
    $user = $config['smtp_user'] ?? '';
    $password = $config['smtp_pass'] ?? '';
    if (!is_string($user) || !filter_var($user, FILTER_VALIDATE_EMAIL)
        || !is_string($password) || trim($password) === '') {
        throw new \RuntimeException('Identifiants SMTP incomplets.');
    }

    require_once $root . '/vendor/autoload.php';
    $mail = new PHPMailer(true);
    $mail->isSMTP();
    $mail->SMTPAuth = true;
    $mail->Host = $config['smtp_host'] ?? 'smtp.gmail.com';
    $mail->Port = (int) ($config['smtp_port'] ?? 587);
    $mail->SMTPSecure = $mail->Port === 465 ? PHPMailer::ENCRYPTION_SMTPS : PHPMailer::ENCRYPTION_STARTTLS;
    $mail->Username = $user;
    $mail->Password = $password;
    $mail->Timeout = 10;
    $mail->Timelimit = 15;
    $mail->CharSet = 'UTF-8';
    $mail->setFrom($user, $senderName);
    $mail->addAddress($recipient);
    if ($replyEmail !== '') {
        $mail->addReplyTo($replyEmail, $replyName);
    }
    $mail->Subject = $subject;
    $mail->Body = $body;
    if (!$mail->send()) {
        throw new \RuntimeException('Le serveur SMTP a refusé le message.');
    }
}

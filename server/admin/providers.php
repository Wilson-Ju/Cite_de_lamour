<?php
declare(strict_types=1);
namespace CiteDeLamour\Admin;

function httpPost(string $url, array $data, ?string $credentials = null): array
{
    $handle = curl_init($url);
    curl_setopt_array($handle, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => http_build_query($data),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 4,
        CURLOPT_TIMEOUT => 10,
    ]);
    if ($credentials !== null) {
        curl_setopt($handle, CURLOPT_USERPWD, $credentials);
        curl_setopt($handle, CURLOPT_HTTPAUTH, CURLAUTH_BASIC);
    }
    $response = curl_exec($handle);
    $status = curl_getinfo($handle, CURLINFO_RESPONSE_CODE);
    curl_close($handle);
    if (!is_string($response) || $status < 200 || $status >= 300) {
        throw new \RuntimeException('Service externe indisponible.');
    }
    return json_decode($response, true, 16, JSON_THROW_ON_ERROR);
}

function mailReady(string $root): bool
{
    return is_file($root . '/config/mail.php') && is_file($root . '/vendor/autoload.php');
}

function smsReady(array $config): bool
{
    return preg_match('/^AC[0-9a-fA-F]{32}$/D', $config['twilio_account_sid'] ?? '') === 1
        && !empty($config['twilio_auth_token'])
        && preg_match('/^\+[1-9]\d{7,14}$/D', $config['twilio_from'] ?? '') === 1;
}

function email(string $root, string $to, string $subject, string $body): void
{
    if (!mailReady($root)) throw new \RuntimeException('Courriel indisponible.');
    $settings = require $root . '/config/mail.php';
    require_once $root . '/vendor/autoload.php';
    $mail = new \PHPMailer\PHPMailer\PHPMailer(true);
    $mail->isSMTP();
    $mail->Host = $settings['smtp_host'] ?? 'smtp.gmail.com';
    $mail->Port = (int) ($settings['smtp_port'] ?? 587);
    $mail->SMTPAuth = true;
    $mail->SMTPSecure = $mail->Port === 465 ? 'ssl' : 'tls';
    $mail->Username = $settings['smtp_user'];
    $mail->Password = $settings['smtp_pass'];
    $mail->Timeout = 10;
    $mail->Timelimit = 15;
    $mail->CharSet = 'UTF-8';
    $mail->setFrom($mail->Username, "Cité de l’amour");
    $mail->addAddress($to);
    $mail->Subject = $subject;
    $mail->Body = $body;
    if (!$mail->send()) throw new \RuntimeException('Envoi impossible.');
}

function deliverCode(string $root, array $config, string $channel, array $recipient, string $code): void
{
    $body = "Votre code Cité de l’amour est {$code}. Il expire dans 10 minutes.";
    if ($channel === 'email' && mailReady($root)) {
        email($root, $recipient['email'], 'Code de confirmation', $body);
        return;
    }
    if ($channel === 'phone' && smsReady($config)) {
        $sid = $config['twilio_account_sid'];
        httpPost("https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json", [
            'To' => $recipient['phone'], 'From' => $config['twilio_from'], 'Body' => $body,
        ], $sid . ':' . $config['twilio_auth_token']);
        return;
    }
    throw new \RuntimeException('Canal de confirmation indisponible.');
}

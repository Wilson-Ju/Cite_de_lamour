<?php
declare(strict_types=1);

namespace CiteDeLamour\Mail;

require_once __DIR__ . '/smtp.php';

const CONTACT_ADDRESS = 'cyrille.beal@citedelamour.com';

function sendContactMessage(string $name, string $phone, string $email, string $message): void
{
    sendSmtpMessage(
        CONTACT_ADDRESS,
        "Nouveau message — Cité de l'amour",
        "Nom : {$name}\nTéléphone : {$phone}\nCourriel : {$email}\n\n{$message}",
        "Cité de l'amour — Formulaire de contact",
        $email,
        $name
    );
}

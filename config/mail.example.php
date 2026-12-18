<?php
// Copier vers config/mail.php pour le formulaire de contact et le diagnostic SMTP.
return [
    'smtp_user' => 'votre-adresse@example.com',
    'smtp_pass' => 'votre-mot-de-passe-application',
    'smtp_host' => 'smtp.gmail.com',
    'smtp_port' => 587,
    // Destinataire du diagnostic SMTP uniquement.
    'to_email' => 'destinataire@example.com',
];

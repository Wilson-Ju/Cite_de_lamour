<?php
// Copier vers config/donations.php, puis renseigner les coordonnées validées
// par l'église. L'adresse et le nom seront visibles sur la page de don.
// Ne pas ajouter de mot de passe, de réponse de sécurité ni de clé bancaire.
return [
    'recipient_email' => '',
    'recipient_name' => '',
    // true : dépôt automatique ; false : question de sécurité ; null : inconnu.
    'autodeposit' => null,
];

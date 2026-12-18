<?php
declare(strict_types=1);
namespace CiteDeLamour\Events;

function eventDate(mixed $value): ?\DateTimeImmutable
{
    if (!is_string($value) || !preg_match('/^\d{4}-\d{2}-\d{2}$/D', $value)) return null;
    $date = \DateTimeImmutable::createFromFormat('!Y-m-d', $value);
    return $date && $date->format('Y-m-d') === $value ? $date : null;
}

function eventId(mixed $value): string
{
    $id = is_int($value) || is_string($value) ? (string) $value : '';
    return preg_match('/^[a-zA-Z0-9_-]{1,80}$/D', $id) ? $id : '';
}

function eventUrl(array $event): string
{
    $id = eventId($event['id'] ?? null);
    return $id === '' ? '' : 'evenement.php?id=' . rawurlencode($id);
}

function eventTimeInput(mixed $value): string
{
    if (!is_string($value) || !preg_match('/^([01]?\d|2[0-3])\s*[:h]\s*([0-5]\d)$/D', $value, $parts)) return '';
    return str_pad($parts[1], 2, '0', STR_PAD_LEFT) . ':' . $parts[2];
}

function eventDateLabel(\DateTimeImmutable $date): string
{
    $days = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    $months = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    return ucfirst($days[(int) $date->format('w')]) . ' ' . $date->format('j') . ' ' . $months[(int) $date->format('n') - 1] . ' ' . $date->format('Y');
}

function eventPoster(mixed $value): string
{
    if (!is_string($value) || preg_match('/[\x00-\x1f\x7f\\\\]/', $value)) return '';
    if (str_starts_with($value, 'assets/images/') && !str_contains(rawurldecode($value), '../')) return $value;
    return filter_var($value, FILTER_VALIDATE_URL) && preg_match('/^https?:\/\//i', $value) ? $value : '';
}

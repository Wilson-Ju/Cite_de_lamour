<?php
declare(strict_types=1);
require dirname(__DIR__) . '/server/events.php';

use function CiteDeLamour\Events\{eventDate, eventId, eventTimeInput, eventDateLabel, eventPoster};

header('Cache-Control: no-cache');
$id = eventId($_GET['id'] ?? null);
$events = json_decode(file_get_contents(__DIR__ . '/data/events.json'), true);
$event = null;
foreach (is_array($events) ? $events : [] as $entry) {
    if ($id !== '' && is_array($entry) && eventId($entry['id'] ?? null) === $id
        && eventDate($entry['date'] ?? null) && is_string($entry['name'] ?? null) && trim($entry['name']) !== '') {
        $event = $entry;
        break;
    }
}
if (!$event) http_response_code(404);
$pageTitle = $event ? $event['name'] . ' | Cité de l’amour' : 'Événement introuvable | Cité de l’amour';
$escape = static fn (string $value): string => htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
require dirname(__DIR__) . '/server/views/partials/header.php';
?>
<main class="event-detail">
    <div class="event-detail-inner">
        <a class="event-detail-back" href="index.html#evenements">← Retour à l’agenda</a>
        <?php if ($event): ?>
            <?php $date = eventDate($event['date']); $time = eventTimeInput($event['time'] ?? null); $poster = eventPoster($event['image'] ?? null); ?>
            <article class="event-detail-grid">
                <?php if ($poster !== ''): ?>
                    <div class="event-detail-poster"><img src="<?= $escape($poster) ?>" alt="Affiche de <?= $escape($event['name']) ?>"></div>
                <?php endif ?>
                <div>
                    <h1><?= $escape($event['name']) ?></h1>
                    <time class="event-detail-date" datetime="<?= $escape($event['date'] . ($time !== '' ? 'T' . $time : '')) ?>"><?= $escape(eventDateLabel($date) . ($time !== '' ? ' · ' . str_replace(':', ' h ', $time) : '')) ?></time>
                    <?php if (is_string($event['description'] ?? null) && $event['description'] !== ''): ?>
                        <p class="event-detail-description"><?= $escape($event['description']) ?></p>
                    <?php endif ?>
                </div>
            </article>
        <?php else: ?>
            <h1>Événement introuvable</h1>
            <p>Consultez l’agenda pour retrouver les prochains événements de la Cité de l’amour.</p>
        <?php endif ?>
    </div>
</main>
<?php require dirname(__DIR__) . '/server/views/partials/footer.php'; ?>

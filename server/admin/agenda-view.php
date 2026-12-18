<?php
declare(strict_types=1);
namespace CiteDeLamour\Admin;

use function CiteDeLamour\Events\{eventDate, eventId, eventTimeInput, eventDateLabel, eventPoster, eventUrl};

$records = agendaRecords($source);
$selectedId = eventId(($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' ? input('event_id') : ($_GET['event'] ?? null));
$selectedIndex = agendaIndex($records, $selectedId);
$selectedEvent = $selectedIndex !== null ? $records[$selectedIndex] : [];
$editPoster = eventPoster($selectedEvent['image'] ?? null);
$editing = $selectedIndex !== null;
$formValues = ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' && input('action') !== 'delete-event'
    ? ['name' => input('event_title'), 'date' => input('event_date'), 'time' => input('event_time'), 'description' => input('event_description')]
    : $selectedEvent;
$today = (new \DateTimeImmutable('now', new \DateTimeZone('America/Toronto')))->format('Y-m-d');
$agendaRoute = 'pages.php?file=data%2Fevents.json';
$upcoming = [];
$otherEvents = [];
foreach ($records as $record) {
    if (!is_array($record) || eventId($record['id'] ?? null) === '') continue;
    if (eventDate($record['date'] ?? null) && $record['date'] >= $today) $upcoming[] = $record;
    else $otherEvents[] = $record;
}
usort($upcoming, static fn ($a, $b) => strcmp($a['date'] . eventTimeInput($a['time'] ?? null), $b['date'] . eventTimeInput($b['time'] ?? null)));
?>
<p>Planifiez les événements ponctuels et publiez leur affiche, leur date et leur page de détail. Les programmes hebdomadaires se gèrent séparément.</p>
<div class="agenda-admin-layout">
    <section class="agenda-admin-list" aria-label="Liste des événements">
        <div class="agenda-admin-heading"><h2>Événements</h2><a class="agenda-admin-new" href="<?= escape($agendaRoute) ?>">+ Ajouter</a></div>
        <?php foreach (['À venir' => $upcoming, 'Passés ou à compléter' => $otherEvents] as $label => $group): ?>
            <h3><?= escape($label) ?> (<?= count($group) ?>)</h3>
            <?php if (!$group): ?><p class="agenda-admin-empty">Aucun événement.</p><?php endif ?>
            <ul class="agenda-admin-items">
            <?php foreach ($group as $record):
                $recordId = eventId($record['id']);
                $poster = eventPoster($record['image'] ?? null);
                $date = eventDate($record['date'] ?? null);
                $time = eventTimeInput($record['time'] ?? null);
                ?>
                <li>
                    <a href="<?= escape($agendaRoute . '&event=' . rawurlencode($recordId)) ?>" <?= $recordId === $selectedId ? 'aria-current="page"' : '' ?>>
                        <span class="agenda-admin-thumb"><?php if ($poster !== ''): ?><img src="<?= escape(str_starts_with($poster, 'assets/') ? '../' . $poster : $poster) ?>" alt="" loading="lazy"><?php endif ?></span>
                        <span><strong><?= escape((string) ($record['name'] ?? 'Événement')) ?></strong><small><?= escape($date ? eventDateLabel($date) . ($time !== '' ? ' · ' . str_replace(':', ' h ', $time) : '') : 'Date à compléter') ?></small></span>
                    </a>
                </li>
            <?php endforeach ?>
            </ul>
        <?php endforeach ?>
    </section>
    <section class="admin-panel agenda-admin-editor">
        <h2><?= $editing ? 'Modifier l’événement' : 'Ajouter un événement' ?></h2>
        <form method="post" enctype="multipart/form-data" class="admin-form">
            <?= $csrf ?>
            <input type="hidden" name="version" value="<?= escape($version) ?>">
            <input type="hidden" name="action" value="save-event">
            <input type="hidden" name="event_id" value="<?= escape($editing ? $selectedId : '') ?>">
            <label>Titre de l’événement<input name="event_title" required maxlength="160" value="<?= escape((string) ($formValues['name'] ?? '')) ?>"></label>
            <div class="agenda-admin-date">
                <label>Date<input type="date" name="event_date" required value="<?= escape(eventDate($formValues['date'] ?? null) ? $formValues['date'] : '') ?>"></label>
                <label>Heure à Québec<input type="time" name="event_time" required value="<?= escape(eventTimeInput($formValues['time'] ?? null)) ?>"></label>
            </div>
            <div class="agenda-admin-poster">
                <?php if ($editPoster !== ''): ?><img src="<?= escape(str_starts_with($editPoster, 'assets/') ? '../' . $editPoster : $editPoster) ?>" alt="Affiche actuelle"><?php endif ?>
                <label><?= $editPoster !== '' ? 'Remplacer l’affiche' : 'Affiche de l’événement' ?><input type="file" name="image" accept="image/jpeg,image/png,image/webp,image/gif" <?= $editPoster === '' ? 'required' : '' ?>></label>
                <small>JPG, PNG, WebP ou GIF, 10 Mo maximum.</small>
            </div>
            <label>Description pour la page de détail<textarea name="event_description" rows="6" maxlength="5000"><?= escape((string) ($formValues['description'] ?? '')) ?></textarea></label>
            <?php if ($editing && eventDate($selectedEvent['date'] ?? null)): ?>
                <div class="agenda-admin-links"><a href="../<?= escape(eventUrl($selectedEvent)) ?>" target="_blank" rel="noopener">Voir la page de l’événement ↗</a></div>
            <?php else: ?><p>Le lien vers la page de l’événement sera créé automatiquement à la publication.</p><?php endif ?>
            <button type="submit">Publier l’événement</button>
        </form>
        <?php if ($editing): ?>
            <form method="post" class="agenda-admin-remove" onsubmit="return confirm('Retirer cet événement de l’agenda et sa page publique ?')">
                <?= $csrf ?><input type="hidden" name="version" value="<?= escape($version) ?>"><input type="hidden" name="action" value="delete-event"><input type="hidden" name="event_id" value="<?= escape($selectedId) ?>">
                <button type="submit">Retirer l’événement</button>
            </form>
        <?php endif ?>
    </section>
</div>

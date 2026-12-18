<?php
declare(strict_types=1);
namespace CiteDeLamour\Admin;

use function CiteDeLamour\Events\{eventDate, eventId, eventTimeInput, eventPoster};

function agendaRecords(string $source): array
{
    $events = json_decode($source, true, 64, JSON_THROW_ON_ERROR);
    if (!is_array($events) || !array_is_list($events)) throw new \DomainException('Le fichier de l’agenda doit contenir une liste d’événements.');
    return $events;
}

function agendaIndex(array $events, string $id): ?int
{
    if ($id === '') return null;
    foreach ($events as $index => $event) {
        if (is_array($event) && eventId($event['id'] ?? null) === $id) return $index;
    }
    return null;
}

function saveAgendaEvent(string $root, string $source, string $version, string $action): string
{
    $events = agendaRecords($source);
    $id = eventId(input('event_id'));
    $index = agendaIndex($events, $id);
    if (input('event_id') !== '' && $index === null) throw new \DomainException('Cet événement est introuvable.');
    $newImage = null;
    try {
        if ($action === 'delete-event') {
            if ($index === null) throw new \DomainException('Choisissez un événement.');
            array_splice($events, $index, 1);
        } else {
            $title = trim(input('event_title'));
            $date = trim(input('event_date'));
            $time = eventTimeInput(input('event_time'));
            $description = trim(input('event_description'));
            if ($title === '' || mb_strlen($title) > 160 || !eventDate($date) || $time === '' || mb_strlen($description) > 5000) {
                throw new \DomainException('Vérifiez le titre, la date, l’heure et la description de l’événement.');
            }
            $event = $index === null ? ['id' => bin2hex(random_bytes(12))] : $events[$index];
            $poster = eventPoster($event['image'] ?? null);
            $directory = $root . '/public/assets/images/evenements';
            $upload = uploadEditorImage($directory);
            if ($upload !== null) {
                $newImage = $directory . '/' . $upload;
                if (!chmod($newImage, 0644)) throw new \RuntimeException('Publication de l’affiche impossible.');
                $poster = 'assets/images/evenements/' . $upload;
            }
            if ($poster === '') throw new \DomainException('Ajoutez l’affiche de l’événement.');
            $event = array_replace($event, [
                'name' => $title, 'date' => $date, 'time' => str_replace(':', 'h', $time),
                'description' => $description, 'image' => $poster,
            ]);
            if ($index === null) $events[] = $event;
            else $events[$index] = $event;
            $id = eventId($event['id']);
        }
        $json = json_encode($events, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR) . "\n";
        savePage($root, 'data/events.json', $version, $json);
        return $id;
    } catch (\Throwable $error) {
        if ($newImage !== null) @unlink($newImage);
        throw $error;
    }
}

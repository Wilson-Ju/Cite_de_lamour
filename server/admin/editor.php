<?php
declare(strict_types=1);
namespace CiteDeLamour\Admin;

function editableFiles(string $root): array
{
    $files = [];
    foreach (glob($root . '/public/*.html') ?: [] as $path) {
        $name = basename($path);
        if (!preg_match('/^[a-z0-9_-]+\.html$/D', $name) || $name === 'gestion-images.html' || is_link($path)) continue;
        $title = str_replace(['-', '_'], ' ', basename($name, '.html'));
        $files[$name] = $name === 'index.html' ? 'Accueil' : ucfirst($title);
    }
    foreach (['events' => 'Agenda', 'programs' => 'Programmes', 'departments' => 'Départements', 'images' => 'Images du site'] as $id => $title) {
        $name = "data/{$id}.json";
        if (is_file($root . '/public/' . $name) && !is_link($root . '/public/' . $name)) $files[$name] = $title;
    }
    return $files;
}

function savePage(string $root, string $file, string $version, string $source): void
{
    $files = editableFiles($root);
    $visual = $file === 'data/home-content.json' || (preg_match('~^data/pages/([a-z0-9_-]+)\.json$~D', $file, $matches)
        && isset($files[$matches[1] . '.html']));
    if ((!array_key_exists($file, $files) && !$visual) || strlen($source) > 12 * 1024 * 1024) {
        throw new \DomainException('Fichier ou taille invalide.');
    }
    if (str_ends_with($file, '.json')) {
        try {
            $value = json_decode($source, false, 64, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            throw new \DomainException('Le JSON est invalide.');
        }
        if (($visual || $file === 'data/images.json') ? !$value instanceof \stdClass : !is_array($value)) {
            throw new \DomainException('La structure du fichier JSON ne correspond pas au contenu attendu.');
        }
        if (is_array($value) && array_filter($value, static fn ($row) => !$row instanceof \stdClass)) {
            throw new \DomainException('Chaque entrée doit être un objet JSON.');
        }
    } elseif (!preg_match('/<html\b/i', $source) || str_contains($source, '<?')) {
        throw new \DomainException('Le document doit être une page HTML complète, sans balise PHP.');
    }

    $directory = $root . '/storage/admin';
    $lock = fopen($directory . '/editor.lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX)) throw new \RuntimeException('Éditeur indisponible.');
    $temporary = null;
    try {
        $path = $root . '/public/' . $file;
        $before = file_get_contents($path);
        if ($before === false || !hash_equals(hash('sha256', $before), $version)) {
            throw new \DomainException('Le contenu a changé depuis l’ouverture de la page. Copiez vos modifications avant de la recharger.');
        }
        $backup = $directory . '/revisions';
        if (!is_dir($backup) && !@mkdir($backup, 0700, true) && !is_dir($backup)) {
            throw new \RuntimeException('Sauvegarde indisponible.');
        }
        $revision = $backup . '/' . str_replace('/', '_', $file) . '.' . gmdate('Ymd-His') . '.' . bin2hex(random_bytes(5));
        if (file_put_contents($revision, $before, LOCK_EX) !== strlen($before)) {
            throw new \RuntimeException('Sauvegarde indisponible.');
        }
        // Temporary file stays private and on the same filesystem as public/.
        $temporary = tempnam($directory, 'publish-');
        if ($temporary === false || file_put_contents($temporary, $source, LOCK_EX) !== strlen($source)
            || !chmod($temporary, fileperms($path) & 0777)
            || !@rename($temporary, $path)) {
            throw new \RuntimeException('Publication impossible.');
        }
        $temporary = null;
    } finally {
        if (is_string($temporary) && is_file($temporary)) @unlink($temporary);
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

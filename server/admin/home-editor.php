<?php
declare(strict_types=1);
namespace CiteDeLamour\Admin;

function visualContentFile(string $page): string
{
    return $page === 'index.html' ? 'data/home-content.json' : 'data/pages/' . basename($page, '.html') . '.json';
}

function visualEditorRoute(string $page): string
{
    return $page === 'index.html' ? 'accueil.php' : 'editeur.php?page=' . rawurlencode($page);
}

function homeDraftDirectory(string $root, int $accountId, string $page): string
{
    $directory = $page === 'index.html' ? $root . '/storage/admin/home-drafts/' . $accountId
        : $root . '/storage/admin/page-drafts/' . $accountId . '/' . basename($page, '.html');
    if (!is_dir($directory) && !@mkdir($directory, 0700, true) && !is_dir($directory)) {
        throw new \RuntimeException('Stockage du brouillon indisponible.');
    }
    return $directory;
}

function homeAssetName(string $name): bool
{
    return preg_match('/^[a-f0-9]{32}\.(?:jpg|png|webp|gif)$/D', $name) === 1;
}

function homeLink(string $value): string
{
    $value = trim($value);
    if ($value === '' || strlen($value) > 2048 || preg_match('/[\x00-\x20\x7f\\\\]/', $value) || str_starts_with($value, '//')
        || (preg_match('/^[a-z][a-z0-9+.-]*:/i', $value) && !preg_match('/^(?:https?|mailto|tel):/i', $value))) {
        throw new \DomainException('Saisissez une adresse de lien valide (HTTP, HTTPS, courriel, téléphone ou lien relatif).');
    }
    return $value;
}

function visualKey(string $key): bool
{
    return preg_match('/^[a-z][a-z0-9_.-]{1,120}$/D', $key) === 1;
}

function visualStyleChanges(string $json): array
{
    if ($json === '') return [];
    try {
        $values = json_decode($json, false, 8, JSON_THROW_ON_ERROR);
    } catch (\JsonException) {
        throw new \DomainException('Réglages de style invalides.');
    }
    if (!$values instanceof \stdClass) throw new \DomainException('Réglages de style invalides.');
    $enums = [
        'fontFamily' => ['system', 'arial', 'montserrat', 'georgia', 'times', 'verdana', 'tahoma', 'trebuchet', 'courier', 'abril', 'cal'],
        'fontWeight' => ['normal', 'bold'], 'fontStyle' => ['normal', 'italic'],
        'decoration' => ['none', 'underline', 'line-through', 'underline line-through'],
        'align' => ['left', 'center', 'right', 'justify'], 'heightMode' => ['minimum', 'fixed'],
    ];
    $ranges = ['fontSize' => [8, 180], 'height' => [0, 2400], 'padding' => [0, 240]];
    $styles = [];
    foreach ((array) $values as $key => $value) {
        $valid = false;
        if (isset($enums[$key])) $valid = $value === null || in_array($value, $enums[$key], true);
        elseif (isset($ranges[$key])) $valid = $value === null || (is_int($value) && $value >= $ranges[$key][0] && $value <= $ranges[$key][1]);
        elseif ($key === 'highlight') $valid = $value === null || $value === 'transparent' || (is_string($value) && preg_match('/^#[a-f0-9]{6}$/iD', $value));
        elseif (in_array($key, ['color', 'backgroundColor'], true)) $valid = $value === null || (is_string($value) && preg_match('/^#[a-f0-9]{6}$/iD', $value));
        elseif ($key === 'width') {
            $valid = $value === null || (is_string($value) && preg_match('/^(\d{1,4})(%|px)$/D', $value, $parts)
                && (int) $parts[1] >= 1 && (int) $parts[1] <= ($parts[2] === '%' ? 100 : 2400));
        }
        if (!$valid) throw new \DomainException('Vérifiez les dimensions, les couleurs et les réglages de typographie.');
        $styles[$key] = $value;
    }
    return $styles;
}

function homeDraftChange(string $directory, array $previous): array
{
    $kind = input('kind');
    $styles = visualStyleChanges(input('styles'));
    if ($styles !== []) $previous['style'] = array_replace($previous['style'] ?? [], $styles);
    if ($kind === 'image') {
        $alt = trim(input('alt'));
        if (mb_strlen($alt) > 500) throw new \DomainException('Le texte alternatif est trop long.');
        $asset = uploadEditorImage($directory);
        return array_replace($previous, ['alt' => $alt], $asset === null ? [] : ['asset' => $asset]);
    }
    if (!in_array($kind, ['text', 'headline', 'lines', 'link', 'link-lines', 'url', 'block'], true)) {
        throw new \DomainException('Type de contenu invalide.');
    }
    $change = [];
    if ($kind !== 'url' && $kind !== 'block') {
        $text = str_replace(["\r\n", "\r"], "\n", trim(input('text')));
        if ($text === '' || mb_strlen($text) > 5000 || str_contains($text, "\0")) {
            throw new \DomainException('Saisissez un texte de 1 à 5 000 caractères.');
        }
        $change['text'] = $text;
    }
    if (in_array($kind, ['link', 'link-lines', 'url'], true)) $change['href'] = homeLink(input('href'));
    return array_replace($previous, $change);
}

function writeHomeDraft(string $path, array $draft): void
{
    $temporary = tempnam(dirname($path), 'draft-');
    try {
        $json = json_encode($draft, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
        if ($temporary === false || file_put_contents($temporary, $json) !== strlen($json) || !@rename($temporary, $path)) {
            throw new \RuntimeException('Enregistrement du brouillon impossible.');
        }
    } finally {
        if (is_string($temporary) && is_file($temporary)) @unlink($temporary);
    }
}

function cleanHomeDraftImages(string $directory, array $changes): void
{
    $used = array_column($changes, 'asset');
    foreach (scandir($directory) ?: [] as $name) {
        if (homeAssetName($name) && !in_array($name, $used, true)) @unlink($directory . '/' . $name);
    }
}

function publishHomeDraft(string $root, string $directory, array $draft, array $published, string $page): void
{
    $newImages = [];
    try {
        foreach ($draft['changes'] as $key => $change) {
            if (($change['deleted'] ?? false) === true) unset($change['asset']);
            if (isset($change['asset'])) {
                $name = $change['asset'];
                if (!homeAssetName($name) || !is_file($directory . '/' . $name)) throw new \DomainException('Une image du brouillon est introuvable.');
                $imageDirectory = $root . '/public/assets/images/editeur';
                if (!is_dir($imageDirectory) && !@mkdir($imageDirectory, 0755, true) && !is_dir($imageDirectory)) {
                    throw new \RuntimeException('Dossier de publication indisponible.');
                }
                $destination = $imageDirectory . '/' . $name;
                if (file_exists($destination)) throw new \RuntimeException('Nom d’image déjà utilisé.');
                $newImages[] = $destination;
                if (!copy($directory . '/' . $name, $destination)) throw new \RuntimeException('Publication de l’image impossible.');
                $change['image'] = 'assets/images/editeur/' . $name;
                unset($change['asset']);
            }
            if (isset($change['style'])) $change['style'] = array_replace($published[$key]['style'] ?? [], $change['style']);
            $published[$key] = array_replace($published[$key] ?? [], $change);
        }
        $contents = json_encode((object) $published, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR) . "\n";
        savePage($root, visualContentFile($page), $draft['base'], $contents);
    } catch (\Throwable $error) {
        foreach ($newImages as $image) @unlink($image);
        throw $error;
    }
}

function visualEditorApi(string $root, int $accountId, string $page): never
{
    $directory = homeDraftDirectory($root, $accountId, $page);
    if (isset($_GET['image']) && $_SERVER['REQUEST_METHOD'] === 'GET') {
        $name = $_GET['image'];
        if (!is_string($name) || !homeAssetName($name) || !is_file($directory . '/' . $name)) {
            http_response_code(404);
            exit;
        }
        $mime = array_search(pathinfo($name, PATHINFO_EXTENSION), EDITOR_UPLOAD_TYPES, true);
        header('Content-Type: ' . $mime);
        readfile($directory . '/' . $name);
        exit;
    }
    header('Content-Type: application/json; charset=utf-8');
    $lock = fopen($directory . '/lock', 'c');
    try {
        if (!$lock || !flock($lock, LOCK_EX)) throw new \RuntimeException('Brouillon indisponible.');
        $publishedSource = file_get_contents($root . '/public/' . visualContentFile($page));
        if ($publishedSource === false) throw new \RuntimeException('Contenu publié indisponible.');
        $published = json_decode($publishedSource, true, 32, JSON_THROW_ON_ERROR);
        $version = hash('sha256', $publishedSource);
        $path = $directory . '/draft.json';
        $draft = is_file($path) ? json_decode(file_get_contents($path), true, 32, JSON_THROW_ON_ERROR) : ['base' => $version, 'changes' => []];
        $selected = '';
        if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
            if (!hash_equals($_SESSION['csrf'], input('csrf'))) throw new \DomainException('Session expirée. Rechargez l’éditeur.');
            $action = input('action');
            if (in_array($action, ['save', 'delete-object'], true)) {
                $key = input('key');
                if (!visualKey($key) || count($draft['changes']) > 500) {
                    throw new \DomainException('Objet invalide ou trop de modifications.');
                }
                $previous = $draft['changes'][$key] ?? [];
                if ($action === 'save') {
                    $draft['changes'][$key] = homeDraftChange($directory, $previous);
                } else {
                    $descendants = json_decode(input('descendants') ?: '[]', true);
                    if (!is_array($descendants) || !array_is_list($descendants) || count($descendants) > 2000) throw new \DomainException('Sélection de suppression invalide.');
                    foreach ($descendants as $descendant) {
                        if (!is_string($descendant) || !visualKey($descendant)) throw new \DomainException('Sélection de suppression invalide.');
                        unset($draft['changes'][$descendant]);
                    }
                    unset($previous['asset']);
                    $draft['changes'][$key] = array_replace($previous, ['deleted' => true]);
                }
                writeHomeDraft($path, $draft);
                cleanHomeDraftImages($directory, $draft['changes']);
            } elseif ($action === 'add-section') {
                $template = input('template');
                $position = input('position');
                $anchor = input('anchor');
                if (!in_array($template, ['text', 'text-image', 'text-button', 'text-image-button'], true)
                    || !in_array($position, ['before', 'after', 'end'], true) || ($position !== 'end' && !visualKey($anchor))
                    || count($draft['changes']) > 500) {
                    throw new \DomainException('Choisissez le contenu et l’emplacement de la nouvelle section.');
                }
                $selected = 'section.' . bin2hex(random_bytes(12));
                $draft['changes'][$selected] = ['section' => ['template' => $template, 'position' => $position, 'anchor' => $position === 'end' ? '' : $anchor]];
                writeHomeDraft($path, $draft);
            } elseif ($action === 'publish' || $action === 'discard') {
                if ($action === 'publish' && $draft['changes'] !== []) {
                    if (!hash_equals($draft['base'], $version)) throw new \DomainException('Une autre personne a publié une modification. Conservez ou abandonnez votre brouillon avant de recommencer.');
                    publishHomeDraft($root, $directory, $draft, $published, $page);
                }
                if (is_file($path)) unlink($path);
                cleanHomeDraftImages($directory, []);
                $draft['changes'] = [];
            } else {
                throw new \DomainException('Action inconnue.');
            }
        }
        $changes = $draft['changes'];
        foreach ($changes as &$change) {
            if (isset($change['asset'])) {
                $route = visualEditorRoute($page);
                $change['image'] = adminPath() . $route . (str_contains($route, '?') ? '&' : '?') . 'image=' . rawurlencode($change['asset']);
                unset($change['asset']);
            }
        }
        unset($change);
        echo json_encode(['changes' => (object) $changes, 'selected' => $selected], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    } catch (\DomainException $error) {
        http_response_code(400);
        echo json_encode(['error' => $error->getMessage()], JSON_UNESCAPED_UNICODE);
    } catch (\Throwable $error) {
        http_response_code(500);
        error_log('Admin accueil : ' . get_class($error));
        echo json_encode(['error' => 'L’opération est momentanément indisponible.'], JSON_UNESCAPED_UNICODE);
    } finally {
        if (is_resource($lock)) {
            flock($lock, LOCK_UN);
            fclose($lock);
        }
    }
    exit;
}

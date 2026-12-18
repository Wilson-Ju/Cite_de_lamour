<?php
declare(strict_types=1);
namespace CiteDeLamour\Admin;

const EDITOR_UPLOAD_TYPES = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'];

function uploadEditorImage(string $directory): ?string
{
    $upload = $_FILES['image'] ?? null;
    if (!$upload || $upload['error'] === UPLOAD_ERR_NO_FILE) return null;
    if ($upload['error'] !== UPLOAD_ERR_OK || $upload['size'] < 1 || $upload['size'] > 10 * 1024 * 1024) {
        throw new \DomainException('Choisissez une image de 10 Mo maximum.');
    }
    $temporary = $upload['tmp_name'];
    $info = @getimagesize($temporary);
    $mime = (new \finfo(FILEINFO_MIME_TYPE))->file($temporary);
    if (!$info || !isset(EDITOR_UPLOAD_TYPES[$mime]) || $info['mime'] !== $mime || $info[0] * $info[1] > 40000000) {
        throw new \DomainException('Choisissez une image JPG, PNG, WebP ou GIF valide (40 mégapixels maximum).');
    }
    if (!is_dir($directory) && !@mkdir($directory, 0755, true) && !is_dir($directory)) {
        throw new \RuntimeException('Stockage de l’image indisponible.');
    }
    $name = bin2hex(random_bytes(16)) . '.' . EDITOR_UPLOAD_TYPES[$mime];
    if (!move_uploaded_file($temporary, $directory . '/' . $name)) throw new \RuntimeException('Impossible de stocker l’image.');
    return $name;
}

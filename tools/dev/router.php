<?php
// PHP's development server uses index.php first; keep the HTML home canonical.
$publicRoot = dirname(__DIR__, 2) . '/public';
$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));
if (preg_match('~(?:^|/)\.~', $path)) {
    http_response_code(404);
    exit;
}
if (substr($path, -1) === '/' && $path !== '/admin/') {
    $index = realpath($publicRoot . $path . 'index.html');
    if ($index && strpos($index, realpath($publicRoot) . DIRECTORY_SEPARATOR) === 0) {
        header('Content-Type: text/html; charset=utf-8');
        readfile($index);
        return true;
    }
}
return false;

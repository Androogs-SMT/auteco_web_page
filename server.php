<?php
/**
 * Router para el servidor embebido de PHP — SOLO pruebas locales, no se despliega.
 * Emula el .htaccess del hosting (archivos reales primero, luego index.html).
 *
 * Uso:  npm run build
 *       php -S localhost:8000 -t dist server.php
 *       → http://localhost:8000  (incluye /api/index.php y /data/motos.json)
 */

$doc  = $_SERVER['DOCUMENT_ROOT'];
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/';
$file = realpath($doc . $path);

// Archivo real dentro del docroot (assets, api/index.php, data/motos.json…).
if ($file && is_file($file) && strpos($file, realpath($doc)) === 0) {
    return false;
}

// Resto de rutas: SPA.
header('Content-Type: text/html; charset=utf-8');
readfile($doc . '/index.html');

<?php
/**
 * API interna del panel /actualizaciones (un solo endpoint).
 *
 *   GET  /api/index.php?action=session     → { autenticado, usuario, csrf }
 *   POST /api/index.php?action=login       → { usuario, clave } (exige CSRF + rate limit)
 *   POST /api/index.php?action=logout      → destruye la sesión
 *   POST /api/index.php?action=guardar     → { slug, nombre, versiones: { i: {precio,bono,descuento} } }
 *   POST /api/index.php?action=restablecer → { slug }
 *
 * Persistencia: ../data/motos.json (overrides que lee el sitio público).
 * Rate limit de login: ./data/intentos.json (interno, bloqueado por .htaccess).
 */
declare(strict_types=1);

ini_set('display_errors', '0');
error_reporting(0);

require __DIR__ . '/config.php';

const DATA_FILE = __DIR__ . '/../data/motos.json';
const DATA_DIR  = __DIR__ . '/data';
const RL_FILE   = DATA_DIR . '/intentos.json';
const LOCK_FILE = DATA_DIR . '/.lock';
const RL_MAX    = 5;    // intentos fallidos
const RL_WIN    = 900;  // ventana: 15 minutos

/* Sesión: cookie HttpOnly + SameSite=Lax + Secure (solo HTTPS). */
session_name('SUMOTO_ACT');
$secure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
if (PHP_VERSION_ID >= 70300) {
    session_set_cookie_params([
        'lifetime' => 0, 'path' => '/', 'domain' => '',
        'secure' => $secure, 'httponly' => true, 'samesite' => 'Lax',
    ]);
} else {
    // Firma clásica (PHP < 7.3): SameSite se anexa al path.
    session_set_cookie_params(0, '/; samesite=Lax', '', $secure, true);
}
session_start();

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));

function out($data, int $code = 200): void {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function bodyIn(): array {
    $b = json_decode((string) file_get_contents('php://input'), true);
    return is_array($b) ? $b : [];
}

function needPost(): void {
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') out(['error' => 'Método no permitido'], 405);
}

function needCsrf(): void {
    $t = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!is_string($t) || !hash_equals((string) $_SESSION['csrf'], $t)) {
        out(['error' => 'Sesión inválida. Recarga la página e intenta de nuevo.'], 403);
    }
}

function needAuth(): void {
    if (empty($_SESSION['usuario'])) out(['error' => 'No hay sesión activa.'], 401);
}

/* JSON helpers + mutex para escritura atómica. */
function leerJSON(string $f): array {
    if (!is_file($f)) return [];
    $j = json_decode((string) file_get_contents($f), true);
    return is_array($j) ? $j : [];
}

/* Overrides de precios: estricto — si el archivo existe pero está corrupto,
   se rechaza la escritura en vez de pisar los datos (restaura un respaldo). */
function leerOverrides(): array {
    if (!is_file(DATA_FILE)) return [];
    $j = json_decode((string) file_get_contents(DATA_FILE), true);
    if (!is_array($j)) out(['error' => 'El archivo de datos está corrupto. Restaura un respaldo de data/motos.json.'], 500);
    return $j;
}

function escribirJSON(string $f, array $data): void {
    $dir = dirname($f);
    if (!is_dir($dir)) @mkdir($dir, 0755, true);
    $tmp = $f . '.tmp';
    if (file_put_contents($tmp, json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)) === false
        || !@rename($tmp, $f)) {
        @unlink($tmp);
        out(['error' => 'No se pudo escribir el archivo de datos. Revisa los permisos de la carpeta data/.'], 500);
    }
}

function mutex(callable $fn) {
    if (!is_dir(DATA_DIR)) @mkdir(DATA_DIR, 0755, true);
    $l = @fopen(LOCK_FILE, 'c');
    if ($l) flock($l, LOCK_EX);
    try { return $fn(); } finally {
        if ($l) { flock($l, LOCK_UN); fclose($l); }
    }
}

/* Rate limit de login: 5 intentos / 15 min por IP. */
function rlIp(): string { return (string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'); }

function rlCheck(): void {
    $r = leerJSON(RL_FILE)[rlIp()] ?? null;
    if ($r && ($r['n'] ?? 0) >= RL_MAX && time() - (int) $r['t'] < RL_WIN) {
        out(['error' => 'Demasiados intentos. Espera unos minutos e intenta de nuevo.'], 429);
    }
}

function rlFail(): void {
    mutex(function () {
        $d = leerJSON(RL_FILE);
        $ip = rlIp();
        $r = $d[$ip] ?? ['n' => 0, 't' => 0];
        $n = (time() - (int) $r['t'] < RL_WIN) ? (int) $r['n'] + 1 : 1;
        $d[$ip] = ['n' => $n, 't' => time()];
        escribirJSON(RL_FILE, $d);
    });
}

function rlOk(): void {
    mutex(function () {
        $d = leerJSON(RL_FILE);
        unset($d[rlIp()]);
        escribirJSON(RL_FILE, $d);
    });
}

$action = (string) ($_GET['action'] ?? '');

switch ($action) {

    case 'session':
        out([
            'autenticado' => !empty($_SESSION['usuario']),
            'usuario'     => $_SESSION['usuario'] ?? null,
            'csrf'        => $_SESSION['csrf'],
        ]);

    case 'login':
        needPost();
        needCsrf();
        rlCheck();
        $b = bodyIn();
        $u = (string) ($b['usuario'] ?? '');
        $c = (string) ($b['clave'] ?? '');
        // Respuesta genérica: no revelar cuál dato falló.
        $ok = ADMIN_USER !== '' && ADMIN_HASH !== ''
            && hash_equals(ADMIN_USER, $u)
            && password_verify($c, ADMIN_HASH);
        if (!$ok) { rlFail(); out(['error' => 'Usuario o contraseña incorrectos'], 401); }
        rlOk();
        session_regenerate_id(true);
        $_SESSION['usuario'] = $u;
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        out(['ok' => true, 'usuario' => $u, 'csrf' => $_SESSION['csrf']]);

    case 'logout':
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $p = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'], (bool) $p['secure'], (bool) $p['httponly']);
        }
        session_destroy();
        out(['ok' => true]);

    case 'guardar':
        needPost();
        needCsrf();
        needAuth();
        $b = bodyIn();
        $slug = (string) ($b['slug'] ?? '');
        if (!preg_match('/^[a-z0-9][a-z0-9-]{0,60}$/', $slug)) out(['error' => 'Modelo inválido'], 422);
        $nombre = trim((string) ($b['nombre'] ?? ''));
        if (strlen($nombre) < 2 || strlen($nombre) > 80) out(['error' => 'El nombre debe tener entre 2 y 80 caracteres'], 422);
        $vers = $b['versiones'] ?? [];
        if (!is_array($vers)) out(['error' => 'Datos de versiones inválidos'], 422);
        $limpio = [];
        foreach ($vers as $i => $o) {
            if (!is_array($o) || !is_numeric($i)) continue;
            $precio = $o['precio'] ?? null;
            if ($precio !== null && (!is_numeric($precio) || $precio < 0 || $precio > 300000000)) {
                out(['error' => 'Precio fuera de rango (0 – 300.000.000)'], 422);
            }
            $bono = $o['bono'] ?? 0;
            if (!is_numeric($bono) || $bono < 0 || $bono > 100000000) {
                out(['error' => 'Bono fuera de rango (0 – 100.000.000)'], 422);
            }
            $des = $o['descuento'] ?? 0;
            if (!is_numeric($des) || $des < 0 || $des > 100) {
                out(['error' => 'Descuento fuera de rango (0 – 100 %)'], 422);
            }
            $promo = $o['promo'] ?? null;
            if ($promo !== null) {
                if (!is_string($promo)) out(['error' => 'Beneficio inválido'], 422);
                $promo = trim($promo);
                if ($promo === '' || strlen($promo) > 60) {
                    out(['error' => 'El beneficio debe tener entre 1 y 60 caracteres'], 422);
                }
            }
            $limpio[(int) $i] = [
                'precio'    => $precio === null ? null : (int) $precio,
                'bono'      => (int) $bono,
                'descuento' => (int) $des,
                'promo'     => $promo,
            ];
        }
        mutex(function () use ($slug, $nombre, $limpio) {
            $d = leerOverrides();
            $d[$slug] = ['nombre' => $nombre, 'versiones' => $limpio, 'actualizado' => date('c')];
            escribirJSON(DATA_FILE, $d);
        });
        out(['ok' => true]);

    case 'restablecer':
        needPost();
        needCsrf();
        needAuth();
        $b = bodyIn();
        $slug = (string) ($b['slug'] ?? '');
        if (!preg_match('/^[a-z0-9][a-z0-9-]{0,60}$/', $slug)) out(['error' => 'Modelo inválido'], 422);
        mutex(function () use ($slug) {
            $d = leerOverrides();
            unset($d[$slug]);
            escribirJSON(DATA_FILE, $d);
        });
        out(['ok' => true]);

    default:
        out(['error' => 'Acción desconocida'], 404);
}

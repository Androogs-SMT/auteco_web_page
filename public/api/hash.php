<?php
/**
 * Generador de hash para config.local.php — USAR UNA VEZ Y BORRAR.
 *
 * Abre en el navegador: /api/hash.php?clave=TU_CONTRASEÑA
 * Copia la línea que devuelve dentro de config.local.php y elimina este archivo.
 */
header('Content-Type: text/plain; charset=utf-8');

$clave = (string) ($_GET['clave'] ?? '');
if ($clave === '') {
    echo "Uso: /api/hash.php?clave=TU_CONTRASEÑA\n";
    echo "Luego copia la línea en config.local.php y BORRA este archivo.\n";
    exit;
}
if (strlen($clave) < 8) {
    echo "La contraseña debe tener mínimo 8 caracteres.\n";
    exit;
}
echo "define('ADMIN_HASH', '" . password_hash($clave, PASSWORD_BCRYPT) . "');\n";

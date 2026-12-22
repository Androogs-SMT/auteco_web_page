<?php
/**
 * Credenciales del panel /actualizaciones.
 *
 * Opción A (recomendada): define las variables de entorno en cPanel
 *   ADMIN_USER = usuario del panel
 *   ADMIN_HASH = hash bcrypt de la contraseña (generarlo con api/hash.php)
 *
 * Opción B: crea config.local.php junto a este archivo (está en .gitignore):
 *   <?php
 *   define('ADMIN_USER', 'admin');
 *   define('ADMIN_HASH', '$2y$10$...');
 *
 * Genera ADMIN_HASH abriendo /api/hash.php?clave=TU_CONTRASEÑA una vez en el
 * servidor y borra hash.php después. Sin credenciales el login siempre falla.
 */

$__local = __DIR__ . '/config.local.php';
if (is_file($__local)) require_once $__local;

if (!defined('ADMIN_USER')) define('ADMIN_USER', getenv('ADMIN_USER') ?: '');
if (!defined('ADMIN_HASH')) define('ADMIN_HASH', getenv('ADMIN_HASH') ?: '');

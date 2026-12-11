<?php
declare(strict_types=1);
// ELECTRIC · punct de intrare API. Nu conține date sau parole.
// Caută automat folderul privat „electric-private/server” în folderele părinte
// (merge și din htdocs, și dintr-un subfolder, ex. htdocs/nou).
//
// Doar dacă folderul electric-private NU se află lângă htdocs, scrieți mai jos calea lui completă,
// de exemplu: $electricPrivate = '/home/contul-meu/electric-private';
$electricPrivate = '';

if ($electricPrivate !== '' && is_file(rtrim($electricPrivate, '/') . '/server/api.php')) {
    require rtrim($electricPrivate, '/') . '/server/api.php';
    exit;
}
for ($dir = __DIR__, $i = 0; $i < 5; $dir = dirname($dir), $i++) {
    if (is_file($dir . '/electric-private/server/api.php')) {
        require $dir . '/electric-private/server/api.php';
        exit;
    }
}
http_response_code(503);
header('Content-Type: application/json; charset=utf-8');
echo '{"error":"Lipsește folderul electric-private/server. Copiați folderul „server” în electric-private (lângă htdocs)."}';

<?php
// Utilitar de linie de comandă pentru IT (opțional). Rulare: php electric-private/server/admin.php <comandă>
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require __DIR__ . '/lib/core.php';
require __DIR__ . '/lib/boot.php';
require __DIR__ . '/lib/validation.php';
try {
    $command = $argv[1] ?? '';
    boot($command !== 'install');
    if ($command === 'install') { install_database(); echo "Schema MariaDB/MySQL este pregătită.\n"; exit; }
    if ($command === 'check') { echo jencode(database_report()) . "\n"; exit; }
    if ($command === 'backup') { echo 'Copie completă: ' . write_backup() . "\n"; exit; }
    if ($command === 'smtp-pending') {
        echo jencode(rows("SELECT request_key,offer_id,recipient,status,created_at FROM deliveries WHERE status IN ('pending','uncertain') ORDER BY created_at")) . "\n"; exit;
    }
    if ($command === 'smtp-resolve') {
        require __DIR__ . '/lib/mail.php';
        echo 'Confirmă rezultatul după verificarea jurnalului SMTP. Descrie verificarea (nu include parole): ';
        $note = trim((string)fgets(STDIN));
        resolve_mail_delivery($argv[2] ?? '', $argv[3] ?? '', $note);
        echo "Rezultatul a fost actualizat și înregistrat în istoric. Nu s-a trimis niciun e-mail.\n"; exit;
    }
    if ($command === 'reset-password') {
        $username = strtolower(trim($argv[2] ?? ''));
        $u = first('SELECT * FROM users WHERE username=?', $username);
        if (!$u) throw new RuntimeException('Utilizator inexistent.');
        echo "Introduce parola nouă (12–256 caractere).\nParola: ";
        $one = rtrim((string)fgets(STDIN), "\r\n"); echo 'Repetă parola: '; $two = rtrim((string)fgets(STDIN), "\r\n");
        if (!hash_equals($one, $two) || mb_strlen($one) < 12 || mb_strlen($one) > 256) throw new RuntimeException('Parolele nu corespund sau lungimea nu este validă.');
        atomic(function () use ($u, $one) {
            sql('UPDATE users SET password=? WHERE id=?', secure_password_hash($one), $u['id']);
            sql('DELETE FROM sessions WHERE user_id=?', $u['id']);
            audit($u, 'Parolă resetată de IT', 'Utilitar local de administrare');
        });
        echo "Parola a fost schimbată. Sesiunile anterioare au fost închise.\n"; exit;
    }
    echo "ELECTRIC " . APP_VERSION . " · administrare\nphp admin.php install|check|backup|reset-password nume.utilizator|smtp-pending|smtp-resolve cheie accepted|failed\n";
} catch (Throwable $e) { fwrite(STDERR, $e->getMessage() . "\n"); exit(1); }

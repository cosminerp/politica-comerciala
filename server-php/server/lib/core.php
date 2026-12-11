<?php
declare(strict_types=1);
/**
 * ELECTRIC · Politică comercială — nucleul serverului.
 * Erori, JSON, identificatori, acces la baza MariaDB/MySQL, tranzacții, sesiuni și criptare.
 * Aceeași bază de date și același config.php ca versiunea 0.31.0.
 */

const APP_VERSION = '2.27.0';
const DATA_COMPAT_VERSION = '0.31.0'; // formatul datelor și al exporturilor rămâne cel din 0.31.0
const MAX_TRANSFER = 52428800;

final class ApiError extends RuntimeException
{
    public function __construct(string $message, public int $status = 400)
    {
        parent::__construct($message);
    }
}

function fail(string $message, int $status = 400): never
{
    throw new ApiError($message, $status);
}

function jencode(mixed $value): string
{
    return json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
}

function decode(string $json, bool $assoc = true): mixed
{
    return json_decode($json, $assoc, 70, JSON_THROW_ON_ERROR);
}

function now_iso(): string
{
    return gmdate('Y-m-d\TH:i:s') . '.' . sprintf('%03d', ((int)(microtime(true) * 1000)) % 1000) . 'Z';
}

function uuid(): string
{
    $b = random_bytes(16);
    $b[6] = chr((ord($b[6]) & 15) | 64);
    $b[8] = chr((ord($b[8]) & 63) | 128);
    $h = bin2hex($b);
    return substr($h, 0, 8) . '-' . substr($h, 8, 4) . '-' . substr($h, 12, 4) . '-' . substr($h, 16, 4) . '-' . substr($h, 20);
}

function db(): PDO
{
    return $GLOBALS['db'];
}

/** Tabelele comerciale: orice scriere avansează reperul folosit la import, în aceeași tranzacție. */
const TRACKED_WRITE = '/^\s*(?:INSERT\s+INTO|UPDATE|DELETE\s+FROM)\s+`?(?:users|settings|editions|offers|deliveries|audit)`?\b/i';

function sql(string $query, mixed ...$args): PDOStatement
{
    $tracked = (bool)preg_match(TRACKED_WRITE, $query);
    if ($tracked && !db()->inTransaction()) {
        return atomic(fn() => sql($query, ...$args));
    }
    $statement = db()->prepare($query);
    foreach ($args as $i => $value) {
        $type = is_int($value) ? PDO::PARAM_INT : ($value === null ? PDO::PARAM_NULL : PDO::PARAM_STR);
        $statement->bindValue($i + 1, $value, $type);
    }
    $statement->execute();
    if ($tracked && $statement->rowCount() > 0) {
        db()->exec('UPDATE transfer_control SET revision=revision+1 WHERE id=1');
    }
    return $statement;
}

function first(string $query, mixed ...$args): ?array
{
    return sql($query, ...$args)->fetch(PDO::FETCH_ASSOC) ?: null;
}

function rows(string $query, mixed ...$args): array
{
    return sql($query, ...$args)->fetchAll(PDO::FETCH_ASSOC);
}

function setting(string $key): ?string
{
    return first('SELECT value FROM settings WHERE `key`=?', $key)['value'] ?? null;
}

function set_setting(string $key, string $value): void
{
    if (db_driver() === 'sqlite') {
        // Ca pe MariaDB: valoarea neschimbată nu numără ca scriere (reperul importului rămâne același).
        sql('INSERT INTO settings(`key`,value) VALUES(?,?) ON CONFLICT(`key`) DO UPDATE SET value=excluded.value WHERE settings.value IS NOT excluded.value', $key, $value);
        return;
    }
    sql('INSERT INTO settings(`key`,value) VALUES(?,?) ON DUPLICATE KEY UPDATE value=?', $key, $value, $value);
}

/**
 * Scrieri serializate: blocarea rândului de control înaintea oricărei citiri face ca o cerere
 * care așteaptă să vadă starea salvată de cererea anterioară. Citirile simple nu folosesc blocarea.
 */
function atomic(callable $fn): mixed
{
    if (db()->inTransaction()) {
        return $fn();
    }
    db()->beginTransaction();
    try {
        $lock = first('SELECT revision FROM transfer_control WHERE id=1' . (db_driver() === 'sqlite' ? '' : ' FOR UPDATE'));
        if (!$lock) {
            fail('Schema bazei de date este incompletă.', 503);
        }
        $value = $fn();
        db()->commit();
        return $value;
    } catch (Throwable $e) {
        if (db()->inTransaction()) {
            db()->rollBack();
        }
        throw $e;
    }
}

function admin(array $user): void
{
    if ($user['role'] !== 'admin') {
        fail('Această operațiune este rezervată administratorilor.', 403);
    }
}

function audit(array $user, string $action, string $detail): void
{
    sql('INSERT INTO audit(id,actor,action,detail,created_at) VALUES(?,?,?,?,?)', uuid(), $user['id'], $action, $detail, now_iso());
}

function throttle(string $key, int $max = 8): void
{
    $t = (int)(microtime(true) * 1000);
    sql(
        db_driver() === 'sqlite'
            ? 'INSERT INTO attempts(`key`,`count`,reset_at) VALUES(?,1,?) ON CONFLICT(`key`) DO UPDATE SET `count`=CASE WHEN reset_at<? THEN 1 ELSE `count`+1 END,reset_at=CASE WHEN reset_at<? THEN ? ELSE reset_at END'
            : 'INSERT INTO attempts(`key`,`count`,reset_at) VALUES(?,1,?) ON DUPLICATE KEY UPDATE `count`=CASE WHEN reset_at<? THEN 1 ELSE `count`+1 END,reset_at=CASE WHEN reset_at<? THEN ? ELSE reset_at END',
        $key, $t + 900000, $t, $t, $t + 900000
    );
    if ((int)first('SELECT `count` FROM attempts WHERE `key`=?', $key)['count'] > $max) {
        fail('Prea multe încercări. Reîncearcă peste 15 minute.', 429);
    }
}

function session_create(string $userId): void
{
    $token = bin2hex(random_bytes(32));
    sql('INSERT INTO sessions(token,user_id,expires_at) VALUES(?,?,?)', hash('sha256', $token), $userId, (int)(microtime(true) * 1000) + SESSION_MS);
    setcookie('electric_session', $token, [
        'expires' => time() + intdiv(SESSION_MS, 1000),
        'path' => '/',
        'secure' => str_starts_with($GLOBALS['config']['origin'], 'https:'),
        'httponly' => true,
        'samesite' => 'Strict',
    ]);
}

const SESSION_MS = 12 * 3600000;

/**
 * Utilizatorul sesiunii. 2.15.0: sesiunea expiră după 12 ore FĂRĂ activitate (nu la 12 ore de la autentificare):
 * orice cerere a utilizatorului o prelungește (cel mult o scriere la 5 minute). Verificarea periodică din browser
 * („session”) o prelungește doar dacă utilizatorul a lucrat între timp ($touch = false altfel).
 */
function current_user(bool $touch = true): array
{
    $token = $_COOKIE['electric_session'] ?? '';
    if (!preg_match('/^[a-f0-9]{64}$/D', $token)) {
        fail('Autentifică-te pentru a continua.', 401);
    }
    $now = (int)(microtime(true) * 1000);
    $hash = hash('sha256', $token);
    $user = first(
        'SELECT u.id,u.username,u.name,u.role,s.expires_at FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token=? AND s.expires_at>? AND u.active=1',
        $hash, $now
    );
    if (!$user) {
        fail('Sesiunea a expirat. Autentifică-te din nou.', 401);
    }
    $GLOBALS['session_expires'] = (int)$user['expires_at'];
    if ($touch && (int)$user['expires_at'] < $now + SESSION_MS - 300000) {
        sql('UPDATE sessions SET expires_at=? WHERE token=?', $now + SESSION_MS, $hash);
        $GLOBALS['session_expires'] = $now + SESSION_MS;
        setcookie('electric_session', $token, [
            'expires' => time() + intdiv(SESSION_MS, 1000),
            'path' => '/',
            'secure' => str_starts_with($GLOBALS['config']['origin'], 'https:'),
            'httponly' => true,
            'samesite' => 'Strict',
        ]);
    }
    unset($user['expires_at']);
    return $user;
}

function seal(string $value): string
{
    $iv = random_bytes(12);
    $encrypted = openssl_encrypt($value, 'aes-256-gcm', substr($GLOBALS['secret'], 0, 32), OPENSSL_RAW_DATA, $iv, $tag);
    if ($encrypted === false) {
        fail('Criptarea setărilor a eșuat.', 500);
    }
    return base64_encode($iv) . ':' . base64_encode($encrypted . $tag);
}

function unseal(string $value): string
{
    [$iv, $raw] = explode(':', $value, 2);
    $raw = base64_decode($raw, true);
    $out = openssl_decrypt(substr($raw, 0, -16), 'aes-256-gcm', substr($GLOBALS['secret'], 0, 32), OPENSSL_RAW_DATA, base64_decode($iv, true), substr($raw, -16));
    if ($out === false) {
        fail('Cheia setărilor nu corespunde instalării.', 500);
    }
    return $out;
}

/** SHA-384 înainte de bcrypt, pentru a păstra toate caracterele parolei (compatibil cu 0.31.0). */
function secure_password_hash(string $password): string
{
    return 'sha384:' . password_hash(base64_encode(hash('sha384', $password, true)), PASSWORD_BCRYPT, ['cost' => 12]);
}

function secure_password_verify(string $password, string $stored): bool
{
    return str_starts_with($stored, 'sha384:')
        ? password_verify(base64_encode(hash('sha384', $password, true)), substr($stored, 7))
        : password_verify($password, $stored);
}

function resource_path(string $name): string
{
    return dirname(__DIR__) . '/resources/' . $name;
}

/** Resursele JSON statice sunt citite o singură dată pe cerere. */
function resource_json(string $name): mixed
{
    static $cache = [];
    return $cache[$name] ??= decode(file_get_contents(resource_path($name)));
}

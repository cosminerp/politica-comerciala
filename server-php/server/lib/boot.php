<?php
declare(strict_types=1);
/**
 * Pornirea serverului: citește config.php-ul existent (lăsat de instalarea 0.31.0),
 * deschide conexiunea MariaDB/MySQL, verifică schema și cheia de criptare a instalării.
 */

const DATABASE_SCHEMA_VERSION = 1;
const DATABASE_TABLES = ['electric_schema', 'transfer_control', 'users', 'settings', 'attempts', 'sessions', 'editions', 'offers', 'deliveries', 'audit', 'transfer_packages', 'transfer_chunks'];

/** Caută config.php: întâi lângă folderul serverului (electric-private/config.php), apoi în folderul serverului. */
function config_path(): string
{
    foreach ([dirname(__DIR__, 2) . '/config.php', dirname(__DIR__) . '/config.php'] as $candidate) {
        if (is_file($candidate)) {
            return $candidate;
        }
    }
    fail('Nu găsesc electric-private/config.php. Copiați folderul „server” în interiorul folderului electric-private existent.', 503);
}

function boot(bool $requireSchema = true): void
{
    if (PHP_VERSION_ID < 80200 || PHP_INT_SIZE < 8) {
        fail('Este necesar PHP 8.2+ pe 64 de biți.', 503);
    }
    $cfg = require config_path();
    // 2.25.0: pe laptop (fără server) baza de date este un fișier SQLite; pe server rămâne MariaDB/MySQL.
    $driver = is_array($cfg) && (($cfg['database']['driver'] ?? 'mysql') === 'sqlite') ? 'sqlite' : 'mysql';
    foreach ([$driver === 'sqlite' ? 'pdo_sqlite' : 'pdo_mysql', 'mbstring', 'openssl', 'zlib', 'ctype'] as $ext) {
        if (!extension_loaded($ext)) {
            fail('Activați extensia PHP ' . $ext . '.', 503);
        }
    }
    $GLOBALS['config'] = $cfg;
    if (!is_array($cfg) || !preg_match('~^https?://[^/]+$~', $cfg['origin'] ?? '') || strlen($cfg['setup_token'] ?? '') < 32 || str_starts_with($cfg['setup_token'] ?? '', 'INLOCUIESTE')) {
        fail('Configurarea instalării este incompletă.', 503);
    }
    $dir = $cfg['data_dir'] ?? '';
    if (!$dir || ($dir[0] !== '/' && !preg_match('~^[A-Za-z]:[\\\\/]~', $dir))) {
        fail('Folderul de date trebuie să aibă o cale absolută.', 503);
    }
    if (!is_dir($dir) && !mkdir($dir, 0700, true)) {
        fail('Folderul de date nu poate fi creat.', 503);
    }
    $real = realpath($dir);
    $documentRoot = $_SERVER['DOCUMENT_ROOT'] ?? '';
    $doc = $documentRoot !== '' ? realpath($documentRoot) : false;
    // Folderul public poate fi htdocs (serverul ELECTRIC) sau public_html.
    $root = dirname(__DIR__, 2) . '/..';
    foreach ([realpath($root . '/htdocs'), realpath($root . '/public_html'), $doc] as $base) {
        if ($base && ($real === $base || str_starts_with($real, $base . DIRECTORY_SEPARATOR))) {
            fail('Folderul de date trebuie amplasat în afara directorului public.', 503);
        }
    }
    $GLOBALS['data_dir'] = $real;

    connect_database($cfg['database'] ?? []);
    if ($requireSchema) {
        verify_database_schema();
    }
    load_installation_key($real, $requireSchema);
}

function load_installation_key(string $dir, bool $requireSchema): void
{
    $key = $dir . '/settings.key';
    // Citirea obișnuită nu are nevoie de blocare; blocarea protejează doar crearea cheii.
    if (is_file($key)) {
        $secret = trim((string)file_get_contents($key));
        if (!preg_match('/^[a-f0-9]{64}$/D', $secret)) {
            fail('Cheia instalării este invalidă.', 503);
        }
        $GLOBALS['secret'] = $secret;
        return;
    }
    $lock = fopen($dir . '/key.lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX)) {
        fail('Cheia instalării nu poate fi blocată pentru citire.', 503);
    }
    try {
        if (!is_file($key)) {
            if ($requireSchema && first("SELECT `key` FROM settings WHERE `key` IN ('ai','email') LIMIT 1")) {
                fail('Lipsește settings.key. Restaurați cheia originală a acestei instalări.', 503);
            }
            $handle = fopen($key, 'x');
            if (!$handle) {
                fail('Cheia instalării nu poate fi creată.', 503);
            }
            chmod($key, 0600);
            $secret = bin2hex(random_bytes(32));
            if (fwrite($handle, $secret) !== 64) {
                fclose($handle);
                fail('Cheia instalării nu a putut fi salvată complet.', 503);
            }
            fclose($handle);
        }
        $GLOBALS['secret'] = trim((string)file_get_contents($key));
        if (!preg_match('/^[a-f0-9]{64}$/D', $GLOBALS['secret'])) {
            fail('Cheia instalării este invalidă.', 503);
        }
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

/** Laptopul (fără server): config.php are 'laptop' => true și baza SQLite. */
function is_laptop(): bool
{
    return ($GLOBALS['config']['laptop'] ?? false) === true;
}

function db_driver(): string
{
    return $GLOBALS['db_driver'] ?? 'mysql';
}

/**
 * 2.25.0 · SQLite (laptopul): aceleași tabele și aceleași interogări ca pe MariaDB. Diferențele de dialect sunt
 * acoperite aici (LOWER/UPPER cu diacritice, LIKE sensibil la majuscule ca utf8mb4_bin, JSON_UNQUOTE, chei străine)
 * și în cele câteva locuri din core.php (INSERT … ON CONFLICT în loc de ON DUPLICATE KEY, fără FOR UPDATE).
 */
function connect_sqlite(array $c): void
{
    $path = $c['path'] ?? '';
    if (!is_string($path) || $path === '' || ($path[0] !== '/' && !preg_match('~^[A-Za-z]:[\\\\/]~', $path)) || preg_match('/[\x00\r\n]/', $path)) {
        fail('Completați calea bazei SQLite în config.php.', 503);
    }
    if (!is_dir(dirname($path)) && !mkdir(dirname($path), 0700, true)) {
        fail('Folderul bazei de date nu poate fi creat.', 503);
    }
    try {
        $pdo = new PDO('sqlite:' . $path, null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_STRINGIFY_FETCHES => false,
            PDO::ATTR_TIMEOUT => 30,
        ]);
    } catch (PDOException $e) {
        error_log('ELECTRIC database connection (SQLite): ' . $e->getMessage());
        fail('Baza de date de pe laptop nu poate fi deschisă.', 503);
    }
    sqlite_configure($pdo);
    $GLOBALS['db'] = $pdo;
    $GLOBALS['db_driver'] = 'sqlite';
}

/** Setările conexiunii SQLite: chei străine, așteptarea la blocare, LIKE și LOWER/UPPER ca pe MariaDB. */
function sqlite_configure(PDO $pdo): void
{
    $pdo->exec('PRAGMA foreign_keys=ON');
    $pdo->exec('PRAGMA busy_timeout=30000');
    $pdo->exec('PRAGMA case_sensitive_like=ON');
    $pdo->exec('PRAGMA synchronous=FULL');
    // MariaDB (utf8mb4) trece și literele cu diacritice la litere mici/mari; SQLite doar literele ASCII.
    $pdo->sqliteCreateFunction('LOWER', fn($s) => $s === null ? null : mb_strtolower((string)$s, 'UTF-8'), 1, PDO::SQLITE_DETERMINISTIC);
    $pdo->sqliteCreateFunction('UPPER', fn($s) => $s === null ? null : mb_strtoupper((string)$s, 'UTF-8'), 1, PDO::SQLITE_DETERMINISTIC);
    // JSON_EXTRACT din SQLite întoarce deja textul fără ghilimele (ca JSON_UNQUOTE(JSON_EXTRACT(...)) din MariaDB).
    // (Rezultatul este mereu text, ca în MariaDB; numerele mari nu se trunchiază.)
    $pdo->sqliteCreateFunction('JSON_UNQUOTE', fn($s) => $s === null ? null : (is_float($s) ? json_encode($s) : (string)$s), 1, PDO::SQLITE_DETERMINISTIC);
}

function connect_database(array $c): void
{
    if (($c['driver'] ?? 'mysql') === 'sqlite') {
        connect_sqlite($c);
        return;
    }
    $name = $c['name'] ?? '';
    $host = $c['host'] ?? '127.0.0.1';
    $port = $c['port'] ?? 3306;
    $socket = $c['socket'] ?? '';
    if (!is_string($name) || !preg_match('/^[A-Za-z0-9_][A-Za-z0-9_-]{0,63}$/D', $name) || !is_string($host) || preg_match('/[;\x00-\x20]/', $host)
        || !is_int($port) || $port < 1 || $port > 65535 || !is_string($socket) || preg_match('/[;\x00\r\n]/', $socket) || empty($c['user']) || !is_string($c['password'] ?? null)) {
        fail('Completați conexiunea MariaDB/MySQL în config.php.', 503);
    }
    $dsn = 'mysql:' . ($socket !== '' ? 'unix_socket=' . $socket : 'host=' . $host . ';port=' . $port) . ';dbname=' . $name . ';charset=utf8mb4';
    $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_STRINGIFY_FETCHES => false,
        PDO::ATTR_TIMEOUT => 15,
        PDO::MYSQL_ATTR_MULTI_STATEMENTS => false,
        PDO::MYSQL_ATTR_LOCAL_INFILE => false,
    ];
    if (!empty($c['ssl_ca'])) {
        if (!is_file($c['ssl_ca'])) {
            fail('Certificatul CA al bazei de date nu există.', 503);
        }
        $options[PDO::MYSQL_ATTR_SSL_CA] = $c['ssl_ca'];
        $options[PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT] = true;
    }
    try {
        $GLOBALS['db'] = new PDO($dsn, $c['user'], $c['password'], $options);
    } catch (PDOException $e) {
        error_log('ELECTRIC database connection: ' . $e->getCode() . ' ' . $e->getMessage());
        fail('Conexiunea MariaDB/MySQL nu poate fi deschisă. Colegul IT trebuie să verifice configurarea.', 503);
    }
    db()->exec("SET SESSION sql_mode='STRICT_TRANS_TABLES,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION', SESSION innodb_lock_wait_timeout=30, time_zone='+00:00'");
    db()->exec('SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED');
}

function verify_database_schema(): void
{
    try {
        $v = first('SELECT version FROM electric_schema WHERE id=1');
    } catch (PDOException $e) {
        if (($e->errorInfo[1] ?? null) === 1146 || (db_driver() === 'sqlite' && str_contains($e->getMessage(), 'no such table'))) {
            fail('Baza de date nu este inițializată. Importați schema-mysql.sql sau rulați php admin.php install.', 503);
        }
        throw $e;
    }
    if ((int)($v['version'] ?? 0) !== DATABASE_SCHEMA_VERSION) {
        fail('Versiunea structurii bazei de date nu corespunde aplicației. Contactați colegul IT.', 503);
    }
}

/** Laptop: baza SQLite nouă primește schema (o singură tranzacție); o bază existentă doar se verifică. */
function install_database_sqlite(): void
{
    if (first("SELECT name FROM sqlite_master WHERE type='table' AND name='electric_schema'")) {
        verify_database_schema();
        return;
    }
    if (first("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' LIMIT 1")) {
        fail('Instalarea cere o bază de date goală. Nu au fost modificate tabelele existente.');
    }
    db()->beginTransaction();
    try {
        foreach (explode(';', (string)file_get_contents(resource_path('schema-sqlite.sql'))) as $statement) {
            $statement = trim(preg_replace('/^--.*$/m', '', $statement));
            if ($statement !== '') {
                db()->exec($statement);
            }
        }
        db()->commit();
    } catch (Throwable $e) {
        db()->rollBack();
        throw $e;
    }
    verify_database_schema();
}

function install_database(): void
{
    if (db_driver() === 'sqlite') {
        install_database_sqlite();
        return;
    }
    $name = (string)first('SELECT DATABASE() AS name')['name'];
    $lock = 'electric-install-' . substr(hash('sha256', $name), 0, 40);
    if ((int)first('SELECT GET_LOCK(?,30) AS acquired', $lock)['acquired'] !== 1) {
        fail('Instalarea bazei de date este deja în curs.', 503);
    }
    try {
        if (first("SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='electric_schema'")) {
            verify_database_schema();
            return;
        }
        if (first('SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() LIMIT 1')) {
            fail('Instalarea cere o bază de date dedicată, goală. Nu au fost modificate tabelele existente.');
        }
        foreach (explode(';', (string)file_get_contents(resource_path('schema-mysql.sql'))) as $statement) {
            if (trim($statement) !== '') {
                db()->exec($statement);
            }
        }
        verify_database_schema();
    } finally {
        first('SELECT RELEASE_LOCK(?) AS released', $lock);
    }
}

/** Inspecție doar în citire; cererile web nu creează și nu modifică tabele. */
function database_report(): array
{
    verify_database_schema();
    if (db_driver() === 'sqlite') {
        $names = array_column(rows("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"), 'name');
        foreach (DATABASE_TABLES as $name) {
            if (!in_array($name, $names, true)) {
                fail('Lipsește tabelul ' . $name . '.');
            }
        }
        return ['application' => APP_VERSION, 'server' => 'SQLite ' . first('SELECT sqlite_version() AS v')['v'], 'driver' => 'sqlite',
            'schema' => DATABASE_SCHEMA_VERSION, 'tables' => count($names), 'encoding' => 'UTF-8'];
    }
    $tables = rows('SELECT TABLE_NAME,ENGINE,TABLE_COLLATION FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() ORDER BY TABLE_NAME');
    $found = array_column($tables, null, 'TABLE_NAME');
    foreach (DATABASE_TABLES as $name) {
        if (!isset($found[$name]) || strtoupper($found[$name]['ENGINE'] ?? '') !== 'INNODB') {
            fail('Lipsește tabelul InnoDB ' . $name . '.');
        }
    }
    return [
        'application' => APP_VERSION,
        'server' => first('SELECT VERSION() AS version')['version'],
        'driver' => db()->getAttribute(PDO::ATTR_DRIVER_NAME),
        'schema' => DATABASE_SCHEMA_VERSION,
        'tables' => count($tables),
        'encoding' => first('SELECT @@character_set_connection AS charset')['charset'],
    ];
}

/** Copie SQL completă și consistentă (un singur instantaneu InnoDB) + cheia instalării. */
function write_backup(): string
{
    $base = $GLOBALS['data_dir'] . '/copii-mysql';
    $dest = $base . '/' . gmdate('Ymd-His') . '-' . substr(uuid(), 0, 8);
    if (!mkdir($dest, 0700, true)) {
        throw new RuntimeException('Nu pot crea folderul copiei.');
    }
    if (db_driver() === 'sqlite') {
        // Laptop: copia bazei SQLite (consistentă) + cheia instalării.
        db()->exec("VACUUM INTO " . db()->quote($dest . '/database.sqlite'));
        copy($GLOBALS['data_dir'] . '/settings.key', $dest . '/settings.key');
        file_put_contents($dest . '/COMPLETA.txt', now_iso());
        return $dest;
    }
    $file = $dest . '/database.sql';
    $out = fopen($file, 'xb');
    if (!$out) {
        throw new RuntimeException('Nu pot crea fișierul SQL.');
    }
    chmod($file, 0600);
    $write = function (string $s) use ($out): void {
        $n = 0;
        while ($n < strlen($s)) {
            $v = fwrite($out, substr($s, $n));
            if (!$v) {
                throw new RuntimeException('Scrierea copiei SQL a eșuat.');
            }
            $n += $v;
        }
    };
    try {
        database_report();
        db()->exec('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');
        db()->beginTransaction();
        $write("-- ELECTRIC " . APP_VERSION . " MariaDB/MySQL backup\n-- Restore into an EMPTY dedicated database.\nSET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS=0;\n");
        foreach (DATABASE_TABLES as $table) {
            $ddl = first('SHOW CREATE TABLE `' . $table . '`');
            $write($ddl['Create Table'] . ";\n");
            $query = db()->query('SELECT * FROM `' . $table . '`');
            while ($row = $query->fetch(PDO::FETCH_ASSOC)) {
                $cols = implode(',', array_map(fn($c) => '`' . $c . '`', array_keys($row)));
                $values = implode(',', array_map(fn($v) => $v === null ? 'NULL' : (is_int($v) ? (string)$v : "X'" . bin2hex((string)$v) . "'"), array_values($row)));
                $write('INSERT INTO `' . $table . '` (' . $cols . ') VALUES (' . $values . ");\n");
            }
            $query->closeCursor();
        }
        db()->commit();
        $write("SET FOREIGN_KEY_CHECKS=1;\n");
        fclose($out);
        $out = null;
        if (!copy($GLOBALS['data_dir'] . '/settings.key', $dest . '/settings.key')) {
            throw new RuntimeException('Copierea cheii a eșuat.');
        }
        chmod($dest . '/settings.key', 0600);
        if (file_put_contents($dest . '/COMPLETA.txt', now_iso()) === false) {
            throw new RuntimeException('Marcarea copiei a eșuat.');
        }
        return $dest;
    } catch (Throwable $e) {
        if (db()->inTransaction()) {
            db()->rollBack();
        }
        if (is_resource($out)) {
            fclose($out);
        }
        throw $e;
    }
}

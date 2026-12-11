<?php
declare(strict_types=1);
/**
 * 2.25.0 · Copia completă: TOT ce este pe o instalare (utilizatorii cu parolele lor, edițiile, ofertele, clienții,
 * comenzile, achizițiile, documentele, setările și fișierele încărcate), pentru lucrul pe laptop și înapoi pe server.
 * Același cod pe server (MariaDB) și pe laptop (SQLite).
 *
 * Fișierul .electric-copie este un flux gzip de înregistrări: „ELECTRIC-COPIE 1”, apoi „<tip> <nume JSON> <lungime>”
 * + conținutul (meta, rândurile tabelelor, fișierele) și la final „end” cu suma SHA-256 a tot ce a fost înainte.
 * Se scrie și se citește pe bucăți (memorie puțină, fișiere oricât de mari).
 *
 * Nu se transferă: cheia instalării (settings.key), setările de e-mail și cheia AI (criptate cu cheia fiecărei
 * instalări; rămân cele de aici), sesiunile deschise (echipă, portal, furnizori), copiile de siguranță.
 *
 * Importul: încărcare pe bucăți → verificare (despachetare într-un folder separat) → copie de siguranță a stării de
 * aici (tot o copie completă) → înlocuire (baza într-o singură tranzacție, fișierele prin redenumire de foldere).
 */

require_once __DIR__ . '/transfer.php';

const COMPLETE_FORMAT = 'electric-complete';
const COMPLETE_MAGIC = "ELECTRIC-COPIE 1\n";
const COMPLETE_TABLES = ['users', 'settings', 'editions', 'offers', 'deliveries', 'audit'];
const COMPLETE_KEEP_SETTINGS = ['email', 'ai'];
const COMPLETE_KEEP_PREFIXES = ['psess:', 'ach:ssess:'];
const COMPLETE_CHUNK = 2097152;
/** Folderele cu fișierele încărcate (achiziții, documentele clienților, documentația produselor). */
const COMPLETE_DATA_DIRS = ['achizitii', 'documente-clienti', 'ppwr'];
const COMPLETE_KEEP_BACKUPS = 3;

function complete_dir(string $sub = ''): string
{
    $d = $GLOBALS['data_dir'] . '/transfer-tmp' . ($sub !== '' ? '/' . $sub : '');
    if (!is_dir($d) && !mkdir($d, 0700, true) && !is_dir($d)) {
        fail('Folderul de lucru al copiei nu poate fi creat.', 500);
    }
    return $d;
}

function complete_backup_dir(): string
{
    $d = $GLOBALS['data_dir'] . '/copii-complete';
    if (!is_dir($d) && !mkdir($d, 0700, true) && !is_dir($d)) {
        fail('Folderul copiilor de siguranță nu poate fi creat.', 500);
    }
    return $d;
}

function complete_long_running(): void
{
    if (function_exists('set_time_limit')) {
        @set_time_limit(0);
    }
    @ignore_user_abort(true);
}

/** Identificatorul acestei instalări (nu se copiază): așa se recunoaște de unde vine o copie. */
function complete_instance(): string
{
    $f = $GLOBALS['data_dir'] . '/instanta.id';
    $id = is_file($f) ? trim((string)file_get_contents($f)) : '';
    if (!preg_match('/^[a-f0-9-]{36}$/D', $id)) {
        $id = uuid();
        file_put_contents($f, $id);
    }
    return $id;
}

function complete_source(): ?array
{
    $f = $GLOBALS['data_dir'] . '/sursa.json';
    $v = is_file($f) ? json_decode((string)file_get_contents($f), true) : null;
    return is_array($v) ? $v : null;
}

function complete_local_setting(string $key): bool
{
    if (in_array($key, COMPLETE_KEEP_SETTINGS, true)) {
        return true;
    }
    foreach (COMPLETE_KEEP_PREFIXES as $p) {
        if (str_starts_with($key, $p)) {
            return true;
        }
    }
    return false;
}

function complete_settings_where(): string
{
    return "`key` NOT IN ('" . implode("','", COMPLETE_KEEP_SETTINGS) . "')"
        . implode('', array_map(fn($p) => " AND `key` NOT LIKE '" . $p . "%'", COMPLETE_KEEP_PREFIXES));
}

function complete_order(string $table): string
{
    return $table === 'settings' ? '`key`' : 'id';
}

/** Fișierele de date (cale relativă cu „/”, cale absolută, mărime), în ordine stabilă. */
function complete_files(string $root, string $rel = ''): Generator
{
    $dir = $rel === '' ? $root : $root . '/' . $rel;
    $names = @scandir($dir);
    if ($names === false) {
        return;
    }
    sort($names, SORT_STRING);
    foreach ($names as $n) {
        if ($n === '.' || $n === '..' || ($rel === '' && !in_array($n, COMPLETE_DATA_DIRS, true))) {
            continue;
        }
        $r = $rel === '' ? $n : $rel . '/' . $n;
        $abs = $root . '/' . $r;
        if (is_link($abs)) {
            continue;
        }
        if (is_dir($abs)) {
            yield from complete_files($root, $r);
        } elseif (is_file($abs)) {
            yield [$r, $abs, (int)filesize($abs)];
        }
    }
}

/** Categoriile arătate la import (câte sunt aici / în copie) și folosite la „ce s-a schimbat de atunci”. */
function complete_category(string $table, array $row): ?string
{
    if ($table === 'users') {
        return 'users';
    }
    if ($table === 'editions') {
        return 'editions';
    }
    if ($table === 'offers') {
        return 'offers';
    }
    if ($table !== 'settings') {
        return null; // audit, trimiteri: istoric, nu se compară
    }
    $k = (string)$row['key'];
    return match (true) {
        str_starts_with($k, 'ulogin:'), str_starts_with($k, 'offer-deleted:'), str_starts_with($k, 'edition-deleted:') => null,
        // ediția activă și cea în lucru țin de ediții (o revizie nouă de costuri le mută)
        $k === 'active_edition', $k === 'working_edition_v2' => 'editions',
        str_starts_with($k, 'client:'), str_starts_with($k, 'preq:'), str_starts_with($k, 'portal:') => 'clients',
        str_starts_with($k, 'order:') => 'orders',
        str_starts_with($k, 'ach:') => 'purchasing',
        str_starts_with($k, 'cdoc:') => 'documents',
        str_starts_with($k, 'ppwr:') => 'ppwr',
        default => 'settings',
    };
}

const COMPLETE_CATEGORIES = [
    'users' => 'Utilizatori',
    'editions' => 'Ediții (politica comercială)',
    'offers' => 'Oferte',
    'clients' => 'Clienți și portalul clienților',
    'orders' => 'Comenzi',
    'purchasing' => 'Achiziții',
    'documents' => 'Documente clienți',
    'ppwr' => 'Documentația produselor',
    'settings' => 'Alte setări',
    'files' => 'Fișiere încărcate',
];

/** Rezumatul unei categorii: număr + amprentă (aceeași pe MariaDB și pe SQLite pentru aceleași date). */
final class CompleteTally
{
    public array $counts = [];
    public array $hashes = [];
    public int $bytes = 0;

    public function add(?string $cat, string $payload, int $count = 1): void
    {
        if ($cat === null) {
            return;
        }
        $this->counts[$cat] = ($this->counts[$cat] ?? 0) + $count;
        $this->hashes[$cat] ??= hash_init('sha256');
        hash_update($this->hashes[$cat], $payload . "\n");
    }

    public function result(): array
    {
        $out = [];
        foreach (array_keys(COMPLETE_CATEGORIES) as $c) {
            $out[$c] = ['count' => $this->counts[$c] ?? 0, 'hash' => isset($this->hashes[$c]) ? hash_final(hash_copy($this->hashes[$c])) : ''];
        }
        return $out;
    }
}

function complete_row_key(string $table, array $row): string
{
    return $table . ':' . ($table === 'settings' ? $row['key'] : $row['id']);
}

function complete_row_hash(string $table, array $row): string
{
    $row = array_map(fn($v) => is_int($v) || $v === null ? $v : (string)$v, $row);
    return complete_row_key($table, $row) . ' ' . hash('sha256', json_encode($row, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
}

/** Starea de acum a acestei instalări: categoriile (număr + amprentă). */
function complete_current_tally(): array
{
    $t = new CompleteTally();
    foreach (COMPLETE_TABLES as $table) {
        if (in_array($table, ['deliveries', 'audit'], true)) {
            continue;
        }
        $where = $table === 'settings' ? ' WHERE ' . complete_settings_where() : '';
        $q = db()->query('SELECT * FROM `' . $table . '`' . $where . ' ORDER BY ' . complete_order($table));
        while ($row = $q->fetch(PDO::FETCH_ASSOC)) {
            $t->add(complete_category($table, $row), complete_row_hash($table, $row));
        }
        $q->closeCursor();
    }
    foreach (complete_files($GLOBALS['data_dir']) as [$rel, , $size]) {
        $t->add('files', $rel . ' ' . $size);
        $t->bytes += $size;
    }
    $r = $t->result();
    $r['files']['bytes'] = $t->bytes;
    return $r;
}

// ------------------------------------------------------------------------------------------------------------
// Scrierea

final class CompleteWriter
{
    private $gz;
    private $hash;
    public int $rows = 0;
    public int $files = 0;

    public function __construct(private string $path)
    {
        $this->gz = gzopen($path, 'wb1');
        if (!$this->gz) {
            fail('Copia nu poate fi scrisă (spațiu pe disc?).', 500);
        }
        $this->hash = hash_init('sha256');
        $this->raw(COMPLETE_MAGIC);
    }

    private function raw(string $s): void
    {
        hash_update($this->hash, $s);
        for ($off = 0, $n = strlen($s); $off < $n;) {
            $w = gzwrite($this->gz, substr($s, $off, 1048576));
            if (!$w) {
                fail('Copia nu poate fi scrisă (spațiu pe disc?).', 500);
            }
            $off += $w;
        }
    }

    private function header(string $type, string $name, int $len): void
    {
        $this->raw($type . ' ' . json_encode($name, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . ' ' . $len . "\n");
    }

    public function record(string $type, string $name, string $payload): void
    {
        $this->header($type, $name, strlen($payload));
        $this->raw($payload . "\n");
        $type === 'row' && $this->rows++;
    }

    /**
     * Fișierele încărcate (PDF, imagini, documente) sunt deja comprimate: se scriu fără comprimare, într-un al doilea
     * membru gzip al aceluiași fișier (de câteva ori mai repede; gzread citește membrii la rând).
     */
    public function storeOnly(): void
    {
        if (!gzclose($this->gz) || !($this->gz = gzopen($this->path, 'ab0'))) {
            fail('Copia nu poate fi scrisă (spațiu pe disc?).', 500);
        }
    }

    public function file(string $rel, string $abs, int $size): void
    {
        $this->header('file', $rel, $size);
        $in = fopen($abs, 'rb');
        if (!$in) {
            fail('Fișierul ' . $rel . ' nu poate fi citit.', 500);
        }
        $left = $size;
        while ($left > 0) {
            $chunk = fread($in, min(1048576, $left));
            if ($chunk === false || $chunk === '') {
                fclose($in);
                fail('Fișierul ' . $rel . ' s-a schimbat în timpul copierii. Reîncearcă.', 409);
            }
            $this->raw($chunk);
            $left -= strlen($chunk);
        }
        fclose($in);
        $this->raw("\n");
        $this->files++;
    }

    public function close(): void
    {
        $end = json_encode(['rows' => $this->rows, 'files' => $this->files, 'sha256' => hash_final(hash_copy($this->hash))]);
        // Suma acoperă tot până la înregistrarea finală (nu și înregistrarea finală).
        gzwrite($this->gz, 'end "end" ' . strlen($end) . "\n" . $end . "\n");
        if (!gzclose($this->gz)) {
            fail('Copia nu a putut fi încheiată.', 500);
        }
    }
}

/** Scrie starea de acum într-un fișier .electric-copie. Întoarce descrierea copiei (meta). */
function complete_write(string $path, ?array $user): array
{
    complete_long_running();
    // Un singur instantaneu al bazei pentru toată copia (scrierile care vin între timp nu o amestecă).
    $own = !db()->inTransaction();
    if ($own) {
        db_driver() === 'mysql' && db()->exec('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');
        db()->beginTransaction();
    }
    try {
        return complete_write_snapshot($path, $user);
    } finally {
        if ($own && db()->inTransaction()) {
            db()->commit();
        }
    }
}

function complete_write_snapshot(string $path, ?array $user): array
{
    $tally = complete_current_tally();
    $counts = [];
    foreach (COMPLETE_TABLES as $table) {
        $where = $table === 'settings' ? ' WHERE ' . complete_settings_where() : '';
        $counts[$table] = (int)first('SELECT COUNT(*) AS n FROM `' . $table . '`' . $where)['n'];
    }
    $src = complete_source();
    $meta = [
        'format' => COMPLETE_FORMAT,
        'formatVersion' => 1,
        'appVersion' => APP_VERSION,
        'createdAt' => now_iso(),
        'origin' => $GLOBALS['config']['origin'],
        'laptop' => is_laptop(),
        'instance' => complete_instance(),
        'by' => $user ? ['username' => $user['username'], 'name' => $user['name']] : null,
        'tables' => $counts,
        'categories' => $tally,
        // de unde au venit datele de aici (ultima copie importată): la întoarcere se vede ce s-a schimbat între timp
        'basedOn' => $src ? array_intersect_key($src, array_flip(['instance', 'createdAt', 'origin', 'laptop', 'categories'])) : null,
    ];
    $w = new CompleteWriter($path);
    $w->record('meta', 'meta', jencode($meta));
    foreach (COMPLETE_TABLES as $table) {
        $where = $table === 'settings' ? ' WHERE ' . complete_settings_where() : '';
        $q = db()->query('SELECT * FROM `' . $table . '`' . $where . ' ORDER BY ' . complete_order($table));
        while ($row = $q->fetch(PDO::FETCH_ASSOC)) {
            $w->record('row', $table, jencode($row));
        }
        $q->closeCursor();
    }
    $w->storeOnly();
    foreach (complete_files($GLOBALS['data_dir']) as [$rel, $abs, $size]) {
        $w->file($rel, $abs, $size);
    }
    $w->close();
    return $meta + ['bytes' => filesize($path)];
}

// ------------------------------------------------------------------------------------------------------------
// Citirea (verificare + despachetare)

final class CompleteReader
{
    private $gz;
    private $hash;

    public function __construct(string $path)
    {
        $this->gz = @gzopen($path, 'rb');
        if (!$this->gz) {
            fail('Fișierul copiei nu poate fi deschis.', 400);
        }
        $this->hash = hash_init('sha256');
        $magic = gzread($this->gz, strlen(COMPLETE_MAGIC));
        if ($magic !== COMPLETE_MAGIC) {
            fail('Acesta nu este un fișier „copie completă” ELECTRIC (.electric-copie).');
        }
        hash_update($this->hash, $magic);
    }

    /** Următoarea înregistrare: [tip, nume, lungime]; conținutul se citește cu payload() sau copyTo(). */
    public function next(): ?array
    {
        $line = gzgets($this->gz, 8192);
        if ($line === false || $line === '') {
            fail('Copia este incompletă (s-a întrerupt descărcarea sau încărcarea?).');
        }
        if (!preg_match('/^(meta|row|file|end) ("(?:[^"\\\\]|\\\\.)*") (\d{1,13})\n$/D', $line, $m)) {
            fail('Copia este deteriorată.');
        }
        if ($m[1] === 'end') {
            $end = json_decode((string)gzread($this->gz, (int)$m[3]), true);
            if (!is_array($end) || !hash_equals((string)($end['sha256'] ?? ''), hash_final(hash_copy($this->hash)))) {
                fail('Copia este deteriorată sau a fost modificată (suma de control nu corespunde).');
            }
            return null;
        }
        hash_update($this->hash, $line);
        $name = json_decode($m[2]);
        if (!is_string($name)) {
            fail('Copia este deteriorată.');
        }
        return [$m[1], $name, (int)$m[3]];
    }

    private function read(int $n): string
    {
        $out = '';
        while (strlen($out) < $n) {
            $c = gzread($this->gz, min(1048576, $n - strlen($out)));
            if ($c === false || $c === '') {
                fail('Copia este incompletă.');
            }
            $out .= $c;
        }
        return $out;
    }

    private function newline(): void
    {
        if (gzread($this->gz, 1) !== "\n") {
            fail('Copia este deteriorată.');
        }
        hash_update($this->hash, "\n");
    }

    public function payload(int $len): string
    {
        if ($len > 64 * 1048576) {
            fail('Copia conține o înregistrare prea mare.');
        }
        $s = $this->read($len);
        hash_update($this->hash, $s);
        $this->newline();
        return $s;
    }

    /** Copiază conținutul unui fișier pe disc (sau îl sare, dacă $dest este null). */
    public function copyTo(int $len, ?string $dest): void
    {
        $out = $dest !== null ? fopen($dest, 'xb') : null;
        if ($dest !== null && !$out) {
            fail('Fișierul nu poate fi despachetat (spațiu pe disc?).', 500);
        }
        for ($left = $len; $left > 0;) {
            $c = $this->read(min(1048576, $left));
            hash_update($this->hash, $c);
            if ($out && fwrite($out, $c) !== strlen($c)) {
                fclose($out);
                fail('Fișierul nu poate fi despachetat (spațiu pe disc?).', 500);
            }
            $left -= strlen($c);
        }
        $out && fclose($out);
        $this->newline();
    }

    public function close(): void
    {
        gzclose($this->gz);
    }
}

function complete_safe_path(string $rel): bool
{
    if ($rel === '' || strlen($rel) > 400 || preg_match('~[\x00-\x1f\\\\:*?"<>|]~', $rel) || str_starts_with($rel, '/')) {
        return false;
    }
    $parts = explode('/', $rel);
    foreach ($parts as $p) {
        if ($p === '' || $p === '.' || $p === '..') {
            return false;
        }
    }
    return count($parts) > 1 && in_array($parts[0], COMPLETE_DATA_DIRS, true);
}

/**
 * Verifică toată copia și o despachetează în folderul importului: rândurile (rows.ndjson) și fișierele (fisiere/).
 * Întoarce descrierea copiei + ce conține.
 */
function complete_unpack(string $id): array
{
    complete_long_running();
    $dir = complete_dir($id);
    $file = $dir . '/copie.electric-copie';
    if (!is_file($file)) {
        fail('Copia nu a fost încărcată.', 404);
    }
    foreach (['fisiere', 'rows.ndjson', 'meta.json'] as $old) {
        complete_rmtree($dir . '/' . $old);
    }
    mkdir($dir . '/fisiere', 0700);
    $rows = fopen($dir . '/rows.ndjson', 'xb');
    $r = new CompleteReader($file);
    $meta = null;
    $tally = new CompleteTally();
    $seen = [];
    $tables = array_fill_keys(COMPLETE_TABLES, 0);
    try {
        $first = $r->next();
        if (!$first || $first[0] !== 'meta') {
            fail('Copia este deteriorată.');
        }
        $meta = json_decode($r->payload($first[2]), true);
        if (!is_array($meta) || ($meta['format'] ?? '') !== COMPLETE_FORMAT || ($meta['formatVersion'] ?? null) !== 1) {
            fail('Acesta nu este un fișier „copie completă” ELECTRIC.');
        }
        if (version_compare((string)($meta['appVersion'] ?? '99'), APP_VERSION, '>')) {
            fail('Copia vine din versiunea ' . $meta['appVersion'] . ', mai nouă decât aceasta (' . APP_VERSION . '). Actualizează întâi platforma de aici.');
        }
        while (($rec = $r->next()) !== null) {
            [$type, $name, $len] = $rec;
            if ($type === 'row') {
                if (!in_array($name, COMPLETE_TABLES, true)) {
                    fail('Copia conține un tabel necunoscut.');
                }
                $json = $r->payload($len);
                $row = json_decode($json, true, 70);
                if (!is_array($row) || ($name === 'settings' ? !is_string($row['key'] ?? null) : !is_string($row['id'] ?? null))) {
                    fail('Copia conține un rând invalid.');
                }
                if ($name === 'settings' && complete_local_setting($row['key'])) {
                    continue;
                }
                $k = complete_row_key($name, $row);
                if (isset($seen[$k])) {
                    fail('Copia conține rânduri duplicate.');
                }
                $seen[$k] = true;
                $tables[$name]++;
                $tally->add(complete_category($name, $row), complete_row_hash($name, $row));
                fwrite($rows, $name . "\t" . $json . "\n");
            } elseif ($type === 'file') {
                if (!complete_safe_path($name)) {
                    fail('Copia conține o cale de fișier nepermisă: ' . $name);
                }
                $dest = $dir . '/fisiere/' . $name;
                if (!is_dir(dirname($dest)) && !mkdir(dirname($dest), 0700, true)) {
                    fail('Fișierul nu poate fi despachetat.', 500);
                }
                if (is_file($dest)) {
                    fail('Copia conține fișiere duplicate.');
                }
                $r->copyTo($len, $dest);
                $tally->add('files', $name . ' ' . $len);
                $tally->bytes += $len;
            } else {
                fail('Copia este deteriorată.');
            }
        }
        $r->close();
        fclose($rows);
    } catch (Throwable $e) {
        is_resource($rows) && fclose($rows);
        complete_rmtree($dir . '/fisiere');
        @unlink($dir . '/rows.ndjson');
        throw $e;
    }
    if (!$tables['users'] || !$tables['editions']) {
        complete_rmtree($dir . '/fisiere');
        fail('Copia nu conține utilizatori sau ediții.');
    }
    $content = $tally->result();
    $content['files']['bytes'] = $tally->bytes;
    $info = ['meta' => $meta, 'content' => $content, 'tables' => $tables];
    file_put_contents($dir . '/meta.json', jencode($info));
    // Despachetată și verificată: arhiva încărcată nu mai e necesară (spațiul pe disc se înjumătățește).
    @unlink($file);
    return $info;
}

/** Redenumire cu reîncercări (pe Windows un antivirus poate ține un fișier deschis câteva clipe). */
function complete_rename(string $from, string $to): bool
{
    for ($i = 0; $i < 8; $i++) {
        if (@rename($from, $to)) {
            return true;
        }
        clearstatcache();
        if (!file_exists($from)) {
            return false;
        }
        usleep(250000);
    }
    return false;
}

function complete_rmtree(string $path): void
{
    if (is_link($path) || is_file($path)) {
        @unlink($path);
        return;
    }
    if (!is_dir($path)) {
        return;
    }
    foreach (scandir($path) ?: [] as $n) {
        if ($n !== '.' && $n !== '..') {
            complete_rmtree($path . '/' . $n);
        }
    }
    @rmdir($path);
}

/** Ultima modificare dintr-un folder de import (folderul sau ce e direct în el). */
function complete_touched(string $dir): int
{
    $t = (int)@filemtime($dir);
    foreach (scandir($dir) ?: [] as $n) {
        $n !== '.' && $n !== '..' && ($t = max($t, (int)@filemtime($dir . '/' . $n)));
    }
    return $t;
}

/**
 * Un import nou: cele începute înainte și lăsate baltă (încărcate / verificate, dar neaplicate) nu mai ocupă spațiu.
 * Cele atinse în ultimele 2 minute rămân (un alt import chiar acum).
 */
function complete_drop_imports(string $except = ''): void
{
    foreach (glob(complete_dir() . '/imp-*', GLOB_ONLYDIR) ?: [] as $d) {
        if (basename($d) !== $except && complete_touched($d) < time() - 120) {
            complete_rmtree($d);
        }
    }
}

/** „Renunță” după verificare: folderul importului se șterge. */
function complete_cancel(array $b): array
{
    complete_rmtree(complete_dir() . '/' . complete_id($b['id'] ?? null));
    return ['ok' => true];
}

/** Importurile/exporturile neterminate mai vechi de o zi se șterg. */
function complete_cleanup(): void
{
    foreach (scandir(complete_dir()) ?: [] as $n) {
        $p = complete_dir() . '/' . $n;
        if ($n !== '.' && $n !== '..' && @filemtime($p) < time() - 86400) {
            complete_rmtree($p);
        }
    }
}

function complete_id(mixed $id): string
{
    if (!is_string($id) || !preg_match('/^(imp|exp)-[a-f0-9]{16}$/D', $id)) {
        fail('Identificator invalid.', 400);
    }
    return $id;
}

// ------------------------------------------------------------------------------------------------------------
// Rutele: export, încărcare, verificare, copie de siguranță, înlocuire, copiile de siguranță

function complete_label(array $meta): string
{
    return ($meta['laptop'] ?? false) ? 'laptop' : 'server';
}

function complete_filename(array $meta, string $kind = 'copie-completa'): string
{
    return 'ELECTRIC-' . $kind . '-' . complete_label($meta) . '-' . gmdate('Y-m-d-Hi', strtotime($meta['createdAt']) ?: time()) . '.electric-copie';
}

function complete_export(?array $u): array
{
    complete_cleanup();
    // Exporturile anterioare (deja descărcate) nu mai ocupă spațiu: rămâne doar cel nou.
    foreach (glob(complete_dir() . '/exp-*.electric-copie') ?: [] as $old) {
        if (@filemtime($old) < time() - 600) {
            @unlink($old);
        }
    }
    $id = 'exp-' . bin2hex(random_bytes(8));
    $path = complete_dir() . '/' . $id . '.electric-copie';
    try {
        $meta = complete_write($path, $u);
    } catch (Throwable $e) {
        @unlink($path);
        throw $e;
    }
    $src = complete_source() ?? [];
    $src['exportedAt'] = $meta['createdAt'];
    file_put_contents($GLOBALS['data_dir'] . '/sursa.json', jencode($src));
    $u && audit($u, 'Copie completă exportată', $meta['tables']['editions'] . ' ediții; ' . $meta['categories']['files']['count'] . ' fișiere');
    return ['id' => $id, 'bytes' => $meta['bytes'], 'name' => complete_filename($meta), 'createdAt' => $meta['createdAt']];
}

/** Descărcarea fișierului (pe laptop îl trimite direct serverul local, fără să treacă prin PHP). */
function complete_send(string $path, string $name): never
{
    if (!is_file($path)) {
        fail('Fișierul nu mai există. Exportă din nou.', 404);
    }
    while (ob_get_level() > 0) {
        ob_end_clean();
    }
    header('Content-Type: application/octet-stream');
    header('Content-Disposition: attachment; filename="' . preg_replace('/[^A-Za-z0-9_.-]/', '_', $name) . '"');
    header('Cache-Control: no-store');
    if (is_laptop()) {
        header('X-Electric-Sendfile: ' . $path);
        exit;
    }
    header('Content-Length: ' . filesize($path));
    readfile($path);
    exit;
}

function complete_download(string $id, string $name): never
{
    complete_send(complete_dir() . '/' . complete_id($id) . '.electric-copie', $name ?: 'ELECTRIC-copie-completa.electric-copie');
}

/** O bucată din fișierul încărcat (în ordine; repetarea aceleiași bucăți nu strică nimic). */
function complete_upload(string $raw): array
{
    $id = $_GET['id'] ?? '';
    $offset = filter_var($_GET['offset'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 0]]);
    if ($offset === false || $offset === null) {
        fail('Poziție invalidă.');
    }
    if ($id === '' && $offset === 0) {
        complete_cleanup();
        complete_drop_imports();
        $id = 'imp-' . bin2hex(random_bytes(8));
    }
    $dir = complete_dir(complete_id($id));
    $file = $dir . '/copie.electric-copie';
    clearstatcache();
    $size = is_file($file) ? filesize($file) : 0;
    if ($offset + strlen($raw) <= $size) {
        return ['id' => $id, 'received' => $size]; // bucată deja primită
    }
    if ($offset !== $size) {
        fail('Încărcarea s-a întrerupt. Reîncearcă de la început.', 409);
    }
    if ($size + strlen($raw) > 20 * 1024 * 1048576) {
        fail('Copia depășește 20 GB.', 413);
    }
    if (file_put_contents($file, $raw, FILE_APPEND | LOCK_EX) !== strlen($raw)) {
        fail('Încărcarea nu poate fi salvată (spațiu pe disc?).', 500);
    }
    return ['id' => $id, 'received' => $size + strlen($raw)];
}

/** Ce s-ar pierde: categoriile care diferă între starea de aici și starea de la care a plecat copia. */
function complete_changed(array $now, array $then): array
{
    $out = [];
    foreach (COMPLETE_CATEGORIES as $k => $label) {
        if (($now[$k]['hash'] ?? '') !== ($then[$k]['hash'] ?? '')) {
            $out[] = $label;
        }
    }
    return $out;
}

function complete_check(array $b): array
{
    $id = complete_id($b['id'] ?? null);
    $info = complete_unpack($id);
    $meta = $info['meta'];
    $here = complete_current_tally();
    $instance = complete_instance();
    $empty = !first('SELECT id FROM users LIMIT 1');
    $warnings = [];
    $lost = [];
    if (!$empty) {
        if (($meta['basedOn']['instance'] ?? null) === $instance) {
            // Copia vine de pe laptopul (sau serverul) care a luat datele de aici: s-a schimbat ceva aici între timp?
            $lost = complete_changed($here, $meta['basedOn']['categories'] ?? []);
            if ($lost) {
                $warnings[] = 'Aici s-au făcut modificări după ce datele au plecat de aici (' . complete_date_label($meta['basedOn']['createdAt'] ?? '') . '). Ele se pierd la import: ' . implode(', ', $lost) . '.';
            }
        } elseif (($meta['instance'] ?? null) === $instance) {
            $lost = complete_changed($here, $meta['categories'] ?? []);
            $lost && $warnings[] = 'Este o copie mai veche a acestei instalări. Se pierd modificările făcute de atunci: ' . implode(', ', $lost) . '.';
        } else {
            $warnings[] = 'Copia vine din altă instalare (' . ($meta['origin'] ?? '?') . '). Tot ce este aici se înlocuiește cu ea.';
        }
    }
    $mine = complete_source();
    $since = $mine['exportedAt'] ?? null;
    return [
        'id' => $id,
        'source' => [
            'laptop' => (bool)($meta['laptop'] ?? false),
            'origin' => $meta['origin'] ?? '',
            'createdAt' => $meta['createdAt'] ?? null,
            'by' => $meta['by'] ?? null,
            'appVersion' => $meta['appVersion'] ?? '',
        ],
        'categories' => array_map(fn($k, $label) => ['key' => $k, 'label' => $label, 'here' => $here[$k]['count'], 'copy' => $info['content'][$k]['count'],
            'same' => $here[$k]['hash'] === $info['content'][$k]['hash']] + ($k === 'files' ? ['hereBytes' => $here['files']['bytes'], 'copyBytes' => $info['content']['files']['bytes']] : []),
            array_keys(COMPLETE_CATEGORIES), COMPLETE_CATEGORIES),
        'identical' => !array_filter(array_keys(COMPLETE_CATEGORIES), fn($k) => $here[$k]['hash'] !== $info['content'][$k]['hash']),
        'lost' => $lost,
        'warnings' => $warnings,
        'empty' => $empty,
        'lastExportHere' => $since,
    ];
}

function complete_date_label(string $iso): string
{
    $t = strtotime($iso);
    return $t ? gmdate('d.m.Y H:i', $t) . ' UTC' : '?';
}

/** Copia de siguranță a stării de aici, chiar înainte de înlocuire (păstrate ultimele 3). */
function complete_backup(array $b, ?array $u): array
{
    $id = complete_id($b['id'] ?? null);
    $dir = complete_dir($id);
    if (!is_file($dir . '/meta.json')) {
        fail('Verifică întâi copia.', 409);
    }
    if (!first('SELECT id FROM users LIMIT 1')) {
        file_put_contents($dir . '/backup.json', jencode(['name' => null, 'revision' => revision()]));
        return ['ok' => true, 'backup' => null];
    }
    $name = gmdate('Y-m-d-His') . '-inainte-de-import.electric-copie';
    $path = complete_backup_dir() . '/' . $name;
    try {
        complete_write($path, $u);
    } catch (Throwable $e) {
        @unlink($path);
        throw $e;
    }
    $list = complete_backup_files();
    foreach (array_slice($list, COMPLETE_KEEP_BACKUPS) as $old) {
        @unlink(complete_backup_dir() . '/' . $old);
    }
    file_put_contents($dir . '/backup.json', jencode(['name' => $name, 'revision' => revision()]));
    return ['ok' => true, 'backup' => $name, 'bytes' => filesize($path)];
}

function complete_backup_files(): array
{
    $list = array_values(array_filter(scandir(complete_backup_dir()) ?: [], fn($n) => str_ends_with($n, '.electric-copie')));
    rsort($list, SORT_STRING);
    return $list;
}

function complete_backups(): array
{
    return ['backups' => array_map(fn($n) => ['name' => $n, 'bytes' => filesize(complete_backup_dir() . '/' . $n),
        'createdAt' => gmdate('Y-m-d\TH:i:s\Z', filemtime(complete_backup_dir() . '/' . $n))], complete_backup_files())];
}

function complete_backup_name(mixed $name): string
{
    if (!is_string($name) || !preg_match('/^[0-9-]{17}-[a-z-]+\.electric-copie$/D', $name) || !is_file(complete_backup_dir() . '/' . $name)) {
        fail('Copia de siguranță nu există.', 404);
    }
    return $name;
}

/** Restaurarea unei copii de siguranță: ca un import al ei (verificare, copie de siguranță, înlocuire). */
function complete_restore_prepare(array $b): array
{
    $name = complete_backup_name($b['name'] ?? null);
    complete_cleanup();
    complete_drop_imports();
    $id = 'imp-' . bin2hex(random_bytes(8));
    if (!copy(complete_backup_dir() . '/' . $name, complete_dir($id) . '/copie.electric-copie')) {
        fail('Copia de siguranță nu poate fi pregătită (spațiu pe disc?).', 500);
    }
    return ['id' => $id];
}

/** Înlocuirea: baza într-o singură tranzacție, fișierele prin redenumirea folderelor (rapid, reversibil). */
function complete_apply(array $b, ?array $u): array
{
    complete_long_running();
    if (($b['confirm'] ?? false) !== true) {
        fail('Confirmă înlocuirea.');
    }
    $id = complete_id($b['id'] ?? null);
    $dir = complete_dir($id);
    $info = is_file($dir . '/meta.json') ? decode((string)file_get_contents($dir . '/meta.json')) : null;
    $backup = is_file($dir . '/backup.json') ? decode((string)file_get_contents($dir . '/backup.json')) : null;
    if (!$info || !$backup || !is_file($dir . '/rows.ndjson')) {
        fail('Verifică întâi copia și fă copia de siguranță.', 409);
    }
    if ((int)$backup['revision'] !== revision()) {
        fail('Datele de aici s-au modificat după copia de siguranță. Reia importul.', 409);
    }
    $data = $GLOBALS['data_dir'];
    $old = $dir . '/vechi';
    complete_rmtree($old);
    mkdir($old, 0700);
    // 1. Fișierele: cele de acum trec în „vechi”, cele din copie le iau locul.
    $moved = [];
    $placed = [];
    $undo = function () use (&$moved, &$placed, $data, $old, $dir) {
        foreach (array_reverse($placed) as $n) {
            complete_rename($data . '/' . $n, $dir . '/fisiere/' . $n);
        }
        foreach (array_reverse($moved) as $n) {
            complete_rename($old . '/' . $n, $data . '/' . $n);
        }
    };
    try {
        // Se înlocuiesc doar folderele cu fișiere încărcate; altceva pus aici de mână rămâne.
        foreach (scandir($data) ?: [] as $n) {
            if (!in_array($n, COMPLETE_DATA_DIRS, true)) {
                continue;
            }
            if (!complete_rename($data . '/' . $n, $old . '/' . $n)) {
                throw new RuntimeException('Nu pot muta ' . $n);
            }
            $moved[] = $n;
        }
        foreach (scandir($dir . '/fisiere') ?: [] as $n) {
            if ($n === '.' || $n === '..') {
                continue;
            }
            if (!complete_rename($dir . '/fisiere/' . $n, $data . '/' . $n)) {
                throw new RuntimeException('Nu pot pune la loc ' . $n);
            }
            $placed[] = $n;
        }
        // 2. Baza de date: totul sau nimic.
        $result = atomic(fn() => complete_apply_rows($dir . '/rows.ndjson', $u));
    } catch (Throwable $e) {
        $undo();
        throw $e instanceof ApiError ? $e : new ApiError('Înlocuirea nu a reușit; datele de aici au rămas neschimbate. (' . $e->getMessage() . ')', 500);
    }
    // 3. De unde au venit datele de aici (pentru „ce s-a schimbat între timp” la întoarcere).
    $meta = $info['meta'];
    file_put_contents($data . '/sursa.json', jencode([
        'instance' => $meta['instance'] ?? null, 'createdAt' => $meta['createdAt'] ?? null, 'origin' => $meta['origin'] ?? null,
        'laptop' => $meta['laptop'] ?? false, 'categories' => $meta['categories'] ?? [], 'importedAt' => now_iso(),
    ]));
    complete_rmtree($dir);
    return ['ok' => true, 'backup' => $backup['name'], 'loggedOut' => $result['loggedOut']];
}

function complete_apply_rows(string $rowsFile, ?array $u): array
{
    // Utilizatorii: după identificator (aceleași conturi, cu parolele lor). Cei care nu sunt în copie: întâi inactivi
    // (fără sesiuni), la sfârșit șterși.
    $in = fopen($rowsFile, 'rb');
    $users = [];
    while (($line = fgets($in)) !== false) {
        [$table, $json] = explode("\t", rtrim($line, "\n"), 2);
        if ($table === 'users') {
            $users[] = decode($json);
        }
    }
    $ids = array_column($users, 'id');
    $names = array_column($users, 'username', 'id');
    $extra = [];
    foreach (rows('SELECT id,username FROM users') as $x) {
        // Numele de acum se eliberează întâi (în copie un cont poate avea numele pe care aici îl are altul).
        sql('UPDATE users SET username=? WHERE id=?', substr('~' . $x['id'], 0, 80), $x['id']);
        if (!in_array($x['id'], $ids, true)) {
            $extra[$x['id']] = $x['username'];
            sql('UPDATE users SET active=0 WHERE id=?', $x['id']);
            sql('DELETE FROM sessions WHERE user_id=?', $x['id']);
        }
    }
    $cols = ['id', 'username', 'name', 'role', 'password', 'active', 'created_at'];
    foreach ($users as $x) {
        $v = array_map(fn($c) => $x[$c] ?? null, $cols);
        if (first('SELECT id FROM users WHERE id=?', $x['id'])) {
            sql('UPDATE users SET username=?,name=?,role=?,password=?,active=?,created_at=? WHERE id=?', ...array_merge(array_slice($v, 1), [$x['id']]));
        } else {
            sql('INSERT INTO users(' . implode(',', $cols) . ') VALUES(?,?,?,?,?,?,?)', ...$v);
        }
    }
    foreach (['deliveries', 'offers', 'audit', 'editions'] as $t) {
        sql('DELETE FROM `' . $t . '`');
    }
    sql('DELETE FROM settings WHERE ' . complete_settings_where());
    rewind($in);
    // Inserări pregătite o singură dată pe tabel (zeci de mii de rânduri de istoric, într-o singură tranzacție).
    $prepared = [];
    while (($line = fgets($in)) !== false) {
        [$table, $json] = explode("\t", rtrim($line, "\n"), 2);
        if ($table === 'users') {
            continue;
        }
        $row = decode($json);
        $keys = array_keys($row);
        $sig = $table . '|' . implode(',', $keys);
        if (!isset($prepared[$sig])) {
            foreach ($keys as $k) {
                if (!preg_match('/^[a-z_]{1,40}$/D', $k)) {
                    throw new RuntimeException('Coloană invalidă în copie.');
                }
            }
            $prepared[$sig] = db()->prepare('INSERT INTO `' . $table . '`(' . implode(',', array_map(fn($k) => '`' . $k . '`', $keys)) . ') VALUES(' . implode(',', array_fill(0, count($keys), '?')) . ')');
        }
        $st = $prepared[$sig];
        $i = 0;
        foreach ($row as $v) {
            $st->bindValue(++$i, is_array($v) ? jencode($v) : $v, is_int($v) ? PDO::PARAM_INT : ($v === null ? PDO::PARAM_NULL : PDO::PARAM_STR));
        }
        $st->execute();
    }
    db()->exec('UPDATE transfer_control SET revision=revision+1 WHERE id=1');
    fclose($in);
    // Conturile care nu sunt în copie dispar (ca în copie); rămân, inactive, doar cele de care ține istoricul
    // exporturilor .electric.json de aici.
    foreach ($extra as $id => $name) {
        if (!first('SELECT id FROM transfer_packages WHERE actor=? LIMIT 1', $id)) {
            sql('DELETE FROM users WHERE id=?', $id);
        } else {
            sql('UPDATE users SET username=? WHERE id=?', in_array($name, $names, true) ? substr($name, 0, 60) . '~' . substr((string)$id, 0, 8) : $name, $id);
        }
    }
    // Sesiunile echipei rămân doar pentru conturile active; blocările după parole greșite pornesc de la zero
    // (conturile și parolele sunt acum cele din copie).
    sql('DELETE FROM sessions WHERE user_id NOT IN (SELECT id FROM users WHERE active=1)');
    sql('DELETE FROM attempts');
    $still = $u && first('SELECT id FROM users WHERE id=? AND active=1', $u['id']);
    if ($still) {
        audit($u, 'Copie completă importată', 'înlocuite: ediții, oferte, clienți, achiziții, documente, setări, fișiere');
    }
    return ['loggedOut' => !$still];
}

function complete_route(string $path, string $method, array $b, ?array $u): mixed
{
    $get = $method === 'GET';
    return match (true) {
        $path === 'transfer/full-export' && !$get => complete_export($u),
        $path === 'transfer/full-download' && $get => complete_download((string)($_GET['id'] ?? ''), (string)($_GET['name'] ?? '')),
        $path === 'transfer/full-upload' && !$get => complete_upload($GLOBALS['raw_upload'] ?? ''),
        $path === 'transfer/full-check' && !$get => complete_check($b),
        $path === 'transfer/full-backup' && !$get => complete_backup($b, $u),
        $path === 'transfer/full-apply' && !$get => complete_apply($b, $u),
        $path === 'transfer/full-backups' && $get => complete_backups(),
        $path === 'transfer/full-backup-download' && $get => complete_send(complete_backup_dir() . '/' . complete_backup_name($_GET['name'] ?? null), (string)$_GET['name']),
        $path === 'transfer/full-restore' && !$get => complete_restore_prepare($b),
        $path === 'transfer/full-cancel' && !$get => complete_cancel($b),
        default => fail('Operațiune de transfer inexistentă.', 404),
    };
}

<?php
declare(strict_types=1);
/**
 * Export / import al datelor comerciale (.electric.json), cu sumă de control SHA-256 compatibilă
 * cu 0.31.0, previzualizare, copie de siguranță automată și import într-o singură tranzacție.
 */
require_once __DIR__ . "/mail.php";
require_once __DIR__ . "/ach_api.php";
// ECMAScript-compatible JSON representation for the existing SHA-256 transfer envelope.
function js_json($v): string
{
    if (is_float($v)) {
        if (!is_finite($v)) {
            fail("Număr invalid.");
        }
        if ($v == 0) {
            return "0";
        }
        $text = strtolower(json_encode($v, JSON_THROW_ON_ERROR));
        $text = preg_replace("/\.0e/", "e", $text);
        if (str_contains($text, "e")) {
            [$mantissa, $exponent] = explode("e", $text);
            $e = (int) $exponent;
            $abs = abs($v);
            if ($abs >= 1e-6 && $abs < 1e21) {
                $neg = str_starts_with($mantissa, "-");
                $mantissa = ltrim($mantissa, "-");
                $point = strpos($mantissa, ".");
                $position = ($point === false ? strlen($mantissa) : $point) + $e;
                $digits = str_replace(".", "", $mantissa);
                $text =
                    $position <= 0
                        ? "0." . str_repeat("0", -$position) . $digits
                        : ($position >= strlen($digits)
                            ? $digits . str_repeat("0", $position - strlen($digits))
                            : substr($digits, 0, $position) . "." . substr($digits, $position));
                return ($neg ? "-" : "") . $text;
            }
            return $mantissa . "e" . ($e >= 0 ? "+" : "") . $e;
        }
        return $text;
    }
    if (is_array($v)) {
        if (array_is_list($v)) {
            return "[" . implode(",", array_map("js_json", $v)) . "]";
        }
        $v = (object) $v;
    }
    if (is_object($v)) {
        $pairs = [];
        foreach ($v as $k => $x) {
            $pairs[] = js_json((string) $k) . ":" . js_json($x);
        }
        return "{" . implode(",", $pairs) . "}";
    }
    return json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_LINE_TERMINATORS | JSON_THROW_ON_ERROR);
}
function transfer_wrap($data): object
{
    $file = (object) [
        "format" => "electric-commercial-data",
        "formatVersion" => 1,
        "appVersion" => DATA_COMPAT_VERSION,
        "createdAt" => now_iso(),
        "data" => $data,
    ];
    $file->checksum = hash("sha256", js_json($file));
    return $file;
}
function export_transfer(): object
{
    $profiles = rows("SELECT id,username,name,role,active,created_at FROM users ORDER BY id");
    $eds = rows("SELECT * FROM editions ORDER BY id");
    foreach ($eds as &$e) {
        $e["state"] = decode($e["state"], false);
    }
    unset($e);
    $offers = rows("SELECT * FROM offers ORDER BY id");
    foreach ($offers as &$o) {
        $o["snapshot"] = decode($o["snapshot"], false);
    }
    unset($o);
    $email = setting("email");
    $email = $email ? decode($email) : null;
    $ai = setting("ai");
    $ai = $ai ? decode($ai) : null;
    return transfer_wrap(
        (object) [
            "profiles" => $profiles,
            "editions" => $eds,
            "offers" => $offers,
            "deliveries" => rows("SELECT * FROM deliveries ORDER BY id"),
            "audit" => rows("SELECT * FROM audit ORDER BY id"),
            "records" => client_records(),
            // Achizițiile (2.10.0): versiunile anterioare ignoră câmpul; fișierele atașate rămân în folderul de date.
            "procurement" => ach_transfer_records(),
            "activeEdition" => setting("active_edition"),
            "workingEdition" => setting("working_edition_v2"),
            "email" => $email ? array_intersect_key($email, array_flip(["name", "from", "replyTo"])) : null,
            "ai" => $ai ? ["model" => $ai["model"]] : null,
        ],
    );
}
function transfer_read($input): object
{
    $raw = is_string($input) ? $input : jencode($input);
    if (strlen($raw) > MAX_TRANSFER) {
        fail("Fișierul depășește 50 MB.", 413);
    }
    $file = decode($raw, false);
    json_guard($file);
    if (
        !is_object($file) ||
        ($file->format ?? "") !== "electric-commercial-data" ||
        ($file->formatVersion ?? null) !== 1 ||
        !isset($file->data) ||
        !preg_match('/^[a-f0-9]{64}$/D', $file->checksum ?? "")
    ) {
        fail("Format de export neacceptat.");
    }
    if (
        version_compare($file->appVersion ?? "99.0.0", APP_VERSION, ">") &&
        version_compare($file->appVersion ?? "99.0.0", DATA_COMPAT_VERSION, ">")
    ) {
        fail("Actualizează aplicația înainte de importul acestei versiuni.");
    }
    $checksum = $file->checksum;
    $copy = clone $file;
    unset($copy->checksum);
    if (!hash_equals($checksum, hash("sha256", js_json($copy)))) {
        fail("Fișierul este incomplet sau a fost modificat. Exportă-l din nou.");
    }
    $d = decode(jencode($file->data));
    foreach (["profiles", "editions", "offers", "deliveries", "audit"] as $k) {
        if (!isset($d[$k]) || !is_array($d[$k]) || count($d[$k]) > 100000) {
            fail("Structură de transfer invalidă.");
        }
        unique_rows($d[$k], $k);
    }
    if (!$d["editions"] || count($d["editions"]) > 2000 || count($d["profiles"]) > 2000) {
        fail("Număr de ediții sau conturi invalid.");
    }
    unique_rows($d["profiles"], "utilizatori", "username");
    unique_rows($d["offers"], "numere oferte", "number");
    unique_rows($d["offers"], "cereri oferte", "request_key");
    unique_rows($d["deliveries"], "trimiteri", "request_key");
    $people = array_column($d["profiles"], "id");
    $eds = array_column($d["editions"], null, "id");
    $offers = array_column($d["offers"], null, "id");
    $actor = function ($id) use ($people) {
        if (!in_array($id, $people, true)) {
            fail("Autor inexistent în transfer.");
        }
    };
    foreach ($d["profiles"] as $p) {
        if (!preg_match('/^[a-z0-9._@-]{3,80}$/D', $p["username"]) || !in_array($p["role"], ["admin", "agent"])) {
            fail("Profil invalid.");
        }
    }
    foreach ($d["editions"] as $e) {
        $actor($e["created_by"]);
        if (
            !in_array($e["status"], ["draft", "published"]) ||
            !is_int($e["revision"]) ||
            $e["revision"] < 1 ||
            (!empty($e["parent_id"]) && !isset($eds[$e["parent_id"]]))
        ) {
            fail("Ediție invalidă.");
        }
        if (($e["state"]["schemaVersion"] ?? null) !== 2) {
            fail("Exportă mai întâi datele din versiunea desktop 0.23 sau 0.24. Ediția veche nu a fost modificată.");
        }
        validate_state($e["state"]);
    }
    foreach ($d["offers"] as $o) {
        $actor($o["created_by"]);
        $snap = $o["snapshot"];
        if (
            !isset($eds[$o["edition_id"]]) ||
            (!empty($o["parent_id"]) && !isset($offers[$o["parent_id"]])) ||
            ($snap["editionId"] ?? null) !== $o["edition_id"] ||
            ($snap["number"] ?? null) !== $o["number"] ||
            empty($snap["lines"]) ||
            count($snap["lines"]) > 500
        ) {
            fail("Ofertă cu referințe invalide.");
        }
        foreach ($snap["lines"] as $l) {
            required_number($l["quantity"], "cantitatea ofertei", true);
            required_number($l["unitPrice"], "prețul ofertei");
        }
        foreach (["totalNet", "totalVat", "totalGross"] as $k) {
            required_number($snap[$k] ?? null, "totalul ofertei");
        }
    }
    foreach ($d["audit"] as $a) {
        $actor($a["actor"]);
    }
    foreach ($d["deliveries"] as $t) {
        $actor($t["actor"]);
        if (!isset($offers[$t["offer_id"]])) {
            fail("Lipsește oferta trimiterii.");
        }
    }
    if (isset($d["records"])) {
        if (!is_array($d["records"]) || count($d["records"]) > 200000) {
            fail("Structură de transfer invalidă.");
        }
        unique_rows($d["records"], "clienți și comenzi", "key");
        foreach ($d["records"] as $r) {
            if (!preg_match('/^(client|order):[A-Za-z0-9_-]{1,100}$/D', (string) ($r["key"] ?? "")) || !is_string($r["value"] ?? null) || !is_array(decode($r["value"]))) {
                fail("Înregistrare de client sau comandă invalidă.");
            }
        }
    }
    if (isset($d["procurement"])) {
        ach_transfer_check($d["procurement"]);
    }
    if (!empty($d["activeEdition"]) && ($eds[$d["activeEdition"]]["status"] ?? null) !== "published") {
        fail("Ediție activă invalidă.");
    }
    if (!empty($d["workingEdition"]) && !isset($eds[$d["workingEdition"]])) {
        fail("Ediție de lucru inexistentă.");
    }
    return $file;
}
function transfer_summary(object $file): array
{
    $d = decode(jencode($file->data));
    $e =
        find_row($d["editions"], $d["workingEdition"] ?? "") ??
        (find_row($d["editions"], $d["activeEdition"] ?? "") ?? end($d["editions"]));
    $s = $e["state"];
    return [
        "createdAt" => $file->createdAt,
        "appVersion" => $file->appVersion,
        "editions" => count($d["editions"]),
        "offers" => count($d["offers"]),
        "clients" => count(array_filter($d["records"] ?? [], fn($r) => str_starts_with($r["key"], "client:"))),
        "products" => count($s["products"] ?? []),
        "preforms" => count($s["preforms"] ?? []),
        "suppliers" => count($s["suppliers"] ?? []),
        "machines" => count($s["machines"] ?? []),
        "users" => count($d["profiles"]),
        "purchaseOrders" => isset($d["procurement"]) ? count(array_filter($d["procurement"], fn($r) => str_starts_with($r["key"], "ach:order:"))) : null,
        "purchaseSuppliers" => isset($d["procurement"]) ? count(array_filter($d["procurement"], fn($r) => str_starts_with($r["key"], "ach:sup:"))) : null,
        "workingName" => $e["name"],
        "activeName" => find_row($d["editions"], $d["activeEdition"] ?? "")["name"] ?? "Nicio ediție activă",
    ];
}
function revision(): int
{
    return (int) (first("SELECT revision FROM transfer_control WHERE id=1")["revision"] ?? 0);
}
function save_package(string $id, string $kind, array $u, object $file, int $baseline, ?string $expires = null): void
{
    $raw = js_json($file);
    if (strlen($raw) > MAX_TRANSFER) {
        fail("Exportul depășește 50 MB.", 413);
    }
    sql(
        "INSERT INTO transfer_packages(id,kind,actor,created_at,expires_at,baseline,summary) VALUES(?,?,?,?,?,?,?)",
        $id,
        $kind,
        $u["id"],
        now_iso(),
        $expires,
        $baseline,
        jencode(transfer_summary($file)),
    );
    $part = 0;
    for ($i = 0; $i < strlen($raw); ) {
        $chunk = mb_strcut($raw, $i, 100000, "UTF-8");
        sql("INSERT INTO transfer_chunks(id,package_id,part,content) VALUES(?,?,?,?)", $id . ":" . $part, $id, $part, $chunk);
        $i += strlen($chunk);
        $part++;
    }
}
function package_file(string $id): object
{
    $chunks = rows("SELECT content FROM transfer_chunks WHERE package_id=? ORDER BY part", $id);
    if (!$chunks) {
        fail("Fișier de transfer inexistent.", 404);
    }
    return transfer_read(implode("", array_column($chunks, "content")));
}
function transfer_preview(array $u, array $body, $bodyObj): array
{
    return atomic(function () use ($u, $body, $bodyObj) {
        $file = !empty($body["backupId"]) ? backup_file($body["backupId"]) : transfer_read($bodyObj->file ?? null);
        $current = export_transfer();
        $id = uuid();
        $expires = gmdate("Y-m-d\TH:i:s", time() + 1800) . ".000Z";
        save_package($id, "preview", $u, $file, revision(), $expires);
        $names = array_column($current->data->profiles, "username");
        $new = count(array_filter($file->data->profiles, fn($p) => !in_array($p->username, $names, true)));
        return [
            "id" => $id,
            "source" => transfer_summary($file),
            "current" => transfer_summary($current),
            "newUsers" => $new,
            "expiresAt" => $expires,
            "warnings" => [
                "Importul înlocuiește politicile și ofertele de aici. Se păstrează automat o copie înainte de import.",
                "Conturile noi sunt importate ca agenți inactivi. Setează-le parole înainte de activare.",
                "Parolele și cheile API nu se transferă. Conexiunile existente ale acestei instalări se păstrează.",
                "Achizițiile (furnizori, prețuri, comenzi) se înlocuiesc doar dacă fișierul le conține. Fișierele atașate comenzilor rămân pe serverul de unde au fost încărcate.",
            ],
        ];
    });
}
function backup_file(string $id): object
{
    if (!first("SELECT id FROM transfer_packages WHERE id=? AND kind='backup'", $id)) {
        fail("Copia nu există.", 404);
    }
    return package_file($id);
}
function transfer_apply(array $u, array $body): array
{
    if (($body["confirm"] ?? false) !== true) {
        fail("Confirmă importul.");
    }
    return atomic(function () use ($u, $body) {
        $job = first("SELECT * FROM transfer_packages WHERE id=? AND kind='preview' AND actor=?", $body["id"] ?? "", $u["id"]);
        if (!$job) {
            fail("Previzualizare inexistentă.", 404);
        }
        if ($job["applied_at"]) {
            return ["ok" => true, "backupId" => $job["backup_id"], "alreadyApplied" => true];
        }
        if ($job["expires_at"] < now_iso() || revision() !== $job["baseline"]) {
            fail("Datele s-au modificat sau previzualizarea a expirat. Reia previzualizarea.", 409);
        }
        $file = package_file($job["id"]);
        if (first("SELECT id FROM deliveries WHERE status='pending' LIMIT 1")) {
            fail(
                "Există o trimitere e-mail în curs. Așteaptă confirmarea sau solicită verificarea jurnalului SMTP înainte de import.",
                409,
            );
        }
        $before = export_transfer();
        $backup = uuid();
        save_package($backup, "backup", $u, $before, revision());
        $map = [];
        foreach ($file->data->profiles as $p) {
            $existing = first("SELECT id FROM users WHERE username=?", $p->username);
            $id = $existing["id"] ?? uuid();
            $map[$p->id] = $id;
            if (!$existing) {
                sql(
                    "INSERT INTO users(id,username,name,role,password,active,created_at) VALUES(?,?,?,?,?,0,?)",
                    $id,
                    $p->username,
                    $p->name,
                    "agent",
                    secure_password_hash(bin2hex(random_bytes(32))),
                    $p->created_at,
                );
            }
        }
        foreach (["deliveries", "offers", "editions", "audit"] as $table) {
            sql("DELETE FROM " . $table);
        }
        $columns = [
            "editions" => ["id", "name", "status", "revision", "parent_id", "state", "created_at", "updated_at", "created_by"],
            "offers" => [
                "id",
                "number",
                "title",
                "customer",
                "county",
                "segment",
                "edition_id",
                "parent_id",
                "snapshot",
                "created_by",
                "created_at",
                "request_key",
            ],
            "deliveries" => [
                "id",
                "offer_id",
                "recipient",
                "subject",
                "actor",
                "request_key",
                "payload_hash",
                "status",
                "provider_id",
                "created_at",
            ],
            "audit" => ["id", "actor", "action", "detail", "created_at"],
        ];
        foreach ($columns as $table => $keys) {
            foreach ($file->data->$table as $r) {
                $values = [];
                foreach ($keys as $k) {
                    $v = $r->$k ?? null;
                    if (in_array($k, ["created_by", "actor"])) {
                        $v = $map[$v];
                    }
                    if (in_array($k, ["state", "snapshot"])) {
                        $v = js_json($v);
                    }
                    $values[] = $v;
                }
                sql(
                    "INSERT INTO " .
                        $table .
                        "(" .
                        implode(",", $keys) .
                        ") VALUES(" .
                        implode(",", array_fill(0, count($keys), "?")) .
                        ")",
                    ...$values,
                );
            };
        }
        if (isset($file->data->records)) {
            // Exporturile din 2.0 conțin clienții și comenzile; cele mai vechi le lasă neschimbate.
            sql("DELETE FROM settings WHERE `key` LIKE 'client:%' OR `key` LIKE 'order:%'");
            foreach ($file->data->records as $r) {
                set_setting($r->key, $r->value);
            }
        }
        if (isset($file->data->procurement)) {
            // Conturile se potrivesc după utilizator: identificatorii colegilor din achiziții se traduc la cei de aici.
            $ids = array_filter($map, fn($to, $from) => $to !== $from, ARRAY_FILTER_USE_BOTH);
            $records = array_map(fn($r) => ["key" => $r->key, "value" => $ids ? strtr($r->value, $ids) : $r->value], $file->data->procurement);
            ach_transfer_apply($records);
        }
        foreach (["active_edition" => "activeEdition", "working_edition_v2" => "workingEdition"] as $k => $src) {
            sql("DELETE FROM settings WHERE `key`=?", $k);
            if ($file->data->$src) {
                set_setting($k, $file->data->$src);
            }
        }
        import_email_settings(isset($file->data->email) ? (array) $file->data->email : null);
        foreach (["ai"] as $k) {
            $old = setting($k);
            $old = $old ? decode($old) : [];
            $new = $file->data->$k;
            if ($new) {
                $v = (array) $new;
                if (isset($old["token"])) {
                    $v["token"] = $old["token"];
                }
                set_setting($k, jencode($v));
            } elseif (empty($old["token"])) {
                sql("DELETE FROM settings WHERE `key`=?", $k);
            }
        }
        audit($u, "Date importate", count($file->data->editions) . " ediții; copie: " . $backup);
        sql("UPDATE transfer_packages SET applied_at=?,backup_id=? WHERE id=?", now_iso(), $backup, $job["id"]);
        return ["ok" => true, "backupId" => $backup, "alreadyApplied" => false, "workingEdition" => $file->data->workingEdition];
    });
}

/**
 * 2.24.0 · Exportul unei ediții (politica comercială: produse, utilaje, cheltuieli, rețete, politici, transport…),
 * pentru lucru pe altă instalare (ex. pe calculator, fără internet) și înapoi. Clienții, ofertele, achizițiile și
 * conturile NU sunt în fișier: importul ediției nu le atinge.
 */
function edition_export_file(string $id): object
{
    $e = get_edition($id);
    $file = (object)[
        'format' => 'electric-edition',
        'formatVersion' => 1,
        'appVersion' => APP_VERSION,
        'createdAt' => now_iso(),
        'origin' => (string)($GLOBALS['config']['origin'] ?? ''),
        'edition' => (object)[
            'id' => $e['id'],
            'name' => $e['name'],
            'revision' => (int)$e['revision'],
            'status' => $e['status'],
            'updatedAt' => $e['updated_at'],
        ],
        'state' => decode($e['stateRaw'], false),
    ];
    $file->checksum = hash('sha256', js_json($file));
    return $file;
}

/** Verifică fișierul unei ediții (format, versiune, sumă de control, regulile datelor) înainte de preluare. */
function edition_file_check($file): array
{
    if (
        !is_object($file) ||
        ($file->format ?? '') !== 'electric-edition' ||
        ($file->formatVersion ?? null) !== 1 ||
        !isset($file->state) ||
        !is_object($file->state) ||
        !preg_match('/^[a-f0-9]{64}$/D', (string)($file->checksum ?? ''))
    ) {
        if (is_object($file) && ($file->format ?? '') === 'electric-commercial-data') {
            fail('Acesta este exportul complet al datelor: se importă la „2. Importă și verifică” (înlocuiește toate datele).');
        }
        fail('Selectează fișierul ediției (.electric-editie.json), generat la „Exportă ediția”.');
    }
    if (version_compare((string)($file->appVersion ?? '99.0.0'), APP_VERSION, '>')) {
        fail('Ediția a fost exportată din versiunea ' . $file->appVersion . ', mai nouă decât aceasta (' . APP_VERSION . '). Actualizează aplicația înainte de import.');
    }
    $copy = clone $file;
    unset($copy->checksum);
    if (!hash_equals($file->checksum, hash('sha256', js_json($copy)))) {
        fail('Fișierul ediției este incomplet sau a fost modificat. Exportă-l din nou.');
    }
    $state = decode(jencode($file->state));
    validate_state($state);
    return [
        'ok' => true,
        'appVersion' => $file->appVersion,
        'createdAt' => $file->createdAt ?? null,
        'origin' => $file->origin ?? '',
        'edition' => $file->edition ?? null,
        'products' => count($state['products'] ?? []),
        'machines' => count($state['machines'] ?? []),
    ];
}

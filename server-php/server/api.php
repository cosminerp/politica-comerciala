<?php
declare(strict_types=1);
/**
 * ELECTRIC · Politică comercială — punctul de intrare al API-ului (/api/...).
 * Toate rutele din 0.31.0, cu aceleași răspunsuri; citirile nu mai blochează baza de date,
 * răspunsurile mari sunt comprimate, iar prețurile se calculează cu motorul indexat.
 */

require __DIR__ . '/lib/core.php';
require __DIR__ . '/lib/boot.php';
require __DIR__ . '/lib/validation.php';
require __DIR__ . '/lib/clean.php';
require __DIR__ . '/lib/engine.php';
require __DIR__ . '/lib/editions.php';
require __DIR__ . '/lib/quotes.php';
require __DIR__ . '/lib/clients.php';
require __DIR__ . '/lib/library.php';
require __DIR__ . '/lib/company.php';
require __DIR__ . '/lib/negotiation.php';
require __DIR__ . '/lib/portal.php';
require __DIR__ . '/lib/revisions.php';
require __DIR__ . '/lib/ach_core.php';
require __DIR__ . '/lib/ppwr.php';
require __DIR__ . '/lib/accounts.php';

/** Trimite JSON (comprimat gzip când browserul acceptă și răspunsul e mare). */
function send_json(string $json, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Vary: Accept-Encoding');
    $gzip = strlen($json) > 2048 && str_contains($_SERVER['HTTP_ACCEPT_ENCODING'] ?? '', 'gzip')
        && !ini_get('zlib.output_compression') && function_exists('gzencode') && !headers_sent();
    if ($gzip) {
        $body = gzencode($json, 5);
        header('Content-Encoding: gzip');
        header('Content-Length: ' . strlen($body));
        echo $body;
    } else {
        header('Content-Length: ' . strlen($json));
        echo $json;
    }
    exit;
}

function json_response(mixed $data, int $status = 200): never
{
    send_json(jencode($data), $status);
}

function download_bytes(string $bytes, string $type, string $filename, bool $inline = false): never
{
    header('Content-Type: ' . $type);
    header('Content-Disposition: ' . ($inline ? 'inline' : 'attachment') . '; filename="' . preg_replace('/[^A-Za-z0-9_.-]/', '_', $filename) . '"');
    header('Content-Length: ' . strlen($bytes));
    echo $bytes;
    exit;
}

/** Datele de lucru: ediții, ediția consultată, prețurile de vânzare (agenți), istoricul ofertelor. */
function load_data(array $u, string $method, array $b): string
{
    if (ach_only($u) || ppwr_only($u)) {
        // Cont doar pentru achiziții / doar pentru documentație: fără politica comercială, clienți sau oferte.
        return jencode(['fx' => null, 'flexCategories' => [], 'user' => $u + ['canNegotiate' => false, 'ach' => ach_me($u), 'docs' => ppwr_me($u)], 'activeId' => null, 'workingId' => null, 'editions' => [],
            'edition' => null, 'products' => [], 'priceChanges' => null, 'localities' => [], 'counties' => [], 'vat' => null, 'quotes' => [], 'clients' => [], 'flexCatalog' => null,
            'nextRevisionName' => null, 'procurementOnly' => ach_only($u), 'docsOnly' => ppwr_only($u)]);
    }
    $isAdmin = $u['role'] === 'admin';
    $query = $method === 'POST'
        ? array_replace($b['context'] ?? [], ['scope' => $b['scope'] ?? 'work', 'edition' => $b['editionId'] ?? '', 'quantities' => $b['quantities'] ?? [], 'packagings' => $b['packagings'] ?? [], 'accessories' => $b['accessories'] ?? [], 'units' => $b['units'] ?? []])
        : $_GET;
    $pricesOnly = ($b['pricesOnly'] ?? false) === true;
    $active = setting('active_edition');
    $working = $isAdmin ? working_edition($u) : null;
    $editions = rows('SELECT id,name,status,revision,parent_id,created_at,updated_at FROM editions ' . ($isAdmin ? '' : "WHERE status='published' ") . 'ORDER BY created_at DESC');
    $id = $query['edition'] ?? '';
    if (!$id) {
        $id = ($query['scope'] ?? '') === 'offer' ? ($active ?? $working) : ($working ?? $active);
    }
    if (!$id && $isAdmin) {
        $id = $editions[0]['id'] ?? null;
    }
    if (!$isAdmin && empty($query['edition'])) {
        $id = $active;
    }
    $ed = $id ? get_edition($id) : null;
    if (!$isAdmin && $ed && $ed['status'] !== 'published') {
        fail('Această ediție nu este publicată.', 403);
    }
    $ctx = checked('contextSchema', ['county' => $query['county'] ?? 'vrancea', 'segment' => $query['segment'] ?? 'distributor', 'delivery' => $query['delivery'] ?? 'exw',
            'locality' => $query['locality'] ?? '', 'quantity' => (float)($query['quantity'] ?? 1000), 'fullPallet' => in_array($query['fullPallet'] ?? false, [true, '1', 'true'], true)]
            + (isset($query['packaging']) ? ['packaging' => $query['packaging']] : [])
            + (!empty($query['clientId']) ? ['clientId' => (string)$query['clientId']] : []));
    $ctx['clientRates'] = client_rates($ctx['clientId'] ?? null);
    $maps = [];
    foreach (['quantities', 'packagings', 'accessories', 'units'] as $k) {
        $v = $query[$k] ?? [];
        if (is_string($v)) {
            $v = decode($v);
        }
        if (!is_array($v) || count($v) > 500) {
            fail('Selecție invalidă.');
        }
        $maps[$k] = $v;
    }
    $withPrices = !$isAdmin || ($b['includePrices'] ?? true);
    $products = [];
    // 2.14.0: schimbarea prețurilor față de ediția anterioară („Preț actualizat”) o vede doar administratorul.
    $previous = $isAdmin && $ed && $ed['status'] === 'published' && $withPrices ? previous_published_edition($ed) : null;
    if ($ed && $withPrices) {
        $engine = new Engine($ed['state']);
        $oldEngine = $previous ? new Engine($previous['state']) : null;
        foreach ($ed['state']['products'] as $p) {
            if (!$p['active']) {
                continue;
            }
            $selected = array_replace($ctx, ['quantity' => $maps['quantities'][$p['id']] ?? $ctx['quantity'], 'packaging' => $maps['packagings'][$p['id']] ?? $ctx['packaging'] ?? null,
                'accessory' => is_string($maps['accessories'][$p['id']] ?? null) ? $maps['accessories'][$p['id']] : null]);
            $unit = $maps['units'][$p['id']] ?? $p['unit'];
            $v = $engine->selling($p, $selected, $unit);
            if ($v['price']['ok'] && $oldEngine) {
                $old = $oldEngine->product($p['id']);
                $before = $old && $old['active'] ? $oldEngine->selling($old, $selected, $unit) : null;
                $v['change'] = !$before || !$before['price']['ok'] ? 'new'
                    : ($before['price']['net'] != $v['price']['net'] || $before['price']['gross'] != $v['price']['gross'] ? 'updated' : 'same');
            }
            if ($isAdmin || $v['price']['ok']) {
                $products[] = $v;
            }
        }
    }
    $priceChanges = $previous ? [
        'previousEdition' => $previous['name'],
        'new' => count(array_filter($products, fn($v) => ($v['change'] ?? '') === 'new')),
        'updated' => count(array_filter($products, fn($v) => ($v['change'] ?? '') === 'updated')),
    ] : null;
    $edition = $ed ? array_intersect_key($ed, array_flip(['id', 'name', 'status', 'revision'])) : null;
    if ($pricesOnly) {
        // Reîncărcarea prețurilor după schimbarea condițiilor: doar ce se schimbă.
        return jencode(['edition' => $edition, 'products' => $products, 'priceChanges' => $priceChanges, 'pricesOnly' => true]);
    }
    $quotes = rows('SELECT o.id,o.number,o.title,o.customer,o.county,o.segment,o.edition_id,o.parent_id,o.created_by,o.created_at,e.name AS edition_name,(o.snapshot LIKE \'%"negotiated":{%\') AS negotiated FROM offers o LEFT JOIN editions e ON e.id=o.edition_id ' . ($isAdmin ? '' : 'WHERE o.created_by=? ') . 'ORDER BY o.created_at DESC LIMIT 300', ...($isAdmin ? [] : [$u['id']]));
    $confirmed = confirmed_offer_ids();
    foreach ($quotes as &$x) {
        $x['orders'] = $confirmed[$x['id']] ?? 0;
    }
    unset($x);
    $s = $ed['state'] ?? [];
    $result = [
        'fx' => $s['config']['fx'] ?? null,
        'flexCategories' => $s['flexCategories'] ?? resource_json('flexCategories.json'),
        'user' => $u + ['canNegotiate' => can_negotiate($u), 'ach' => ach_me($u), 'docs' => ppwr_me($u)],
        'activeId' => $active,
        'workingId' => $working,
        'editions' => $editions,
        'edition' => $edition,
        'products' => $products,
        'priceChanges' => $priceChanges,
        'localities' => array_map(fn($l) => array_intersect_key($l, array_flip(['id', 'countyId', 'name'])), $s['localities'] ?? []),
        'counties' => array_map(fn($c) => array_intersect_key($c, array_flip(['id', 'name'])), $s['counties'] ?? []),
        'vat' => $s['config']['vat'] ?? null,
        'quotes' => $quotes,
        'clients' => clients_list($u),
        'flexCatalog' => flex_catalog($s),
        'nextRevisionName' => $isAdmin ? next_revision_name($editions) : null,
        // 2.16.0: denumirile secțiilor și ale familiilor (redenumibile), pentru toți utilizatorii.
        'labels' => ['families' => (object)($s['familyLabels'] ?? []), 'sections' => (object)($s['sectionLabels'] ?? []),
            // 2.19.0: subcategoriile active ale familiilor (filtre la ofertare)
            'subcategories' => (object)array_map(fn($l) => array_values(array_map(fn($x) => ['id' => $x['id'], 'name' => $x['name']], array_filter($l, fn($x) => ($x['active'] ?? true) !== false))), $s['subcategories'] ?? [])],
    ];
    $json = jencode($result);
    if ($isAdmin && ($b['omitState'] ?? false) !== true) {
        // Ediția completă este trimisă exact cum e salvată, fără decodare și recodare.
        $json = substr($json, 0, -1) . ',"state":' . ($ed ? $ed['stateRaw'] : 'null') . '}';
    }
    return $json;
}

/** Ce văd agenții despre familiile flexibile: geometrie, valori implicite, unități, minime (fără costuri și trasee). */
function flex_catalog(array $s): ?array
{
    $fs = $s['flexSettings'] ?? null;
    if (!$fs || ($fs['version'] ?? null) !== 1) {
        return null;
    }
    return ['materials' => array_map(fn($m) => array_intersect_key($m, array_flip(['id', 'name', 'density'])), $fs['materials']),
        'recipes' => array_values(array_map(fn($r) => array_intersect_key($r, array_flip(['id', 'name', 'materials', 'families'])),
            // 2.16.0: doar rețetele folosite la ambalaje flexibile (lista e comună cu PE/PP și injecția).
            array_filter($fs['recipes'] ?? [], fn($r) => ($r['active'] ?? true) !== false && in_array('film', recipe_sections($r), true)))),
        'families' => array_values(array_map(fn($f) => array_intersect_key($f, array_flip(['id', 'name', 'geometry', 'printable', 'units', 'defaults', 'minimums', 'active', 'drawing'])),
            array_filter($fs['families'], fn($f) => ($f['active'] ?? true) !== false))),
        // 2.22.0: produsele la kilogram (politica de preț pe kg) din care reperele cu dimensiuni își pot lua prețul pe kg.
        'kgBases' => flex_kg_bases_public($s)];
}

/** Produsele la kilogram active (fără costuri): familia, imprimarea și amestecul, pentru reperele configurate la ofertare. */
function flex_kg_bases_public(array $s): array
{
    $out = [];
    foreach ($s['products'] ?? [] as $p) {
        $f = $p['flex'] ?? null;
        if (!$p['active'] || ($p['family'] ?? '') !== FLEX_FAMILY || !$f || empty($f['perKg']) || !empty($f['priceFromId'])) {
            continue;
        }
        $out[] = ['id' => $p['id'], 'name' => $p['name'], 'familyId' => $f['familyId'] ?? null, 'printed' => !empty($f['printed']),
            'recipeId' => $f['recipeId'] ?? null, 'materials' => $f['materials'] ?? []];
    }
    return $out;
}

/** Prețul reperelor configurate la ofertare (agenți și administratori), cu aceleași reguli ca la emitere. */
function flex_quote(array $u, array $b): array
{
    $in = checked('flexQuoteSchema', $b);
    [$e, $engine] = edition_engine($in['editionId']);
    if ($u['role'] !== 'admin' && $e['status'] !== 'published') {
        fail('Activează ediția înainte de ofertare.', 409);
    }
    $ctx = $in['context'];
    $ctx['clientRates'] = client_rates($ctx['clientId'] ?? null);
    $out = [];
    foreach ($in['items'] as $i) {
        try {
            $p = quote_configured_product($engine, $i);
            $price = $engine->priceForUnit($p, array_replace($ctx, ['quantity' => $i['quantity']]), $i['unit']);
            $pub = flex_public($engine->s, $p);
            $fs = $engine->s['flexSettings'];
            $fam = flex_require_family($fs, $p);
            $geo = flex_geometry($fs, $fam, flex_effective_config($engine->s, $p));
            $check = in_array($i['unit'], flex_units($fam, $geo), true) ? flex_minimum_check($geo, flex_minimum($fam, $p), $i['unit'], (float)$i['quantity']) : null;
            $out[] = ['key' => $i['key'], 'stableKey' => $p['id'], 'ok' => $price['ok'], 'error' => $price['ok'] ? null : $price['error'],
                'price' => $price['ok'] ? array_intersect_key($price, array_flip(['net', 'gross', 'display'])) : null, 'unit' => $i['unit'], 'flex' => $pub,
                'minimum' => $check, 'unitOptions' => flex_units($fam, $geo), 'segment' => $price['ok'] ? ($price['segment'] ?? null) : null];
        } catch (Throwable $err) {
            $out[] = ['key' => $i['key'], 'ok' => false, 'error' => $err->getMessage()];
        }
    }
    return ['items' => $out];
}

function handle_api(string $path, string $method, array $b, object $bo): mixed
{
    if ($path === 'status' && $method === 'GET') {
        return ['initialized' => (bool)first('SELECT id FROM users LIMIT 1'), 'canSetup' => false, 'laptop' => is_laptop()];
    }
    // 2.25.0 · Laptopul nou (fără date): se aduce copia completă de pe server, fără autentificare (serverul local
    // răspunde doar pe acest calculator). După import, conturile sunt cele de pe server.
    if (str_starts_with($path, 'transfer/full-') && is_laptop() && !first('SELECT id FROM users LIMIT 1')) {
        require_once __DIR__ . '/lib/complete.php';
        if (!in_array($path, ['transfer/full-upload', 'transfer/full-check', 'transfer/full-backup', 'transfer/full-apply', 'transfer/full-cancel'], true)) {
            fail('Laptopul nu are încă date: adu întâi copia completă de pe server.', 409);
        }
        return complete_route($path, $method, $b, null);
    }
    if ($path === 'setup' && $method === 'POST') {
        is_laptop() && fail('Pe laptop nu se creează conturi: se aduce copia completă de pe server.', 409);
        throttle('setup:' . ($_SERVER['REMOTE_ADDR'] ?? 'unknown'));
        if (!is_string($b['token'] ?? null) || !hash_equals($GLOBALS['config']['setup_token'], $b['token'])) {
            fail('Codul de activare nu este valid.', 403);
        }
        $c = checked('credentialsSchema', $b);
        $c['name'] = clean_field('person', $c['name'], 'Numele', true);
        return atomic(function () use ($c) {
            if (first('SELECT id FROM users LIMIT 1')) {
                fail('Platforma este deja activată.', 409);
            }
            $id = uuid();
            $eid = uuid();
            $date = now_iso();
            sql('INSERT INTO users(id,username,name,role,password,active,created_at) VALUES(?,?,?,?,?,1,?)', $id, $c['username'], $c['name'], 'admin', secure_password_hash($c['password']), $date);
            sql('INSERT INTO editions(id,name,status,revision,parent_id,state,created_at,updated_at,created_by) VALUES(?,?,?,1,NULL,?,?,?,?)', $eid, next_revision_name([]), 'draft',
                file_get_contents(resource_path('initial-state.json')), $date, $date, $id);
            set_setting('working_edition_v2', $eid);
            session_create($id);
            return ['ok' => true];
        });
    }
    if ($path === 'login' && $method === 'POST') {
        $name = strtolower(trim((string)($b['username'] ?? '')));
        if (!preg_match('/^[a-z0-9._@-]{3,80}$/D', $name)) {
            fail('Utilizator sau parolă incorectă.', 401);
        }
        throttle('login:' . $name);
        throttle('ip:' . ($_SERVER['REMOTE_ADDR'] ?? 'unknown'), 80);
        $user = first('SELECT * FROM users WHERE username=? AND active=1', $name);
        $password = (string)($b['password'] ?? '');
        if (strlen($password) > 1024 || !secure_password_verify($password, $user['password'] ?? '$2y$10$abcdefghijklmnopqrstuuQe0JgrszG8ZDljFtT.R87opwJCVlg9p6')) {
            fail('Utilizator sau parolă incorectă.', 401);
        }
        sql('DELETE FROM attempts WHERE `key`=?', 'login:' . $name);
        session_create($user['id']);
        user_login_mark($user['id']);
        return ['ok' => true];
    }

    // Portalul clienților: rute și sesiuni separate, verificate în portal.php (înainte de autentificarea echipei).
    if (str_starts_with($path, 'portal/')) {
        return portal_handle($path, $method, $b);
    }
    // Portalul furnizorilor (achiziții): alt cookie, alte rute, verificate în ach_portal.php.
    if (str_starts_with($path, 'furnizor/')) {
        require_once __DIR__ . '/lib/ach_api.php';
        return ach_supplier_handle($path, $method, $b);
    }

    // 2.15.0: verificarea periodică a sesiunii din browser; o prelungește doar dacă utilizatorul a lucrat între timp.
    if ($path === 'session' && $method === 'POST') {
        $u = current_user(!empty($b['active']));
        return ['ok' => true, 'userId' => $u['id'], 'expiresIn' => max(0, $GLOBALS['session_expires'] - (int)(microtime(true) * 1000))];
    }
    $u = current_user();
    if (ach_only($u) && !preg_match('~^(?:ach/.+|logout|data|email/settings|sales/settings)$~D', $path)) {
        fail('Contul tău are acces doar la modulul Achiziții.', 403);
    }
    if (ppwr_only($u) && !preg_match('~^(?:ppwr/.+|logout|data|email/settings|sales/settings)$~D', $path)) {
        fail('Contul tău are acces doar la documentația produselor.', 403);
    }
    if (str_starts_with($path, 'ach/')) {
        require_once __DIR__ . '/lib/ach_api.php';
        return ach_handle($path, $method, $b, $u);
    }
    if (str_starts_with($path, 'ppwr/')) {
        return ppwr_handle($path, $method, $b, $u);
    }
    if ($path === 'users/ppwr' && $method === 'POST') {
        return atomic(fn() => ppwr_role_set($u, $b));
    }
    if ($path === 'users/procurement' && $method === 'POST') {
        require_once __DIR__ . '/lib/ach_api.php';
        return atomic(fn() => ach_role_set($u, $b));
    }

    if ($path === 'logout' && $method === 'POST') {
        sql('DELETE FROM sessions WHERE token=?', hash('sha256', $_COOKIE['electric_session'] ?? ''));
        setcookie('electric_session', '', ['expires' => 1, 'path' => '/', 'secure' => str_starts_with($GLOBALS['config']['origin'], 'https:'), 'httponly' => true, 'samesite' => 'Strict']);
        return ['ok' => true];
    }
    if (str_starts_with($path, 'transfer/full-')) {
        admin($u);
        require_once __DIR__ . '/lib/complete.php';
        return complete_route($path, $method, $b, $u);
    }
    if (str_starts_with($path, 'transfer/')) {
        admin($u);
        require_once __DIR__ . '/lib/transfer.php';
        if ($path === 'transfer/export' && $method === 'GET') {
            download_bytes(atomic(fn() => js_json(export_transfer())), 'application/json; charset=utf-8', 'ELECTRIC-date-' . gmdate('Y-m-d-His') . '.electric.json');
        }
        if ($path === 'transfer/backups' && $method === 'GET') {
            $r = rows("SELECT id,created_at,summary FROM transfer_packages WHERE kind='backup' ORDER BY created_at DESC LIMIT 50");
            foreach ($r as &$x) {
                $x['summary'] = decode($x['summary']);
            }
            unset($x);
            return ['backups' => $r, 'maxBytes' => MAX_TRANSFER];
        }
        if ($path === 'transfer/backup' && $method === 'GET') {
            download_bytes(js_json(backup_file((string)($_GET['id'] ?? ''))), 'application/json; charset=utf-8', 'ELECTRIC-copie.electric.json');
        }
        if ($path === 'transfer/preview' && $method === 'POST') {
            return transfer_preview($u, $b, $bo);
        }
        // 2.24.0: o singură ediție (politica), pentru lucru offline și înapoi; fără clienți, oferte sau achiziții.
        if ($path === 'transfer/edition-export' && $method === 'GET') {
            $f = atomic(function () use ($u) {
                $f = edition_export_file((string)($_GET['id'] ?? ''));
                audit($u, 'Ediție exportată', $f->edition->name);
                return $f;
            });
            $rev = preg_match('/revizia\s+(\d+)/u', (string)$f->edition->name, $mm) ? $mm[1] : (string)$f->edition->revision;
            download_bytes(js_json($f), 'application/json; charset=utf-8', 'ELECTRIC-editia-revizia-' . $rev . '-' . gmdate('Y-m-d-His') . '.electric-editie.json');
        }
        if ($path === 'transfer/edition-check' && $method === 'POST') {
            return edition_file_check($bo->file ?? null);
        }
        if ($path === 'transfer/apply' && $method === 'POST') {
            return transfer_apply($u, $b);
        }
        fail('Operațiune de transfer inexistentă.', 404);
    }
    // 2.24.0: documentele clienților (pe tipuri), punctele de lucru, contractele cu șabloane, revizii și acte adiționale.
    if (str_starts_with($path, 'cdoc/')) {
        ach_only($u) && fail('Acces interzis.', 403);
        require_once __DIR__ . '/lib/client_docs.php';
        return cdoc_handle($path, $method, $b, $u);
    }
    if ($path === 'data' && ($method === 'GET' || $method === 'POST')) {
        send_json(load_data($u, $method, $b));
    }
    if ($path === 'edition/save' && $method === 'POST') {
        admin($u);
        return save_commercial_edition($u, $b, $bo);
    }
    if ($path === 'edition/clone' && $method === 'POST') {
        admin($u);
        return clone_edition($u, $b);
    }
    if ($path === 'edition/readiness' && $method === 'POST') {
        admin($u);
        $e = get_edition((string)($b['id'] ?? ''));
        if ($e['status'] !== 'draft' || $e['revision'] !== ($b['revision'] ?? null) || working_edition($u) !== $e['id']) {
            fail('Ediția s-a modificat. Reîncarcă pagina.', 409);
        }
        return publication_readiness($e['state']);
    }
    if ($path === 'edition/publish' && $method === 'POST') {
        admin($u);
        $r = publish_edition($u, $b);
        // 2.18.0: la activare, clienții ofertați primesc automat revizia ofertei (și pe e-mail), dacă nu s-a ales altfel.
        return $r + edition_after_activation($u, (string)$b['id'], $b);
    }
    // 2.18.0 · Reviziile: activarea oricărei revizii, ștergerea, reofertarea automată și coada de e-mail.
    if ($path === 'edition/activate-preview' && $method === 'POST') {
        return activation_preview($u, (string)($b['id'] ?? ''));
    }
    if ($path === 'edition/activate' && $method === 'POST') {
        return edition_activate($u, $b);
    }
    if ($path === 'edition/delete-preview' && $method === 'POST') {
        return edition_delete_preview($u, (string)($b['id'] ?? ''));
    }
    if ($path === 'edition/delete' && $method === 'POST') {
        return edition_delete($u, $b);
    }
    if ($path === 'edition/reoffer-mail' && $method === 'POST') {
        return reoffer_mail_next($u);
    }
    if ($path === 'edition/reoffer-queue' && $method === 'GET') {
        return reoffer_queue_status($u);
    }
    if ($path === 'edition/reoffer-cancel' && $method === 'POST') {
        return reoffer_queue_cancel($u);
    }
    if ($path === 'quote/preview' && $method === 'POST') {
        $q = checked('quoteSchema', $b);
        client_chain_check($q);
        $q = reoffer_sources($q, $u);
        // 2.26.0: administratorul previzualizează și fără client (verificări); emiterea cere mereu clientul.
        ($u['role'] === 'admin' && empty($q['clientId'])) || offer_client_ready($q);
        [$e, $engine] = edition_engine($q['editionId']);
        check_offer_edition($e, $q, $u, false);
        $snap = quote_snapshot($engine, $q, $e['name'], 'PREVIZUALIZARE', now_iso(), $u['role'] === 'admin', $u);
        $snap['preview'] = true;
        $snap['fileName'] = offer_file_name($snap);
        require_once __DIR__ . '/lib/pdf.php';
        [$bytes, $layout] = offer_pdf_info($snap);
        $snap['pdfBase64'] = base64_encode($bytes);
        $snap['pdfLayout'] = $layout;
        return $snap;
    }
    if ($path === 'negotiation/check' && $method === 'POST') {
        if (!can_negotiate($u)) {
            fail('Nu aveți dreptul de a modifica prețul sub politica comercială.', 403);
        }
        $q = checked('quoteSchema', $b['request'] ?? null);
        return negotiation_check($u, $q, (string)($b['itemId'] ?? ''));
    }
    if ($path === 'verify' && $method === 'POST') {
        // 2.13.0: verificarea completă a datelor și a calculelor (doar citire).
        admin($u);
        require_once __DIR__ . '/lib/verify.php';
        $ed = $b['editionId'] ?? null;
        return verify_run($u, is_string($ed) && preg_match('/^[A-Za-z0-9-]{1,64}$/D', $ed) ? $ed : null);
    }
    if ($path === 'negotiations' && $method === 'GET') {
        admin($u);
        return negotiations_report();
    }
    if ($path === 'users/negotiator' && $method === 'POST') {
        return atomic(fn() => negotiator_set($u, $b));
    }
    if ($path === 'quote' && $method === 'POST') {
        $q = checked('quoteSchema', $b);
        return atomic(fn() => issue_price_list($q, $u));
    }
    if ($path === 'quote/batch-preview' && $method === 'POST') {
        $requests = batch_quote_requests($b);
        ($u['role'] === 'admin' && empty($requests[0]['clientId'])) || offer_client_ready($requests[0]);
        require_once __DIR__ . '/lib/pdf.php';
        $out = [];
        foreach ($requests as $q) {
            try {
                [$e, $engine] = edition_engine($q['editionId']);
                check_offer_edition($e, $q, $u, false);
                $snap = quote_snapshot($engine, $q, $e['name'], 'PREVIZUALIZARE', now_iso(), $u['role'] === 'admin');
                $snap['preview'] = true;
                $snap['fileName'] = offer_file_name($snap);
                $snap['pdfBase64'] = base64_encode(offer_pdf($snap));
                $out[] = ['segment' => $q['segment'], 'segmentName' => SEGMENT_NAMES[$q['segment']], 'offer' => $snap];
            } catch (ApiError $err) {
                $out[] = ['segment' => $q['segment'], 'segmentName' => SEGMENT_NAMES[$q['segment']], 'error' => $err->getMessage()];
            }
        }
        return ['lists' => $out];
    }
    if ($path === 'quote/batch' && $method === 'POST') {
        $requests = batch_quote_requests($b);
        return atomic(function () use ($requests, $u) {
            $out = [];
            // Dosarul clientului se verifică o dată, pentru tot lotul (listele lotului sunt surori).
            client_chain_check($requests[0]);
            foreach ($requests as $q) {
                try {
                    $issued = issue_price_list($q, $u, true);
                    $row = accessible_offer($issued['id'], $u);
                    $snap = decode($row['snapshot']);
                    if ($snap['segment'] !== $q['segment'] || $snap['county'] !== $q['county'] || $snap['editionId'] !== $q['editionId']) {
                        fail('Cererea a fost deja folosită pentru altă listă. Reîncarcă selecția.', 409);
                    }
                    $out[] = ['segment' => $q['segment'], 'segmentName' => SEGMENT_NAMES[$q['segment']], 'offer' => array_merge(['id' => $row['id'], 'fileName' => offer_file_name($snap)], $snap)];
                } catch (ApiError $err) {
                    fail(SEGMENT_NAMES[$q['segment']] . ': ' . $err->getMessage(), $err->status);
                }
            }
            return ['lists' => $out];
        });
    }
    if ($path === 'flex/quote' && $method === 'POST') {
        return flex_quote($u, $b);
    }
    if ($path === 'flex/library' && $method === 'GET') {
        // Reperele configurate, fără duplicate: ale clientului întâi, apoi ofertate altor clienți, apoi catalogul.
        $cid = (string)($_GET['clientId'] ?? '');
        return flex_library($u, preg_match('/^[A-Za-z0-9_-]{1,100}$/D', $cid) ? $cid : null);
    }
    if ($path === 'clients/material-usage' && $method === 'GET') {
        return ['usage' => client_material_usage()];
    }
    if ($path === 'clients' && $method === 'GET') {
        return ['clients' => clients_list($u)];
    }
    if ($path === 'anaf/company' && $method === 'POST') {
        // Verificarea CUI-ului în registrul public ANAF (fără tranzacție: cererea externă poate dura câteva secunde).
        return anaf_lookup($u, (string)($b['cui'] ?? ''));
    }
    if ($path === 'client/save' && $method === 'POST') {
        return atomic(fn() => client_save($u, $b));
    }
    if ($path === 'client/product' && $method === 'POST') {
        return atomic(fn() => client_product_save($u, $b));
    }
    if ($path === 'portal-admin/invite' && $method === 'POST') {
        return atomic(fn() => portal_invite($u, $b));
    }
    if ($path === 'portal-admin/access' && $method === 'POST') {
        return atomic(fn() => portal_set_access($u, $b));
    }
    if ($path === 'portal-admin/requests' && $method === 'GET') {
        return portal_staff_requests();
    }
    if ($path === 'portal-admin/request' && $method === 'POST') {
        return atomic(function () use ($u, $b) {
            $raw = setting(PORTAL_REQUEST . (string)($b['id'] ?? ''));
            if (!$raw || !in_array($b['status'] ?? '', ['new', 'done'], true)) {
                fail('Cererea nu există.', 404);
            }
            $q = array_replace(decode($raw), ['status' => $b['status'], 'handledAt' => now_iso(), 'handledBy' => $u['id']]);
            set_setting(PORTAL_REQUEST . $q['id'], jencode($q));
            return ['request' => $q];
        });
    }
    if (preg_match('~^client/([^/]+)/latest$~', $path, $m) && $method === 'GET') {
        // Ultima ofertă a clientului (orice agent): de aici pornește orice ofertă nouă pentru el.
        $c = client_get($m[1]);
        if (!$c) {
            fail('Clientul nu există.', 404);
        }
        $r = client_latest_offer($c);
        return ['offer' => $r ? array_merge(['id' => $r['id'], 'parentId' => $r['parent_id'], 'author' => $r['author'], 'createdAt' => $r['created_at']], $r['snapshot'],
            ['fileName' => offer_file_name($r['snapshot'])]) : null, 'count' => count(client_offer_rows($c, ['role' => 'admin', 'id' => '']))];
    }
    if (preg_match('~^client/([^/]+)(?:/(pdf))?$~', $path, $m) && $method === 'GET') {
        $c = client_get($m[1]);
        if (!$c) {
            fail('Clientul nu există.', 404);
        }
        $sheet = client_sheet($c, $u);
        $sheet['offerIssues'] = client_offer_issues($c);
        $sheet['portal'] = portal_status(portal_get($c['id']));
        $sheet['portalRequests'] = portal_requests($c['id']);
        if (($m[2] ?? '') === 'pdf') {
            require_once __DIR__ . '/lib/pdf.php';
            $active = setting('active_edition');
            $counties = $active ? array_column(get_edition($active)['state']['counties'] ?? [], 'name', 'id') : [];
            $sheet['client']['countyName'] = $counties[$c['county']] ?? '';
            download_bytes(client_sheet_pdf($sheet), 'application/pdf', 'Fisa-client-' . preg_replace('/[^A-Za-z0-9]+/', '-', fold_text($c['name'])) . '.pdf', ($_GET['download'] ?? '') !== '1');
        }
        return $sheet;
    }
    if (preg_match('~^quote/([^/]+)/delete$~', $path, $m) && $method === 'POST') {
        // 2.14.0: ștergerea unei oferte (doar administratorul).
        admin($u);
        return atomic(fn() => offer_delete($u, $m[1]));
    }
    if (preg_match('~^quote/([^/]+)/confirm$~', $path, $m) && $method === 'POST') {
        $row = accessible_offer($m[1], $u);
        return atomic(fn() => confirm_order($u, $row, $b));
    }
    if (preg_match('~^quote/([^/]+)(?:/(pdf|document|email|eml))?$~', $path, $m)) {
        $row = accessible_offer($m[1], $u);
        $snap = decode($row['snapshot']);
        $action = $m[2] ?? '';
        if ($method === 'GET') {
            if ($action === 'pdf') {
                require_once __DIR__ . '/lib/pdf.php';
                download_bytes(offer_pdf($snap), 'application/pdf', offer_file_name($snap), ($_GET['download'] ?? '') !== '1');
            }
            if ($action === 'document') {
                header('Content-Type: text/html; charset=utf-8');
                echo offer_html($snap);
                exit;
            }
            if ($action === '') {
                return array_merge(['id' => $row['id'], 'parentId' => $row['parent_id']], $snap,
                    ['fileName' => offer_file_name($snap), 'deliveries' => rows('SELECT recipient,status,created_at FROM deliveries WHERE offer_id=? ORDER BY created_at DESC', $row['id']),
                        'orders' => orders_for_offers([$row['id']])[$row['id']] ?? []]);
            }
        }
        if ($method === 'POST' && ($action === 'email' || $action === 'eml')) {
            require_once __DIR__ . '/lib/pdf.php';
            require_once __DIR__ . '/lib/services.php';
            $snap['id'] = $row['id'];
            $pdf = offer_pdf($snap);
            if ($action === 'eml') {
                download_bytes(offer_eml($snap, $pdf, $b), 'message/rfc822', offer_file_name($snap, 'eml'));
            }
            require_once __DIR__ . '/lib/mail.php';
            return send_offer_mail($snap, $pdf, $b, $u);
        }
    }
    if ($path === 'users' && $method === 'GET') {
        admin($u);
        return ['users' => rows('SELECT id,username,name,role,active,created_at FROM users ORDER BY created_at'), 'negotiators' => negotiators(), 'procurement' => ach_roles(),
            'procurementRoles' => ACH_ROLES, 'docs' => ppwr_roles(), 'docsRoles' => PPWR_ROLES,
            'audit' => rows('SELECT a.action,a.detail,a.created_at,u.name FROM audit a JOIN users u ON u.id=a.actor ORDER BY a.created_at DESC LIMIT 80')];
    }
    // 2.21.0 · Conturi și acces: colegii, clienții și furnizorii cu accesul fiecăruia (doar administratorul).
    if ($path === 'accounts' && $method === 'GET') {
        return accounts_overview($u);
    }
    if ($path === 'accounts/role' && $method === 'POST') {
        return atomic(fn() => accounts_set_role($u, $b));
    }
    if ($path === 'users/create' && $method === 'POST') {
        admin($u);
        $c = checked('credentialsSchema', $b);
        $c['name'] = clean_field('person', $c['name'], 'Numele', true);
        return atomic(function () use ($u, $c, $b) {
            if (first('SELECT id FROM users WHERE username=?', $c['username'])) {
                fail('Acest utilizator există deja.');
            }
            sql('INSERT INTO users(id,username,name,role,password,active,created_at) VALUES(?,?,?,?,?,1,?)', uuid(), $c['username'], $c['name'], ($b['role'] ?? '') === 'admin' ? 'admin' : 'agent', secure_password_hash($c['password']), now_iso());
            audit($u, 'Cont creat', $c['username']);
            return ['ok' => true];
        });
    }
    if ($path === 'users/update' && $method === 'POST') {
        admin($u);
        return atomic(function () use ($u, $b) {
            $id = (string)($b['id'] ?? '');
            if ($id === $u['id'] && ($b['active'] ?? true) === false) {
                fail('Nu poți dezactiva propriul cont.');
            }
            if (!first('SELECT id FROM users WHERE id=?', $id)) {
                fail('Cont inexistent.', 404);
            }
            if (isset($b['active']) && is_bool($b['active'])) {
                sql('UPDATE users SET active=? WHERE id=?', $b['active'] ? 1 : 0, $id);
            }
            if (!empty($b['password'])) {
                if (!is_string($b['password']) || mb_strlen($b['password']) < 12 || mb_strlen($b['password']) > 256) {
                    fail('Parola trebuie să aibă 12–256 caractere.');
                }
                sql('UPDATE users SET password=? WHERE id=?', secure_password_hash($b['password']), $id);
            }
            sql('DELETE FROM sessions WHERE user_id=?', $id);
            audit($u, 'Cont actualizat', $id);
            return ['ok' => true];
        });
    }
    if ($path === 'email/check' && $method === 'POST') {
        admin($u);
        throttle('smtp-check:' . $u['id'], 6);
        require_once __DIR__ . '/lib/mail.php';
        return smtp_check_connection();
    }
    if ($path === 'ai/settings' || $path === 'email/settings') {
        require_once __DIR__ . '/lib/services.php';
        $kind = explode('/', $path)[0];
        if ($method === 'GET') {
            if ($kind === 'ai') {
                admin($u);
            }
            $c = service_config($kind);
            return $u['role'] === 'admin' ? $c : ['configured' => $c['configured']];
        }
        if ($method === 'POST') {
            admin($u);
            return atomic(function () use ($kind, $b, $u) {
                save_service($kind, $b);
                audit($u, 'Conectare ' . $kind . ' actualizată', 'Configurare servicii');
                return ['ok' => true];
            });
        }
    }
    if (($path === 'ai/formula' || $path === 'ai/analyze') && $method === 'POST') {
        admin($u);
        throttle('ai:' . $u['id']);
        require_once __DIR__ . '/lib/services.php';
        $s = $b['state'] ?? [];
        validate_state($s);
        if ($path === 'ai/formula') {
            return ai_proposal($s, (string)($b['family'] ?? ''), $b['productId'] ?? null, (string)($b['description'] ?? ''));
        }
        return ai_analyze($s, (string)($b['productId'] ?? ''), checked('contextSchema', $b['context'] ?? []), mb_substr((string)($b['question'] ?? ''), 0, 2000));
    }
    if ($path === 'sales/settings' && $method === 'GET') {
        require_once __DIR__ . '/lib/services.php';
        return ['configured' => service_config('ai')['configured']];
    }
    if ($path === 'sales/interpret' && $method === 'POST') {
        require_once __DIR__ . '/lib/services.php';
        $e = get_edition((string)($b['editionId'] ?? ''));
        if ($e['status'] !== 'published') {
            fail('Activează ediția înainte de ofertare.', 409);
        }
        $useAI = ($b['useAI'] ?? false) === true;
        if ($useAI) {
            throttle('ai:' . $u['id']);
        }
        return sales_interpret($e['state'], (string)($b['text'] ?? ''), $useAI);
    }
    if ($path === 'sales/review' && $method === 'POST') {
        $input = checked('reviewSchema', $b);
        [$e, $engine] = edition_engine($input['editionId']);
        check_offer_edition($e, $input, $u, true);
        unique_rows($input['rows'], 'produsele de comparat');
        $out = [];
        foreach ($input['rows'] as $r) {
            $p = $engine->product($r['id']);
            if (!$p || !$p['active']) {
                $out[] = ['key' => $r['key'], 'ok' => false, 'error' => 'Produs inexistent sau inactiv.'];
                continue;
            }
            $product = $engine->selling($p, array_replace($input['context'], ['quantity' => $r['quantity'], 'packaging' => $r['packaging'] ?? null, 'accessory' => $r['accessory'] ?? null]), $r['unit']);
            $out[] = $product['price']['ok']
                ? ['key' => $r['key'], 'ok' => true, 'product' => $product, 'baseQuantity' => base_quantity($p, $r['quantity'], $r['unit'])['quantity'], 'comparison' => compare_old($r, $product['price']['net'], $e['state']['config']['fx'])]
                : ['key' => $r['key'], 'ok' => false, 'error' => $product['price']['error']];
        }
        return ['editionId' => $e['id'], 'editionName' => $e['name'], 'fx' => $e['state']['config']['fx'], 'rows' => $out];
    }
    fail('Operațiune inexistentă.', 404);
}

header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: SAMEORIGIN');
header('Referrer-Policy: no-referrer');
header('X-Robots-Tag: noindex, nofollow, noarchive');
try {
    boot();
    $cfg = $GLOBALS['config'];
    $expected = parse_url($cfg['origin'], PHP_URL_HOST) . (parse_url($cfg['origin'], PHP_URL_PORT) ? ':' . parse_url($cfg['origin'], PHP_URL_PORT) : '');
    if (($_SERVER['HTTP_HOST'] ?? '') !== $expected) {
        fail('Adresă de acces neacceptată.', 403);
    }
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if ($method !== 'GET' && $method !== 'POST') {
        fail('Metodă neacceptată.', 405);
    }
    // Merge și din subfoldere (ex. /nou/api/...): tot ce urmează după primul „/api/”.
    $uriPath = (string)parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH);
    $at = strpos($uriPath, '/api/');
    $path = $at === false ? '' : substr($uriPath, $at + 5);
    $GLOBALS['basePath'] = $at === false ? '' : rtrim(substr($uriPath, 0, $at), '/');
    $body = [];
    $bodyObject = (object)[];
    if ($method === 'POST') {
        if (($_SERVER['HTTP_ORIGIN'] ?? '') !== $cfg['origin']) {
            fail('Origine neacceptată. Reîncarcă pagina.', 403);
        }
        // 2.25.0: copia completă se încarcă pe bucăți, ca fișier (nu JSON).
        $rawUpload = $path === 'transfer/full-upload';
        if (!str_starts_with(strtolower($_SERVER['CONTENT_TYPE'] ?? ''), $rawUpload ? 'application/octet-stream' : 'application/json')) {
            fail('Format neacceptat.', 415);
        }
        // Fișierele din achiziții vin în base64 (maximum 5 MB pe fișier).
        $limit = $rawUpload ? 4194304 : (str_starts_with($path, 'transfer/') ? MAX_TRANSFER + 100000 : (preg_match('~^(ach/file/upload|furnizor/file/upload|furnizor/link/[a-f0-9]{64}/file/upload|cdoc/upload|portal/docs/upload)$~D', $path) ? 7200000 : 2100000));
        if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > $limit) {
            fail('Cerere prea mare.', 413);
        }
        $raw = file_get_contents('php://input', false, null, 0, $limit + 1);
        if (strlen($raw) > $limit) {
            fail('Cerere prea mare.', 413);
        }
        if ($rawUpload) {
            $GLOBALS['raw_upload'] = $raw;
            json_response(handle_api($path, $method, [], (object)[]));
        }
        $bodyObject = decode($raw, false);
        if (!is_object($bodyObject)) {
            fail('Date invalide.');
        }
        json_guard($bodyObject);
        $body = $path === 'transfer/preview' ? ['backupId' => $bodyObject->backupId ?? null] : decode($raw);
        unset($raw);
        // Textele din orice cerere: fără spații în plus, caractere invizibile sau diacritice greșite (ş → ș).
        // Copiile de siguranță (transfer) și textele lipite pentru asistent rămân exact cum au venit.
        if (!preg_match('~^(transfer|sales|ai)/~', $path)) {
            clean_body($body);
            clean_body($bodyObject);
        }
    }
    json_response(handle_api($path, $method, $body, $bodyObject));
} catch (ApiError $e) {
    json_response(['error' => $e->getMessage()], $e->status);
} catch (JsonException) {
    json_response(['error' => 'Date JSON invalide.'], 400);
} catch (Throwable $e) {
    error_log('ELECTRIC API: ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
    json_response(['error' => 'Operațiunea nu a putut fi finalizată. Datele salvate au fost păstrate.'], 500);
}

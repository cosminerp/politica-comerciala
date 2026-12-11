<?php
declare(strict_types=1);
/**
 * Portalul furnizorilor (comercial.electricsrl.ro/furnizor): furnizorul își vede doar comenzile trimise lui, le confirmă
 * (cantități, prețuri, termene), ne scrie, ne trimite documente și propune prețuri noi (valabile doar după acceptarea
 * noastră). Comanda se poate confirma și fără cont, din linkul primit pe e-mail (cod aleatoriu de 64 de caractere).
 * Conturi și sesiuni separate (alt cookie, alte rute), păstrate în settings (ach:suser:<id>, ach:ssess:<hash>).
 */

const ACH_SUP_COOKIE = 'electric_supplier';
const ACH_SUP_SESSION_MS = 12 * 3600000;
const ACH_SUP_VISIBLE = ['trimisa', 'confirmata', 'receptie_partiala', 'receptionata', 'inchisa', 'anulata', 'asteapta_aprobare'];

function ach_now_ms(): int
{
    return (int)(microtime(true) * 1000);
}

function ach_suser_by_email(string $email): ?array
{
    $email = strtolower(trim($email));
    foreach (ach_all('suser') as $a) {
        if (strtolower($a['email']) === $email) {
            return $a;
        }
    }
    return null;
}

function ach_suser_by_token(string $token): ?array
{
    if (!preg_match('/^[a-f0-9]{64}$/D', $token)) {
        return null;
    }
    $hash = hash('sha256', $token);
    foreach (ach_all('suser') as $a) {
        if (!empty($a['token']) && hash_equals($a['token']['hash'], $hash) && $a['token']['expires'] > ach_now_ms() && $a['active']) {
            return $a;
        }
    }
    return null;
}

function ach_supplier_end_sessions(string $userId): void
{
    foreach (rows("SELECT `key`,`value` FROM settings WHERE `key` LIKE 'ach:ssess:%'") as $r) {
        $s = decode($r['value']);
        if (($s['userId'] ?? '') === $userId || ($s['expires'] ?? 0) < ach_now_ms()) {
            sql('DELETE FROM settings WHERE `key`=?', $r['key']);
        }
    }
}

function ach_supplier_cookie(string $value, int $expires): void
{
    setcookie(ACH_SUP_COOKIE, $value, ['expires' => $expires, 'path' => '/', 'secure' => str_starts_with($GLOBALS['config']['origin'], 'https:'), 'httponly' => true, 'samesite' => 'Strict']);
}

function ach_supplier_session_create(string $userId): void
{
    foreach (rows("SELECT `key`,`value` FROM settings WHERE `key` LIKE 'ach:ssess:%'") as $r) {
        if ((decode($r['value'])['expires'] ?? 0) < ach_now_ms()) {
            sql('DELETE FROM settings WHERE `key`=?', $r['key']);
        }
    }
    $token = bin2hex(random_bytes(32));
    set_setting('ach:ssess:' . hash('sha256', $token), jencode(['userId' => $userId, 'expires' => ach_now_ms() + ACH_SUP_SESSION_MS]));
    ach_supplier_cookie($token, time() + intdiv(ACH_SUP_SESSION_MS, 1000));
}

/** Contul de furnizor autentificat (cont activ, furnizor activ). */
function ach_supplier_current(): array
{
    $token = $_COOKIE[ACH_SUP_COOKIE] ?? '';
    if (!preg_match('/^[a-f0-9]{64}$/D', $token)) {
        fail('Autentificați-vă pentru a continua.', 401);
    }
    $raw = setting('ach:ssess:' . hash('sha256', $token));
    $s = $raw ? decode($raw) : null;
    $a = $s && $s['expires'] > ach_now_ms() ? ach_get('suser', $s['userId']) : null;
    $sup = $a && $a['active'] && !empty($a['password']) ? ach_get('sup', $a['supplierId']) : null;
    if (!$sup || !$sup['active']) {
        fail('Sesiunea a expirat. Autentificați-vă din nou.', 401);
    }
    return ['account' => $a, 'supplier' => $sup];
}

function ach_supplier_password_ok(string $p): void
{
    if (mb_strlen($p) < 10 || strlen($p) > 1024) {
        fail('Parola trebuie să aibă cel puțin 10 caractere.');
    }
}

function ach_supplier_issue_token(array &$a, string $kind, int $hours): string
{
    $token = bin2hex(random_bytes(32));
    $a['token'] = ['hash' => hash('sha256', $token), 'kind' => $kind, 'expires' => ach_now_ms() + $hours * 3600000];
    return $token;
}

// ——— Echipa: conturile furnizorilor ————————————————————————————————————————————————————————————

function ach_suser_save(array $b): array
{
    $s = ach_need_doc('sup', $b['supplierId'] ?? null, 'Alege furnizorul pentru acest cont.');
    $email = (string)ach_kind($b, 'email', 'email', 'E-mail', 250);
    if (!ach_email_ok($email)) {
        fail('Adresa de e-mail nu este validă.');
    }
    $old = !empty($b['id']) ? ach_need_doc('suser', $b['id'], 'Contul nu există.') : null;
    $dup = ach_suser_by_email($email);
    if ($dup && $dup['id'] !== ($old['id'] ?? '')) {
        fail('Există deja un cont de furnizor cu această adresă.');
    }
    $a = array_replace($old ?? ['id' => uuid(), 'password' => null, 'token' => null, 'createdAt' => now_iso(), 'lastLoginAt' => null], [
        'supplierId' => $s['id'], 'email' => $email, 'name' => ach_kind($b, 'name', 'person', 'Nume', 120) ?? $email, 'phone' => ach_kind($b, 'phone', 'phone', 'Telefon', 60),
        'active' => ($b['active'] ?? true) !== false]);
    if ($old && strtolower($old['email']) !== $email) {
        // Adresă nouă: contul se reactivează de la zero (parola veche nu mai este valabilă).
        $a = array_replace($a, ['password' => null, 'token' => null]);
        ach_supplier_end_sessions($a['id']);
    }
    if (!$a['active']) {
        $a['token'] = null;
        ach_supplier_end_sessions($a['id']);
    }
    ach_put('suser', $a);
    if (!$old) {
        ach_log('supplier', $s, 'cont', 'Cont de portal creat pentru ' . $email);
        ach_put('sup', $s);
    }
    return ['id' => $a['id']];
}

function ach_suser_invite(array $b, array $u): array
{
    $a = ach_need_doc('suser', $b['id'] ?? null, 'Contul nu există.');
    $s = ach_need_doc('sup', $a['supplierId'], 'Furnizorul nu există.');
    if (!$a['active'] || !$s['active']) {
        fail('Contul sau furnizorul este inactiv.');
    }
    $token = ach_supplier_issue_token($a, 'activate', 168);
    $a = array_replace($a, ['invitedAt' => now_iso(), 'invitedBy' => $u['id']]);
    ach_put('suser', $a);
    $link = ach_supplier_url('activare=' . $token);
    $co = ach_cfg()['company']['name'];
    $body = ach_mail_body('Portalul furnizorilor', 'Accesul dumneavoastră în portalul furnizorilor ' . $co, [
        'Bună ziua' . ($a['name'] !== $a['email'] ? ', ' . $a['name'] : '') . ',',
        'V-am creat acces în portalul furnizorilor ' . $co . ' pentru ' . $s['name'] . '. Acolo vedeți comenzile noastre, le confirmați (cantități, prețuri, termene), ne trimiteți documente și prețurile actualizate.',
        'Utilizatorul dumneavoastră este adresa ' . $a['email'] . '. Pentru a activa contul, alegeți o parolă:'], 'Activează contul', $link, 'Linkul este personal și este valabil 7 zile.');
    if (ach_bool($b, 'send')) {
        try {
            ach_send_mail([$a['email']], 'Acces în portalul furnizorilor ' . $co, $body);
            return ['sent' => true, 'link' => $link];
        } catch (ApiError $e) {
            return ['sent' => false, 'message' => $e->getMessage(), 'link' => $link];
        }
    }
    return ['sent' => false, 'link' => $link];
}

/** 2.21.0 · Conturi și acces: oprește sau repornește accesul unui furnizor în portal (fără alte modificări). */
function ach_suser_access(array $b, array $u): array
{
    $a = ach_need_doc('suser', $b['id'] ?? null, 'Contul nu există.');
    $on = ($b['enabled'] ?? null) === true;
    if (($b['enabled'] ?? null) !== true && ($b['enabled'] ?? null) !== false) {
        fail('Alege dacă accesul se oprește sau se repornește.');
    }
    if ($a['active'] === $on) {
        return ['ok' => true];
    }
    $a['active'] = $on;
    if (!$on) {
        $a['token'] = null;
        ach_supplier_end_sessions($a['id']);
    }
    ach_put('suser', $a);
    $s = ach_get('sup', $a['supplierId']);
    if ($s) {
        ach_log('supplier', $s, 'cont', ($on ? 'Acces în portal repornit pentru ' : 'Acces în portal oprit pentru ') . $a['email']);
        ach_put('sup', $s);
    }
    audit($u, $on ? 'Acces portal furnizor repornit' : 'Acces portal furnizor oprit', ($s['name'] ?? '') . ' · ' . $a['email']);
    return ['ok' => true];
}

function ach_suser_delete(array $b): array
{
    $a = ach_need_doc('suser', $b['id'] ?? null, 'Contul nu există.');
    ach_supplier_end_sessions($a['id']);
    if (!empty($a['lastLoginAt'])) {
        ach_put('suser', array_replace($a, ['active' => false, 'token' => null]));
        return ['deactivated' => true];
    }
    ach_del('suser', $a['id']);
    return ['deleted' => true];
}

// ——— Ce vede furnizorul ——————————————————————————————————————————————————————————————————————

function ach_supplier_order(array $sup, string $id): array
{
    $o = ach_get('order', $id);
    if (!$o || $o['supplierId'] !== $sup['id'] || !$o['sentAt'] || !in_array($o['status'], ACH_SUP_VISIBLE, true)) {
        fail('Comanda nu există.', 404);
    }
    return $o;
}

function ach_supplier_home(array $acc, array $sup): array
{
    $orders = [];
    foreach (ach_doc('oidx', []) as $r) {
        if ($r['supplierId'] === $sup['id'] && $r['sentAt'] && in_array($r['status'], ACH_SUP_VISIBLE, true)) {
            $orders[] = ['id' => $r['id'], 'number' => $r['number'], 'status' => $r['status'], 'statusLabel' => $r['status'] === 'asteapta_aprobare' ? 'În verificare la noi' : ach_status_label($r['status']),
                'currency' => $r['currency'], 'totalNet' => $r['totalNet'], 'requestedDate' => $r['requestedDate'], 'confirmedDate' => $r['confirmedDate'], 'sentAt' => $r['sentAt'],
                'confirmedAt' => $r['confirmedAt'], 'hasChanges' => $r['hasChanges'], 'lineCount' => $r['lineCount'], 'firstProduct' => $r['firstProduct'],
                'receivedPct' => $r['qtySum'] > 0 ? (int)round($r['recSum'] / $r['qtySum'] * 100) : 0];
        }
    }
    usort($orders, fn($a, $b) => strcmp($b['sentAt'], $a['sentAt']));
    $keep = ['id', 'productId', 'productName', 'productCode', 'productUnit', 'productWeight', 'supplierCode', 'mode', 'price', 'perQty', 'priceKg', 'priceConv', 'currency', 'moq',
        'leadDays', 'tiers', 'validFrom', 'validTo', 'transportIncl', 'deliveryTerms', 'status', 'notes', 'display', 'baseId', 'decisionNote', 'createdAt', 'expired'];
    $prices = array_map(fn($x) => array_intersect_key($x, array_flip($keep)),
        ach_prices_where(fn($x) => $x['supplierId'] === $sup['id'] && in_array($x['status'], ['activ', 'propus', 'respins'], true)));
    // Activitatea vizibilă furnizorului: din ultimele lui comenzi și din fișa lui.
    $events = [];
    foreach (array_slice($orders, 0, 20) as $r) {
        foreach (ach_get('order', $r['id'])['events'] ?? [] as $e) {
            if ($e['visible']) {
                $events[] = array_diff_key($e, ['by' => 1]) + ['entity' => 'order', 'entityId' => $r['id'], 'title' => $r['number']];
            }
        }
    }
    foreach ($sup['events'] ?? [] as $e) {
        if ($e['visible']) {
            $events[] = array_diff_key($e, ['by' => 1]) + ['entity' => 'supplier', 'entityId' => $sup['id'], 'title' => $sup['name']];
        }
    }
    usort($events, fn($a, $b) => strcmp($b['at'], $a['at']));
    // Cererile de ofertă / discount deschise, cu produsele (unitatea și modul de preț al categoriei, pentru propunere).
    $rfqs = [];
    // Propunerea trimisă după cerere (în verificare, acceptată sau respinsă).
    $answered = function (string $pid, string $since) use ($sup): ?string {
        $last = null;
        foreach (ach_all('price') as $x) {
            if ($x['supplierId'] === $sup['id'] && $x['productId'] === $pid && !empty($x['proposedBy']) && $x['createdAt'] >= $since
                && (!$last || $x['createdAt'] > $last['createdAt'])) {
                $last = $x;
            }
        }
        return $last['status'] ?? null;
    };
    foreach (ach_rfq_open($sup['id']) as $r) {
        $items = [];
        foreach ($r['productIds'] as $pid) {
            $p = ach_get('prod', $pid);
            if (!$p) {
                continue;
            }
            $cat = ach_get('cat', $p['categoryId']) ?? [];
            $cur = ach_active_price($sup['id'], $p['id']);
            $items[] = ['productId' => $p['id'], 'productName' => $p['name'], 'productCode' => $p['code'] ?? null, 'productUnit' => $p['unit'], 'productWeight' => $p['weightG'] ?? null,
                'mode' => $cur['mode'] ?? ($cat['priceMode'] ?? 'buc'), 'perQty' => $cur['perQty'] ?? ($cat['pricePer'] ?? 1), 'currency' => $cur['currency'] ?? ($sup['currency'] ?: 'EUR'),
                'moq' => $cur['moq'] ?? null, 'leadDays' => $cur['leadDays'] ?? null, 'current' => $cur ? ach_price_text($cur, $p) : null,
                'supplierCode' => $cur['supplierCode'] ?? null, 'answered' => $answered($p['id'], $r['createdAt'])];
        }
        $rfqs[] = ['id' => $r['id'], 'kind' => $r['kind'], 'message' => $r['message'], 'until' => $r['until'], 'createdAt' => $r['createdAt'], 'items' => $items];
    }
    return [
        'account' => ['name' => $acc['name'], 'email' => $acc['email']],
        'supplier' => ['id' => $sup['id'], 'name' => $sup['name'], 'currency' => $sup['currency'], 'email' => $sup['email'], 'phone' => $sup['phone']],
        'orders' => $orders, 'prices' => $prices, 'rfqs' => $rfqs, 'contacts' => $sup['contacts'] ?? [], 'events' => array_slice($events, 0, 30),
        'company' => ach_cfg()['company'], 'units' => ACH_UNITS, 'currencies' => ACH_CURRENCIES,
    ];
}

/** Furnizorul propune un preț nou; devine valabil doar după ce îl acceptă achizițiile. */
function ach_supplier_propose(array $acc, array $sup, array $b): array
{
    $p = ach_need_doc('prod', $b['productId'] ?? null, 'Produsul nu există.');
    $known = false;
    foreach (ach_all('price') as $x) {
        $known = $known || ($x['supplierId'] === $sup['id'] && $x['productId'] === $p['id']);
    }
    // Prețuri noi doar pentru produsele livrate deja sau cerute de noi (cerere de ofertă deschisă).
    if (!$known && !ach_rfq_allows($sup['id'], $p['id'])) {
        fail('Puteți propune prețuri doar pentru produsele pe care le livrați deja sau pentru care v-am cerut ofertă.');
    }
    $d = ach_price_input($b, $p);
    $base = ach_active_price($sup['id'], $p['id']);
    foreach (ach_all('price') as $x) {
        if ($x['supplierId'] === $sup['id'] && $x['productId'] === $p['id'] && $x['status'] === 'propus') {
            ach_put('price', array_replace($x, ['status' => 'respins', 'decisionNote' => 'Înlocuită de o propunere nouă', 'decidedAt' => now_iso()]));
        }
    }
    $x = $d + ['id' => uuid(), 'supplierId' => $sup['id'], 'productId' => $p['id'], 'status' => 'propus', 'baseId' => $base['id'] ?? null, 'proposedBy' => $acc['id'],
        'proposedByName' => $acc['name'], 'preferred' => false, 'createdAt' => now_iso(), 'updatedAt' => now_iso(), 'history' => []];
    ach_put('price', $x);
    $text = ach_price_text($d, $p);
    ach_log('product', $p, 'propunere', $sup['name'] . ' propune ' . $text);
    ach_put('prod', $p);
    ach_log('supplier', $sup, 'pret', 'Preț propus pentru ' . $p['name'] . ': ' . $text, true);
    ach_put('sup', $sup);
    ach_notify(ach_emails('edit'), 'Preț propus: ' . $p['name'], 'Furnizorul a propus un preț nou', [$sup['name'] . ' propune pentru ' . $p['name'] . ': ' . $text
        . ', valabil de la ' . ach_date_ro($d['validFrom']) . '.'], ach_base_url() . '/#ach/preturi/propus');
    return ['id' => $x['id']];
}

function ach_supplier_comment(array $o, string $msg, array $actor): void
{
    ach_log('order', $o, 'comentariu', $msg, true, $actor);
    ach_order_store($o);
    ach_order_notify_creator($o, 'Mesaj de la furnizor: ' . $o['number'], 'Mesaj nou de la furnizor', [$actor['name'] . ' a scris la comanda ' . $o['number'] . ':', $msg]);
}

/** Comanda găsită după codul din link (fără cont). */
function ach_order_by_token(string $token): array
{
    if (!preg_match('/^[a-f0-9]{64}$/D', $token)) {
        fail('Linkul comenzii nu este valabil. Contactați departamentul de achiziții ELECTRIC.', 404);
    }
    $hash = hash('sha256', $token);
    foreach (ach_doc('oidx', []) as $r) {
        if (!empty($r['tokenHash']) && hash_equals($r['tokenHash'], $hash)) {
            $o = ach_get('order', $r['id']);
            if ($o && !empty($o['token']) && hash_equals($o['token'], $token)) {
                return $o;
            }
        }
    }
    fail('Linkul comenzii nu este valabil. Contactați departamentul de achiziții ELECTRIC.', 404);
}

function ach_link_name(array $b): string
{
    $name = ach_kind($b, 'name', 'person', 'Numele', 120);
    if ($name === null) {
        fail('Completați numele persoanei care confirmă.');
    }
    return $name;
}

// ——— Rute /api/furnizor/... ————————————————————————————————————————————————————————————————————

function ach_supplier_handle(string $path, string $method, array $b): mixed
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    // Linkul comenzii, fără cont.
    if (preg_match('~^furnizor/link/([a-f0-9]{64})(?:/(confirm|comment|pdf|file/upload|file/[A-Za-z0-9-]{1,64}))?$~D', $path, $m)) {
        throttle('slink:' . $ip, 400);
        $action = $m[2] ?? '';
        if ($method === 'GET' && $action === '') {
            $o = ach_order_by_token($m[1]);
            return ach_order_payload($o, true) + ['via' => 'link', 'files' => ach_files_for('order', $o['id'], true)];
        }
        // Fișierele comenzii (doar cele vizibile furnizorului) și BAT-ul trimis din link, pe liniile cu fișiere de tipar.
        if ($method === 'GET' && str_starts_with($action, 'file/') && $action !== 'file/upload') {
            $o = ach_order_by_token($m[1]);
            $f = ach_get('file', substr($action, 5));
            if (!$f || $f['entity'] !== 'order' || $f['entityId'] !== $o['id'] || !$f['visible']) {
                fail('Fișierul nu există.', 404);
            }
            ach_file_download($f);
        }
        if ($method === 'POST' && $action === 'file/upload') {
            throttle('slinkup:' . $ip, 400);
            return ach_tx(function () use ($m, $b) {
                $o = ach_order_by_token($m[1]);
                $lineId = ach_id_ok($b['lineId'] ?? null) ? $b['lineId'] : fail('Alegeți poziția pentru care trimiteți BAT-ul.');
                ach_bat_upload_check($o, $lineId, true);
                $name = ach_kind($b, 'by', 'person', 'Numele', 120) ?? 'Furnizor';
                $r = ach_file_upload('order', $o['id'], $b, true, ['kind' => 'link', 'id' => null, 'name' => $name . ' (furnizor)'], ['lineId' => $lineId, 'kind' => 'bat']);
                if (!$r['done']) {
                    return $r;
                }
                ach_bat_uploaded($o, $r['file'], true);
                return ['done' => true, 'id' => $r['file']['id'], 'order' => ach_order_payload(ach_get('order', $o['id']), true) + ['files' => ach_files_for('order', $o['id'], true)]];
            });
        }
        if ($method === 'GET' && $action === 'pdf') {
            $o = ach_order_by_token($m[1]);
            download_bytes(ach_order_pdf($o), 'application/pdf', ach_order_pdf_name($o), ($_GET['download'] ?? '') !== '1');
        }
        if ($method === 'POST' && in_array($action, ['confirm', 'comment'], true)) {
            throttle('slinkw:' . $ip, 30);
            return ach_tx(function () use ($m, $b, $action) {
                $o = ach_order_by_token($m[1]);
                $actor = ['kind' => 'link', 'id' => null, 'name' => ach_link_name($b) . ' (furnizor)'];
                if ($action === 'confirm') {
                    $r = ach_order_confirm($o, $b + ['confirmedByName' => ach_link_name($b)], 'furnizor', $actor);
                    return $r + ['order' => ach_order_payload(ach_get('order', $o['id']), true)];
                }
                $msg = ach_text($b, 'message', 4000) ?? fail('Scrieți mesajul.');
                ach_supplier_comment($o, $msg, $actor);
                return ['saved' => true, 'order' => ach_order_payload(ach_get('order', $o['id']), true)];
            });
        }
        fail('Operațiune inexistentă.', 404);
    }
    if ($path === 'furnizor/login' && $method === 'POST') {
        $email = strtolower(trim((string)($b['email'] ?? '')));
        $password = (string)($b['password'] ?? '');
        throttle('sip:' . $ip, 60);
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) > 1024) {
            fail('Adresa de e-mail sau parola nu sunt corecte.', 401);
        }
        // Blocare după 8 încercări greșite în 15 minute.
        throttle('slogin:' . $email, 8);
        $a = ach_suser_by_email($email);
        $ok = secure_password_verify($password, $a['password'] ?? 'sha384:$2y$12$s/xbvORVDEjLaK0w0aExoO/gZvzRF/kl35beqxaWt7GwrDvDIaNZ.');
        $sup = $ok && $a && $a['active'] ? ach_get('sup', $a['supplierId']) : null;
        if (!$sup || !$sup['active']) {
            fail('Adresa de e-mail sau parola nu sunt corecte.', 401);
        }
        sql('DELETE FROM attempts WHERE `key`=?', 'slogin:' . $email);
        ach_put('suser', array_replace($a, ['lastLoginAt' => now_iso()]));
        ach_supplier_session_create($a['id']);
        return ['ok' => true];
    }
    if ($path === 'furnizor/logout' && $method === 'POST') {
        $token = $_COOKIE[ACH_SUP_COOKIE] ?? '';
        if (preg_match('/^[a-f0-9]{64}$/D', $token)) {
            sql('DELETE FROM settings WHERE `key`=?', 'ach:ssess:' . hash('sha256', $token));
        }
        ach_supplier_cookie('', 1);
        return ['ok' => true];
    }
    if ($path === 'furnizor/token' && $method === 'POST') {
        throttle('stoken:' . $ip, 30);
        $a = ach_suser_by_token((string)($b['token'] ?? ''));
        $s = $a ? ach_get('sup', $a['supplierId']) : null;
        if (!$s || !$s['active']) {
            fail('Linkul nu mai este valabil. Cereți-ne o invitație nouă sau folosiți „Am uitat parola”.', 410);
        }
        return ['kind' => $a['token']['kind'], 'email' => $a['email'], 'supplier' => $s['name']];
    }
    if ($path === 'furnizor/activate' && $method === 'POST') {
        throttle('stoken:' . $ip, 30);
        $password = (string)($b['password'] ?? '');
        ach_supplier_password_ok($password);
        return ach_tx(function () use ($b, $password) {
            $a = ach_suser_by_token((string)($b['token'] ?? ''));
            $s = $a ? ach_get('sup', $a['supplierId']) : null;
            if (!$s || !$s['active']) {
                fail('Linkul nu mai este valabil. Cereți-ne o invitație nouă sau folosiți „Am uitat parola”.', 410);
            }
            ach_supplier_end_sessions($a['id']);
            ach_put('suser', array_replace($a, ['password' => secure_password_hash($password), 'token' => null, 'lastLoginAt' => now_iso(),
                'activatedAt' => $a['activatedAt'] ?? now_iso()]));
            ach_supplier_session_create($a['id']);
            return ['ok' => true];
        });
    }
    if ($path === 'furnizor/forgot' && $method === 'POST') {
        // Același răspuns indiferent dacă adresa există.
        throttle('sforgot:' . $ip, 10);
        $email = strtolower(trim((string)($b['email'] ?? '')));
        if (filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throttle('sforgot:' . $email, 3);
            $a = ach_suser_by_email($email);
            $s = $a && $a['active'] ? ach_get('sup', $a['supplierId']) : null;
            if ($s && $s['active']) {
                $active = !empty($a['password']);
                $token = ach_supplier_issue_token($a, $active ? 'reset' : 'activate', $active ? 2 : 168);
                ach_put('suser', $a);
                $body = ach_mail_body('Portalul furnizorilor', $active ? 'Resetarea parolei' : 'Activarea contului', ['Bună ziua,', $active
                    ? 'Am primit o cerere de schimbare a parolei pentru contul ' . $email . ' din portalul furnizorilor ELECTRIC.'
                    : 'Contul ' . $email . ' din portalul furnizorilor ELECTRIC nu este încă activat. Alegeți o parolă pentru a-l activa.'],
                    $active ? 'Alege o parolă nouă' : 'Activează contul', ach_supplier_url(($active ? 'resetare=' : 'activare=') . $token),
                    $active ? 'Linkul este valabil 2 ore. Dacă nu ați cerut schimbarea parolei, ignorați mesajul.' : 'Linkul este valabil 7 zile.');
                try {
                    ach_send_mail([$email], 'Portalul furnizorilor ELECTRIC', $body);
                } catch (Throwable) {
                }
            }
        }
        return ['ok' => true];
    }
    if ($path === 'furnizor/session' && $method === 'GET') {
        try {
            ach_supplier_current();
            return ['in' => true];
        } catch (ApiError) {
            return ['in' => false];
        }
    }

    $me = ach_supplier_current();
    $acc = $me['account'];
    $sup = $me['supplier'];
    $GLOBALS['ach_actor'] = ['kind' => 'supplier', 'id' => $acc['id'], 'name' => $acc['name'] . ' (' . $sup['name'] . ')'];
    if ($path === 'furnizor/me' && $method === 'GET') {
        return ach_supplier_home($acc, $sup);
    }
    if (preg_match('~^furnizor/order/([A-Za-z0-9-]{1,64})(?:/(confirm|comment|pdf))?$~D', $path, $m)) {
        $action = $m[2] ?? '';
        if ($method === 'GET' && $action === '') {
            $o = ach_supplier_order($sup, $m[1]);
            return ach_order_payload($o, true) + ['files' => ach_files_for('order', $o['id'], true, $acc['id'])];
        }
        if ($method === 'GET' && $action === 'pdf') {
            $o = ach_supplier_order($sup, $m[1]);
            download_bytes(ach_order_pdf($o), 'application/pdf', ach_order_pdf_name($o), ($_GET['download'] ?? '') !== '1');
        }
        if ($method === 'POST' && $action === 'confirm') {
            return ach_tx(fn() => ach_order_confirm(ach_supplier_order($sup, $m[1]), $b, 'furnizor', ach_actor()));
        }
        if ($method === 'POST' && $action === 'comment') {
            return ach_tx(function () use ($sup, $m, $b) {
                $msg = ach_text($b, 'message', 4000) ?? fail('Scrieți mesajul.');
                ach_supplier_comment(ach_supplier_order($sup, $m[1]), $msg, ach_actor());
                return ['saved' => true];
            });
        }
    }
    if ($path === 'furnizor/propose' && $method === 'POST') {
        throttle('spropose:' . $acc['id'], 60);
        return ach_tx(fn() => ach_supplier_propose($acc, ach_get('sup', $sup['id']), $b));
    }
    if ($path === 'furnizor/contact' && $method === 'POST') {
        return ach_tx(function () use ($sup, $b) {
            $s = ach_get('sup', $sup['id']);
            return ($b['action'] ?? 'save') === 'delete' ? ach_contact_delete($s, (string)($b['id'] ?? ''), true) : ach_contact_save($s, $b, true);
        });
    }
    if ($path === 'furnizor/password' && $method === 'POST') {
        throttle('spass:' . $acc['id'], 8);
        if (!secure_password_verify((string)($b['current'] ?? ''), $acc['password'] ?? '')) {
            fail('Parola actuală nu este corectă.');
        }
        $next = (string)($b['next'] ?? '');
        ach_supplier_password_ok($next);
        return ach_tx(function () use ($acc, $next) {
            ach_put('suser', array_replace(ach_get('suser', $acc['id']), ['password' => secure_password_hash($next)]));
            ach_supplier_end_sessions($acc['id']);
            ach_supplier_session_create($acc['id']);
            return ['ok' => true];
        });
    }
    if ($path === 'furnizor/file/upload' && $method === 'POST') {
        throttle('supload:' . $acc['id'], 400);
        return ach_tx(function () use ($sup, $acc, $b) {
            $o = ach_supplier_order($sup, (string)($b['orderId'] ?? ''));
            // Pe o poziție cu fișiere de tipar: BAT-ul furnizorului (îl aprobăm noi).
            $lineId = ach_id_ok($b['lineId'] ?? null) ? $b['lineId'] : null;
            if ($lineId !== null) {
                ach_bat_upload_check($o, $lineId, true);
            }
            $r = ach_file_upload('order', $o['id'], $b, true, ['kind' => 'supplier', 'id' => $acc['id'], 'name' => ach_actor()['name']],
                $lineId !== null ? ['lineId' => $lineId, 'kind' => 'bat'] : []);
            if (!$r['done']) {
                return $r;
            }
            $f = $r['file'];
            if ($lineId !== null) {
                ach_bat_uploaded($o, $f, true);
            } else {
                ach_log('order', $o, 'fisier', 'Fișier atașat de furnizor: ' . $f['name'], true);
                ach_order_store($o);
            }
            return ['done' => true, 'id' => $f['id'], 'name' => $f['name']];
        });
    }
    if ($path === 'furnizor/file/delete' && $method === 'POST') {
        return ach_tx(function () use ($sup, $acc, $b) {
            $f = ach_get('file', $b['id'] ?? null);
            if (!$f || $f['entity'] !== 'order' || ($f['uploader']['id'] ?? null) !== $acc['id']) {
                fail('Puteți șterge doar fișierele încărcate de dumneavoastră.', 403);
            }
            if (ach_bat_file_locked($f)) {
                fail('BAT-ul aprobat nu se mai poate șterge.');
            }
            $o = ach_supplier_order($sup, $f['entityId']);
            ach_file_remove($f);
            ach_log('order', $o, 'fisier', 'Fișier șters de furnizor: ' . $f['name'], true);
            ach_order_store($o);
            return ['deleted' => true];
        });
    }
    if (preg_match('~^furnizor/file/([A-Za-z0-9-]{1,64})$~D', $path, $m) && $method === 'GET') {
        $f = ach_get('file', $m[1]);
        if (!$f || $f['entity'] !== 'order' || (!$f['visible'] && ($f['uploader']['id'] ?? null) !== $acc['id'])) {
            fail('Fișierul nu există.', 404);
        }
        ach_supplier_order($sup, $f['entityId']);
        ach_file_download($f);
    }
    fail('Operațiune inexistentă.', 404);
}

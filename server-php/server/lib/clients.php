<?php
declare(strict_types=1);
/**
 * Clienți, produsele clienților și comenzile confirmate. Se păstrează în tabela `settings`
 * (rânduri `client:<id>` și `order:<id>`), fără tabele noi: revenirea la versiunea anterioară rămâne posibilă.
 * Categoria clientului și adaosurile speciale sunt interne: nu apar niciodată în documentele pentru client.
 */

const CLIENT_PREFIX = 'client:';
const ORDER_PREFIX = 'order:';

function fold_text(string $s): string
{
    $s = mb_strtolower(trim($s));
    $s = strtr($s, ['ă' => 'a', 'â' => 'a', 'î' => 'i', 'ș' => 's', 'ş' => 's', 'ț' => 't', 'ţ' => 't']);
    return preg_replace('/\s+/u', ' ', $s);
}

function client_get(string $id): ?array
{
    if (!preg_match('/^[A-Za-z0-9_-]{1,100}$/D', $id)) {
        return null;
    }
    $v = setting(CLIENT_PREFIX . $id);
    return $v ? decode($v) : null;
}

function client_put(array $c): void
{
    set_setting(CLIENT_PREFIX . $c['id'], jencode($c));
}

/**
 * 2.14.0: ce lipsește ca un client să poată primi oferte (listă goală = poate primi).
 * CUI-ul confirmat în registrul ANAF (excepție: persoana fizică, fără CUI) și adresa de livrare completă.
 */
function client_offer_issues(array $c): array
{
    $out = [];
    if (($c['active'] ?? true) === false) {
        $out[] = 'clientul este inactiv';
    }
    $digits = cui_digits((string)($c['cui'] ?? ''));
    $company = $c['company']['cui'] ?? null;
    $verified = $company !== null && ($digits === null || $digits === $company);
    if (!$verified && (($c['segment'] ?? '') !== 'retail' || $digits !== null)) {
        $out[] = 'CUI-ul nu este verificat la ANAF';
    }
    if (trim((string)($c['address'] ?? '')) === '' || trim((string)($c['city'] ?? '')) === '' || trim((string)($c['county'] ?? '')) === '') {
        $out[] = 'adresa de livrare este incompletă (stradă și număr, localitate, județ)';
    }
    return $out;
}

/** Ofertele se emit doar pentru un client din Clienți, verificat la ANAF și cu adresa de livrare completă. */
function offer_client_ready(array $q): array
{
    if (empty($q['clientId'])) {
        fail('Alege clientul din Clienți. Ofertele se emit doar pentru clienții cu fișă, verificați la ANAF (pentru unul nou: „Client nou”).');
    }
    $c = client_get($q['clientId']);
    if (!$c) {
        fail('Clientul ofertei nu mai există.');
    }
    $issues = client_offer_issues($c);
    if ($issues) {
        fail('Clientul ' . $c['name'] . ' nu poate primi oferte: ' . implode('; ', $issues) . '. Completează fișa clientului (Clienți → Modifică).');
    }
    return $c;
}

/** Toți clienții (lista scurtă pentru selecție). Adaosurile speciale sunt doar pentru administrator. */
function clients_list(array $u): array
{
    $out = [];
    // Portalul clienților: starea contului și cererile noi, pentru semnalele din listă.
    $portal = [];
    foreach (rows("SELECT `key`,`value` FROM settings WHERE `key` LIKE 'portal:%' OR `key` LIKE 'preq:%'") as $r) {
        $v = decode($r['value']);
        if (str_starts_with($r['key'], 'portal:')) {
            $portal[$v['clientId']]['status'] = $v['status'];
        } elseif (($v['status'] ?? '') === 'new') {
            $portal[$v['clientId']]['requests'] = ($portal[$v['clientId']]['requests'] ?? 0) + 1;
        }
    }
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'client:%'") as $r) {
        $c = decode($r['value']);
        $row = array_intersect_key($c, array_flip(['id', 'name', 'cui', 'county', 'city', 'address', 'contactName', 'email', 'phone', 'segment', 'active', 'updatedAt']));
        $row['products'] = count($c['products'] ?? []);
        $row['verified'] = !empty($c['company']) || ($c['segment'] === 'retail' && cui_digits((string)($c['cui'] ?? '')) === null);
        $row['offerIssues'] = client_offer_issues($c);
        $row['confirmedAt'] = $c['confirmedAt'] ?? null;
        $row['portal'] = $portal[$c['id']]['status'] ?? null;
        $row['portalRequests'] = $portal[$c['id']]['requests'] ?? 0;
        if ($u['role'] === 'admin') {
            $row['rates'] = (object)($c['rates'] ?? []);
        }
        $out[] = $row;
    }
    usort($out, fn($a, $b) => strcmp(fold_text($a['name']), fold_text($b['name'])));
    return $out;
}

/** Adaosurile speciale ale clientului (pe familie), folosite la preț. */
function client_rates(?string $id): array
{
    if (!$id) {
        return [];
    }
    $c = client_get($id);
    return array_filter($c['rates'] ?? [], fn($v) => $v !== null);
}

function client_save(array $u, array $body): array
{
    $in = checked('clientSchema', $body['client'] ?? null);
    // Corectura datelor (aceleași reguli ca în formular): nume, telefon, e-mail, localitate, stradă.
    foreach (['contactName' => ['person', 'Persoana de contact'], 'email' => ['email', 'E-mail'], 'phone' => ['phone', 'Telefon'], 'city' => ['city', 'Localitatea'],
                 'address' => ['street', 'Adresa'], 'deliveryNotes' => ['text', 'Indicații'], 'notes' => ['notes', 'Observații']] as $k => [$kind, $label]) {
        if (isset($in[$k])) {
            $in[$k] = clean_field($kind, $in[$k], $label);
        }
    }
    if ($in['segment'] === 'retail' && empty($in['anafProof'])) {
        $in['name'] = clean_field('person', $in['name'], 'Numele clientului', true);
        $in['cui'] = clean_field('cui', $in['cui'], 'CUI');
    }
    $id = $in['id'] ?? null;
    $old = $id ? client_get($id) : null;
    if ($id && !$old) {
        fail('Clientul nu există.', 404);
    }
    // CUI-ul se confirmă în registrul ANAF, iar denumirea se preia de acolo (nu se scrie de mână).
    // Excepție: persoana fizică, fără CUI. Clienții adăugați înainte de verificare se pot actualiza,
    // dar denumirea și CUI-ul lor se schimbă doar printr-o verificare la ANAF.
    $retail = $in['segment'] === 'retail';
    $company = $old['company'] ?? null;
    $fresh = !empty($in['anafProof']);
    if ($fresh) {
        $company = anaf_proof_open($in['anafProof']);
        $name = $company['name'];
        $cui = $company['cuiDisplay'];
    } elseif ($retail) {
        $name = $in['name'];
        $cui = $in['cui'];
        if ($company && cui_digits($cui) !== $company['cui']) {
            $company = null;
        }
        // 2.14.0: și la retail, un CUI scris se confirmă la ANAF (fără CUI: persoană fizică).
        if (!$company && cui_digits($cui) !== null && !($old && fold_text($cui) === fold_text($old['cui'] ?? ''))) {
            fail('Verifică CUI-ul la ANAF sau lasă-l gol (persoană fizică).');
        }
    } elseif ($company && cui_digits($in['cui']) === $company['cui']) {
        $name = $company['name'];
        $cui = $company['cuiDisplay'];
    } elseif ($old && !$company && fold_text($in['name']) === fold_text($old['name']) && fold_text($in['cui']) === fold_text($old['cui'] ?? '')) {
        $name = $old['name'];
        $cui = $old['cui'] ?? '';
    } else {
        fail('Verifică CUI-ul la ANAF înainte de salvare: clientul se adaugă doar cu CUI-ul confirmat în registru, iar denumirea se preia de acolo.');
    }
    $digits = $company ? $company['cui'] : null;
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'client:%'") as $r) {
        $x = decode($r['value']);
        if ($x['id'] === $id) {
            continue;
        }
        if ($digits !== null && ((($x['company']['cui'] ?? null) === $digits) || cui_digits($x['cui'] ?? '') === $digits)) {
            fail('Clientul cu CUI ' . $digits . ' există deja: ' . $x['name'] . '.');
        }
        if (fold_text($x['name']) === fold_text($name) && fold_text($x['cui'] ?? '') === fold_text($cui)) {
            fail('Există deja un client cu această denumire și CUI.');
        }
    }
    // Sediul social: din registru (sau confirmat/corectat ulterior); adresa de descărcare: aceeași sau alta.
    $sameCompany = $old && ($old['company']['cui'] ?? null) === $digits && $digits !== null;
    $hq = $old['hq'] ?? null;
    if ($fresh && !($sameCompany && $hq)) {
        $hq = array_intersect_key($company['hq'], array_flip(['street', 'city', 'county', 'postalCode']));
        $hq['county'] ??= '';
    }
    if (isset($in['hq']) && !$retail && $company) {
        $hq = address_in($in['hq'], 'sediul social', false);
    }
    if ($retail && !$company) {
        $hq = null;
    }
    $same = $hq !== null && ($in['deliverySame'] ?? ($old['deliverySame'] ?? true)) === true;
    // 2.14.0: adresa de livrare (descărcare) este obligatorie: stradă și număr, localitate, județ.
    if ($same && (trim($hq['street'] ?? '') === '' || trim($hq['city'] ?? '') === '' || ($hq['county'] ?? '') === '')) {
        fail('Sediul social nu are adresa completă (stradă, localitate, județ): corectează-l sau alege altă adresă de descărcare.');
    }
    $delivery = $same ? null : address_in(['street' => $in['address'], 'city' => $in['city'], 'county' => $in['county']], $retail ? 'adresa de livrare' : 'adresa de descărcare');
    $now = now_iso();
    $c = array_replace($old ?? ['id' => uuid(), 'products' => [], 'createdAt' => $now, 'createdBy' => $u['id'], 'rates' => (object)[]], [
        'name' => $name, 'cui' => $cui, 'company' => $company, 'hq' => $hq, 'deliverySame' => $same, 'delivery' => $delivery,
        'deliveryNotes' => $in['deliveryNotes'] ?? ($old['deliveryNotes'] ?? ''), 'county' => $in['county'], 'city' => $in['city'], 'address' => $in['address'],
        'contactName' => $in['contactName'], 'email' => $in['email'], 'phone' => $in['phone'], 'segment' => $in['segment'],
        'notes' => $in['notes'], 'active' => $in['active'], 'updatedAt' => $now, 'updatedBy' => $u['id'],
    ]);
    if ($old && ($old['company']['cui'] ?? null) !== $digits) {
        // Altă firmă: confirmarea datelor de către client nu mai este valabilă.
        unset($c['confirmedAt'], $c['confirmedBy']);
    }
    client_apply_delivery($c);
    if ($u['role'] === 'admin' && isset($in['rates'])) {
        $c['rates'] = array_filter($in['rates'], fn($v) => $v !== null) ?: (object)[];
    }
    // 2.24.0: termenul de plată agreat cu clientul (politica lui comercială, doar administratorul); îl vede și clientul
    // în portal, iar contractele îl preiau. Necompletat = fără termen agreat (plata la comandă / proformă).
    if ($u['role'] === 'admin' && array_key_exists('paymentDays', $in)) {
        $c['paymentDays'] = $in['paymentDays'] === null ? null : (int)$in['paymentDays'];
    }
    if ($u['role'] === 'admin' && array_key_exists('paymentNote', $in)) {
        $c['paymentNote'] = mb_substr(clean_field('text', (string)$in['paymentNote'], 'Condițiile de plată'), 0, 300);
    }
    client_put($c);
    audit($u, $old ? 'Client actualizat' : 'Client adăugat', $c['name']);
    return client_public($c, $u);
}

function client_public(array $c, array $u): array
{
    if ($u['role'] !== 'admin') {
        unset($c['rates']);
    } else {
        $c['rates'] = (object)($c['rates'] ?? []);
    }
    return $c;
}

/** Produs al clientului: un reper configurat, păstrat cu istoricul configurațiilor. */
function client_product_save(array $u, array $body): array
{
    $in = checked('clientProductSchema', $body);
    $c = client_get($in['clientId']);
    if (!$c) {
        fail('Clientul nu există.', 404);
    }
    $cfg = flex_clean_config($in['product']['config']);
    $now = now_iso();
    $list = $c['products'] ?? [];
    $found = false;
    // Fără duplicate: același reper (aceeași identitate a configurației) există o singură dată la client.
    [$fs] = library_edition();
    $ident = fn(array $x) => flex_identity($fs ? flex_family($fs, (string)($x['familyId'] ?? '')) : null, $x);
    $mine = $ident($cfg);
    $id = $in['product']['id'] ?? null;
    foreach ($list as $p) {
        if ($p['id'] !== $id && isset($p['config']) && $ident($p['config']) === $mine) {
            if ($id !== null && array_filter($list, fn($x) => $x['id'] === $id)) {
                fail('Clientul are deja acest reper: „' . $p['name'] . '”. Folosiți produsul existent.', 409);
            }
            return client_public($c, $u) + ['savedProductId' => $p['id'], 'reused' => true];
        }
    }
    foreach ($list as &$p) {
        if ($p['id'] === ($in['product']['id'] ?? null)) {
            $found = true;
            if (jencode(flex_clean_config($p['config'])) !== jencode($cfg)) {
                $p['history'] = array_slice(array_merge([['config' => $p['config'], 'at' => $p['updatedAt'], 'by' => $p['updatedBy'] ?? null]], $p['history'] ?? []), 0, 50);
            }
            $p = array_replace($p, ['name' => $in['product']['name'], 'config' => $cfg, 'updatedAt' => $now, 'updatedBy' => $u['id']]);
        }
    }
    unset($p);
    if (!$found) {
        if (count($list) >= 500) {
            fail('Clientul are deja 500 de produse.');
        }
        $id = uuid();
        $list[] = ['id' => $id, 'name' => $in['product']['name'], 'config' => $cfg, 'createdAt' => $now, 'createdBy' => $u['id'], 'updatedAt' => $now, 'updatedBy' => $u['id'], 'history' => []];
    }
    $c['products'] = $list;
    $c['updatedAt'] = $now;
    client_put($c);
    audit($u, 'Produs client salvat', $c['name'] . ' · ' . $in['product']['name']);
    return client_public($c, $u) + ['savedProductId' => $id, 'reused' => false];
}

/** Ofertele unui client: legate prin identificator sau, la ofertele vechi, prin denumire. */
function client_offer_rows(array $c, array $u): array
{
    // Dosarul clientului e comun echipei: toți colegii văd ofertele clientului (și le continuă ca revizii).
    $sql = 'SELECT o.id,o.number,o.title,o.customer,o.county,o.segment,o.parent_id,o.created_at,o.created_by,o.snapshot,u.name AS author FROM offers o JOIN users u ON u.id=o.created_by WHERE (o.snapshot LIKE ? OR LOWER(o.customer)=LOWER(?))';
    $args = ['%"clientId":"' . $c['id'] . '"%', $c['name']];
    $out = [];
    foreach (rows($sql . ' ORDER BY o.created_at', ...$args) as $r) {
        $s = decode($r['snapshot']);
        if (($s['clientId'] ?? null) !== null && $s['clientId'] !== $c['id']) {
            continue;
        }
        if (($s['clientId'] ?? null) === null && fold_text($r['customer']) !== fold_text($c['name'])) {
            continue;
        }
        $r['snapshot'] = $s;
        $out[] = $r;
    }
    return $out;
}

function line_key(array $l): string
{
    return (string)($l['key'] ?? $l['id']);
}

/** Fișa clientului: oferte și revizii, comenzi, ultimele prețuri, evoluția prețurilor, ce s-a schimbat la fiecare revizie. */
function client_sheet(array $c, array $u): array
{
    $rows = client_offer_rows($c, $u);
    $byId = [];
    foreach ($rows as $r) {
        $byId[$r['id']] = $r;
    }
    $orders = orders_for_offers(array_keys($byId));
    $offers = [];
    $last = [];
    $evolution = [];
    foreach ($rows as $r) {
        $s = $r['snapshot'];
        $parent = $r['parent_id'] ? ($byId[$r['parent_id']]['snapshot'] ?? null) : null;
        $lines = [];
        foreach ($s['lines'] as $l) {
            $k = line_key($l);
            $line = ['key' => $k, 'name' => $l['name'], 'spec' => $l['flex']['spec'] ?? trim(implode(' · ', array_filter([$l['neck'] ?? '', isset($l['grams']) ? rtrim(rtrim(number_format((float)$l['grams'], 3, ',', '.'), '0'), ',') . ' g' : '']))),
                'unit' => $l['unit'], 'quantity' => $l['quantity'], 'unitPrice' => $l['unitPrice'], 'kg' => $l['kg'] ?? null, 'grams' => $l['flex']['netGrams'] ?? $l['grams'] ?? null,
                'config' => $l['flex']['config'] ?? null, 'minimumText' => $l['minimum']['text'] ?? '', 'tierSegment' => $l['tierSegment'] ?? null,
                'listPrice' => $l['negotiated']['listPrice'] ?? null];
            $lines[] = $line;
            $point = ['date' => $r['created_at'], 'number' => $s['number'], 'offerId' => $r['id'], 'unit' => $l['unit'], 'unitPrice' => $l['unitPrice'], 'retail' => $s['retail'] ?? false];
            $evolution[$k][] = $point;
            $last[$k] = array_replace($line, ['date' => $r['created_at'], 'number' => $s['number'], 'offerId' => $r['id'], 'retail' => $s['retail'] ?? false]);
        }
        $changes = null;
        if ($parent) {
            $old = [];
            foreach ($parent['lines'] as $l) {
                $old[line_key($l)] = $l;
            }
            $now = [];
            foreach ($s['lines'] as $l) {
                $now[line_key($l)] = $l;
            }
            $changes = ['added' => [], 'removed' => [], 'config' => [], 'price' => []];
            foreach ($now as $k => $l) {
                if (!isset($old[$k])) {
                    $changes['added'][] = $l['name'];
                    continue;
                }
                $o = $old[$k];
                $cfgOf = fn($x) => isset($x['flex']['config']) ? flex_clean_config($x['flex']['config']) : null;
                if (jencode($cfgOf($o)) !== jencode($cfgOf($l)) || ($o['grams'] ?? null) != ($l['grams'] ?? null)) {
                    $changes['config'][] = ['name' => $l['name'], 'before' => $o['flex']['spec'] ?? '', 'after' => $l['flex']['spec'] ?? ''];
                }
                if ($o['unit'] === $l['unit'] && $o['unitPrice'] != $l['unitPrice']) {
                    $changes['price'][] = ['name' => $l['name'], 'unit' => $l['unit'], 'before' => $o['unitPrice'], 'after' => $l['unitPrice']];
                }
            }
            foreach ($old as $k => $l) {
                if (!isset($now[$k])) {
                    $changes['removed'][] = $l['name'];
                }
            }
        }
        $offers[] = ['id' => $r['id'], 'number' => $s['number'], 'title' => $s['title'], 'date' => $r['created_at'], 'author' => $r['author'], 'parentId' => $r['parent_id'],
            'rootId' => $s['rootId'] ?? ($r['parent_id'] ? null : $r['id']), 'revision' => $s['revision'] ?? null, 'edition' => $s['editionName'] ?? '', 'segment' => $s['segment'],
            'validUntil' => $s['validUntil'], 'totalNet' => $s['totalNet'] ?? null, 'retail' => $s['retail'] ?? false, 'lines' => $lines, 'changes' => $changes,
            'orders' => $orders[$r['id']] ?? []];
    }
    return ['client' => client_public($c, $u), 'offers' => array_reverse($offers), 'lastPrices' => array_values($last), 'evolution' => $evolution];
}

function orders_for_offers(array $offerIds): array
{
    if (!$offerIds) {
        return [];
    }
    $out = [];
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'order:%'") as $r) {
        $o = decode($r['value']);
        if (in_array($o['offerId'], $offerIds, true)) {
            $out[$o['offerId']][] = $o;
        }
    }
    return $out;
}

/** Ofertele cu comandă confirmată (pentru lista ofertelor). */
function confirmed_offer_ids(): array
{
    $out = [];
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'order:%'") as $r) {
        $o = decode($r['value']);
        $out[$o['offerId']] = ($out[$o['offerId']] ?? 0) + 1;
    }
    return $out;
}

/**
 * Confirmarea comenzii: cantitățile se verifică din nou față de minimul de fabricație (în bucăți la sacoșele
 * personalizate). Comanda păstrează gramajul, configurația și prețul din ofertă.
 */
function confirm_order(array $u, array $offerRow, array $body): array
{
    $in = checked('orderSchema', $body);
    $existing = first('SELECT `value` FROM settings WHERE `key`=?', ORDER_PREFIX . $in['requestKey']);
    if ($existing) {
        return decode($existing['value']);
    }
    $s = decode($offerRow['snapshot']);
    if (empty($s['clientId']) && trim((string)$s['customer']) === '') {
        fail('Lista generală nu are client. Reofertează pentru client înainte de confirmare.');
    }
    $byKey = [];
    foreach ($s['lines'] as $l) {
        $byKey[line_key($l)] = $l;
    }
    $lines = [];
    $total = 0;
    $seen = [];
    foreach ($in['lines'] as $x) {
        $l = $byKey[$x['key']] ?? null;
        if (!$l || isset($seen[$x['key']])) {
            fail('Poziție inexistentă sau repetată în comandă.');
        }
        $seen[$x['key']] = true;
        $q = (float)$x['quantity'];
        if ($l['unit'] !== 'kg' && floor($q) != $q) {
            fail($l['name'] . ': cantitatea în ' . $l['unit'] . ' trebuie să fie întreagă.');
        }
        $kg = isset($l['kgPerUnit']) ? $q * $l['kgPerUnit'] : null;
        $pieces = isset($l['flex']['netGrams']) && $kg !== null ? $kg * 1000 / $l['flex']['netGrams'] : null;
        $min = $l['minimum'] ?? null;
        if ($min) {
            $ok = $min['unit'] === 'buc' ? $pieces !== null && floor($pieces + 1e-6) >= $min['qty'] : $kg !== null && $kg + 1e-9 >= $min['qty'];
            if (!$ok) {
                fail($l['name'] . ': ' . $min['text'] . ' Cantitatea confirmată este sub minim.');
            }
        }
        $value = money($l['unitPrice'] * $q);
        $total += $value;
        $lines[] = ['key' => $x['key'], 'name' => $l['name'], 'unit' => $l['unit'], 'quantity' => $q, 'unitPrice' => $l['unitPrice'], 'value' => $value, 'kg' => $kg,
            'pieces' => $pieces !== null ? floor($pieces + 1e-6) : null, 'grams' => $l['flex']['netGrams'] ?? $l['grams'] ?? null, 'config' => $l['flex']['config'] ?? null,
            'spec' => $l['flex']['spec'] ?? null];
    }
    if (!$lines) {
        fail('Alege cel puțin o poziție.');
    }
    $o = ['id' => $in['requestKey'], 'offerId' => $offerRow['id'], 'offerNumber' => $s['number'], 'clientId' => $s['clientId'] ?? null, 'customer' => $s['customer'],
        'createdAt' => now_iso(), 'createdBy' => $u['id'], 'note' => $in['note'], 'retail' => $s['retail'] ?? false, 'lines' => $lines, 'total' => money($total)];
    set_setting(ORDER_PREFIX . $o['id'], jencode($o));
    audit($u, 'Comandă confirmată', $s['number']);
    return $o;
}

/** Înregistrările pentru export/import (clienți și comenzi). */
function client_records(): array
{
    return rows("SELECT `key`,`value` FROM settings WHERE `key` LIKE 'client:%' OR `key` LIKE 'order:%' ORDER BY `key`");
}

/** Reperele configurate ale clienților, pe materie primă (legătura inversă din Cheltuieli). */
function client_material_usage(): object
{
    $out = [];
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'client:%'") as $r) {
        $c = decode($r['value']);
        foreach ($c['products'] ?? [] as $p) {
            $seen = [];
            foreach ($p['config']['materials'] ?? [] as $m) {
                $id = (string)($m['materialId'] ?? '');
                $seen[$id] = ($seen[$id] ?? 0) + (float)($m['pct'] ?? 0);
            }
            foreach ($seen as $id => $pct) {
                if ($id !== '' && $pct > 0) {
                    $out[$id][] = ['clientId' => $c['id'], 'client' => $c['name'], 'productId' => $p['id'], 'product' => $p['name'], 'pct' => $pct,
                        'recipeId' => $p['config']['recipeId'] ?? null, 'active' => ($c['active'] ?? true) !== false];
                }
            }
        }
    }
    return (object)$out;
}


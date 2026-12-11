<?php
declare(strict_types=1);
/**
 * 2.20.1 · Achiziții legat automat de politica comercială (datele se introduc o singură dată).
 *
 * Ce se adaugă în politica comercială apare singur în Achiziții, legat de elementul din politică:
 *   - furnizorii de preforme (și furnizorii din „Cost de achiziție”) -> Furnizori;
 *   - preformele -> „Preforme PET”, cu tarifele furnizorilor ca prețuri (EUR/kg sau EUR/1.000 buc);
 *   - materiile prime ale flexibilelor și indicii de materie primă -> „Materii prime (granule)”; masterbatch-ul -> „Coloranți și aditivi”;
 *   - capacele cumpărate, produsele cumpărate (închideri, dozatoare, capace de doze) și ambalajele din Cheltuieli.
 * În ofertare elementele sunt generale (de ex. „Masterbatch (colorant)”); în Achiziții colega face variante particulare
 * (culoare, cod) din fișa elementului: varianta rămâne legată de același element din politică.
 *
 * Reguli: nimic nu se șterge sau se dezactivează din Achiziții; un element deja legat (de colegă, manual) nu se dublează;
 * denumirea se actualizează doar dacă în Achiziții nu a fost schimbată; un preț preluat se actualizează doar cât timp
 * nu a fost modificat în Achiziții (ultima intrare din istoric e tot din politică).
 */

const ACH_SYNC_SOURCE = 'politica';

/** Edițiile din care se preia: ediția activă și ediția de lucru (cea de lucru are ultimele adăugări). */
function ach_sync_editions(): array
{
    $ids = array_values(array_unique(array_filter([setting('working_edition_v2'), setting('active_edition')])));
    if (!$ids) {
        return [];
    }
    $in = implode(',', array_fill(0, count($ids), '?'));
    $rows = rows("SELECT id, updated_at FROM editions WHERE id IN ($in)", ...$ids);
    usort($rows, fn($a, $b) => array_search($a['id'], $ids, true) <=> array_search($b['id'], $ids, true));
    return $rows;
}

function ach_sync_norm(string $s): string
{
    $s = clean_fold($s);
    $s = (string)preg_replace('/\b(s\.?\s?r\.?\s?l|s\.?\s?a|gmbh|ltd|llc|spa|sp\.? z o\.?o|holding)\b\.?/u', ' ', $s);
    return (string)preg_replace('/[^a-z0-9]/', '', $s);
}

/** Elementele din politică, unite din edițiile date (prima ediție are prioritate la denumiri). */
function ach_sync_collect(array $states): array
{
    $sup = [];
    $items = [];
    $offers = [];
    foreach ($states as $s) {
        foreach ($s['suppliers'] ?? [] as $x) {
            $sup['supplier:' . $x['id']] ??= ['key' => 'supplier:' . $x['id'], 'name' => trim((string)$x['name']), 'country' => trim((string)($x['country'] ?? '')),
                'active' => ($x['active'] ?? true) !== false, 'tag' => 'preforme', 'raw' => $x];
        }
        foreach ($s['purchaseOffers'] ?? [] as $o) {
            if (!empty($o['supplierId'])) {
                continue; // furnizor din listă: e deja mai sus
            }
            $n = trim((string)($o['supplierName'] ?? ''));
            if ($n !== '') {
                $sup['name:' . ach_sync_norm($n)] ??= ['key' => 'name:' . ach_sync_norm($n), 'name' => $n, 'country' => '', 'active' => true, 'tag' => 'produse cumpărate', 'raw' => []];
            }
        }
        foreach ($s['preforms'] ?? [] as $p) {
            $g = (float)$p['grams'];
            $items['preform:' . $p['id']] ??= ['key' => 'preform:' . $p['id'], 'cat' => 'PF', 'unit' => 'buc', 'weightG' => $g, 'policyRef' => 'preform:' . $p['id'],
                'name' => 'Preformă ' . ach_fmt($g, 2) . ' g ' . trim((string)$p['neck']) . (trim((string)($p['color'] ?? '')) !== '' && ($p['color'] ?? '') !== 'Nespecificată' ? ' ' . trim((string)$p['color']) : ''),
                'attrs' => ['filet' => trim((string)$p['neck'])] + (($p['color'] ?? '') !== 'Nespecificată' ? ['culoare' => trim((string)($p['color'] ?? ''))] : []), 'raw' => $p];
        }
        foreach ($s['preformOffers'] ?? [] as $o) {
            $offers[$o['id']] ??= ['offer' => $o, 'state' => $s];
        }
        foreach ($s['flexSettings']['materials'] ?? [] as $m) {
            $mb = (bool)preg_match('/master\s*batch|colorant|aditiv/iu', (string)$m['name']);
            $items['flexmat:' . $m['id']] ??= ['key' => 'flexmat:' . $m['id'], 'cat' => $mb ? 'MB' : 'MP', 'unit' => 'kg', 'weightG' => null, 'policyRef' => 'flexmat:' . $m['id'],
                'name' => trim((string)$m['name']), 'attrs' => $mb ? ['tip' => 'Masterbatch culoare'] : ['polimer' => trim((string)$m['name'])]
                    + (isset($m['density']) && is_numeric($m['density']) ? ['densitate' => (float)$m['density']] : []), 'raw' => $m];
        }
        foreach ($s['materialIndices'] ?? [] as $m) {
            $items['index:' . $m['id']] ??= ['key' => 'index:' . $m['id'], 'cat' => 'MP', 'unit' => 'kg', 'weightG' => null, 'policyRef' => 'index:' . $m['id'],
                'name' => trim((string)$m['name']), 'attrs' => ['polimer' => trim((string)$m['name'])], 'raw' => $m];
        }
        foreach ($s['caps'] ?? [] as $c) {
            $items['cap:' . $c['id']] ??= ['key' => 'cap:' . $c['id'], 'cat' => 'CM', 'unit' => 'buc', 'weightG' => isset($c['grams']) ? (float)$c['grams'] : null, 'policyRef' => 'cap:' . $c['id'],
                'name' => trim((string)$c['name']), 'attrs' => ['tip' => 'Capac'], 'raw' => $c, 'packQty' => $c['unitsPerBox'] ?? null];
        }
        foreach ($s['products'] ?? [] as $p) {
            $cat = $s['categories'][$p['family']] ?? [];
            if ((($p['model'] ?? null) ?: ($cat['model'] ?? '')) !== 'purchase') {
                continue;
            }
            $code = match (true) {
                str_starts_with((string)$p['id'], 'lid-') || (bool)preg_match('/aluminiu/iu', (string)$p['name']) => 'AL',
                $p['family'] === 'dosing' => 'SD',
                $p['family'] === 'closures' => 'CM',
                default => 'RV',
            };
            $unit = ['buc' => 'buc', 'kg' => 'kg', 'set' => 'set', 'rolă' => 'rola', 'rola' => 'rola'][$p['unit']] ?? 'buc';
            $items['product:' . $p['id']] ??= ['key' => 'product:' . $p['id'], 'cat' => $code, 'unit' => $unit, 'weightG' => null, 'policyRef' => null,
                'commercialProductId' => $p['id'], 'name' => trim((string)$p['name']), 'attrs' => [], 'raw' => $p];
        }
        foreach (['bagPriceKg' => ['Folie pentru sac / husă (ambalarea produselor)', 'kg', 'Sac de ambalare'], 'stretchPriceKg' => ['Folie stretch', 'kg', null],
                     'trayPrice' => ['Tăviță de carton', 'buc', null], 'palletPrice' => ['Palet', 'buc', 'Palet lemn']] as $k => [$label, $unit, $tip]) {
            if (isset($s['config'][$k])) {
                $items['config:' . $k] ??= ['key' => 'config:' . $k, 'cat' => 'AM', 'unit' => $unit, 'weightG' => null, 'policyRef' => 'config:' . $k, 'name' => $label,
                    'attrs' => $tip ? ['tip' => $tip] : [], 'raw' => []];
            }
        }
    }
    // Indicele cu același nume ca o materie primă a flexibilelor (de ex. „PP”) nu devine un al doilea produs.
    $names = [];
    foreach ($items as $k => $it) {
        if (str_starts_with($k, 'flexmat:')) {
            $names[ach_sync_norm($it['name'])] = true;
        }
    }
    foreach ($items as $k => $it) {
        if (str_starts_with($k, 'index:') && isset($names[ach_sync_norm($it['name'])])) {
            unset($items[$k]);
        }
    }
    return ['suppliers' => $sup, 'items' => $items, 'offers' => $offers];
}

/** Tariful unei preforme la un furnizor (ca în calculul politicii): [preț, mod, perQty, monedă] sau null. */
function ach_sync_offer_price(array $o, array $s): ?array
{
    $sup = null;
    foreach ($s['suppliers'] ?? [] as $x) {
        if ($x['id'] === $o['supplierId']) {
            $sup = $x;
        }
    }
    $pf = null;
    foreach ($s['preforms'] ?? [] as $x) {
        if ($x['id'] === $o['preformId']) {
            $pf = $x;
        }
    }
    if (!$sup || !$pf || !($o['active'] ?? true)) {
        return null;
    }
    $key = function_exists('standard_key') ? standard_key((string)$pf['neck']) : (string)$pf['neck'];
    $default = isset($o['priceMode']) ? $o['priceMode'] === 'supplier' : ($o['price'] ?? null) === null;
    $specific = array_key_exists($key, $sup['standardRates'] ?? []);
    $value = $default ? ($specific ? $sup['standardRates'][$key] : ($sup['eurKg'] ?? null)) : ($o['price'] ?? null);
    if (!is_numeric($value) || (float)$value <= 0) {
        return null;
    }
    $basis = $default ? ($specific ? ($sup['standardRateBasis'][$key] ?? 'kg') : 'kg') : ($o['basis'] ?? 'kg');
    $currency = $default ? 'EUR' : (in_array($o['currency'] ?? 'EUR', ACH_CURRENCIES, true) ? ($o['currency'] ?? 'EUR') : 'EUR');
    return $basis === 'kg' ? ['price' => (float)$value, 'mode' => 'kg', 'perQty' => 1.0, 'currency' => $currency]
        : ['price' => (float)$value, 'mode' => 'buc', 'perQty' => 1000.0, 'currency' => $currency];
}

/**
 * Sincronizarea (se face doar când una dintre ediții s-a schimbat de la ultima sincronizare, sau la cerere).
 * Întoarce un rezumat: furnizori / produse / prețuri create sau actualizate.
 */
function ach_sync_commercial(bool $force = false): array
{
    $eds = ach_sync_editions();
    $sig = md5(json_encode($eds) . '|' . ACH_SYNC_SOURCE . '|3');
    $cfg = ach_doc('cfg', []);
    if (!$force && ($cfg['commercialSync']['sig'] ?? '') === $sig) {
        return $cfg['commercialSync'];
    }
    $GLOBALS['ach_sync_force'] = $force;
    if (!$eds) {
        return ['sig' => $sig, 'at' => null, 'created' => [], 'updated' => []];
    }
    $states = [];
    foreach ($eds as $e) {
        $st = decode((string)(first('SELECT state FROM editions WHERE id=?', $e['id'])['state'] ?? 'null'));
        is_array($st) && $states[] = $st;
    }
    $src = ach_sync_collect($states);
    // Ce se preia automat apare în jurnal ca „Politica comercială”, nu ca acțiunea colegului care a deschis pagina.
    $prevActor = $GLOBALS['ach_actor'] ?? null;
    $GLOBALS['ach_actor'] = ['kind' => 'system', 'id' => null, 'name' => 'Politica comercială'];
    try {
        $out = ach_sync_apply($src, $sig);
    } finally {
        if ($prevActor === null) {
            unset($GLOBALS['ach_actor']);
        } else {
            $GLOBALS['ach_actor'] = $prevActor;
        }
    }
    return $out;
}

/** Scrierea sincronizării (o singură tranzacție). */
function ach_sync_apply(array $src, string $sig): array
{
    return ach_tx(function () use ($src, $sig) {
        // Două cereri simultane: a doua așteaptă blocarea și găsește sincronizarea deja făcută (fără dubluri).
        $done = ach_doc('cfg', [])['commercialSync'] ?? null;
        if ($done && ($done['sig'] ?? '') === $sig && empty($GLOBALS['ach_sync_force'])) {
            return $done;
        }
        $now = now_iso();
        $stats = ['suppliers' => 0, 'products' => 0, 'prices' => 0, 'updated' => 0];
        $cats = [];
        foreach (ach_all('cat') as $c) {
            $cats[strtoupper((string)($c['code'] ?? ''))] ??= $c;
        }
        if (!$cats) {
            // Categoriile Achizițiilor se creează la prima deschidere a modulului; sincronizarea se face după aceea.
            return ['sig' => '', 'at' => null, 'linked' => null, 'last' => null];
        }
        // ——— Furnizori
        $sups = ach_all('sup');
        $byRef = [];
        $byName = [];
        foreach ($sups as $s) {
            !empty($s['commercialRef']) && $byRef[$s['commercialRef']] = $s['id'];
            $byName[ach_sync_norm((string)$s['name'])] ??= $s['id'];
        }
        $supFor = [];
        $ignore = array_flip(ach_doc('cfg', [])['commercialIgnore'] ?? []);
        foreach ($src['suppliers'] as $key => $x) {
            if ($x['name'] === '' || isset($ignore[$key])) {
                continue;
            }
            $id = $byRef[$key] ?? null;
            if ($id) {
                $s = $sups[$id] ?? ach_get('sup', $id);
                // Denumirea urmează politica doar cât timp nu a fost schimbată în Achiziții.
                if ($s && ($s['commercialName'] ?? null) === $s['name'] && $s['name'] !== $x['name']) {
                    $s = array_replace($s, ['name' => $x['name'], 'commercialName' => $x['name'], 'updatedAt' => $now]);
                    ach_log('supplier', $s, 'modificare', 'Denumire actualizată din politica comercială');
                    ach_put('sup', $s);
                    $stats['updated']++;
                }
                $supFor[$key] = $id;
                continue;
            }
            $id = $byName[ach_sync_norm($x['name'])] ?? ach_sync_word_match($x['name'], $sups);
            if ($id) {
                $s = $sups[$id] ?? ach_get('sup', $id);
                if ($s) {
                    $s = array_replace($s, ['commercialRef' => $key, 'commercialName' => $s['name'], 'updatedAt' => $now]);
                    ach_put('sup', $s);
                    $supFor[$key] = $id;
                    $byRef[$key] = $id;
                    continue;
                }
            }
            $country = $x['country'] !== '' ? $x['country'] : (preg_match('/turcia|turkey|t[üu]rkiye/iu', $x['name']) ? 'Turcia' : null);
            $regime = $country === null || clean_fold($country) === 'romania' ? 'RO' : (in_array(clean_fold($country), ['turcia', 'turkey', 'serbia', 'ucraina', 'moldova', 'china', 'elvetia', 'marea britanie'], true) ? 'NONUE' : 'UE');
            $s = ['id' => uuid(), 'createdAt' => $now, 'contacts' => [], 'events' => [], 'demo' => false, 'name' => $x['name'], 'cui' => null, 'regCom' => null,
                'country' => $country ?? 'România', 'vatRegime' => $regime, 'city' => null, 'address' => null, 'email' => null, 'phone' => null, 'website' => null,
                'currency' => 'EUR', 'paymentDays' => null, 'deliveryTerms' => null, 'leadDays' => null, 'minOrder' => null, 'tags' => $x['tag'],
                'notes' => 'Preluat automat din politica comercială (' . $x['tag'] . '). Completați datele firmei și persoana de contact.',
                'active' => $x['active'], 'updatedAt' => $now, 'commercialRef' => $key, 'commercialName' => $x['name']];
            ach_log('supplier', $s, 'creare', 'Furnizor preluat din politica comercială');
            ach_put('sup', $s);
            $supFor[$key] = $s['id'];
            $byRef[$key] = $s['id'];
            $byName[ach_sync_norm($x['name'])] = $s['id'];
            $stats['suppliers']++;
        }
        // ——— Materiale și produse
        $prods = ach_all('prod');
        $linked = [];
        $refOwner = [];
        foreach ($prods as $p) {
            !empty($p['commercialRef']) && $refOwner[$p['commercialRef']] = $p['id'];
            !empty($p['policyRef']) && $linked[$p['policyRef']] ??= $p['id'];
            !empty($p['commercialProductId']) && $linked['product:' . $p['commercialProductId']] ??= $p['id'];
        }
        $prodFor = [];
        foreach ($src['items'] as $key => $it) {
            if ($it['name'] === '' || isset($ignore[$key])) {
                continue;
            }
            $cat = $cats[$it['cat']] ?? $cats['RV'] ?? null;
            if (!$cat) {
                continue;
            }
            $id = $refOwner[$key] ?? null;
            if ($id) {
                $p = $prods[$id] ?? ach_get('prod', $id);
                if ($p && ($p['commercialName'] ?? null) === $p['name'] && $p['name'] !== $it['name']) {
                    $p = array_replace($p, ['name' => $it['name'], 'commercialName' => $it['name'], 'updatedAt' => $now]);
                    ach_log('product', $p, 'modificare', 'Denumire actualizată din politica comercială');
                    ach_put('prod', $p);
                    $stats['updated']++;
                }
                $prodFor[$key] = $id;
                continue;
            }
            if (isset($linked[$key])) {
                // Legat deja (manual) de colegă: rămâne cum e, fără dublură.
                $prodFor[$key] = $linked[$key];
                continue;
            }
            // Opțiunile câmpurilor de tip listă: valoarea din politică se adaugă în listă (de ex. un filet nou).
            $attrs = [];
            foreach ($cat['fields'] ?? [] as $fi => $f) {
                $v = $it['attrs'][$f['key']] ?? null;
                if ($v === null || $v === '') {
                    continue;
                }
                if ($f['type'] === 'select' && !in_array($v, $f['options'] ?? [], true)) {
                    $cat['fields'][$fi]['options'][] = $v;
                    ach_put('cat', $cat);
                    $cats[$it['cat']] = $cat;
                }
                $attrs[$f['key']] = $f['type'] === 'number' ? (float)$v : mb_substr((string)$v, 0, 200);
            }
            $p = ['id' => uuid(), 'createdAt' => $now, 'events' => [], 'demo' => false, 'code' => null, 'name' => $it['name'], 'categoryId' => $cat['id'], 'unit' => $it['unit'],
                'weightG' => $it['weightG'], 'packName' => null, 'packQty' => is_numeric($it['packQty'] ?? null) ? (float)$it['packQty'] : null, 'palletQty' => null, 'moq' => null,
                'attrs' => (object)$attrs, 'codComercial' => null, 'codWinmentor' => null, 'policyRef' => $it['policyRef'], 'commercialProductId' => $it['commercialProductId'] ?? null,
                'notes' => 'Preluat automat din politica comercială (element general). Pentru culori / coduri anume: „Variantă” din fișa produsului.',
                'active' => true, 'updatedAt' => $now, 'commercialRef' => $key, 'commercialName' => $it['name']];
            ach_log('product', $p, 'creare', 'Preluat din politica comercială');
            ach_put('prod', $p);
            $prods[$p['id']] = $p;
            $prodFor[$key] = $p['id'];
            $refOwner[$key] = $p['id'];
            $stats['products']++;
        }
        // ——— Tarifele preformelor ca prețuri de furnizor
        $prices = ach_all('price');
        $active = [];
        $fromOffer = [];
        foreach ($prices as $x) {
            if ($x['status'] === 'activ') {
                $active[$x['supplierId'] . '|' . $x['productId']] = $x;
            }
            !empty($x['policyOfferId']) && $fromOffer[$x['policyOfferId']][] = $x;
        }
        foreach ($src['offers'] as $oid => $pair) {
            $o = $pair['offer'];
            $sid = $supFor['supplier:' . $o['supplierId']] ?? null;
            $pid = $prodFor['preform:' . $o['preformId']] ?? null;
            $pr = ach_sync_offer_price($o, $pair['state']);
            if (!$sid || !$pid || !$pr) {
                continue;
            }
            $product = $prods[$pid] ?? ach_get('prod', $pid);
            if (!$product || ($pr['mode'] === 'kg' && !ach_kg_per_unit($product))) {
                continue;
            }
            // Un tarif preluat și apoi arhivat în Achiziții nu se mai preia din nou.
            if (array_filter($fromOffer[$oid] ?? [], fn($x) => $x['status'] !== 'activ')) {
                continue;
            }
            $cur = $active[$sid . '|' . $pid] ?? null;
            $d = ['mode' => $pr['mode'], 'currency' => $pr['currency'], 'perQty' => $pr['perQty'], 'price' => $pr['price'], 'priceKg' => null, 'priceConv' => null];
            if ($cur) {
                $last = $cur['history'] ? end($cur['history']) : null;
                if (($cur['policyOfferId'] ?? null) === $oid && ($last['source'] ?? '') === ACH_SYNC_SOURCE && ach_price_changed($cur, $d)) {
                    $x = array_replace($cur, $d, ['updatedAt' => $now]);
                    ach_price_history_add($x, $product, ACH_SYNC_SOURCE, 'Tarif actualizat în politica comercială');
                    ach_put('price', $x);
                    $stats['updated']++;
                }
                continue;
            }
            $x = $d + ['id' => uuid(), 'supplierId' => $sid, 'productId' => $pid, 'status' => 'activ', 'baseId' => null, 'createdAt' => $now, 'updatedAt' => $now,
                'approvedBy' => 'system', 'history' => [], 'tiers' => [], 'moq' => null, 'leadDays' => null, 'validFrom' => ach_today(), 'validTo' => null,
                'transportIncl' => ($o['freightMode'] ?? '') === 'included', 'deliveryTerms' => null, 'supplierCode' => null,
                'notes' => 'Tariful din politica comercială (preluat automat).', 'preferred' => false, 'policyOfferId' => $oid];
            ach_price_history_add($x, $product, ACH_SYNC_SOURCE, 'Tarif preluat din politica comercială');
            ach_put('price', $x);
            $active[$sid . '|' . $pid] = $x;
            $stats['prices']++;
        }
        $res = ['sig' => $sig, 'at' => $now, 'last' => $stats,
            'linked' => ['suppliers' => count($supFor), 'products' => count($prodFor)]];
        ach_set_doc('cfg', array_replace(ach_doc('cfg', []), ['commercialSync' => $res]));
        return $res;
    });
}

/** Sincronizarea nu blochează niciodată Achizițiile: o eroare se raportează, pagina merge mai departe. */
function ach_sync_safe(bool $force = false): array
{
    try {
        return ach_sync_commercial($force);
    } catch (Throwable $e) {
        error_log('ach_sync: ' . $e->getMessage() . ' @' . $e->getFile() . ':' . $e->getLine());
        return ['error' => 'Legătura cu politica comercială nu s-a actualizat: ' . $e->getMessage()];
    }
}

/** Un element preluat din politică și șters în Achiziții nu se mai preia (colega a decis că nu îl cumpărăm). */
function ach_sync_forget(array $doc): void
{
    if (empty($doc['commercialRef'])) {
        return;
    }
    $cfg = ach_doc('cfg', []);
    $list = $cfg['commercialIgnore'] ?? [];
    if (!in_array($doc['commercialRef'], $list, true)) {
        $list[] = $doc['commercialRef'];
        ach_set_doc('cfg', array_replace($cfg, ['commercialIgnore' => array_slice($list, -2000)]));
    }
}

/**
 * Furnizorul din Achiziții care are în denumire numele din politică, ca un cuvânt întreg (de ex. „RETAL” -> „Retal Baltic
 * Films SRL”); doar dacă potrivirea este unică și nu e deja legat de alt furnizor din politică.
 */
function ach_sync_word_match(string $name, array $sups): ?string
{
    $n = trim((string)preg_replace('/[^a-z0-9]+/', ' ', clean_fold($name)));
    if (mb_strlen(str_replace(' ', '', $n)) < 3) {
        return null;
    }
    $hits = [];
    foreach ($sups as $s) {
        if (!empty($s['commercialRef'])) {
            continue;
        }
        $h = ' ' . trim((string)preg_replace('/[^a-z0-9]+/', ' ', clean_fold((string)$s['name']))) . ' ';
        if (str_contains($h, ' ' . $n . ' ')) {
            $hits[] = $s['id'];
        }
    }
    return count($hits) === 1 ? $hits[0] : null;
}

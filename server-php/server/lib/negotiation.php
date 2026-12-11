<?php
declare(strict_types=1);
/**
 * Prețuri negociate (sub politica comercială). Agentul cu drept de negociere poate coborî prețul unei poziții
 * înainte de emitere; fiecare preț negociat rămâne în oferta emisă (preț de listă, preț negociat, motiv).
 *
 * Regula pentru o nouă negociere la același client și același produs: reducerea față de listă nu poate crește.
 * Prețul minim = prețul de listă de acum − reducerea de la ultima negociere (pe unitatea de bază, fără TVA).
 * Dacă între timp prețul de listă a crescut (cheltuieli suplimentare), creșterea se transmite în preț.
 * Prima negociere nu are limită (decizia ELECTRIC). Administratorul poate trece sub minim (rămâne marcat).
 * Totul se păstrează în ofertele emise și în setarea `negotiators`: fără tabele noi.
 */

const NEGOTIATORS = 'negotiators';

function negotiators(): array
{
    $v = setting(NEGOTIATORS);
    $list = $v ? decode($v) : [];
    return is_array($list) ? array_values(array_filter($list, 'is_string')) : [];
}

function can_negotiate(array $u): bool
{
    return $u['role'] === 'admin' || in_array($u['id'], negotiators(), true);
}

/** Administratorul: dreptul unui agent de a negocia prețul sub politică. */
function negotiator_set(array $u, array $b): array
{
    admin($u);
    $id = (string)($b['id'] ?? '');
    $target = first('SELECT id,name FROM users WHERE id=?', $id);
    if (!$target) {
        fail('Cont inexistent.', 404);
    }
    $list = array_values(array_diff(negotiators(), [$id]));
    if (($b['enabled'] ?? false) === true) {
        $list[] = $id;
    }
    set_setting(NEGOTIATORS, jencode($list));
    audit($u, ($b['enabled'] ?? false) === true ? 'Drept de negociere acordat' : 'Drept de negociere retras', $target['name']);
    return ['negotiators' => $list];
}

/** Rotunjire în sus la numărul de zecimale (minimul nu se rotunjește niciodată în jos). */
function ceil_to(float $v, int $digits): float
{
    $f = 10 ** $digits;
    return ceil($v * $f - 1e-7) / $f;
}

/** Negocierile emise pentru un client: cheia poziției → cea mai recentă negociere (oferta, prețurile pe unitatea de bază). */
function client_negotiations(string $clientId): array
{
    static $cache = [];
    if (isset($cache[$clientId])) {
        return $cache[$clientId];
    }
    $out = [];
    $rows = rows('SELECT o.id,o.number,o.created_at,o.created_by,o.snapshot,e.name AS edition_name,u.name AS author FROM offers o LEFT JOIN editions e ON e.id=o.edition_id LEFT JOIN users u ON u.id=o.created_by'
        . ' WHERE o.snapshot LIKE ? AND o.snapshot LIKE ? ORDER BY o.created_at DESC', '%"clientId":"' . $clientId . '"%', '%"negotiated":{%');
    foreach ($rows as $r) {
        $s = decode($r['snapshot']);
        if (($s['clientId'] ?? null) !== $clientId) {
            continue;
        }
        foreach ($s['lines'] as $l) {
            $k = line_key($l);
            if (empty($l['negotiated']) || isset($out[$k])) {
                continue;
            }
            $out[$k] = array_replace($l['negotiated'], ['offerId' => $r['id'], 'number' => $s['number'], 'date' => $r['created_at'], 'edition' => $r['edition_name'] ?? ($s['editionName'] ?? ''),
                'author' => $r['author'] ?? '', 'unit' => $l['unit'], 'retail' => !empty($s['retail'])]);
        }
    }
    return $cache[$clientId] = $out;
}

/** Minimul pentru o poziție: lista de acum − reducerea de la ultima negociere (în unitatea poziției). */
function negotiation_floor(array $prev, float $listNetBase, float $factor, bool $retail, array $s): array
{
    $vat = $s['config']['vat'];
    $dec = $s['config']['rounding'];
    $floorNet = max(ceil_to(($listNetBase - ($prev['listNetBase'] - $prev['netBase'])) * $factor, $dec), 1 / (10 ** $dec));
    $show = fn($net) => $retail ? ceil_to($net * (1 + $vat), 2) : $net;
    return ['floor' => $show($floorNet), 'increase' => round(($listNetBase - $prev['listNetBase']) * $factor, $dec + 2),
        'prevPrice' => $show(round($prev['netBase'] * $factor, $dec)), 'prevList' => $show(round($prev['listNetBase'] * $factor, $dec)),
        'number' => $prev['number'], 'date' => $prev['date'], 'edition' => $prev['edition'], 'offerId' => $prev['offerId'], 'author' => $prev['author'] ?? ''];
}

/** Mesajul pentru agent când prețul introdus e sub minim. */
function negotiation_floor_message(string $name, string $unit, array $f, int $dec): string
{
    $n = fn($v) => number_format((float)$v, $dec, ',', '.');
    $inc = (float)$f['increase'];
    $change = abs($inc) < 10 ** -($dec + 1) ? 'prețul de listă nu s-a schimbat de atunci'
        : ($inc > 0 ? 'prețul de listă a crescut cu ' . $n($inc) . ' lei/' . $unit . ' (cheltuieli suplimentare în noua variantă a politicii), iar creșterea se transmite în preț'
            : 'prețul de listă a scăzut cu ' . $n(-$inc) . ' lei/' . $unit);
    return $name . ': prețul minim acum este ' . $n($f['floor']) . ' lei/' . $unit . '. La ultima negociere (' . $f['number'] . ', ' . date('d.m.Y', strtotime($f['date'])) . ', ' . $f['edition']
        . ') prețul a fost ' . $n($f['prevPrice']) . ' față de lista de atunci ' . $n($f['prevList']) . '; ' . $change . '. Introduceți cel puțin ' . $n($f['floor']) . ' lei/' . $unit . '.';
}

/**
 * Prețul negociat al unei poziții (la emitere și la previzualizare). Întoarce null dacă prețul nu e sub listă.
 * @return array{0: float, 1: float, 2: float, 3: array}|null  [net, brut, afișat, informația păstrată în ofertă]
 */
function negotiated_line(?array $u, array $q, ?array $client, string $key, array $p, string $unit, float $factor, array $price, array $in, array $s): ?array
{
    $retail = $q['segment'] === 'retail';
    $vat = $s['config']['vat'];
    $dec = $s['config']['rounding'];
    $shown = $retail ? 2 : $dec;
    if (!$u || !can_negotiate($u)) {
        fail('Nu aveți dreptul de a modifica prețul sub politica comercială. Cereți-l administratorului.', 403);
    }
    if (!$client) {
        fail($p['name'] . ': prețul negociat se dă doar unui client din Clienți. Alegeți clientul listei.');
    }
    $value = round((float)($in['price'] ?? 0), $shown);
    if (!($value > 0)) {
        fail($p['name'] . ': prețul negociat nu este valid.');
    }
    $list = (float)$price['display'];
    if ($value >= $list - 1e-9) {
        return null;
    }
    $net = $retail ? round($value / (1 + $vat), $dec) : $value;
    $gross = $retail ? $value : money($net * (1 + $vat));
    $listNetBase = $price['net'] / $factor;
    $prev = client_negotiations($client['id'])[$key] ?? null;
    $floor = $prev ? negotiation_floor($prev, $listNetBase, $factor, $retail, $s) : null;
    $below = $floor && $value < $floor['floor'] - 1e-9;
    if ($below && $u['role'] !== 'admin') {
        fail(negotiation_floor_message($p['name'], $unit, $floor, $shown));
    }
    $info = ['listPrice' => $list, 'price' => $value, 'discount' => round($list - $value, $shown + 2), 'pct' => round(($list - $value) / $list, 6),
        'listNetBase' => $listNetBase, 'netBase' => $net / $factor, 'unitFactor' => $factor, 'reason' => mb_substr(trim((string)($in['reason'] ?? '')), 0, 300),
        'floor' => $floor, 'belowFloor' => $below, 'by' => $u['id'], 'byName' => $u['name']];
    return [$net, $gross, $value, $info];
}

/** Editorul de preț din ofertare: prețul de listă și minimul pentru o poziție, cu aceleași reguli ca la emitere. */
function negotiation_check(array $u, array $q, string $itemId): array
{
    if (!can_negotiate($u)) {
        fail('Nu aveți dreptul de a modifica prețul sub politica comercială.', 403);
    }
    $item = null;
    foreach ($q['items'] as $i) {
        if ($i['id'] === $itemId) {
            $item = $i;
        }
    }
    if (!$item) {
        fail('Poziția nu există în ofertă.', 404);
    }
    $client = !empty($q['clientId']) ? client_get($q['clientId']) : null;
    [$e, $engine] = edition_engine($q['editionId']);
    check_offer_edition($e, $q, $u, false);
    $s = $engine->s;
    $q['fullPallet'] = ($q['offerKind'] ?? 'custom') === 'general';
    $q['clientRates'] = client_rates($client['id'] ?? null);
    $p = !empty($item['config']) || !empty($item['productId']) ? quote_configured_product($engine, $item) : $engine->product($item['id']);
    if (!$p || !$p['active']) {
        fail('Produsul nu este activ.');
    }
    $unit = $item['unit'] ?? $p['unit'];
    $conv = $engine->baseQuantityFor($p, $item['quantity'], $unit);
    $price = $engine->priceForUnit($p, array_replace($q, ['quantity' => $item['quantity'], 'packaging' => $item['packaging'] ?? $q['packaging'] ?? null, 'accessory' => $item['accessory'] ?? null]), $unit);
    if (!$price['ok']) {
        fail($p['name'] . ': ' . $price['error']);
    }
    $retail = $q['segment'] === 'retail';
    $prev = $client ? (client_negotiations($client['id'])[$p['id']] ?? null) : null;
    $floor = $prev ? negotiation_floor($prev, $price['net'] / $conv['factor'], (float)$conv['factor'], $retail, $s) : null;
    // 2.22.0 · Negocierea pe utilaj anume: prețul de listă calculat pe fiecare utilaj din familia (familiile) de utilaje
    // a produsului, în aceleași condiții. Un preț sub listă poate deveni prețul negociat (motivul: utilajul).
    $machines = [];
    $base = !empty($p['flex']['priceFromId']) ? $engine->product((string)$p['flex']['priceFromId']) : null;
    $mctx = array_replace($q, ['quantity' => $item['quantity'], 'packaging' => $item['packaging'] ?? $q['packaging'] ?? null, 'accessory' => $item['accessory'] ?? null]);
    foreach (machine_negotiation_list($s, $p, $base) as $m) {
        $pm = machine_on($s, $p, $m['id'], $base);
        if (!$pm) {
            continue;
        }
        $r = $engine->priceForUnit($pm, $mctx, $unit);
        $machines[] = ['id' => $m['id'], 'name' => $m['name'], 'group' => $m['group'], 'ok' => $r['ok'], 'price' => $r['ok'] ? $r['display'] : null,
            'error' => $r['ok'] ? null : $r['error']];
    }
    return ['name' => $p['name'], 'unit' => $unit, 'listPrice' => $price['display'], 'retail' => $retail, 'decimals' => $retail ? 2 : $s['config']['rounding'],
        'machines' => $machines,
        'client' => $client ? $client['name'] : null, 'floor' => $floor, 'admin' => $u['role'] === 'admin',
        'message' => $floor ? negotiation_floor_message($p['name'], $unit, $floor, $retail ? 2 : $s['config']['rounding']) : null];
}

/** Administrator: toate prețurile negociate, cu oferta, clientul, agentul și varianta politicii. */
function negotiations_report(): array
{
    $out = [];
    $rows = rows('SELECT o.id,o.number,o.created_at,o.snapshot,e.name AS edition_name,u.name AS author FROM offers o LEFT JOIN editions e ON e.id=o.edition_id LEFT JOIN users u ON u.id=o.created_by'
        . ' WHERE o.snapshot LIKE ? ORDER BY o.created_at DESC LIMIT 2000', '%"negotiated":{%');
    foreach ($rows as $r) {
        $s = decode($r['snapshot']);
        foreach ($s['lines'] as $l) {
            if (empty($l['negotiated'])) {
                continue;
            }
            $n = $l['negotiated'];
            $out[] = ['offerId' => $r['id'], 'number' => $s['number'], 'date' => $r['created_at'], 'edition' => $r['edition_name'] ?? ($s['editionName'] ?? ''),
                'agent' => $r['author'] ?? '', 'clientId' => $s['clientId'] ?? null, 'client' => $s['customer'] ?? '', 'segment' => $s['segment'], 'retail' => !empty($s['retail']),
                'key' => line_key($l), 'name' => $l['name'], 'spec' => $l['flex']['spec'] ?? trim(($l['neck'] ?? '') . (isset($l['grams']) && $l['grams'] ? ' · ' . rtrim(rtrim(number_format((float)$l['grams'], 2, ',', '.'), '0'), ',') . ' g' : '')),
                'unit' => $l['unit'], 'quantity' => $l['quantity'], 'listPrice' => $n['listPrice'], 'price' => $n['price'], 'discount' => $n['discount'], 'pct' => $n['pct'],
                'conceded' => round(($n['listPrice'] - $n['price']) * (float)$l['quantity'], 2), 'reason' => $n['reason'] ?? '', 'floor' => $n['floor']['floor'] ?? null,
                'floorFrom' => isset($n['floor']) ? ['number' => $n['floor']['number'], 'price' => $n['floor']['prevPrice'], 'list' => $n['floor']['prevList'], 'increase' => $n['floor']['increase']] : null,
                'belowFloor' => !empty($n['belowFloor']), 'byName' => $n['byName'] ?? ($r['author'] ?? '')];
        }
    }
    return ['items' => $out];
}

/**
 * Portal: produsele negociate se arată cu aceeași regulă ca la o nouă ofertă (lista de acum − reducerea negociată),
 * ca prețul din portal să nu sară peste prețul negociat, dar să includă creșterile de cheltuieli.
 */
function negotiation_continue(array $ctx, array $p, array $price, float $factor, array $s): array
{
    $n = $ctx['negotiations'][$p['id']] ?? null;
    if (!$n || !$price['ok'] || !($factor > 0)) {
        return $price;
    }
    $dec = $s['config']['rounding'];
    $net = max(ceil_to(($price['net'] / $factor - ($n['listNetBase'] - $n['netBase'])) * $factor, $dec), 1 / (10 ** $dec));
    if ($net >= $price['net']) {
        return $price;
    }
    $gross = money($net * (1 + $s['config']['vat']));
    return array_replace($price, ['net' => $net, 'gross' => $gross, 'display' => $ctx['segment'] === 'retail' ? $gross : $net, 'negotiated' => true]);
}

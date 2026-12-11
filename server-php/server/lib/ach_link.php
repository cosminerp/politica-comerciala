<?php
declare(strict_types=1);
/**
 * Legătura dintre Achiziții și politica comercială.
 * Un material / produs din Achiziții poate fi legat de un produs din politica comercială (commercialProductId).
 * Pentru produsele pe care le fabricăm de obicei, dar le cumpărăm de la alți producători când suntem la capacitate maximă,
 * lângă prețul concurentului se vede costul nostru de fabricație (calculat cu motorul platformei, pe ediția activă).
 * Politica de vânzare nu se schimbă singură: administratorul decide dacă trece produsul pe „cumpărat” și poate prelua
 * prețul concurentului ca furnizor în „Cost de achiziție” (ediția de lucru).
 */

const ACH_TO_COMMERCIAL_UNIT = ['buc' => 'buc', 'kg' => 'kg', 'set' => 'set', 'rola' => 'rolă'];

/** Ediția folosită pentru comparație: ediția activă (publicată) sau, dacă lipsește, ediția de lucru. */
function ach_commercial_engine(): ?array
{
    if (array_key_exists('ach_engine', $GLOBALS)) {
        return $GLOBALS['ach_engine'];
    }
    $id = setting('active_edition') ?: setting('working_edition_v2');
    try {
        return $GLOBALS['ach_engine'] = $id ? edition_engine($id) : null;
    } catch (Throwable) {
        return $GLOBALS['ach_engine'] = null;
    }
}

/** Produsele politicii comerciale (pentru legare): id, nume, familie, unitate, fabricat / cumpărat. */
function ach_commercial_products(string $q): array
{
    $pair = ach_commercial_engine();
    if (!$pair) {
        return [];
    }
    [, $engine] = $pair;
    $q = mb_strtolower(trim($q));
    $out = [];
    foreach ($engine->s['products'] as $p) {
        if ($q !== '' && !str_contains(mb_strtolower($p['name'] . ' ' . ($p['code'] ?? '')), $q)) {
            continue;
        }
        $cat = $engine->s['categories'][$p['family']] ?? [];
        $out[] = ['id' => $p['id'], 'name' => $p['name'], 'family' => $p['family'], 'familyName' => $cat['name'] ?? $p['family'], 'unit' => $p['unit'],
            'active' => $p['active'], 'purchased' => (($p['model'] ?? null) ?: ($cat['model'] ?? '')) === 'purchase'];
        if (count($out) >= 60) {
            break;
        }
    }
    return $out;
}

/**
 * Costul nostru pentru produsul din Achiziții legat de un produs comercial, în lei pe unitatea din Achiziții.
 * manufacturing = costul de fabricație fără profit (materie primă, producție, ambalare, indirecte);
 * factory = prețul de fabrică (cu profitul din formula de bază); purchase = costul de achiziție activ, dacă produsul e „cumpărat”.
 */
function ach_commercial_cost(array $proc): ?array
{
    static $cache = [];
    $cid = $proc['commercialProductId'] ?? null;
    if (!$cid) {
        return null;
    }
    if (array_key_exists($proc['id'], $cache)) {
        return $cache[$proc['id']];
    }
    $pair = ach_commercial_engine();
    $p = $pair ? ach_engine_product($pair[1], $cid) : null;
    // 2.20.1: produsul adăugat în ediția de lucru (încă nepublicată) se găsește tot, cu calculul din ediția de lucru.
    $wid = setting('working_edition_v2');
    if (!$p && $wid && (!$pair || ($pair[0]['id'] ?? '') !== $wid)) {
        try {
            $pair = edition_engine($wid);
            $p = ach_engine_product($pair[1], $cid);
        } catch (Throwable) {
            $p = null;
        }
    }
    if (!$p) {
        return $cache[$proc['id']] = ['ok' => false, 'error' => 'Produsul legat nu mai există în politica comercială.', 'productId' => $cid];
    }
    [$e, $engine] = $pair;
    $cat = $engine->s['categories'][$p['family']] ?? [];
    $purchased = (($p['model'] ?? null) ?: ($cat['model'] ?? '')) === 'purchase';
    $out = ['ok' => true, 'productId' => $p['id'], 'name' => $p['name'], 'family' => $cat['name'] ?? $p['family'], 'commercialUnit' => $p['unit'], 'purchased' => $purchased,
        'edition' => $e['name'], 'manufacturing' => null, 'factory' => null, 'purchase' => null, 'error' => null, 'unit' => $proc['unit']];
    $ctx = ['county' => 'vrancea', 'segment' => 'distributor', 'delivery' => 'exw', 'locality' => '', 'quantity' => max(1, (float)($proc['moq'] ?? 0) ?: 1000), 'clientRates' => []];
    if ($p['unit'] !== 'kg') {
        $ctx['quantity'] = (float)ceil($ctx['quantity']);
    }
    try {
        // Câte unități comerciale intră într-o unitate din Achiziții (aceeași convenție ca unitFactorFor).
        $target = ACH_TO_COMMERCIAL_UNIT[$proc['unit']] ?? null;
        $factor = null;
        if ($target === $p['unit']) {
            $factor = 1.0;
        } elseif ($target) {
            try {
                $factor = $engine->unitFactorFor($p, $target);
            } catch (Throwable) {
            }
        }
        $g = (float)($proc['weightG'] ?? 0);
        if (!$factor && $g > 0 && $proc['unit'] === 'kg' && $p['unit'] === 'buc') {
            $factor = 1000 / $g;
        }
        if (!$factor && $g > 0 && $proc['unit'] === 'buc' && $p['unit'] === 'kg') {
            $factor = $g / 1000;
        }
        if (!$factor) {
            throw new RuntimeException('Unitățile nu se pot converti (' . ach_unit_label($proc['unit']) . ' în Achiziții, ' . $p['unit'] . ' în politica comercială).');
        }
        $out['factor'] = $factor;
        $make = $p;
        if ($purchased) {
            $make['model'] = null;
        }
        $m = ($make['model'] ?? null) === null && ($cat['model'] ?? '') === 'purchase' ? null : $engine->price($make, $ctx, true);
        if ($m && $m['ok']) {
            $profit = (float)($m['breakdown']['Profit în formula de bază'] ?? 0);
            $out['manufacturing'] = round(($m['base'] - $profit) * $factor, 6);
            $out['factory'] = round($m['base'] * $factor, 6);
            $out['parts'] = ['material' => round($m['material'] * $factor, 6), 'processing' => round(($m['processing'] + $m['overhead']) * $factor, 6), 'packaging' => round($m['packaging'] * $factor, 6)];
        } else {
            $out['error'] = $m ? 'Costul de fabricație nu se poate calcula: ' . ($m['error'] ?? 'date incomplete') : 'Familia produsului este definită ca „cumpărată”; nu are configurație de fabricație.';
        }
        if ($purchased) {
            $c = $engine->price($p, $ctx, true);
            $out['purchase'] = $c['ok'] ? round($c['material'] * $factor, 6) : null;
        }
    } catch (Throwable $err) {
        $out['error'] = $err->getMessage();
    }
    return $cache[$proc['id']] = $out;
}

/** Comparația din fișa produsului: costul nostru vs. prețurile active ale furnizorilor (lei / unitatea din Achiziții). */
function ach_commercial_compare(array $proc, array $u): ?array
{
    $c = ach_commercial_cost($proc);
    if (!$c) {
        return null;
    }
    if (!$c['ok']) {
        return $c;
    }
    $rows = [];
    foreach (ach_all('price') as $x) {
        if ($x['productId'] !== $proc['id'] || $x['status'] !== 'activ') {
            continue;
        }
        $unit = ach_price_per_unit($x, $proc, (float)($proc['moq'] ?? 0) ?: null);
        $s = ach_get('sup', $x['supplierId']);
        if ($unit === null || !$s) {
            continue;
        }
        $ron = ach_convert($unit, $x['currency'], 'RON');
        $rows[] = ['priceId' => $x['id'], 'supplierId' => $s['id'], 'supplierName' => $s['name'], 'display' => ach_price_text($x, $proc), 'ron' => round($ron, 6),
            'vsManufacturing' => $c['manufacturing'] ? round(($ron - $c['manufacturing']) / $c['manufacturing'] * 100, 1) : null];
    }
    usort($rows, fn($a, $b) => $a['ron'] <=> $b['ron']);
    // Ce vede doar administratorul: costurile sunt confidențiale pentru restul echipei (ca în politica comercială).
    if (($u['role'] ?? '') !== 'admin') {
        // Nici „peste/sub”: din comparații repetate s-ar putea afla costul exact.
        foreach (['manufacturing', 'factory', 'parts', 'purchase', 'factor', 'error'] as $k) {
            unset($c[$k]);
        }
        foreach ($rows as &$r) {
            $r['vsManufacturing'] = null;
        }
        unset($r);
        $c['restricted'] = true;
    }
    return $c + ['prices' => $rows];
}

/** Ce vede administratorul în „Cost de achiziție”: prețurile din Achiziții pentru un produs comercial, gata de preluat. */
function ach_for_commercial(string $commercialId): array
{
    $out = [];
    foreach (ach_all('prod') as $proc) {
        if (($proc['commercialProductId'] ?? null) !== $commercialId) {
            continue;
        }
        foreach (ach_all('price') as $x) {
            if ($x['productId'] !== $proc['id'] || $x['status'] !== 'activ') {
                continue;
            }
            $s = ach_get('sup', $x['supplierId']);
            $unit = ach_price_per_unit($x, $proc, (float)($proc['moq'] ?? 0) ?: null);
            if (!$s || $unit === null) {
                continue;
            }
            // Unitatea și moneda acceptate de „Cost de achiziție” (lei / €; kg, buc, 1.000 buc, set, rolă).
            $cur = $x['currency'] === 'USD' ? 'EUR' : $x['currency'];
            $value = ach_convert($unit, $x['currency'], $cur);
            $offerUnit = match ($proc['unit']) {
                'kg' => 'kg',
                'set' => 'set',
                'rola' => 'rolă',
                'buc' => ($x['mode'] === 'kg_buc' || (float)($x['perQty'] ?? 1) >= 1000) ? '1000 buc' : 'buc',
                default => null,
            };
            if ($offerUnit === '1000 buc') {
                $value *= 1000;
            }
            $out[] = ['procurementProductId' => $proc['id'], 'procurementProduct' => $proc['name'], 'priceId' => $x['id'], 'supplierId' => $s['id'], 'supplierName' => $s['name'],
                'display' => ach_price_text($x, $proc), 'validFrom' => $x['validFrom'] ?? null, 'validTo' => $x['validTo'] ?? null, 'expired' => !empty($x['validTo']) && $x['validTo'] < ach_today(),
                'offer' => $offerUnit ? ['currency' => $cur, 'unit' => $offerUnit, 'price' => round($value, 6)] : null,
                'note' => $x['currency'] === 'USD' ? 'Convertit din USD la cursul ' . ach_fmt(ach_params()['usd']) . ' lei / ' . ach_fmt(ach_params()['eur']) . ' lei' : null];
        }
    }
    usort($out, fn($a, $b) => strcmp($a['supplierName'], $b['supplierName']));
    return ['prices' => $out];
}

/** Produsul din motor sau null (fără excepție dacă nu există). */
function ach_engine_product(Engine $engine, string $id): ?array
{
    try {
        return $engine->product($id) ?: null;
    } catch (Throwable) {
        return null;
    }
}

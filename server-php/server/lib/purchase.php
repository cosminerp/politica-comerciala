<?php
declare(strict_types=1);

// Costul de achiziție al produselor cumpărate (copia părții de calcul din purchase.js; cele două trebuie să rămână
// identice). Serverul folosește doar prețul activ al relației produs–furnizor active și îl aduce în lei pe unitatea
// de vânzare a produsului; indexarea după materia primă și aprobarea ei se fac în platformă (ediția de lucru).

const PURCHASE_UNITS = ['kg' => ['kg', 1], 'buc' => ['buc', 1], '1000 buc' => ['buc', 1000], 'set' => ['set', 1], 'rolă' => ['rolă', 1]];

/** Relația activă: furnizorul ales în produs sau prima relație activă. */
function purchase_active_offer(array $s, array $p): ?array
{
    $first = null;
    foreach ($s['purchaseOffers'] ?? [] as $o) {
        if (($o['productId'] ?? null) !== $p['id'] || ($o['active'] ?? true) === false) {
            continue;
        }
        if (($o['id'] ?? null) === ($p['purchaseOfferId'] ?? null)) {
            return $o;
        }
        $first ??= $o;
    }
    return $first;
}

/** Gramajul pe bucată: al ofertei, al geometriei flexibile sau al produsului. */
function purchase_piece_grams(array $s, array $p, ?array $o, mixed $productGrams): ?float
{
    if (is_numeric($o['grams'] ?? null) && $o['grams'] > 0) {
        return (float)$o['grams'];
    }
    $fl = flex_settings_for($s, $p);
    if ($fl) {
        try {
            $g = flex_geometry($fl, flex_require_family($fl, $p), $p['flex']);
            return $g['pieces'] && $g['netGrams'] > 0 ? (float)$g['netGrams'] : null;
        } catch (RuntimeException) {
            return null;
        }
    }
    $g = $productGrams ?? ($p['unitSpecs']['pieceGrams'] ?? null);
    return is_numeric($g) && $g > 0 ? (float)$g : null;
}

/** Kilograme într-o unitate (de achiziție sau de vânzare) a produsului. */
function purchase_kg_per(array $s, array $p, string $unit, ?array $o, mixed $productGrams): float
{
    $u = PURCHASE_UNITS[$unit] ?? null;
    if (!$u) {
        throw new RuntimeException('Unitate de achiziție necunoscută: ' . $unit . '.');
    }
    if ($u[0] === 'kg') {
        return 1.0;
    }
    $fl = flex_settings_for($s, $p);
    if ($fl && !(is_numeric($o['grams'] ?? null) && $o['grams'] > 0)) {
        $g = flex_geometry($fl, flex_require_family($fl, $p), $p['flex']);
        $k = $g['kgPer'][$u[0]] ?? null;
        if (!($k > 0)) {
            throw new RuntimeException('Produsul nu are conversia kg → ' . $u[0] . '.');
        }
        return $k * $u[1];
    }
    $grams = purchase_piece_grams($s, $p, $o, $productGrams);
    if (!($grams > 0)) {
        throw new RuntimeException('Completează gramajul pe bucată (produs sau ofertă de achiziție).');
    }
    $pieces = $u[0] === 'buc' ? 1 : ($u[0] === 'set' ? ($p['flex']['piecesPerSet'] ?? $p['unitSpecs']['piecesPerSet'] ?? null) : ($p['flex']['piecesPerRoll'] ?? $p['unitSpecs']['piecesPerRoll'] ?? null));
    if (!(is_numeric($pieces) && $pieces > 0)) {
        throw new RuntimeException('Completează bucățile dintr-un ' . $u[0] . ' (conversiile produsului).');
    }
    return $pieces * $grams / 1e3 * $u[1];
}

/** Câte unități de vânzare intră într-o unitate de achiziție. */
function purchase_units_ratio(array $s, array $p, string $unit, ?array $o, mixed $productGrams): float
{
    if ($unit === $p['unit']) {
        return 1.0;
    }
    $a = PURCHASE_UNITS[$unit] ?? null;
    $b = PURCHASE_UNITS[$p['unit']] ?? null;
    if ($a && $b && $a[0] === $b[0]) {
        return $a[1] / $b[1];
    }
    return purchase_kg_per($s, $p, $unit, $o, $productGrams) / purchase_kg_per($s, $p, $p['unit'], $o, $productGrams);
}

/** Costul de achiziție în lei pe unitatea de vânzare; null = produsul nu are ofertă (se folosește prețul vechi). */
function purchase_unit_cost(array $s, array $p, float $fx, mixed $productGrams): ?array
{
    $o = purchase_active_offer($s, $p);
    if (!$o) {
        return null;
    }
    $cur = $o['currency'] ?? 'RON';
    $unitText = ($cur === 'EUR' ? '€' : ($cur === 'USD' ? '$' : 'lei')) . ' / ' . (($o['unit'] ?? '') === '1000 buc' ? '1.000 buc' : ($o['unit'] ?? ''));
    $price = required_number($o['activePrice'] ?? null, 'prețul de achiziție activ (' . $unitText . ')', true);
    $lei = $cur === 'EUR' ? $price * required_number($fx, 'cursul EUR/RON', true) : $price * purchase_currency_rate($s, $cur);
    $product = $lei / purchase_units_ratio($s, $p, (string)$o['unit'], $o, $productGrams);
    $inbound = purchase_inbound($s, $p, $o, $productGrams);
    return ['cost' => $product + $inbound, 'product' => $product, 'inbound' => $inbound, 'offer' => $o];
}

/** 2.27.0 · Cursul monedei în lei: RON = 1, EUR = cursul euro, USD = cursul dolarului (aceeași regulă ca în purchase.js). */
function purchase_currency_rate(array $s, string $c): float
{
    if ($c === 'EUR') {
        return required_number($s['config']['fx'] ?? null, 'cursul EUR/RON', true);
    }
    if ($c === 'USD') {
        return required_number($s['config']['fxUsd'] ?? null, 'cursul USD/RON (Cheltuieli → Curs & costuri generale)', true);
    }
    return 1.0;
}

/**
 * 2.27.0 · Transportul de la furnizor, pe unitatea de vânzare: cost transport × curs ÷ (bucăți în cutie × cutii pe palet ×
 * paleți pe transport), în unitatea de bază a prețului furnizorului. Inclus / nespecificat = 0.
 */
function purchase_inbound(array $s, array $p, array $o, mixed $productGrams): float
{
    if (($o['freightMode'] ?? null) !== 'shipment') {
        return 0.0;
    }
    $lei = required_number($o['freight'] ?? null, 'costul transportului de la furnizor', true) * purchase_currency_rate($s, (string)($o['freightCurrency'] ?? 'EUR'));
    $units = required_number($o['unitsPerBox'] ?? null, 'bucățile dintr-o cutie (de la furnizor)', true)
        * required_number($o['boxesPerPallet'] ?? null, 'cutiile pe palet (de la furnizor)', true)
        * required_number($o['palletsPerShipment'] ?? null, 'paleții pe transport (de la furnizor)', true);
    $base = PURCHASE_UNITS[(string)$o['unit']][0] ?? (string)$o['unit'];
    return $lei / $units / purchase_units_ratio($s, $p, $base, $o, $productGrams);
}

/**
 * La salvarea ediției: cine, când și în ce revizie s-au făcut operațiile noi din istoricul prețurilor de achiziție.
 * Valorile deja salvate se păstrează (nu se pot rescrie din browser). Întoarce rândurile pentru jurnalul de audit.
 */
function purchase_stamp(object $state, ?array $before, array $u, string $edition): array
{
    $old = [];
    foreach ($before['purchaseOffers'] ?? [] as $o) {
        foreach ($o['history'] ?? [] as $h) {
            if (isset($h['id'])) {
                $old[$h['id']] = $h;
            }
        }
        $old['base:' . $o['id']] = $o['base'] ?? null;
        $old['accepted:' . $o['id']] = $o['accepted'] ?? null;
        $old['manual:' . $o['id']] = $o['manual'] ?? null;
    }
    $names = [];
    foreach ($state->products ?? [] as $p) {
        $names[$p->id ?? ''] = $p->name ?? '';
    }
    $now = now_iso();
    $log = [];
    $keep = fn(?array $was, object $now) => $was && ($was['at'] ?? null) === ($now->at ?? null) && ($was['price'] ?? null) == ($now->price ?? null);
    foreach ($state->purchaseOffers ?? [] as $o) {
        foreach (['base', 'accepted', 'manual'] as $k) {
            if (!isset($o->$k) || !is_object($o->$k)) {
                continue;
            }
            $was = $old[$k . ':' . $o->id] ?? null;
            $o->$k->edition = $keep($was, $o->$k) ? ($was['edition'] ?? $edition) : $edition;
        }
        foreach ($o->history ?? [] as $h) {
            if (!is_object($h)) {
                continue;
            }
            $was = $old[$h->id ?? ''] ?? null;
            if ($was) {
                foreach (['at', 'by', 'byName', 'edition'] as $f) {
                    $h->$f = $was[$f] ?? null;
                }
                continue;
            }
            [$h->at, $h->by, $h->byName, $h->edition] = [$now, $u['id'], $u['name'], $edition];
            $kind = (string)($h->kind ?? '');
            $what = ['base' => 'preț nou de la furnizor', 'accept' => 'preț calculat aprobat', 'revert' => 'revenire la calcul automat', 'manual' => 'preț manual',
                'mode' => 'mod de preț', 'rule' => 'regulă de indexare', 'setting' => 'setare', 'supplier' => 'furnizor'][$kind] ?? $kind;
            $val = fn($v) => $v === null ? '—' : number_format((float)$v, 4, ',', '.');
            $detail = ($names[$o->productId ?? ''] ?? '') . ' · ' . $what;
            if (in_array($kind, ['base', 'accept', 'revert', 'manual'], true)) {
                $detail .= ' · activ ' . $val($h->active ?? null) . ' ' . match($o->currency ?? '') { 'EUR' => '€', 'USD' => '$', default => 'lei' } . '/' . (($o->unit ?? '') === '1000 buc' ? '1.000 buc' : ($o->unit ?? ''))
                    . (($h->computed ?? null) !== null ? ' · calculat ' . $val($h->computed) : '')
                    . (!empty($h->note) ? ' · ' . mb_substr((string)$h->note, 0, 200) : '');
            }
            $log[] = $detail;
        }
    }
    return $log;
}

/** Revizia în care s-au salvat operațiile noi (numele final al ediției, cunoscut după detectarea schimbărilor). */
function purchase_set_edition(object $state, string $edition): void
{
    foreach ($state->purchaseOffers ?? [] as $o) {
        foreach (['base', 'accepted', 'manual'] as $k) {
            if (isset($o->$k) && is_object($o->$k) && ($o->$k->edition ?? null) === '') {
                $o->$k->edition = $edition;
            }
        }
        foreach ($o->history ?? [] as $h) {
            if (is_object($h) && ($h->edition ?? null) === '') {
                $h->edition = $edition;
            }
        }
    }
}

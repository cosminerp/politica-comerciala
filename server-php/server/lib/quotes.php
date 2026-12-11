<?php
declare(strict_types=1);
/**
 * Liste de prețuri și oferte: instantaneul salvat (prețurile de la emitere), condițiile comerciale,
 * documentul HTML, emiterea individuală și în lot, reofertarea.
 */

const SEGMENT_NAMES = ['representative' => 'Reprezentant', 'distributor' => 'Distribuitor', 'large' => 'Producător mare', 'medium' => 'Producător mediu', 'small' => 'Producător mic', 'retail' => 'Persoană fizică'];

function compare_old(array $row, float $newNet, float $fx): array
{
    $bad = fn($m) => ['oldNet' => null, 'difference' => null, 'percent' => null, 'issue' => $m];
    if (($row['oldPrice'] ?? null) === null) {
        return $bad('Preț vechi necompletat.');
    }
    if (empty($row['oldCurrency']) || empty($row['oldUnit']) || empty($row['oldVatMode'])) {
        return $bad('Clarifică moneda, unitatea și TVA-ul prețului vechi.');
    }
    if ($row['oldVatMode'] === 'gross' && ($row['oldVatRate'] ?? null) === null) {
        return $bad('Completează cota TVA a prețului vechi.');
    }
    $factor = $row['oldUnit'] === $row['unit'] ? 1 : ($row['sourceUnitsPerOfferUnit'] ?? null);
    if ($factor === null) {
        return $bad('Completează conversia produsului furnizorului actual.');
    }
    $old = $row['oldPrice'] * ($row['oldCurrency'] === 'EUR' ? $fx : 1) * $factor / ($row['oldVatMode'] === 'gross' ? 1 + $row['oldVatRate'] : 1);
    $diff = $newNet - $old;
    return ['oldNet' => $old, 'difference' => $diff, 'percent' => $old ? $diff / $old : null, 'issue' => null];
}

function price_list_label(string $text): string
{
    return preg_replace('/(\d)\s+(mm|L)\b/u', '$1$2', preg_replace_callback('/(\d+(?:[.,]\d+)?)\s*ml\b/u', function ($m) {
        $n = (float)str_replace(',', '.', $m[1]);
        return $n >= 1000 ? rtrim(rtrim(number_format($n / 1000, 3, ',', '.'), '0'), ',') . 'L' : $m[1] . 'ml';
    }, $text));
}

function price_list_product_name(array $p): string
{
    $name = price_list_label($p['name']);
    return in_array($p['family'], ['pet', 'jars'], true) ? preg_replace('/\s*[·–-]\s*\d+(?:[.,]\d+)?\s*g\s*$/iu', '', $name) : $name;
}

function quote_snapshot(Engine $engine, array $q, string $editionName, string $number, string $date, bool $preview = false, ?array $u = null): array
{
    $s = $engine->s;
    $county = $engine->county($q['county']);
    if (!$county) {
        fail('Județ necunoscut.');
    }
    // Flexibile (Pallex): în listele generale transportul se calculează pe palet plin; în oferte, pe paleții cantității.
    $q['fullPallet'] = ($q['offerKind'] ?? 'custom') === 'general';
    unique_rows($q['items'], 'produsele ofertei');
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/D', $q['validUntil']) || gmdate('Y-m-d', strtotime($q['validUntil'])) !== $q['validUntil'] || $q['validUntil'] < substr($date, 0, 10)) {
        fail('Valabilitatea ofertei este invalidă.');
    }
    $client = null;
    if (!empty($q['clientId'])) {
        $client = client_get($q['clientId']);
        if (!$client) {
            fail('Clientul ofertei nu mai există.');
        }
        $q['customer'] = $client['name'];
        $q['clientRates'] = client_rates($q['clientId']);
    }
    $local = !empty($q['locality']) ? $engine->locality($q['locality']) : null;
    if ($local && $local['countyId'] !== $q['county']) {
        $local = null;
    }
    $q['deliveryCity'] = $q['deliveryCity'] ?? $local['name'] ?? '';
    $q['locality'] = '';
    $retail = $q['segment'] === 'retail';
    $vat = $s['config']['vat'];
    $lines = [];
    foreach ($q['items'] as $i) {
        $key = $i['id'];
        if (!empty($i['config']) || !empty($i['productId'])) {
            $p = quote_configured_product($engine, $i);
            $key = $p['id'];
        } else {
            $p = $engine->product($i['id']);
            if (!$p || !$p['active']) {
                fail('Un produs nu este activ pentru ofertare.');
            }
        }
        $unit = $i['unit'] ?? $p['unit'];
        try {
            $conversion = $engine->baseQuantityFor($p, $i['quantity'], $unit);
        } catch (RuntimeException $e) {
            fail($p['name'] . ': ' . $e->getMessage());
        }
        $price = $engine->priceForUnit($p, array_replace($q, ['quantity' => $i['quantity'], 'packaging' => $i['packaging'] ?? $q['packaging'] ?? null, 'accessory' => $i['accessory'] ?? null]), $unit);
        if (!$price['ok']) {
            fail($p['name'] . ': ' . $price['error']);
        }
        // Preț negociat (sub politică): verificat aici, la previzualizare și la emitere, cu aceleași reguli.
        $negotiated = null;
        if (!empty($i['negotiated'])) {
            $neg = negotiated_line($u, $q, $client, (string)$key, $p, $unit, (float)$conversion['factor'], $price, $i['negotiated'], $s);
            if ($neg) {
                [$nNet, $nGross, $nDisplay, $negotiated] = $neg;
                $price = array_replace($price, ['net' => $nNet, 'gross' => $nGross, 'display' => $nDisplay]);
            }
        }
        $totalGross = $retail ? money($price['gross'] * $i['quantity']) : money(money($price['net'] * $i['quantity']) * (1 + $vat));
        $totalNet = $retail ? money($totalGross / (1 + $vat)) : money($price['net'] * $i['quantity']);
        $inc = inclusions($p, $retail);
        // 2.16.0: închiderea din Injecție inclusă la persoane fizice (capacul implicit sau cea aleasă) apare cu numele ei.
        $acc = !empty($price['accessory']) ? $engine->product($price['accessory']) : null;
        if ($acc) {
            $inc['text'] = 'Inclus: ' . price_list_product_name($acc) . ($inc['handle'] ? ' · mâner inclus' : '');
        }
        $line = ['id' => $p['id'], 'name' => price_list_product_name($p), 'family' => $p['family'], 'unit' => $unit, 'baseUnit' => $p['unit'], 'baseQuantity' => $conversion['quantity'],
            'unitFactor' => $conversion['factor'], 'neck' => price_list_label($p['neck']), 'grams' => $engine->netGrams($p), 'packUnits' => $price['packing']['units'] ?? $p['packUnits'] ?? null,
            'packaging' => $price['packing']['mode'] ?? null, 'packagingLabel' => $price['packing']['label'] ?? null, 'capIncluded' => $inc['cap'], 'handleIncluded' => $inc['handle'],
            'inclusions' => $inc['text'], 'quantity' => $i['quantity'], 'unitPrice' => $price['display'], 'totalNet' => $totalNet, 'totalGross' => $totalGross, 'totalVat' => money($totalGross - $totalNet),
            'key' => $key, 'kind' => !empty($i['productId']) ? 'recipe' : (!empty($i['config']) ? 'config' : 'catalog'), 'tierSegment' => $price['segment'] ?? $q['segment']];
        if (!empty($i['accessory']) && $acc) {
            $line['accessory'] = $acc['id'];
        }
        if (!empty($i['productId'])) {
            $line['productId'] = $i['productId'];
            $line['recipeId'] = $i['recipeId'];
        }
        if (!empty($i['clientProductId'])) {
            $line['clientProductId'] = $i['clientProductId'];
        }
        if ($negotiated) {
            $line['negotiated'] = $negotiated;
        }
        $flex = quote_flex_line($engine, $p, $unit, (float)$i['quantity'], $price);
        if ($flex) {
            $line = array_replace($line, $flex, ['grams' => $flex['flex']['netGrams'], 'neck' => '']);
        }
        if (isset($i['source'])) {
            $src = $i['source'];
            $comparison = $src['offerUnit'] === $unit
                ? compare_old(['unit' => $unit, 'oldPrice' => $src['price'], 'oldCurrency' => $src['currency'], 'oldUnit' => $src['unit'], 'oldVatMode' => $src['vatMode'], 'oldVatRate' => $src['vatRate'], 'sourceUnitsPerOfferUnit' => $src['unitsPerOfferUnit']], $price['net'], $s['config']['fx'])
                : ['oldNet' => null, 'difference' => null, 'percent' => null, 'issue' => 'Unitatea ofertei s-a schimbat. Reconfirmă conversia sursei.'];
            $line['comparison'] = array_merge(['source' => $src], $comparison, ['fx' => $s['config']['fx'], 'newNet' => $price['net']]);
        }
        // La flexibile prețul depinde de cantitate (pregătirea comenzii, încadrarea după kg): se arată referința.
        $quantitySensitive = $q['delivery'] === 'pallex' || $flex !== null;
        if (!(!empty($p['markupOverridesQuantity']) && isset($p['markup'][$q['segment']]))) {
            foreach ($s['quantityPolicies'] ?? [] as $r) {
                if ($r['active'] && $r['family'] === $p['family'] && $r['unit'] === $p['unit'] && (empty($r['countyId']) || $r['countyId'] === $q['county'])
                    && $conversion['quantity'] >= $r['minQuantity'] && ($r['maxQuantity'] === null || $conversion['quantity'] < $r['maxQuantity']) && isset($r['rates'][$q['segment']])) {
                    $quantitySensitive = true;
                }
            }
        }
        if ($quantitySensitive) {
            $line['referenceQuantity'] = $i['quantity'];
        }
        $lines[] = $line;
    }
    $out = ['offerKind' => $q['offerKind'] ?? 'custom', 'documentVersion' => 8, 'clientId' => $client['id'] ?? null,
        'client' => $client ? array_intersect_key($client, array_flip(['name', 'cui', 'county', 'city', 'address', 'contactName', 'email', 'phone'])) : null,
        'rootId' => $q['rootId'] ?? null, 'revision' => $q['revision'] ?? 1, 'previousOfferNumber' => $q['previousOfferNumber'] ?? null, 'previousEditionName' => $q['previousEditionName'] ?? null,
        'priceDecimals' => $s['config']['rounding'], 'historicalEdition' => $q['historicalEdition'] ?? false, 'number' => $number, 'title' => $q['title'], 'customer' => $q['customer'],
        'customerContact' => $q['customerContact'] ?? '', 'deliveryCity' => $q['delivery'] === 'exw' ? '' : trim($q['deliveryCity'] ?? $local['name'] ?? ''),
        'deliveryAddress' => $q['delivery'] === 'exw' ? '' : trim($q['deliveryAddress'] ?? ''), 'paymentTerms' => $q['paymentTerms'] ?? '', 'deliveryTime' => $q['deliveryTime'] ?? '',
        'orderConditions' => $q['orderConditions'] ?? '', 'locality' => $q['locality'] ?? '', 'localityName' => '', 'countyName' => $county['name'], 'county' => $q['county'],
        'segmentName' => SEGMENT_NAMES[$q['segment']], 'segment' => $q['segment'], 'delivery' => $q['delivery'],
        'deliveryName' => ['exw' => 'Ridicare de la fabrică (EXW)', 'truck' => 'Camion · transport inclus', 'tir' => 'TIR · transport inclus', 'pallex' => 'Pallex · transport inclus'][$q['delivery']],
        'date' => $date, 'validUntil' => $q['validUntil'], 'notes' => $q['notes'], 'editionName' => $editionName, 'editionId' => $q['editionId'], 'retail' => $retail, 'vat' => $vat,
        'preview' => $preview, 'lines' => $lines, 'negotiatedLines' => count(array_filter($lines, fn($l) => !empty($l['negotiated'])))];
    foreach (['totalNet', 'totalVat', 'totalGross'] as $k) {
        $out[$k] = money(array_sum(array_column($lines, $k)));
    }
    return $out;
}

/** Reper flexibil configurat la ofertare: aceleași reguli ca produsele din catalog, cheie stabilă pentru istoric. */
function quote_configured_product(Engine $engine, array $i): array
{
    $fs = $engine->s['flexSettings'] ?? null;
    if (!$fs || ($fs['version'] ?? null) !== 1) {
        fail('Calculul pe kilogram pentru ambalaje flexibile nu este activat în ediție.');
    }
    // Produs din catalog pe altă rețetă: cheia poziției ține și produsul, și rețeta.
    if (!empty($i['productId'])) {
        $base = $engine->product($i['productId']);
        if (!$base || !$base['active'] || !flex_settings_for($engine->s, $base)) {
            fail('Un produs nu este activ pentru ofertare.');
        }
        if (empty($i['recipeId'])) {
            fail($base['name'] . ': alege rețeta.');
        }
        try {
            return flex_recipe_product($fs, $base, $i['recipeId'], 'rcp:' . $base['id'] . ':' . $i['recipeId']);
        } catch (RuntimeException $e) {
            fail($base['name'] . ': ' . $e->getMessage());
        }
    }
    try {
        $cfg = flex_apply_recipe($fs, flex_clean_config($i['config']));
    } catch (RuntimeException $e) {
        fail(trim((string)($i['name'] ?? 'Reper')) . ': ' . $e->getMessage());
    }
    $fam = flex_family($fs, $cfg['familyId']);
    if (!$fam || ($fam['active'] ?? true) === false) {
        fail('Familia flexibilă a reperului nu este activă.');
    }
    $key = !empty($i['clientProductId']) ? $i['clientProductId'] : 'cfg:' . substr(sha1(jencode($cfg)), 0, 16);
    $name = trim((string)($i['name'] ?? '')) ?: $fam['name'];
    return flex_configured_product($cfg, $name, $key);
}

/** Datele de flexibile ale unei poziții: configurație, gramaj, kg, minim (verificat aici, înainte de emitere). */
function quote_flex_line(Engine $engine, array $p, string $unit, float $quantity, array $price): ?array
{
    $fs = flex_settings_for($engine->s, $p);
    if (!$fs) {
        return null;
    }
    $fam = flex_require_family($fs, $p);
    $geo = flex_geometry($fs, $fam, flex_effective_config($engine->s, $p));
    $min = flex_minimum($fam, $p);
    $check = flex_minimum_check($geo, $min, $unit, $quantity);
    $f2 = fn($v, $d = 0) => number_format((float)$v, $d, ',', '.');
    if (!$check['ok']) {
        fail($p['name'] . ': ' . $check['text'] . ' Cantitatea ofertată: ' . $f2($quantity, $unit === 'kg' ? 2 : 0) . ' ' . $unit
            . ' (≈ ' . $f2($check['kg'], 1) . ' kg' . ($check['pieces'] !== null ? ' / ' . $f2(floor($check['pieces'] + 1e-6)) . ' buc' : '') . ').');
    }
    $kgPerUnit = (float)$geo['kgPer'][$unit];
    return ['kgPerUnit' => $kgPerUnit, 'kg' => $check['kg'], 'pieces' => $check['pieces'] !== null ? floor($check['pieces'] + 1e-6) : null,
        'pricePerKg' => $price['net'] / $kgPerUnit,
        'minimum' => $min ? array_replace($min, ['text' => $check['text'], 'minInUnit' => $check['minInUnit']]) : null,
        'flex' => ['familyId' => $fam['id'], 'familyName' => $fam['name'], 'config' => flex_clean_config($p['flex']), 'spec' => flex_spec_text($fs, $fam, flex_effective_config($engine->s, $p), $geo),
            'netGrams' => $geo['netGrams'], 'setGrams' => $geo['setGrams'] ?? null, 'rollKg' => $geo['rollKg'] ?? null, 'piecesPerSet' => $p['flex']['piecesPerSet'] ?? null,
            'piecesPerRoll' => $p['flex']['piecesPerRoll'] ?? null, 'printed' => !empty($p['flex']['printed']), 'madeToOrder' => ($p['flex']['madeToOrder'] ?? true) !== false]];
}

function delivery_place(array $o): string
{
    return $o['delivery'] === 'exw' ? 'ELECTRIC SRL · B-dul București nr. 16A, Focșani' : implode(', ', array_filter([$o['deliveryAddress'] ?? '', $o['deliveryCity'] ?? '', $o['countyName'] ?? '']));
}

function commercial_conditions(array $o): array
{
    $v5 = ($o['documentVersion'] ?? 0) >= 5;
    // Din documentVersion 7 documentul nu mai afișează valabilitatea și paragraful „Comenzi” (valabilitatea rămâne internă).
    $v7 = ($o['documentVersion'] ?? 0) >= 7;
    $a = [
        'Prețuri' => $o['retail'] ? 'Exprimate în lei; TVA inclus.' : ($v5 ? 'Prețuri unitare în lei, fără TVA.' : 'Exprimate în lei, fără TVA; TVA este evidențiat separat.'),
        'Transport' => $o['delivery'] === 'exw' ? 'Neinclus. Ridicare de la fabrica ELECTRIC SRL din Focșani.' : 'Inclus în prețurile ofertate până la ' . delivery_place($o) . '.',
    ];
    // Din documentVersion 8: ambalajele flexibile se livrează pe paleți, prin Pallex.
    if (($o['documentVersion'] ?? 0) >= 8 && $o['delivery'] !== 'exw' && array_filter($o['lines'] ?? [], fn($l) => ($l['family'] ?? '') === 'film')) {
        $a['Transport'] .= ' Ambalajele flexibile se livrează pe paleți, prin Pallex' . (($o['offerKind'] ?? '') === 'general' ? '; transportul inclus este calculat pe palet complet.' : '.');
    }
    if (!$v7) {
        $a['Valabilitate'] = 'Până la ' . ($v5 ? date('d.m.Y', strtotime($o['validUntil'])) : $o['validUntil']) . '.';
    }
    if (($o['offerKind'] ?? '') === 'general' && $o['delivery'] !== 'exw' && empty($o['deliveryAddress'])) {
        $a['Zona de livrare'] = 'Listă generală pentru ' . ($o['localityName'] ?? '') . ' ' . $o['countyName'] . '. Adresa exactă se confirmă la comandă; schimbarea zonei necesită recalcularea transportului.';
    }
    if ($v5 && !$v7) {
        $a['Comenzi'] = 'Comenzile se transmit separat, în perioada de valabilitate. Pentru tarifele dependente de cantitate, referința de calcul este indicată lângă produs și se reconfirmă la comandă.';
    }
    foreach (['paymentTerms' => 'Plată', 'deliveryTime' => 'Termen de livrare', 'orderConditions' => 'Comandă', 'notes' => 'Observații'] as $k => $label) {
        if (!empty($o[$k])) {
            $a[$label] = $o[$k];
        }
    }
    return $a;
}

function h(mixed $s): string
{
    return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/** Data documentului în ora României (zi.lună.an). */
function offer_local_date(array $o, string $format = 'd.m.Y'): string
{
    return (new DateTimeImmutable($o['date'] ?? 'now'))->setTimezone(new DateTimeZone('Europe/Bucharest'))->format($format);
}

/** Rândul de sub client: număr (sau previzualizare), apoi data ofertei; documentele vechi păstrează valabilitatea. */
function offer_doc_meta(array $o, bool $pdfDates = false): string
{
    $head = !empty($o['preview']) ? 'PREVIZUALIZARE' : $o['number'];
    if (($o['documentVersion'] ?? 0) >= 7) {
        return $head . ' · ' . offer_local_date($o) . (!empty($o['revision']) && $o['revision'] > 1 ? ' · Revizia ' . $o['revision'] : '');
    }
    return ($pdfDates ? $head . ' · Valabilă până la ' . date('d.m.Y', strtotime($o['validUntil'])) . (!empty($o['revision']) && $o['revision'] > 1 ? ' · Revizia ' . $o['revision'] : '')
        : (empty($o['preview']) ? $o['number'] . ' · ' : '') . 'Valabilă până la ' . $o['validUntil']);
}

const FILE_FAMILY_NAMES = ['pet' => 'Flacoane PET', 'jars' => 'Borcane PET', 'closures' => 'Capace manere', 'dosing' => 'Pompite triggere', 'hdpe' => 'Flacoane PE-PP', 'film' => 'Flexibile'];
const FILE_DELIVERY_NAMES = ['exw' => 'EXW', 'truck' => 'Camion', 'tir' => 'TIR', 'pallex' => 'Pallex'];

/** Bucată de nume de fișier: fără diacritice, doar litere, cifre și cratimă. */
function file_part(string $s, int $max = 60): string
{
    $s = strtr($s, ['ă' => 'a', 'â' => 'a', 'î' => 'i', 'ș' => 's', 'ş' => 's', 'ț' => 't', 'ţ' => 't', 'Ă' => 'A', 'Â' => 'A', 'Î' => 'I', 'Ș' => 'S', 'Ş' => 'S', 'Ț' => 'T', 'Ţ' => 'T']);
    $s = trim(preg_replace('/[^A-Za-z0-9]+/', '-', $s), '-');
    return rtrim(substr($s, 0, $max), '-');
}

/**
 * Numele fișierului ofertei, din criteriile de selecție: client (sau „Lista-preturi”), categoria, familiile,
 * județul, transportul, data ofertei și revizia politicii comerciale (+ revizia ofertei, de la a doua).
 * Exemplu: Agro-Pack-SRL_Producator-mare_Flexibile_Buzau_EXW_2026-10-07_Politica-comerciala-Revizia-1.pdf
 */
function offer_file_name(array $o, string $ext = 'pdf'): string
{
    $fams = [];
    foreach ($o['lines'] ?? [] as $l) {
        $fams[$l['family'] ?? ''] = true;
    }
    $fams = array_values(array_filter(array_keys(FILE_FAMILY_NAMES), fn($f) => isset($fams[$f])));
    $parts = [
        file_part(trim((string)($o['customer'] ?? '')) !== '' ? $o['customer'] : 'Lista preturi', 50),
        file_part(SEGMENT_NAMES[$o['segment'] ?? ''] ?? ''),
        file_part(implode(' ', array_map(fn($f) => FILE_FAMILY_NAMES[$f], $fams)), 70),
        file_part(trim(($o['localityName'] ?? '') . ' ' . ($o['countyName'] ?? '')), 40),
        FILE_DELIVERY_NAMES[$o['delivery'] ?? ''] ?? '',
        offer_local_date($o, 'Y-m-d'),
        file_part((string)($o['editionName'] ?? ''), 70),
        !empty($o['revision']) && $o['revision'] > 1 ? 'Rev' . (int)$o['revision'] : '',
    ];
    return implode('_', array_filter($parts, fn($p) => $p !== '')) . '.' . $ext;
}

function price_list_html(array $o): string
{
    $f = fn($v, $d = 2) => number_format((float)$v, $d, ',', '.');
    $logo = base64_encode((string)file_get_contents(resource_path('logo-electric.png')));
    $html = '<!doctype html><html lang="ro"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' . h($o['title']) . '</title><style>body{font:13px Arial;color:#172230;max-width:1000px;margin:24px auto;padding:0 20px}header{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #e6332a;padding-bottom:10px}header img{width:150px}header div{background:#142232;color:white;padding:10px 18px;border-left:4px solid #e6332a;font-size:12px}h1{font-size:22px;margin:15px 0 6px}p{margin:5px 0 12px}table{width:100%;border-collapse:collapse;margin:14px 0}th{background:#142232;color:white;text-align:left}td,th{padding:8px;border-bottom:1px solid #dde4eb}tr:nth-child(even){background:#f5f8fa}small{color:#566879;display:block;margin-top:3px}.price{text-align:right;white-space:nowrap;background:#eef8f2}.price b{color:#155842;font-size:15px}.condition{font-size:12px;line-height:1.5;margin:4px 0}footer{border-top:1px solid #ddd;margin-top:18px;padding-top:8px;color:#566879;font-size:11px}@media print{body{margin:0}tr{break-inside:avoid}}</style><header><img src="data:image/png;base64,' . $logo . '" alt="ELECTRIC SRL"><div><b>ELECTRIC SRL · AMBALAJE</b><br>Focșani · B-dul București nr. 16A<br>office@electricsrl.ro · +40 237 22 10 82</div></header><h1>' . h($o['title']) . '</h1><b>' . h(implode(' · ', array_filter([$o['customer'], $o['countyName']]))) . '</b><p>' . h(offer_doc_meta($o)) . '</p><table><thead><tr><th>Produs / specificații</th><th>Ambalare</th><th>Preț unitar · ' . ($o['retail'] ? 'TVA inclus' : 'fără TVA') . '</th></tr></thead><tbody>';
    foreach ($o['lines'] as $l) {
        $details = isset($l['flex']) ? $l['flex']['spec'] : implode(' · ', array_filter([$l['neck'] ?? '', isset($l['grams']) ? $f($l['grams'], 2) . ' g' : '', $l['inclusions'] ?? '']));
        $html .= '<tr><td><b>' . h($l['name']) . '</b><small>' . h($details) . '</small>' . (!empty($l['minimum']['text']) ? '<small><b>' . h($l['minimum']['text']) . '</b></small>' : '') . (isset($l['referenceQuantity']) ? '<small>Referință tarifară: ' . $f($l['referenceQuantity'], $l['unit'] === 'kg' ? 3 : 0) . ' ' . h($l['unit']) . ' / comandă</small>' : '') . '</td><td>' . h($l['packagingLabel'] ?? 'Conform specificației') . '</td><td class="price"><b>' . $f($l['unitPrice'], $o['retail'] ? 2 : ($o['priceDecimals'] ?? 4)) . '</b> lei/' . h($l['unit']);
        $html .= '</td></tr>';
    }
    $html .= '</tbody></table><b>CONDIȚII COMERCIALE</b>';
    foreach (commercial_conditions($o) as $label => $value) {
        $html .= '<div class="condition"><b>' . h($label) . ':</b> ' . h($value) . '</div>';
    }
    return $html . '<footer>ELECTRIC SRL · Fabricat în România · www.electricsrl.ro</footer></html>';
}

function offer_html(array $o): string
{
    if (($o['documentVersion'] ?? 0) >= 5) {
        return price_list_html($o);
    }
    $f = fn($v, $d = 2) => number_format((float)$v, $d, ',', '.');
    $html = '<!doctype html><html lang="ro"><meta charset="utf-8"><title>' . h($o['number']) . '</title><style>body{font:14px Arial;color:#172230;margin:30px}header{border-bottom:3px solid #e6332a;padding:15px 0}table{width:100%;border-collapse:collapse}th{background:#172230;color:#fff}td,th{padding:9px;border-bottom:1px solid #ddd;text-align:left}small{color:#596575}.num{text-align:right}h1{font-size:22px}p{white-space:pre-wrap}tr{break-inside:avoid}</style><header><b style="color:#e6332a;font-size:30px">ELECTRIC</b> · ELECTRIC SRL · Focșani · www.electricsrl.ro</header><h1>' . h($o['title']) . '</h1><p>' . h($o['number'] . ' · ' . ($o['customer'] ?: 'Listă de prețuri')) . '<br>' . h(delivery_place($o)) . '</p>';
    if (!empty($o['preview'])) {
        $html .= '<p>PREVIZUALIZARE · OFERTĂ NEEMISĂ</p>';
    }
    $html .= '<table><thead><tr><th>Produs</th><th>UM</th><th>Cantitate</th><th>Preț / UM ' . ($o['retail'] ? 'cu TVA' : 'fără TVA') . '</th><th>Valoare</th></tr></thead><tbody>';
    foreach ($o['lines'] as $l) {
        $html .= '<tr><td>' . h($l['name']) . '<br><small>' . h($l['neck'] . ' · ' . ($l['grams'] ?? '') . ' g · ' . ($l['packagingLabel'] ?? '')) . '<br>' . h($l['inclusions'] ?? ($l['family'] === 'jars' ? 'Capac inclus' : '')) . '</small></td><td>' . h($l['unit']) . '</td><td>' . $f($l['quantity'], $l['unit'] === 'kg' ? 3 : 0) . '</td><td>' . $f($l['unitPrice'], $o['retail'] ? 2 : ($o['priceDecimals'] ?? 4)) . ' lei</td><td>' . $f($o['retail'] ? $l['totalGross'] : $l['totalNet']) . ' lei</td></tr>';
    }
    $html .= '</tbody></table><p>Total fără TVA: ' . $f($o['totalNet']) . ' lei<br>TVA: ' . $f($o['totalVat']) . ' lei<br><b>Total cu TVA: ' . $f($o['totalGross']) . ' lei</b></p><h2>Condiții comerciale</h2>';
    foreach (commercial_conditions($o) as $k => $v) {
        $html .= '<p><b>' . h($k) . ':</b> ' . h($v) . '</p>';
    }
    return $html . '</html>';
}

function accessible_offer(string $id, array $u): array
{
    $o = first('SELECT * FROM offers WHERE id=?', $id);
    if (!$o) {
        fail('Oferta nu există.', 404);
    }
    // Ofertele clienților din fișe sunt comune echipei: oricine continuă (revizuiește) oferta unui client.
    if ($u['role'] !== 'admin' && $o['created_by'] !== $u['id'] && !str_contains((string)$o['snapshot'], '"clientId":"')) {
        fail('Acces interzis.', 403);
    }
    return $o;
}

/** Cea mai nouă ofertă emisă pentru un client (orice agent), cu autorul. */
function client_latest_offer(array $c): ?array
{
    $rows = client_offer_rows($c, ['role' => 'admin', 'id' => '']);
    if (!$rows) {
        return null;
    }
    $last = end($rows);
    // Listele emise împreună (lot pe mai multe categorii): dosarul continuă cu lista categoriei clientului.
    if ($last['segment'] !== $c['segment']) {
        foreach (array_reverse($rows) as $r) {
            if ($r['segment'] === $c['segment'] && strtotime($last['created_at']) - strtotime($r['created_at']) <= 60) {
                return $r;
            }
        }
    }
    return $last;
}

/**
 * Un singur dosar de oferte pe client: dacă clientul are deja o ofertă, o ofertă nouă pentru el se emite doar
 * ca revizie a celei mai noi (oricare agent a emis-o). Așa nu apar oferte paralele și nimeni nu „uită” istoricul.
 */
function client_chain_check(array $q): void
{
    $day = fn($d) => (new DateTimeImmutable($d))->setTimezone(new DateTimeZone('Europe/Bucharest'))->format('d.m.Y');
    if (empty($q['clientId'])) {
        // Client scris de mână: dacă e de fapt un client din fișe, se alege fișa (altfel regula s-ar ocoli).
        $name = fold_text((string)($q['customer'] ?? ''));
        if ($name !== '') {
            foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'client:%'") as $r) {
                $c = decode($r['value']);
                if (fold_text($c['name']) === $name) {
                    fail('„' . $c['name'] . '” este în Clienți: alegeți-l din listă. Ofertele lui continuă dosarul existent.');
                }
            }
        }
        return;
    }
    $c = client_get($q['clientId']);
    if (!$c) {
        return;
    }
    $latest = client_latest_offer($c);
    $parent = !empty($q['parentId']) ? first('SELECT id,snapshot,customer FROM offers WHERE id=?', $q['parentId']) : null;
    if ($parent) {
        $ps = decode($parent['snapshot']);
        $same = ($ps['clientId'] ?? null) === $c['id'] || (($ps['clientId'] ?? null) === null && fold_text($parent['customer']) === fold_text($c['name']));
        if (!$same) {
            fail('Revizia trebuie să fie pentru același client. Alegeți din nou clientul: oferta lui pornește din dosarul lui.');
        }
    }
    if (!$latest) {
        return;
    }
    $who = $latest['snapshot']['number'] . ' (' . $day($latest['created_at']) . ', ' . ($latest['author'] ?? '') . ')';
    if (!$parent) {
        fail('Clientul ' . $c['name'] . ' are deja oferta ' . $who . '. O ofertă nouă pentru el se face doar ca revizie a ultimei oferte: alegeți din nou clientul și adăugați produsele noi.', 409);
    }
    if ($parent['id'] !== $latest['id']) {
        fail('Între timp a fost emisă o ofertă mai nouă pentru ' . $c['name'] . ': ' . $who . '. Alegeți din nou clientul: revizia pornește de la ea.', 409);
    }
}

function check_offer_edition(array $e, array $q, array $u, bool $issue): void
{
    if (($issue || $u['role'] !== 'admin') && $e['status'] !== 'published') {
        fail('Activează ediția înainte de ofertare.', 409);
    }
    if ($e['status'] === 'published' && $e['id'] !== setting('active_edition') && empty($q['historicalEdition'])) {
        fail('Ediția activă s-a schimbat. Selectează explicit ediția anterioară sau reîncarcă prețurile.', 409);
    }
}

/** Reofertare: prețurile anterioare vin din oferta originală salvată, care rămâne neschimbată. */
function reoffer_sources(array $q, array $u): array
{
    if (empty($q['parentId'])) {
        return $q;
    }
    $parent = accessible_offer($q['parentId'], $u);
    $old = decode($parent['snapshot']);
    $lines = array_column($old['lines'], null, 'id');
    foreach ($q['items'] as &$item) {
        unset($item['source']);
        $l = $lines[$item['id']] ?? null;
        if ($l) {
            $item['source'] = ['name' => $old['number'] . ' · ' . $old['editionName'], 'price' => $l['unitPrice'], 'currency' => 'RON', 'unit' => $l['unit'], 'vatMode' => $old['retail'] ? 'gross' : 'net',
                'vatRate' => $old['vat'], 'unitsPerOfferUnit' => 1, 'offerUnit' => $l['unit']];
        }
    }
    unset($item);
    $q['previousOfferNumber'] = $old['number'];
    $q['previousEditionName'] = $old['editionName'];
    $q['rootId'] = $old['rootId'] ?? $parent['parent_id'] ?? $parent['id'];
    $q['revision'] = ($old['revision'] ?? 1) + 1;
    if (empty($q['clientId']) && !empty($old['clientId'])) {
        $q['clientId'] = $old['clientId'];
    }
    return $q;
}

/** Calea individuală și lotul folosesc aceleași verificări și aceeași inserare. */
function batch_quote_requests(array $body): array
{
    $requests = $body['requests'] ?? null;
    if (!is_array($requests) || !array_is_list($requests) || count($requests) < 1 || count($requests) > 6) {
        fail('Selectează între una și șase categorii de clienți.');
    }
    $out = [];
    $segments = [];
    $keys = [];
    $first = null;
    foreach ($requests as $raw) {
        $q = checked('quoteSchema', $raw);
        if ($q['offerKind'] !== 'general') {
            fail('Generarea în lot este disponibilă pentru liste generale.');
        }
        if (count($requests) > 1 && array_filter($q['items'], fn($i) => !empty($i['negotiated']))) {
            fail('Prețurile negociate se pun pe o listă cu o singură categorie de client.');
        }
        if (isset($segments[$q['segment']]) || isset($keys[$q['requestKey']])) {
            fail('Categorii sau cereri duplicate.');
        }
        $segments[$q['segment']] = true;
        $keys[$q['requestKey']] = true;
        $signature = [$q['editionId'], $q['county'], $q['delivery'], $q['validUntil'], $q['items'], $q['historicalEdition'], $q['clientId'] ?? null, trim($q['customer'] ?? '')];
        if ($first !== null && $first !== $signature) {
            fail('Listele din lot trebuie să folosească aceeași ediție, zonă, livrare, client și selecție de produse.');
        }
        $first = $signature;
        if (!empty($q['parentId'])) {
            fail('Lista generală nu are ofertă părinte.');
        }
        $out[] = $q;
    }
    return $out;
}

/** Ediții citite o singură dată pe cerere, cu motorul de calcul atașat. */
function edition_engine(string $id): array
{
    static $cache = [];
    if (!isset($cache[$id])) {
        $e = get_edition($id);
        $cache[$id] = [$e, new Engine($e['state'])];
    }
    return $cache[$id];
}

function issue_price_list(array $q, array $u, bool $chainChecked = false): array
{
    $existing = first('SELECT id,created_by FROM offers WHERE request_key=?', $q['requestKey']);
    if ($existing) {
        if ($existing['created_by'] !== $u['id']) {
            fail('Acces interzis.', 403);
        }
        return ['id' => $existing['id']];
    }
    $chainChecked || client_chain_check($q);
    $q = reoffer_sources($q, $u);
    // 2.14.0: fiecare listă emisă are clientul din Clienți, verificat la ANAF și cu adresa de livrare completă.
    offer_client_ready($q);
    [$e, $engine] = edition_engine($q['editionId']);
    check_offer_edition($e, $q, $u, true);
    if (!empty($q['parentId'])) {
        accessible_offer($q['parentId'], $u);
    }
    $id = uuid();
    $date = now_iso();
    $number = 'ELE-' . gmdate('Ymd') . '-' . strtoupper(substr($id, 0, 8));
    $snap = quote_snapshot($engine, $q, $e['name'], $number, $date, false, $u);
    sql('INSERT INTO offers(id,number,title,customer,county,segment,edition_id,parent_id,snapshot,created_by,created_at,request_key) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
        $id, $number, $q['title'], $snap['customer'], $q['county'], $q['segment'], $e['id'], $q['parentId'] ?? null, jencode($snap), $u['id'], $date, $q['requestKey']);
    audit($u, 'Listă de prețuri emisă', $number . ($snap['negotiatedLines'] ? ' · ' . $snap['negotiatedLines'] . ' prețuri negociate' : ''));
    // 2.17.0: oferta făcută dintr-o cerere din portal închide cererea („Ofertată”, cu numărul ofertei).
    if (!empty($q['portalRequestId']) && function_exists('portal_link_request')) {
        portal_link_request((string)$q['portalRequestId'], $q['clientId'] ?? null, $id, $number, $u);
    }
    return ['id' => $id];
}

/**
 * 2.14.0: ștergerea unei oferte de către administrator. Oferta cu o comandă confirmată nu se șterge.
 * Se păstrează o copie în date (offer-deleted:<id>, intră în Export & import); reviziile următoare trec la oferta
 * dinaintea celei șterse, ca dosarul clientului să rămână legat.
 */
function offer_delete(array $u, string $id): array
{
    $o = first('SELECT * FROM offers WHERE id=?', $id);
    if (!$o) {
        fail('Oferta nu există.', 404);
    }
    if (orders_for_offers([$id])[$id] ?? []) {
        fail('Oferta ' . $o['number'] . ' are o comandă confirmată: nu se poate șterge.', 409);
    }
    $deliveries = rows('SELECT * FROM deliveries WHERE offer_id=?', $id);
    set_setting('offer-deleted:' . $id, jencode(['offer' => $o, 'deliveries' => $deliveries, 'deletedAt' => now_iso(), 'deletedBy' => $u['id']]));
    sql('UPDATE offers SET parent_id=? WHERE parent_id=?', $o['parent_id'], $id);
    sql('DELETE FROM deliveries WHERE offer_id=?', $id);
    sql('DELETE FROM offers WHERE id=?', $id);
    audit($u, 'Ofertă ștearsă', $o['number'] . ($o['customer'] !== '' ? ' · ' . $o['customer'] : ''));
    return ['ok' => true, 'number' => $o['number']];
}

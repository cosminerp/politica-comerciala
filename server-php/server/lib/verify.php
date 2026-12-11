<?php
declare(strict_types=1);
/**
 * 2.13.0 · Verificarea completă a datelor și a calculelor (Administrare → Verificare date).
 * Numai citire: recalculează independent ce s-a salvat și verifică legăturile dintre date.
 *  1. Calculul prețurilor în edițiile active și de lucru: formula prețului (bază × adaos + transport + accesorii),
 *     rotunjirea, TVA-ul, defalcarea care însumează prețul, componentele pozitive, ordinea adaosurilor pe categorii
 *     de clienți, transportul, prețul de fabrică.
 *  2. Legăturile din politica comercială: produse → preforme, capace, utilaje, familii, rețete; preforme → furnizori;
 *     oferte de preforme și de achiziție → produse și furnizori; județe, adaosuri, praguri.
 *  3. Ofertele emise: totalurile pe linii și pe ofertă, TVA-ul, clientul, ediția, revizia, prețurile negociate
 *     și (avertisment) prețul recalculat de ediție.
 *  4. Clienți, conturi din portal, cereri și comenzi confirmate.
 *  5. Achiziții: comenzile (totaluri, curs, rezumatul listelor, recepții), prețurile furnizorilor, produsele,
 *     legăturile cu politica, cererile de ofertă, conturile din portalul furnizorilor.
 * La final, câteva sute de cazuri de preț calculate pe server, ca browserul să le recalculeze cu motorul lui (aceleași rezultate).
 */

const VERIFY_SHOWN = 80;

function verify_section(string $key, string $title, string $about): array
{
    return ['key' => $key, 'title' => $title, 'about' => $about, 'checks' => 0, 'errors' => 0, 'warnings' => 0, 'issues' => [], 'groups' => []];
}

/** Aceeași problemă la mai multe produse: un singur rând („… la 12 produse: A, B, C …”). */
function verify_group(array &$sec, bool $ok, string $group, string $level, string $text, string $item, array $noun = ['produs', 'produse'], ?array $link = null): bool
{
    $sec['checks']++;
    if ($ok) {
        return true;
    }
    $level === 'error' ? $sec['errors']++ : $sec['warnings']++;
    $g = &$sec['groups'][$group];
    $g ??= ['level' => $level, 'text' => $text, 'items' => [], 'noun' => $noun, 'link' => null, 'ids' => []];
    $g['items'][] = $item;
    // 2.19.0: legătura grupului — produsele (deschise împreună în Produse) sau pagina unde se completează.
    if ($link && ($link['kind'] ?? '') === 'product') {
        $g['ids'][] = $link['id'];
    } elseif ($link) {
        $g['link'] ??= $link;
    }
    return false;
}

function verify_close(array $sec): array
{
    $groups = [];
    foreach ($sec['groups'] as $g) {
        $n = count($g['items']);
        $link = $g['link'] ?? null;
        if (!empty($g['ids'])) {
            $link = ['kind' => 'products', 'ids' => array_values(array_unique(array_slice($g['ids'], 0, 500))), 'name' => $n === 1 ? $g['items'][0] : $n . ' produse'];
        }
        $groups[] = ['level' => $g['level'], 'text' => $g['text'] . ' (' . $n . ' ' . ($n === 1 ? $g['noun'][0] : $g['noun'][1]) . '): ' . implode(', ', array_slice($g['items'], 0, 6)) . ($n > 6 ? ' și încă ' . ($n - 6) : '') . '.',
            'link' => $link, 'count' => $n];
    }
    usort($groups, fn($a, $b) => [$a['level'] !== 'error', -$a['count']] <=> [$b['level'] !== 'error', -$b['count']]);
    $sec['issues'] = array_merge($groups, $sec['issues']);
    unset($sec['groups']);
    return $sec;
}

/** O verificare: dacă nu trece, se numără și (primele) se arată cu textul și legătura spre înregistrare. */
function verify_check(array &$sec, bool $ok, string $level, string $text, ?array $link = null): bool
{
    $sec['checks']++;
    if ($ok) {
        return true;
    }
    $level === 'error' ? $sec['errors']++ : $sec['warnings']++;
    if (count($sec['issues']) < VERIFY_SHOWN) {
        $sec['issues'][] = ['level' => $level, 'text' => $text, 'link' => $link];
    }
    return false;
}

/** 2.22.0 · Media unei familii de utilaje, recalculată aici (productivitate în unitatea produsului, operatori, consum). */
function verify_group_machine(array $s, array $p, callable $accept): ?array
{
    $mem = array_values(array_filter(machine_group_members($s, machine_group($s, $p['machineGroupId'])), $accept));
    if (!$mem) {
        return null;
    }
    $avg = function (callable $f) use ($mem) {
        $v = array_values(array_filter(array_map($f, $mem), fn($x) => is_numeric($x)));
        return $v ? array_sum($v) / count($v) : null;
    };
    return ['hourlyOutput' => $avg(fn($x) => (empty($x['outputUnit']) || $x['outputUnit'] === ($p['unit'] ?? 'buc')) && (float)($x['hourlyOutput'] ?? 0) > 0 ? $x['hourlyOutput'] : null),
        'operators' => $avg(fn($x) => $x['operators'] ?? null), 'energyKw' => $avg(fn($x) => $x['energyKw'] ?? null),
        // costul orar: media pe toți membrii (necompletat = 0), ca în calculul prețului
        'hourlyCost' => array_sum(array_map(fn($x) => is_numeric($x['hourlyCost'] ?? null) ? (float)$x['hourlyCost'] : 0.0, $mem)) / count($mem)];
}

/** Egal la nivelul rotunjirii (sume de bani) sau aproape egal relativ (calcule intermediare). */
function verify_eq(mixed $a, mixed $b, float $eps = 1e-9): bool
{
    if (!is_numeric($a) || !is_numeric($b)) {
        return false;
    }
    return abs((float)$a - (float)$b) <= $eps * max(1.0, abs((float)$a), abs((float)$b));
}

function verify_num(mixed $v): string
{
    return is_numeric($v) ? rtrim(rtrim(number_format((float)$v, 6, ',', '.'), '0'), ',') : '—';
}

// ——— 1. Calculul prețurilor ——————————————————————————————————————————————————————————————————

/**
 * Componentele costului, recalculate din principii (din Cheltuieli și din setările utilajului / ale preformei),
 * independent de motor: salarii, bonuri, energie, indirecte, materia primă, capacul, formula de bază.
 */
function verify_components(array &$sec, array $s, Engine $e, array $p, array $r, string $name, array $link): void
{
    $c = array_replace($s['config'], $s['expenseOverrides'][$p['family']] ?? []);
    $cat = $s['categories'][$p['family']];
    $closure = closure_settings_for($s, $p) !== null;
    $flex = flex_settings_for($s, $p) !== null;
    $model = $p['model'] ?? $cat['model'];
    $purchase = $model === 'purchase';
    $v = $r['variables'] ?? [];
    $rel = 1e-9;
    // Formula de bază, evaluată din nou cu valorile ei (aceeași bază).
    if ($v) {
        try {
            verify_check($sec, verify_eq(formula_value($r['formula'], $v), $r['base'], $rel), 'error', $name . ': baza nu este rezultatul formulei (' . $r['formula'] . ').', $link);
        } catch (Throwable) {
            verify_check($sec, false, 'error', $name . ': formula de bază nu se poate evalua.', $link);
        }
    }
    // 2.22.0 · Reperul cu prețul pe kg din produsul la kilogram: prețul pe kg este al produsului la kg (verificat la el).
    if ($flex && !empty($p['flex']['priceFromId'])) {
        $base = null;
        foreach ($s['products'] as $x) {
            if ($x['id'] === $p['flex']['priceFromId']) {
                $base = $x;
            }
        }
        $br = $base ? $e->price($base, ['county' => '', 'segment' => 'distributor', 'delivery' => 'exw', 'quantity' => 1000], true) : null;
        verify_check($sec, $br && $br['ok'] && verify_eq($r['base'], $br['base'], $rel) && empty($base['flex']['priceFromId']), 'error',
            $name . ': prețul pe kg nu este al produsului la kilogram „' . ($base['name'] ?? '?') . '”.', $link);
        return;
    }
    if ($purchase) {
        verify_check($sec, (float)$r['overhead'] === 0.0 && (float)$r['processing'] === 0.0, 'error', $name . ': produs cumpărat cu costuri de producție.', $link);
        return;
    }
    // Indirectele de producție = (producție + ambalare) × procentul din Cheltuieli.
    verify_check($sec, verify_eq($r['overhead'], ($r['processing'] + $r['packaging']) * (float)$c['productionOverhead'], $rel), 'error', $name . ': indirectele de producție (' . verify_num($r['overhead'])
        . ') nu sunt (producție + ambalare) × ' . verify_num($c['productionOverhead'] * 100) . '%.', $link);
    if ($v) {
        verify_check($sec, verify_eq($v['productie'], $r['processing'] + $r['overhead'], $rel), 'error', $name . ': „producție” din formulă nu include producția și indirectele.', $link);
    }
    if ($flex) {
        // 2.16.0: ambalarea pe cutie, din principii: (cutie + greutate × taxă) ÷ kg în cutie + (palet + stretch + taxe) ÷ kg pe palet.
        $fs = $s['flexSettings'];
        $fam = flex_family($fs, $p['flex']['familyId'] ?? null);
        $pk = $fam ? flex_packing($fam, $p) : null;
        if ($fam && $pk && ($p['flex']['packagingLeiKg'] ?? null) === null && isset($r['flex']['kgPer'])) {
            $tax = (float)$c['packagingTax'];
            $unit = $pk['unit'] ?? null;
            $box = $unit === 'none' ? 0.0 : ((float)$fs['boxPrice'] + (float)$fs['boxGrams'] / 1000 * $tax) / ((float)$pk['qty'] * (float)($r['flex']['kgPer'][$unit] ?? NAN));
            $pallet = ((float)$c['palletPrice'] + (float)$c['palletKg'] * $tax + (float)$c['stretchGrams'] / 1000 * ((float)$c['stretchPriceKg'] + $tax))
                / (float)($p['flex']['kgPerPallet'] ?? $fam['kgPerPallet']);
            verify_check($sec, verify_eq($r['packaging'], $box + $pallet, $rel), 'error', $name . ': ambalarea (' . verify_num($r['packaging'])
                . ' lei/kg) nu este cutia ÷ kg în cutie + paletul ÷ kg pe palet (' . verify_num($box + $pallet) . ').', $link);
        }
        // 2.19.0: fiecare pas al traseului, din principii: productivitatea (a pasului sau din fișa utilajului),
        // operatorii, consumul și costul orar (ai pasului sau ai utilajului) → salarii, energie, utilaj pe kg.
        if (!empty($r['flexStages']) && $fam) {
            $printed = !empty($p['flex']['printed']);
            $route = !empty($p['flex']['route']) ? $p['flex']['route'] : ($fam['route'] ?? []);
            $steps = array_values(array_filter($route, fn($st) => flex_step_applies($st, $printed)));
            $machines = array_column($s['machines'] ?? [], null, 'id');
            try {
                $geo = flex_geometry($fs, $fam, $p['flex']);
            } catch (Throwable) {
                $geo = null;
            }
            $salHour = (float)$c['salary'] / (float)$c['days'] / (float)$c['hours'];
            $mealHour = (float)$c['meal'] / (float)$c['hours'];
            $sum = 0.0;
            foreach ($steps as $i => $st) {
                $stg = $r['flexStages'][$i] ?? null;
                if (!verify_check($sec, (bool)$stg && $geo, 'error', $name . ': pasul „' . $st['name'] . '” lipsește din calcul.', $link)) {
                    continue;
                }
                $m = $machines[$st['machineId'] ?? ''] ?? null;
                $rate = $st['rate'] ?? null;
                if (!empty($st['machineGroupId'])) {
                    // 2.22.0: familia de utilaje: media utilajelor ei (productivitate, operatori, consum, cost orar).
                    $g = machine_group($s, $st['machineGroupId']);
                    $mem = array_values(array_filter(machine_group_members($s, $g), fn($x) => in_array('film', $x['families'] ?? [], true)));
                    $avg = function (callable $f) use ($mem) {
                        $v = array_values(array_filter(array_map($f, $mem), fn($x) => is_numeric($x)));
                        return $v ? array_sum($v) / count($v) : null;
                    };
                    $rate ??= $avg(fn($x) => (float)($x['hourlyOutput'] ?? 0) > 0 ? ($st['rateUnit'] === 'kg/h' && ($x['outputUnit'] ?? '') === 'kg' ? (float)$x['hourlyOutput']
                        : ($st['rateUnit'] === 'buc/min' && ($x['outputUnit'] ?? '') === 'buc' ? $x['hourlyOutput'] / 60 : null)) : null);
                    $m = ['operators' => $avg(fn($x) => $x['operators'] ?? null), 'energyKw' => $avg(fn($x) => $x['energyKw'] ?? null),
                        'hourlyCost' => $mem ? array_sum(array_map(fn($x) => (float)($x['hourlyCost'] ?? 0), $mem)) / count($mem) : 0];
                } elseif ($rate === null && $m && (float)($m['hourlyOutput'] ?? 0) > 0) {
                    $rate = $st['rateUnit'] === 'kg/h' && ($m['outputUnit'] ?? '') === 'kg' ? (float)$m['hourlyOutput']
                        : ($st['rateUnit'] === 'buc/min' && ($m['outputUnit'] ?? '') === 'buc' ? $m['hourlyOutput'] / 60 : null);
                }
                $kgHour = $rate === null ? null : ($st['rateUnit'] === 'kg/h' ? $rate : ($st['rateUnit'] === 'buc/min' ? $rate * 60 * $geo['grossGrams'] / 1000 : $rate * 60 * $geo['webGramsPerMeter'] / 1000));
                $ops = (float)($st['operators'] ?? $m['operators'] ?? 0);
                $kw = (float)($st['energyKw'] ?? $m['energyKw'] ?? 0);
                $mh = (float)($st['hourlyCost'] ?? $m['hourlyCost'] ?? 0);
                if (!verify_check($sec, verify_eq($stg['kgHour'], $kgHour), 'error', $name . ': productivitatea pasului „' . $st['name'] . '” (' . verify_num($stg['kgHour'])
                    . ' kg/oră) nu este cea din pas sau din fișa utilajului (' . verify_num($kgHour) . ').', $link)) {
                    continue;
                }
                $h = $stg['input'] / $kgHour;
                verify_check($sec, verify_eq($stg['salary'], $ops * $salHour * $h) && verify_eq($stg['meal'], $ops * $mealHour * $h) && verify_eq($stg['energy'], $kw * (float)$c['electricity'] * $h)
                    && verify_eq($stg['machine'], $mh * $h), 'error', $name . ': pasul „' . $st['name'] . '”: salariile, bonurile, energia sau costul utilajului nu corespund ('
                    . verify_num($ops) . ' operatori, ' . verify_num($kw) . ' kW, ' . verify_num($kgHour) . ' kg/oră).', $link);
                $sum += $stg['cost'];
            }
            verify_check($sec, verify_eq($r['processing'], $sum), 'error', $name . ': producția (' . verify_num($r['processing']) . ') nu este suma pașilor traseului (' . verify_num($sum) . ').', $link);
        }
        return;
    }
    // Salarii, bonuri, energie pe unitate = cost orar / productivitatea netă.
    $m = null;
    if (isset($r['production'])) {
        $m = array_column($s['machines'] ?? [], null, 'id')[$r['production']['machineId']] ?? null;
        $out = $r['production']['hourlyOutput'];
        $workers = $m['operators'] ?? null;
        $kw = $m['energyKw'] ?? null;
    } elseif ($closure) {
        // 2.19.0: injecția, din principii: buc/oră = cavități × 3.600 ÷ ciclu × eficiență; operatorii și consumul mașinii.
        $m = !empty($p['machineGroupId']) ? verify_group_machine($s, $p, fn($x) => machine_is_injection($x) || in_array($p['family'], $x['families'] ?? [], true))
            : (array_column($s['machines'] ?? [], null, 'id')[$p['machineId'] ?? ''] ?? null);
        $out = (($p['cavities'] ?? null) !== null && ($p['cycleSeconds'] ?? null) > 0)
            ? (float)$p['cavities'] * 3600 / (float)$p['cycleSeconds'] : ($p['hourlyOutput'] ?? $m['hourlyOutput'] ?? null);
        if (is_numeric($out) && ($p['efficiency'] ?? 1) != 1) {
            $out *= (float)$p['efficiency'];
        }
        $workers = $p['operators'] ?? $m['operators'] ?? null;
        $kw = $p['energyKw'] ?? $m['energyKw'] ?? null;
    } elseif (($s['schemaVersion'] ?? 1) === 2) {
        $m = !empty($p['machineGroupId']) ? verify_group_machine($s, $p, fn($x) => in_array($p['family'], $x['families'] ?? [], true))
            : (array_column($s['machines'] ?? [], null, 'id')[$p['machineId'] ?? ''] ?? null);
        $out = $p['hourlyOutput'] ?? $m['hourlyOutput'] ?? null;
        $workers = $p['operators'] ?? $m['operators'] ?? null;
        $kw = $p['energyKw'] ?? $m['energyKw'] ?? null;
    } else {
        $out = $p['hourlyOutput'] ?? $cat['hourlyOutput'];
        $workers = $p['operators'] ?? $cat['operators'];
        $kw = $p['energyKw'] ?? $cat['energyKw'];
    }
    if ($v && is_numeric($out) && $out > 0 && is_numeric($workers) && is_numeric($kw)) {
        $sal = (float)$c['salary'] / (float)$c['days'] / (float)$c['hours'] * $workers / $out;
        $meal = (float)$c['meal'] / (float)$c['hours'] * $workers / $out;
        $en = $kw * (float)$c['electricity'] / $out;
        verify_check($sec, verify_eq($v['salarii'], $sal, $rel) && verify_eq($v['bonuri'], $meal, $rel) && verify_eq($v['energie'], $en, $rel), 'error',
            $name . ': salariile, bonurile sau energia pe unitate nu corespund (' . verify_num($workers) . ' operatori, ' . verify_num($kw) . ' kW, ' . verify_num($out) . ' ' . $p['unit'] . '/oră).', $link);
        // La injecție producția mai include amortizarea mașinii și a matriței, schimbarea matriței și operațiile suplimentare.
        // 2.23.0: la PET, borcane, PE / PP: + amortizarea + întreținerea utilajului (cost orar ÷ productivitate), dacă e completată.
        $am = !$closure && ($s['schemaVersion'] ?? 1) === 2 && is_numeric($m['hourlyCost'] ?? null) && $m['hourlyCost'] > 0 ? (float)$m['hourlyCost'] / $out : 0.0;
        $closure || verify_check($sec, verify_eq($r['processing'], $sal + $meal + $en + $am, $rel), 'error', $name . ': producția (' . verify_num($r['processing']) . ') nu este salarii + bonuri + energie'
            . ($am > 0 ? ' + amortizarea utilajului' : '') . ' (' . verify_num($sal + $meal + $en + $am) . ').', $link);
        $closure && verify_check($sec, $r['processing'] >= $sal + $meal + $en - 1e-9, 'error', $name . ': producția (' . verify_num($r['processing']) . ') este sub salarii + bonuri + energie.', $link);
    }
    // Materia primă.
    $scrap = 1 + (float)$c['scrapPer1000'] / 1000;
    if ($model === 'pet' && !$closure) {
        verify_check($sec, isset($r['preformEur1000']) && verify_eq(($r['material'] - $r['inboundUnit']) / $scrap, $r['preformEur1000'] * (float)$c['fx'] / 1000, $rel), 'error',
            $name . ': materia primă nu este prețul preformei (' . verify_num($r['preformEur1000']) . ' €/1.000) × curs × rebuturi.', $link);
    } elseif (!$closure && ($rid = product_recipe_id($s, $p))) {
        // 2.16.0: rețeta, din principii: Σ procent × preț materie primă (lista comună).
        $kg = $p['unit'] === 'kg' ? 1 : (float)$p['grams'] / 1000;
        verify_check($sec, verify_eq($r['material'], $kg * verify_recipe_price($s, $rid) * (float)$c['fx'] * $scrap, $rel), 'error',
            $name . ': materia primă nu este gramaj × prețul rețetei × curs × rebuturi.', $link);
    } elseif (!$closure && is_numeric($p['materialEurKg'] ?? $cat['materialEurKg'] ?? null)) {
        $kg = $p['unit'] === 'kg' ? 1 : (float)$p['grams'] / 1000;
        verify_check($sec, verify_eq($r['material'], $kg * (float)($p['materialEurKg'] ?? $cat['materialEurKg']) * (float)$c['fx'] * $scrap, $rel), 'error',
            $name . ': materia primă nu este gramaj × €/kg × curs × rebuturi.', $link);
    } elseif ($closure && !empty($p['recipeId'])) {
        $runner = (float)($p['runnerGrams'] ?? 0);
        $perPiece = (float)$p['grams'] + ($runner > 0 ? $runner / (float)$p['cavities'] * (1 - (float)($p['regrindPct'] ?? 0)) : 0);
        verify_check($sec, verify_eq($r['material'], $perPiece / 1000 * verify_recipe_price($s, $p['recipeId']) * (float)$c['fx'] * $scrap, $rel), 'error',
            $name . ': materia primă nu este gramele pe bucată × prețul rețetei × curs × rebuturi.', $link);
    }
    if ($p['family'] === 'jars') {
        $expected = !empty($p['capProductId']) ? $e->accessoryCost($p['capProductId']) : $e->capCost($p['capId'] ?? '');
        verify_check($sec, verify_eq($r['capCost'], $expected, $rel) && verify_eq($v['capac'] ?? null, $r['capCost'], $rel), 'error', $name . ': costul capacului nu corespunde capacului ales.', $link);
    }
}

/** Prețul rețetei recalculat independent (Σ procent × €/kg), pentru verificare. */
function verify_recipe_price(array $s, string $id): float
{
    $mats = array_column($s['flexSettings']['materials'] ?? [], 'eurKg', 'id');
    $sum = 0.0;
    foreach (recipe_by_id($s, $id)['materials'] ?? [] as $m) {
        $sum += (float)$m['pct'] * (float)($mats[$m['materialId']] ?? NAN);
    }
    return $sum;
}

/**
 * Transportul, din principii: la camion și TIR costul pe unitate e proporțional cu distanța; la Pallex (tarif pe palet)
 * costul total = un număr întreg de paleți × tariful.
 */
function verify_freight(array &$sec, array $s, Engine $e, array $p, array $ctx, string $name, array $link): void
{
    if (closure_settings_for($s, $p) !== null || flex_settings_for($s, $p) !== null) {
        return;
    }
    $cs = array_values(array_filter($s['counties'] ?? [], fn($c) => is_numeric($c['distance'] ?? null) && $c['distance'] > 0));
    usort($cs, fn($a, $b) => $a['distance'] <=> $b['distance']);
    if (count($cs) >= 2) {
        [$near, $far] = [$cs[intdiv(count($cs), 2)], $cs[count($cs) - 1]];
        if ($near['distance'] < $far['distance']) {
            foreach (['truck' => 'camion', 'tir' => 'TIR'] as $d => $label) {
                $a = $e->price($p, array_replace($ctx, ['delivery' => $d, 'county' => $near['id']]));
                $b = $e->price($p, array_replace($ctx, ['delivery' => $d, 'county' => $far['id']]));
                if ($a['ok'] && $b['ok']) {
                    verify_group($sec, verify_eq($a['freight'] / $near['distance'], $b['freight'] / $far['distance'], 1e-9), 'fdist:' . $d, 'error', 'Transportul cu ' . $label . ' nu este proporțional cu distanța', $name);
                }
            }
        }
    }
    if (isset($s['transportPolicy']['pallexPrice']) && (float)$s['transportPolicy']['pallexPrice'] > 0) {
        foreach ([1, 7, 1000, 25000] as $q) {
            $x = $e->price($p, array_replace($ctx, ['delivery' => 'pallex', 'quantity' => $q]));
            if ($x['ok']) {
                $pallets = $x['freight'] * $q / (float)$s['transportPolicy']['pallexPrice'];
                verify_group($sec, $pallets >= 1 - 1e-9 && abs($pallets - round($pallets)) < 1e-6, 'pallex', 'error', 'Transportul Pallex nu este un număr întreg de paleți × tarif', $name . ' (' . verify_num($q) . ' ' . $p['unit'] . ')');
            }
        }
    }
}

function verify_prices(array $s, string $edition, string $editionId): array
{
    $sec = verify_section('prices:' . $editionId, 'Calculul prețurilor · ' . $edition,
        'Pentru fiecare produs activ: prețul pe categorii de clienți, transport și cantități, recalculat pas cu pas din componentele lui.');
    $e = new Engine($s);
    $vat = (float)$s['config']['vat'];
    $round = (int)$s['config']['rounding'];
    $segments = array_keys(SEGMENT_NAMES);
    $county = $e->county('vrancea') ? 'vrancea' : ($s['counties'][0]['id'] ?? '');
    $invalid = 0;
    foreach ($s['products'] as $p) {
        if (!$p['active'] || !empty($p['colorOf'])) {
            continue;
        }
        $g = isset($p['grams']) && $p['grams'] !== null ? verify_num($p['grams']) . ' g' : '';
        $name = $p['name'] . ($g !== '' && !str_contains($p['name'], $g) ? ' · ' . $g : '');
        $link = ['kind' => 'product', 'id' => $p['id'], 'name' => $name];
        $q0 = 1000;
        $ctx = ['county' => $county, 'segment' => 'distributor', 'delivery' => 'exw', 'quantity' => $q0];
        $r = $e->price($p, $ctx);
        if (!verify_group($sec, $r['ok'], 'invalid:' . ($r['error'] ?? ''), 'warning', 'Fără preț calculabil, nu pot fi ofertate: ' . rtrim($r['error'] ?? 'eroare', '.'), $name, ['produs', 'produse'], $link)) {
            $invalid++;
            continue;
        }
        // Prețul final: baza × (1 + adaos) + transport + accesorii, rotunjit la zecimalele politicii; TVA peste prețul rotunjit.
        $raw = $r['base'] * (1 + $r['markup']) + $r['freight'] + $r['accessories'];
        verify_check($sec, verify_eq($raw, $r['rawNet']), 'error', $name . ': prețul nerotunjit (' . verify_num($r['rawNet']) . ') nu este bază × (1 + adaos) + transport (' . verify_num($raw) . ').', $link);
        verify_check($sec, verify_eq($r['net'], money($r['rawNet'], $round), 1e-12), 'error', $name . ': rotunjirea la ' . $round . ' zecimale este greșită.', $link);
        verify_check($sec, verify_eq($r['gross'], money($r['net'] * (1 + $vat)), 1e-12), 'error', $name . ': prețul cu TVA nu este prețul fără TVA × (1 + TVA).', $link);
        verify_check($sec, is_finite($r['net']) && $r['net'] > 0, 'error', $name . ': preț zero sau negativ.', $link);
        $sum = array_sum($r['breakdown'] ?? []);
        verify_check($sec, abs($sum - $r['net']) < 1e-6, 'error', $name . ': defalcarea costurilor (' . verify_num($sum) . ') nu însumează prețul (' . verify_num($r['net']) . ').', $link);
        foreach (['material' => 'materia primă', 'processing' => 'producția', 'packaging' => 'ambalarea', 'overhead' => 'indirectele', 'base' => 'baza'] as $k => $label) {
            verify_check($sec, is_finite((float)$r[$k]) && $r[$k] >= -1e-12, 'error', $name . ': ' . $label . ' are o valoare negativă (' . verify_num($r[$k]) . ').', $link);
        }
        verify_group($sec, $r['markup'] >= -1e-12, 'negmarkup', 'warning', 'Adaos negativ pentru Distribuitor', $name . ' (' . verify_num($r['markup'] * 100) . '%)', ['produs', 'produse'], $link);
        verify_check($sec, (float)$r['freight'] === 0.0 && (float)$r['accessories'] === 0.0, 'error', $name . ': la ridicare de la fabrică (fără retail) apar transport sau accesorii.', $link);
        verify_components($sec, $s, $e, $p, $r, $name, $link);
        // 2.19.0: un produs fabricat are mereu materie primă și costuri de producție (salarii, energie din productivitate).
        if (($p['model'] ?? $s['categories'][$p['family']]['model']) !== 'purchase') {
            verify_group($sec, (float)$r['material'] > 0, 'nomat', 'warning', 'Produs fabricat fără materie primă (0 lei)', $name, ['produs', 'produse'], $link);
            verify_group($sec, (float)$r['processing'] > 0, 'noproc', 'warning', 'Produs fabricat fără costuri de producție (salarii, energie): verifică operatorii, consumul și productivitatea utilajului',
                $name, ['produs', 'produse'], $link);
        }
        verify_freight($sec, $s, $e, $p, $ctx, $name, $link);
        // Prețul de fabrică (fără adaos și transport) nu poate depăși prețul de vânzare.
        $f = $e->price($p, $ctx, true);
        if (verify_check($sec, $f['ok'], 'error', $name . ': prețul de fabrică nu se poate calcula (' . ($f['error'] ?? '') . ').', $link)) {
            verify_check($sec, $f['net'] <= $r['net'] + 10 ** -$round, 'warning', $name . ': prețul de fabrică (' . verify_num($f['net']) . ') este peste prețul pentru distribuitor (' . verify_num($r['net']) . ').', $link);
        }
        // Adaosurile pe categorii de clienți: un client mai mic nu plătește mai puțin (la aceeași cantitate, fără transport).
        $marks = [];
        foreach ($segments as $seg) {
            $x = $e->price($p, array_replace($ctx, ['segment' => $seg]));
            if (verify_group($sec, $x['ok'], 'seg:' . $seg . ':' . ($x['error'] ?? ''), 'warning', 'Fără preț pentru ' . SEGMENT_NAMES[$seg] . ': ' . rtrim($x['error'] ?? '', '.'), $name, ['produs', 'produse'], $link)) {
                verify_check($sec, verify_eq($x['gross'], money($x['net'] * (1 + $vat)), 1e-12) && verify_eq($x['display'], $seg === 'retail' ? $x['gross'] : $x['net'], 1e-12),
                    'error', $name . ': prețul afișat pentru ' . SEGMENT_NAMES[$seg] . ' nu corespunde (cu / fără TVA).', $link);
                if (($x['segment'] ?? $seg) === $seg) {
                    $marks[$seg] = $x['markup'];
                }
            }
        }
        $prev = null;
        foreach ($segments as $seg) {
            if (!isset($marks[$seg])) {
                continue;
            }
            if ($prev !== null) {
                verify_group($sec, $marks[$seg] >= $marks[$prev] - 1e-9, 'order:' . $prev . ':' . $seg, 'warning', 'Adaosul pentru ' . SEGMENT_NAMES[$seg] . ' este mai mic decât pentru ' . SEGMENT_NAMES[$prev],
                    $name . ' (' . verify_num($marks[$seg] * 100) . '% < ' . verify_num($marks[$prev] * 100) . '%)', ['produs', 'produse'], $link);
            }
            $prev = $seg;
        }
        // Transportul: niciodată negativ; cu transport inclus prețul nu scade sub ridicarea de la fabrică.
        foreach (['truck' => 'camion', 'tir' => 'TIR', 'pallex' => 'Pallex'] as $d => $label) {
            $x = $e->price($p, array_replace($ctx, ['delivery' => $d]));
            if (!$x['ok']) {
                continue; // transport nedisponibil pentru produs (ex. capacitate necompletată) — se vede la ofertare
            }
            verify_check($sec, $x['freight'] >= 0 && $x['net'] >= $r['net'] - 1e-9, 'error', $name . ': prețul cu transport ' . $label . ' (' . verify_num($x['net']) . ') este sub prețul de la fabrică ('
                . verify_num($r['net']) . ').', $link);
        }
        // Cantitatea: la ridicare de la fabrică, prețul unitar nu crește când cantitatea crește.
        $last = $r['net'];
        foreach ([10 * $q0, 100 * $q0] as $q) {
            $x = $e->price($p, array_replace($ctx, ['quantity' => $q]));
            if ($x['ok']) {
                verify_group($sec, $x['net'] <= $last + 1e-9, 'qty', 'warning', 'La o cantitate mai mare prețul unitar crește', $name . ' (' . verify_num($q) . ' ' . $p['unit'] . ': ' . verify_num($last) . ' → ' . verify_num($x['net']) . ')', ['produs', 'produse'], $link);
                $last = $x['net'];
            }
        }
    }
    $sec['summary'] = $invalid ? $invalid . ' produse active fără preț calculabil' : null;
    return verify_close($sec);
}

// ——— 2. Legăturile din politica comercială ——————————————————————————————————————————————————————

function verify_links(array $s, string $edition, string $editionId): array
{
    $sec = verify_section('links:' . $editionId, 'Legăturile din politica comercială · ' . $edition,
        'Fiecare produs, preformă și ofertă trimite la înregistrări care există (fără legături rupte sau duble).');
    $idx = fn(array $rows) => array_column($rows, null, 'id');
    $preforms = $idx($s['preforms'] ?? []);
    $suppliers = $idx($s['suppliers'] ?? []);
    $machines = $idx($s['machines'] ?? []);
    $caps = $idx($s['caps'] ?? []);
    $counties = $idx($s['counties'] ?? []);
    $products = $idx($s['products'] ?? []);
    $offers = $idx($s['purchaseOffers'] ?? []);
    foreach (['products' => 'produse', 'preforms' => 'preforme', 'suppliers' => 'furnizori', 'machines' => 'utilaje', 'counties' => 'județe', 'preformOffers' => 'oferte de preforme',
                 'purchaseOffers' => 'oferte de achiziție'] as $k => $label) {
        $ids = array_column($s[$k] ?? [], 'id');
        verify_check($sec, count($ids) === count(array_unique($ids)), 'error', 'Identificatori dubli la ' . $label . '.');
    }
    $fs = $s['flexSettings'] ?? null;
    $flexFamilies = $fs ? $idx($fs['families'] ?? []) : [];
    $recipes = $fs ? $idx($fs['recipes'] ?? []) : [];
    $flexMaterials = $fs ? $idx($fs['materials'] ?? []) : [];
    foreach ($s['products'] as $p) {
        $link = ['kind' => 'product', 'id' => $p['id'], 'name' => $p['name']];
        verify_check($sec, isset($s['categories'][$p['family']]), 'error', $p['name'] . ': familie inexistentă (' . $p['family'] . ').', $link);
        if (!empty($p['preformId'])) {
            $f = $preforms[$p['preformId']] ?? null;
            if (verify_check($sec, (bool)$f, 'error', $p['name'] . ': preforma legată nu există.', $link) && isset($p['grams']) && $p['grams'] !== null) {
                verify_check($sec, verify_eq($f['grams'], $p['grams'], 1e-9), 'error', $p['name'] . ': gramajul produsului (' . verify_num($p['grams']) . ' g) diferă de al preformei (' . verify_num($f['grams']) . ' g).', $link);
            }
        } elseif ($p['active'] && $p['family'] === 'pet' && ($p['model'] ?? $s['categories']['pet']['model'] ?? 'pet') === 'pet') {
            verify_check($sec, false, 'warning', $p['name'] . ': flacon PET activ fără preformă.', $link);
        }
        if ($p['family'] === 'jars' && $p['active']) {
            verify_check($sec, isset($caps[$p['capId'] ?? '']), 'error', $p['name'] . ': borcan fără capac existent.', $link);
        }
        if (!empty($p['machineId'])) {
            $m = $machines[$p['machineId']] ?? null;
            if (verify_check($sec, (bool)$m, 'error', $p['name'] . ': utilajul ales nu mai există.', $link) && $p['active']) {
                verify_check($sec, ($m['active'] ?? true) !== false, 'warning', $p['name'] . ': utilajul ales (' . ($m['name'] ?? '') . ') este inactiv.', $link);
            }
        }
        // 2.22.0: familia de utilaje a produsului și produsul la kilogram din care reperul își ia prețul.
        if (!empty($p['machineGroupId'])) {
            verify_check($sec, (bool)machine_group($s, $p['machineGroupId']), 'error', $p['name'] . ': familia de utilaje aleasă nu mai există.', $link);
        }
        if (!empty($p['flex']['priceFromId'])) {
            $b = $products[$p['flex']['priceFromId']] ?? null;
            verify_check($sec, $b && empty($b['flex']['priceFromId']) && ($b['flex']['familyId'] ?? null) === ($p['flex']['familyId'] ?? null), 'error',
                $p['name'] . ': produsul la kilogram din care își ia prețul nu există sau nu este din aceeași familie.', $link);
        }
        foreach (!empty($p['flex']['route']) ? $p['flex']['route'] : [] as $st) {
            if (!empty($st['machineGroupId'])) {
                verify_check($sec, (bool)machine_group($s, $st['machineGroupId']), 'error', $p['name'] . ': pasul „' . $st['name'] . '” are o familie de utilaje inexistentă.', $link);
            }
        }
        if (!empty($p['flex'])) {
            verify_check($sec, isset($flexFamilies[$p['flex']['familyId'] ?? '']), 'error', $p['name'] . ': familie flexibilă inexistentă.', $link);
            if (!empty($p['flex']['recipeId'])) {
                verify_check($sec, isset($recipes[$p['flex']['recipeId']]), 'error', $p['name'] . ': rețeta aleasă nu mai există.', $link);
            }
            foreach ($p['flex']['materials'] ?? [] as $m) {
                verify_check($sec, isset($flexMaterials[$m['materialId'] ?? '']), 'error', $p['name'] . ': materie primă flexibilă inexistentă (' . ($m['materialId'] ?? '') . ').', $link);
            }
            $pct = array_sum(array_map(fn($m) => (float)($m['pct'] ?? 0), $p['flex']['materials'] ?? []));
            if (!empty($p['flex']['materials'])) {
                verify_check($sec, abs($pct - 1) < 1e-6, 'error', $p['name'] . ': procentele materiilor prime însumează ' . verify_num($pct * 100) . '% (trebuie 100%).', $link);
            }
        }
        if (!empty($p['purchaseOfferId'])) {
            $o = $offers[$p['purchaseOfferId']] ?? null;
            verify_check($sec, $o && $o['productId'] === $p['id'], 'error', $p['name'] . ': oferta de achiziție activă nu este a acestui produs.', $link);
        }
        if (!empty($p['petGroupId']) && $p['petGroupId'] !== $p['id']) {
            verify_check($sec, isset($products[$p['petGroupId']]), 'warning', $p['name'] . ': grupul de gramaje trimite la un produs inexistent.', $link);
        }
    }
    foreach ($s['machineGroups'] ?? [] as $g) {
        foreach ($g['machineIds'] ?? [] as $mid) {
            verify_check($sec, isset($machines[$mid]), 'error', 'Familia de utilaje „' . $g['name'] . '” conține un utilaj care nu mai există.');
        }
    }
    foreach ($fs['families'] ?? [] as $fam) {
        foreach ($fam['route'] ?? [] as $st) {
            if (!empty($st['machineGroupId'])) {
                verify_check($sec, (bool)machine_group($s, $st['machineGroupId']), 'error', 'Familia flexibilă „' . $fam['name'] . '”: pasul „' . $st['name'] . '” are o familie de utilaje inexistentă.');
            }
        }
    }
    foreach ($s['preforms'] ?? [] as $f) {
        $label = 'Preforma ' . verify_num($f['grams']) . ' g ' . ($f['neck'] ?? '');
        foreach (['supplierId' => 'furnizorul', 'preferredSupplierId' => 'furnizorul preferat'] as $k => $what) {
            if (!empty($f[$k])) {
                verify_check($sec, isset($suppliers[$f[$k]]), 'error', $label . ': ' . $what . ' nu există.');
            }
        }
        verify_check($sec, (float)($f['grams'] ?? 0) > 0, 'error', $label . ': gramaj lipsă.');
    }
    foreach ($s['preformOffers'] ?? [] as $o) {
        verify_check($sec, isset($preforms[$o['preformId'] ?? '']) && isset($suppliers[$o['supplierId'] ?? '']), 'error', 'Ofertă de preformă fără preformă sau furnizor existent (' . ($o['id'] ?? '') . ').');
        if (($o['active'] ?? true) && isset($o['price'])) {
            verify_check($sec, is_numeric($o['price']) && $o['price'] > 0, 'error', 'Ofertă de preformă cu preț invalid (' . ($o['id'] ?? '') . ').');
        }
    }
    foreach ($s['purchaseOffers'] ?? [] as $o) {
        $p = $products[$o['productId'] ?? ''] ?? null;
        $name = $p['name'] ?? ('oferta ' . ($o['id'] ?? ''));
        verify_check($sec, (bool)$p, 'error', 'Oferta de achiziție ' . ($o['id'] ?? '') . ' nu are produs existent.');
        verify_check($sec, empty($o['supplierId']) || isset($suppliers[$o['supplierId']]) || !empty($o['supplierName']), 'error', $name . ': furnizorul ofertei de achiziție nu există.');
        $src = $o['activeSource'] ?? null;
        $expected = $src === 'manual' ? ($o['manual']['price'] ?? null) : ($src === 'indexed' ? ($o['accepted']['price'] ?? null) : ($o['base']['price'] ?? null));
        verify_check($sec, $expected === null || verify_eq($o['activePrice'] ?? null, $expected, 1e-12), 'error', $name . ': prețul activ de achiziție (' . verify_num($o['activePrice'] ?? null)
            . ') nu este cel din sursa declarată (' . verify_num($expected) . ').');
        verify_check($sec, !isset($o['activePrice']) || (is_numeric($o['activePrice']) && $o['activePrice'] > 0), 'error', $name . ': preț de achiziție zero sau negativ.');
    }
    $segments = array_keys(SEGMENT_NAMES);
    // Adaosurile pe județe contează doar pentru familiile care le folosesc („adaos pe județ”).
    // 2.19.0: adaosul efectiv al unei familii într-un județ = valoarea proprie a familiei (Județe) sau, dacă lipsește,
    // adaosul de bază al județului. Lipsește doar dacă amândouă lipsesc — raportat pe familie, cu legătura spre Județe.
    $countyFamilies = array_keys(array_filter($s['categories'] ?? [], fn($c) => ($c['rateSource'] ?? '') === 'county'));
    foreach ($s['counties'] ?? [] as $c) {
        foreach ($countyFamilies ? $segments : [] as $seg) {
            $v = $c['rates'][$seg] ?? null;
            verify_group($sec, $v === null || (is_numeric($v) && $v >= 0), 'cneg:' . $seg, 'error', 'Adaos negativ pe județ pentru ' . SEGMENT_NAMES[$seg], $c['name'], ['județ', 'județe'],
                ['kind' => 'policy', 'tab' => 'counties']);
            foreach ($countyFamilies as $f) {
                $own = $s['policyOverrides'][$c['id'] . ':' . $f][$seg] ?? null;
                verify_group($sec, $own !== null || $v !== null, 'cmiss:' . $f . ':' . $seg, 'warning', 'Adaosul pentru ' . SEGMENT_NAMES[$seg] . ' lipsește la ' . (family_labels($s)[$f] ?? $f)
                    . ' (nici valoare proprie, nici adaosul de bază al județului)', $c['name'], ['județ', 'județe'], ['kind' => 'policy', 'tab' => 'counties', 'family' => $f]);
            }
        }
        verify_check($sec, is_numeric($c['distance'] ?? null) && $c['distance'] >= 0, 'error', 'Județul ' . $c['name'] . ': distanță lipsă sau negativă.');
    }
    foreach ($s['policyOverrides'] ?? [] as $key => $rates) {
        [$cid, $fam] = array_pad(explode(':', (string)$key, 2), 2, '');
        verify_check($sec, isset($counties[$cid]) && isset($s['categories'][$fam]), 'error', 'Adaos pe județ pentru un județ sau o familie inexistentă (' . $key . ').');
        foreach ((array)$rates as $seg => $v) {
            verify_check($sec, $v === null || (is_numeric($v) && $v >= 0 && $v < 10), 'error', 'Adaos pe județ invalid (' . $key . ', ' . (SEGMENT_NAMES[$seg] ?? $seg) . ': ' . verify_num($v) . ').');
        }
    }
    foreach ($s['categories'] ?? [] as $fam => $c) {
        foreach ($segments as $seg) {
            if (isset($c['rates'][$seg])) {
                verify_check($sec, is_numeric($c['rates'][$seg]) && $c['rates'][$seg] >= 0, 'error', 'Familia ' . ($c['name'] ?? $fam) . ': adaos invalid pentru ' . SEGMENT_NAMES[$seg] . '.');
            }
        }
    }
    // 2.15.0: legăturile rupte (rețete, familii flexibile, trasee, reguli, indexări, reperele clienților).
    require_once __DIR__ . '/integrity.php';
    $covered = fn(string $kind, string $owner) => (str_starts_with($owner, 'produsul ') && in_array($kind, ['preform', 'machine', 'flexFamily', 'recipe', 'flexMaterial', 'purchaseOffer', 'cap'], true))
        || str_starts_with($owner, 'preforma ') || str_starts_with($owner, 'oferta ');
    $names = state_targets($s);
    $refs = state_references($s, integrity_clients());
    $sec['checks'] += count($refs);
    foreach (reference_issues($s, integrity_clients()) as [$kind, $id, $owner]) {
        if (!$covered($kind, $owner)) {
            $sec['checks']--;
            verify_check($sec, false, 'error', ucfirst($owner) . ': ' . REF_LABELS[$kind] . ' ' . ref_q($names[$kind][$id] ?? $id) . ' nu mai există.');
        }
    }
    $cfg = $s['config'];
    foreach (['fx' => 'cursul EUR', 'vat' => 'TVA-ul', 'salary' => 'salariul', 'days' => 'zilele lucrate', 'hours' => 'orele lucrate', 'electricity' => 'tariful energiei'] as $k => $label) {
        verify_check($sec, is_numeric($cfg[$k] ?? null) && $cfg[$k] > 0, 'error', 'Cheltuieli: ' . $label . ' lipsește sau este zero.');
    }
    verify_check($sec, ($cfg['vat'] ?? 0) < 1, 'error', 'TVA-ul este peste 100% (se scrie ca fracție, ex. 0,21).');
    return verify_close($sec);
}

/**
 * 2.23.0 · Utilajele și familiile de utilaje: legăturile cu produsele, secțiile, pașii flexibilelor și datele de cost
 * (operatori, consum, productivitate) ale utilajelor folosite la preț.
 */
function verify_machines(array $s, string $edition, string $editionId): array
{
    $sec = verify_section('machines:' . $editionId, 'Utilaje și familii de utilaje · ' . $edition,
        'Produsele și pașii flexibilelor sunt pe utilaje (sau familii) potrivite secției și tipului lor; utilajele folosite la preț au operatorii, consumul și productivitatea completate.');
    $machines = array_column($s['machines'] ?? [], null, 'id');
    $fams = array_column($s['flexSettings']['families'] ?? [], null, 'id');
    $mlink = fn(array $m) => ['kind' => 'machine', 'id' => $m['id'], 'name' => $m['code'] ?? $m['name']];
    $glink = fn(array $g) => ['kind' => 'machineGroup', 'id' => $g['id'], 'name' => $g['name']];
    $used = [];
    $useMachine = function (?string $id, string $what) use (&$used, $machines) {
        if ($id && isset($machines[$id])) {
            $used[$id][] = $what;
        }
    };
    $useGroup = function (?string $gid, string $what, ?callable $accept = null) use (&$used, $s) {
        $g = $gid ? machine_group($s, $gid) : null;
        foreach ($g ? machine_group_members($s, $g, $accept) : [] as $m) {
            $used[$m['id']][] = $what;
        }
    };
    // Produsele fabricate: utilajul (sau familia) potrivit secției produsului.
    foreach ($s['products'] ?? [] as $p) {
        if (!$p['active'] || !empty($p['colorOf']) || !empty($p['flex']) || ($p['model'] ?? null) === 'purchase') {
            continue;
        }
        $link = ['kind' => 'product', 'id' => $p['id'], 'name' => $p['name']];
        $closure = in_array($p['family'], ['closures', 'dosing'], true);
        $fam = family_labels($s)[$p['family']] ?? $p['family'];
        if (!empty($p['machineGroupId'])) {
            $g = machine_group($s, $p['machineGroupId']);
            if (!$g) {
                continue;
            }
            $ok = machine_group_members($s, $g, fn($m) => ($closure && machine_is_injection($m)) || in_array($p['family'], $m['families'] ?? [], true));
            verify_group($sec, (bool)$ok, 'gfam:' . $g['id'] . ':' . $p['family'], 'error', 'Familia de utilaje „' . $g['name'] . '” nu are utilaje active din secția ' . $fam
                . ' (bifează secția la utilaje sau alege altă familie)', $p['name'], ['produs', 'produse'], $glink($g));
            $useGroup($p['machineGroupId'], 'produse', fn($m) => ($closure && machine_is_injection($m)) || in_array($p['family'], $m['families'] ?? [], true));
        } elseif (!empty($p['machineId']) && isset($machines[$p['machineId']])) {
            $m = $machines[$p['machineId']];
            verify_group($sec, ($closure && machine_is_injection($m)) || in_array($p['family'], $m['families'] ?? [], true), 'msec:' . $m['id'] . ':' . $p['family'], 'error',
                'Utilajul ' . ($m['code'] ?? $m['name']) . ' nu are bifată secția ' . $fam, $p['name'], ['produs', 'produse'], $mlink($m));
            verify_group($sec, machine_kind($m) !== 'utilities', 'mutil:' . $m['id'], 'error', 'Produse pe o utilitate (' . ($m['code'] ?? $m['name']) . '), fără producție proprie',
                $p['name'], ['produs', 'produse'], $mlink($m));
            $useMachine($m['id'], 'produse');
        }
    }
    // Pașii flexibilelor: tipul utilajului potrivit pasului (extrudarea pe extrudere, confecționarea pe sudeze / rolatoare).
    $expect = ['extrusion' => 'film-extrusion', 'converting' => 'bag-making'];
    $checkStep = function (array $st, string $where, ?array $link) use (&$sec, $machines, $s, $expect, $mlink, $glink, $useMachine, $useGroup) {
        $want = $expect[$st['kind'] ?? ''] ?? null;
        if (!empty($st['machineGroupId'])) {
            $g = machine_group($s, $st['machineGroupId']);
            if (!$g) {
                return;
            }
            $mem = machine_group_members($s, $g, fn($m) => in_array(FLEX_FAMILY, $m['families'] ?? [], true));
            verify_check($sec, (bool)$mem, 'error', $where . ': familia de utilaje „' . $g['name'] . '” nu are utilaje active din secția Ambalaje flexibile.', $glink($g));
            $bad = $want ? array_filter($mem, fn($m) => !in_array(machine_kind($m), [$want, 'other'], true)) : [];
            verify_check($sec, !$bad, 'warning', $where . ': familia „' . $g['name'] . '” conține și utilaje de alt tip ('
                . implode(', ', array_map(fn($m) => ($m['code'] ?? $m['name']) . ' · ' . MACHINE_KIND_NAMES[machine_kind($m)], array_slice($bad, 0, 4))) . ').', $glink($g));
            $useGroup($st['machineGroupId'], 'pași flexibile', fn($m) => in_array(FLEX_FAMILY, $m['families'] ?? [], true));
        } elseif (!empty($st['machineId']) && isset($machines[$st['machineId']])) {
            $m = $machines[$st['machineId']];
            verify_check($sec, in_array(FLEX_FAMILY, $m['families'] ?? [], true), 'warning', $where . ': utilajul ' . ($m['code'] ?? $m['name']) . ' nu are bifată secția Ambalaje flexibile.', $mlink($m));
            verify_check($sec, !$want || in_array(machine_kind($m), [$want, 'other'], true), 'warning', $where . ': pasul „' . $st['name'] . '” este pe utilajul ' . ($m['code'] ?? $m['name'])
                . ' (' . MACHINE_KIND_NAMES[machine_kind($m)] . ').', $mlink($m));
            $useMachine($m['id'], 'pași flexibile');
        }
    };
    foreach ($fams as $f) {
        foreach ($f['route'] ?? [] as $st) {
            $checkStep($st, 'Familia flexibilă „' . $f['name'] . '”, pasul „' . $st['name'] . '”', ['kind' => 'flexFamily', 'id' => $f['id'], 'name' => $f['name']]);
        }
    }
    foreach ($s['products'] ?? [] as $p) {
        foreach ($p['active'] && empty($p['colorOf']) && !empty($p['flex']['route']) ? $p['flex']['route'] : [] as $st) {
            $checkStep($st, $p['name'] . ' (traseu propriu), pasul „' . $st['name'] . '”', ['kind' => 'product', 'id' => $p['id'], 'name' => $p['name']]);
        }
    }
    // Familiile de utilaje: membri activi, un singur tip de utilaj, aceeași unitate de producție.
    foreach ($s['machineGroups'] ?? [] as $g) {
        if (($g['active'] ?? true) === false) {
            continue;
        }
        $mem = machine_group_members($s, $g);
        verify_check($sec, (bool)$mem, 'warning', 'Familia de utilaje „' . $g['name'] . '” nu are utilaje active.', $glink($g));
        $kinds = array_values(array_unique(array_filter(array_map('machine_kind', $mem), fn($k) => $k !== 'other')));
        verify_check($sec, count($kinds) <= 1, 'warning', 'Familia de utilaje „' . $g['name'] . '” amestecă tipuri diferite de utilaje ('
            . implode(', ', array_map(fn($k) => MACHINE_KIND_NAMES[$k], $kinds)) . '): media lor nu are sens.', $glink($g));
        $units = array_values(array_unique(array_map(fn($m) => $m['outputUnit'] ?? '—', array_filter($mem, fn($m) => is_numeric($m['hourlyOutput'] ?? null)))));
        verify_check($sec, count($units) <= 1, 'warning', 'Familia de utilaje „' . $g['name'] . '” are productivitatea în unități diferite (' . implode(', ', $units)
            . '): media se face doar pe utilajele cu unitatea produsului.', $glink($g));
    }
    // Utilajele folosite la preț: operatorii, consumul și productivitatea completate (altfel costul lor nu se calculează).
    foreach ($used as $id => $what) {
        $m = $machines[$id];
        if (!$m['active']) {
            continue;
        }
        $miss = [];
        is_numeric($m['operators'] ?? null) || $miss[] = 'operatorii';
        is_numeric($m['energyKw'] ?? null) || $miss[] = 'consumul';
        machine_is_injection($m) || (is_numeric($m['hourlyOutput'] ?? null) && $m['hourlyOutput'] > 0) || $miss[] = 'producția bună pe oră';
        verify_check($sec, !$miss, 'warning', 'Utilajul ' . ($m['code'] ?? $m['name']) . ' (folosit la ' . implode(', ', array_unique($what)) . '): lipsesc ' . implode(', ', $miss)
            . ' — costul lui de producție nu se poate calcula (se folosesc valorile produselor, dacă există).', $mlink($m));
    }
    // Codurile utilajelor: unice.
    $codes = array_count_values(array_filter(array_map(fn($m) => mb_strtoupper(trim((string)($m['code'] ?? ''))), $s['machines'] ?? [])));
    foreach ($codes as $code => $n) {
        verify_check($sec, $n === 1, 'warning', 'Codul de utilaj ' . $code . ' apare la ' . $n . ' utilaje.');
    }
    return verify_close($sec);
}

// ——— 3. Ofertele emise ————————————————————————————————————————————————————————————————————————

function verify_offers(array &$engines): array
{
    $sec = verify_section('offers', 'Ofertele emise', 'Totalurile fiecărei linii și ale ofertei, TVA-ul, clientul, ediția, reviziile și prețurile negociate; prețul de pe ofertă față de ediția ei.');
    $editions = array_column(rows('SELECT id, name FROM editions'), 'name', 'id');
    $all = rows('SELECT id, number, edition_id, parent_id, snapshot FROM offers');
    $ids = array_flip(array_column($all, 'id'));
    $numbers = array_flip(array_column($all, 'number'));
    foreach ($all as $row) {
        $o = decode($row['snapshot']);
        $n = $row['number'];
        $link = ['kind' => 'offer', 'id' => $row['id'], 'name' => $n];
        if (!verify_check($sec, is_array($o) && isset($o['lines']), 'error', 'Oferta ' . $n . ': conținut ilizibil.', $link)) {
            continue;
        }
        $vat = (float)($o['vat'] ?? 0);
        $retail = !empty($o['retail']);
        verify_check($sec, isset($editions[$row['edition_id']]), 'error', 'Oferta ' . $n . ': ediția politicii nu mai există.', $link);
        verify_check($sec, ($o['editionId'] ?? $row['edition_id']) === $row['edition_id'], 'error', 'Oferta ' . $n . ': ediția din document diferă de cea înregistrată.', $link);
        if (!empty($o['clientId'])) {
            verify_check($sec, client_get($o['clientId']) !== null, 'error', 'Oferta ' . $n . ': clientul nu mai există.', $link);
        }
        if (!empty($row['parent_id'])) {
            verify_check($sec, isset($ids[$row['parent_id']]), 'error', 'Oferta ' . $n . ': revizia anterioară nu există.', $link);
        }
        if (!empty($o['previousOfferNumber'])) {
            verify_check($sec, isset($numbers[$o['previousOfferNumber']]), 'warning', 'Oferta ' . $n . ': oferta anterioară ' . $o['previousOfferNumber'] . ' nu mai există.', $link);
        }
        $sum = ['totalNet' => 0.0, 'totalVat' => 0.0, 'totalGross' => 0.0];
        foreach ($o['lines'] as $l) {
            $q = (float)$l['quantity'];
            $up = (float)$l['unitPrice'];
            $ln = $n . ' · ' . $l['name'];
            verify_check($sec, $q > 0 && $up > 0, 'error', $ln . ': cantitate sau preț zero.', $link);
            if ($retail) {
                $g = money($up * $q);
                $net = money($g / (1 + $vat));
            } else {
                $net = money($up * $q);
                $g = money($net * (1 + $vat));
            }
            verify_check($sec, verify_eq($l['totalNet'], $net, 1e-12), 'error', $ln . ': valoarea fără TVA (' . verify_num($l['totalNet']) . ') nu este cantitate × preț (' . verify_num($net) . ').', $link);
            verify_check($sec, verify_eq($l['totalGross'], $g, 1e-12), 'error', $ln . ': valoarea cu TVA (' . verify_num($l['totalGross']) . ') este greșită (' . verify_num($g) . ').', $link);
            verify_check($sec, verify_eq($l['totalVat'], money($l['totalGross'] - $l['totalNet']), 1e-12), 'error', $ln . ': TVA-ul liniei este greșit.', $link);
            foreach ($sum as $k => $_) {
                $sum[$k] += (float)$l[$k];
            }
            if (!empty($l['negotiated'])) {
                $ng = $l['negotiated'];
                verify_check($sec, (float)$ng['price'] < (float)$ng['listPrice'], 'error', $ln . ': prețul negociat nu este sub prețul de listă.', $link);
                verify_check($sec, verify_eq((float)$ng['price'], $up, 1e-12), 'error', $ln . ': prețul negociat diferă de prețul de pe linie.', $link);
                verify_check($sec, abs(round((float)$ng['listPrice'] - (float)$ng['price'], 8) - (float)$ng['discount']) < 1e-6, 'error', $ln . ': reducerea negociată este calculată greșit.', $link);
                verify_check($sec, empty($ng['belowFloor']), 'warning', $ln . ': preț sub minimul permis (aprobat de administrator).', $link);
            } elseif (($l['kind'] ?? 'catalog') === 'catalog' && isset($editions[$row['edition_id']])) {
                // Prețul de pe ofertă = ce calculează ediția ei, cu aceleași condiții (adaosul clientului poate fi schimbat între timp).
                $eng = $engines[$row['edition_id']] ??= new Engine(decode(first('SELECT state FROM editions WHERE id=?', $row['edition_id'])['state']));
                $p = $eng->product($l['id']);
                if (verify_check($sec, $p !== null, 'warning', $ln . ': produsul nu mai există în ediția ofertei.', $link) && $p) {
                    $ctx = ['county' => $o['county'], 'segment' => $o['segment'], 'delivery' => $o['delivery'], 'quantity' => $q, 'packaging' => $l['packaging'] ?? null, 'accessory' => $l['accessory'] ?? null,
                        'fullPallet' => ($o['offerKind'] ?? 'custom') === 'general', 'clientRates' => !empty($o['clientId']) ? client_rates($o['clientId']) : []];
                    $x = $eng->priceForUnit($p, $ctx, $l['unit']);
                    verify_check($sec, $x['ok'] && verify_eq($x['display'], $up, 1e-9), 'warning', $ln . ': prețul ofertei (' . verify_num($up) . ') diferă de calculul ediției (' . ($x['ok'] ? verify_num($x['display']) : ($x['error'] ?? '—'))
                        . '). Posibil: adaosul clientului s-a schimbat după emitere.', $link);
                }
            }
        }
        foreach ($sum as $k => $v) {
            verify_check($sec, verify_eq($o[$k] ?? null, money($v), 1e-12), 'error', 'Oferta ' . $n . ': totalul ' . ['totalNet' => 'fără TVA', 'totalVat' => 'TVA', 'totalGross' => 'cu TVA'][$k]
                . ' (' . verify_num($o[$k] ?? null) . ') nu este suma liniilor (' . verify_num(money($v)) . ').', $link);
        }
    }
    return verify_close($sec);
}

// ——— 4. Clienți, portal, cereri, comenzi confirmate —————————————————————————————————————————————

function verify_clients(): array
{
    $sec = verify_section('clients', 'Clienți, portal și comenzi confirmate', 'Clienții (CUI unic, produse), conturile din portal, cererile clienților și comenzile confirmate din oferte.');
    $clients = [];
    foreach (rows("SELECT `key`, value FROM settings WHERE `key` LIKE 'client:%'") as $r) {
        $c = decode($r['value']);
        $clients[$c['id']] = $c;
    }
    $cuis = [];
    foreach ($clients as $c) {
        $link = ['kind' => 'client', 'id' => $c['id'], 'name' => $c['name'] ?? ''];
        verify_check($sec, trim((string)($c['name'] ?? '')) !== '', 'error', 'Client fără denumire (' . $c['id'] . ').', $link);
        $cui = preg_replace('/\D/', '', (string)($c['cui'] ?? ''));
        if ($cui !== '') {
            verify_check($sec, !isset($cuis[$cui]), 'warning', 'CUI-ul ' . $c['cui'] . ' apare la doi clienți: ' . ($cuis[$cui] ?? '') . ' și ' . $c['name'] . '.', $link);
            $cuis[$cui] = $c['name'];
        }
        // 2.14.0: ofertele se emit doar pentru clienții verificați la ANAF și cu adresa de livrare completă.
        $issues = client_offer_issues($c);
        verify_group($sec, !$issues, 'offerReady:' . implode('|', $issues), 'warning', 'Nu pot primi oferte până la completarea fișei: ' . implode('; ', $issues), $c['name'] ?? $c['id'], ['client', 'clienți']);
        $pids = array_column($c['products'] ?? [], 'id');
        verify_check($sec, count($pids) === count(array_unique($pids)), 'error', $c['name'] . ': produse ale clientului cu același identificator.', $link);
    }
    foreach (rows("SELECT `key`, value FROM settings WHERE `key` LIKE 'portal:%'") as $r) {
        $a = decode($r['value']);
        verify_check($sec, isset($clients[$a['clientId'] ?? '']), 'error', 'Cont de portal (' . ($a['email'] ?? '') . ') pentru un client inexistent.');
    }
    foreach (rows("SELECT `key`, value FROM settings WHERE `key` LIKE 'preq:%'") as $r) {
        $q = decode($r['value']);
        verify_check($sec, isset($clients[$q['clientId'] ?? '']), 'error', 'Cererea ' . ($q['number'] ?? '') . ' este a unui client inexistent.');
    }
    $offerIds = array_flip(array_column(rows('SELECT id FROM offers'), 'id'));
    foreach (rows("SELECT `key`, value FROM settings WHERE `key` LIKE 'order:%'") as $r) {
        $o = decode($r['value']);
        $label = 'Comanda confirmată din oferta ' . ($o['offerNumber'] ?? '');
        verify_check($sec, isset($offerIds[$o['offerId'] ?? '']), 'error', $label . ': oferta nu mai există.');
        if (!empty($o['clientId'])) {
            verify_check($sec, isset($clients[$o['clientId']]), 'error', $label . ': clientul nu mai există.');
        }
        foreach ($o['lines'] ?? [] as $l) {
            verify_check($sec, verify_eq($l['value'] ?? null, money((float)$l['quantity'] * (float)$l['unitPrice']), 1e-12), 'error', $label . ' · ' . $l['name'] . ': valoarea (' . verify_num($l['value'] ?? null)
                . ') nu este cantitate × preț.');
        }
    }
    return verify_close($sec);
}

// ——— 5. Achiziții ——————————————————————————————————————————————————————————————————————————————

function verify_procurement(?array $active): array
{
    $sec = verify_section('ach', 'Achiziții', 'Comenzile la furnizori (totaluri, curs, rezumatul listelor, recepții), prețurile furnizorilor, produsele și legăturile cu politica comercială.');
    if (!function_exists('ach_all')) {
        return verify_close($sec);
    }
    $sups = array_column(ach_all('sup'), null, 'id');
    $prods = array_column(ach_all('prod'), null, 'id');
    $cats = array_column(ach_categories(), null, 'id');
    $prices = array_column(ach_all('price'), null, 'id');
    $idx = ach_doc('oidx', []);
    $commercial = $active ? array_column($active['products'] ?? [], null, 'id') : [];
    foreach (ach_all('order') as $o) {
        $link = ['kind' => 'ach-order', 'id' => $o['id'], 'name' => $o['number']];
        $n = 'Comanda ' . $o['number'];
        verify_check($sec, isset($sups[$o['supplierId']]), 'error', $n . ': furnizorul nu există.', $link);
        $net = 0.0;
        $lineIds = [];
        foreach ($o['lines'] as $l) {
            $lineIds[$l['id']] = true;
            $ln = $n . ' · ' . $l['description'];
            verify_check($sec, isset($prods[$l['productId']]), 'error', $ln . ': produsul nu există.', $link);
            if (!empty($l['priceId'])) {
                verify_check($sec, isset($prices[$l['priceId']]), 'warning', $ln . ': prețul din care a pornit linia a fost șters.', $link);
            }
            verify_check($sec, (float)$l['qty'] > 0 || $o['status'] === 'ciorna', 'error', $ln . ': cantitate zero.', $link);
            $p = $prods[$l['productId']] ?? ['unit' => $l['unit']];
            $f = ach_disp_factor($l['dispPer'], $p);
            verify_check($sec, abs((float)$l['dispPrice'] / $f - (float)$l['unitPrice']) < 1e-6 * max(1, (float)$l['unitPrice']), 'error', $ln . ': prețul afișat (' . verify_num($l['dispPrice']) . ' / ' . $l['dispPer']
                . ') nu corespunde prețului pe unitate.', $link);
            if (!empty($l['packs'])) {
                verify_check($sec, abs((float)$l['packs'] * (float)$l['packQty'] - (float)$l['qty']) < 1e-6, 'error', $ln . ': ambalajele (' . verify_num($l['packs']) . ' × ' . verify_num($l['packQty']) . ') nu dau cantitatea ('
                    . verify_num($l['qty']) . ').', $link);
            }
            $net += (float)$l['qty'] * (float)$l['unitPrice'];
        }
        verify_check($sec, verify_eq($o['totalNet'], round($net, 2), 1e-12), 'error', $n . ': totalul (' . verify_num($o['totalNet']) . ') nu este suma liniilor (' . verify_num(round($net, 2)) . ').', $link);
        $eur = round(round($net, 2) * (float)$o['fxRate'] / max(0.0001, (float)($o['fxEur'] ?? ach_params()['eur'])), 2);
        verify_check($sec, verify_eq($o['totalEur'], $eur, 1e-12), 'error', $n . ': valoarea în EUR (' . verify_num($o['totalEur']) . ') nu corespunde cursului comenzii (' . verify_num($eur) . ').', $link);
        // Recepțiile: cantitatea primită pe linie = suma recepțiilor, pe linii existente.
        $rec = [];
        foreach ($o['receipts'] ?? [] as $r) {
            foreach ($r['lines'] as $rl) {
                verify_check($sec, isset($lineIds[$rl['orderLineId']]), 'error', $n . ': recepția ' . ($r['document'] ?? '') . ' are o linie care nu e în comandă.', $link);
                $rec[$rl['orderLineId']] = ($rec[$rl['orderLineId']] ?? 0) + (float)$rl['qty'];
            }
        }
        foreach ($o['lines'] as $l) {
            verify_check($sec, abs(round($rec[$l['id']] ?? 0, 6) - (float)($l['receivedQty'] ?? 0)) < 1e-6, 'error', $n . ' · ' . $l['description'] . ': cantitatea primită nu este suma recepțiilor.', $link);
        }
        // Rezumatul din liste (stare, total, poziții) = comanda.
        $row = $idx[$o['id']] ?? null;
        if (verify_check($sec, $row !== null, 'error', $n . ': lipsește din listele de comenzi.', $link)) {
            verify_check($sec, $row['status'] === $o['status'] && verify_eq($row['totalNet'], $o['totalNet'], 1e-12) && verify_eq($row['totalEur'], $o['totalEur'], 1e-12) && $row['lineCount'] === count($o['lines']),
                'error', $n . ': rezumatul din liste (stare, total) diferă de comandă.', $link);
        }
        if (!empty($o['approvedAt']) && in_array($o['status'], ['aprobata', 'trimisa', 'confirmata', 'receptie_partiala', 'receptionata', 'inchisa'], true) && empty($o['reapproval'])) {
            verify_check($sec, verify_eq((float)($o['approvedTotal'] ?? 0), (float)$o['totalNet'], 1e-9) || !empty($o['hasChanges']) || (float)$o['totalNet'] <= (float)$o['approvedTotal'] + 0.01,
                'error', $n . ': valoarea a crescut după aprobare fără o nouă aprobare.', $link);
        }
    }
    foreach ($idx as $id => $row) {
        verify_check($sec, ach_get('order', (string)$id) !== null, 'error', 'În listele de comenzi apare ' . ($row['number'] ?? $id) . ', care nu mai există.');
    }
    foreach ($prices as $x) {
        $p = $prods[$x['productId']] ?? null;
        $link = $p ? ['kind' => 'ach-product', 'id' => $p['id'], 'name' => $p['name']] : null;
        $label = ($p['name'] ?? 'Produs inexistent') . ' · ' . ($sups[$x['supplierId']]['name'] ?? 'furnizor inexistent');
        verify_check($sec, $p !== null && isset($sups[$x['supplierId']]), 'error', 'Preț de furnizor fără produs sau furnizor existent (' . $label . ').', $link);
        if (!$p) {
            continue;
        }
        $mode = $x['mode'] ?? 'buc';
        $ok = $mode === 'kg_buc' ? (float)($x['priceKg'] ?? 0) > 0 : (float)($x['price'] ?? 0) > 0;
        verify_check($sec, $ok, 'error', $label . ': preț zero sau lipsă.', $link);
        if (!empty($x['validTo']) && !empty($x['validFrom'])) {
            verify_check($sec, $x['validTo'] >= $x['validFrom'], 'error', $label . ': valabil până la o dată dinaintea începutului.', $link);
        }
        $last = 0.0;
        $lastPrice = is_numeric($x['price'] ?? null) ? (float)$x['price'] : null;
        foreach ($x['tiers'] ?? [] as $t) {
            verify_check($sec, (float)($t['min'] ?? 0) > $last, 'error', $label . ': treptele de cantitate nu sunt crescătoare.', $link);
            verify_check($sec, is_numeric($t['price'] ?? null) && $t['price'] > 0, 'error', $label . ': treaptă de cantitate fără preț.', $link);
            if ($lastPrice !== null && is_numeric($t['price'] ?? null)) {
                verify_check($sec, (float)$t['price'] <= $lastPrice + 1e-9, 'warning', $label . ': la o cantitate mai mare prețul treptei crește.', $link);
            }
            $last = (float)($t['min'] ?? 0);
            $lastPrice = is_numeric($t['price'] ?? null) ? (float)$t['price'] : $lastPrice;
        }
        // EUR pe unitate, recalculat independent din modul de preț (fără trepte, la cursul de azi).
        $kpu = ($p['unit'] ?? '') === 'kg' ? 1.0 : ((float)($p['weightG'] ?? 0) > 0 ? (float)$p['weightG'] / 1000 : null);
        $per = (float)($x['perQty'] ?? 1) ?: 1.0;
        $unit = $mode === 'kg_buc' ? ($kpu === null ? null : (float)$x['priceKg'] * $kpu + (float)($x['priceConv'] ?? 0) / 1000)
            : ($mode === 'kg' ? (($p['unit'] === 'kg') ? (float)$x['price'] / $per : ($kpu === null ? null : (float)$x['price'] / $per * $kpu)) : (float)$x['price'] / $per);
        $n = ach_normalize($x, $p);
        if ($unit !== null) {
            $exp = round($unit * ach_fx($x['currency'] ?? 'EUR') / ach_fx('EUR'), 6);
            verify_check($sec, verify_eq($n['eurUnit'], $exp, 1e-9), 'error', $label . ': prețul comparabil (' . verify_num($n['eurUnit']) . ' €/' . $p['unit'] . ') nu corespunde prețului ofertat (' . verify_num($exp) . ').', $link);
        } else {
            verify_check($sec, $n['eurUnit'] === null, 'error', $label . ': preț comparabil fără greutatea pe bucată.', $link);
        }
    }
    foreach ($prods as $p) {
        $link = ['kind' => 'ach-product', 'id' => $p['id'], 'name' => $p['name']];
        verify_check($sec, isset($cats[$p['categoryId']]), 'error', $p['name'] . ': categoria nu mai există.', $link);
        if (!empty($p['packQty'])) {
            verify_check($sec, (float)$p['packQty'] > 0, 'error', $p['name'] . ': cantitate pe ambalaj zero sau negativă.', $link);
        }
        if (!empty($p['policyRef']) && function_exists('ach_policy_item')) {
            $it = ach_policy_item($p['policyRef']);
            if (verify_check($sec, $it !== null, 'error', $p['name'] . ': prețul din politica comercială la care e legat nu mai există.', $link)) {
                $pol = ach_policy_price($p);
                verify_check($sec, $pol && empty($pol['error']), 'warning', $p['name'] . ': ' . ($pol['error'] ?? 'prețul din politică nu se poate calcula') . '.', $link);
            }
        }
        if (!empty($p['commercialProductId']) && $commercial) {
            verify_check($sec, isset($commercial[$p['commercialProductId']]), 'error', $p['name'] . ': produsul din politica comercială la care e legat nu există în ediția activă.', $link);
        }
    }
    foreach (ach_all('rfq') as $r) {
        verify_check($sec, isset($sups[$r['supplierId']]) && !array_diff($r['productIds'], array_keys($prods)), 'error', 'Cerere de ofertă către un furnizor sau pentru produse inexistente.');
    }
    foreach (ach_all('suser') as $a) {
        verify_check($sec, isset($sups[$a['supplierId']]), 'error', 'Cont din portalul furnizorilor (' . ($a['email'] ?? '') . ') pentru un furnizor inexistent.');
    }
    return verify_close($sec);
}

// ——— Cazurile pentru browser (același motor de calcul în browser și pe server) ————————————————————

function verify_parity_cases(array $s, int $max = 1200): array
{
    $e = new Engine($s);
    $county = $e->county('vrancea') ? 'vrancea' : ($s['counties'][0]['id'] ?? '');
    $far = $s['counties'] ? array_reduce($s['counties'], fn($a, $c) => !$a || $c['distance'] > $a['distance'] ? $c : $a)['id'] : $county;
    $ctxs = [['segment' => 'distributor', 'delivery' => 'exw', 'quantity' => 1000, 'county' => $county], ['segment' => 'retail', 'delivery' => 'truck', 'quantity' => 1000, 'county' => $far],
        ['segment' => 'large', 'delivery' => 'tir', 'quantity' => 20000, 'county' => $far], ['segment' => 'small', 'delivery' => 'pallex', 'quantity' => 3000, 'county' => $county],
        ['segment' => 'representative', 'delivery' => 'exw', 'quantity' => 100000, 'county' => $county]];
    $out = [];
    foreach ($s['products'] as $p) {
        if (!$p['active'] || !empty($p['colorOf'])) {
            continue;
        }
        foreach ($ctxs as $ctx) {
            $r = $e->price($p, $ctx);
            $out[] = ['id' => $p['id'], 'ctx' => $ctx, 'ok' => $r['ok'], 'net' => $r['ok'] ? $r['net'] : null, 'gross' => $r['ok'] ? $r['gross'] : null, 'error' => $r['ok'] ? null : ($r['error'] ?? '')];
            if (count($out) >= $max) {
                return $out;
            }
        }
    }
    return $out;
}

/** Rularea completă (administrator). */
function verify_run(array $u, ?string $editionId): array
{
    @set_time_limit(120);
    $t0 = microtime(true);
    $activeId = setting('active_edition');
    $ids = array_values(array_unique(array_filter([$activeId, $editionId])));
    $engines = [];
    $sections = [];
    $active = null;
    $parity = null;
    foreach ($ids as $id) {
        $ed = first('SELECT id, name, status, state FROM editions WHERE id=?', $id);
        if (!$ed) {
            continue;
        }
        $s = decode($ed['state']);
        $label = $ed['name'] . ($id === $activeId ? ' (activă)' : ' (' . ($ed['status'] === 'draft' ? 'în lucru' : 'publicată') . ')');
        $active ??= $id === $activeId ? $s : null;
        $sections[] = verify_prices($s, $label, $id);
        $sections[] = verify_links($s, $label, $id);
        $sections[] = verify_machines($s, $label, $id);
        if ($id === ($editionId ?: $activeId)) {
            $parity = ['editionId' => $id, 'cases' => verify_parity_cases($s)];
        }
    }
    $sections[] = verify_offers($engines);
    $sections[] = verify_clients();
    if (ach_role($u) !== null) {
        require_once __DIR__ . '/ach_api.php';
        $GLOBALS['ach_user'] = $u;
        $sections[] = verify_procurement($active);
    }
    $tot = ['checks' => 0, 'errors' => 0, 'warnings' => 0];
    foreach ($sections as $s) {
        foreach ($tot as $k => $_) {
            $tot[$k] += $s[$k];
        }
    }
    return ['at' => now_iso(), 'seconds' => round(microtime(true) - $t0, 2), 'totals' => $tot, 'sections' => $sections, 'parity' => $parity];
}

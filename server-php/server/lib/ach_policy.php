<?php
declare(strict_types=1);
/**
 * Prețul de achiziție față de politica comercială.
 * Fiecare material / produs din Achiziții se poate lega de prețul pe care politica comercială îl folosește la calcul:
 * preforma (tariful furnizorului folosit ca bază), materia primă a flexibilelor, un indice de materie primă, capacul,
 * ambalajele din Cheltuieli sau costul de achiziție al unui produs cumpărat. Comparația se face în EUR pe unitatea din Achiziții.
 * Politica de vânzare nu se schimbă singură: o comandă cu preț mai mare decât politica o aprobă doar administratorul,
 * iar analiza arată unde cumpărăm peste sau sub politică și cât ne costă.
 */

/** Toleranța față de politică (%): 0 = orice depășire cere aprobarea administratorului. */
function ach_policy_tolerance(): float
{
    return max(0.0, (float)(ach_cfg()['policyTolerance'] ?? 0));
}

/** Colegii de la achiziții văd prețul țintă din politică (setarea administratorului; implicit da). */
function ach_policy_visible(array $u): bool
{
    return ($u['role'] ?? '') === 'admin' || (ach_cfg()['showTarget'] ?? true) === true;
}

/** Cifrele unei legături anume: costul de achiziție al produselor comerciale („purchase:”) îl vede doar administratorul. */
function ach_policy_shows(array $u, ?string $ref): bool
{
    return ach_policy_visible($u) && (!str_starts_with((string)$ref, 'purchase:') || ($u['role'] ?? '') === 'admin');
}

function ach_policy_state(): ?array
{
    $pair = ach_commercial_engine();
    return $pair ? ['edition' => $pair[0]['name'] ?? '', 'engine' => $pair[1], 's' => $pair[1]->s] : null;
}

/** Lei pentru 1 EUR în politica comercială. */
function ach_policy_fx(array $st): float
{
    return (float)($st['s']['config']['fx'] ?? ach_params()['eur']) ?: ach_params()['eur'];
}

function ach_policy_norm(string $s): string
{
    return (string)preg_replace('/[^a-z0-9]/', '', clean_fold($s));
}

/**
 * Catalogul prețurilor din politică (pentru legare): ref, denumire, grupă, unitate ('1000 buc', 'kg', 'buc'), preț EUR pe unitate.
 * Prețurile sunt fără transport (transportul are calculul lui în politică).
 */
function ach_policy_catalog_for(?array $st): array
{
    if (!$st) {
        return [];
    }
    $s = $st['s'];
    $fx = ach_policy_fx($st);
    $eur = fn($v, $cur) => $v === null ? null : ((string)$cur === 'RON' ? (float)$v / $fx : (float)$v);
    $out = [];
    foreach ($s['preforms'] ?? [] as $p) {
        $price = null;
        $supplier = null;
        try {
            $c = $st['engine']->preformCost($p['id']);
            $price = round((float)$c['eur1000'], 6);
            $supplier = $c['supplier'] ?? null;
        } catch (Throwable) {
        }
        $label = 'Preformă ' . ach_fmt((float)$p['grams'], 2) . ' g ' . $p['neck'] . ' ' . $p['color'];
        $out['preform:' . $p['id']] = ['ref' => 'preform:' . $p['id'], 'label' => $label, 'group' => 'Preforme', 'unit' => '1000 buc', 'eur' => $price,
            'note' => $supplier ? 'baza din politică: ' . $supplier : null, 'grams' => (float)$p['grams'], 'neck' => $p['neck'], 'color' => $p['color']];
    }
    foreach ($s['flexSettings']['materials'] ?? [] as $m) {
        $out['flexmat:' . $m['id']] = ['ref' => 'flexmat:' . $m['id'], 'label' => 'Materie primă flexibile: ' . $m['name'], 'group' => 'Materii prime', 'unit' => 'kg',
            'eur' => isset($m['eurKg']) ? (float)$m['eurKg'] : null, 'name' => $m['name']];
    }
    foreach ($s['materialIndices'] ?? [] as $m) {
        $out['index:' . $m['id']] = ['ref' => 'index:' . $m['id'], 'label' => 'Indice materie primă: ' . $m['name'], 'group' => 'Materii prime', 'unit' => 'kg',
            'eur' => $eur($m['price'] ?? null, $m['currency'] ?? 'EUR'), 'name' => $m['name']];
    }
    foreach ($s['categories'] ?? [] as $fam => $c) {
        if (($c['materialEurKg'] ?? null) !== null) {
            $out['family:' . $fam] = ['ref' => 'family:' . $fam, 'label' => 'Materie primă comună: ' . ($c['name'] ?? $fam), 'group' => 'Materii prime', 'unit' => 'kg',
                'eur' => (float)$c['materialEurKg']];
        }
    }
    foreach ($s['caps'] ?? [] as $c) {
        $out['cap:' . $c['id']] = ['ref' => 'cap:' . $c['id'], 'label' => $c['name'], 'group' => 'Capace', 'unit' => 'buc', 'eur' => $eur($c['unitPrice'] ?? null, $c['currency'] ?? 'EUR')];
    }
    $cfg = $s['config'] ?? [];
    foreach (['bagPriceKg' => ['Folie pentru sac / husă', 'kg'], 'stretchPriceKg' => ['Folie stretch', 'kg'], 'trayPrice' => ['Tăviță de carton', 'buc'],
                 'palletPrice' => ['Palet', 'buc']] as $k => [$label, $unit]) {
        if (isset($cfg[$k])) {
            $out['config:' . $k] = ['ref' => 'config:' . $k, 'label' => 'Ambalare: ' . $label, 'group' => 'Ambalare (Cheltuieli)', 'unit' => $unit, 'eur' => $eur($cfg[$k], 'RON')];
        }
    }
    return $out;
}

/**
 * Catalogul folosit pentru legare: ediția activă (prețurile ei) plus elementele adăugate între timp în ediția de lucru
 * (2.20.1: ce se adaugă în politică apare imediat în Achiziții, chiar înainte de publicare; prețul vine din ediția de lucru).
 */
function ach_policy_catalog(): array
{
    static $cache = null;
    if ($cache !== null) {
        return $cache;
    }
    $out = ach_policy_catalog_for(ach_policy_state());
    $wid = setting('working_edition_v2');
    $aid = setting('active_edition');
    if ($wid && $wid !== $aid) {
        try {
            [$e, $engine] = edition_engine($wid);
            foreach (ach_policy_catalog_for(['edition' => $e['name'] ?? '', 'engine' => $engine, 's' => $engine->s]) as $ref => $item) {
                if (!isset($out[$ref])) {
                    $out[$ref] = $item + ['draft' => true, 'note' => trim(($item['note'] ?? '') . ' (ediția de lucru, încă nepublicată)')];
                }
            }
        } catch (Throwable) {
        }
    }
    return $cache = $out;
}

/** Ce reprezintă legătura (pentru afișare), chiar dacă nu are încă preț. */
function ach_policy_item(?string $ref): ?array
{
    return $ref ? (ach_policy_catalog()[$ref] ?? null) : null;
}

/**
 * Prețul din politică pentru un produs din Achiziții, în EUR pe unitatea lui (buc, kg…).
 * Legătura explicită (policyRef) sau, pentru produsele legate de un produs comercial cumpărat, costul de achiziție din politică.
 */
function ach_policy_price(array $proc): ?array
{
    $ref = $proc['policyRef'] ?? null;
    $item = ach_policy_item($ref);
    if ($item) {
        if ($item['eur'] === null) {
            return ['ref' => $ref, 'label' => $item['label'], 'eurUnit' => null, 'error' => 'Politica comercială nu are încă preț pentru acest element.'];
        }
        $kg = ach_kg_per_unit($proc);
        $perUnit = match ($item['unit']) {
            '1000 buc' => $proc['unit'] === 'buc' ? $item['eur'] / 1000 : ($proc['unit'] === 'kg' && ($item['grams'] ?? 0) > 0 ? $item['eur'] / $item['grams'] : null),
            'kg' => $proc['unit'] === 'kg' ? $item['eur'] : ($kg ? $item['eur'] * $kg : null),
            'buc' => $proc['unit'] === 'buc' ? $item['eur'] : null,
            default => null,
        };
        if ($perUnit === null) {
            return ['ref' => $ref, 'label' => $item['label'], 'eurUnit' => null,
                'error' => 'Unitățile nu se potrivesc (' . $item['unit'] . ' în politică, ' . ach_unit_label($proc['unit']) . ' în Achiziții); completează greutatea pe bucată.'];
        }
        return ['ref' => $ref, 'label' => $item['label'], 'eurUnit' => round($perUnit, 8), 'display' => $item['unit'] === '1000 buc' ? ach_money($item['eur']) . ' €/1.000 buc' : ach_fmt($item['eur'], 4) . ' €/' . $item['unit'], 'note' => $item['note'] ?? null];
    }
    if (!empty($proc['commercialProductId'])) {
        $c = ach_commercial_cost($proc);
        if ($c && $c['ok'] && $c['purchased'] && $c['purchase']) {
            $st = ach_policy_state();
            $eurUnit = $c['purchase'] / ($st ? ach_policy_fx($st) : ach_params()['eur']);
            return ['ref' => 'purchase:' . $c['productId'], 'label' => 'Cost de achiziție: ' . $c['name'], 'eurUnit' => round($eurUnit, 8),
                'display' => ach_fmt($c['purchase'], 4) . ' lei/' . ach_unit_label($proc['unit'])];
        }
    }
    return null;
}

/** Legătura propusă automat (preformă cu același gramaj, filet și culoare; materie primă cu același nume). */
function ach_policy_suggest(array $proc): ?array
{
    $cat = ach_get('cat', $proc['categoryId'] ?? '') ?? [];
    $attrs = $proc['attrs'] ?? [];
    $best = null;
    $score = 0;
    foreach (ach_policy_catalog() as $item) {
        $sc = 0;
        if (str_starts_with($item['ref'], 'preform:') && ($cat['code'] ?? '') === 'PF') {
            $g = (float)($proc['weightG'] ?? 0);
            if ($g <= 0 && preg_match('/(\d+(?:[.,]\d+)?)\s*g/u', $proc['name'], $m)) {
                $g = (float)str_replace(',', '.', $m[1]);
            }
            if ($g <= 0 || abs($g - $item['grams']) > 0.05) {
                continue;
            }
            $sc = 10;
            $neck = ach_policy_norm((string)($attrs['filet'] ?? ''));
            $name = ach_policy_norm($proc['name']);
            $in = ach_policy_norm((string)($item['neck'] ?? ''));
            $sc += $in !== '' && ($in === $neck || str_contains($name, $in)) ? 5 : -5;
            $color = ach_policy_norm((string)($attrs['culoare'] ?? ''));
            $ic = ach_policy_norm(explode('/', (string)($item['color'] ?? ''))[0]);
            $sc += ($color !== '' && str_contains(ach_policy_norm((string)($item['color'] ?? '')), $color)) || ($ic !== '' && str_contains($name, $ic))
                || (str_contains($name, 'transparent') && $ic === 'clar') ? 2 : 0;
        } elseif (isset($item['name']) && in_array($cat['code'] ?? '', ['MP', 'MB'], true)) {
            $poly = ach_policy_norm((string)($attrs['polimer'] ?? ''));
            $n = ach_policy_norm($item['name']);
            if ($n === '' || ($poly !== $n && !str_contains(ach_policy_norm($proc['name']), $n))) {
                continue;
            }
            $sc = $poly === $n ? 10 : 6;
        } else {
            continue;
        }
        if ($sc > $score) {
            [$best, $score] = [$item, $sc];
        }
    }
    return $best && $score >= 10 ? ['ref' => $best['ref'], 'label' => $best['label']] : null;
}

/** Linia comenzii față de politică: preț EUR / unitate, diferență %, peste politică (aprobă doar administratorul). */
function ach_line_policy(array $o, array $l): ?array
{
    $p = ach_get('prod', $l['productId']);
    $pol = $p ? ach_policy_price($p) : null;
    if (!$pol || $pol['eurUnit'] === null || $pol['eurUnit'] <= 0) {
        return $pol ? $pol + ['above' => false, 'diffPct' => null] : null;
    }
    $fxEur = (float)($o['fxEur'] ?? 0) ?: ach_params()['eur'];
    $mine = (float)$l['unitPrice'] * (float)($o['fxRate'] ?? 1) / $fxEur;
    $diff = ($mine - $pol['eurUnit']) / $pol['eurUnit'] * 100;
    $above = $mine > $pol['eurUnit'] * (1 + ach_policy_tolerance() / 100) * (1 + 1e-6);
    return $pol + ['lineEurUnit' => round($mine, 8), 'diffPct' => round($diff, 2), 'above' => $above];
}

/**
 * Liniile care cer aprobarea administratorului: peste politica de acum sau peste cea de la trimiterea la aprobare
 * (o legătură scoasă după trimitere nu ocolește regula) și liniile legate al căror preț din politică nu se poate calcula.
 */
function ach_order_policy_above(array $o, bool $pct = true): array
{
    $out = [];
    $tol = ach_policy_tolerance();
    foreach ($o['lines'] as $l) {
        $c = ach_line_policy($o, $l);
        $snap = $l['policySubmit'] ?? null;
        $above = $c && $c['above'];
        $diff = $above ? (float)$c['diffPct'] : null;
        if ($snap && ($snap['eurUnit'] ?? 0) > 0) {
            $fxEur = (float)($o['fxEur'] ?? 0) ?: ach_params()['eur'];
            $mine = (float)$l['unitPrice'] * (float)($o['fxRate'] ?? 1) / $fxEur;
            if ($mine > $snap['eurUnit'] * (1 + $tol / 100) * (1 + 1e-6)) {
                $above = true;
                $diff = max($diff ?? -INF, ($mine - $snap['eurUnit']) / $snap['eurUnit'] * 100);
            }
        }
        $unknown = !$above && (($c && $c['eurUnit'] === null) || (!$c && $snap && empty($snap['eurUnit'])));
        if ($above) {
            $out[] = $l['description'] . ($pct ? ' (+' . ach_fmt($diff, 1) . '%)' : '');
        } elseif ($unknown) {
            $out[] = $l['description'] . ' (prețul din politică nu se poate calcula)';
        }
    }
    return $out;
}

/** La trimiterea la aprobare: prețul din politică de atunci, pe fiecare linie legată. */
function ach_order_policy_mark(array &$o): void
{
    foreach ($o['lines'] as &$l) {
        $p = ach_get('prod', $l['productId']);
        $pol = $p ? ach_policy_price($p) : null;
        $l['policySubmit'] = $pol ? ['ref' => $pol['ref'], 'eurUnit' => $pol['eurUnit']] : null;
    }
    unset($l);
}

/** Ce vede utilizatorul: administratorul tot; colegii prețul țintă dacă setarea o permite, altfel doar semnalul. */
function ach_policy_public(?array $c, array $u): ?array
{
    if (!$c) {
        return null;
    }
    // Costul de achiziție al produselor comerciale rămâne doar al administratorului (ca în „Cost de achiziție”).
    if (ach_policy_shows($u, $c['ref'] ?? null)) {
        return $c;
    }
    return ['ref' => $c['ref'] ?? null, 'label' => $c['label'] ?? null, 'above' => $c['above'] ?? null, 'error' => $c['error'] ?? null, 'hidden' => true];
}

// ——— Analiza: achiziții față de politica comercială ——————————————————————————————————————————————

const ACH_RECO = [
    'discount' => 'Cere discount',
    'oferta' => 'Cere ofertă de la încă un furnizor',
    'renegociere' => 'Renegociază prețul',
    'sub' => 'Sub politică',
    'leaga' => 'Leagă de politica comercială',
];

/**
 * Pe fiecare material / produs: prețul din politică, cel mai bun preț activ, ultima achiziție, media perioadei,
 * diferența și impactul în euro (cât am plătit peste / sub politică), plus recomandarea pentru achiziții.
 */
function ach_policy_report(array $q, array $u): array
{
    $to = preg_match('/^\d{4}-\d{2}-\d{2}$/D', (string)($q['to'] ?? '')) ? $q['to'] : ach_today();
    $from = preg_match('/^\d{4}-\d{2}-\d{2}$/D', (string)($q['from'] ?? '')) ? $q['from'] : (new DateTimeImmutable($to))->modify('-6 month')->format('Y-m-d');
    if ($from > $to) {
        [$from, $to] = [$to, $from];
    }
    $vis = ach_policy_visible($u);
    $bought = [];
    foreach (ach_doc('oidx', []) as $r) {
        $day = ach_local($r['approvedAt']);
        if (!ach_counts_valid($r) || $day < $from || $day > $to) {
            continue;
        }
        $o = ach_get('order', $r['id']);
        $fxEur = (float)($o['fxEur'] ?? 0) ?: ach_params()['eur'];
        foreach ($o['lines'] ?? [] as $l) {
            $eurUnit = (float)$l['unitPrice'] * (float)($o['fxRate'] ?? 1) / $fxEur;
            $qty = (float)$l['qty'];
            $b = &$bought[$l['productId']];
            $b ??= ['qty' => 0.0, 'value' => 0.0, 'lines' => [], 'last' => null, 'orders' => 0];
            $b['qty'] += $qty;
            $b['value'] += $qty * $eurUnit;
            $b['orders']++;
            // Prețul din politică de la data aprobării (păstrat pe linie); altfel cel de acum.
            $b['lines'][] = [$qty, $eurUnit, $l['policy']['eurUnit'] ?? null];
            if (!$b['last'] || $day > $b['last']['date']) {
                $b['last'] = ['date' => $day, 'eurUnit' => round($eurUnit, 6), 'supplierId' => $o['supplierId'], 'supplierName' => ach_get('sup', $o['supplierId'])['name'] ?? '—', 'orderId' => $o['id'], 'number' => $o['number']];
            }
            unset($b);
        }
    }
    $prices = [];
    foreach (ach_all('price') as $x) {
        if ($x['status'] !== 'activ' || (!empty($x['validTo']) && $x['validTo'] < ach_today())) {
            continue;
        }
        $prices[$x['productId']][] = $x;
    }
    $rows = [];
    $tot = ['above' => 0, 'aboveImpact' => 0.0, 'below' => 0, 'belowImpact' => 0.0, 'linked' => 0, 'unlinked' => 0, 'value' => 0.0];
    foreach (ach_all('prod') as $p) {
        $b = $bought[$p['id']] ?? null;
        if (!$p['active'] && !$b) {
            continue;
        }
        $pol = ach_policy_price($p);
        $best = null;
        $sups = [];
        foreach ($prices[$p['id']] ?? [] as $x) {
            $n = ach_normalize($x, $p)['eurUnit'];
            $sups[$x['supplierId']] = true;
            if ($n !== null && (!$best || $n < $best['eurUnit'])) {
                $best = ['eurUnit' => round($n, 6), 'supplierId' => $x['supplierId'], 'supplierName' => ach_get('sup', $x['supplierId'])['name'] ?? '—', 'display' => ach_price_text($x, $p),
                    'since' => substr((string)($x['validFrom'] ?? $x['createdAt'] ?? ''), 0, 10)];
            }
        }
        if (!$pol && !$b && !$best) {
            continue;
        }
        $pEur = $pol['eurUnit'] ?? null;
        $avg = $b && $b['qty'] > 0 ? $b['value'] / $b['qty'] : null;
        // Impactul pe fiecare linie: plătit peste (sau sub) politica de la aprobare (pentru liniile vechi, cea de acum).
        $impact = $over = $under = null;
        if ($b && $pEur) {
            $over = $under = 0.0;
            foreach ($b['lines'] as [$qty, $eu, $pl]) {
                $dv = $qty * ($eu - ($pl ?: $pEur));
                $dv > 0 ? $over += $dv : $under += $dv;
            }
            [$impact, $over, $under] = [round($over + $under, 2), round($over, 2), round($under, 2)];
        }
        $ref = $avg ?? ($best['eurUnit'] ?? null);
        $diff = $pEur && $ref ? round(($ref - $pEur) / $pEur * 100, 2) : null;
        $bestDiff = $pEur && $best ? round(($best['eurUnit'] - $pEur) / $pEur * 100, 2) : null;
        $lastDiff = $pEur && $b && $b['last'] ? round(($b['last']['eurUnit'] - $pEur) / $pEur * 100, 2) : null;
        // Peste politică: cel mai bun preț activ, ultima achiziție sau media perioadei (oricare depășește).
        $tol = ach_policy_tolerance();
        $above = $pEur && (($bestDiff !== null && $bestDiff > $tol + 1e-4) || ($lastDiff !== null && $lastDiff > $tol + 1e-4) || ($diff !== null && $diff > $tol + 1e-4));
        $reco = [];
        if (!$pol) {
            $reco[] = 'leaga';
        }
        if ($above) {
            $reco[] = 'discount';
        }
        if (count($sups) <= 1 && ($b || $best)) {
            $reco[] = 'oferta';
        }
        $age = $best && $best['since'] ? (int)((strtotime(ach_today()) - strtotime($best['since'])) / 86400) : null;
        if ($age !== null && $age > 180) {
            $reco[] = 'renegociere';
        }
        if ($pEur && $diff !== null && $diff < -0.01 && !$above) {
            $reco[] = 'sub';
        }
        if ($pol) {
            $tot['linked']++;
        } elseif ($b) {
            $tot['unlinked']++;
        }
        if ($above) {
            $tot['above']++;
        } elseif ($pEur && $diff !== null && $diff < 0) {
            $tot['below']++;
        }
        $rv = $pol ? ach_policy_shows($u, $pol['ref']) : $vis;
        if ($rv) {
            $tot['aboveImpact'] += (float)$over;
            $tot['belowImpact'] += (float)$under;
        }
        $tot['value'] += $b['value'] ?? 0;
        $rows[] = ['productId' => $p['id'], 'name' => $p['name'], 'code' => $p['code'] ?? null, 'unit' => $p['unit'], 'categoryName' => ach_get('cat', $p['categoryId'])['name'] ?? '—',
            'policy' => $pol ? ($rv ? $pol : ['label' => $pol['label'], 'hidden' => true]) : null, 'best' => $best, 'suppliers' => count($sups),
            'qty' => $b['qty'] ?? 0, 'value' => round($b['value'] ?? 0, 2), 'avgEurUnit' => $avg !== null ? round($avg, 6) : null, 'last' => $b['last'] ?? null,
            'diffPct' => $rv ? $diff : null, 'bestDiffPct' => $rv ? $bestDiff : null, 'lastDiffPct' => $rv ? $lastDiff : null, 'impact' => $rv ? $impact : null, 'over' => $rv ? $over : null, 'under' => $rv ? $under : null, 'above' => (bool)$above, 'priceAgeDays' => $age,
            'reco' => $reco];
    }
    // Întâi ce ne costă cel mai mult peste politică, apoi restul după valoarea cumpărată.
    usort($rows, fn($a, $b) => [$b['above'], $b['over'] ?? 0, $b['value']] <=> [$a['above'], $a['over'] ?? 0, $a['value']]);
    if (!$vis) {
        $tot['aboveImpact'] = null;
        $tot['belowImpact'] = null;
    } else {
        $tot['aboveImpact'] = round($tot['aboveImpact'], 2);
        $tot['belowImpact'] = round($tot['belowImpact'], 2);
    }
    $tot['value'] = round($tot['value'], 2);
    return ['from' => $from, 'to' => $to, 'rows' => $rows, 'totals' => $tot, 'visible' => $vis, 'edition' => ach_policy_state()['edition'] ?? null, 'recoLabels' => ACH_RECO];
}

// ——— Cereri de ofertă / discount către furnizori ——————————————————————————————————————————————————

/** Cererile deschise pentru un furnizor (portalul le arată la „Prețurile mele”, cu „Propuneți preț”). */
function ach_rfq_open(string $supplierId): array
{
    $out = [];
    foreach (ach_all('rfq') as $r) {
        if ($r['supplierId'] === $supplierId && $r['until'] >= ach_today()) {
            $out[] = $r;
        }
    }
    usort($out, fn($a, $b) => strcmp($b['createdAt'], $a['createdAt']));
    return $out;
}

function ach_rfq_allows(string $supplierId, string $productId): bool
{
    foreach (ach_rfq_open($supplierId) as $r) {
        if (in_array($productId, $r['productIds'], true)) {
            return true;
        }
    }
    return false;
}

/**
 * Cerere de ofertă sau de discount: pe e-mail (cu link în portal, dacă furnizorul are cont) sau text de copiat.
 * Furnizorul răspunde cu o propunere de preț, care devine valabilă doar după ce o acceptă achizițiile.
 */
function ach_rfq_send(array $b, array $u): array
{
    $kind = ($b['kind'] ?? '') === 'discount' ? 'discount' : 'oferta';
    $products = [];
    foreach (array_slice(is_array($b['productIds'] ?? null) ? $b['productIds'] : [], 0, 30) as $id) {
        $p = ach_get('prod', (string)$id);
        if ($p) {
            $products[$p['id']] = $p;
        }
    }
    if (!$products) {
        fail('Alege cel puțin un produs.');
    }
    $supplierIds = array_slice(array_unique(is_array($b['supplierIds'] ?? null) ? $b['supplierIds'] : []), 0, 15);
    if (!$supplierIds) {
        fail('Alege cel puțin un furnizor.');
    }
    $message = ach_text($b, 'message', 3000) ?? '';
    $mode = ($b['mode'] ?? 'email') === 'manual' ? 'manual' : 'email';
    require_once __DIR__ . '/mail.php';
    if ($mode === 'email' && !smtp_config()['configured']) {
        fail('E-mailul nu este configurat (E-mail & documente). Folosește varianta cu textul copiat.', 409);
    }
    $until = (new DateTimeImmutable(ach_today()))->modify('+30 day')->format('Y-m-d');
    $recipients = fn(array $s) => array_values(array_unique(array_filter(array_merge([$s['email'] ?? null],
        array_map(fn($c) => !empty($c['getsOrders']) ? ($c['email'] ?? null) : null, $s['contacts'] ?? [])))));
    // Întâi verificăm toți furnizorii, ca să nu plece doar o parte din e-mailuri.
    $sups = [];
    foreach ($supplierIds as $sid) {
        $s = ach_need_doc('sup', (string)$sid, 'Furnizorul nu există.');
        if ($mode === 'email' && !$recipients($s)) {
            fail('Furnizorul ' . $s['name'] . ' nu are adresă de e-mail. Completează-o în fișa lui sau folosește textul copiat.');
        }
        $sups[] = $s;
    }
    $results = [];
    $failed = [];
    foreach ($sups as $s) {
        $list = [];
        foreach ($products as $p) {
            $cur = ach_active_price($s['id'], $p['id']);
            $list[] = '- ' . $p['name'] . (($cur['supplierCode'] ?? null) ? ' (codul dvs. ' . $cur['supplierCode'] . ')' : '') . ($cur ? ': prețul actual ' . ach_price_text($cur, $p) : '');
        }
        $hasAccount = false;
        foreach (ach_all('suser') as $a) {
            $hasAccount = $hasAccount || ($a['supplierId'] === $s['id'] && $a['active'] && !empty($a['password']));
        }
        $intro = $kind === 'discount'
            ? 'Vă rugăm să analizați un discount la prețurile de mai jos, în funcție de cantitățile pe care le comandăm.'
            : 'Vă rugăm să ne transmiteți cea mai bună ofertă pentru produsele de mai jos.';
        $text = trim(($message !== '' ? $message : 'Bună ziua,') . "\n\n" . $intro . "\n" . implode("\n", $list) . "\n\n"
            . ($hasAccount ? 'Puteți propune prețurile direct în portalul furnizorilor, la „Prețurile mele” (cererea este valabilă până la ' . ach_date_ro($until) . ').'
                : 'Vă rugăm să ne răspundeți la acest e-mail cu prețurile și condițiile (cantitate minimă, termen de livrare, valabilitate).')
            . "\n\nMulțumim,\n" . $u['name'] . "\n" . ach_cfg()['company']['name']);
        $to = $recipients($s);
        if ($mode === 'email') {
            $body = ach_mail_body($kind === 'discount' ? 'Cerere de discount' : 'Cerere de ofertă', ($kind === 'discount' ? 'Cerere de discount · ' : 'Cerere de ofertă · ') . ach_cfg()['company']['name'],
                [$text], $hasAccount ? 'Propuneți prețurile în portal' : null, $hasAccount ? ach_supplier_url('/preturi') : null);
            // Un e-mail refuzat nu anulează cererile deja trimise (altfel, la reîncercare, ceilalți l-ar primi de două ori).
            try {
                ach_send_mail($to, ($kind === 'discount' ? 'Cerere de discount' : 'Cerere de ofertă') . ' - ' . ach_cfg()['company']['name'], $body, [], ach_user_email($u['id']));
            } catch (ApiError $e) {
                $failed[] = $s['name'] . ': ' . $e->getMessage();
                continue;
            }
        }
        ach_put('rfq', ['id' => uuid(), 'supplierId' => $s['id'], 'productIds' => array_keys($products), 'kind' => $kind, 'message' => $message, 'until' => $until,
            'createdAt' => now_iso(), 'createdBy' => $u['id'], 'createdByName' => $u['name']]);
        ach_log('supplier', $s, 'cerere', ($kind === 'discount' ? 'Cerere de discount' : 'Cerere de ofertă') . ' (' . ($mode === 'email' ? 'e-mail către ' . implode(', ', $to) : 'text copiat') . '): '
            . implode(', ', array_map(fn($p) => $p['name'], $products)), true);
        ach_put('sup', $s);
        foreach ($products as $p) {
            ach_log('product', $p, 'cerere', ($kind === 'discount' ? 'Cerere de discount la ' : 'Cerere de ofertă la ') . $s['name']);
            ach_put('prod', $p);
            $products[$p['id']] = ach_get('prod', $p['id']);
        }
        $results[] = ['supplierId' => $s['id'], 'supplierName' => $s['name'], 'to' => $to, 'text' => $text, 'portal' => $hasAccount];
    }
    if (!$results && $failed) {
        fail('Cererea nu a putut fi trimisă. ' . implode(' ', $failed), 502);
    }
    return ['mode' => $mode, 'sent' => $results, 'failed' => $failed];
}

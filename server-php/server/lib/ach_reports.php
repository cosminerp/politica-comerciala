<?php
declare(strict_types=1);
/** Achiziții — panoul Acasă, rapoarte, exporturi CSV, căutare, setări, date demonstrative și transfer. */

function ach_months_back(int $n): array
{
    $months = [];
    $d = new DateTimeImmutable(substr(ach_today(), 0, 7) . '-01');
    for ($i = $n - 1; $i >= 0; $i--) {
        $months[$d->modify("-$i month")->format('Y-m')] = 0.0;
    }
    return $months;
}

function ach_counts_valid(array $o): bool
{
    // Valoarea comandată: comenzile aprobate (inclusiv cele întoarse la reaprobare), fără anulate și respinse.
    return !empty($o['approvedAt']) && !in_array($o['status'], ['anulata', 'respinsa', 'ciorna'], true);
}

function ach_dashboard(): array
{
    $idx = ach_doc('oidx', []);
    $today = ach_today();
    $soon = (new DateTimeImmutable($today))->modify('+14 day')->format('Y-m-d');
    $month = substr($today, 0, 7);
    $k = ['deAprobat' => 0, 'ciorne' => 0, 'deTrimis' => 0, 'neconfirmate' => 0, 'inLivrare' => 0, 'intarziate' => 0, 'modificari' => 0, 'propuneri' => 0, 'valoareLuna' => 0.0, 'expira' => 0,
        'bat' => 0];
    $lists = ['aprobare' => [], 'intarziate' => [], 'livrari' => [], 'actiuni' => []];
    $months = ach_months_back(6);
    foreach ($idx as $o) {
        $s = $o['status'];
        $due = $o['confirmedDate'] ?: $o['requestedDate'];
        $k['deAprobat'] += $s === 'asteapta_aprobare' ? 1 : 0;
        $k['ciorne'] += in_array($s, ['ciorna', 'respinsa'], true) ? 1 : 0;
        $k['deTrimis'] += $s === 'aprobata' ? 1 : 0;
        $k['neconfirmate'] += $s === 'trimisa' ? 1 : 0;
        $open = in_array($s, ACH_OPEN, true);
        $k['inLivrare'] += $open ? 1 : 0;
        $late = $open && $due && $due < $today;
        $k['intarziate'] += $late ? 1 : 0;
        $changes = $o['hasChanges'] && !in_array($s, ['anulata', 'inchisa'], true);
        $k['modificari'] += $changes ? 1 : 0;
        $k['bat'] += ach_order_in_view($o, 'bat') ? 1 : 0;
        if (ach_counts_valid($o)) {
            $m = ach_local($o['approvedAt'], 'Y-m');
            $k['valoareLuna'] += $m === $month ? (float)$o['totalEur'] : 0;
            if (isset($months[$m])) {
                $months[$m] += (float)$o['totalEur'];
            }
        }
        if ($s === 'asteapta_aprobare') {
            $lists['aprobare'][] = $o;
        }
        if ($late) {
            $lists['intarziate'][] = $o;
        }
        if ($open && $due && $due >= $today && $due <= $soon) {
            $lists['livrari'][] = $o;
        }
        if (in_array($s, ['aprobata', 'respinsa'], true) || $changes) {
            $lists['actiuni'][] = $o;
        }
    }
    $sorter = fn($key, $dir = 1) => fn($a, $b) => $dir * strcmp((string)($a[$key] ?? ''), (string)($b[$key] ?? ''));
    usort($lists['aprobare'], $sorter('submittedAt'));
    usort($lists['intarziate'], fn($a, $b) => strcmp($a['confirmedDate'] ?: $a['requestedDate'], $b['confirmedDate'] ?: $b['requestedDate']));
    usort($lists['livrari'], fn($a, $b) => strcmp($a['confirmedDate'] ?: $a['requestedDate'], $b['confirmedDate'] ?: $b['requestedDate']));
    usort($lists['actiuni'], $sorter('updatedAt', -1));
    foreach ($lists as $name => $l) {
        $lists[$name] = array_map('ach_order_row_public', array_slice($l, 0, $name === 'livrari' ? 10 : 8));
    }
    $props = [];
    foreach (ach_all('price') as $x) {
        if ($x['status'] === 'propus') {
            $k['propuneri']++;
            $props[] = $x;
        }
        if ($x['status'] === 'activ' && !empty($x['validTo']) && $x['validTo'] <= $soon) {
            $k['expira']++;
        }
    }
    usort($props, fn($a, $b) => strcmp($a['createdAt'], $b['createdAt']));
    $lists['propuneri'] = array_values(array_filter(array_map('ach_price_view', array_slice($props, 0, 8))));
    $lists['activitate'] = array_slice(array_map(fn($e) => array_diff_key($e, ['by' => 1]), ach_doc('feed', [])), 0, 12);
    $k['valoareLuna'] = round($k['valoareLuna'], 2);
    // Față de politica comercială (ultimele 6 luni): ce cumpărăm peste politică, ca achizițiile să ceară discount sau oferte.
    $k['pestePolitica'] = 0;
    $k['pestePoliticaEur'] = null;
    $lists['politica'] = [];
    if (function_exists('ach_policy_report') && isset($GLOBALS['ach_user'])) {
        $rep = ach_policy_report([], $GLOBALS['ach_user']);
        $k['pestePolitica'] = $rep['totals']['above'];
        $k['pestePoliticaEur'] = $rep['totals']['aboveImpact'];
        $lists['politica'] = array_slice(array_values(array_filter($rep['rows'], fn($r) => $r['above'])), 0, 6);
    }
    return ['kpi' => $k, 'lists' => $lists, 'months' => array_map(fn($v) => round($v, 2), $months), 'fx' => ach_params()];
}

function ach_reports(array $q): array
{
    $to = preg_match('/^\d{4}-\d{2}-\d{2}$/D', (string)($q['to'] ?? '')) ? $q['to'] : ach_today();
    $from = preg_match('/^\d{4}-\d{2}-\d{2}$/D', (string)($q['from'] ?? '')) ? $q['from'] : (new DateTimeImmutable(substr($to, 0, 7) . '-01'))->modify('-11 month')->format('Y-m-d');
    if ($from > $to) {
        [$from, $to] = [$to, $from];
    }
    $months = [];
    for ($d = new DateTimeImmutable(substr($from, 0, 7) . '-01'); $d->format('Y-m-d') <= $to && count($months) < 60; $d = $d->modify('+1 month')) {
        $months[$d->format('Y-m')] = 0.0;
    }
    $bySup = [];
    $byCat = [];
    $diffs = [];
    $orders = 0;
    $tol = (float)ach_cfg()['tolerance'] / 100;
    foreach (ach_doc('oidx', []) as $r) {
        $day = ach_local($r['approvedAt']);
        if (!ach_counts_valid($r) || $day < $from || $day > $to) {
            continue;
        }
        $orders++;
        $m = substr($day, 0, 7);
        if (isset($months[$m])) {
            $months[$m] += (float)$r['totalEur'];
        }
        $s = $r['supplierId'];
        $bySup[$s] ??= ['supplierId' => $s, 'name' => ach_get('sup', $s)['name'] ?? '—', 'value' => 0.0, 'orders' => 0];
        $bySup[$s]['value'] += (float)$r['totalEur'];
        $bySup[$s]['orders']++;
        $o = ach_get('order', $r['id']);
        if (!$o) {
            continue;
        }
        $ratio = (float)$o['totalNet'] > 0 ? (float)$o['totalEur'] / (float)$o['totalNet'] : 0;
        $inv = [];
        $bad = [];
        foreach ($o['receipts'] as $rc) {
            foreach ($rc['lines'] as $rl) {
                if ($rl['invoicePrice'] !== null) {
                    $inv[$rl['orderLineId']][] = (float)$rl['invoicePrice'];
                }
                if (!$rl['conform']) {
                    $bad[$rl['orderLineId']] = ($bad[$rl['orderLineId']] ?? 0) + 1;
                }
            }
        }
        foreach ($o['lines'] as $l) {
            $p = ach_get('prod', $l['productId']);
            $cid = $p['categoryId'] ?? '';
            $byCat[$cid] ??= ['categoryId' => $cid, 'name' => ach_get('cat', $cid)['name'] ?? 'Fără categorie', 'value' => 0.0];
            $byCat[$cid]['value'] += (float)$l['qty'] * (float)$l['unitPrice'] * $ratio;
            if (in_array($o['status'], ['receptie_partiala', 'receptionata', 'inchisa'], true)) {
                $qd = (float)($l['receivedQty'] ?? 0) - (float)$l['qty'];
                $avg = isset($inv[$l['id']]) ? array_sum($inv[$l['id']]) / count($inv[$l['id']]) : null;
                $pd = $avg !== null ? $avg - (float)$l['unitPrice'] : 0;
                $qtyIssue = abs($qd) > max(1e-9, (float)$l['qty'] * $tol) || ($o['status'] !== 'receptie_partiala' && abs($qd) > 1e-9);
                if ($qtyIssue || abs($pd) > 1e-6 || isset($bad[$l['id']])) {
                    $diffs[] = ['orderId' => $o['id'], 'number' => $o['number'], 'supplierName' => $bySup[$s]['name'], 'description' => $l['description'], 'unit' => $l['unit'],
                        'qty' => (float)$l['qty'], 'received' => (float)($l['receivedQty'] ?? 0), 'qtyDiff' => round($qd, 6),
                        'priceDiffPct' => $avg !== null && (float)$l['unitPrice'] > 0 ? round($pd / (float)$l['unitPrice'] * 100, 2) : null, 'nonconform' => $bad[$l['id']] ?? 0];
                }
            }
        }
    }
    $perf = ach_supplier_performance();
    foreach ($bySup as $sid => &$x) {
        $x['value'] = round($x['value'], 2);
        $x['perf'] = $perf[$sid] ?? null;
    }
    unset($x);
    foreach ($byCat as &$x) {
        $x['value'] = round($x['value'], 2);
    }
    unset($x);
    usort($bySup, fn($a, $b) => $b['value'] <=> $a['value']);
    usort($byCat, fn($a, $b) => $b['value'] <=> $a['value']);
    // Evoluția prețurilor: prima și ultima valoare din perioadă, pentru fiecare preț (EUR / unitate, la cursul din momentul respectiv).
    $changes = [];
    foreach (ach_all('price') as $x) {
        $first = null;
        $last = null;
        $before = null;
        foreach ($x['history'] ?? [] as $h) {
            $d = ach_local($h['at']);
            if ($d < $from) {
                $before = $h;
            } elseif ($d <= $to) {
                $first ??= $before ?? $h;
                $last = $h;
            }
        }
        if (!$first || !$last || $first === $last) {
            continue;
        }
        $a = (float)$first['normEurUnit'];
        $b = (float)$last['normEurUnit'];
        if ($a <= 0 || abs($a - $b) < 1e-9) {
            continue;
        }
        $p = ach_get('prod', $x['productId']);
        $changes[] = ['productId' => $x['productId'], 'productName' => $p['name'] ?? '—', 'unit' => $p['unit'] ?? '', 'supplierName' => ach_get('sup', $x['supplierId'])['name'] ?? '—',
            'from' => $a, 'to' => $b, 'pct' => round(($b - $a) / $a * 100, 1), 'date' => $last['at']];
    }
    usort($changes, fn($x, $y) => abs($y['pct']) <=> abs($x['pct']));
    return ['from' => $from, 'to' => $to, 'months' => array_map(fn($v) => round($v, 2), $months), 'total' => round(array_sum($months), 2), 'orders' => $orders,
        'bySupplier' => array_slice($bySup, 0, 15), 'byCategory' => $byCat, 'priceChanges' => array_slice($changes, 0, 30), 'differences' => array_slice($diffs, 0, 50)];
}

// ——— Export CSV ————————————————————————————————————————————————————————————————————————————————

function ach_csv(string $name, array $head, array $rows): never
{
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="ELECTRIC-achizitii-' . $name . '-' . ach_today() . '.csv"');
    $f = fopen('php://output', 'w');
    fwrite($f, "\xEF\xBB\xBF");
    // Celulele care încep cu =, +, - sau @ ar fi interpretate ca formule în Excel.
    $safe = fn($v) => is_string($v) && $v !== '' && str_contains('=+-@', $v[0]) ? "'" . $v : $v;
    fputcsv($f, $head, ';', '"', '');
    foreach ($rows as $r) {
        fputcsv($f, array_map(fn($v) => is_float($v) ? str_replace('.', ',', (string)round($v, 6)) : (is_bool($v) ? ($v ? 'da' : 'nu') : $safe($v)), $r), ';', '"', '');
    }
    fclose($f);
    exit;
}

function ach_export(string $type): never
{
    switch ($type) {
        case 'produse':
            $rows = [];
            foreach (ach_products_list(['active' => 'all']) as $p) {
                $attrs = [];
                foreach ((array)$p['attrs'] as $k => $v) {
                    $attrs[] = $k . ': ' . $v;
                }
                $rows[] = [$p['code'], $p['name'], $p['categoryName'], $p['unit'], $p['weightG'] !== null ? (float)$p['weightG'] : null, $p['packName'], $p['packQty'], $p['palletQty'], $p['moq'],
                    $p['codComercial'], $p['codWinmentor'], implode('; ', $attrs), $p['active']];
            }
            ach_csv('produse', ['Cod', 'Denumire', 'Categorie', 'UM', 'Greutate g/UM', 'Ambalaj', 'Cant./ambalaj', 'Cant./palet', 'MOQ', 'Cod comercial', 'Cod WinMentor', 'Atribute', 'Activ'], $rows);
        case 'furnizori':
            ach_csv('furnizori', ['Denumire', 'CUI', 'Reg. com.', 'Țară', 'Regim TVA', 'Localitate', 'Adresă', 'E-mail comenzi', 'Telefon', 'Monedă', 'Termen plată (zile)', 'Condiții livrare', 'Termen livrare (zile)', 'Activ'],
                array_map(fn($s) => [$s['name'], $s['cui'] ?? '', $s['regCom'] ?? '', $s['country'] ?? '', $s['vatRegime'] ?? 'RO', $s['city'] ?? '', $s['address'] ?? '', $s['email'] ?? '', $s['phone'] ?? '', $s['currency'] ?? 'EUR', $s['paymentDays'] ?? null,
                    $s['deliveryTerms'] ?? '', $s['leadDays'] ?? null, $s['active']], ach_suppliers_list(['active' => 'all'])));
        case 'preturi':
            ach_csv('preturi', ['Produs', 'Cod', 'UM', 'Furnizor', 'Cod furnizor', 'Preț ofertat', 'Monedă', 'EUR/kg', 'EUR/UM', 'MOQ', 'Termen (zile)', 'Valabil de la', 'Valabil până la', 'Preferat'],
                array_map(fn($r) => [$r['productName'], $r['productCode'], $r['productUnit'], $r['supplierName'], $r['supplierCode'], $r['display'], $r['currency'], $r['normEurKg'], $r['normEurUnit'],
                    $r['moq'], $r['leadDays'], $r['validFrom'], $r['validTo'], !empty($r['preferred'])], ach_prices_list(['status' => 'activ'])));
        case 'comenzi':
            $rows = array_values(ach_doc('oidx', []));
            usort($rows, fn($a, $b) => strcmp($b['createdAt'], $a['createdAt']));
            ach_csv('comenzi', ['Număr', 'Furnizor', 'Stare', 'Monedă', 'Valoare fără TVA', 'Valoare EUR', 'Creată', 'Aprobată', 'Trimisă', 'Livrare solicitată', 'Livrare confirmată'],
                array_map(fn($r) => [$r['number'], ach_get('sup', $r['supplierId'])['name'] ?? '—', ach_status_label($r['status']), $r['currency'], (float)$r['totalNet'], (float)$r['totalEur'],
                    ach_local($r['createdAt'], 'Y-m-d H:i'), ach_local($r['approvedAt'], 'Y-m-d H:i'), ach_local($r['sentAt'], 'Y-m-d H:i'), $r['requestedDate'], $r['confirmedDate']], $rows));
        case 'linii':
            $rows = [];
            $idx = array_values(ach_doc('oidx', []));
            usort($idx, fn($a, $b) => strcmp($b['createdAt'], $a['createdAt']));
            foreach ($idx as $r) {
                $o = ach_get('order', $r['id']);
                foreach ($o['lines'] ?? [] as $l) {
                    $p = ach_get('prod', $l['productId']);
                    $rows[] = [$o['number'], ach_status_label($o['status']), ach_get('sup', $o['supplierId'])['name'] ?? '—', $p['code'] ?? null, $p['codWinmentor'] ?? null, $l['description'],
                        (float)$l['qty'], ach_unit_label($l['unit']), (float)$l['dispPrice'], $l['dispPer'], $o['currency'], round((float)$l['qty'] * (float)$l['unitPrice'], 2),
                        (float)($l['receivedQty'] ?? 0), $l['clientRef']];
                }
            }
            ach_csv('linii-comenzi', ['Comandă', 'Stare', 'Furnizor', 'Cod produs', 'Cod WinMentor', 'Produs', 'Cantitate', 'UM', 'Preț', 'Per', 'Monedă', 'Valoare', 'Recepționat', 'Pentru'], $rows);
    }
    fail('Tip de export necunoscut.', 404);
}

// ——— Căutare ————————————————————————————————————————————————————————————————————————————————

function ach_search(string $q): array
{
    $q = mb_strtolower(trim($q));
    if (mb_strlen($q) < 2) {
        return ['results' => []];
    }
    $res = [];
    foreach (ach_all('sup') as $s) {
        if (str_contains(mb_strtolower($s['name'] . ' ' . ($s['cui'] ?? '')), $q) && count(array_filter($res, fn($r) => $r['type'] === 'furnizor')) < 6) {
            $res[] = ['type' => 'furnizor', 'id' => $s['id'], 'title' => $s['name'], 'sub' => $s['city'] ?? ''];
        }
    }
    foreach (ach_all('prod') as $p) {
        if (str_contains(mb_strtolower($p['name'] . ' ' . ($p['code'] ?? '') . ' ' . ($p['codComercial'] ?? '')), $q) && count(array_filter($res, fn($r) => $r['type'] === 'produs')) < 8) {
            $res[] = ['type' => 'produs', 'id' => $p['id'], 'title' => $p['name'], 'sub' => trim(($p['code'] ? $p['code'] . ' · ' : '') . (ach_get('cat', $p['categoryId'])['name'] ?? ''))];
        }
    }
    foreach (ach_doc('oidx', []) as $o) {
        if (str_contains(mb_strtolower($o['number']), $q) && count(array_filter($res, fn($r) => $r['type'] === 'comanda')) < 6) {
            $res[] = ['type' => 'comanda', 'id' => $o['id'], 'title' => $o['number'], 'sub' => ach_get('sup', $o['supplierId'])['name'] ?? '', 'status' => ach_status_label($o['status'])];
        }
    }
    return ['results' => $res];
}

// ——— Setări ————————————————————————————————————————————————————————————————————————————————

function ach_settings_get(): array
{
    $users = [];
    $roles = ach_roles();
    foreach (rows('SELECT id,username,name,role,active FROM users ORDER BY name') as $u) {
        $users[] = $u + ['ach' => ach_me($u)['role'], 'only' => ach_only($u), 'email' => $roles[$u['id']]['email'] ?? ''];
    }
    $demo = 0;
    foreach (['sup', 'prod'] as $k) {
        foreach (ach_all($k) as $x) {
            $demo += !empty($x['demo']) ? 1 : 0;
        }
    }
    require_once __DIR__ . '/mail.php';
    return ['cfg' => ach_cfg(), 'params' => ach_params(), 'users' => $users, 'mail' => smtp_config()['configured'], 'demoCount' => $demo, 'categories' => ach_categories()];
}

function ach_settings_save(array $b): array
{
    $c = ach_doc('cfg', []);
    $usd = ach_num($b, 'fxUsd', 'curs USD');
    if ($usd !== null) {
        if ($usd <= 0 || $usd > 100) {
            fail('Cursul USD trebuie să fie pozitiv.');
        }
        if (abs($usd - (float)($c['fxUsd'] ?? 0)) > 1e-9) {
            $c = array_replace($c, ['fxUsd' => $usd, 'fxDate' => ach_today(), 'fxSource' => 'manual']);
        }
    }
    $prefix = ach_kind($b, 'prefix', 'prefix', 'Prefixul comenzilor', 12);
    if ($prefix !== null) {
        if (!preg_match('/^[A-Z0-9]{1,12}$/D', $prefix)) {
            fail('Prefixul comenzilor: doar litere mari și cifre.');
        }
        $c['prefix'] = $prefix;
    }
    foreach (['paymentDays' => [0, 365, 'termenul de plată'], 'tolerance' => [0, 50, 'toleranța la recepție']] as $k => [$min, $max, $label]) {
        $v = ach_num($b, $k, $label);
        if ($v !== null) {
            if ($v < $min || $v > $max) {
                fail('Valoare invalidă pentru ' . $label . '.');
            }
            $c[$k] = $k === 'paymentDays' ? (int)$v : $v;
        }
    }
    // Cine vede prețul țintă din politica comercială: decide doar administratorul platformei.
    if (array_key_exists('showTarget', $b) && (($GLOBALS['ach_user']['role'] ?? '') === 'admin')) {
        $c['showTarget'] = ach_bool($b, 'showTarget');
    }
    if (array_key_exists('conditions', $b)) {
        $c['conditions'] = (string)ach_text($b, 'conditions', 4000);
    }
    if (array_key_exists('mailCc', $b)) {
        $cc = ach_kind($b, 'mailCc', 'email', 'Copie la fiecare comandă', 250) ?? '';
        $c['mailCc'] = $cc;
    }
    if (isset($b['deliveryPoints']) && is_array($b['deliveryPoints'])) {
        $c['deliveryPoints'] = array_values(array_filter(array_map(fn($p) => ['name' => mb_substr(clean_field('text', $p['name'] ?? '', 'Punct de livrare'), 0, 120),
            'address' => mb_substr(clean_field('street', $p['address'] ?? '', 'Adresa punctului de livrare'), 0, 400)],
            array_slice(array_filter($b['deliveryPoints'], 'is_array'), 0, 20)), fn($p) => $p['name'] !== '' || $p['address'] !== ''));
    }
    if (isset($b['company']) && is_array($b['company'])) {
        $co = ach_cfg()['company'];
        $kinds = ['name' => ['company', 'Denumirea firmei'], 'cui' => ['cui', 'CUI'], 'regCom' => ['regcom', 'Nr. Reg. Com.'], 'address' => ['street', 'Adresa firmei'],
            'phone' => ['phone', 'Telefonul firmei'], 'email' => ['email', 'E-mailul firmei'], 'site' => ['url', 'Site']];
        foreach (array_keys($co) as $k) {
            if (array_key_exists($k, $b['company'])) {
                [$kind, $label] = $kinds[$k] ?? ['text', $k];
                $co[$k] = mb_substr(clean_field($kind, $b['company'][$k], $label), 0, 250);
            }
        }
        if (trim($co['name']) === '') {
            fail('Completează denumirea firmei.');
        }
        $c['company'] = $co;
    }
    ach_set_doc('cfg', $c);
    return ['cfg' => ach_cfg()];
}

/** Cursul USD de la BNR (EUR vine din politica comercială și nu se schimbă de aici). */
function ach_settings_fx(): array
{
    $ctx = stream_context_create(['http' => ['timeout' => 10, 'user_agent' => 'ELECTRIC-Achizitii/2']]);
    $xml = @file_get_contents('https://www.bnr.ro/nbrfxrates.xml', false, $ctx);
    $doc = $xml ? @simplexml_load_string($xml) : false;
    if (!$doc) {
        fail('Nu am putut citi cursul de pe bnr.ro. Introdu cursul USD manual.', 502);
    }
    $rates = [];
    $date = null;
    foreach ($doc->Body->Cube ?? [] as $cube) {
        $date = (string)$cube['date'];
        foreach ($cube->Rate as $r) {
            $rates[(string)$r['currency']] = (float)$r / ((float)($r['multiplier'] ?? 1) ?: 1);
        }
    }
    if (empty($rates['USD'])) {
        fail('BNR nu a întors cursul USD. Introdu cursul manual.', 502);
    }
    return ach_tx(function () use ($rates, $date) {
        ach_set_doc('cfg', array_replace(ach_doc('cfg', []), ['fxUsd' => round($rates['USD'], 4), 'fxDate' => $date ?: ach_today(), 'fxSource' => 'BNR']));
        return ['fxUsd' => round($rates['USD'], 4), 'bnrEur' => isset($rates['EUR']) ? round($rates['EUR'], 4) : null, 'date' => $date];
    });
}

/** Rolul unui coleg în achiziții (administratorul platformei din „Echipă & acces”). */
function ach_role_set(array $u, array $b): array
{
    admin($u);
    $id = (string)($b['id'] ?? '');
    $target = first('SELECT id,name,role FROM users WHERE id=?', $id) ?? fail('Cont inexistent.', 404);
    $role = $b['role'] ?? null;
    if ($role !== null && !isset(ACH_ROLES[$role])) {
        fail('Rol necunoscut.');
    }
    $email = trim((string)($b['email'] ?? ''));
    if ($email !== '' && !ach_email_ok($email)) {
        fail('Adresa de e-mail pentru notificări nu este validă.');
    }
    $roles = ach_doc('roles', []);
    $only = ($b['only'] ?? false) === true && $target['role'] !== 'admin';
    $roles[$id] = ['role' => $target['role'] === 'admin' ? 'admin' : $role, 'only' => $only, 'email' => $email];
    if ($roles[$id]['role'] === null && $email === '' && !$only) {
        unset($roles[$id]);
    }
    ach_set_doc('roles', $roles);
    $GLOBALS['ach_roles'] = null;
    // Schimbarea accesului se aplică imediat: sesiunile colegului se închid.
    if ($id !== $u['id']) {
        sql('DELETE FROM sessions WHERE user_id=?', $id);
    }
    audit($u, 'Acces achiziții', $target['name'] . ' → ' . (ACH_ROLES[$roles[$id]['role'] ?? ''] ?? 'fără acces') . ($only ? ' (doar achiziții)' : ''));
    return ['ok' => true];
}

// ——— Date demonstrative ——————————————————————————————————————————————————————————————————————————

function ach_demo_load(array $u): array
{
    foreach (ach_all('sup') as $s) {
        if (!empty($s['demo'])) {
            fail('Datele demonstrative sunt deja încărcate.');
        }
    }
    ach_seed_categories();
    $cat = array_column(array_values(ach_all('cat')), 'id', 'code');
    $ago = fn(int $days) => gmdate('Y-m-d\TH:i:s.000\Z', time() - $days * 86400);
    $date = fn(int $days) => (new DateTimeImmutable(ach_today()))->modify(($days >= 0 ? '+' : '') . $days . ' day')->format('Y-m-d');
    $sup = function (array $d) {
        $s = $d + ['id' => uuid(), 'country' => 'România', 'vatRegime' => 'RO', 'currency' => 'EUR', 'paymentDays' => 30, 'active' => true, 'demo' => true, 'contacts' => [], 'events' => [],
            'cui' => null, 'regCom' => null, 'address' => null, 'phone' => null, 'website' => null, 'deliveryTerms' => null, 'leadDays' => null, 'minOrder' => null, 'tags' => null, 'notes' => null,
            'createdAt' => now_iso(), 'updatedAt' => now_iso()];
        ach_put('sup', $s);
        return $s['id'];
    };
    $S = [
        'pol' => $sup(['name' => 'Demo Polimeri SRL', 'cui' => 'RO00000001', 'city' => 'Ploiești', 'email' => 'comenzi@demo-polimeri.example', 'phone' => '+40 700 000 001', 'deliveryTerms' => 'Franco Focșani', 'leadDays' => 7, 'tags' => 'granule, LDPE, HDPE',
            'contacts' => [['id' => uuid(), 'name' => 'Ana Demo', 'role' => 'Vânzări', 'email' => 'ana@demo-polimeri.example', 'phone' => '+40 700 000 011', 'getsOrders' => true, 'notes' => null]]]),
        'rec' => $sup(['name' => 'Demo Reciclare SRL', 'cui' => 'RO00000002', 'city' => 'Buzău', 'email' => 'vanzari@demo-reciclare.example', 'currency' => 'RON', 'deliveryTerms' => 'Ridicare de la depozit', 'leadDays' => 3, 'tags' => 'rLDPE, regranulat']),
        'pre' => $sup(['name' => 'Demo Preforme SA', 'cui' => 'RO00000003', 'city' => 'Bacău', 'email' => 'office@demo-preforme.example', 'deliveryTerms' => 'Franco Focșani', 'leadDays' => 14, 'tags' => 'preforme, capace',
            'contacts' => [['id' => uuid(), 'name' => 'Mihai Demo', 'role' => 'Key account', 'email' => 'mihai@demo-preforme.example', 'phone' => '+40 700 000 033', 'getsOrders' => true, 'notes' => null]]]),
        'mb' => $sup(['name' => 'Demo Masterbatch GmbH', 'country' => 'Germania', 'vatRegime' => 'UE', 'city' => 'Leipzig', 'email' => 'orders@demo-masterbatch.example', 'deliveryTerms' => 'DAP Focșani', 'leadDays' => 21, 'paymentDays' => 45, 'tags' => 'masterbatch, aditivi']),
        'et' => $sup(['name' => 'Demo Etichete SRL', 'cui' => 'RO00000005', 'city' => 'Brașov', 'email' => 'comenzi@demo-etichete.example', 'leadDays' => 10, 'tags' => 'sleeve, etichete']),
        'car' => $sup(['name' => 'Demo Carton SRL', 'cui' => 'RO00000006', 'city' => 'Focșani', 'email' => 'office@demo-carton.example', 'currency' => 'RON', 'deliveryTerms' => 'Franco Focșani', 'leadDays' => 5, 'tags' => 'tuburi, cutii, paleți']),
    ];
    $prod = function (array $d) {
        $p = $d + ['id' => uuid(), 'active' => true, 'demo' => true, 'weightG' => null, 'packName' => null, 'packQty' => null, 'palletQty' => null, 'moq' => null, 'codComercial' => null,
            'codWinmentor' => null, 'commercialProductId' => null, 'notes' => null, 'events' => [], 'createdAt' => now_iso(), 'updatedAt' => now_iso()];
        $p['attrs'] = (object)($d['attrs'] ?? []);
        ach_put('prod', $p);
        return $p['id'];
    };
    $P = [
        'ldpe' => $prod(['code' => 'MP-LDPE-01', 'name' => 'LDPE film, MFI 0,3', 'categoryId' => $cat['MP'], 'unit' => 'kg', 'packName' => 'sac 25 kg', 'packQty' => 25, 'palletQty' => 1375, 'moq' => 1375, 'attrs' => ['polimer' => 'LDPE', 'mfi' => 0.3, 'densitate' => 0.923, 'ambalare' => 'Sac 25 kg', 'contact_alimentar' => 'Da']]),
        'hdpe' => $prod(['code' => 'MP-HDPE-01', 'name' => 'HDPE suflare, MFI 0,35', 'categoryId' => $cat['MP'], 'unit' => 'kg', 'packName' => 'sac 25 kg', 'packQty' => 25, 'palletQty' => 1375, 'attrs' => ['polimer' => 'HDPE', 'mfi' => 0.35, 'ambalare' => 'Sac 25 kg', 'contact_alimentar' => 'Da']]),
        'rldpe' => $prod(['code' => 'MP-RLDPE-N', 'name' => 'rLDPE Negru regranulat', 'categoryId' => $cat['MP'], 'unit' => 'kg', 'packName' => 'big bag', 'packQty' => 1000, 'attrs' => ['polimer' => 'rLDPE Negru', 'ambalare' => 'Big bag', 'contact_alimentar' => 'Nu']]),
        'pet' => $prod(['code' => 'MP-PET-01', 'name' => 'PET granule, IV 0,80', 'categoryId' => $cat['MP'], 'unit' => 'kg', 'packName' => 'octabină', 'packQty' => 1100, 'attrs' => ['polimer' => 'PET', 'ambalare' => 'Octabină', 'contact_alimentar' => 'Da']]),
        'mbn' => $prod(['code' => 'MB-NEGRU', 'name' => 'Masterbatch negru PE', 'categoryId' => $cat['MB'], 'unit' => 'kg', 'packName' => 'sac 25 kg', 'packQty' => 25, 'attrs' => ['tip' => 'Masterbatch negru', 'culoare' => 'Negru', 'suport' => 'PE', 'doza' => 3]]),
        'mbv' => $prod(['code' => 'MB-VERDE', 'name' => 'Masterbatch verde PE', 'categoryId' => $cat['MB'], 'unit' => 'kg', 'packName' => 'sac 25 kg', 'packQty' => 25, 'attrs' => ['tip' => 'Masterbatch culoare', 'culoare' => 'Verde', 'cod_culoare' => 'RAL 6018', 'suport' => 'PE', 'doza' => 2]]),
        'pf24' => $prod(['code' => 'PF-24-1881', 'name' => 'Preformă 24 g PCO1881 transparentă', 'categoryId' => $cat['PF'], 'unit' => 'buc', 'weightG' => 24, 'packName' => 'octabină', 'packQty' => 12000, 'palletQty' => 12000, 'moq' => 48000, 'attrs' => ['filet' => 'PCO1881', 'culoare' => 'Transparent', 'material' => 'PET virgin']]),
        'pf41' => $prod(['code' => 'PF-41-38', 'name' => 'Preformă 41 g BRC38 transparentă', 'categoryId' => $cat['PF'], 'unit' => 'buc', 'weightG' => 41, 'packName' => 'octabină', 'packQty' => 7000, 'attrs' => ['filet' => 'BRC38', 'culoare' => 'Transparent', 'material' => 'rPET 25%']]),
        'cap' => $prod(['code' => 'CM-28-ALB', 'name' => 'Capac 28 mm PCO1881 alb', 'categoryId' => $cat['CM'], 'unit' => 'buc', 'weightG' => 2.1, 'packName' => 'cutie', 'packQty' => 5000, 'attrs' => ['tip' => 'Capac cu garanție', 'filet' => 'PCO1881', 'culoare' => 'Alb', 'material' => 'HDPE']]),
        'slv' => $prod(['code' => 'ET-SLV-1L', 'name' => 'Sleeve PETG flacon 1 L', 'categoryId' => $cat['ET'], 'unit' => 'buc', 'packName' => 'rolă', 'packQty' => 10000, 'attrs' => ['tip' => 'Sleeve termocontractabil', 'material' => 'PETG', 'latime' => 190, 'inaltime' => 150, 'culori' => 6, 'pentru' => 'Client Demo - flacon 1 L']]),
        'tub' => $prod(['code' => 'TC-76-460', 'name' => 'Tub carton Ø76 × 460 mm', 'categoryId' => $cat['TC'], 'unit' => 'buc', 'weightG' => 180, 'packName' => 'palet', 'packQty' => 600, 'attrs' => ['diam_int' => 76, 'perete' => 4, 'lungime' => 460, 'utilizare' => 'Saci menajeri pe rolă']]),
        'cut' => $prod(['code' => 'AM-CUT-604040', 'name' => 'Cutie carton 600×400×400, 5 straturi', 'categoryId' => $cat['AM'], 'unit' => 'buc', 'packName' => 'balot', 'packQty' => 25, 'attrs' => ['tip' => 'Cutie carton', 'dimensiuni' => '600×400×400', 'calitate' => 'carton 5 straturi']]),
        'pal' => $prod(['code' => 'AM-PAL-EUR', 'name' => 'Palet EUR 1200×800', 'categoryId' => $cat['AM'], 'unit' => 'buc', 'attrs' => ['tip' => 'Palet EUR', 'dimensiuni' => '1200×800×144']]),
    ];
    // Prețuri, cu istoric pe ultimele luni ca să se vadă evoluția.
    $price = function (string $sid, string $pid, array $d, array $history = [], bool $preferred = false) use ($ago, $u) {
        $p = ach_get('prod', $pid);
        $base = $d + ['perQty' => 1, 'price' => null, 'priceKg' => null, 'priceConv' => null, 'tiers' => [], 'moq' => null, 'leadDays' => null, 'validTo' => null];
        $x = null;
        foreach (array_merge($history, [[0, []]]) as $i => [$months, $vals]) {
            $vals += $base;
            $at = $ago($months * 30 + 3 * (count($history) - $i));
            if ($x === null) {
                $x = ['id' => uuid(), 'supplierId' => $sid, 'productId' => $pid, 'status' => 'activ', 'preferred' => $preferred, 'transportIncl' => true, 'deliveryTerms' => null, 'supplierCode' => null,
                    'notes' => null, 'baseId' => null, 'approvedBy' => $u['id'], 'createdAt' => $at, 'history' => []];
            }
            $x = array_replace($x, array_intersect_key($vals, array_flip(['mode', 'price', 'perQty', 'priceKg', 'priceConv', 'currency', 'tiers', 'moq', 'leadDays', 'validTo'])),
                ['validFrom' => ach_local($at), 'updatedAt' => $at]);
            $n = ach_normalize($x, $p);
            $x['history'][] = ['at' => $at, 'mode' => $x['mode'], 'price' => $x['price'], 'perQty' => $x['perQty'], 'priceKg' => $x['priceKg'], 'priceConv' => $x['priceConv'], 'currency' => $x['currency'],
                'normEurKg' => $n['eurKg'], 'normEurUnit' => $n['eurUnit'], 'source' => 'manual', 'note' => $i === 0 ? 'Preț introdus' : 'Preț actualizat', 'by' => 'Demo', 'validFrom' => ach_local($at)];
        }
        ach_put('price', $x);
        return $x['id'];
    };
    $pr = [];
    $pr['pol-ldpe'] = $price($S['pol'], $P['ldpe'], ['mode' => 'kg', 'price' => 1.38, 'currency' => 'EUR', 'moq' => 1375], [[8, ['price' => 1.29]], [5, ['price' => 1.33]], [2, ['price' => 1.41]]], true);
    $pr['pol-hdpe'] = $price($S['pol'], $P['hdpe'], ['mode' => 'kg', 'price' => 1.31, 'currency' => 'EUR'], [[6, ['price' => 1.24]], [3, ['price' => 1.27]]], true);
    $price($S['rec'], $P['ldpe'], ['mode' => 'kg', 'price' => 6.65, 'currency' => 'RON', 'validTo' => $date(10)], [[4, ['price' => 6.4]]]);
    $pr['rec-rldpe'] = $price($S['rec'], $P['rldpe'], ['mode' => 'kg', 'price' => 4.25, 'currency' => 'RON'], [[7, ['price' => 3.9]], [3, ['price' => 4.1]]], true);
    $price($S['pol'], $P['pet'], ['mode' => 'kg', 'price' => 1120, 'perQty' => 1000, 'currency' => 'EUR'], [[5, ['price' => 1090]]], true);
    $pr['mb-mbn'] = $price($S['mb'], $P['mbn'], ['mode' => 'kg', 'price' => 1.95, 'currency' => 'EUR', 'leadDays' => 21], [[6, ['price' => 1.89]]], true);
    $pr['mb-mbv'] = $price($S['mb'], $P['mbv'], ['mode' => 'kg', 'price' => 3.40, 'currency' => 'EUR'], [], true);
    $pr['pre-pf24'] = $price($S['pre'], $P['pf24'], ['mode' => 'kg_buc', 'priceKg' => 1.18, 'priceConv' => 7.5, 'currency' => 'EUR', 'moq' => 48000], [[9, ['priceKg' => 1.06, 'priceConv' => 7.2]], [5, ['priceKg' => 1.12, 'priceConv' => 7.2]], [2, ['priceKg' => 1.21, 'priceConv' => 7.5]]], true);
    $price($S['pre'], $P['pf41'], ['mode' => 'buc', 'price' => 58.4, 'perQty' => 1000, 'currency' => 'EUR'], [[4, ['price' => 56.9]]], true);
    $pr['pre-cap'] = $price($S['pre'], $P['cap'], ['mode' => 'buc', 'price' => 9.6, 'perQty' => 1000, 'currency' => 'EUR'], [[6, ['price' => 9.9]]], true);
    $pr['et-slv'] = $price($S['et'], $P['slv'], ['mode' => 'buc', 'price' => 14.2, 'perQty' => 1000, 'currency' => 'EUR', 'leadDays' => 10], [], true);
    $pr['car-tub'] = $price($S['car'], $P['tub'], ['mode' => 'buc', 'price' => 2.15, 'currency' => 'RON'], [[5, ['price' => 1.98]]], true);
    $price($S['car'], $P['cut'], ['mode' => 'buc', 'price' => 4.6, 'currency' => 'RON'], [], true);
    $pr['car-pal'] = $price($S['car'], $P['pal'], ['mode' => 'buc', 'price' => 58, 'currency' => 'RON'], [[3, ['price' => 55]]], true);
    // Propunere de preț de la furnizor, în așteptare.
    ach_put('price', ['id' => uuid(), 'supplierId' => $S['pre'], 'productId' => $P['cap'], 'status' => 'propus', 'baseId' => $pr['pre-cap'], 'mode' => 'buc', 'price' => 10.1, 'perQty' => 1000,
        'priceKg' => null, 'priceConv' => null, 'currency' => 'EUR', 'tiers' => [], 'moq' => null, 'leadDays' => null, 'validFrom' => $date(7), 'validTo' => null, 'transportIncl' => true,
        'deliveryTerms' => null, 'supplierCode' => null, 'notes' => 'Ajustare după creșterea prețului la HDPE.', 'preferred' => false, 'proposedBy' => null, 'proposedByName' => 'Mihai Demo',
        'createdAt' => now_iso(), 'updatedAt' => now_iso(), 'history' => []]);
    // Comenzi în diferite stări.
    $mk = function (string $sid, array $lines, string $status, int $daysAgo, ?int $reqDays) use ($u, $ago, $date) {
        $o = ach_order_create(['supplierId' => $sid, 'lines' => $lines, 'demo' => true, 'requestedDate' => $reqDays === null ? null : $date($reqDays)], $u);
        $at = $ago($daysAgo);
        $o['createdAt'] = $at;
        $o['events'] = [];
        $steps = [['aprobare_cerere', 'Trimisă la aprobare', false], ['aprobare', 'Aprobată', false], ['trimitere', 'Trimisă pe e-mail la furnizor', true], ['confirmare', 'Confirmată de furnizor', true]];
        $reached = ['ciorna' => -1, 'asteapta_aprobare' => 0, 'aprobata' => 1, 'trimisa' => 2][$status] ?? 3;
        $o['events'][] = ['at' => $at, 'by' => $u['id'], 'kind' => 'user', 'actor' => 'Demo', 'action' => 'creare', 'message' => 'Comandă creată', 'visible' => false];
        for ($i = 0; $i <= $reached; $i++) {
            array_unshift($o['events'], ['at' => $at, 'by' => $u['id'], 'kind' => 'user', 'actor' => 'Demo', 'action' => $steps[$i][0], 'message' => $steps[$i][1], 'visible' => $steps[$i][2]]);
        }
        $o['status'] = $status;
        if ($status !== 'ciorna') {
            $o['submittedAt'] = $at;
        }
        if ($reached >= 1) {
            $o = array_replace($o, ['approvedBy' => $u['id'], 'approvedAt' => $at, 'approvedTotal' => $o['totalNet']]);
        }
        if ($reached >= 2) {
            $o = array_replace($o, ['sentAt' => $at, 'sentTo' => 'demo', 'token' => bin2hex(random_bytes(32))]);
        }
        if ($reached >= 3) {
            $o = array_replace($o, ['confirmedAt' => $at, 'confirmedDate' => $o['requestedDate'], 'confirmedByName' => 'Furnizor demo']);
        }
        return $o;
    };
    $receipt = function (array &$o, string $doc, int $daysAgo, ?float $qty = null) use ($u, $date) {
        $o['receipts'][] = ['id' => uuid(), 'docType' => 'aviz', 'docNumber' => $doc, 'docDate' => $date(-$daysAgo), 'receivedAt' => $date(-$daysAgo), 'receivedBy' => $u['id'], 'receivedByName' => 'Demo',
            'notes' => null, 'createdAt' => now_iso(), 'lines' => array_map(fn($l) => ['orderLineId' => $l['id'], 'qty' => $qty ?? $l['qty'], 'invoicePrice' => null, 'lot' => null, 'conform' => true, 'note' => null], $o['lines'])];
        ach_order_receipt_status($o);
    };
    $o = $mk($S['pol'], [['productId' => $P['ldpe'], 'qty' => 5500, 'priceId' => $pr['pol-ldpe']], ['productId' => $P['hdpe'], 'qty' => 2750, 'priceId' => $pr['pol-hdpe']]], 'trimisa', 40, -30);
    $o['confirmedAt'] = $o['sentAt'];
    $o['status'] = 'confirmata';
    $receipt($o, 'DP 10234', 31);
    ach_order_store($o);
    $o = $mk($S['pre'], [['productId' => $P['pf24'], 'qty' => 240000, 'priceId' => $pr['pre-pf24'], 'clientRef' => 'Client Demo SRL, cmd. 1024'], ['productId' => $P['cap'], 'qty' => 240000, 'priceId' => $pr['pre-cap']]], 'confirmata', 6, 5);
    ach_order_store($o);
    $o = $mk($S['et'], [['productId' => $P['slv'], 'qty' => 120000, 'priceId' => $pr['et-slv'], 'clientRef' => 'Client Demo SRL, cmd. 1024']], 'asteapta_aprobare', 1, 12);
    ach_order_store($o);
    $o = $mk($S['car'], [['productId' => $P['tub'], 'qty' => 3000, 'priceId' => $pr['car-tub']], ['productId' => $P['pal'], 'qty' => 40, 'priceId' => $pr['car-pal']]], 'trimisa', 9, -3);
    ach_order_store($o);
    $o = $mk($S['mb'], [['productId' => $P['mbn'], 'qty' => 500, 'priceId' => $pr['mb-mbn']], ['productId' => $P['mbv'], 'qty' => 150, 'priceId' => $pr['mb-mbv']]], 'ciorna', 0, 25);
    ach_order_store($o);
    $o = $mk($S['rec'], [['productId' => $P['rldpe'], 'qty' => 8000, 'priceId' => $pr['rec-rldpe']]], 'confirmata', 15, -2);
    $receipt($o, 'RC 552', 4, 5000);
    ach_order_store($o);
    $o = $mk($S['pol'], [['productId' => $P['ldpe'], 'qty' => 4125, 'priceId' => $pr['pol-ldpe']]], 'confirmata', 95, -85);
    $receipt($o, 'DP 9871', 82);
    ach_order_store($o);
    return ['loaded' => true];
}

function ach_demo_clear(): array
{
    $sup = array_keys(array_filter(ach_all('sup'), fn($s) => !empty($s['demo'])));
    $prod = array_keys(array_filter(ach_all('prod'), fn($p) => !empty($p['demo'])));
    foreach (ach_doc('oidx', []) as $o) {
        if (!empty($o['demo']) || in_array($o['supplierId'], $sup, true)) {
            foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'ach:file:%' AND JSON_UNQUOTE(JSON_EXTRACT(`value`,'$.entityId'))=?", $o['id']) as $r) {
                ach_file_remove(decode($r['value']));
            }
            ach_order_remove($o['id']);
        }
    }
    foreach (ach_all('price') as $x) {
        if (in_array($x['supplierId'], $sup, true) || in_array($x['productId'], $prod, true)) {
            ach_del('price', $x['id']);
        }
    }
    foreach (ach_all('suser') as $a) {
        if (in_array($a['supplierId'], $sup, true)) {
            ach_supplier_end_sessions($a['id']);
            ach_del('suser', $a['id']);
        }
    }
    foreach (array_merge(array_map(fn($i) => ['sup', $i], $sup), array_map(fn($i) => ['prod', $i], $prod)) as [$k, $id]) {
        foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'ach:file:%' AND JSON_UNQUOTE(JSON_EXTRACT(`value`,'$.entityId'))=?", $id) as $r) {
            ach_file_remove(decode($r['value']));
        }
        ach_del($k, $id);
    }
    $feed = array_values(array_filter(ach_doc('feed', []), fn($e) => !in_array($e['entityId'], array_merge($sup, $prod), true) && ($e['entity'] !== 'order' || ach_get('order', $e['entityId']))));
    ach_set_doc('feed', $feed);
    return ['deleted' => true];
}

// ——— Transfer (export / import al platformei) ——————————————————————————————————————————————————————

/** Toate datele modulului (fără sesiunile portalului). Fișierele încărcate rămân în folderul de date al serverului. */
function ach_transfer_records(): array
{
    return array_map(fn($r) => ['key' => $r['key'], 'value' => $r['value']],
        rows("SELECT `key`,`value` FROM settings WHERE `key` LIKE 'ach:%' AND `key` NOT LIKE 'ach:ssess:%' ORDER BY `key`"));
}

function ach_transfer_check(mixed $records): int
{
    if (!is_array($records) || !array_is_list($records) || count($records) > 200000) {
        fail('Datele de achiziții din fișier sunt invalide.');
    }
    $seen = [];
    foreach ($records as $r) {
        $r = (array)$r;
        if (!is_string($r['key'] ?? null) || !is_string($r['value'] ?? null) || !preg_match('/^ach:[a-z]+(?::[A-Za-z0-9-]{1,64})?$/D', $r['key']) || str_starts_with($r['key'], 'ach:ssess:')
            || strlen($r['value']) > 16000000 || isset($seen[$r['key']])) {
            fail('Datele de achiziții din fișier sunt invalide.');
        }
        $seen[$r['key']] = true;
        decode($r['value']);
    }
    return count($records);
}

function ach_transfer_apply(array $records): void
{
    sql("DELETE FROM settings WHERE `key` LIKE 'ach:%'");
    foreach ($records as $r) {
        $r = (array)$r;
        set_setting($r['key'], $r['value']);
    }
}

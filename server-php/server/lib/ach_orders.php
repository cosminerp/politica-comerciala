<?php
declare(strict_types=1);
/** Achiziții — comenzi la furnizori: ciornă → aprobare → la furnizor → confirmată → recepție → finalizată. */

function ach_status_label(string $s): string
{
    return ACH_STATUSES[$s] ?? $s;
}

function ach_order_check(array $o, array $allowed, string $what): void
{
    if (!in_array($o['status'], $allowed, true)) {
        fail('Comanda este „' . ach_status_label($o['status']) . '” și nu poate fi ' . $what . '.');
    }
}

/** Valorile comenzii: fără TVA în moneda comenzii și în EUR (la cursurile din momentul salvării). */
function ach_order_recalc(array &$o): void
{
    $net = 0.0;
    foreach ($o['lines'] as $l) {
        $net += (float)$l['qty'] * (float)$l['unitPrice'];
    }
    $o['totalNet'] = round($net, 2);
    $o['totalEur'] = round($o['totalNet'] * (float)$o['fxRate'] / max(0.0001, (float)($o['fxEur'] ?? ach_params()['eur'])), 2);
}

/** Recepționat pe linii și starea comenzii după recepții (cu toleranța din parametri). */
function ach_order_receipt_status(array &$o): void
{
    $tol = (float)ach_cfg()['tolerance'] / 100;
    $rec = [];
    $first = null;
    foreach ($o['receipts'] as $r) {
        foreach ($r['lines'] as $rl) {
            $rec[$rl['orderLineId']] = ($rec[$rl['orderLineId']] ?? 0) + (float)$rl['qty'];
        }
        $first = $first === null || $r['receivedAt'] < $first ? $r['receivedAt'] : $first;
    }
    $any = false;
    $all = (bool)$o['lines'];
    foreach ($o['lines'] as &$l) {
        $l['receivedQty'] = round($rec[$l['id']] ?? 0, 6);
        $any = $any || $l['receivedQty'] > 0;
        $all = $all && $l['receivedQty'] >= (float)$l['qty'] * (1 - $tol);
    }
    unset($l);
    $o['firstReceipt'] = $first;
    if (in_array($o['status'], ['trimisa', 'confirmata', 'receptie_partiala', 'receptionata'], true)) {
        $o['status'] = $all ? 'receptionata' : ($any ? 'receptie_partiala' : (!empty($o['confirmedAt']) ? 'confirmata' : 'trimisa'));
        $o['closedAt'] = $o['status'] === 'receptionata' ? ($o['closedAt'] ?? now_iso()) : null;
    }
}

/** Rezumatul comenzii păstrat în ach:oidx (listele nu citesc comenzile întregi). */
function ach_order_index_entry(array $o): array
{
    $qty = 0.0;
    $rec = 0.0;
    $refs = [];
    $names = [];
    foreach ($o['lines'] as $l) {
        $qty += (float)$l['qty'];
        $rec += min((float)$l['qty'], (float)($l['receivedQty'] ?? 0));
        if (!empty($l['clientRef'])) {
            $refs[] = $l['clientRef'];
        }
        $names[] = $l['description'];
    }
    return ['id' => $o['id'], 'number' => $o['number'], 'supplierId' => $o['supplierId'], 'status' => $o['status'], 'currency' => $o['currency'],
        'totalNet' => $o['totalNet'], 'totalEur' => $o['totalEur'], 'requestedDate' => $o['requestedDate'], 'confirmedDate' => $o['confirmedDate'],
        'hasChanges' => $o['hasChanges'], 'reapproval' => $o['reapproval'], 'createdBy' => $o['createdBy'], 'createdAt' => $o['createdAt'], 'updatedAt' => $o['updatedAt'],
        'submittedAt' => $o['submittedAt'], 'approvedAt' => $o['approvedAt'], 'sentAt' => $o['sentAt'], 'confirmedAt' => $o['confirmedAt'], 'closedAt' => $o['closedAt'],
        'firstReceipt' => $o['firstReceipt'] ?? null, 'lineCount' => count($o['lines']), 'qtySum' => $qty, 'recSum' => $rec,
        'firstProduct' => $o['lines'][0]['description'] ?? null, 'products' => array_values(array_unique(array_column($o['lines'], 'productId'))),
        'search' => mb_strtolower(implode(' ', array_merge($names, $refs))), 'tokenHash' => !empty($o['token']) ? hash('sha256', $o['token']) : null, 'demo' => $o['demo'] ?? false]
        + ach_order_bat_index($o) + ['policyAbove' => count(ach_order_policy_above($o))];
}

/** Cantitatea unei linii: „21 de cutii” (+ bucățile) sau „273.000 buc”. */
function ach_line_qty_text(array $l): string
{
    return !empty($l['packs']) ? ach_pack_count((float)$l['packs'], $l['packName'] ?? null) : ach_fmt($l['qty'], 3) . ' ' . ach_unit_label($l['unit']);
}

/** „= 273.000 buc (13.000 buc / cutie)” pentru liniile comandate în ambalaje. */
function ach_line_pack_detail(array $l): ?string
{
    if (empty($l['packs'])) {
        return null;
    }
    $u = ach_unit_label($l['unit']);
    return '= ' . ach_fmt($l['qty'], 3) . ' ' . $u . ' (' . ach_fmt($l['packQty'], 3) . ' ' . $u . ' / ' . ($l['packName'] ?? 'ambalaj') . ')';
}

/** Totalul ambalajelor pe comandă: „52 de cutii” sau „50 de cutii + 2 saci”. */
function ach_order_packs_text(array $o): ?string
{
    $sum = [];
    foreach ($o['lines'] as $l) {
        if (!empty($l['packs'])) {
            // Cheia cu prefix: o denumire ca „500” ar deveni cheie numerică.
            $k = 'p:' . ach_pack_noun($l['packName'] ?? null);
            $sum[$k] = ($sum[$k] ?? 0) + (float)$l['packs'];
        }
    }
    if (!$sum) {
        return null;
    }
    return implode(' + ', array_map(fn($k) => ach_pack_count($sum[$k], substr((string)$k, 2)), array_keys($sum)));
}

/** Livrarea, așa cum apare în e-mail și pe comandă. */
function ach_order_delivery_rows(array $o): array
{
    return array_values(array_filter([
        $o['loadingDate'] ?? null ? ['Încărcare la furnizor', ach_weekday_date($o['loadingDate'])] : null,
        $o['requestedDate'] ? ['Descărcare la ' . ach_cfg()['company']['name'], ach_weekday_date($o['requestedDate'])] : null,
        !empty($o['unloadWindow']) ? ['Program de descărcare', $o['unloadWindow']] : null,
        ['Transport', ACH_TRANSPORT[$o['transport'] ?? 'furnizor'] ?? '—'],
    ]));
}

/** „luni, 12.10.2026”. */
function ach_weekday_date(?string $d): string
{
    if (!$d) {
        return '—';
    }
    $days = ['duminică', 'luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă'];
    return $days[(int)date('w', strtotime($d))] . ', ' . ach_date_ro($d);
}

/** Bunul de tipar în rezumatul comenzii (listele și contoarele nu citesc fișierele). */
function ach_order_bat_index(array $o): array
{
    $s = ach_order_bat($o)['summary'];
    return ['batNeeds' => $s['needs'], 'batMissing' => $s['missing'], 'batPending' => $s['pending'], 'batApproved' => $s['approved']];
}

/** Salvează comanda și rezumatul ei, în aceeași tranzacție. */
function ach_order_store(array &$o): void
{
    ach_order_recalc($o);
    $o['updatedAt'] = now_iso();
    ach_put('order', $o);
    $idx = ach_doc('oidx', []);
    $idx[$o['id']] = ach_order_index_entry($o);
    ach_set_doc('oidx', $idx);
}

function ach_order_remove(string $id): void
{
    ach_del('order', $id);
    $idx = ach_doc('oidx', []);
    unset($idx[$id]);
    ach_set_doc('oidx', $idx);
}

/** Rândul din liste: rezumat + furnizor, stare, întârziere, procent recepționat. */
function ach_order_row_public(array $r): array
{
    $due = $r['confirmedDate'] ?: $r['requestedDate'];
    $v = $r;
    unset($v['search'], $v['tokenHash'], $v['products']);
    return $v + ['supplierName' => ach_get('sup', $r['supplierId'])['name'] ?? '—', 'statusLabel' => ach_status_label($r['status']),
        'createdByName' => ach_user_names()[$r['createdBy']] ?? '—', 'due' => $due,
        'late' => $due && $due < ach_today() && in_array($r['status'], ACH_OPEN, true),
        'receivedPct' => $r['qtySum'] > 0 ? (int)round($r['recSum'] / $r['qtySum'] * 100) : 0];
}

const ACH_VIEWS = ['deschise', 'ciorne', 'aprobare', 'de_trimis', 'neconfirmate', 'in_livrare', 'intarziate', 'modificari', 'bat', 'politica', 'finalizate', 'anulate', 'toate'];

function ach_order_in_view(array $r, string $view): bool
{
    $s = $r['status'];
    $due = $r['confirmedDate'] ?: $r['requestedDate'];
    return match ($view) {
        'deschise' => !in_array($s, ['receptionata', 'inchisa', 'anulata'], true),
        'ciorne' => in_array($s, ['ciorna', 'respinsa'], true),
        'aprobare' => $s === 'asteapta_aprobare',
        'de_trimis' => $s === 'aprobata',
        'neconfirmate' => $s === 'trimisa',
        'in_livrare' => in_array($s, ACH_OPEN, true),
        'intarziate' => in_array($s, ACH_OPEN, true) && $due && $due < ach_today(),
        'modificari' => $r['hasChanges'] && !in_array($s, ['anulata', 'inchisa'], true),
        'politica' => !in_array($s, ['anulata'], true) && ($r['policyAbove'] ?? 0) > 0,
        // Bunul de tipar: BAT-uri de aprobat sau grafică lipsă pe comenzile încă deschise.
        'bat' => !in_array($s, ['anulata', 'inchisa', 'receptionata'], true) && (($r['batPending'] ?? 0) > 0 || ($r['batMissing'] ?? 0) > 0),
        'finalizate' => in_array($s, ['receptionata', 'inchisa'], true),
        'anulate' => $s === 'anulata',
        default => true,
    };
}

function ach_orders_list(array $q): array
{
    $view = in_array($q['view'] ?? '', ACH_VIEWS, true) ? $q['view'] : 'deschise';
    $text = mb_strtolower(trim((string)($q['q'] ?? '')));
    $counts = array_fill_keys(ACH_VIEWS, 0);
    $rows = [];
    foreach (ach_doc('oidx', []) as $r) {
        foreach (ACH_VIEWS as $v) {
            $counts[$v] += ach_order_in_view($r, $v) ? 1 : 0;
        }
        if (!ach_order_in_view($r, $view) || (!empty($q['supplierId']) && $r['supplierId'] !== $q['supplierId'])) {
            continue;
        }
        $day = ach_local($r['createdAt']);
        if ((!empty($q['from']) && $day < $q['from']) || (!empty($q['to']) && $day > $q['to'])) {
            continue;
        }
        if ($text !== '' && !str_contains(mb_strtolower($r['number'] . ' ' . (ach_get('sup', $r['supplierId'])['name'] ?? '') . ' ' . $r['search']), $text)) {
            continue;
        }
        $rows[] = ach_order_row_public($r);
    }
    usort($rows, fn($a, $b) => strcmp($b['createdAt'], $a['createdAt']));
    return ['orders' => array_slice($rows, 0, 500), 'counts' => $counts, 'view' => $view];
}

// ——— Detalii ————————————————————————————————————————————————————————————————————————————————

/** Cel mai bun preț activ al altui furnizor pentru același produs, dacă este mai mic decât cel din comandă. */
function ach_cheaper_alternative(array $o, array $l, array $product): ?array
{
    $mine = ach_convert((float)$l['unitPrice'], $o['currency'], 'EUR');
    $best = null;
    foreach (ach_all('price') as $x) {
        if ($x['productId'] !== $l['productId'] || $x['status'] !== 'activ' || $x['supplierId'] === $o['supplierId'] || (!empty($x['validTo']) && $x['validTo'] < ach_today())) {
            continue;
        }
        $unit = ach_price_per_unit($x, $product, (float)$l['qty']);
        $s = ach_get('sup', $x['supplierId']);
        if ($unit === null || !$s || !$s['active']) {
            continue;
        }
        $eur = ach_convert($unit, $x['currency'], 'EUR');
        if ($eur < $mine * 0.995 && ($best === null || $eur < $best['eurUnit'])) {
            $best = ['supplierId' => $s['id'], 'supplierName' => $s['name'], 'eurUnit' => round($eur, 6), 'display' => ach_price_text($x, $product),
                'savingPct' => $mine > 0 ? round(($mine - $eur) / $mine * 100, 1) : null];
        }
    }
    return $best;
}

function ach_order_lines_view(array $o, bool $supplierView): array
{
    $out = [];
    $bat = ach_order_bat($o)['lines'];
    foreach ($o['lines'] as $l) {
        $p = ach_get('prod', $l['productId']);
        $v = $l + ['productName' => $p['name'] ?? $l['description'], 'productCode' => $p['code'] ?? null, 'productUnit' => $p['unit'] ?? $l['unit'],
            'productWeight' => $p['weightG'] ?? null, 'packName' => $p['packName'] ?? null, 'packQty' => $p['packQty'] ?? null, 'palletQty' => $p['palletQty'] ?? null,
            'total' => round((float)$l['qty'] * (float)$l['unitPrice'], 2)];
        $v['bat'] = $bat[$l['id']]['needs'] ? $bat[$l['id']] : null;
        unset($v['policy'], $v['policySubmit']);
        if ($supplierView && $v['bat']) {
            // Furnizorul nu vede numele colegilor: „ELECTRIC”.
            unset($v['bat']['decision']['by']);
            foreach ($v['bat']['files'] as &$bf) {
                $bf['by'] = $bf['fromSupplier'] ? $bf['by'] : 'ELECTRIC';
            }
            unset($bf);
        }
        if ($supplierView) {
            unset($v['priceId'], $v['clientRef']);
        } else {
            $v['categoryName'] = $p ? (ach_get('cat', $p['categoryId'])['name'] ?? null) : null;
            $v['cheaper'] = $p && !in_array($o['status'], ['receptionata', 'inchisa', 'anulata'], true) ? ach_cheaper_alternative($o, $l, $p) : null;
        }
        $out[] = $v;
    }
    return $out;
}

function ach_order_payload(array $o, bool $supplierView = false, bool $withLink = false): array
{
    $s = ach_get('sup', $o['supplierId']) ?? ['id' => $o['supplierId'], 'name' => '—', 'contacts' => []];
    $vat = round($o['totalNet'] * $o['vatRate'] / 100, 2);
    $names = ach_user_names();
    $order = $o;
    // Tokenul linkului dă acces ca furnizor: nu pleacă niciodată în date; linkul îl vede doar cine poate trimite comanda.
    unset($order['lines'], $order['receipts'], $order['events'], $order['prevLines'], $order['token']);
    $order += ['statusLabel' => ach_status_label($o['status']), 'totalVat' => $vat, 'totalGross' => round($o['totalNet'] + $vat, 2)];
    $receipts = array_map(fn($r) => $r + ['receivedByName' => $names[$r['receivedBy']] ?? ($r['receivedByName'] ?? '—')], $o['receipts']);
    $events = $supplierView ? array_values(array_filter($o['events'], fn($e) => $e['visible'])) : $o['events'];
    if ($supplierView) {
        foreach (['notesInternal', 'approvedTotal', 'rejectReason', 'createdBy', 'approvedBy', 'demo', 'fxEur'] as $k) {
            unset($order[$k]);
        }
        if ($o['status'] === 'asteapta_aprobare') {
            $order['statusLabel'] = 'În verificare la noi';
        }
        foreach ($events as &$e) {
            unset($e['by']);
        }
        unset($e);
        return ['order' => $order, 'supplier' => ['id' => $s['id'], 'name' => $s['name']], 'lines' => ach_order_lines_view($o, true), 'receipts' => array_map(function ($r) {
            unset($r['receivedBy'], $r['notes']);
            return $r;
        }, $receipts), 'events' => $events, 'company' => ach_cfg()['company'], 'canConfirm' => in_array($o['status'], ['trimisa', 'confirmata'], true)];
    }
    return ['order' => $order, 'supplier' => ach_supplier_public($s), 'contacts' => $s['contacts'] ?? [], 'lines' => ach_order_lines_view($o, false),
        'receipts' => $receipts, 'events' => $events, 'files' => ach_files_for('order', $o['id']),
        'people' => ['createdBy' => $names[$o['createdBy']] ?? '—', 'approvedBy' => $o['approvedBy'] ? ($names[$o['approvedBy']] ?? '—') : null],
        'link' => $withLink && !empty($o['token']) ? ach_supplier_url('comanda=' . $o['token']) : null];
}

// ——— Creare și modificare ———————————————————————————————————————————————————————————————————————

/** Prețul unei linii noi: prețul furnizorului ales și alternativele (sortate după EUR/unitate). */
function ach_line_price(array $q): array
{
    $p = ach_need_doc('prod', $q['productId'] ?? null, 'Produsul nu există.');
    $qty = isset($q['qty']) && is_numeric($q['qty']) ? (float)$q['qty'] : null;
    $cur = in_array($q['currency'] ?? '', ACH_CURRENCIES, true) ? $q['currency'] : 'EUR';
    $out = ['product' => array_intersect_key($p, array_flip(['id', 'name', 'code', 'unit', 'weightG', 'packQty', 'packName', 'palletQty', 'moq'])), 'price' => null, 'alternatives' => []];
    foreach (ach_prices_where(fn($x) => $x['productId'] === $p['id'] && $x['status'] === 'activ') as $x) {
        $line = ach_line_from_price($x, $p, $qty ?: ($x['moq'] ?: 1), $cur);
        $item = array_intersect_key($x, array_flip(['supplierId', 'supplierName', 'display', 'normEurKg', 'normEurUnit', 'preferred', 'moq', 'leadDays', 'supplierCode', 'expired', 'validTo'])) + ['priceId' => $x['id']] + $line;
        if ($x['supplierId'] === ($q['supplierId'] ?? '')) {
            $out['price'] = $item;
        }
        $out['alternatives'][] = $item;
    }
    usort($out['alternatives'], fn($a, $b) => ($a['normEurUnit'] ?? INF) <=> ($b['normEurUnit'] ?? INF));
    return $out;
}

function ach_default_delivery_point(): ?string
{
    $p = ach_cfg()['deliveryPoints'][0] ?? null;
    return $p ? trim(($p['name'] ?? '') . "\n" . ($p['address'] ?? '')) : null;
}

/** Liniile comenzii din cererea primită (preț introdus de mână sau calculat din prețul furnizorului). */
function ach_order_lines_input(array $in, string $cur, array $existing, string $supplierId = ''): array
{
    $old = array_column($existing, null, 'id');
    $lines = [];
    $pos = 0;
    foreach (is_array($in) ? array_slice($in, 0, 200) : [] as $l) {
        if (!is_array($l) || empty($l['productId'])) {
            continue;
        }
        $p = ach_need_doc('prod', $l['productId'], 'Un produs din comandă nu mai există.');
        $qty = ach_num($l, 'qty', 'cantitate') ?? 0;
        if ($qty < 0) {
            fail('Cantitatea nu poate fi negativă (' . $p['name'] . ').');
        }
        // Comanda în ambalaje (ex. 21 de cutii × 13.000 buc): cantitatea în unitatea produsului se calculează de aici.
        $packs = ach_num($l, 'packs', 'număr de ambalaje');
        $packQty = ach_num($l, 'packQty', 'cantitate pe ambalaj') ?? (($p['packQty'] ?? 0) > 0 ? (float)$p['packQty'] : null);
        if ($packs !== null && $packs > 0) {
            if (!$packQty || $packQty <= 0) {
                fail('Completează cât intră într-un ambalaj (' . $p['name'] . ').');
            }
            if (abs($packs - round($packs)) > 1e-9) {
                fail('Numărul de ambalaje este întreg (' . $p['name'] . ').');
            }
            $qty = round($packs * $packQty, 6);
        } else {
            $packs = null;
        }
        $priceId = ach_id_ok($l['priceId'] ?? null) ? $l['priceId'] : null;
        $dispPer = ach_str($l, 'dispPer', 30);
        $disp = ach_num($l, 'dispPrice', 'preț');
        $pr = $priceId ? ach_get('price', $priceId) : null;
        // Doar prețul activ al acestui furnizor pentru acest produs (o propunere neacceptată sau prețul altui furnizor nu intră în comandă).
        $kept = $pr && ach_id_ok($l['id'] ?? null) && ($old[$l['id']]['priceId'] ?? null) === $priceId;
        if ($pr && ($pr['productId'] !== $p['id'] || $pr['supplierId'] !== $supplierId || ($pr['status'] !== 'activ' && !$kept))) {
            [$pr, $priceId] = [null, null];
        }
        if ($disp !== null && $dispPer) {
            $unitPrice = $disp / ach_disp_factor($dispPer, $p);
        } elseif ($pr) {
            $c = ach_line_from_price($pr, $p, $qty, $cur);
            [$unitPrice, $disp, $dispPer] = [$c['unitPrice'], $c['dispPrice'], $c['dispPer']];
        } else {
            [$unitPrice, $disp, $dispPer] = [0, 0, ach_unit_label($p['unit'])];
        }
        $id = ach_id_ok($l['id'] ?? null) && isset($old[$l['id']]) ? $l['id'] : uuid();
        $lines[] = array_replace($old[$id] ?? [], ['id' => $id, 'pos' => ++$pos, 'productId' => $p['id'], 'priceId' => $priceId, 'description' => ach_str($l, 'description', 250) ?? $p['name'],
            'supplierCode' => ach_kind($l, 'supplierCode', 'code', 'Codul furnizorului', 100) ?? ($pr['supplierCode'] ?? null), 'qty' => $qty, 'unit' => $p['unit'], 'unitPrice' => round($unitPrice, 6),
            'dispPrice' => round((float)$disp, 6), 'dispPer' => $dispPer, 'requestedDate' => ach_date($l, 'requestedDate'), 'clientRef' => ach_str($l, 'clientRef', 190),
            'confQty' => null, 'confPrice' => null, 'confDate' => null, 'confNote' => null, 'receivedQty' => 0,
            'packs' => $packs, 'packQty' => $packs !== null ? $packQty : null, 'packName' => $packs !== null ? ach_pack_noun($p['packName'] ?? null) : null]);
    }
    return $lines;
}

function ach_order_new(array $s, string $cur, array $u): array
{
    $year = substr(ach_today(), 0, 4);
    $seq = (int)ach_doc('cnt:' . $year, 0) + 1;
    ach_set_doc('cnt:' . $year, $seq);
    $vat = ($s['vatRegime'] ?? null) ?: 'RO';
    return ['id' => uuid(), 'number' => ach_cfg()['prefix'] . '-' . $year . '-' . str_pad((string)$seq, 4, '0', STR_PAD_LEFT), 'year' => (int)$year, 'seq' => $seq,
        'supplierId' => $s['id'], 'status' => 'ciorna', 'currency' => $cur, 'fxRate' => ach_fx($cur), 'fxEur' => ach_params()['eur'], 'vatRegime' => $vat, 'vatRate' => ach_vat_for($vat),
        'deliveryPoint' => ach_default_delivery_point(), 'requestedDate' => null, 'confirmedDate' => null, 'paymentDays' => $s['paymentDays'] ?? ach_cfg()['paymentDays'],
        'deliveryTerms' => $s['deliveryTerms'] ?? null, 'contactEmail' => null, 'notesSupplier' => null, 'notesInternal' => null, 'totalNet' => 0, 'totalEur' => 0,
        'transport' => 'furnizor', 'loadingDate' => null, 'unloadWindow' => null,
        'approvedTotal' => null, 'createdBy' => $u['id'], 'submittedAt' => null, 'approvedBy' => null, 'approvedAt' => null, 'rejectReason' => null, 'sentAt' => null,
        'sentTo' => null, 'confirmedAt' => null, 'confirmedByName' => null, 'supplierNote' => null, 'hasChanges' => false, 'reapproval' => false, 'token' => null,
        'closedAt' => null, 'demo' => false, 'createdAt' => now_iso(), 'updatedAt' => now_iso(), 'lines' => [], 'receipts' => [], 'events' => []];
}

function ach_order_save(array $b, array $u): array
{
    $s = ach_need_doc('sup', $b['supplierId'] ?? null, 'Alege furnizorul.');
    if (!$s['active']) {
        fail('Furnizorul este inactiv.');
    }
    $cur = in_array($b['currency'] ?? '', ACH_CURRENCIES, true) ? $b['currency'] : (($s['currency'] ?? null) ?: 'EUR');
    if (!empty($b['id'])) {
        $o = ach_need_doc('order', $b['id'], 'Comanda nu există.');
        ach_order_check($o, ['ciorna', 'respinsa'], 'modificată (retrage-o întâi din aprobare)');
        $vat = ($s['vatRegime'] ?? null) ?: 'RO';
        $o = array_replace($o, ['supplierId' => $s['id'], 'currency' => $cur, 'fxRate' => ach_fx($cur), 'fxEur' => ach_params()['eur'], 'vatRegime' => $vat, 'vatRate' => ach_vat_for($vat), 'status' => 'ciorna']);
        $created = false;
    } else {
        $o = ach_order_new($s, $cur, $u);
        $created = true;
    }
    $email = ach_kind($b, 'contactEmail', 'email', 'E-mail pentru comandă', 250);
    $o = array_replace($o, ['transport' => isset(ACH_TRANSPORT[$b['transport'] ?? '']) ? $b['transport'] : ($o['transport'] ?? 'furnizor'),
        'loadingDate' => ach_date($b, 'loadingDate'), 'unloadWindow' => ach_kind($b, 'unloadWindow', 'text', 'Program de descărcare', 190)]);
    if ($o['loadingDate'] && ach_date($b, 'requestedDate') && $o['loadingDate'] > ach_date($b, 'requestedDate')) {
        fail('Data încărcării nu poate fi după data descărcării.');
    }
    $o = array_replace($o, ['deliveryPoint' => ach_text($b, 'deliveryPoint', 1000), 'requestedDate' => ach_date($b, 'requestedDate'),
        'paymentDays' => ach_int($b, 'paymentDays', 'termen de plată') ?? $s['paymentDays'], 'deliveryTerms' => ach_str($b, 'deliveryTerms', 190) ?? $s['deliveryTerms'],
        'contactEmail' => $email, 'notesSupplier' => ach_text($b, 'notesSupplier', 3000), 'notesInternal' => ach_text($b, 'notesInternal', 3000)]);
    $o['lines'] = ach_order_lines_input($b['lines'] ?? [], $cur, $o['lines'], $o['supplierId']);
    if ($created) {
        ach_log('order', $o, 'creare', 'Comandă creată');
    }
    ach_order_store($o);
    return ['id' => $o['id'], 'number' => $o['number']];
}

/** Ciornă construită în cod (copie după o comandă, date demonstrative). */
function ach_order_create(array $in, array $u): array
{
    $s = ach_need_doc('sup', $in['supplierId'], 'Furnizorul nu există.');
    $cur = in_array($in['currency'] ?? '', ACH_CURRENCIES, true) ? $in['currency'] : (($s['currency'] ?? null) ?: 'EUR');
    $o = ach_order_new($s, $cur, $u);
    foreach (['deliveryPoint', 'requestedDate', 'paymentDays', 'deliveryTerms', 'notesSupplier', 'notesInternal', 'demo', 'transport', 'unloadWindow'] as $k) {
        if (array_key_exists($k, $in)) {
            $o[$k] = $in[$k];
        }
    }
    $pos = 0;
    foreach ($in['lines'] as $l) {
        $p = ach_need_doc('prod', $l['productId'], 'Produsul nu există.');
        $qty = (float)$l['qty'];
        $pr = !empty($l['priceId']) ? ach_get('price', $l['priceId']) : null;
        if ($pr) {
            $c = ach_line_from_price($pr, $p, $qty, $cur);
        } else {
            $dp = (float)($l['dispPrice'] ?? 0);
            $per = $l['dispPer'] ?? ach_unit_label($p['unit']);
            $c = ['unitPrice' => $dp / ach_disp_factor($per, $p), 'dispPrice' => $dp, 'dispPer' => $per];
        }
        $o['lines'][] = ['id' => uuid(), 'pos' => ++$pos, 'productId' => $p['id'], 'priceId' => $pr['id'] ?? null, 'description' => $p['name'],
            'supplierCode' => $l['supplierCode'] ?? ($pr['supplierCode'] ?? null), 'qty' => $qty, 'unit' => $p['unit'], 'unitPrice' => round($c['unitPrice'], 6),
            'dispPrice' => round($c['dispPrice'], 6), 'dispPer' => $c['dispPer'], 'requestedDate' => $l['requestedDate'] ?? null, 'clientRef' => $l['clientRef'] ?? null,
            'confQty' => null, 'confPrice' => null, 'confDate' => null, 'confNote' => null, 'receivedQty' => 0,
            'packs' => $l['packs'] ?? null, 'packQty' => $l['packQty'] ?? null, 'packName' => $l['packName'] ?? null];
    }
    ach_log('order', $o, 'creare', $in['note'] ?? 'Comandă creată');
    ach_order_store($o);
    return $o;
}

// ——— Flux ————————————————————————————————————————————————————————————————————————————————————

function ach_order_notify_creator(array $o, string $subject, string $title, array $blocks): void
{
    ach_notify([ach_user_email($o['createdBy'])], $subject, $title, $blocks, ach_app_link('comanda', $o['id']));
}

/** Acțiunile din fișa comenzii. Drepturile se verifică înainte de apel (ach_api.php). */
function ach_order_action(array $o, string $action, array $b, array $u): array
{
    $me = $u['name'];
    $supplier = ach_get('sup', $o['supplierId']) ?? ['name' => '—', 'contacts' => []];
    switch ($action) {
        case 'submit':
            ach_order_check($o, ['ciorna', 'respinsa'], 'trimisă la aprobare');
            if (!$o['lines']) {
                fail('Adaugă cel puțin un produs în comandă.');
            }
            foreach ($o['lines'] as $l) {
                if ($l['qty'] <= 0) {
                    fail('Completează cantitatea pentru „' . $l['description'] . '”.');
                }
                if ($l['unitPrice'] <= 0) {
                    fail('Completează prețul pentru „' . $l['description'] . '”.');
                }
            }
            $o = array_replace($o, ['status' => 'asteapta_aprobare', 'submittedAt' => now_iso(), 'rejectReason' => null]);
            ach_order_policy_mark($o);
            $above = ach_order_policy_above($o);
            // În istoric (îl văd toți colegii) fără procente: din ele s-ar afla prețul țintă.
            $plain = ach_order_policy_above($o, false);
            ach_log('order', $o, 'aprobare_cerere', 'Trimisă la aprobare' . ($plain ? '; peste politica comercială la: ' . implode(', ', $plain) . ' (aprobă administratorul)' : ''));
            ach_order_store($o);
            ach_notify($above ? (ach_admin_emails() ?: ach_emails('approve')) : ach_emails('approve'), ($above ? 'Peste politica comercială, de aprobat: ' : 'De aprobat: ') . $o['number'],
                $above ? 'Comandă peste politica comercială' : 'Comandă de aprobat', array_values(array_filter([$me . ' a trimis la aprobare comanda ' . $o['number'] . ' către ' . $supplier['name']
                . ', în valoare de ' . ach_money($o['totalNet']) . ' ' . $o['currency'] . ' fără TVA.',
                $above ? 'Prețul depășește politica comercială la: ' . implode(', ', $above) . '. Comanda o aprobați doar dumneavoastră (administrator).' : null])),
                ach_app_link('comanda', $o['id']));
            return ['status' => $o['status'], 'policyAbove' => ach_order_policy_above($o, ach_policy_visible($u))];
        case 'recall':
            ach_order_check($o, ['asteapta_aprobare'], 'retrasă');
            if ($o['reapproval']) {
                fail('Comanda este deja la furnizor; așteaptă decizia aprobatorului.');
            }
            $o['status'] = 'ciorna';
            ach_log('order', $o, 'retragere', 'Retrasă din aprobare');
            ach_order_store($o);
            return ['status' => 'ciorna'];
        case 'approve':
            ach_order_check($o, ['asteapta_aprobare'], 'aprobată');
            // Preț peste politica comercială (orice depășire): aprobă doar administratorul platformei.
            $above = ach_order_policy_above($o);
            if ($above && ($u['role'] ?? '') !== 'admin') {
                fail('Prețul depășește politica comercială la: ' . implode(', ', ach_order_policy_above($o, ach_policy_visible($u))) . '. Comanda o aprobă doar administratorul.', 403);
            }
            foreach ($o['lines'] as &$pl) {
                $pc = ach_line_policy($o, $pl);
                $ps = $pl['policySubmit'] ?? null;
                $pl['policy'] = $pc && $pc['eurUnit'] !== null ? ['eurUnit' => $pc['eurUnit'], 'ref' => $pc['ref'], 'label' => $pc['label'], 'diffPct' => $pc['diffPct'],
                    'edition' => ach_policy_state()['edition'] ?? null, 'at' => now_iso()]
                    : ($ps && !empty($ps['eurUnit']) ? ['eurUnit' => $ps['eurUnit'], 'ref' => $ps['ref'], 'label' => null, 'diffPct' => null, 'edition' => null, 'at' => now_iso()] : null);
            }
            unset($pl);
            $plain = ach_order_policy_above($o, false);
            $re = $o['reapproval'] && $o['sentAt'];
            $o = array_replace($o, ['status' => $re ? ($o['confirmedAt'] ? 'confirmata' : 'trimisa') : 'aprobata', 'approvedBy' => $u['id'], 'approvedAt' => now_iso(),
                'approvedTotal' => $o['totalNet'], 'reapproval' => false]);
            unset($o['prevLines']);
            if ($re) {
                // Marfa poate fi deja recepționată (și în timpul reaprobării): starea vine din recepții, cu cantitățile aprobate acum.
                ach_order_receipt_status($o);
            }
            $note = ach_str($b, 'note', 500);
            ach_log('order', $o, 'aprobare', 'Aprobată' . ($re ? ' (modificările furnizorului)' : '') . ($plain ? ', peste politica comercială: ' . implode(', ', $plain) : '') . ($note ? ': ' . $note : ''));
            ach_order_store($o);
            ach_order_notify_creator($o, 'Aprobată: ' . $o['number'], 'Comanda a fost aprobată', [$me . ' a aprobat comanda ' . $o['number'] . '.' . ($o['status'] === 'aprobata' ? ' Poate fi trimisă furnizorului.' : '')]);
            return ['status' => $o['status']];
        case 'reject':
            ach_order_check($o, ['asteapta_aprobare'], 'respinsă');
            $reason = ach_text($b, 'reason', 2000) ?? fail('Scrie motivul respingerii.');
            if ($o['reapproval']) {
                // Modificările furnizorului nu sunt aprobate: comanda revine la valorile aprobate și rămâne la furnizor.
                foreach ($o['lines'] as &$l) {
                    if (isset($o['prevLines'][$l['id']])) {
                        $l = array_replace($l, $o['prevLines'][$l['id']]);
                    }
                }
                unset($l, $o['prevLines']);
                $o = array_replace($o, ['status' => $o['confirmedAt'] ? 'confirmata' : 'trimisa', 'reapproval' => false, 'hasChanges' => true, 'rejectReason' => $reason]);
                // Starea după recepțiile existente, față de cantitățile aprobate inițial (recepție parțială / recepționată).
                ach_order_receipt_status($o);
                ach_log('order', $o, 'respingere', 'Modificările furnizorului nu au fost aprobate: ' . $reason);
            } else {
                $o = array_replace($o, ['status' => 'respinsa', 'rejectReason' => $reason]);
                ach_log('order', $o, 'respingere', 'Respinsă: ' . $reason);
            }
            ach_order_store($o);
            ach_order_notify_creator($o, 'Respinsă: ' . $o['number'], 'Comanda a fost respinsă', [$me . ' a respins comanda ' . $o['number'] . '.', 'Motiv: ' . $reason]);
            return ['status' => $o['status']];
        case 'link':
            ach_order_check($o, ['aprobata', 'trimisa', 'confirmata', 'receptie_partiala', 'receptionata', 'inchisa'], 'trimisă');
            if ($o['status'] === 'aprobata') {
                ach_bat_require_files($o);
            }
            $o['token'] ??= bin2hex(random_bytes(32));
            if (ach_bool($b, 'markSent') && $o['status'] === 'aprobata') {
                $o = array_replace($o, ['status' => 'trimisa', 'sentAt' => now_iso(), 'sentTo' => mb_substr(ach_str($b, 'sentNote', 190) ?? 'link copiat', 0, 190)]);
                ach_log('order', $o, 'trimitere', 'Marcată ca trimisă (' . $o['sentTo'] . ')', true);
            }
            ach_order_store($o);
            return ['link' => ach_supplier_url('comanda=' . $o['token']), 'status' => $o['status']];
        case 'send':
            return ach_order_send($o, $b, $u);
        case 'confirm':
            return ach_order_confirm($o, $b, 'intern', ['kind' => 'user', 'id' => $u['id'], 'name' => $me]);
        case 'accept-changes':
            if (!$o['hasChanges']) {
                fail('Comanda nu are modificări de acceptat.');
            }
            ach_order_check($o, ['confirmata', 'trimisa', 'receptie_partiala'], 'actualizată');
            $prev = [];
            $raised = [];
            foreach ($o['lines'] as &$l) {
                if ($l['confQty'] === null) {
                    continue;
                }
                $prev[$l['id']] = ['qty' => $l['qty'], 'unitPrice' => $l['unitPrice'], 'dispPrice' => $l['dispPrice'], 'packs' => $l['packs'] ?? null];
                $unit = $l['confPrice'] ?? $l['unitPrice'];
                // O cantitate sau un preț mai mare pe o linie cere aprobare chiar dacă totalul nu crește (alt conținut decât cel aprobat).
                if ($l['confQty'] > $l['qty'] + 1e-9 || $unit > $l['unitPrice'] + 1e-9) {
                    $raised[] = $l['description'];
                }
                // Ambalajele urmează cantitatea confirmată (21 -> 20 de cutii); altfel rămâne doar cantitatea.
                $pq = (float)($l['packQty'] ?? 0);
                $np = $pq > 0 ? $l['confQty'] / $pq : null;
                $packs = !empty($l['packs']) && $np !== null && abs($np - round($np)) < 1e-6 && round($np) > 0 ? (int)round($np) : null;
                $l = array_replace($l, ['qty' => $l['confQty'], 'unitPrice' => $unit, 'dispPrice' => round($unit * ach_disp_factor($l['dispPer'], ach_get('prod', $l['productId']) ?? ['unit' => $l['unit']]), 6),
                    'packs' => $packs]);
            }
            unset($l);
            ach_order_recalc($o);
            $overTotal = $o['totalNet'] > (float)$o['approvedTotal'] + 0.01;
            $over = $overTotal || $raised;
            $o['hasChanges'] = false;
            if ($over) {
                $o = array_replace($o, ['status' => 'asteapta_aprobare', 'reapproval' => true, 'submittedAt' => now_iso(), 'prevLines' => $prev]);
                ach_order_policy_mark($o);
            } else {
                // Cantitățile noi pot fi deja recepționate integral (ex. furnizorul reduce la cât a livrat).
                ach_order_receipt_status($o);
            }
            $why = $overTotal
                ? 'valoarea a crescut de la ' . ach_money($o['approvedTotal']) . ' la ' . ach_money($o['totalNet']) . ' ' . $o['currency']
                : 'cresc cantitatea sau prețul la ' . (count($raised) === 1 ? $raised[0] : count($raised) . ' poziții');
            ach_log('order', $o, 'modificari', 'Modificările furnizorului au fost preluate în comandă' . ($over ? '; ' . $why . ', comanda merge din nou la aprobare' : ''));
            ach_order_store($o);
            if ($over) {
                $above = ach_order_policy_above($o);
                ach_notify($above ? (ach_admin_emails() ?: ach_emails('approve')) : ach_emails('approve'), 'De aprobat (modificări furnizor): ' . $o['number'], 'Modificări de aprobat', array_values(array_filter(['Furnizorul a modificat comanda ' . $o['number'] . ': ' . $why . '.',
                    $above ? 'Prețul depășește politica comercială la: ' . implode(', ', $above) . '. Comanda o aprobați doar dumneavoastră (administrator).' : null])), ach_app_link('comanda', $o['id']));
            }
            return ['status' => $o['status'], 'reapproval' => (bool)$over];
        case 'cancel':
            ach_order_check($o, ['ciorna', 'asteapta_aprobare', 'respinsa', 'aprobata', 'trimisa', 'confirmata'], 'anulată');
            if (!empty($o['receipts'])) {
                fail('Comanda are deja recepții: nu se anulează. Închideți-o cu diferențe după decizia de aprobare.');
            }
            $reason = ach_text($b, 'reason', 2000) ?? fail('Scrie motivul anulării.');
            $o = array_replace($o, ['status' => 'anulata', 'closedAt' => now_iso(), 'reapproval' => false]);
            ach_log('order', $o, 'anulare', 'Anulată: ' . $reason, (bool)$o['sentAt']);
            ach_order_store($o);
            return ['status' => 'anulata'];
        case 'close':
            ach_order_check($o, ['receptie_partiala', 'confirmata', 'trimisa', 'receptionata'], 'închisă');
            $diff = $o['status'] !== 'receptionata';
            $o = array_replace($o, ['status' => 'inchisa', 'closedAt' => now_iso()]);
            $note = ach_text($b, 'note', 2000);
            ach_log('order', $o, 'inchidere', 'Închisă' . ($diff ? ' cu diferențe' : '') . ($note ? ': ' . $note : ''));
            ach_order_store($o);
            return ['status' => 'inchisa'];
        case 'duplicate':
            $lines = [];
            foreach ($o['lines'] as $l) {
                $pr = ach_active_price($o['supplierId'], $l['productId']);
                $pk = ['packs' => $l['packs'] ?? null, 'packQty' => $l['packQty'] ?? null, 'packName' => $l['packName'] ?? null];
                $lines[] = ($pr ? ['productId' => $l['productId'], 'qty' => $l['qty'], 'priceId' => $pr['id'], 'supplierCode' => $l['supplierCode']]
                    : ['productId' => $l['productId'], 'qty' => $l['qty'], 'dispPrice' => $l['dispPrice'], 'dispPer' => $l['dispPer'], 'supplierCode' => $l['supplierCode']]) + $pk;
            }
            $n = ach_order_create(['supplierId' => $o['supplierId'], 'currency' => $o['currency'], 'deliveryPoint' => $o['deliveryPoint'], 'paymentDays' => $o['paymentDays'],
                'transport' => $o['transport'] ?? 'furnizor', 'unloadWindow' => $o['unloadWindow'] ?? null,
                'deliveryTerms' => $o['deliveryTerms'], 'notesSupplier' => $o['notesSupplier'], 'lines' => $lines, 'note' => 'Copie după ' . $o['number']], $u);
            return ['id' => $n['id'], 'number' => $n['number']];
        case 'bat':
            return ach_bat_decide($o, $b, $u);
        case 'comment':
            $msg = ach_text($b, 'message', 4000) ?? fail('Scrie mesajul.');
            ach_log('order', $o, 'comentariu', $msg, ach_bool($b, 'visible'));
            ach_order_store($o);
            return ['saved' => true];
        case 'delete':
            if ($o['status'] !== 'ciorna' || $o['submittedAt']) {
                fail('Se pot șterge doar ciornele netrimise niciodată la aprobare. Folosește „Anulează”.');
            }
            ach_files_remove_for($o['id']);
            ach_order_remove($o['id']);
            return ['deleted' => true];
    }
    fail('Acțiune necunoscută.', 404);
}

/** Trimiterea la furnizor: e-mail cu PDF atașat și linkul de confirmare, sau marcare manuală. */
function ach_order_send(array $o, array $b, array $u): array
{
    ach_order_check($o, ['aprobata', 'trimisa', 'confirmata', 'receptie_partiala'], 'trimisă');
    if ($o['status'] === 'aprobata') {
        ach_bat_require_files($o);
    }
    $o['token'] ??= bin2hex(random_bytes(32));
    $link = ach_supplier_url('comanda=' . $o['token']);
    $mode = ($b['mode'] ?? 'email') === 'manual' ? 'manual' : 'email';
    $clean = function ($list) {
        $out = [];
        foreach (is_array($list) ? array_slice($list, 0, 10) : [] as $e) {
            $e = clean_email_fix((string)$e);
            if ($e === '') {
                continue;
            }
            if (!ach_email_ok($e)) {
                fail('Adresa ' . mb_substr($e, 0, 80) . ' nu este validă.');
            }
            $out[] = $e;
        }
        return array_values(array_unique($out));
    };
    $to = $clean($b['to'] ?? []);
    $cc = $clean($b['cc'] ?? []);
    if ($mode === 'email') {
        if (!$to) {
            fail('Completează adresa de e-mail a furnizorului.');
        }
        $copy = trim((string)ach_cfg()['mailCc']);
        if ($copy !== '' && ach_email_ok($copy)) {
            $cc[] = $copy;
        }
        $mine = ach_user_email($u['id']);
        if (ach_bool($b, 'ccMe') && $mine) {
            $cc[] = $mine;
        }
        $message = ach_text($b, 'message', 4000) ?? 'Bună ziua, vă transmitem comanda noastră ' . $o['number'] . '.';
        $view = ach_order_payload($o, true);
        $rows = '';
        $h = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $td = 'padding:6px 7px;border:1px solid #e1e5eb;vertical-align:top';
        $txt = '';
        foreach ($view['lines'] as $l) {
            $detail = ach_line_pack_detail($l);
            $rows .= '<tr><td style="' . $td . ';white-space:nowrap;color:#3a4656">' . $h($l['supplierCode'] ?: '—') . '</td>'
                . '<td style="' . $td . '"><b>' . $h($l['description']) . '</b>' . ($l['requestedDate'] ? '<br><span style="color:#5f6b7d;font-size:12px">livrare ' . $h(ach_date_ro($l['requestedDate'])) . '</span>' : '') . '</td>'
                . '<td style="' . $td . ';text-align:right;white-space:nowrap"><b>' . $h(ach_line_qty_text($l)) . '</b>' . ($detail ? '<br><span style="color:#5f6b7d;font-size:12px">' . $h($detail) . '</span>' : '') . '</td>'
                . '<td style="' . $td . ';text-align:right;white-space:nowrap">' . ach_fmt($l['dispPrice']) . ' ' . $h($o['currency']) . ' / ' . $h($l['dispPer']) . '</td>'
                . '<td style="' . $td . ';text-align:right;white-space:nowrap">' . ach_money($l['total']) . '</td></tr>';
            $txt .= '- ' . ($l['supplierCode'] ? $l['supplierCode'] . ' · ' : '') . $l['description'] . ': ' . ach_line_qty_text($l) . ($detail ? ' ' . $detail : '') . ', ' . ach_fmt($l['dispPrice']) . ' ' . $o['currency'] . ' / ' . $l['dispPer'] . "\n";
        }
        $packs = ach_order_packs_text($o);
        $th = 'padding:6px 7px;border:1px solid #e1e5eb;background:#f6f7f9;font-size:12px;color:#3a4656';
        $table = '<table width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;margin:6px 0 10px;border-collapse:collapse">'
            . '<tr><th align="left" style="' . $th . '">Cod</th><th align="left" style="' . $th . '">Produs</th><th align="right" style="' . $th . '">Cantitate</th><th align="right" style="' . $th . '">Preț</th><th align="right" style="' . $th . '">Valoare</th></tr>'
            . $rows . '<tr><td style="' . $td . '" colspan="2"><b>Total</b></td><td style="' . $td . ';text-align:right;white-space:nowrap"><b>' . $h($packs ?? '') . '</b></td><td style="' . $td . '"></td>'
            . '<td style="' . $td . ';text-align:right;white-space:nowrap"><b>' . ach_money($o['totalNet']) . ' ' . $h($o['currency']) . '</b></td></tr></table>';
        $del = '';
        $delTxt = '';
        foreach (ach_order_delivery_rows($o) as [$k, $v]) {
            $del .= '<tr><td style="padding:3px 10px 3px 0;color:#5f6b7d;white-space:nowrap">' . $h($k) . '</td><td style="padding:3px 0"><b>' . $h($v) . '</b></td></tr>';
            $delTxt .= $k . ': ' . $v . "\n";
        }
        if ($o['deliveryPoint']) {
            $del .= '<tr><td style="padding:3px 10px 3px 0;color:#5f6b7d;white-space:nowrap;vertical-align:top">Adresa de livrare</td><td style="padding:3px 0"><b>' . nl2br($h($o['deliveryPoint'])) . '</b></td></tr>';
            $delTxt .= 'Adresa de livrare: ' . str_replace("\n", ', ', $o['deliveryPoint']) . "\n";
        }
        $blocks = [$message, ['html' => $table, 'text' => $txt . ($packs ? 'Total: ' . $packs . "\n" : '') . 'Valoare fără TVA: ' . ach_money($o['totalNet']) . ' ' . $o['currency']],
            ['html' => '<table cellpadding="0" cellspacing="0" style="font-size:13.5px;margin:0 0 14px">' . $del . '</table>', 'text' => $delTxt]];
        if (ach_order_bat($o)['summary']['needs'] > 0) {
            $blocks[] = 'Fișierele de tipar (grafica / bunul de tipar) sunt în linkul comenzii. Vă rugăm să ne trimiteți BAT-ul tot din link; tipărirea începe doar după aprobarea noastră.';
        }
        $body = ach_mail_body('Comandă de achiziție', 'Comanda ' . $o['number'], $blocks,
            'Vezi și confirmă comanda', $link, 'Din link vedeți comanda completă, o puteți descărca în PDF și puteți confirma cantitățile, prețul și termenul de livrare. Comanda este atașată și în PDF.');
        require_once __DIR__ . '/pdf.php';
        ach_send_mail($to, 'Comanda ' . $o['number'] . ' - ' . ach_cfg()['company']['name'], $body, array_values(array_unique($cc)), $mine,
            [[ach_order_pdf($o), ach_order_pdf_name($o), 'application/pdf']]);
    }
    $sentTo = $mode === 'email' ? implode(', ', $to) : (ach_str($b, 'sentNote', 190) ?? 'trimisă manual');
    $o = array_replace($o, ['sentAt' => now_iso(), 'sentTo' => mb_substr($sentTo, 0, 190), 'status' => $o['status'] === 'aprobata' ? 'trimisa' : $o['status']]);
    if ($to) {
        $o['contactEmail'] = $to[0];
    }
    ach_log('order', $o, 'trimitere', $mode === 'email' ? 'Trimisă pe e-mail la ' . $sentTo : 'Marcată ca trimisă (' . $sentTo . ')', true);
    ach_order_store($o);
    return ['status' => $o['status'], 'link' => $link, 'mode' => $mode];
}

/** Confirmarea furnizorului (din portal, din link sau introdusă de achiziții): diferențele marchează comanda „cu modificări”. */
function ach_order_confirm(array $o, array $in, string $source, array $actor): array
{
    ach_order_check($o, ['trimisa', 'confirmata'], 'confirmată');
    $byId = [];
    foreach (is_array($in['lines'] ?? null) ? $in['lines'] : [] as $l) {
        if (is_array($l) && is_string($l['id'] ?? null)) {
            $byId[$l['id']] = $l;
        }
    }
    $headDate = ach_date($in, 'confirmedDate');
    $notes = [];
    $changes = false;
    $maxDate = $headDate;
    $diffs = [];
    foreach ($o['lines'] as &$l) {
        $c = $byId[$l['id']] ?? [];
        $product = ach_get('prod', $l['productId']) ?? ['unit' => $l['unit']];
        $q = ach_num($c, 'confQty', 'cantitate confirmată') ?? (float)$l['qty'];
        if ($q < 0) {
            fail('Cantitatea confirmată nu poate fi negativă.');
        }
        $dp = ach_num($c, 'confPrice', 'preț confirmat');
        if ($dp !== null && $dp < 0) {
            fail('Prețul confirmat nu poate fi negativ.');
        }
        $unit = $dp === null ? (float)$l['unitPrice'] : $dp / ach_disp_factor($l['dispPer'], $product);
        $d = ach_date($c, 'confDate') ?? $headDate ?? $l['requestedDate'] ?? $o['requestedDate'];
        if ($d && (!$maxDate || $d > $maxDate)) {
            $maxDate = $d;
        }
        $qd = abs($q - (float)$l['qty']) > 1e-9;
        $pd = abs($unit - (float)$l['unitPrice']) > max(1e-6, (float)$l['unitPrice'] * 1e-6);
        if ($qd || $pd) {
            $changes = true;
            $diffs[] = $l['description'] . ($qd ? ': cantitate ' . ach_fmt($l['qty'], 3) . ' → ' . ach_fmt($q, 3) : '') . ($pd ? ': preț ' . ach_fmt($l['dispPrice']) . ' → ' . ach_fmt($unit * ach_disp_factor($l['dispPer'], $product)) : '');
        }
        // Nota de stoc a furnizorului rămâne dacă achizițiile înregistrează confirmarea fără ea.
        $l = array_replace($l, ['confQty' => $q, 'confPrice' => round($unit, 6), 'confDate' => $d,
            'confNote' => array_key_exists('confNote', $c) ? ach_str($c, 'confNote', 190) : ($l['confNote'] ?? null)]);
        if (!empty($l['confNote'])) {
            $notes[] = $l['description'] . ': ' . $l['confNote'];
        }
    }
    unset($l);
    $who = ach_kind($in, 'confirmedByName', 'person', 'Confirmat de', 120) ?? $actor['name'];
    $o = array_replace($o, ['status' => 'confirmata', 'confirmedAt' => now_iso(), 'confirmedDate' => $maxDate, 'hasChanges' => $changes, 'confirmedByName' => $who,
        'supplierNote' => ach_text($in, 'note', 2000)]);
    $msg = ($source === 'furnizor' ? 'Confirmată de furnizor' : 'Confirmare furnizor înregistrată') . ($maxDate ? ', livrare ' . ach_date_ro($maxDate) : '') . ($changes ? '. Modificări: ' . implode('; ', $diffs) : '')
        . ($notes ? '. Stoc: ' . implode('; ', $notes) : '');
    ach_log('order', $o, 'confirmare', $msg, true, $actor);
    ach_order_store($o);
    if ($source === 'furnizor') {
        ach_order_notify_creator($o, ($changes ? 'Confirmată cu modificări: ' : 'Confirmată: ') . $o['number'], 'Furnizorul a confirmat comanda', [$msg]);
    }
    return ['status' => 'confirmata', 'hasChanges' => $changes];
}

// ——— Recepție ——————————————————————————————————————————————————————————————————————————————

function ach_receipt_save(array $b, array $u): array
{
    $o = ach_need_doc('order', $b['orderId'] ?? null, 'Comanda nu există.');
    // Comanda deja trimisă, în reaprobare pentru modificările furnizorului: marfa poate sosi între timp. Recepția se înregistrează,
    // comanda rămâne la aprobare, iar starea (recepție parțială / recepționată) se stabilește la decizia aprobatorului.
    $reapproval = $o['status'] === 'asteapta_aprobare' && !empty($o['reapproval']) && !empty($o['sentAt']);
    if (!$reapproval) {
        ach_order_check($o, ['trimisa', 'confirmata', 'receptie_partiala', 'receptionata'], 'recepționată');
    }
    $lines = array_column($o['lines'], null, 'id');
    $r = ['id' => uuid(), 'docType' => in_array($b['docType'] ?? '', ['aviz', 'factura', 'cmr', 'altul'], true) ? $b['docType'] : 'aviz',
        'docNumber' => ach_kind($b, 'docNumber', 'code', 'Numărul documentului', 100), 'docDate' => ach_date($b, 'docDate'), 'receivedAt' => ach_date($b, 'receivedAt') ?? ach_today(),
        'receivedBy' => $u['id'], 'receivedByName' => $u['name'], 'notes' => ach_text($b, 'notes', 2000), 'createdAt' => now_iso(), 'lines' => []];
    $issues = 0;
    foreach (is_array($b['lines'] ?? null) ? $b['lines'] : [] as $rl) {
        $l = is_array($rl) ? ($lines[$rl['orderLineId'] ?? ''] ?? null) : null;
        if (!$l) {
            continue;
        }
        $qty = ach_num($rl, 'qty', 'cantitate recepționată');
        if (!$qty) {
            continue;
        }
        if ($qty < 0) {
            fail('Cantitatea recepționată nu poate fi negativă.');
        }
        $inv = ach_num($rl, 'invoicePrice', 'preț facturat');
        $product = ach_get('prod', $l['productId']) ?? ['unit' => $l['unit']];
        $conform = !array_key_exists('conform', $rl) || $rl['conform'] !== false;
        $issues += $conform ? 0 : 1;
        $r['lines'][] = ['orderLineId' => $l['id'], 'qty' => $qty, 'invoicePrice' => $inv === null ? null : round($inv / ach_disp_factor($l['dispPer'], $product), 6),
            'lot' => ach_kind($rl, 'lot', 'code', 'Lot', 100), 'conform' => $conform, 'note' => ach_str($rl, 'note', 190)];
    }
    if (!$r['lines']) {
        fail('Completează cantitatea primită pentru cel puțin un produs.');
    }
    $o['receipts'][] = $r;
    ach_order_receipt_status($o);
    ach_log('order', $o, 'receptie', 'Recepție înregistrată' . ($r['docNumber'] ? ' (doc. ' . $r['docNumber'] . ')' : '') . ': ' . count($r['lines']) . ' poziții' . ($issues ? ', ' . $issues . ' neconforme' : ''), true);
    ach_order_store($o);
    return ['id' => $r['id'], 'status' => $o['status']];
}

function ach_receipt_delete(array $b): array
{
    $o = ach_need_doc('order', $b['orderId'] ?? null, 'Comanda nu există.');
    if ($o['status'] === 'inchisa') {
        fail('Comanda este închisă.');
    }
    $r = null;
    foreach ($o['receipts'] as $x) {
        if ($x['id'] === ($b['id'] ?? '')) {
            $r = $x;
        }
    }
    if (!$r) {
        fail('Recepția nu există.', 404);
    }
    $o['receipts'] = array_values(array_filter($o['receipts'], fn($x) => $x['id'] !== $r['id']));
    ach_order_receipt_status($o);
    ach_log('order', $o, 'receptie', 'Recepție ștearsă' . ($r['docNumber'] ? ' (doc. ' . $r['docNumber'] . ')' : ''));
    ach_order_store($o);
    return ['deleted' => true, 'status' => $o['status']];
}

// ——— Documentul comenzii (PDF) ———————————————————————————————————————————————————————————————

function ach_order_pdf_name(array $o): string
{
    return 'ELECTRIC_Comanda_' . preg_replace('/[^A-Za-z0-9-]/', '', $o['number']) . '.pdf';
}

function ach_order_pdf(array $o): string
{
    require_once __DIR__ . '/pdf.php';
    $s = ach_get('sup', $o['supplierId']) ?? ['name' => '—'];
    $cfg = ach_cfg();
    $names = ach_user_names();
    $vat = round($o['totalNet'] * $o['vatRate'] / 100, 2);
    $vatLabel = $o['vatRegime'] === 'UE' ? 'TVA: taxare inversă (art. 196 Directiva 2006/112/CE)' : ($o['vatRegime'] === 'NONUE' ? 'TVA: se plătește în vamă' : 'TVA ' . ach_fmt($o['vatRate'], 2) . '%');
    $draft = !in_array($o['status'], ['aprobata', 'trimisa', 'confirmata', 'receptie_partiala', 'receptionata', 'inchisa'], true);
    $lines = [];
    $bat = ach_order_bat($o)['lines'];
    foreach ($o['lines'] as $l) {
        $p = ach_get('prod', $l['productId']);
        $b = $bat[$l['id']] ?? null;
        // Bunul de tipar: tipărirea începe doar după aprobare (scris pe comandă).
        $batText = $b && $b['needs'] ? ($b['status'] === 'aprobat' ? 'BAT aprobat: ' . ($b['decision']['fileName'] ?? '') . ', ' . ach_date_ro($b['decision']['at'])
            : 'BAT: tipărirea începe doar după aprobarea bunului de tipar de către ELECTRIC') : null;
        $lines[] = ['name' => $l['description'], 'details' => array_values(array_filter([ach_line_pack_detail($l), $batText,
            $l['supplierCode'] ? 'Cod furnizor: ' . $l['supplierCode'] : null, ($p['code'] ?? null) ? 'Cod ELECTRIC: ' . $p['code'] : null,
            $l['requestedDate'] ? 'Livrare: ' . ach_date_ro($l['requestedDate']) : null,
            ($l['confQty'] !== null && abs($l['confQty'] - $l['qty']) > 1e-9) ? 'Confirmat: ' . ach_fmt($l['confQty'], 3) . ' ' . ach_unit_label($l['unit']) : null,
            !empty($l['confNote']) ? 'Furnizor: ' . $l['confNote'] : null])),
            'qty' => ach_line_qty_text($l), 'price' => ach_fmt($l['dispPrice']) . ' / ' . $l['dispPer'],
            'total' => ach_money((float)$l['qty'] * (float)$l['unitPrice'])];
    }
    $addr = trim(implode(', ', array_filter([$s['address'] ?? null, $s['city'] ?? null, $s['country'] ?? null])));
    $doc = [
        'number' => $o['number'], 'date' => ach_date_ro($o['approvedAt'] ?: $o['createdAt']), 'draft' => $draft ? ($o['status'] === 'anulata' ? 'ANULATĂ' : 'DOCUMENT NEAPROBAT') : null,
        'buyer' => [$cfg['company']['name'], 'CUI ' . $cfg['company']['cui'] . ' · ' . $cfg['company']['regCom'], $cfg['company']['address'], $cfg['company']['phone'] . ' · ' . $cfg['company']['email']],
        'supplier' => array_values(array_filter([$s['name'], trim(($s['cui'] ?? '') !== '' ? 'CUI ' . $s['cui'] . (($s['regCom'] ?? '') ? ' · ' . $s['regCom'] : '') : (string)($s['regCom'] ?? '')),
            $addr, trim(($o['contactEmail'] ?: ($s['email'] ?? '')) . (($s['phone'] ?? '') ? ' · ' . $s['phone'] : ''), ' ·')])),
        'terms' => array_merge([['Încărcare la furnizor', $o['loadingDate'] ?? null ? ach_weekday_date($o['loadingDate']) : '—'],
            ['Descărcare la noi', $o['requestedDate'] ? ach_weekday_date($o['requestedDate']) : '—'], ['Program de descărcare', ($o['unloadWindow'] ?? null) ?: '—'],
            ['Transport', ACH_TRANSPORT[$o['transport'] ?? 'furnizor'] ?? '—']],
            [['Livrare confirmată', ach_date_ro($o['confirmedDate'])], ['Termen de plată', $o['paymentDays'] !== null ? $o['paymentDays'] . ' zile' : '—'],
                ['Condiții de livrare', $o['deliveryTerms'] ?: '—']]),
        'delivery' => $o['deliveryPoint'], 'currency' => $o['currency'], 'lines' => $lines,
        'totals' => [...(ach_order_packs_text($o) ? [['Total ambalaje', ach_order_packs_text($o)]] : []), ['Total fără TVA', ach_money($o['totalNet']) . ' ' . $o['currency']], [$vatLabel, $o['vatRate'] > 0 ? ach_money($vat) . ' ' . $o['currency'] : '—'],
            ['Total', ach_money($o['totalNet'] + $vat) . ' ' . $o['currency']]],
        'notes' => $o['notesSupplier'], 'conditions' => $cfg['conditions'],
        'sign' => [['Întocmit', $names[$o['createdBy']] ?? '—'], ['Aprobat', $o['approvedBy'] ? ($names[$o['approvedBy']] ?? '—') : '—'],
            ['Confirmat de furnizor', ($o['confirmedByName'] ?: '—') . ($o['confirmedAt'] ? ', ' . ach_date_ro($o['confirmedAt']) : '')]],
        'footer' => $cfg['company']['address'] . ' · ' . $cfg['company']['phone'] . ' · ' . $cfg['company']['email'] . ' · ' . $cfg['company']['site'],
    ];
    return (new OfferPDF(['documentVersion' => 6]))->purchaseOrder($doc);
}

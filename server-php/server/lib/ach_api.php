<?php
declare(strict_types=1);
/** Achiziții — rutele /api/ach/... (echipa) și /api/furnizor/... (portalul furnizorilor). */

require_once __DIR__ . '/ach_core.php';
require_once __DIR__ . '/ach_catalog.php';
require_once __DIR__ . '/ach_orders.php';
require_once __DIR__ . '/ach_bat.php';
require_once __DIR__ . '/ach_portal.php';
require_once __DIR__ . '/ach_reports.php';
require_once __DIR__ . '/ach_link.php';
require_once __DIR__ . '/ach_policy.php';
require_once __DIR__ . '/ach_sync.php';

/** Ce primește aplicația la deschiderea modulului: drepturi, parametri, liste pentru selecții, contoare. */
function ach_boot(array $u): array
{
    $cfg0 = ach_doc('cfg', []);
    if (empty($cfg0['seeded']) || ($cfg0['seedVersion'] ?? 1) < 2) {
        ach_tx(function () {
            ach_seed_categories();
            ach_seed_upgrade();
        });
    }
    // 2.20.1: furnizorii, preformele, materiile prime și produsele cumpărate din politica comercială apar singure aici.
    $sync = ach_sync_safe();
    // 2.12.0: comenzile salvate înainte de actualizare primesc o singură dată semnalul „peste politică” în rezumat.
    if (array_filter(ach_doc('oidx', []), fn($r) => !array_key_exists('policyAbove', $r))) {
        ach_tx(function () {
            $idx = ach_doc('oidx', []);
            foreach ($idx as $id => $r) {
                if (!array_key_exists('policyAbove', $r)) {
                    $o = ach_get('order', (string)$id);
                    $idx[$id]['policyAbove'] = $o ? count(ach_order_policy_above($o)) : 0;
                }
            }
            ach_set_doc('oidx', $idx);
        });
    }
    $counts = ['deAprobat' => 0, 'modificari' => 0, 'deTrimis' => 0, 'propuneri' => 0, 'bat' => 0];
    foreach (ach_doc('oidx', []) as $o) {
        $counts['bat'] += ($o['batPending'] ?? 0) > 0 && !in_array($o['status'], ['anulata', 'inchisa'], true) ? 1 : 0;
        $counts['politica'] = ($counts['politica'] ?? 0) + (($o['policyAbove'] ?? 0) > 0 && $o['status'] === 'asteapta_aprobare' ? 1 : 0);
        $counts['deAprobat'] += $o['status'] === 'asteapta_aprobare' ? 1 : 0;
        $counts['deTrimis'] += $o['status'] === 'aprobata' ? 1 : 0;
        $counts['modificari'] += $o['hasChanges'] && !in_array($o['status'], ['anulata', 'inchisa'], true) ? 1 : 0;
    }
    foreach (ach_all('price') as $x) {
        $counts['propuneri'] += $x['status'] === 'propus' ? 1 : 0;
    }
    $cfg = ach_cfg();
    require_once __DIR__ . '/mail.php';
    return [
        'me' => ach_me($u) + ['platformAdmin' => $u['role'] === 'admin', 'name' => $u['name'], 'policyVisible' => ach_policy_visible($u)], 'params' => ach_params(), 'units' => ACH_UNITS, 'currencies' => ACH_CURRENCIES, 'statuses' => ACH_STATUSES,
        'roles' => ACH_ROLES, 'categories' => ach_categories(), 'counts' => $counts, 'mail' => smtp_config()['configured'],
        'cfg' => ['prefix' => $cfg['prefix'], 'paymentDays' => $cfg['paymentDays'], 'tolerance' => $cfg['tolerance'], 'deliveryPoints' => $cfg['deliveryPoints'], 'company' => $cfg['company']['name'],
            'policyTolerance' => ach_policy_tolerance()],
        'suppliers' => array_values(array_map(fn($s) => array_intersect_key($s, array_flip(['id', 'name', 'currency', 'active', 'vatRegime', 'email', 'paymentDays', 'deliveryTerms', 'leadDays', 'contacts'])), ach_all('sup'))),
        'products' => array_values(array_map(fn($p) => array_intersect_key($p, array_flip(['id', 'name', 'code', 'unit', 'categoryId', 'weightG', 'packQty', 'packName', 'palletQty', 'moq', 'active', 'commercialProductId'])), ach_all('prod'))),
        'sync' => ['at' => $sync['at'] ?? null, 'linked' => $sync['linked'] ?? null, 'last' => $sync['last'] ?? null, 'error' => $sync['error'] ?? null],
    ];
}

function ach_handle(string $path, string $method, array $b, array $u): mixed
{
    $GLOBALS['ach_actor'] = ['kind' => 'user', 'id' => $u['id'], 'name' => $u['name']];
    $GLOBALS['ach_user'] = $u;
    $need = fn(string $right) => ach_need($u, $right);
    $need('view');
    $q = $_GET;
    if ($method === 'GET' && in_array($path, ['ach/products', 'ach/suppliers', 'ach/prices', 'ach/dashboard', 'ach/search'], true)) {
        ach_sync_safe();
    }
    if ($method === 'GET') {
        switch ($path) {
            case 'ach/boot':
                return ach_boot($u);
            case 'ach/dashboard':
                return ach_dashboard();
            case 'ach/orders':
                return ach_orders_list($q);
            case 'ach/line-price':
                $lp = ach_line_price($q);
                $pp = ach_get('prod', (string)($q['productId'] ?? ''));
                return $lp + ['policy' => $pp ? ach_policy_public(ach_policy_price($pp), $u) : null];
            case 'ach/policy/report':
                return ach_policy_report($q, $u);
            case 'ach/policy/catalog':
                $need('edit');
                $vis = ach_policy_visible($u);
                return ['items' => array_values(array_map(fn($i) => ['ref' => $i['ref'], 'label' => $i['label'], 'group' => $i['group'], 'unit' => $i['unit'],
                    'eur' => $vis ? $i['eur'] : null, 'note' => $vis ? ($i['note'] ?? null) : null], ach_policy_catalog())), 'edition' => ach_policy_state()['edition'] ?? null];
            case 'ach/suppliers':
                return ['suppliers' => ach_suppliers_list($q)];
            case 'ach/products':
                return ['products' => ach_products_list($q), 'categories' => ach_categories()];
            case 'ach/prices':
                return ['prices' => ach_prices_list($q)];
            case 'ach/history':
                return ['history' => ach_product_history((string)($q['productId'] ?? ''))];
            case 'ach/reports':
                return ach_reports($q);
            case 'ach/search':
                return ach_search((string)($q['q'] ?? ''));
            case 'ach/export':
                ach_export((string)($q['type'] ?? ''));
            case 'ach/settings':
                $need('admin');
                return ach_settings_get();
            case 'ach/commercial/products':
                $need('edit');
                return ['products' => ach_commercial_products((string)($q['q'] ?? ''))];
        }
        if (preg_match('~^ach/order/([A-Za-z0-9-]{1,64})(/pdf)?$~D', $path, $m)) {
            $o = ach_need_doc('order', $m[1], 'Comanda nu există.');
            if (!empty($m[2])) {
                download_bytes(ach_order_pdf($o), 'application/pdf', ach_order_pdf_name($o), ($q['download'] ?? '') !== '1');
            }
            $out = ach_order_payload($o, false, ach_me($u)['can']['edit']);
            // Prețul din politica comercială pe fiecare linie (orice depășire: aprobă doar administratorul).
            foreach ($out['lines'] as $i => $l) {
                $src = $o['lines'][$i] ?? null;
                $out['lines'][$i]['policy'] = $src ? ach_policy_public(ach_line_policy($o, $src), $u) : null;
            }
            $out['order']['policyAbove'] = ach_order_policy_above($o, ach_policy_visible($u));
            if ($u['role'] === 'admin') {
                // Costul nostru de fabricație lângă prețul furnizorului (doar administratorii văd costurile).
                foreach ($out['lines'] as &$l) {
                    $p = ach_get('prod', $l['productId']);
                    $c = $p ? ach_commercial_cost($p) : null;
                    if ($c && $c['ok'] && $c['manufacturing']) {
                        // Prețul furnizorului față de costul nostru (negativ = cumpărat e mai ieftin decât fabricat).
                        $f = ach_disp_factor($l['dispPer'], $p);
                        $ours = ach_convert($c['manufacturing'], 'RON', $o['currency']);
                        $l['ourCost'] = ['manufacturing' => round($ours * $f, 6), 'name' => $c['name'],
                            'pct' => $ours > 0 ? round(($l['unitPrice'] - $ours) / $ours * 100, 1) : null];
                    }
                }
                unset($l);
            }
            return $out;
        }
        if (preg_match('~^ach/supplier/([A-Za-z0-9-]{1,64})$~D', $path, $m)) {
            return ach_supplier_get($m[1]);
        }
        if (preg_match('~^ach/product/([A-Za-z0-9-]{1,64})$~D', $path, $m)) {
            return ach_product_get($m[1], $u);
        }
        if (preg_match('~^ach/file/([A-Za-z0-9-]{1,64})$~D', $path, $m)) {
            ach_file_download(ach_need_doc('file', $m[1], 'Fișierul nu există.'));
        }
        if (preg_match('~^ach/commercial/([A-Za-z0-9_-]{1,100})$~D', $path, $m)) {
            admin($u);
            return ach_for_commercial($m[1]);
        }
        fail('Operațiune inexistentă.', 404);
    }
    if ($method !== 'POST') {
        fail('Metodă neacceptată.', 405);
    }
    if (preg_match('~^ach/order/([A-Za-z0-9-]{1,64})/([a-z-]{3,20})$~D', $path, $m)) {
        $right = match ($m[2]) {
            'approve', 'reject' => 'approve',
            'cancel', 'comment', 'bat' => 'act',
            default => 'edit',
        };
        $need($right);
        return ach_tx(fn() => ach_order_action(ach_need_doc('order', $m[1], 'Comanda nu există.'), $m[2], $b, $u));
    }
    $routes = [
        'ach/order/save' => ['edit', fn() => ach_order_save($b, $u)],
        'ach/receipt/save' => ['edit', fn() => ach_receipt_save($b, $u)],
        'ach/receipt/delete' => ['edit', fn() => ach_receipt_delete($b)],
        'ach/supplier/save' => ['edit', fn() => ach_supplier_save($b)],
        'ach/supplier/delete' => ['edit', fn() => ach_supplier_delete($b)],
        'ach/contact/save' => ['edit', fn() => ach_contact_save(ach_need_doc('sup', $b['supplierId'] ?? null, 'Furnizorul nu există.'), $b)],
        'ach/contact/delete' => ['edit', fn() => ach_contact_delete(ach_need_doc('sup', $b['supplierId'] ?? null, 'Furnizorul nu există.'), (string)($b['id'] ?? ''))],
        'ach/product/save' => ['edit', fn() => ach_product_save($b)],
        'ach/product/delete' => ['edit', fn() => ach_product_delete($b)],
        'ach/product/policy-link' => ['edit', fn() => ach_product_policy_link($b)],
        'ach/category/save' => ['edit', fn() => ach_category_save($b)],
        'ach/category/delete' => ['edit', fn() => ach_category_delete($b)],
        'ach/price/save' => ['edit', fn() => ach_price_save($b)],
        'ach/price/delete' => ['edit', fn() => ach_price_delete($b)],
        'ach/price/decide' => ['edit', fn() => ach_price_decide($b)],
        'ach/suser/save' => ['edit', fn() => ach_suser_save($b)],
        'ach/suser/invite' => ['edit', fn() => ach_suser_invite($b, $u)],
        'ach/suser/delete' => ['edit', fn() => ach_suser_delete($b)],
        'ach/suser/access' => ['edit', fn() => ach_suser_access($b, $u)],
        'ach/settings/save' => ['admin', fn() => ach_settings_save($b)],
        'ach/rfq/send' => ['edit', fn() => ach_rfq_send($b, $u)],
        'ach/sync' => ['edit', fn() => ach_sync_commercial(true)],
        'ach/file/upload' => ['edit', function () use ($b, $u) {
            $entity = (string)($b['entity'] ?? '');
            $kind = ['order' => 'order', 'supplier' => 'sup', 'product' => 'prod'][$entity] ?? fail('Destinație invalidă pentru fișier.');
            $doc = ach_need_doc($kind, $b['entityId'] ?? null, 'Înregistrarea nu există.');
            // Pe o linie a comenzii: grafica (sau BAT-ul primit pe e-mail), vizibilă furnizorului.
            $lineId = ach_id_ok($b['lineId'] ?? null) ? $b['lineId'] : null;
            $extra = [];
            if ($lineId !== null) {
                if ($entity !== 'order') {
                    fail('Destinație invalidă pentru fișier.');
                }
                ach_bat_upload_check($doc, $lineId, false);
                $extra = ['lineId' => $lineId, 'kind' => ($b['kind'] ?? '') === 'bat' ? 'bat' : 'grafica'];
            }
            $visible = $entity === 'order' && ($lineId !== null || ach_bool($b, 'visible'));
            $r = ach_file_upload($entity, $doc['id'], $b, $visible, ['kind' => 'user', 'id' => $u['id'], 'name' => $u['name']], $extra);
            if (!$r['done']) {
                return $r;
            }
            $f = $r['file'];
            if ($entity === 'order' && $lineId !== null) {
                ach_bat_uploaded($doc, $f, false);
            } elseif ($entity === 'order') {
                ach_log('order', $doc, 'fisier', 'Fișier atașat: ' . $f['name'], $visible);
                ach_order_store($doc);
            }
            return ['done' => true, 'id' => $f['id'], 'name' => $f['name']];
        }],
        'ach/file/delete' => ['edit', function () use ($b) {
            $f = ach_need_doc('file', $b['id'] ?? null, 'Fișierul nu există.');
            if (ach_bat_file_locked($f)) {
                fail('BAT-ul aprobat nu se poate șterge. Dacă trebuie înlocuit, cere corecturi.');
            }
            ach_file_remove($f);
            if ($f['entity'] === 'order' && ($o = ach_get('order', $f['entityId']))) {
                ach_log('order', $o, 'fisier', 'Fișier șters: ' . $f['name'], $f['visible']);
                ach_order_store($o);
            }
            return ['deleted' => true];
        }],
        'ach/settings/demo' => ['admin', fn() => ($b['action'] ?? '') === 'clear' ? ach_demo_clear() : ach_demo_load($u)],
    ];
    if ($path === 'ach/settings/fx') {
        $need('edit');
        throttle('achfx:' . $u['id'], 10);
        return ach_settings_fx();
    }
    if (isset($routes[$path])) {
        [$right, $fn] = $routes[$path];
        $need($right);
        if ($path === 'ach/file/upload') {
            throttle('achupload:' . $u['id'], 400);
        }
        return ach_tx($fn);
    }
    fail('Operațiune inexistentă.', 404);
}

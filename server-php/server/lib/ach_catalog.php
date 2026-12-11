<?php
declare(strict_types=1);
/** Achiziții — categorii cu câmpuri proprii, materiale și produse, furnizori și contacte, prețuri, fișiere. */

// ——— Categorii ———————————————————————————————————————————————————————————————————————————————

/** Cele 11 categorii inițiale (aceleași ca în modulul predat), create o singură dată. */
function ach_seed_categories(): void
{
    $cfg = ach_doc('cfg', []);
    if (!empty($cfg['seeded']) || ach_all('cat')) {
        return;
    }
    $sel = fn($key, $label, $opts) => ['key' => $key, 'label' => $label, 'type' => 'select', 'unit' => '', 'options' => $opts, 'inName' => false];
    $num = fn($key, $label, $unit) => ['key' => $key, 'label' => $label, 'type' => 'number', 'unit' => $unit, 'options' => [], 'inName' => false];
    $txt = fn($key, $label) => ['key' => $key, 'label' => $label, 'type' => 'text', 'unit' => '', 'options' => [], 'inName' => false];
    $threads = ['PCO1881', 'PCO1810', '28/410', 'BRC38', 'BRC48', 'Alt filet'];
    $cats = [
        ['Materii prime (granule)', 'MP', 'kg', 'kg', 1, 'Polimeri virgini și reciclați pentru suflare, injecție și extrudare.', [
            $sel('polimer', 'Polimer', ['PET', 'rPET', 'HDPE', 'rHDPE', 'LDPE', 'LLDPE', 'rLDPE Color', 'rLDPE Transparent', 'rLDPE Negru', 'PP', 'Compound compostabil (EN 13432)']),
            $txt('grad', 'Grad / denumire comercială'), $num('mfi', 'Indice de curgere (MFI)', 'g/10 min'), $num('densitate', 'Densitate', 'g/cm³'),
            $sel('ambalare', 'Ambalare', ['Sac 25 kg', 'Octabină', 'Big bag', 'Vrac']), $sel('contact_alimentar', 'Contact alimentar', ['Da', 'Nu'])]],
        ['Coloranți și aditivi', 'MB', 'kg', 'kg', 1, 'Masterbatch de culoare și aditivi dozați gravimetric.', [
            $sel('tip', 'Tip', ['Masterbatch culoare', 'Masterbatch alb', 'Masterbatch negru', 'Aditiv UV', 'Aditiv ignifug', 'Aditiv slip / antiblock', 'Aditiv antistatic', 'Aditiv de procesare', 'Alt aditiv']),
            $txt('culoare', 'Culoare'), $txt('cod_culoare', 'Cod culoare (RAL / Pantone)'), $sel('suport', 'Polimer suport', ['PE', 'PP', 'PET', 'Universal']), $num('doza', 'Doză recomandată', '%')]],
        ['Preforme PET', 'PF', 'buc', 'buc', 1000, 'Greutatea preformei se completează la „Greutate pe bucată”.', [
            $sel('filet', 'Filet', $threads), $txt('culoare', 'Culoare'), $sel('material', 'Material', ['PET virgin', 'rPET 25%', 'rPET 50%', 'rPET 100%']), $num('lungime', 'Lungime', 'mm')]],
        ['Capace și mânere', 'CM', 'buc', 'buc', 1000, 'Închideri cumpărate (cele produse intern nu se comandă de aici).', [
            $sel('tip', 'Tip', ['Capac', 'Capac cu garanție', 'Capac child-resistant', 'Mâner', 'Ansamblu capac + mâner', 'Linere / garnituri']),
            $sel('filet', 'Filet / diametru', $threads), $txt('culoare', 'Culoare'), $sel('material', 'Material', ['HDPE', 'LDPE', 'PP'])]],
        ['Sisteme de dozare și pulverizare', 'SD', 'buc', 'buc', 1000, 'Pompe, sprayere și triggere (distribuite).', [
            $sel('tip', 'Tip', ['Pompă', 'Pompă spumă', 'Sprayer', 'Trigger', 'Capac flip-top', 'Capac push-pull']), $sel('filet', 'Filet', ['24/410', '28/400', '28/410', 'Alt filet']),
            $num('tub', 'Lungime tub', 'mm'), $num('doza', 'Doză', 'ml'), $txt('culoare', 'Culoare')]],
        ['Capace aluminiu pentru doze', 'AL', 'buc', 'buc', 1000, 'Capace Stay-On-Tab pentru dozele PET.', [
            $sel('diametru', 'Diametru', ['Ø202', 'Ø211']), $sel('tip', 'Tip', ['Stay-On-Tab', 'Deschidere completă']), $txt('finisaj', 'Finisaj / culoare')]],
        ['Etichete', 'ET', 'buc', 'buc', 1000, 'Sleeve-uri și etichete pentru clienți. Electric aplică eticheta, nu o tipărește.', [
            $sel('tip', 'Tip', ['Sleeve termocontractabil', 'Autoadezivă', 'Wrap-around', 'IML']), $sel('material', 'Material', ['PETG', 'OPS', 'PVC', 'PP', 'Hârtie']),
            $num('latime', 'Lățime', 'mm'), $num('inaltime', 'Înălțime', 'mm'), $num('culori', 'Număr de culori', ''), $txt('pentru', 'Pentru clientul / produsul'), $num('mandrina', 'Diametru mandrină', 'mm')]],
        ['Tuburi de carton', 'TC', 'buc', 'buc', 1, 'Mandrine pentru folii, saci și pungi pe rolă.', [
            $num('diam_int', 'Diametru interior', 'mm'), $num('perete', 'Grosime perete', 'mm'), $num('lungime', 'Lungime', 'mm'),
            $sel('utilizare', 'Utilizare', ['Folie stretch', 'Saci menajeri pe rolă', 'Folie construcții / solar', 'Pungi la rolă', 'Altă utilizare'])]],
        ['Ambalaje de livrare', 'AM', 'buc', 'buc', 1, 'Cutii, paleți, separatoare, colțare, bandă, etichete de palet.', [
            $sel('tip', 'Tip', ['Cutie carton', 'Palet lemn', 'Palet EUR', 'Separator carton', 'Colțar', 'Bandă adezivă', 'Sac de ambalare', 'Etichetă palet']),
            $txt('dimensiuni', 'Dimensiuni (L×l×h mm)'), $txt('calitate', 'Calitate (ex.: carton 5 straturi)')]],
        ['Consumabile producție', 'CP', 'buc', 'buc', 1, 'Cerneluri, solvenți, clișee, lame, uleiuri, filtre.', [
            $sel('tip', 'Tip', ['Cerneală', 'Solvent', 'Clișeu tipar', 'Lamă / cuțit', 'Ulei / lubrifiant', 'Filtru', 'Bandă / adeziv', 'Alt consumabil']), $txt('specificatie', 'Specificație')]],
        ['Produse pentru revânzare', 'RV', 'buc', 'buc', 1, 'Produse pe care le fabricăm de obicei, cumpărate de la alți producători când suntem la capacitate maximă (sau revândute).', [
            $txt('tip', 'Tip produs'), $txt('specificatie', 'Specificație')]],
    ];
    $i = 0;
    foreach ($cats as $c) {
        ach_put('cat', ['id' => uuid(), 'parentId' => null, 'name' => $c[0], 'code' => $c[1], 'unit' => $c[2], 'priceMode' => $c[3], 'pricePer' => $c[4],
            'description' => $c[5], 'fields' => $c[6], 'sort' => $i += 10, 'active' => true]);
    }
    ach_set_doc('cfg', array_replace($cfg, ['seeded' => true]));
}

/**
 * 2.11.0: categorii noi (cerneluri și solvenți, clișee, consumabile de tipar, adezivi, piese de schimb) și „fișiere de tipar / BAT”
 * pe Etichete și Clișee. Se adaugă o singură dată, fără să schimbe categoriile modificate de administrator.
 */
function ach_seed_upgrade(): void
{
    $cfg = ach_doc('cfg', []);
    if (($cfg['seedVersion'] ?? 1) >= 2) {
        return;
    }
    $sel = fn($key, $label, $opts) => ['key' => $key, 'label' => $label, 'type' => 'select', 'unit' => '', 'options' => $opts, 'inName' => false];
    $num = fn($key, $label, $unit) => ['key' => $key, 'label' => $label, 'type' => 'number', 'unit' => $unit, 'options' => [], 'inName' => false];
    $txt = fn($key, $label) => ['key' => $key, 'label' => $label, 'type' => 'text', 'unit' => '', 'options' => [], 'inName' => false];
    $byCode = [];
    $sort = 0;
    foreach (ach_all('cat') as $c) {
        $byCode[strtoupper((string)($c['code'] ?? ''))] = $c;
        $sort = max($sort, (int)($c['sort'] ?? 0));
    }
    $new = [
        ['Cerneluri și solvenți', 'CR', 'kg', 'kg', 1, 'Cerneluri pentru tipar (flexo, UV, pe bază de apă, inkjet de marcare), lacuri, diluanți și solvenți de curățare.', false, [
            $sel('tip', 'Tip', ['Cerneală flexo solvent', 'Cerneală flexo pe bază de apă', 'Cerneală UV', 'Cerneală rotogravură', 'Cerneală inkjet (marcare)', 'Make-up / solvent inkjet',
                'Lac', 'Diluant', 'Solvent de curățare', 'Aditiv pentru cerneală']),
            $txt('culoare', 'Culoare'), $txt('cod_culoare', 'Cod culoare (Pantone / CMYK)'), $sel('suport', 'Suport', ['PE', 'PP', 'PET', 'Hârtie / carton', 'Universal']),
            $txt('utilaj', 'Utilaj / imprimantă'), $sel('ambalaj', 'Ambalaj', ['Cutie 1 kg', 'Bidon 5 kg', 'Bidon 10 kg', 'Bidon 20 kg', 'Butoi 200 l', 'Cartuș', 'Flacon', 'Alt ambalaj']),
            $sel('contact_alimentar', 'Contact alimentar (migrare redusă)', ['Da', 'Nu']), $num('valabilitate', 'Valabilitate', 'luni')]],
        ['Clișee de tipar', 'CL', 'buc', 'buc', 1, 'Clișee fotopolimer și manșoane pentru imprimarea foliilor și pungilor. Se comandă cu grafica (BAT).', true, [
            $sel('tip', 'Tip', ['Clișeu fotopolimer', 'Clișeu digital (HD)', 'Manșon / sleeve', 'Montaj pe manșon']), $txt('lucrare', 'Pentru lucrarea / clientul'),
            $txt('culoare', 'Culoare / separație'), $txt('dimensiuni', 'Dimensiuni (mm)'), $num('grosime', 'Grosime', 'mm')]],
        ['Consumabile de tipar', 'CT', 'buc', 'buc', 1, 'Benzi de montaj, racle, ribbon termotransfer, curățarea aniloxului.', false, [
            $sel('tip', 'Tip', ['Bandă dublu adezivă pentru montaj', 'Racletă / doctor blade', 'Ribbon termotransfer', 'Curățare anilox', 'Alt consumabil']),
            $txt('dimensiuni', 'Dimensiuni'), $txt('utilaj', 'Compatibil cu (utilaj)')]],
        ['Adezivi și benzi', 'AD', 'buc', 'buc', 1, 'Adezivi hot-melt și pe bază de apă, benzi adezive pentru ambalare.', false, [
            $sel('tip', 'Tip', ['Hot-melt', 'Adeziv pe bază de apă', 'Bandă adezivă', 'Bandă dublu adezivă', 'Alt adeziv']), $num('latime', 'Lățime', 'mm'),
            $num('lungime', 'Lungime', 'm'), $txt('specificatie', 'Specificație')]],
        ['Piese de schimb și întreținere', 'PS', 'buc', 'buc', 1, 'Piese pentru utilaje, uleiuri, lubrifianți și filtre.', false, [
            $txt('utilaj', 'Utilaj'), $txt('cod_piesa', 'Cod piesă producător'), $txt('producator', 'Producător'),
            $sel('tip', 'Tip', ['Piesă de schimb', 'Ulei / lubrifiant', 'Filtru', 'Rezistență / termocuplu', 'Curea / rulment', 'Altă piesă'])]],
    ];
    foreach ($new as $c) {
        if (isset($byCode[$c[1]])) {
            continue;
        }
        ach_put('cat', ['id' => uuid(), 'parentId' => null, 'name' => $c[0], 'code' => $c[1], 'unit' => $c[2], 'priceMode' => $c[3], 'pricePer' => $c[4],
            'description' => $c[5], 'artwork' => $c[6], 'fields' => $c[7], 'sort' => $sort += 10, 'active' => true]);
    }
    if (isset($byCode['CP']) && ($byCode['CP']['description'] ?? '') === 'Cerneluri, solvenți, clișee, lame, uleiuri, filtre.') {
        ach_put('cat', array_replace($byCode['CP'], ['description' => 'Lame, cuțite, filtre și alte consumabile de producție (cernelurile și clișeele au categorii proprii).']));
    }
    if (isset($byCode['ET']) && !array_key_exists('artwork', $byCode['ET'])) {
        ach_put('cat', $byCode['ET'] + ['artwork' => true]);
    }
    ach_set_doc('cfg', array_replace(ach_doc('cfg', []), ['seedVersion' => 2]));
}

function ach_categories(): array
{
    $cats = array_values(ach_all('cat'));
    usort($cats, fn($a, $b) => [$a['sort'], $a['name']] <=> [$b['sort'], $b['name']]);
    $count = [];
    foreach (ach_all('prod') as $p) {
        if ($p['active']) {
            $count[$p['categoryId']] = ($count[$p['categoryId']] ?? 0) + 1;
        }
    }
    return array_map(fn($c) => $c + ['products' => $count[$c['id']] ?? 0], $cats);
}

function ach_slug(string $s): string
{
    $s = strtr(mb_strtolower($s), ['ă' => 'a', 'â' => 'a', 'î' => 'i', 'ș' => 's', 'ş' => 's', 'ț' => 't', 'ţ' => 't']);
    return trim((string)preg_replace('/[^a-z0-9]+/', '_', $s), '_') ?: 'camp';
}

function ach_clean_fields(mixed $fields): array
{
    $out = [];
    $seen = [];
    foreach (is_array($fields) ? array_slice($fields, 0, 40) : [] as $f) {
        if (!is_array($f)) {
            continue;
        }
        $label = trim((string)($f['label'] ?? ''));
        if ($label === '') {
            continue;
        }
        $key = ach_slug(trim((string)($f['key'] ?? '')) ?: $label);
        $base = $key;
        $i = 2;
        while (isset($seen[$key])) {
            $key = $base . '_' . $i++;
        }
        $seen[$key] = true;
        $type = in_array($f['type'] ?? 'text', ['text', 'number', 'select'], true) ? ($f['type'] ?? 'text') : 'text';
        $opts = [];
        if ($type === 'select') {
            $raw = is_array($f['options'] ?? null) ? $f['options'] : preg_split('/[\n;]+/', (string)($f['options'] ?? ''));
            foreach ($raw as $o) {
                $o = trim((string)$o);
                if ($o !== '' && !in_array($o, $opts, true) && count($opts) < 100) {
                    $opts[] = mb_substr($o, 0, 120);
                }
            }
            if (!$opts) {
                fail('Câmpul „' . $label . '” este o listă și are nevoie de cel puțin o opțiune.');
            }
        }
        $out[] = ['key' => $key, 'label' => mb_substr($label, 0, 80), 'type' => $type, 'unit' => mb_substr(trim((string)($f['unit'] ?? '')), 0, 20), 'options' => $opts, 'inName' => !empty($f['inName'])];
    }
    return $out;
}

function ach_category_save(array $b): array
{
    $id = $b['id'] ?? null;
    $old = $id ? ach_need_doc('cat', $id, 'Categoria nu există.') : null;
    $name = ach_str($b, 'name', 120) ?? fail('Completează numele categoriei.');
    $unit = (string)($b['unit'] ?? 'buc');
    if (!isset(ACH_UNITS[$unit])) {
        fail('Unitate de măsură necunoscută.');
    }
    $parent = ach_str($b, 'parentId', 64);
    if ($parent !== null && ($parent === $id || !ach_get('cat', $parent))) {
        fail('Categoria părinte nu este validă.');
    }
    $c = array_replace($old ?? ['id' => uuid()], [
        'name' => $name, 'code' => ach_kind($b, 'code', 'code', 'Codul categoriei', 50), 'parentId' => $parent, 'unit' => $unit,
        'priceMode' => in_array($b['priceMode'] ?? 'buc', ['kg', 'buc', 'kg_buc'], true) ? ($b['priceMode'] ?? 'buc') : 'buc',
        'pricePer' => in_array((float)($b['pricePer'] ?? 1), [1.0, 1000.0], true) ? (float)$b['pricePer'] : 1, 'fields' => ach_clean_fields($b['fields'] ?? []),
        'description' => ach_text($b, 'description', 1000), 'sort' => ach_int($b, 'sort') ?? ($old['sort'] ?? 100), 'active' => ($b['active'] ?? true) !== false,
        'artwork' => ach_bool($b, 'artwork'),
    ]);
    ach_put('cat', $c);
    return ['id' => $c['id']];
}

function ach_category_delete(array $b): array
{
    $c = ach_need_doc('cat', $b['id'] ?? null, 'Categoria nu există.');
    foreach (ach_all('prod') as $p) {
        if ($p['categoryId'] === $c['id']) {
            fail('Categoria are produse. Mută-le în altă categorie sau dezactiveaz-o.');
        }
    }
    foreach (ach_all('cat') as $x) {
        if (($x['parentId'] ?? null) === $c['id']) {
            fail('Categoria are subcategorii.');
        }
    }
    ach_del('cat', $c['id']);
    return ['deleted' => true];
}

function ach_category_ids(string $id): array
{
    $ids = [$id];
    $frontier = [$id];
    while ($frontier) {
        $kids = [];
        foreach (ach_all('cat') as $c) {
            if (in_array($c['parentId'] ?? null, $frontier, true) && !in_array($c['id'], $ids, true)) {
                $kids[] = $c['id'];
            }
        }
        $ids = array_merge($ids, $kids);
        $frontier = $kids;
    }
    return $ids;
}

// ——— Prețuri: vederi ——————————————————————————————————————————————————————————————————————————

/** Prețul cu tot ce trebuie afișat: text, normalizare la cursul curent, furnizor, produs, expirare. */
function ach_price_view(array $x): ?array
{
    $p = ach_get('prod', $x['productId']);
    $s = ach_get('sup', $x['supplierId']);
    if (!$p || !$s) {
        return null;
    }
    $n = ach_normalize($x, $p);
    $base = !empty($x['baseId']) ? ach_get('price', $x['baseId']) : null;
    $bn = $base ? ach_normalize($base, $p) : null;
    $v = $x;
    unset($v['history']);
    // Față de politica comercială (doar în platformă; portalul furnizorului nu primește aceste câmpuri).
    if (function_exists('ach_policy_price') && isset($GLOBALS['ach_user'])) {
        $pol = ach_policy_price($p);
        if ($pol && $pol['eurUnit'] && $n['eurUnit'] !== null) {
            $diff = ($n['eurUnit'] - $pol['eurUnit']) / $pol['eurUnit'] * 100;
            $v['policyAbove'] = $n['eurUnit'] > $pol['eurUnit'] * (1 + ach_policy_tolerance() / 100) * (1 + 1e-6);
            if (ach_policy_shows($GLOBALS['ach_user'], $pol['ref'])) {
                $v += ['policyEurUnit' => $pol['eurUnit'], 'policyDiffPct' => round($diff, 2), 'policyLabel' => $pol['label']];
            }
        }
    }
    return $v + ['display' => ach_price_text($x, $p), 'normEurKg' => $n['eurKg'], 'normEurUnit' => $n['eurUnit'], 'supplierName' => $s['name'], 'supplierCurrency' => $s['currency'],
        'productName' => $p['name'], 'productCode' => $p['code'] ?? null, 'productUnit' => $p['unit'], 'productWeight' => $p['weightG'] ?? null, 'categoryId' => $p['categoryId'],
        'expired' => !empty($x['validTo']) && $x['validTo'] < ach_today(), 'baseEurUnit' => $bn['eurUnit'] ?? null, 'baseEurKg' => $bn['eurKg'] ?? null,
        'baseDisplay' => $base ? ach_price_text($base, $p) : null];
}

function ach_prices_where(callable $keep): array
{
    $out = [];
    foreach (ach_all('price') as $x) {
        if ($keep($x)) {
            $v = ach_price_view($x);
            if ($v) {
                $out[] = $v;
            }
        }
    }
    usort($out, fn($a, $b) => [$a['productName'], $a['normEurUnit'] ?? INF] <=> [$b['productName'], $b['normEurUnit'] ?? INF]);
    return $out;
}

function ach_prices_list(array $q): array
{
    $st = (string)($q['status'] ?? 'activ');
    $soon = (new DateTimeImmutable(ach_today()))->modify('+14 day')->format('Y-m-d');
    $cats = !empty($q['categoryId']) ? ach_category_ids((string)$q['categoryId']) : null;
    $text = mb_strtolower(trim((string)($q['q'] ?? '')));
    $rows = ach_prices_where(function ($x) use ($st, $soon, $q) {
        if ($st === 'expira') {
            return $x['status'] === 'activ' && !empty($x['validTo']) && $x['validTo'] <= $soon;
        }
        return ($st === 'toate' || $x['status'] === $st)
            && (empty($q['supplierId']) || $x['supplierId'] === $q['supplierId'])
            && (empty($q['productId']) || $x['productId'] === $q['productId']);
    });
    return array_values(array_filter($rows, fn($r) => (!$cats || in_array($r['categoryId'], $cats, true))
        && ($text === '' || str_contains(mb_strtolower($r['productName'] . ' ' . $r['supplierName'] . ' ' . ($r['productCode'] ?? '') . ' ' . ($r['supplierCode'] ?? '')), $text))));
}

/** Istoricul prețurilor unui produs (toți furnizorii), în ordine cronologică. */
function ach_product_history(string $productId): array
{
    $out = [];
    foreach (ach_all('price') as $x) {
        if ($x['productId'] !== $productId) {
            continue;
        }
        $s = ach_get('sup', $x['supplierId']);
        foreach ($x['history'] ?? [] as $h) {
            $out[] = $h + ['priceId' => $x['id'], 'supplierId' => $x['supplierId'], 'supplierName' => $s['name'] ?? '—'];
        }
    }
    usort($out, fn($a, $b) => strcmp($a['at'], $b['at']));
    return $out;
}

// ——— Materiale și produse ——————————————————————————————————————————————————————————————————————

function ach_products_list(array $q): array
{
    $text = mb_strtolower(trim((string)($q['q'] ?? '')));
    $cats = !empty($q['categoryId']) ? ach_category_ids((string)$q['categoryId']) : null;
    $act = (string)($q['active'] ?? '1');
    $byProduct = [];
    foreach (ach_all('price') as $x) {
        if ($x['status'] === 'activ') {
            $byProduct[$x['productId']][] = $x;
        }
    }
    $out = [];
    foreach (ach_all('prod') as $p) {
        if (($act === '1' && !$p['active']) || ($act === '0' && $p['active'])) {
            continue;
        }
        if ($cats && !in_array($p['categoryId'], $cats, true)) {
            continue;
        }
        $list = $byProduct[$p['id']] ?? [];
        if (!empty($q['supplierId']) && !array_filter($list, fn($x) => $x['supplierId'] === $q['supplierId'])) {
            continue;
        }
        if (($q['noPrice'] ?? '') === '1' && $list) {
            continue;
        }
        if ($text !== '' && !str_contains(mb_strtolower($p['name'] . ' ' . ($p['code'] ?? '') . ' ' . ($p['codComercial'] ?? '') . ' ' . ($p['codWinmentor'] ?? '') . ' ' . implode(' ', array_map('strval', $p['attrs'] ?? []))), $text)) {
            continue;
        }
        $best = null;
        $bestKg = null;
        $pref = null;
        $sups = [];
        foreach ($list as $x) {
            $n = ach_normalize($x, $p);
            $best = $n['eurUnit'] !== null && ($best === null || $n['eurUnit'] < $best) ? $n['eurUnit'] : $best;
            $bestKg = $n['eurKg'] !== null && ($bestKg === null || $n['eurKg'] < $bestKg) ? $n['eurKg'] : $bestKg;
            $sups[$x['supplierId']] = true;
            if (!empty($x['preferred'])) {
                $pref = ach_get('sup', $x['supplierId'])['name'] ?? null;
            }
        }
        $out[] = ach_product_public($p) + ['bestEurUnit' => $best, 'bestEurKg' => $bestKg, 'supplierCount' => count($sups), 'preferredSupplier' => $pref];
    }
    $sort = array_column(ach_categories(), 'sort', 'id');
    usort($out, fn($a, $b) => [$sort[$a['categoryId']] ?? 999, $a['name']] <=> [$sort[$b['categoryId']] ?? 999, $b['name']]);
    return $out;
}

function ach_product_public(array $p): array
{
    $v = $p;
    unset($v['events']);
    $v['categoryName'] = ach_get('cat', $p['categoryId'])['name'] ?? 'Fără categorie';
    return $v;
}

/** Legătura cu prețul din politica comercială: un element existent din catalog sau nimic. */
function ach_policy_ref_in(array $b, ?array $old): ?string
{
    if (!array_key_exists('policyRef', $b)) {
        return $old['policyRef'] ?? null;
    }
    $ref = trim((string)($b['policyRef'] ?? ''));
    if ($ref === ($old['policyRef'] ?? null) || ($ref === '' && empty($old['policyRef']))) {
        return $ref === '' ? null : $ref;
    }
    // O legătură existentă (de care depinde aprobarea peste politică) o schimbă sau o scoate doar administratorul.
    if (!empty($old['policyRef']) && (($GLOBALS['ach_user']['role'] ?? '') !== 'admin')) {
        fail('Legătura cu politica comercială o schimbă sau o scoate doar administratorul.', 403);
    }
    if ($ref === '') {
        return null;
    }
    if (!preg_match('/^(preform|flexmat|index|family|cap|config):[A-Za-z0-9_.\-]{1,100}$/D', $ref) || !ach_policy_item($ref)) {
        fail('Elementul ales din politica comercială nu mai există. Alege din nou.');
    }
    return $ref;
}

function ach_product_save(array $b): array
{
    $id = $b['id'] ?? null;
    $old = $id ? ach_need_doc('prod', $id, 'Produsul nu există.') : null;
    $name = ach_kind($b, 'name', 'product', 'Denumirea', 200) ?? fail('Completează denumirea produsului.');
    $cat = ach_get('cat', $b['categoryId'] ?? null) ?? fail('Alege categoria produsului.');
    $unit = (string)($b['unit'] ?? $cat['unit']);
    if (!isset(ACH_UNITS[$unit])) {
        fail('Unitate de măsură necunoscută.');
    }
    $code = ach_kind($b, 'code', 'code', 'Codul intern', 60);
    if ($code !== null) {
        foreach (ach_all('prod') as $x) {
            if ($x['id'] !== $id && mb_strtolower($x['code'] ?? '') === mb_strtolower($code)) {
                fail('Codul „' . $code . '” este folosit deja de alt produs.');
            }
        }
    }
    $attrs = [];
    foreach ($cat['fields'] ?? [] as $f) {
        $v = $b['attrs'][$f['key']] ?? null;
        if ($v === null || $v === '' || is_array($v)) {
            continue;
        }
        if ($f['type'] === 'number') {
            $attrs[$f['key']] = ach_num(['v' => $v], 'v', $f['label']);
        } else {
            $attrs[$f['key']] = mb_substr(trim((string)$v), 0, 200);
        }
    }
    $weight = ach_num($b, 'weightG', 'greutate');
    if ($weight !== null && $weight < 0) {
        fail('Greutatea nu poate fi negativă.');
    }
    $commercial = ach_str($b, 'commercialProductId', 100);
    // Produsul comercial cumpărat dă prețul din politică: schimbarea legăturii existente o face doar administratorul.
    if ($old && !empty($old['commercialProductId']) && $commercial !== $old['commercialProductId'] && (($GLOBALS['ach_user']['role'] ?? '') !== 'admin')
        && str_starts_with((string)(ach_policy_price($old)['ref'] ?? ''), 'purchase:')) {
        fail('Legătura cu politica comercială o schimbă sau o scoate doar administratorul.', 403);
    }
    $p = array_replace($old ?? ['id' => uuid(), 'createdAt' => now_iso(), 'events' => [], 'demo' => false], [
        'code' => $code, 'name' => $name, 'categoryId' => $cat['id'], 'unit' => $unit, 'weightG' => $weight,
        'packName' => ach_str($b, 'packName', 60), 'packQty' => ach_num($b, 'packQty', 'cantitate pe ambalaj'), 'palletQty' => ach_num($b, 'palletQty', 'cantitate pe palet'),
        'moq' => ach_num($b, 'moq', 'cantitate minimă'), 'attrs' => (object)$attrs, 'codComercial' => ach_kind($b, 'codComercial', 'code', 'Codul în politica comercială', 100), 'codWinmentor' => ach_kind($b, 'codWinmentor', 'code', 'Codul WinMentor', 100),
        'policyRef' => ach_policy_ref_in($b, $old),
        'commercialProductId' => $commercial, 'notes' => ach_text($b, 'notes', 3000), 'active' => ($b['active'] ?? true) !== false, 'updatedAt' => now_iso(),
    ]);
    // 2.20.1: varianta particulară (culoare, cod) a unui element general preluat din politica comercială.
    if (!$old && ach_id_ok($b['variantOf'] ?? null) && ach_get('prod', $b['variantOf'])) {
        $p['variantOf'] = $b['variantOf'];
    }
    $msg = $old ? 'Produs modificat' : 'Produs creat';
    if (($p['policyRef'] ?? null) !== ($old['policyRef'] ?? null)) {
        $msg .= ' · ' . ($p['policyRef'] ? 'legat de politica comercială: ' . (ach_policy_item($p['policyRef'])['label'] ?? $p['policyRef']) : 'fără legătură cu politica comercială');
    }
    ach_log('product', $p, $old ? 'modificare' : 'creare', $msg);
    ach_put('prod', $p);
    return ['id' => $p['id']];
}

/** „Leagă” din fișa produsului: doar legătura cu prețul din politica comercială (sau fără legătură). */
function ach_product_policy_link(array $b): array
{
    $p = ach_need_doc('prod', $b['id'] ?? null, 'Produsul nu există.');
    $ref = ach_policy_ref_in(['policyRef' => $b['policyRef'] ?? null], $p);
    $item = ach_policy_item($ref);
    $p['policyRef'] = $ref;
    $p['updatedAt'] = now_iso();
    ach_log('product', $p, 'modificare', $item ? 'Legat de politica comercială: ' . $item['label'] : 'Legătura cu politica comercială a fost scoasă');
    ach_put('prod', $p);
    return ['id' => $p['id'], 'policyRef' => $ref];
}

function ach_product_delete(array $b): array
{
    $p = ach_need_doc('prod', $b['id'] ?? null, 'Produsul nu există.');
    foreach (ach_doc('oidx', []) as $o) {
        if (in_array($p['id'], $o['products'] ?? [], true)) {
            $p['active'] = false;
            ach_log('product', $p, 'dezactivare', 'Produs dezactivat (apare în comenzi)');
            ach_put('prod', $p);
            return ['deactivated' => true];
        }
    }
    foreach (ach_all('price') as $x) {
        if ($x['productId'] === $p['id']) {
            ach_del('price', $x['id']);
        }
    }
    ach_files_remove_for($p['id']);
    ach_del('prod', $p['id']);
    function_exists('ach_sync_forget') && ach_sync_forget($p);
    return ['deleted' => true];
}

function ach_product_get(string $id, array $u): array
{
    $p = ach_need_doc('prod', $id, 'Produsul nu există.');
    $orders = [];
    foreach (ach_doc('oidx', []) as $o) {
        if (in_array($id, $o['products'] ?? [], true)) {
            $orders[] = $o;
        }
    }
    usort($orders, fn($a, $b) => strcmp($b['createdAt'], $a['createdAt']));
    $lines = [];
    foreach (array_slice($orders, 0, 25) as $o) {
        $doc = ach_get('order', $o['id']);
        foreach ($doc['lines'] ?? [] as $l) {
            if ($l['productId'] === $id) {
                $lines[] = ['orderId' => $o['id'], 'number' => $o['number'], 'status' => $o['status'], 'currency' => $o['currency'], 'createdAt' => $o['createdAt'],
                    'supplierName' => ach_get('sup', $o['supplierId'])['name'] ?? '—', 'qty' => $l['qty'], 'unit' => $l['unit'], 'dispPrice' => $l['dispPrice'], 'dispPer' => $l['dispPer'], 'receivedQty' => $l['receivedQty'] ?? 0];
            }
        }
    }
    require_once __DIR__ . '/ach_link.php';
    return [
        'product' => ach_product_public($p), 'category' => ach_get('cat', $p['categoryId']),
        'prices' => ach_prices_where(fn($x) => $x['productId'] === $id && in_array($x['status'], ['activ', 'propus'], true)),
        'oldPrices' => ach_prices_where(fn($x) => $x['productId'] === $id && in_array($x['status'], ['arhivat', 'respins', 'aplicat'], true)),
        'history' => ach_product_history($id), 'orders' => $lines, 'files' => ach_files_for('product', $id), 'events' => $p['events'] ?? [],
        'policy' => ach_policy_public(ach_policy_price($p), $u), 'policySuggest' => empty($p['policyRef']) && empty($p['commercialProductId']) ? ach_policy_suggest($p) : null,
        'commercial' => ach_commercial_compare($p, $u),
    ];
}

// ——— Furnizori ———————————————————————————————————————————————————————————————————————————————

/** Performanța furnizorilor: livrări la timp, întârziere medie, valoarea comandată în anul curent (EUR). */
function ach_supplier_performance(): array
{
    $agg = [];
    $year = substr(ach_today(), 0, 4);
    foreach (ach_doc('oidx', []) as $o) {
        $s = $o['supplierId'];
        $agg[$s] ??= ['n' => 0, 'onTime' => 0, 'delaySum' => 0, 'late' => 0, 'valueYear' => 0.0, 'ordersYear' => 0, 'lastOrder' => null];
        if (in_array($o['status'], ['receptie_partiala', 'receptionata', 'inchisa'], true)) {
            $due = $o['confirmedDate'] ?: $o['requestedDate'];
            if ($due && !empty($o['firstReceipt'])) {
                $agg[$s]['n']++;
                $d = (strtotime($o['firstReceipt']) - strtotime($due)) / 86400;
                if ($d <= 0) {
                    $agg[$s]['onTime']++;
                } else {
                    $agg[$s]['late']++;
                    $agg[$s]['delaySum'] += $d;
                }
            }
        }
        if (!empty($o['approvedAt']) && ach_local($o['approvedAt'], 'Y') === $year && !in_array($o['status'], ['anulata', 'respinsa', 'ciorna'], true)) {
            $agg[$s]['valueYear'] += (float)$o['totalEur'];
            $agg[$s]['ordersYear']++;
        }
        if (!in_array($o['status'], ['ciorna'], true) && ($agg[$s]['lastOrder'] === null || $o['createdAt'] > $agg[$s]['lastOrder'])) {
            $agg[$s]['lastOrder'] = $o['createdAt'];
        }
    }
    $out = [];
    foreach ($agg as $s => $a) {
        $out[$s] = ['valueYear' => round($a['valueYear'], 2), 'ordersYear' => $a['ordersYear'], 'lastOrder' => $a['lastOrder'], 'deliveries' => $a['n'],
            'onTimePct' => $a['n'] ? (int)round($a['onTime'] / $a['n'] * 100) : null, 'avgDelay' => $a['late'] ? round($a['delaySum'] / $a['late'], 1) : 0];
    }
    return $out;
}

function ach_supplier_public(array $s): array
{
    $v = $s;
    unset($v['events']);
    return $v;
}

function ach_suppliers_list(array $q): array
{
    $text = mb_strtolower(trim((string)($q['q'] ?? '')));
    $act = (string)($q['active'] ?? '1');
    $cats = !empty($q['categoryId']) ? ach_category_ids((string)$q['categoryId']) : null;
    $perf = ach_supplier_performance();
    $prices = [];
    $catNames = [];
    foreach (ach_all('price') as $x) {
        if ($x['status'] !== 'activ') {
            continue;
        }
        $prices[$x['supplierId']] = ($prices[$x['supplierId']] ?? 0) + 1;
        $p = ach_get('prod', $x['productId']);
        if ($p) {
            $catNames[$x['supplierId']][$p['categoryId']] = true;
        }
    }
    $open = [];
    foreach (ach_doc('oidx', []) as $o) {
        if (in_array($o['status'], ['aprobata', 'trimisa', 'confirmata', 'receptie_partiala'], true)) {
            $open[$o['supplierId']] = ($open[$o['supplierId']] ?? 0) + 1;
        }
    }
    $portal = [];
    foreach (ach_all('suser') as $a) {
        if ($a['active'] && !empty($a['password'])) {
            $portal[$a['supplierId']] = ($portal[$a['supplierId']] ?? 0) + 1;
        }
    }
    $out = [];
    foreach (ach_all('sup') as $s) {
        if (($act === '1' && !$s['active']) || ($act === '0' && $s['active'])) {
            continue;
        }
        if ($cats && !array_intersect(array_keys($catNames[$s['id']] ?? []), $cats)) {
            continue;
        }
        if ($text !== '' && !str_contains(mb_strtolower($s['name'] . ' ' . ($s['cui'] ?? '') . ' ' . ($s['city'] ?? '') . ' ' . ($s['tags'] ?? '')), $text)) {
            continue;
        }
        $out[] = ach_supplier_public($s) + ['priceCount' => $prices[$s['id']] ?? 0, 'openOrders' => $open[$s['id']] ?? 0, 'portalUsers' => $portal[$s['id']] ?? 0,
            'perf' => $perf[$s['id']] ?? null, 'categories' => array_values(array_filter(array_map(fn($c) => ach_get('cat', $c)['name'] ?? null, array_keys($catNames[$s['id']] ?? []))))];
    }
    usort($out, fn($a, $b) => strcoll($a['name'], $b['name']));
    return $out;
}

function ach_supplier_get(string $id): array
{
    $s = ach_need_doc('sup', $id, 'Furnizorul nu există.');
    $orders = array_values(array_filter(ach_doc('oidx', []), fn($o) => $o['supplierId'] === $id));
    usort($orders, fn($a, $b) => strcmp($b['createdAt'], $a['createdAt']));
    $users = [];
    foreach (ach_all('suser') as $a) {
        if ($a['supplierId'] === $id) {
            $users[] = ach_suser_public($a);
        }
    }
    return ['supplier' => ach_supplier_public($s), 'contacts' => $s['contacts'] ?? [],
        'prices' => ach_prices_where(fn($x) => $x['supplierId'] === $id && in_array($x['status'], ['activ', 'propus'], true)),
        'orders' => array_map('ach_order_row_public', array_slice($orders, 0, 60)), 'users' => $users, 'perf' => ach_supplier_performance()[$id] ?? null,
        'files' => ach_files_for('supplier', $id), 'events' => $s['events'] ?? []];
}

function ach_suser_public(array $a): array
{
    return ['id' => $a['id'], 'email' => $a['email'], 'name' => $a['name'], 'phone' => $a['phone'] ?? null, 'active' => $a['active'], 'hasPassword' => !empty($a['password']),
        'lastLoginAt' => $a['lastLoginAt'] ?? null, 'invitedAt' => $a['invitedAt'] ?? null,
        'invitePending' => !empty($a['token']) && $a['token']['expires'] > (int)(microtime(true) * 1000) && $a['token']['kind'] === 'activate'];
}

function ach_supplier_save(array $b): array
{
    $id = $b['id'] ?? null;
    $old = $id ? ach_need_doc('sup', $id, 'Furnizorul nu există.') : null;
    $name = ach_kind($b, 'name', 'company', 'Denumirea', 200) ?? fail('Completează numele furnizorului.');
    $email = ach_kind($b, 'email', 'email', 'E-mail pentru comenzi', 250);
    $regime = in_array($b['vatRegime'] ?? 'RO', ['RO', 'UE', 'NONUE'], true) ? ($b['vatRegime'] ?? 'RO') : 'RO';
    // CUI românesc cu cifra de control; codul de TVA din UE cu prefixul țării; la import, codul așa cum e (fără spații).
    $cui = ach_kind($b, 'cui', ['RO' => 'cui', 'UE' => 'vat', 'NONUE' => 'code'][$regime], $regime === 'RO' ? 'CUI' : 'Cod fiscal / TVA', 50);
    if ($cui !== null) {
        $norm = fn($x) => preg_replace('/[^0-9A-Z]/', '', strtoupper((string)$x));
        foreach (ach_all('sup') as $x) {
            if ($x['id'] !== $id && $norm($x['cui'] ?? '') === $norm($cui) && $norm($cui) !== '') {
                fail('Există deja un furnizor cu CUI-ul ' . $cui . '.');
            }
        }
    }
    $s = array_replace($old ?? ['id' => uuid(), 'createdAt' => now_iso(), 'contacts' => [], 'events' => [], 'demo' => false], [
        'name' => $name, 'cui' => $cui, 'regCom' => ach_kind($b, 'regCom', $regime === 'RO' ? 'regcom' : 'code', 'Nr. Reg. Com.', 100),
        'country' => ach_kind($b, 'country', 'country', 'Țara', 60) ?? 'România', 'vatRegime' => $regime, 'city' => ach_kind($b, 'city', 'city', 'Localitatea', 100),
        'address' => ach_kind($b, 'address', 'street', 'Adresa', 500), 'email' => $email, 'phone' => ach_kind($b, 'phone', 'phone', 'Telefon', 60),
        'website' => ach_kind($b, 'website', 'url', 'Site', 190),
        'currency' => in_array($b['currency'] ?? 'EUR', ACH_CURRENCIES, true) ? ($b['currency'] ?? 'EUR') : 'EUR', 'paymentDays' => ach_int($b, 'paymentDays', 'termen de plată'),
        'deliveryTerms' => ach_kind($b, 'deliveryTerms', 'text', 'Condiții de livrare', 190), 'leadDays' => ach_int($b, 'leadDays', 'termen de livrare'), 'minOrder' => ach_num($b, 'minOrder', 'comandă minimă'),
        'tags' => ach_kind($b, 'tags', 'text', 'Etichete', 190), 'notes' => ach_text($b, 'notes', 3000), 'active' => ($b['active'] ?? true) !== false, 'updatedAt' => now_iso(),
    ]);
    ach_log('supplier', $s, $old ? 'modificare' : 'creare', $old ? 'Date furnizor modificate' : 'Furnizor adăugat');
    ach_put('sup', $s);
    return ['id' => $s['id']];
}

function ach_supplier_delete(array $b): array
{
    $s = ach_need_doc('sup', $b['id'] ?? null, 'Furnizorul nu există.');
    foreach (ach_doc('oidx', []) as $o) {
        if ($o['supplierId'] === $s['id']) {
            $s['active'] = false;
            ach_log('supplier', $s, 'dezactivare', 'Furnizor dezactivat (are comenzi în istoric)');
            ach_put('sup', $s);
            foreach (ach_all('suser') as $a) {
                if ($a['supplierId'] === $s['id'] && $a['active']) {
                    $a['active'] = false;
                    ach_put('suser', $a);
                    ach_supplier_end_sessions($a['id']);
                }
            }
            return ['deactivated' => true];
        }
    }
    foreach (ach_all('price') as $x) {
        if ($x['supplierId'] === $s['id']) {
            ach_del('price', $x['id']);
        }
    }
    foreach (ach_all('suser') as $a) {
        if ($a['supplierId'] === $s['id']) {
            ach_supplier_end_sessions($a['id']);
            ach_del('suser', $a['id']);
        }
    }
    ach_files_remove_for($s['id']);
    ach_del('sup', $s['id']);
    function_exists('ach_sync_forget') && ach_sync_forget($s);
    return ['deleted' => true];
}

/** Persoană de contact (din platformă sau din portalul furnizorului). */
function ach_contact_save(array $s, array $b, bool $fromPortal = false): array
{
    $name = ach_kind($b, 'name', 'person', $fromPortal ? 'Numele' : 'Nume', 120) ?? fail($fromPortal ? 'Completați numele persoanei de contact.' : 'Completează numele persoanei de contact.');
    $email = ach_kind($b, 'email', 'email', 'E-mail', 250);
    $c = ['id' => ach_id_ok($b['id'] ?? null) ? $b['id'] : uuid(), 'name' => $name, 'role' => ach_kind($b, 'role', 'text', 'Funcția', 100), 'email' => $email,
        'phone' => ach_kind($b, 'phone', 'phone', 'Telefon', 60), 'getsOrders' => ach_bool($b, 'getsOrders'), 'notes' => ach_str($b, 'notes', 190)];
    $found = false;
    foreach ($s['contacts'] as $i => $x) {
        if ($x['id'] === $c['id']) {
            $s['contacts'][$i] = $c;
            $found = true;
        }
    }
    if (!$found) {
        if (count($s['contacts']) >= 50) {
            fail('Un furnizor poate avea cel mult 50 de persoane de contact.');
        }
        $s['contacts'][] = $c;
    }
    usort($s['contacts'], fn($a, $b) => [!$a['getsOrders'], $a['name']] <=> [!$b['getsOrders'], $b['name']]);
    if ($fromPortal) {
        ach_log('supplier', $s, 'contact', 'Furnizorul a actualizat contactul ' . $name);
    }
    ach_put('sup', $s);
    return ['id' => $c['id']];
}

function ach_contact_delete(array $s, string $contactId, bool $fromPortal = false): array
{
    $s['contacts'] = array_values(array_filter($s['contacts'], fn($x) => $x['id'] !== $contactId));
    if ($fromPortal) {
        ach_log('supplier', $s, 'contact', 'Furnizorul a șters un contact');
    }
    ach_put('sup', $s);
    return ['deleted' => true];
}

// ——— Prețuri: scrieri ——————————————————————————————————————————————————————————————————————————

const ACH_PRICE_KEYS = ['mode', 'price', 'perQty', 'priceKg', 'priceConv', 'currency'];

/** Validează câmpurile unui preț (folosit și de portalul furnizorului). */
function ach_price_input(array $b, array $product): array
{
    $mode = $b['mode'] ?? 'buc';
    if (!in_array($mode, ['kg', 'buc', 'kg_buc'], true)) {
        fail('Mod de preț necunoscut.');
    }
    $cur = (string)($b['currency'] ?? 'EUR');
    if (!in_array($cur, ACH_CURRENCIES, true)) {
        fail('Monedă necunoscută.');
    }
    $per = ach_num($b, 'perQty') ?: 1;
    $per = in_array((float)$per, [1.0, 1000.0], true) ? (float)$per : 1.0;
    $d = ['mode' => $mode, 'currency' => $cur, 'perQty' => $per, 'price' => null, 'priceKg' => null, 'priceConv' => null];
    if ($mode === 'kg_buc') {
        if (!ach_kg_per_unit($product) || $product['unit'] === 'kg') {
            fail('Prețul „materie primă + manoperă” are nevoie de greutatea pe bucată a produsului (g/buc).');
        }
        $d['priceKg'] = ach_num($b, 'priceKg', 'preț materie primă');
        $d['priceConv'] = ach_num($b, 'priceConv', 'manoperă');
        if (!$d['priceKg'] || $d['priceKg'] <= 0) {
            fail('Completează prețul materiei prime pe kg.');
        }
        if ($d['priceConv'] === null || $d['priceConv'] < 0) {
            fail('Completează manopera pe 1.000 buc (poate fi 0).');
        }
        $d['perQty'] = 1.0;
    } else {
        $d['price'] = ach_num($b, 'price', 'preț');
        if (!$d['price'] || $d['price'] <= 0) {
            fail('Completează prețul.');
        }
        if ($mode === 'kg' && $product['unit'] !== 'kg' && !ach_kg_per_unit($product)) {
            fail('Pentru preț pe kg la un produs pe ' . ach_unit_label($product['unit']) . ' completează greutatea pe bucată (g).');
        }
    }
    $tiers = [];
    foreach (is_array($b['tiers'] ?? null) ? array_slice($b['tiers'], 0, 20) : [] as $t) {
        $min = is_array($t) ? (ach_num($t, 'min') ?? 0) : 0;
        $pr = is_array($t) ? (ach_num($t, 'price') ?? 0) : 0;
        if ($min > 0 && $pr > 0) {
            $tiers[] = ['min' => $min, 'price' => $pr];
        }
    }
    usort($tiers, fn($a, $b) => $a['min'] <=> $b['min']);
    $d['tiers'] = $mode !== 'kg_buc' ? $tiers : [];
    $d['moq'] = ach_num($b, 'moq', 'cantitate minimă');
    $d['leadDays'] = ach_int($b, 'leadDays', 'termen de livrare');
    $d['validFrom'] = ach_date($b, 'validFrom') ?? ach_today();
    $d['validTo'] = ach_date($b, 'validTo');
    if ($d['validTo'] && $d['validTo'] < $d['validFrom']) {
        fail('Data de sfârșit a valabilității este înaintea datei de început.');
    }
    $d['transportIncl'] = ach_bool($b, 'transportIncl');
    $d['deliveryTerms'] = ach_str($b, 'deliveryTerms', 190);
    $d['supplierCode'] = ach_kind($b, 'supplierCode', 'code', 'Codul la furnizor', 100);
    $d['notes'] = ach_text($b, 'notes', 2000);
    return $d;
}

function ach_price_history_add(array &$x, array $product, string $source, string $note): void
{
    $n = ach_normalize($x, $product);
    $x['history'][] = ['at' => now_iso(), 'mode' => $x['mode'], 'price' => $x['price'], 'perQty' => $x['perQty'], 'priceKg' => $x['priceKg'], 'priceConv' => $x['priceConv'],
        'currency' => $x['currency'], 'normEurKg' => $n['eurKg'], 'normEurUnit' => $n['eurUnit'], 'source' => $source, 'note' => mb_substr($note, 0, 180),
        'by' => ach_actor()['name'], 'validFrom' => $x['validFrom'] ?? ach_today()];
    $x['history'] = array_slice($x['history'], -300);
}

function ach_price_changed(array $old, array $new): bool
{
    foreach (ACH_PRICE_KEYS as $k) {
        $a = $old[$k] ?? null;
        $b = $new[$k] ?? null;
        if (is_numeric($a) || is_numeric($b) ? abs((float)$a - (float)$b) > 1e-9 : (string)$a !== (string)$b) {
            return true;
        }
    }
    return false;
}

function ach_active_price(string $supplierId, string $productId): ?array
{
    foreach (ach_all('price') as $x) {
        if ($x['supplierId'] === $supplierId && $x['productId'] === $productId && $x['status'] === 'activ') {
            return $x;
        }
    }
    return null;
}

function ach_price_save(array $b): array
{
    $s = ach_need_doc('sup', $b['supplierId'] ?? null, 'Furnizorul nu există.');
    $p = ach_need_doc('prod', $b['productId'] ?? null, 'Produsul nu există.');
    $d = ach_price_input($b, $p);
    $d['preferred'] = ach_bool($b, 'preferred');
    $old = !empty($b['id']) ? ach_get('price', $b['id']) : ach_active_price($s['id'], $p['id']);
    if ($old && ($old['supplierId'] !== $s['id'] || $old['productId'] !== $p['id'])) {
        fail('Prețul nu corespunde furnizorului și produsului.');
    }
    // Aici se actualizează doar prețul activ. O propunere a furnizorului sau un preț arhivat / închis nu se reactivează pe tăcute:
    // ar rezulta două prețuri active pentru același furnizor și produs.
    if ($old && $old['status'] !== 'activ') {
        fail($old['status'] === 'propus'
            ? 'Prețul este o propunere a furnizorului: acceptă-l sau respinge-l din lista de propuneri (Prețuri › Propuse de furnizori sau fișa produsului).'
            : 'Prețul este ' . (['arhivat' => 'arhivat', 'respins' => 'o propunere respinsă', 'aplicat' => 'o propunere deja aplicată'][$old['status']] ?? 'închis')
                . ' și nu se mai poate reactiva. Adaugă un preț nou pentru acest furnizor și produs.');
    }
    if ($d['preferred']) {
        foreach (ach_all('price') as $x) {
            if ($x['productId'] === $p['id'] && !empty($x['preferred']) && $x['id'] !== ($old['id'] ?? '')) {
                $x['preferred'] = false;
                ach_put('price', $x);
            }
        }
    }
    if ($old) {
        $x = array_replace($old, $d, ['status' => 'activ', 'updatedAt' => now_iso()]);
        if (ach_price_changed($old, $d)) {
            ach_price_history_add($x, $p, 'manual', 'Preț actualizat');
            $a = ach_normalize($old, $p)['eurUnit'];
            $n = ach_normalize($x, $p)['eurUnit'];
            $pct = $a ? round(($n - $a) / $a * 100, 1) : null;
            ach_log('product', $p, 'pret', $s['name'] . ': preț actualizat ' . ach_price_text($x, $p) . ($pct !== null ? ' (' . ($pct > 0 ? '+' : '') . $pct . '%)' : ''));
            ach_put('prod', $p);
        }
    } else {
        $x = $d + ['id' => uuid(), 'supplierId' => $s['id'], 'productId' => $p['id'], 'status' => 'activ', 'baseId' => null, 'createdAt' => now_iso(), 'updatedAt' => now_iso(),
            'approvedBy' => ach_actor()['id'], 'history' => []];
        ach_price_history_add($x, $p, 'manual', 'Preț introdus');
        ach_log('product', $p, 'pret', $s['name'] . ': preț nou ' . ach_price_text($x, $p));
        ach_put('prod', $p);
    }
    ach_put('price', $x);
    return ['id' => $x['id']];
}

function ach_price_delete(array $b): array
{
    $x = ach_need_doc('price', $b['id'] ?? null, 'Prețul nu există.');
    $x = array_replace($x, ['status' => 'arhivat', 'preferred' => false, 'updatedAt' => now_iso()]);
    ach_put('price', $x);
    $p = ach_get('prod', $x['productId']);
    if ($p) {
        ach_log('product', $p, 'pret', (ach_get('sup', $x['supplierId'])['name'] ?? 'Furnizor') . ': preț arhivat');
        ach_put('prod', $p);
    }
    return ['archived' => true];
}

/** Achizițiile acceptă sau resping prețul propus de furnizor (motivul respingerii îl vede furnizorul). */
function ach_price_decide(array $b): array
{
    $prop = ach_get('price', $b['id'] ?? null);
    if (!$prop || $prop['status'] !== 'propus') {
        fail('Propunerea nu mai este în așteptare.', 404);
    }
    $note = ach_str($b, 'note', 500) ?? '';
    $p = ach_need_doc('prod', $prop['productId'], 'Produsul nu există.');
    $s = ach_need_doc('sup', $prop['supplierId'], 'Furnizorul nu există.');
    $me = ach_actor();
    if (($b['decision'] ?? '') === 'aproba') {
        $vals = array_intersect_key($prop, array_flip(['mode', 'price', 'perQty', 'priceKg', 'priceConv', 'currency', 'tiers', 'moq', 'leadDays', 'validFrom', 'validTo', 'transportIncl', 'deliveryTerms', 'supplierCode']));
        $base = !empty($prop['baseId']) ? ach_get('price', $prop['baseId']) : null;
        $base = $base && $base['status'] === 'activ' ? $base : ach_active_price($prop['supplierId'], $prop['productId']);
        if ($base) {
            $target = array_replace($base, $vals, ['updatedAt' => now_iso(), 'approvedBy' => $me['id']]);
            $prop = array_replace($prop, ['status' => 'aplicat', 'decidedAt' => now_iso(), 'approvedBy' => $me['id'], 'decisionNote' => $note]);
            ach_put('price', $prop);
        } else {
            $target = array_replace($prop, ['status' => 'activ', 'decidedAt' => now_iso(), 'approvedBy' => $me['id'], 'decisionNote' => $note, 'updatedAt' => now_iso()]);
        }
        ach_price_history_add($target, $p, 'furnizor', 'Propunere furnizor acceptată');
        ach_put('price', $target);
        ach_log('product', $p, 'pret', $s['name'] . ': prețul propus a fost acceptat (' . ach_price_text($target, $p) . ')');
        ach_log('supplier', $s, 'pret', 'Preț acceptat pentru ' . $p['name'] . ': ' . ach_price_text($target, $p), true);
        ach_put('prod', $p);
        ach_put('sup', $s);
        return ['decision' => 'aprobat', 'priceId' => $target['id']];
    }
    if ($note === '') {
        fail('Scrie motivul respingerii, îl va vedea furnizorul.');
    }
    ach_put('price', array_replace($prop, ['status' => 'respins', 'decidedAt' => now_iso(), 'approvedBy' => $me['id'], 'decisionNote' => $note]));
    ach_log('supplier', $s, 'pret', 'Preț respins pentru ' . $p['name'] . ': ' . $note, true);
    ach_put('sup', $s);
    return ['decision' => 'respins'];
}

// ——— Fișiere ——————————————————————————————————————————————————————————————————————————————————

const ACH_FILE_TYPES = [
    'application/pdf' => 'pdf', 'image/png' => 'png', 'image/jpeg' => 'jpg', 'image/webp' => 'webp', 'image/gif' => 'gif', 'text/plain' => 'txt', 'text/csv' => 'csv',
    'application/msword' => 'doc', 'application/vnd.ms-excel' => 'xls', 'application/zip' => 'zip',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document' => 'docx',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' => 'xlsx',
    // Fișiere de tipar (grafică, BAT): Illustrator / EPS, CorelDRAW, Photoshop, TIFF, SVG, arhive.
    'application/postscript' => 'eps', 'application/vnd.corel-draw' => 'cdr', 'image/vnd.adobe.photoshop' => 'psd', 'image/tiff' => 'tif', 'image/svg+xml' => 'svg',
    'application/x-7z-compressed' => '7z', 'application/vnd.rar' => 'rar',
];
const ACH_FILE_TYPES_TEXT = 'PDF, AI, EPS, CDR, PSD, TIFF, SVG, imagini, Word, Excel, CSV, text și arhive ZIP / RAR / 7z';
/** Fișierele mari (grafică, BAT) vin pe bucăți de 3 MB; maximum 60 MB pe fișier. */
const ACH_FILE_BIG = 60 * 1024 * 1024;
const ACH_CHUNK = 3 * 1024 * 1024;
/** Spațiul pentru fișierele unei înregistrări (comandă, furnizor, produs). */
const ACH_ENTITY_MAX = 500 * 1024 * 1024;

function ach_files_quota(string $entityId, int $size): void
{
    $used = (int)(first("SELECT COALESCE(SUM(JSON_EXTRACT(`value`,'$.size')),0) AS s FROM settings WHERE `key` LIKE 'ach:file:%' AND JSON_UNQUOTE(JSON_EXTRACT(`value`,'$.entityId'))=?", $entityId)['s'] ?? 0);
    if ($used + $size > ACH_ENTITY_MAX) {
        fail('Spațiul pentru fișierele acestei înregistrări este plin (maximum 500 MB). Ștergeți fișierele vechi.');
    }
}

function ach_files_dir(): string
{
    $d = $GLOBALS['data_dir'] . '/achizitii';
    if (!is_dir($d) && !mkdir($d, 0700, true) && !is_dir($d)) {
        fail('Folderul fișierelor nu poate fi creat (drepturi de scriere în folderul de date).', 500);
    }
    return $d;
}

function ach_file_name(mixed $n): string
{
    $name = trim((string)preg_replace('/[^\pL\pN\s.\-_()]/u', '_', basename(clean_text((string)$n))));
    if ($name === '' || mb_strlen($name) > 180) {
        fail('Numele fișierului nu este valid.');
    }
    return $name;
}

/** Tipul real al fișierului (după conținut); extensia decide doar pentru formatele pe care „finfo” nu le recunoaște. */
function ach_file_mime(string $path, string $name): string
{
    $mime = function_exists('finfo_open') ? (string)finfo_file(finfo_open(FILEINFO_MIME_TYPE), $path) : 'application/octet-stream';
    $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
    $generic = ['application/zip', 'application/octet-stream', 'application/x-ole-storage', 'application/CDFV2', 'application/vnd.ms-office', 'application/x-riff', 'image/x-coreldraw',
        'application/cdr', 'application/x-cdr', 'application/coreldraw', 'image/cdr', 'application/vnd.corel-draw'];
    $byExt = ['docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'xls' => 'application/vnd.ms-excel', 'doc' => 'application/msword', 'cdr' => 'application/vnd.corel-draw'];
    if (isset($byExt[$ext]) && in_array($mime, $generic, true)) {
        $mime = $byExt[$ext];
    }
    $mime = ['text/plain' => $ext === 'csv' ? 'text/csv' : 'text/plain', 'application/x-rar' => 'application/vnd.rar', 'application/x-rar-compressed' => 'application/vnd.rar',
        'application/eps' => 'application/postscript', 'image/x-eps' => 'application/postscript', 'image/svg' => 'image/svg+xml'][$mime] ?? $mime;
    return $mime;
}

/** Salvează un fișier primit în base64 (până la 5 MB). Numele de pe disc este aleatoriu; descărcarea trece prin verificarea drepturilor. */
function ach_file_store(string $entity, string $entityId, array $b, bool $visible, array $uploader, array $extra = []): array
{
    $name = ach_file_name($b['name'] ?? '');
    $data = (string)($b['data'] ?? '');
    if (strlen($data) > (int)ceil(ACH_FILE_MAX * 4 / 3) + 8) {
        fail('Fișierul depășește 5 MB.');
    }
    $bytes = base64_decode($data, true);
    if ($bytes === false || $bytes === '') {
        fail('Fișierul nu a fost primit complet.');
    }
    if (strlen($bytes) > ACH_FILE_MAX) {
        fail('Fișierul depășește 5 MB.');
    }
    ach_files_quota($entityId, strlen($bytes));
    $path = bin2hex(random_bytes(16));
    $full = ach_files_dir() . '/' . $path;
    if (file_put_contents($full, $bytes, LOCK_EX) !== strlen($bytes)) {
        fail('Fișierul nu a putut fi salvat pe server.', 500);
    }
    $mime = ach_file_mime($full, $name);
    if (!isset(ACH_FILE_TYPES[$mime])) {
        @unlink($full);
        fail('Tip de fișier nepermis. Se acceptă ' . ACH_FILE_TYPES_TEXT . '.');
    }
    $f = ['id' => uuid(), 'entity' => $entity, 'entityId' => $entityId, 'name' => $name, 'mime' => $mime, 'size' => strlen($bytes), 'path' => $path,
        'visible' => $visible, 'uploader' => $uploader, 'createdAt' => now_iso()] + $extra;
    ach_put('file', $f);
    return $f;
}

/**
 * Încărcarea pe bucăți (fișiere de până la 60 MB): {name, size, total, index, uploadId, data}.
 * Întoarce ['done' => false, 'uploadId', 'next'] până la ultima bucată, apoi ['done' => true, 'file'].
 * Fără „total”, fișierul vine întreg (vechiul mod, până la 5 MB).
 */
function ach_file_upload(string $entity, string $entityId, array $b, bool $visible, array $uploader, array $extra = []): array
{
    if (!isset($b['total'])) {
        return ['done' => true, 'file' => ach_file_store($entity, $entityId, $b, $visible, $uploader, $extra)];
    }
    $dir = ach_files_dir();
    $total = (int)$b['total'];
    $index = (int)($b['index'] ?? -1);
    if ($index === 0 && (int)($b['size'] ?? 0) > ACH_FILE_BIG) {
        fail('Fișierul depășește 60 MB.');
    }
    if ($total < 1 || $total > (int)ceil(ACH_FILE_BIG / ACH_CHUNK) || $index < 0 || $index >= $total) {
        fail('Încărcarea nu este validă.');
    }
    $bytes = base64_decode((string)($b['data'] ?? ''), true);
    if ($bytes === false || $bytes === '' || strlen($bytes) > ACH_CHUNK) {
        fail('Fișierul nu a fost primit complet.');
    }
    if ($index === 0) {
        $size = (int)($b['size'] ?? 0);
        if ($size < 1 || $size > ACH_FILE_BIG) {
            fail('Fișierul depășește 60 MB.');
        }
        if ($total !== (int)ceil($size / ACH_CHUNK)) {
            fail('Încărcarea nu este validă.');
        }
        ach_files_quota($entityId, $size);
        foreach (glob($dir . '/tmp-*') ?: [] as $old) {
            if (@filemtime($old) < time() - 86400) {
                @unlink($old);
            }
        }
        $id = bin2hex(random_bytes(16));
        $meta = ['entity' => $entity, 'entityId' => $entityId, 'name' => ach_file_name($b['name'] ?? ''), 'size' => $size, 'total' => $total, 'next' => 1,
            'uploader' => $uploader, 'visible' => $visible, 'extra' => $extra];
        if (file_put_contents($dir . '/tmp-' . $id, $bytes, LOCK_EX) !== strlen($bytes)) {
            fail('Fișierul nu a putut fi salvat pe server.', 500);
        }
    } else {
        $id = (string)($b['uploadId'] ?? '');
        $meta = preg_match('/^[a-f0-9]{32}$/D', $id) && is_file($dir . '/tmp-' . $id . '.json') ? json_decode((string)file_get_contents($dir . '/tmp-' . $id . '.json'), true) : null;
        if (!$meta) {
            fail('Încărcarea a expirat. Încercați din nou.');
        }
        if ($meta['entity'] !== $entity || $meta['entityId'] !== $entityId || ($meta['uploader']['id'] ?? null) !== ($uploader['id'] ?? null)
            || $meta['next'] !== $index || $meta['total'] !== $total) {
            fail('Încărcarea nu este validă.');
        }
        if (file_put_contents($dir . '/tmp-' . $id, $bytes, FILE_APPEND | LOCK_EX) !== strlen($bytes)) {
            fail('Fișierul nu a putut fi salvat pe server.', 500);
        }
        $meta['next']++;
    }
    $tmp = $dir . '/tmp-' . $id;
    if ($index < $total - 1) {
        file_put_contents($tmp . '.json', json_encode($meta), LOCK_EX);
        return ['done' => false, 'uploadId' => $id, 'next' => $index + 1];
    }
    @unlink($tmp . '.json');
    clearstatcache(true, $tmp);
    if (filesize($tmp) !== $meta['size']) {
        @unlink($tmp);
        fail('Fișierul nu a fost primit complet. Încercați din nou.');
    }
    $mime = ach_file_mime($tmp, $meta['name']);
    if (!isset(ACH_FILE_TYPES[$mime])) {
        @unlink($tmp);
        fail('Tip de fișier nepermis. Se acceptă ' . ACH_FILE_TYPES_TEXT . '.');
    }
    $path = bin2hex(random_bytes(16));
    if (!rename($tmp, $dir . '/' . $path)) {
        @unlink($tmp);
        fail('Fișierul nu a putut fi salvat pe server.', 500);
    }
    $f = ['id' => uuid(), 'entity' => $meta['entity'], 'entityId' => $meta['entityId'], 'name' => $meta['name'], 'mime' => $mime, 'size' => $meta['size'], 'path' => $path,
        'visible' => $meta['visible'], 'uploader' => $meta['uploader'], 'createdAt' => now_iso()] + $meta['extra'];
    ach_put('file', $f);
    return ['done' => true, 'file' => $f];
}

function ach_files_for(string $entity, string $id, bool $supplierView = false, ?string $supplierUser = null): array
{
    $out = [];
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'ach:file:%' AND JSON_UNQUOTE(JSON_EXTRACT(`value`,'$.entityId'))=?", $id) as $r) {
        $f = decode($r['value']);
        if ($f['entity'] !== $entity || ($supplierView && !$f['visible'])) {
            continue;
        }
        $out[] = ['id' => $f['id'], 'name' => $f['name'], 'mime' => $f['mime'], 'size' => $f['size'], 'visible' => $f['visible'], 'createdAt' => $f['createdAt'],
            'uploader' => $f['uploader']['name'] ?? '—', 'own' => $supplierUser !== null && ($f['uploader']['id'] ?? null) === $supplierUser,
            'lineId' => $f['lineId'] ?? null, 'kind' => $f['kind'] ?? null];
    }
    usort($out, fn($a, $b) => strcmp($b['createdAt'], $a['createdAt']));
    return $out;
}

function ach_file_download(array $f): never
{
    $p = ach_files_dir() . '/' . basename($f['path']);
    if (!is_file($p)) {
        fail('Fișierul lipsește de pe server.', 404);
    }
    $inline = in_array($f['mime'], ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/gif'], true) && ($_GET['download'] ?? '') !== '1';
    header('Content-Type: ' . $f['mime']);
    header('Content-Length: ' . filesize($p));
    header('Content-Disposition: ' . ($inline ? 'inline' : 'attachment') . "; filename*=UTF-8''" . rawurlencode($f['name']));
    // PDF-urile se deschid în vizualizatorul browserului (care nu funcționează cu „sandbox”); restul, fără scripturi.
    if ($f['mime'] !== 'application/pdf') {
        header("Content-Security-Policy: default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox");
    }
    readfile($p);
    exit;
}

function ach_file_remove(array $f): void
{
    @unlink(ach_files_dir() . '/' . basename($f['path']));
    ach_del('file', $f['id']);
}

/** Fișierele unei înregistrări șterse (furnizor, produs, comandă). */
function ach_files_remove_for(string $entityId): void
{
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'ach:file:%' AND JSON_UNQUOTE(JSON_EXTRACT(`value`,'$.entityId'))=?", $entityId) as $r) {
        ach_file_remove(decode($r['value']));
    }
}

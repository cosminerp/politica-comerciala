<?php
declare(strict_types=1);
/**
 * Validarea datelor: schemele generate (resources/*Schema.json), legăturile interne ale ediției
 * și protecția împotriva structurilor JSON nepermise. Aceleași reguli ca în 0.31.0.
 */

function schema_validate(mixed $v, array $d, string $path = '', bool $missing = false): mixed
{
    $t = $d['type'];
    if ($t === 'Optional' && $missing) {
        return null;
    }
    if ($t === 'Default' && $missing) {
        return $d['value'];
    }
    if ($t === 'Nullable' && $v === null && !$missing) {
        return null;
    }
    if ($t === 'Optional' || $t === 'Default' || $t === 'Nullable') {
        return schema_validate($v, $d['inner'], $path, $missing);
    }
    if ($missing) {
        fail('Lipsește câmpul ' . $path . '.');
    }
    switch ($t) {
        case 'Object':
            if (!is_array($v) && !is_object($v)) {
                schema_bad($path);
            }
            $v = (array)$v;
            foreach ($d['shape'] as $k => $child) {
                $exists = array_key_exists($k, $v);
                $value = schema_validate($v[$k] ?? null, $child, $path . '.' . $k, !$exists);
                if ($exists || $child['type'] === 'Default') {
                    $v[$k] = $value;
                }
            }
            return $v;
        case 'Array':
            if (!is_array($v) || !array_is_list($v) || (isset($d['max']) && count($v) > $d['max']) || (isset($d['min']) && count($v) < $d['min'])) {
                schema_bad($path);
            }
            foreach ($v as $i => $x) {
                $v[$i] = schema_validate($x, $d['inner'], $path . '.' . $i);
            }
            return $v;
        case 'Record':
            if (!is_array($v) && !is_object($v)) {
                schema_bad($path);
            }
            $v = (array)$v;
            foreach ($v as $k => $x) {
                $v[$k] = schema_validate($x, $d['inner'], $path . '.' . $k);
            }
            return $v;
        case 'Union':
            foreach ($d['options'] as $option) {
                try {
                    return schema_validate($v, $option, $path);
                } catch (ApiError) {
                }
            }
            schema_bad($path);
        case 'Literal':
            if ($v !== $d['value']) {
                schema_bad($path);
            }
            return $v;
        case 'Enum':
            if (!in_array($v, $d['values'], true)) {
                schema_bad($path);
            }
            return $v;
        case 'Boolean':
            if (!is_bool($v)) {
                schema_bad($path);
            }
            return $v;
        case 'Number':
            if ((!is_int($v) && !is_float($v)) || !is_finite((float)$v)) {
                schema_bad($path);
            }
            foreach ($d['checks'] as $c) {
                if ($c['kind'] === 'min' && (($c['inclusive'] ?? true) ? $v < $c['value'] : $v <= $c['value'])) {
                    schema_bad($path);
                }
                if ($c['kind'] === 'max' && (($c['inclusive'] ?? true) ? $v > $c['value'] : $v >= $c['value'])) {
                    schema_bad($path);
                }
                if ($c['kind'] === 'int' && floor($v) != $v) {
                    schema_bad($path);
                }
            }
            return $v;
        case 'String':
            if (!is_string($v)) {
                schema_bad($path);
            }
            foreach ($d['checks'] as $c) {
                $kind = $c['kind'];
                if ($kind === 'trim') {
                    $v = trim($v);
                } elseif ($kind === 'toLowerCase') {
                    $v = mb_strtolower($v);
                } elseif (($kind === 'min' && mb_strlen($v) < $c['value']) || ($kind === 'max' && mb_strlen($v) > $c['value'])) {
                    schema_bad($path);
                } elseif ($kind === 'regex' && !preg_match('~' . str_replace('~', '\\~', $c['regex']) . '~u' . (str_contains($c['flags'] ?? '', 'i') ? 'i' : ''), $v)) {
                    schema_bad($path);
                } elseif ($kind === 'uuid' && !preg_match('/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/iD', $v)) {
                    schema_bad($path);
                } elseif ($kind === 'email' && !filter_var($v, FILTER_VALIDATE_EMAIL)) {
                    schema_bad($path);
                }
            }
            return $v;
    }
    return $v;
}

function schema_bad(string $path): never
{
    fail('Verifică datele introduse: ' . $path . '.');
}

function checked(string $name, mixed $value): array
{
    return schema_validate($value, resource_json($name . '.json'), $name);
}

function unique_rows(array $rows, string $label, string $field = 'id'): void
{
    $seen = [];
    foreach ($rows as $r) {
        $id = $r[$field] ?? null;
        if (!is_string($id) || $id === '' || isset($seen[$id])) {
            fail('Identificatori lipsă sau dublați: ' . $label . '.');
        }
        $seen[$id] = true;
    }
}

/** Primul rând cu identificatorul dat (aceeași semantică ca find_row din 0.31.0). */
function find_row(array $rows, string $id): ?array
{
    foreach ($rows as $r) {
        if (($r['id'] ?? null) === $id) {
            return $r;
        }
    }
    return null;
}

function id_index(array $rows): array
{
    $index = [];
    foreach ($rows as $r) {
        $id = $r['id'] ?? null;
        if (is_string($id) && !isset($index[$id])) {
            $index[$id] = $r;
        }
    }
    return $index;
}

function validate_state(array $s): void
{
    checked('stateSchema', $s);
    validate_state_links($s);
    foreach (['products', 'preforms', 'suppliers', 'counties', 'machines', 'caps', 'localities', 'flexCategories', 'machineGroups'] as $k) {
        unique_rows($s[$k] ?? [], $k);
    }
    validate_machine_groups($s);
    foreach ($s['categories'] as $family => $category) {
        validate_formula($category['formula'], $category['formulaInputs'] ?? [], $family === 'jars');
    }
    $preforms = id_index($s['preforms']);
    $machines = id_index($s['machines'] ?? []);
    foreach ($s['products'] as $p) {
        if (!isset($s['categories'][$p['family']])) {
            fail('Familie inexistentă.');
        }
        if (!empty($p['preformId']) && !isset($preforms[$p['preformId']])) {
            fail('Preformă inexistentă: ' . $p['name']);
        }
        if (!empty($p['machineId'])) {
            $m = $machines[$p['machineId']] ?? null;
            if (!$m || !in_array($p['family'], $m['families'])) {
                fail('Utilaj incompatibil: ' . $p['name'] . ($m ? ' (utilajul „' . $m['name'] . '” nu are secția produsului; Costuri → Utilaje → Secții)' : ''));
            }
        }
        if (!empty($p['formula'])) {
            validate_formula($p['formula'], formula_inputs($s['categories'][$p['family']], $p), $p['family'] === 'jars');
        }
    }
    // 2.19.0: subcategoriile familiilor (organizare: filtre în Produse, ofertare, portal); prețul rămâne pe familie.
    $subs = [];
    foreach ($s['subcategories'] ?? [] as $fam => $list) {
        if (!isset($s['categories'][$fam])) {
            fail('Subcategorii pentru o familie inexistentă.');
        }
        unique_rows($list, 'subcategoriile familiei ' . $fam);
        foreach ($list as $x) {
            $subs[$fam][$x['id']] = true;
        }
    }
    foreach ($s['products'] as $p) {
        if (!empty($p['subcategoryId']) && !isset($subs[$p['family']][$p['subcategoryId']])) {
            fail('Subcategoria produsului „' . $p['name'] . '” nu mai există. Alege altă subcategorie sau lasă produsul fără subcategorie.');
        }
    }
    $suppliers = id_index($s['suppliers']);
    $pairs = [];
    foreach ($s['preformOffers'] ?? [] as $o) {
        $key = $o['preformId'] . ':' . $o['supplierId'];
        if (isset($pairs[$key]) || !isset($preforms[$o['preformId']]) || !isset($suppliers[$o['supplierId']])) {
            fail('Ofertă furnizor duplicată sau cu legături inexistente.');
        }
        $pairs[$key] = true;
    }
    $rules = $s['quantityPolicies'] ?? [];
    foreach ($rules as $i => $r) {
        if ($r['maxQuantity'] !== null && $r['maxQuantity'] <= $r['minQuantity']) {
            fail('Interval de cantitate invalid.');
        }
        foreach (array_slice($rules, $i + 1) as $b) {
            if ($r['active'] && $b['active'] && $r['family'] === $b['family'] && $r['unit'] === $b['unit'] && ($r['countyId'] ?? null) === ($b['countyId'] ?? null)
                && max($r['minQuantity'], $b['minQuantity']) < min($r['maxQuantity'] ?? INF, $b['maxQuantity'] ?? INF)) {
                foreach ($r['rates'] as $segment => $n) {
                    if ($n !== null && isset($b['rates'][$segment])) {
                        fail('Adaosuri pe cantitate suprapuse.');
                    }
                }
            }
        }
    }
}

/**
 * 2.22.0 · Familiile de utilaje și legăturile spre ele (produse, pașii flexibilelor) și produsul la kilogram din care
 * un reper își ia prețul pe kg (există, aceeași familie flexibilă, fără lanț).
 */
function validate_machine_groups(array $s): void
{
    $machines = id_index($s['machines'] ?? []);
    $groups = id_index($s['machineGroups'] ?? []);
    foreach ($s['machineGroups'] ?? [] as $g) {
        foreach ($g['machineIds'] as $mid) {
            if (!isset($machines[$mid])) {
                fail('Familia de utilaje „' . $g['name'] . '” conține un utilaj care nu mai există.');
            }
        }
    }
    $step = function (array $st, string $owner) use ($groups) {
        if (!empty($st['machineGroupId']) && !isset($groups[$st['machineGroupId']])) {
            fail($owner . ': pasul „' . $st['name'] . '” are o familie de utilaje inexistentă.');
        }
    };
    foreach ($s['flexSettings']['families'] ?? [] as $f) {
        foreach ($f['route'] ?? [] as $st) {
            $step($st, 'Familia flexibilă „' . $f['name'] . '”');
        }
    }
    $products = id_index($s['products']);
    foreach ($s['products'] as $p) {
        if (!empty($p['machineGroupId']) && !isset($groups[$p['machineGroupId']])) {
            fail('Familia de utilaje a produsului „' . $p['name'] . '” nu mai există.');
        }
        foreach (!empty($p['flex']['route']) ? $p['flex']['route'] : [] as $st) {
            $step($st, $p['name']);
        }
        if (!empty($p['flex']['priceFromId'])) {
            $b = $products[$p['flex']['priceFromId']] ?? null;
            if (!$b || $b['id'] === $p['id'] || empty($b['flex']) || empty($b['flex']['perKg']) || !empty($b['flex']['priceFromId']) || ($b['flex']['familyId'] ?? null) !== ($p['flex']['familyId'] ?? null)) {
                fail($p['name'] . ': prețul pe kg se ia dintr-un produs „La kilogram” din aceeași familie flexibilă (care nu își ia și el prețul din alt produs); produsul ales nu există sau nu se potrivește.');
            }
        }
        // 2.27.0 · Culoarea: produsul de bază există, nu este tot o culoare și este din aceeași familie (închideri / flexibile).
        if (!empty($p['colorOf'])) {
            $b = $products[$p['colorOf']] ?? null;
            if (!$b || $b['id'] === $p['id'] || !empty($b['colorOf']) || $b['family'] !== $p['family'] || !in_array($p['family'], ['closures', 'dosing', 'film'], true)) {
                fail($p['name'] . ': culoarea trebuie să aparțină unui produs de bază existent din aceeași familie (capace, pompițe sau ambalaje flexibile).');
            }
            if (trim((string)($p['color'] ?? '')) === '') {
                fail($p['name'] . ': completează denumirea culorii.');
            }
        }
    }
}

function validate_state_links(array $s): void
{
    if (($s['schemaVersion'] ?? null) === 2 && (!isset($s['preformOffers']) || !isset($s['machines']))) {
        fail('Lipsesc ofertele furnizorilor sau utilajele.');
    }
    $preforms = id_index($s['preforms']);
    $groups = [];
    foreach ($s['products'] as $p) {
        if (isset($s['retailAccessories']) && in_array($p['family'], ['pet', 'jars']) && $p['unit'] !== 'buc') {
            fail('PET-urile și borcanele se vând numai la bucată.');
        }
        if (!empty($p['petGroupId'])) {
            $f = $preforms[$p['preformId'] ?? ''] ?? null;
            // Variante de gramaj: flacoane și borcane PET (filetul se compară fără spații: „105 mm” = „105mm”).
            if (!in_array($p['family'], ['pet', 'jars'], true) || ($p['preformId'] !== null && (!$f || $f['grams'] != $p['grams'] || standard_key($f['neck']) !== standard_key($p['neck'])))) {
                fail('Preformă sau gramaj incompatibil: ' . $p['name']);
            }
            $groups[$p['petGroupId']][] = $p;
        }
    }
    foreach ($groups as $g) {
        $a = $g[0];
        $seen = [];
        foreach ($g as $p) {
            $key = $p['preformId'] ?? 'null';
            if ($p['name'] !== $a['name'] || $p['volumeMl'] !== $a['volumeMl'] || $p['neck'] !== $a['neck'] || isset($seen[$key])) {
                fail('Gramaje duplicate sau specificații necorelate: ' . $a['name']);
            }
            $seen[$key] = true;
        }
    }
    $suppliers = id_index($s['suppliers']);
    $seen = [];
    foreach ($s['preforms'] as $p) {
        if (!empty($p['preferredSupplierId']) && !isset($suppliers[$p['preferredSupplierId']])) {
            fail('Furnizor preferat inexistent.');
        }
        if (!empty($p['supplierId']) && !isset($suppliers[$p['supplierId']])) {
            fail('Furnizor inexistent.');
        }
        if (($s['preformCatalogVersion'] ?? null) === 1) {
            $key = standard_key($p['neck']) . ':' . $p['grams'];
            if (isset($seen[$key])) {
                fail('Preformă duplicată pentru același standard și gramaj.');
            }
            $seen[$key] = true;
        }
    }
    $cats = $s['machineCategories'] ?? [];
    unique_rows($cats, 'categorii utilaje');
    $names = [];
    foreach ($cats as $c) {
        $name = mb_strtolower(trim($c['name']));
        if (isset($names[$name])) {
            fail('Categorii de utilaje duplicate.');
        }
        $names[$name] = true;
    }
    if (isset($s['machineCategories'])) {
        $catIndex = id_index($cats);
        foreach ($s['machines'] ?? [] as $m) {
            if (!empty($m['categoryId']) && !isset($catIndex[$m['categoryId']])) {
                fail('Categorie de utilaj inexistentă.');
            }
        }
    }
    $counties = id_index($s['counties']);
    foreach ($s['localities'] ?? [] as $l) {
        if (!isset($counties[$l['countyId']])) {
            fail('Județ inexistent la localitate.');
        }
    }
    $volumes = [];
    foreach ($s['packagingCatalog']['rows'] ?? [] as $r) {
        $key = $r['family'] . ':' . $r['volumeMl'];
        if (isset($volumes[$key])) {
            fail('Volum duplicat în ambalare.');
        }
        $volumes[$key] = true;
    }
    foreach ($s['suppliers'] as $supplier) {
        if (count($supplier['standardRates'] ?? []) > 200) {
            fail('Prea multe tarife pe standard.');
        }
        foreach ($supplier['standardRates'] ?? [] as $key => $rate) {
            if ($key !== standard_key((string)$key)) {
                fail('Standard invalid la furnizor.');
            }
        }
    }
    $fs = $s['flexSettings'] ?? null;
    if ($fs) {
        unique_rows($fs['materials'], 'materii prime flexibile');
        unique_rows($fs['families'], 'familii flexibile');
        // Rețete: materii prime existente, procente care însumează 100%, familii existente.
        $materialIds = id_index($fs['materials']);
        $familyIds = id_index($fs['families']);
        unique_rows($fs['recipes'] ?? [], 'rețete');
        foreach ($fs['recipes'] ?? [] as $r) {
            $sum = 0;
            unique_rows($r['materials'], 'materiile rețetei ' . $r['name'], 'materialId');
            foreach ($r['materials'] as $m) {
                if (!isset($materialIds[$m['materialId']])) {
                    fail('Rețeta „' . $r['name'] . '” folosește o materie primă inexistentă.');
                }
                $sum += $m['pct'];
            }
            if (abs($sum - 1) > 1e-6) {
                fail('Procentele rețetei „' . $r['name'] . '” trebuie să însumeze 100%.');
            }
            foreach ($r['families'] ?? [] as $f) {
                if (!isset($familyIds[$f])) {
                    fail('Rețeta „' . $r['name'] . '” are o familie inexistentă.');
                }
            }
        }
        $machineIds = id_index($s['machines'] ?? []);
        $routes = array_map(fn($f) => $f['route'], $fs['families']);
        foreach ($s['products'] as $p) {
            if (!empty($p['flex'])) {
                if ($p['family'] !== 'film' || $p['unit'] !== 'kg') {
                    fail('Produsele flexibile configurate se calculează pe kilogram: ' . $p['name']);
                }
                if (!find_row($fs['families'], (string)($p['flex']['familyId'] ?? ''))) {
                    fail('Familie flexibilă inexistentă: ' . $p['name']);
                }
                if (!empty($p['flex']['route'])) {
                    $routes[] = $p['flex']['route'];
                }
            }
        }
        foreach ($routes as $route) {
            unique_rows($route, 'pașii traseului');
            foreach ($route as $step) {
                if (!empty($step['machineId']) && !isset($machineIds[$step['machineId']])) {
                    fail('Utilaj inexistent în traseul de producție: ' . $step['name']);
                }
            }
        }
    }
    unique_rows($s['segmentTiers'] ?? [], 'praguri pe cantitate');
    foreach ($s['segmentTiers'] ?? [] as $t) {
        if ($t['large'] < $t['medium']) {
            fail('Pragul pentru producător mare trebuie să fie cel puțin cât pragul pentru producător mediu.');
        }
    }
    $policies = $s['quantityPolicies'] ?? [];
    unique_rows($policies, 'adaosuri pe cantitate');
    foreach ($policies as $r) {
        if ($r['unit'] !== 'kg' && (floor($r['minQuantity']) != $r['minQuantity'] || ($r['maxQuantity'] !== null && floor($r['maxQuantity']) != $r['maxQuantity']))) {
            fail('Cantitățile trebuie să fie întregi.');
        }
        if (!empty($r['countyId']) && !isset($counties[$r['countyId']])) {
            fail('Județ inexistent la adaosuri.');
        }
    }
    if (($s['manualProductionVersion'] ?? null) !== 1) {
        $rules = $s['productionRules'] ?? [];
        unique_rows($rules, 'reguli de fabricație');
        $machines = id_index($s['machines'] ?? []);
        foreach ($rules as $i => $r) {
            if (($r['maxVolumeMl'] !== null && $r['maxVolumeMl'] <= $r['minVolumeMl']) || ($r['maxQuantity'] !== null && $r['maxQuantity'] <= $r['minQuantity'])) {
                fail('Interval de fabricație invalid.');
            }
            $m = $machines[$r['machineId']] ?? null;
            if (!$m || !in_array($r['family'], $m['families'])) {
                fail('Utilaj incompatibil în regula de fabricație.');
            }
            foreach (array_slice($rules, $i + 1) as $b) {
                if ($r['active'] && $b['active'] && $r['family'] === $b['family'] && $r['unit'] === $b['unit'] && $r['priority'] === $b['priority']
                    && max($r['minVolumeMl'], $b['minVolumeMl']) < min($r['maxVolumeMl'] ?? INF, $b['maxVolumeMl'] ?? INF)
                    && max($r['minQuantity'], $b['minQuantity']) < min($r['maxQuantity'] ?? INF, $b['maxQuantity'] ?? INF)) {
                    fail('Reguli de fabricație suprapuse.');
                }
            }
        }
    }
}

function json_guard(mixed $v, int $depth = 0): void
{
    if ($depth > 60) {
        fail('Date prea adânc imbricate.');
    }
    if (is_array($v) || is_object($v)) {
        foreach ($v as $k => $x) {
            $key = (string)$k;
            if ($key === '__proto__' || $key === 'constructor' || $key === 'prototype') {
                fail('Structură de date neacceptată.');
            }
            json_guard($x, $depth + 1);
        }
    }
}

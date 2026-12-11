<?php
declare(strict_types=1);
/**
 * 2.15.0 · Legăturile dintre datele ediției (aceleași reguli ca în browser, engine/integrity.js).
 * Ce este folosit nu se poate șterge: salvarea unei ediții care rupe o legătură existentă (ex. o materie primă
 * ștearsă, dar folosită într-o rețetă sau la reperul unui client) se refuză, cu numele elementului și unde apare.
 */

const REF_LABELS = ['flexMaterial' => 'materia primă', 'flexFamily' => 'familia flexibilă', 'recipe' => 'rețeta', 'machine' => 'utilajul',
    'machineCategory' => 'categoria de utilaje', 'machineGroup' => 'familia de utilaje', 'preform' => 'preforma', 'supplier' => 'furnizorul', 'cap' => 'capacul', 'county' => 'județul',
    'category' => 'familia de produse', 'product' => 'produsul', 'purchaseOffer' => 'oferta de achiziție', 'materialRef' => 'materia primă de referință',
    'closureMaterial' => 'materia primă pentru capace'];

function ref_q(mixed $s): string
{
    return '„' . ((string)$s !== '' ? (string)$s : '—') . '”';
}

function ref_preform(array $f): string
{
    return 'preforma ' . ref_q(implode(' · ', array_filter([(string)($f['neck'] ?? ''), isset($f['grams']) ? str_replace('.', ',', (string)$f['grams']) . ' g' : ''])));
}

/** Toate legăturile: [kind, id, owner]. $clients: reperele configurate ale clienților (trimit la materii, familii, rețete). */
function state_references(array $s, array $clients = []): array
{
    $out = [];
    $add = function (string $kind, mixed $id, string $owner) use (&$out) {
        if (is_string($id) && $id !== '') {
            $out[] = [$kind, $id, $owner];
        }
    };
    $fs = $s['flexSettings'] ?? null;
    if ($fs) {
        foreach ($fs['recipes'] ?? [] as $r) {
            $o = 'rețeta ' . ref_q($r['name'] ?? '');
            foreach ($r['materials'] ?? [] as $m) {
                $add('flexMaterial', $m['materialId'] ?? null, $o);
            }
            foreach ($r['families'] ?? [] as $f) {
                $add('flexFamily', $f, $o);
            }
        }
        foreach ($fs['families'] ?? [] as $f) {
            $o = 'familia flexibilă ' . ref_q($f['name'] ?? '');
            foreach ($f['defaults']['materials'] ?? [] as $m) {
                $add('flexMaterial', $m['materialId'] ?? null, $o);
            }
            foreach ($f['route'] ?? [] as $st) {
                $add('machine', $st['machineId'] ?? null, $o . ' (traseul de producție)');
                $add('machineGroup', $st['machineGroupId'] ?? null, $o . ' (traseul de producție)');
            }
        }
    }
    // 2.22.0: utilajele din familiile de utilaje.
    foreach ($s['machineGroups'] ?? [] as $g) {
        foreach ($g['machineIds'] ?? [] as $mid) {
            $add('machine', $mid, 'familia de utilaje ' . ref_q($g['name'] ?? ''));
        }
    }
    $byId = [];
    foreach ($s['products'] ?? [] as $p) {
        $byId[$p['id']] = $p;
        $o = 'produsul ' . ref_q($p['name'] ?? '');
        $add('category', $p['family'] ?? null, $o);
        $add('preform', $p['preformId'] ?? null, $o);
        $add('cap', $p['capId'] ?? null, $o);
        $add('machine', $p['machineId'] ?? null, $o);
        $add('machineGroup', $p['machineGroupId'] ?? null, $o);
        $add('purchaseOffer', $p['purchaseOfferId'] ?? null, $o);
        // 2.27.0: produsul de bază al unei culori.
        $add('product', $p['colorOf'] ?? null, $o . ' (culoare)');
        if (!empty($p['flex'])) {
            $add('flexFamily', $p['flex']['familyId'] ?? null, $o);
            $add('recipe', $p['flex']['recipeId'] ?? null, $o);
            foreach ($p['flex']['materials'] ?? [] as $m) {
                $add('flexMaterial', $m['materialId'] ?? null, $o);
            }
            foreach ($p['flex']['route'] ?? [] as $st) {
                $add('machine', $st['machineId'] ?? null, $o . ' (traseul de producție)');
                $add('machineGroup', $st['machineGroupId'] ?? null, $o . ' (traseul de producție)');
            }
            $add('product', $p['flex']['priceFromId'] ?? null, $o . ' (prețul pe kg)');
        }
        if (!empty($s['closureSettings']) && in_array($p['family'] ?? '', ['closures', 'dosing'], true) && empty($p['recipeId'])) {
            $add('closureMaterial', $p['materialId'] ?? null, $o);
        }
        // 2.16.0: rețeta din lista comună (Flacoane PE/PP, Injecție) și capacul borcanului din Injecție.
        if (empty($p['flex'])) {
            $add('recipe', $p['recipeId'] ?? null, $o);
        }
        $add('product', $p['capProductId'] ?? null, $o . ' (capacul borcanului)');
    }
    foreach ($s['categories'] ?? [] as $k => $c) {
        $add('recipe', $c['recipeId'] ?? null, 'familia de produse ' . ref_q(function_exists('family_labels') ? (family_labels($s)[$k] ?? $k) : (($c['name'] ?? '') ?: $k)) . ' (rețeta implicită)');
    }
    foreach ($s['retailAccessories']['caps'] ?? [] as $c) {
        $add('product', $c['productId'] ?? null, 'capacul implicit la persoane fizice pentru ' . ref_q($c['standard'] ?? ''));
    }
    foreach ($s['retailAccessories']['handles'] ?? [] as $h) {
        $add('product', $h['productId'] ?? null, 'mânerul la persoane fizice pentru ' . ($h['diameter'] ?? '') . ' mm');
    }
    foreach ($s['preforms'] ?? [] as $f) {
        $add('supplier', $f['supplierId'] ?? null, ref_preform($f));
        $add('supplier', $f['preferredSupplierId'] ?? null, ref_preform($f) . ' (furnizorul preferat)');
    }
    $preforms = array_column($s['preforms'] ?? [], null, 'id');
    foreach ($s['preformOffers'] ?? [] as $o) {
        $f = $preforms[$o['preformId'] ?? ''] ?? null;
        $add('preform', $o['preformId'] ?? null, 'oferta unui furnizor de preforme');
        $add('supplier', $o['supplierId'] ?? null, $f ? ref_preform($f) . ' (oferta furnizorului)' : 'oferta unei preforme');
    }
    if (isset($s['machineCategories'])) {
        foreach ($s['machines'] ?? [] as $m) {
            $add('machineCategory', $m['categoryId'] ?? null, 'utilajul ' . ref_q($m['name'] ?? ''));
        }
    }
    foreach ($s['localities'] ?? [] as $l) {
        $add('county', $l['countyId'] ?? null, 'localitatea ' . ref_q($l['name'] ?? ''));
    }
    foreach ($s['productionRules'] ?? [] as $r) {
        $add('machine', $r['machineId'] ?? null, 'regula de fabricație ' . ref_q($r['name'] ?? ''));
    }
    foreach ($s['purchaseOffers'] ?? [] as $o) {
        $own = 'oferta de achiziție ' . ref_q($byId[$o['productId'] ?? '']['name'] ?? ($o['productId'] ?? ''));
        $add('product', $o['productId'] ?? null, $own);
        $add('materialRef', $o['rule']['materialRef'] ?? null, $own . ' (indexarea)');
    }
    foreach ($s['purchaseRules'] ?? [] as $r) {
        $add('materialRef', $r['materialRef'] ?? null, 'regula de indexare ' . ref_q($r['scope'] ?? ''));
    }
    foreach (array_keys($s['policyOverrides'] ?? []) as $key) {
        [$county, $family] = array_pad(explode(':', (string)$key, 2), 2, '');
        $add('county', $county, 'adaosurile pe județ');
        $add('category', $family, 'adaosurile pe județ');
    }
    foreach ($clients as $c) {
        foreach ($c['products'] ?? [] as $p) {
            if (empty($p['config'])) {
                continue;
            }
            $o = 'reperul ' . ref_q($p['name'] ?? '') . ' al clientului ' . ref_q($c['name'] ?? '');
            $add('flexFamily', $p['config']['familyId'] ?? null, $o);
            $add('recipe', $p['config']['recipeId'] ?? null, $o);
            // 2.22.0: produsul la kilogram din care reperul clientului își ia prețul pe kg.
            $add('product', $p['config']['priceFromId'] ?? null, $o . ' (prețul pe kg)');
            foreach ($p['config']['materials'] ?? [] as $m) {
                $add('flexMaterial', $m['materialId'] ?? null, $o);
            }
        }
    }
    return $out;
}

/** Elementele existente pe tip: id => nume. */
function state_targets(array $s): array
{
    $ids = fn(array $rows) => array_column(array_map(fn($r) => ['id' => $r['id'], 'n' => $r['name'] ?? $r['code'] ?? $r['id']], $rows), 'n', 'id');
    $fs = $s['flexSettings'] ?? [];
    $cs = $s['closureSettings'] ?? null;
    $refs = [];
    foreach ($s['materialIndices'] ?? [] as $m) {
        $refs['index:' . $m['id']] = $m['name'];
    }
    foreach ($fs['materials'] ?? [] as $m) {
        $refs['flex:' . $m['id']] = $m['name'];
    }
    foreach ($cs['materials'] ?? [] as $m) {
        $refs['closure:' . $m['id']] = $m['name'];
    }
    if ($cs) {
        $refs['closure:masterbatch'] = 'Masterbatch';
    }
    foreach (array_keys($s['categories'] ?? []) as $k) {
        $refs['category:' . $k] = 'materia primă a familiei ' . $k;
    }
    $preforms = [];
    foreach ($s['preforms'] ?? [] as $f) {
        $preforms[$f['id']] = trim(($f['neck'] ?? '') . ' · ' . ($f['grams'] ?? '') . ' g', ' ·');
    }
    $suppliers = [];
    foreach ($s['suppliers'] ?? [] as $x) {
        $suppliers[$x['id']] = $x['shortName'] ?? $x['name'] ?? $x['id'];
    }
    return ['flexMaterial' => $ids($fs['materials'] ?? []), 'flexFamily' => $ids($fs['families'] ?? []), 'recipe' => $ids($fs['recipes'] ?? []),
        'machine' => $ids($s['machines'] ?? []), 'machineCategory' => $ids($s['machineCategories'] ?? []), 'machineGroup' => $ids($s['machineGroups'] ?? []), 'preform' => $preforms, 'supplier' => $suppliers,
        'cap' => $ids($s['caps'] ?? []), 'county' => $ids($s['counties'] ?? []),
        'category' => array_map(fn($c) => $c['name'] ?? '', $s['categories'] ?? []), 'product' => $ids($s['products'] ?? []),
        'purchaseOffer' => $ids($s['purchaseOffers'] ?? []), 'materialRef' => $refs, 'closureMaterial' => $ids($cs['materials'] ?? [])];
}

/** Legăturile rupte: key => [kind, id, owner]. */
function reference_issues(array $s, array $clients = []): array
{
    $t = state_targets($s);
    $out = [];
    foreach (state_references($s, $clients) as [$kind, $id, $owner]) {
        if (!array_key_exists($id, $t[$kind] ?? [])) {
            $out[$kind . '|' . $id . '|' . $owner] = [$kind, $id, $owner];
        }
    }
    return $out;
}

/** Textul pentru utilizator, cu numele din starea dinainte (elementul șters nu mai e în starea nouă). */
function describe_reference_issues(array $issues, array $before): string
{
    $t = state_targets($before);
    $groups = [];
    foreach ($issues as [$kind, $id, $owner]) {
        $groups[$kind . '|' . $id] ??= [$kind, $id, []];
        $groups[$kind . '|' . $id][2][$owner] = true;
    }
    $parts = [];
    foreach (array_slice($groups, 0, 3) as [$kind, $id, $owners]) {
        $owners = array_keys($owners);
        $where = implode(', ', array_slice($owners, 0, 4)) . (count($owners) > 4 ? ' și încă ' . (count($owners) - 4) : '');
        $name = $t[$kind][$id] ?? null;
        $parts[] = $name !== null ? 'Nu se poate șterge ' . REF_LABELS[$kind] . ' ' . ref_q($name) . ': apare în ' . $where . '. Schimbă întâi legătura de acolo.'
            : 'Legătură către ' . REF_LABELS[$kind] . ' inexistentă în ' . $where . '.';
    }
    return implode(' ', $parts);
}

/** Reperele configurate ale clienților (pentru legăturile cu materiile, familiile și rețetele flexibile). */
function integrity_clients(): array
{
    return array_map(fn($r) => decode($r['value']), rows("SELECT `value` FROM settings WHERE `key` LIKE 'client:%'"));
}

/** La salvare: refuză starea nouă dacă rupe legături care în starea veche erau întregi. */
function integrity_guard(array $before, array $after): void
{
    $clients = integrity_clients();
    $fresh = array_diff_key(reference_issues($after, $clients), reference_issues($before, $clients));
    if ($fresh) {
        fail(describe_reference_issues(array_values($fresh), $before), 409);
    }
}

<?php
declare(strict_types=1);
/**
 * 2.22.0 · Familii de utilaje (aceleași reguli ca src/app/engine/machine-groups.js; cele două trebuie să rămână identice).
 * Un produs (sau un pas din traseul unui produs flexibil) se calculează pe media unei familii de utilaje sau pe un
 * utilaj anume. Media este aritmetică, fără ponderare, peste utilajele active ale familiei potrivite produsului:
 * productivitatea (în unitatea produsului / pasului), operatorii și consumul din utilajele care le au completate,
 * costul orar din toate (necompletat = 0). Familiile stau în ediție (machineGroups), fără tabele noi.
 */

function machine_group(array $s, ?string $id): ?array
{
    if (!$id) {
        return null;
    }
    foreach ($s['machineGroups'] ?? [] as $g) {
        if ($g['id'] === $id) {
            return $g;
        }
    }
    return null;
}

/** Utilajele active ale familiei care trec filtrul, în ordinea din Utilaje (aceeași ordine ca în interfață). */
function machine_group_members(array $s, ?array $g, ?callable $accept = null): array
{
    $ids = array_flip($g['machineIds'] ?? []);
    return array_values(array_filter($s['machines'] ?? [], fn($m) => isset($ids[$m['id']]) && $m['active'] && (!$accept || $accept($m))));
}

function machine_group_mean(array $list): ?float
{
    if (!$list) {
        return null;
    }
    $sum = 0;
    foreach ($list as $v) {
        $sum += $v;
    }
    return $sum / count($list);
}

function machine_group_finite(mixed $v): bool
{
    return (is_int($v) || is_float($v)) && is_finite((float)$v);
}

/** „Utilajul mediu” al familiei. `$rate($m)` dă productivitatea unui utilaj în unitatea cerută (null = lipsă). */
function machine_group_average(array $s, ?string $id, ?callable $accept = null, ?callable $rate = null): array
{
    $g = machine_group($s, $id);
    if (!$g) {
        throw new RuntimeException('Familia de utilaje aleasă nu mai există. Alege altă familie sau un utilaj.');
    }
    if (($g['active'] ?? true) === false) {
        throw new RuntimeException('Familia de utilaje „' . $g['name'] . '” este inactivă.');
    }
    $members = machine_group_members($s, $g, $accept);
    if (!$members) {
        throw new RuntimeException('Familia de utilaje „' . $g['name'] . '” nu are utilaje active potrivite pentru acest produs.');
    }
    $rates = [];
    $ops = [];
    $kw = [];
    $cost = [];
    foreach ($members as $m) {
        if ($rate) {
            $r = $rate($m);
            if (machine_group_finite($r) && $r > 0) {
                $rates[] = $r;
            }
        }
        if (machine_group_finite($m['operators'] ?? null)) {
            $ops[] = $m['operators'];
        }
        if (machine_group_finite($m['energyKw'] ?? null)) {
            $kw[] = $m['energyKw'];
        }
        $cost[] = machine_group_finite($m['hourlyCost'] ?? null) ? $m['hourlyCost'] : 0;
    }
    return ['id' => $g['id'], 'name' => $g['name'], 'count' => count($members), 'members' => $members, 'rate' => machine_group_mean($rates), 'rateCount' => count($rates),
        'operators' => machine_group_mean($ops), 'operatorsCount' => count($ops), 'energyKw' => machine_group_mean($kw), 'energyCount' => count($kw), 'hourlyCost' => machine_group_mean($cost)];
}

function machine_is_injection(array $m): bool
{
    return ($m['categoryId'] ?? null) === 'injection' || ($m['process'] ?? null) === 'injection';
}

/** Productivitatea unui utilaj în unitatea produsului (fără unitate pe utilaj = aceeași unitate). */
function machine_unit_rate(string $unit): callable
{
    return fn(array $m) => ((empty($m['outputUnit']) || $m['outputUnit'] === $unit) && machine_group_finite($m['hourlyOutput'] ?? null) && $m['hourlyOutput'] > 0)
        ? $m['hourlyOutput'] : null;
}

/** Ruta flexibilă folosită de produs (proprie sau a familiei), pentru negocierea pe utilaj. */
function machine_flex_route(array $s, array $p): array
{
    $fam = flex_family($s['flexSettings'] ?? null, $p['flex']['familyId'] ?? null);
    return !empty($p['flex']['route']) ? $p['flex']['route'] : ($fam['route'] ?? []);
}

/**
 * Produsul calculat pe un utilaj anume din familia lui (aceeași regulă ca onMachine în JS); null = utilajul nu este
 * în familiile folosite de produs. Reperul cu preț din produsul la kg: utilajul se aplică produsului la kg.
 */
function machine_on(array $s, array $p, string $machineId, ?array $base = null): ?array
{
    $inGroup = fn($gid) => !empty($gid) && in_array($machineId, machine_group($s, $gid)['machineIds'] ?? [], true);
    if (!empty($p['flex']['priceFromId'])) {
        if (!$base || !empty($base['flex']['priceFromId'])) {
            return null;
        }
        $b = machine_on($s, $base, $machineId);
        if (!$b) {
            return null;
        }
        $p['__priceBase'] = $b;
        return $p;
    }
    if (!empty($p['machineGroupId'])) {
        if (!$inGroup($p['machineGroupId'])) {
            return null;
        }
        // Injecție: ciclul reperului pe acea mașină, dacă este completat în productivitatea pe mașini.
        $r = $p['machineRates'][$machineId] ?? null;
        $cyc = is_array($r) && ($r['cycleSeconds'] ?? null) !== null ? ['cycleSeconds' => $r['cycleSeconds'], 'efficiency' => $r['efficiency'] ?? null] : [];
        return array_replace($p, $cyc, ['machineGroupId' => null, 'machineId' => $machineId, 'productionMode' => 'fixed']);
    }
    if (!empty($p['flex'])) {
        $route = machine_flex_route($s, $p);
        $hit = false;
        foreach ($route as $i => $st) {
            if ($inGroup($st['machineGroupId'] ?? null)) {
                $route[$i]['machineGroupId'] = null;
                $route[$i]['machineId'] = $machineId;
                $hit = true;
            }
        }
        if (!$hit) {
            return null;
        }
        $p['flex']['route'] = $route;
        return $p;
    }
    return null;
}

/** Utilajele (active) din familiile folosite de produs, fără dubluri, în ordinea familiilor. */
function machine_negotiation_list(array $s, array $p, ?array $base = null): array
{
    if (!empty($p['flex']['priceFromId'])) {
        return $base && empty($base['flex']['priceFromId']) ? machine_negotiation_list($s, $base) : [];
    }
    $groups = !empty($p['machineGroupId']) ? [$p['machineGroupId']] : [];
    if (!$groups && !empty($p['flex'])) {
        foreach (machine_flex_route($s, $p) as $st) {
            // Doar pașii care se aplică reperului (imprimarea doar la cele imprimate).
            if (!empty($st['machineGroupId']) && flex_step_applies($st, !empty($p['flex']['printed']))) {
                $groups[] = $st['machineGroupId'];
            }
        }
    }
    // Doar utilajele potrivite produsului (aceleași filtre ca la media familiei).
    $closure = in_array($p['family'], ['closures', 'dosing'], true);
    $fam = !empty($p['flex']) ? FLEX_FAMILY : $p['family'];
    $accept = fn($m) => ($closure && machine_is_injection($m)) || in_array($fam, $m['families'] ?? [], true);
    $out = [];
    foreach ($groups as $gid) {
        $g = machine_group($s, $gid);
        foreach (machine_group_members($s, $g, $accept) as $m) {
            $out[$m['id']] ??= ['id' => $m['id'], 'name' => $m['name'], 'group' => $g['name']];
        }
    }
    return array_values($out);
}

/** 2.23.0 · Tipul utilajului (aceeași regulă ca machineKind în machine-cost.js): operația sau categoria standard. */
const MACHINE_KINDS = ['pet-auto', 'pet-semi', 'extrusion-blow', 'injection', 'film-extrusion', 'bag-making', 'sleeve', 'utilities'];
const MACHINE_KIND_NAMES = ['pet-auto' => 'suflare PET automată', 'pet-semi' => 'suflare PET semiautomată', 'extrusion-blow' => 'extrudare-suflare PE / PP',
    'injection' => 'injecție', 'film-extrusion' => 'extrudare folie', 'bag-making' => 'sudare și rolare', 'sleeve' => 'etichetare sleeve', 'utilities' => 'utilități', 'other' => 'alte utilaje'];

function machine_kind(?array $m): string
{
    $p = $m['process'] ?? null;
    if ($p && $p !== 'other') {
        return (string)$p;
    }
    return in_array($m['categoryId'] ?? null, MACHINE_KINDS, true) ? (string)$m['categoryId'] : 'other';
}


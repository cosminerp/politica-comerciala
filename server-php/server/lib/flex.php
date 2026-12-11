<?php
declare(strict_types=1);
// Ambalaje flexibile: totul se calculează pe kilogram de produs finit (net).
// Aceleași formule există în interfață (src/app/engine/flex.js); cele două trebuie să rămână identice.

const FLEX_FAMILY = 'film';
const DEFAULT_FLEX_FORMULA = '(material + productie + ambalare) * (1 + indirecte + profit)';
const FLEX_SEGMENTS_TIERED = ['small', 'medium', 'large'];
const FLEX_GRAM = 1e-6;

function flex_share(mixed $v, string $label): float
{
    if ((!is_int($v) && !is_float($v)) || !is_finite((float)$v) || $v < 0 || $v > 1) {
        throw new RuntimeException('Completează ' . $label . ' (0–100%).');
    }
    return (float)$v;
}

function flex_whole(mixed $v, string $label): int
{
    if ((!is_int($v) && !(is_float($v) && is_finite($v) && floor($v) == $v)) || $v < 1) {
        throw new RuntimeException('Completează ' . $label . ' (număr întreg).');
    }
    return (int)$v;
}

/** Setările flexibilelor, dacă produsul este configurat pe familie și calculatorul este pornit în ediție. */
function flex_settings_for(array $s, array $p): ?array
{
    $fs = $s['flexSettings'] ?? null;
    return is_array($fs) && ($fs['version'] ?? null) === 1 && $p['family'] === FLEX_FAMILY && !empty($p['flex']) ? $fs : null;
}

function flex_family(?array $fs, ?string $id): ?array
{
    foreach ($fs['families'] ?? [] as $f) {
        if ($f['id'] === $id) {
            return $f;
        }
    }
    return null;
}

function flex_require_family(array $fs, array $p): array
{
    $f = flex_family($fs, $p['flex']['familyId'] ?? null);
    if (!$f) {
        throw new RuntimeException('Alege familia produsului flexibil.');
    }
    return $f;
}

function flex_material_def(array $fs, ?string $id): ?array
{
    foreach ($fs['materials'] ?? [] as $m) {
        if ($m['id'] === $id) {
            return $m;
        }
    }
    return null;
}

/** Amestecul: densitate 1/ρ = Σ w/ρ (procente de masă, total 100%). */
function flex_blend(array $fs, mixed $materials): array
{
    if (!is_array($materials) || !$materials) {
        throw new RuntimeException('Alege materia primă.');
    }
    $total = 0;
    $inverse = 0;
    foreach ($materials as $m) {
        $def = flex_material_def($fs, $m['materialId'] ?? null);
        if (!$def) {
            throw new RuntimeException('Materie primă inexistentă în Ambalaje flexibile.');
        }
        $w = flex_share($m['pct'] ?? null, 'procentul din ' . $def['name']);
        $total += $w;
        $inverse += $w / required_number($def['density'] ?? null, 'densitatea ' . $def['name'], true);
    }
    if (abs($total - 1) > 1e-6) {
        throw new RuntimeException('Procentele materiilor prime trebuie să însumeze 100%.');
    }
    return ['density' => 1 / $inverse];
}

function flex_blend_price(array $fs, array $materials): float
{
    $price = 0;
    foreach ($materials as $m) {
        $def = flex_material_def($fs, $m['materialId']);
        $price += $m['pct'] * required_number($def['eurKg'] ?? null, 'prețul ' . $def['name'] . ' (€/kg)', true);
    }
    return $price;
}

/** Geometria reperului (vezi descrierea din flex.js). */
function flex_geometry(array $fs, array $fam, array $cfg): array
{
    $density = flex_blend($fs, $cfg['materials'] ?? null)['density'];
    $g = $fam['geometry'];
    // 2.22.0 · Produsul la kilogram (fără dimensiuni): pe kg (sau pe rolă după greutatea ei), fără gramaj.
    if (!empty($cfg['perKg'])) {
        $rollKg = ($cfg['rollKg'] ?? null) !== null && $cfg['rollKg'] > 0 ? $cfg['rollKg'] : null;
        $kgPer = ['kg' => 1];
        if ($rollKg) {
            $kgPer['rolă'] = $rollKg;
        }
        return ['geometry' => $g, 'density' => $density, 'pieces' => false, 'perKg' => true, 'netGrams' => null, 'grossGrams' => null, 'cutGrams' => 0,
            'gramsPerMeter' => null, 'webGramsPerMeter' => null, 'setGrams' => null, 'rollKg' => $rollKg, 'kgPer' => $kgPer];
    }
    $t = required_number($cfg['thicknessUm'] ?? null, 'grosimea (µm)', true);
    if ($g === 'film') {
        $w = required_number($cfg['widthMm'] ?? null, 'lățimea (mm)', true);
        $structure = $cfg['structure'] ?? 'flat';
        $p = $structure === 'tube' ? required_number($cfg['sideGussetMm'] ?? 0, 'pliul') : 0;
        if ($structure === 'tube' && $w <= 2 * $p) {
            throw new RuntimeException('Pliurile nu pot depăși jumătate din lățime.');
        }
        $perimeter = $structure === 'flat' ? $w : ($structure === 'semitube' ? 2 * $w : 2 * ($w + 2 * $p));
        $gramsPerMeter = $perimeter * 1000 * $t * $density * FLEX_GRAM;
        $rollKg = ($cfg['rollKg'] ?? null) !== null && $cfg['rollKg'] > 0 ? $cfg['rollKg']
            : (($cfg['rollLengthM'] ?? null) !== null && $cfg['rollLengthM'] > 0 ? $cfg['rollLengthM'] * $gramsPerMeter / 1e3 : null);
        $kgPer = ['kg' => 1];
        if ($rollKg) {
            $kgPer['rolă'] = $rollKg;
        }
        return ['geometry' => $g, 'density' => $density, 'pieces' => false, 'netGrams' => null, 'grossGrams' => null, 'cutGrams' => 0,
            'gramsPerMeter' => $gramsPerMeter, 'webGramsPerMeter' => $gramsPerMeter, 'rollKg' => $rollKg, 'setGrams' => null, 'kgPer' => $kgPer];
    }
    $w = required_number($cfg['widthMm'] ?? null, 'lățimea (mm)', true);
    $l = required_number($cfg['lengthMm'] ?? null, 'lungimea (mm)', true);
    $p = required_number($cfg['sideGussetMm'] ?? 0, 'pliul lateral');
    $b = $g === 'tshirt' ? 0 : required_number($cfg['bottomGussetMm'] ?? 0, 'pliul de fund');
    $f = $g === 'tshirt' ? 0 : required_number($cfg['flapMm'] ?? 0, 'clapa');
    $cw = required_number($cfg['cutWidthMm'] ?? 0, 'lățimea decupajului');
    $cd = required_number($cfg['cutDepthMm'] ?? 0, 'adâncimea decupajului');
    $shape = $cfg['cutShapePct'] ?? 1;
    $extra = required_number($cfg['extraGrams'] ?? 0, 'adaosul de material (g)');
    if ($w <= 2 * $p) {
        throw new RuntimeException('Pliurile laterale nu pot depăși jumătate din lățime.');
    }
    if ($g === 'tshirt' && ($cw <= 0 || $cd <= 0)) {
        throw new RuntimeException('Completează decupajul gurii sacoșei (lățime și adâncime).');
    }
    if ($cw > $w) {
        throw new RuntimeException('Decupajul nu poate fi mai lat decât sacul.');
    }
    if ($cd >= $l) {
        throw new RuntimeException('Decupajul nu poate fi mai adânc decât lungimea.');
    }
    if (!((is_int($shape) || is_float($shape)) && $shape > 0 && $shape <= 1)) {
        throw new RuntimeException('Forma decupajului trebuie să fie între 1% și 100%.');
    }
    $center = $w - 2 * $p;
    $gross = 2 * ($w + 2 * $p) * ($l + $b) + $w * $f;
    $cut = $cw > 0 && $cd > 0 ? $cd * (2 * min($cw, $center) + 4 * max(0, $cw - $center)) * $shape : 0;
    $unit = $t * $density * FLEX_GRAM;
    $grossGrams = $gross * $unit + $extra;
    $netGrams = ($gross - $cut) * $unit + $extra;
    $pps = $cfg['piecesPerSet'] ?? null;
    $ppr = $cfg['piecesPerRoll'] ?? null;
    $kgPer = ['kg' => 1, 'buc' => $netGrams / 1e3];
    if (!($netGrams > 0)) {
        throw new RuntimeException('Gramajul calculat trebuie să fie pozitiv.');
    }
    if ($pps !== null) {
        $kgPer['set'] = flex_whole($pps, 'bucățile dintr-un set') * $netGrams / 1e3;
    }
    if ($ppr !== null) {
        $kgPer['rolă'] = flex_whole($ppr, 'bucățile dintr-o rolă') * $netGrams / 1e3;
    }
    return ['geometry' => $g, 'density' => $density, 'pieces' => true, 'netGrams' => $netGrams, 'grossGrams' => $grossGrams, 'cutGrams' => $cut * $unit,
        'gramsPerMeter' => null, 'webGramsPerMeter' => 2 * ($w + 2 * $p) * 1000 * $unit, 'setGrams' => $pps !== null ? $pps * $netGrams : null,
        'rollKg' => $ppr !== null ? $ppr * $netGrams / 1e3 : null, 'kgPer' => $kgPer];
}

function flex_units(array $fam, array $geom): array
{
    // 2.22.0: produsul la kilogram se ofertează întotdeauna pe kg și, cu greutatea rolei, și pe rolă.
    if (!empty($geom['perKg'])) {
        // 2.27.0: aceleași unități, în ordinea grupei (ex. folia stretch: întâi rola).
        $keys = array_keys($geom['kgPer']);
        $first = array_values(array_filter($fam['units'] ?? [], fn($u) => in_array($u, $keys, true)));
        return array_values(array_merge($first, array_diff($keys, $first)));
    }
    return array_values(array_filter($fam['units'] ?? ['kg'], fn($u) => isset($geom['kgPer'][$u])));
}

function flex_route(array $fam, array $p): array
{
    return !empty($p['flex']['route']) ? $p['flex']['route'] : ($fam['route'] ?? []);
}

function flex_step_applies(array $s, bool $printed): bool
{
    return $s['when'] === 'always' || ($s['when'] === 'printed' ? $printed : !$printed);
}

/** Costul pe kilogram de produs finit (traseul parcurs de la ultimul pas spre primul, ca în flex.js). */
function flex_cost(array $machines, array $fs, array $fam, array $p, array $geom, array $c, mixed $orderKg, array $state = []): array
{
    $printed = !empty($p['flex']['printed']);
    $colors = $printed ? flex_whole($p['flex']['colors'] ?? 1, 'numărul de culori') : 0;
    $steps = array_values(array_filter(flex_route($fam, $p), fn($s) => flex_step_applies($s, $printed)));
    if (!$steps) {
        throw new RuntimeException('Completează traseul de producție al familiei.');
    }
    $lastConvert = -1;
    foreach ($steps as $i => $s) {
        if ($s['kind'] === 'converting') {
            $lastConvert = $i;
        }
    }
    if ($geom['cutGrams'] > 0 && $lastConvert < 0) {
        throw new RuntimeException('Traseul nu are pas de confecționare pentru decupaj.');
    }
    $hours = required_number($c['hours'] ?? null, 'orele de lucru', true);
    $salaryHour = required_number($c['salary'] ?? null, 'salariul lunar') / required_number($c['days'] ?? null, 'zilele de lucru', true) / $hours;
    $mealHour = required_number($c['meal'] ?? null, 'bonurile de masă') / $hours;
    $elec = required_number($c['electricity'] ?? null, 'tariful energiei');
    $kgOrder = required_number($orderKg, 'cantitatea comandată', true);
    $out = 1;
    $stages = [];
    $salary = $meal = $energy = 0;
    for ($i = count($steps) - 1; $i >= 0; $i--) {
        $s = $steps[$i];
        // 2.22.0: pasul pe o familie de utilaje (media familiei) sau pe un utilaj anume.
        $grp = !empty($s['machineGroupId'])
            ? machine_group_average($state, $s['machineGroupId'], fn($x) => in_array(FLEX_FAMILY, $x['families'] ?? [], true), fn($x) => flex_machine_rate($x, (string)$s['rateUnit']))
            : null;
        $m = !$grp && !empty($s['machineId']) ? ($machines[$s['machineId']] ?? null) : null;
        $of = $grp ? ' (familia de utilaje „' . $grp['name'] . '”)' : '';
        if (!$grp && !empty($s['machineId']) && (!$m || !$m['active'])) {
            throw new RuntimeException('Utilajul pasului „' . $s['name'] . '” este inactiv sau lipsește.');
        }
        $scrap = $s['scrapPct'] ?? 0;
        if (!($scrap >= 0 && $scrap < 1)) {
            throw new RuntimeException('Rebutul pasului „' . $s['name'] . '” trebuie să fie sub 100%.');
        }
        $input = $i === $lastConvert && $geom['cutGrams'] > 0 ? $out * $geom['grossGrams'] / $geom['netGrams'] : $out;
        $input = $input / (1 - $scrap);
        // 2.18.0: fără productivitate proprie pe pas, se folosește cea din fișa utilajului (unitate compatibilă).
        $rate = required_number($s['rate'] ?? ($grp ? $grp['rate'] : flex_machine_rate($m, (string)$s['rateUnit'])), 'productivitatea pasului „' . $s['name'] . '”' . $of, true);
        if ($s['rateUnit'] === 'kg/h') {
            $kgHour = $rate;
        } elseif ($s['rateUnit'] === 'buc/min') {
            if (!$geom['pieces']) {
                throw new RuntimeException(!empty($geom['perKg']) ? flex_per_kg_rate($s) : 'Pasul „' . $s['name'] . '”: la folie productivitatea se dă în kg/oră sau m/minut.');
            }
            $kgHour = $rate * 60 * $geom['grossGrams'] / 1e3;
        } elseif ($s['rateUnit'] === 'm/min') {
            if (empty($geom['webGramsPerMeter'])) {
                throw new RuntimeException(flex_per_kg_rate($s));
            }
            $kgHour = $rate * 60 * $geom['webGramsPerMeter'] / 1e3;
        } else {
            throw new RuntimeException('Unitate de productivitate invalidă.');
        }
        $operators = required_number($s['operators'] ?? ($grp ? $grp['operators'] : ($m['operators'] ?? null)), 'operatorii pasului „' . $s['name'] . '”' . $of);
        $kw = required_number($s['energyKw'] ?? ($grp ? $grp['energyKw'] : ($m['energyKw'] ?? null)), 'consumul pasului „' . $s['name'] . '” (kW)' . $of);
        $machineHour = required_number($s['hourlyCost'] ?? ($grp ? $grp['hourlyCost'] : ($m['hourlyCost'] ?? null)) ?? 0, 'costul orar al pasului „' . $s['name'] . '”');
        $hoursPerKg = $input / $kgHour;
        $stSalary = $operators * $salaryHour * $hoursPerKg;
        $stMeal = $operators * $mealHour * $hoursPerKg;
        $stEnergy = $kw * $elec * $hoursPerKg;
        $stMachine = $machineHour * $hoursPerKg;
        $stExtra = $input * (($s['extraLeiKg'] ?? 0) + ($s['extraPerColor'] ?? 0) * $colors);
        $stSetup = (($s['setupLei'] ?? 0) + ($s['setupPerColor'] ?? 0) * $colors) / $kgOrder;
        $stages[$i] = ['label' => $s['name'], 'input' => $input, 'kgHour' => $kgHour, 'salary' => $stSalary, 'meal' => $stMeal, 'energy' => $stEnergy,
            'machine' => $stMachine, 'extra' => $stExtra, 'setup' => $stSetup, 'cost' => $stSalary + $stMeal + $stEnergy + $stMachine + $stExtra + $stSetup];
        $salary += $stSalary;
        $meal += $stMeal;
        $energy += $stEnergy;
        $out = $input;
    }
    ksort($stages);
    $processing = 0;
    foreach ($stages as $st) {
        $processing += $st['cost'];
    }
    $pack = flex_packaging_cost($fs, $fam, $p, $geom, $c);
    return ['consumption' => $out, 'material' => $out * flex_blend_price($fs, $p['flex']['materials']) * $c['fx'], 'stages' => array_values($stages),
        'processing' => $processing, 'salary' => $salary, 'meal' => $meal, 'energy' => $energy, 'packaging' => $pack['total'], 'packagingParts' => $pack['parts']];
}

function flex_per_kg_rate(array $s): string
{
    return 'Pasul „' . $s['name'] . '”: la produsul la kilogram (fără dimensiuni) productivitatea se dă în kg/oră.';
}

/** 2.16.0: regula de ambalare folosită (excepția produsului sau a familiei); null = valoarea veche în lei/kg. */
function flex_packing(array $fam, array $p): ?array
{
    return $p['flex']['packing'] ?? $fam['packing'] ?? null;
}

/**
 * 2.16.0 · Ambalarea pe kilogram, ca la flacoanele PET (vezi flexPackagingCost în flex.js): cutia împărțită la
 * kilogramele din cutie, plus paletul și stretch-ul împărțite la kilogramele de pe palet.
 */
function flex_packaging_cost(array $fs, array $fam, array $p, array $geom, array $c): array
{
    $manual = $p['flex']['packagingLeiKg'] ?? null;
    $pk = flex_packing($fam, $p);
    if ($manual !== null || !$pk) {
        $v = required_number($manual ?? $fam['packagingLeiKg'] ?? null, 'ambalarea (lei / kg)');
        return ['total' => $v, 'parts' => ['Ambalare' => $v]];
    }
    $tax = required_number($c['packagingTax'] ?? null, 'taxa de ambalare');
    $box = 0;
    $unit = $pk['unit'] ?? null;
    if ($unit !== 'none') {
        $per = $geom['kgPer'][$unit] ?? null;
        if ($per === null) {
            throw new RuntimeException('Ambalarea se dă pe ' . $unit . ', dar produsul nu se poate exprima în această unitate.');
        }
        $box = (required_number($fs['boxPrice'] ?? null, 'prețul cutiei (ambalaje flexibile)')
                + required_number($fs['boxGrams'] ?? null, 'greutatea cutiei (ambalaje flexibile)') / 1000 * $tax)
            / (required_number($pk['qty'] ?? null, 'câte ' . $unit . ' intră într-o cutie', true) * $per);
    }
    $pallet = (required_number($c['palletPrice'] ?? null, 'prețul paletului')
            + required_number($c['palletKg'] ?? null, 'greutatea paletului') * $tax
            + required_number($c['stretchGrams'] ?? null, 'stretchul pe palet') / 1000 * (required_number($c['stretchPriceKg'] ?? null, 'prețul stretchului') + $tax))
        / flex_pallet_kg($fam, $p);
    return ['total' => $box + $pallet, 'parts' => ['Cutie carton' => $box, 'Palet și stretch' => $pallet]];
}

const FLEX_RESERVED_LABELS = ['Materie primă', 'Rebuturi material', 'Transport materie primă', 'Achiziție produs', 'Ambalare', 'Capac borcan', 'Indirecte de producție',
    'Indirecte generale', 'Profit în formula de bază', 'Adaos comercial', 'Transport livrare', 'Accesorii incluse', 'Rotunjire', 'Formula de bază', 'Alte valori din formulă'];

/** 2.18.0: productivitatea din fișa utilajului în unitatea pasului (kg → kg/oră, buc → buc/minut); altfel null. */
function flex_machine_rate(?array $m, string $unit): ?float
{
    if (!$m || !((float)($m['hourlyOutput'] ?? 0) > 0)) {
        return null;
    }
    if ($unit === 'kg/h' && ($m['outputUnit'] ?? null) === 'kg') {
        return (float)$m['hourlyOutput'];
    }
    if ($unit === 'buc/min' && ($m['outputUnit'] ?? null) === 'buc') {
        return $m['hourlyOutput'] / 60;
    }
    return null;
}

function flex_stage_labels(array $stages): array
{
    $out = [];
    foreach ($stages as $st) {
        $base = trim((string)($st['label'] ?? '')) ?: 'Pas';
        $label = in_array($base, FLEX_RESERVED_LABELS, true) ? $base . ' (pas)' : $base;
        $k = 2;
        while (array_key_exists($label, $out)) {
            $label = $base . ' (' . $k++ . ')';
        }
        $out[$label] = $st['cost'];
    }
    return $out;
}

/** Kilogramele pe palet: valoarea proprie a produsului sau a familiei. */
function flex_pallet_kg(array $fam, array $p): float
{
    return required_number($p['flex']['kgPerPallet'] ?? $fam['kgPerPallet'] ?? null, 'kilogramele pe palet', true);
}

/** Prețul Pallex pe palet la flexibile (până se completează, prețul comun din Transport). */
function flex_pallex_price(array $s, array $fs): float
{
    return required_number($fs['pallexPrice'] ?? $s['transportPolicy']['pallexPrice'] ?? null, 'prețul Pallex pe palet (ambalaje flexibile)');
}

/**
 * Transportul flexibilelor: Pallex, cost fix pe palet oricât cântărește. Paleții se rotunjesc în sus la cantitatea
 * ofertată; în listele generale (fullPallet) se calculează pe palet plin: preț palet ÷ kg pe palet.
 */
function flex_freight(array $s, array $fs, array $fam, array $p, float $quantityKg, bool $fullPallet): float
{
    $pallet = flex_pallet_kg($fam, $p);
    $price = flex_pallex_price($s, $fs);
    return $fullPallet ? $price / $pallet : $price * ceil($quantityKg / $pallet) / $quantityKg;
}

/** Minimul de fabricație al reperului: null pentru produsele de stoc. */
function flex_minimum(array $fam, array $p): ?array
{
    if (($p['flex']['madeToOrder'] ?? true) === false) {
        return null;
    }
    $printed = !empty($p['flex']['printed']);
    $m = $p['flex']['minimum'] ?? ($printed ? ($fam['minimums']['printed'] ?? null) : ($fam['minimums']['unprinted'] ?? null));
    return $m && ($m['qty'] ?? 0) > 0 ? ['qty' => $m['qty'], 'unit' => $m['unit'], 'printed' => $printed] : null;
}

function flex_fmt(float $v, int $d = 0): string
{
    return number_format($v, $d, ',', '.');
}

function flex_minimum_text(array $geom, ?array $min): string
{
    if (!$min || ($min['unit'] === 'buc' && !empty($geom['perKg']))) {
        return '';
    }
    if ($min['unit'] === 'buc') {
        return 'Comandă minimă: ' . flex_fmt($min['qty']) . ' bucăți/reper' . ($min['printed'] ? ' personalizat' : '') . '.';
    }
    $pcs = $geom['pieces'] ? ' (≈ ' . flex_fmt(ceil($min['qty'] * 1e3 / $geom['netGrams'])) . ' buc)' : '';
    return 'Comandă minimă: ' . flex_fmt($min['qty']) . ' kg/reper' . ($min['printed'] ? ' personalizat' : '') . $pcs . '.';
}

function flex_quantity(array $geom, string $unit, float $quantity): array
{
    $kg = $quantity * $geom['kgPer'][$unit];
    return ['kg' => $kg, 'pieces' => $geom['pieces'] ? $kg * 1e3 / $geom['netGrams'] : null];
}

/** Verificarea minimului: în kg sau în bucăți (sacoșele personalizate se verifică întotdeauna în bucăți). */
function flex_minimum_check(array $geom, ?array $min, string $unit, float $quantity): array
{
    $q = flex_quantity($geom, $unit, $quantity);
    // 2.22.0: produsul la kilogram nu are bucăți: minimul în bucăți nu se aplică.
    if ($min && $min['unit'] === 'buc' && !empty($geom['perKg'])) {
        $min = null;
    }
    if (!$min) {
        return ['ok' => true, 'kg' => $q['kg'], 'pieces' => $q['pieces'], 'minInUnit' => null, 'text' => ''];
    }
    $ok = $min['unit'] === 'buc' ? $q['pieces'] !== null && floor($q['pieces'] + 1e-6) >= $min['qty'] : $q['kg'] + 1e-9 >= $min['qty'];
    $inUnit = $min['unit'] === $unit ? $min['qty'] : ($min['unit'] === 'buc' ? $min['qty'] * $geom['netGrams'] / 1e3 / $geom['kgPer'][$unit] : $min['qty'] / $geom['kgPer'][$unit]);
    return ['ok' => $ok, 'kg' => $q['kg'], 'pieces' => $q['pieces'], 'minInUnit' => ceil($inUnit - 1e-9), 'text' => flex_minimum_text($geom, $min)];
}

const FLEX_STRUCTURE_NAMES = ['flat' => 'Plană', 'semitube' => 'Semitub', 'tube' => 'Tub'];

/** Descrierea scurtă a configurației (aceeași ca în flex.js). */
/** Dimensiunile în notația tehnică: fără separator de mii (1500, nu 1.500). */
function flex_dim(float $v): string
{
    return number_format($v, 0, ',', '');
}

/** Materia primă, cum apare în ofertă: denumirea rețetei sau amestecul (cu procente, la mai multe). */
function flex_material_text(array $fs, array $cfg): string
{
    // Cu rețetă: în ofertă apare denumirea rețetei (aleasă de noi), nu procentele amestecului.
    $recipe = flex_recipe($fs, $cfg['recipeId'] ?? null);
    if ($recipe) {
        return $recipe['name'];
    }
    $mats = [];
    foreach ($cfg['materials'] ?? [] as $m) {
        $d = flex_material_def($fs, $m['materialId']);
        $mats[] = ($d['name'] ?? $m['materialId']) . (count($cfg['materials']) > 1 ? ' ' . flex_fmt($m['pct'] * 100) . '%' : '');
    }
    return implode(' + ', $mats);
}

/** Grosimea în specificație: cel mult o zecimală, rotunjită explicit (aceeași regulă ca în flex.js). */
function flex_thickness_text(float $t): string
{
    $r = round($t * 10 + 1e-9) / 10;
    return flex_fmt($r, fmod(round($r * 10), 10.0) != 0 ? 1 : 0) . ' µm';
}

/** Datele publice pentru desenul tehnic și fișa produsului: dimensiuni, material, gramaj (fără costuri sau rețeta internă). */
function flex_drawing_info(array $fs, array $fam, array $cfg, array $geo): array
{
    $keys = ['widthMm', 'lengthMm', 'sideGussetMm', 'bottomGussetMm', 'flapMm', 'cutWidthMm', 'cutDepthMm', 'thicknessUm', 'structure', 'rollLengthM', 'rollKg',
        'piecesPerSet', 'piecesPerRoll', 'printed', 'colors', 'perKg'];
    return ['familyId' => $fam['id'], 'familyName' => $fam['name'], 'geometry' => $fam['geometry'], 'drawing' => (string)($fam['drawing'] ?? ''),
        'config' => array_intersect_key(flex_clean_config($cfg), array_flip($keys)), 'material' => flex_material_text($fs, $cfg),
        'netGrams' => $geo['netGrams'] ?? null, 'rollKg' => $geo['rollKg'] ?? null, 'gramsPerMeter' => $geo['gramsPerMeter'] ?? null];
}

function flex_spec_text(array $fs, array $fam, array $cfg, ?array $geom): string
{
    $parts = [];
    if (!empty($cfg['perKg'])) {
        // 2.22.0 · Produsul la kilogram: fără dimensiuni și gramaj (aceeași regulă ca în flex.js).
        $parts = ['la kilogram', flex_material_text($fs, $cfg)];
        if (!empty($cfg['printed'])) {
            $parts[] = 'imprimat' . (!empty($cfg['colors']) ? ' ' . $cfg['colors'] . ($cfg['colors'] === 1 ? ' culoare' : ' culori') : '');
        }
        if (!empty($geom['rollKg'])) {
            $parts[] = flex_fmt($geom['rollKg'], 2) . ' kg/rolă';
        }
        return implode(' · ', $parts);
    }
    if ($fam['geometry'] === 'film') {
        $parts[] = FLEX_STRUCTURE_NAMES[$cfg['structure'] ?? 'flat'] . ' ' . flex_dim($cfg['widthMm']) . (($cfg['structure'] ?? '') === 'tube' && !empty($cfg['sideGussetMm']) ? '+(2x' . flex_dim($cfg['sideGussetMm']) . ')' : '') . ' mm';
    } else {
        // Notația uzuală: pliurile în paranteze, ex. 320+(2x100)x600 mm; pliul de fund: 300x450+(60) mm.
        $parts[] = flex_dim($cfg['widthMm']) . (!empty($cfg['sideGussetMm']) ? '+(2x' . flex_dim($cfg['sideGussetMm']) . ')' : '') . 'x'
            . flex_dim($cfg['lengthMm']) . (!empty($cfg['bottomGussetMm']) ? '+(' . flex_dim($cfg['bottomGussetMm']) . ')' : '') . ' mm';
    }
    $parts[] = flex_thickness_text((float)$cfg['thicknessUm']);
    $parts[] = flex_material_text($fs, $cfg);
    if (!empty($cfg['printed'])) {
        $parts[] = 'imprimat' . (!empty($cfg['colors']) ? ' ' . $cfg['colors'] . ($cfg['colors'] === 1 ? ' culoare' : ' culori') : '');
    }
    if ($geom && $geom['pieces']) {
        $parts[] = flex_fmt($geom['netGrams'], 3) . ' g/buc';
    }
    if (!empty($cfg['piecesPerSet'])) {
        $parts[] = flex_fmt($cfg['piecesPerSet']) . ' buc/set';
    }
    if (!empty($cfg['piecesPerRoll'])) {
        $parts[] = flex_fmt($cfg['piecesPerRoll']) . ' buc/rolă';
    }
    if ($fam['geometry'] === 'film' && !empty($geom['rollKg'])) {
        $parts[] = flex_fmt($geom['rollKg'], 2) . ' kg/rolă';
    }
    return implode(' · ', $parts);
}

const FLEX_CONFIG_KEYS = ['familyId', 'materials', 'thicknessUm', 'widthMm', 'lengthMm', 'sideGussetMm', 'bottomGussetMm', 'flapMm', 'cutWidthMm', 'cutDepthMm',
    'cutShapePct', 'extraGrams', 'structure', 'rollLengthM', 'rollKg', 'piecesPerSet', 'piecesPerRoll', 'printed', 'colors', 'recipeId', 'perKg', 'priceFromId'];

/** Configurația curată (doar câmpurile geometriei), pentru reperele configurate la ofertare. */
function flex_clean_config(array $cfg): array
{
    $out = [];
    foreach (FLEX_CONFIG_KEYS as $k) {
        // 2.22.0: perKg și priceFromId doar când sunt folosite (configurațiile de dinainte își păstrează forma și cheia).
        if (($k === 'perKg' || $k === 'priceFromId') && empty($cfg[$k])) {
            continue;
        }
        $out[$k] = $cfg[$k] ?? null;
    }
    return $out;
}

// Rețete: amestecuri de materii prime cu nume, definite în Ambalaje flexibile (copia lui flex.js).

function flex_recipe(?array $fs, ?string $id): ?array
{
    if (!$id) {
        return null;
    }
    foreach ($fs['recipes'] ?? [] as $r) {
        if ($r['id'] === $id) {
            return $r;
        }
    }
    return null;
}

/** Configurația cu materiile prime ale rețetei (rețeta este sursa: dacă se modifică, reperul o urmează). */
function flex_apply_recipe(array $fs, array $cfg): array
{
    if (empty($cfg['recipeId'])) {
        return $cfg;
    }
    $r = flex_recipe($fs, $cfg['recipeId']);
    if (!$r) {
        throw new RuntimeException('Rețeta reperului nu mai există în Ambalaje flexibile.');
    }
    $cfg['materials'] = $r['materials'];
    return $cfg;
}

/** Produsul din catalog pe altă rețetă: aceleași dimensiuni, traseu, minime și adaosuri, alt amestec. */
function flex_recipe_product(array $fs, array $p, string $recipeId, string $id): array
{
    if (!empty($p['flex']['priceFromId'])) {
        throw new RuntimeException('Reperul își ia prețul din produsul la kilogram: rețeta se alege la produsul la kilogram.');
    }
    $r = flex_recipe($fs, $recipeId);
    if (!$r || ($r['active'] ?? true) === false) {
        throw new RuntimeException('Rețeta aleasă nu mai este activă.');
    }
    if ((!empty($r['families']) && !in_array($p['flex']['familyId'] ?? null, $r['families'], true)) || !in_array('film', recipe_sections($r), true)) {
        throw new RuntimeException('Rețeta „' . $r['name'] . '” nu se folosește la această familie.');
    }
    $p['id'] = $id;
    $p['flex']['materials'] = $r['materials'];
    $p['flex']['recipeId'] = $r['id'];
    return $p;
}

/** Pseudo-produs pentru un reper configurat la ofertare (aceleași reguli ca produsele din catalog). */
function flex_configured_product(array $cfg, string $name, string $id): array
{
    return ['id' => $id, 'name' => $name, 'family' => FLEX_FAMILY, 'unit' => 'kg', 'neck' => '', 'grams' => null, 'volumeMl' => null, 'model' => null, 'formula' => '',
        'active' => true, 'reviewed' => true, 'markup' => [], 'flexCategoryId' => $cfg['familyId'], 'flex' => array_replace(flex_clean_config($cfg), ['madeToOrder' => true])];
}

/** Încadrarea după cantitate pentru clienții producători (aceeași regulă ca în flex.js). */
function flex_tier_segment(array $s, array $p, string $segment, mixed $quantity): string
{
    if (!in_array($segment, FLEX_SEGMENTS_TIERED, true)) {
        return $segment;
    }
    $famId = $p['flex']['familyId'] ?? null;
    $rules = array_values(array_filter($s['segmentTiers'] ?? [], fn($r) => $r['active'] && $r['family'] === $p['family'] && $r['unit'] === $p['unit']
        && (empty($r['flexFamilyId']) || $r['flexFamilyId'] === $famId)));
    $rule = null;
    foreach ($rules as $r) {
        if (!empty($r['flexFamilyId'])) {
            $rule = $r;
            break;
        }
    }
    $rule ??= $rules[0] ?? null;
    if (!$rule) {
        return $segment;
    }
    return $quantity >= $rule['large'] ? 'large' : ($quantity >= $rule['medium'] ? 'medium' : 'small');
}

/**
 * 2.22.0 · Produsul la kilogram din care reperul își ia prețul pe kg (aceeași regulă ca flexPriceBase în flex.js):
 * aceeași familie flexibilă, același tip de imprimare, fără lanț. Null = reperul își calculează prețul.
 */
function flex_price_base(array $s, array $p): ?array
{
    $id = $p['flex']['priceFromId'] ?? null;
    if (!$id) {
        return null;
    }
    $b = $p['__priceBase'] ?? null;
    if (!$b) {
        foreach ($s['products'] ?? [] as $x) {
            if ($x['id'] === $id) {
                $b = $x;
                break;
            }
        }
    }
    if (!$b) {
        throw new RuntimeException('Produsul la kilogram din care reperul își ia prețul nu mai există.');
    }
    if (!$b['active']) {
        throw new RuntimeException('Produsul la kilogram „' . $b['name'] . '” este inactiv.');
    }
    if ($b['family'] !== FLEX_FAMILY || empty($b['flex'])) {
        throw new RuntimeException('Prețul pe kg se ia doar de la un produs flexibil.');
    }
    if (!empty($b['flex']['priceFromId'])) {
        throw new RuntimeException('Produsul „' . $b['name'] . '” își ia și el prețul din alt produs: alege produsul la kilogram de bază.');
    }
    if (empty($b['flex']['perKg'])) {
        throw new RuntimeException('Prețul pe kg se ia doar dintr-un produs „La kilogram”; „' . $b['name'] . '” este un reper cu dimensiuni.');
    }
    if (($b['flex']['familyId'] ?? null) !== ($p['flex']['familyId'] ?? null)) {
        throw new RuntimeException('Produsul la kilogram „' . $b['name'] . '” este din altă familie flexibilă.');
    }
    if (!empty($b['flex']['printed']) !== !empty($p['flex']['printed'])) {
        throw new RuntimeException(!empty($p['flex']['printed'])
            ? 'Reperul este imprimat, iar produsul la kilogram „' . $b['name'] . '” nu: alege un produs la kilogram imprimat.'
            : 'Produsul la kilogram „' . $b['name'] . '” este imprimat, iar reperul nu.');
    }
    return $b;
}

/** Configurația pentru gramaj și specificație: la reperul cu preț din produsul la kg, materia primă este a acestuia. */
function flex_effective_config(array $s, array $p): array
{
    $b = flex_price_base($s, $p);
    if (!$b) {
        return $p['flex'];
    }
    $cfg = $p['flex'];
    $cfg['materials'] = $b['flex']['materials'];
    $cfg['recipeId'] = $b['flex']['recipeId'] ?? null;
    return $cfg;
}

/** Ce află agentul despre un produs flexibil: gramaje, unități, minim, specificație (fără costuri). */
function flex_public(array $s, array $p): ?array
{
    $fs = flex_settings_for($s, $p);
    if (!$fs) {
        return null;
    }
    try {
        $fam = flex_require_family($fs, $p);
        $cfg = flex_effective_config($s, $p);
        $geo = flex_geometry($fs, $fam, $cfg);
        $min = flex_minimum($fam, $p);
        $base = flex_price_base($s, $p);
        $kgPer = [];
        foreach (flex_units($fam, $geo) as $u) {
            $kgPer[$u] = $geo['kgPer'][$u];
        }
        return ['perKg' => !empty($p['flex']['perKg']), 'priceFrom' => $base ? ['id' => $base['id'], 'name' => $base['name']] : null,
            'familyId' => $fam['id'], 'familyName' => $fam['name'], 'geometry' => $fam['geometry'], 'recipeId' => $p['flex']['recipeId'] ?? null, 'printed' => !empty($p['flex']['printed']),
            'madeToOrder' => ($p['flex']['madeToOrder'] ?? true) !== false, 'netGrams' => $geo['netGrams'], 'setGrams' => $geo['setGrams'] ?? null,
            'rollKg' => $geo['rollKg'] ?? null, 'piecesPerSet' => $p['flex']['piecesPerSet'] ?? null, 'piecesPerRoll' => $p['flex']['piecesPerRoll'] ?? null,
            'kgPer' => $kgPer, 'minimum' => $min, 'minimumText' => flex_minimum_text($geo, $min), 'spec' => flex_spec_text($fs, $fam, $cfg, $geo)];
    } catch (Throwable $e) {
        return ['error' => $e->getMessage()];
    }
}

/**
 * Identitatea unui reper configurat: aceleași dimensiuni, material (rețetă sau amestec), imprimare și familie
 * înseamnă același produs, indiferent de denumire sau de câmpurile pe care geometria nu le folosește.
 * Folosită ca să nu se dubleze reperele (la același client) și ca să se grupeze reperele ofertate (biblioteca).
 * Aceeași regulă în flex.js (flexIdentity).
 */
function flex_identity(?array $fam, array $cfg): string
{
    // Toate numerele ca float (0 și null sunt același lucru: câmp necompletat).
    $n = fn($v): float => is_numeric($v) && is_finite((float)$v) ? round((float)$v, 3) : 0.0;
    $c = flex_clean_config($cfg);
    $g = $fam['geometry'] ?? null;
    $printed = !empty($c['printed']);
    $out = [(string)$c['familyId'], $n($c['thicknessUm']), $n($c['widthMm']), $printed, $printed ? (int)($c['colors'] ?: 1) : 0, $c['recipeId'] ?: null,
        $c['recipeId'] ? null : array_map(fn($m) => [(string)($m['materialId'] ?? ''), $n($m['pct'] ?? 0)], $c['materials'] ?? [])];
    if ($g === 'film') {
        $s = $c['structure'] ?: 'flat';
        array_push($out, $s, $s === 'tube' ? $n($c['sideGussetMm']) : 0.0, $n($c['rollLengthM']), $n($c['rollKg']));
    } else {
        $cut = $n($c['cutWidthMm']) > 0 && $n($c['cutDepthMm']) > 0;
        array_push($out, $n($c['lengthMm']), $n($c['sideGussetMm']), $g === 'tshirt' ? 0.0 : $n($c['bottomGussetMm']), $g === 'tshirt' ? 0.0 : $n($c['flapMm']),
            $n($c['cutWidthMm']), $n($c['cutDepthMm']), $cut ? $n($c['cutShapePct'] ?? 1) : 1.0, $n($c['extraGrams']), $n($c['piecesPerSet']), $n($c['piecesPerRoll']));
    }
    // 2.22.0: doar când sunt folosite (reperele existente își păstrează identitatea).
    if (!empty($c['perKg'])) {
        $out[] = 'perKg';
    }
    if (!empty($c['priceFromId'])) {
        $out[] = 'from:' . $c['priceFromId'];
    }
    return substr(sha1(json_encode($out, JSON_UNESCAPED_UNICODE | JSON_PRESERVE_ZERO_FRACTION)), 0, 16);
}

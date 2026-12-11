<?php
declare(strict_types=1);
// Calculatorul pentru închideri (capace, mânere, pompițe, triggere).
// Aceleași formule există în interfață (src/app/engine/closures.js); cele două trebuie să rămână identice.

const CLOSURE_FAMILIES = ['closures', 'dosing'];
const DEFAULT_CLOSURE_FORMULA = '(material + productie + ambalare) * (1 + indirecte + profit)';

/** Setările calculatorului, dacă produsul este o închidere și calculatorul este pornit în ediție. */
function closure_settings_for(array $s, array $p): ?array
{
    $cs = $s['closureSettings'] ?? null;
    return is_array($cs) && ($cs['version'] ?? null) === 1 && in_array($p['family'], CLOSURE_FAMILIES, true) ? $cs : null;
}

function closure_material(array $cs, array $p): ?array
{
    foreach ($cs['materials'] ?? [] as $m) {
        if ($m['id'] === ($p['materialId'] ?? null)) {
            return $m;
        }
    }
    return null;
}

/** Produs cumpărat: € / 1.000 buc × curs. Valorile vechi în lei/buc rămân valabile dacă nu există preț în euro. */
function closure_purchase_cost(array $p, float $fx): float
{
    return ($p['acquisitionEur1000'] ?? null) !== null
        ? required_number($p['acquisitionEur1000'], 'prețul de achiziție (€/1.000 buc)') * $fx / 1000
        : required_number($p['acquisition'] ?? null, 'prețul de achiziție (€/1.000 buc)');
}

function closure_share(mixed $v, string $label): float
{
    if ((!is_int($v) && !is_float($v)) || !is_finite((float)$v) || $v < 0 || $v > 1) {
        throw new RuntimeException('Completează ' . $label . ' (0–100%).');
    }
    return (float)$v;
}

/**
 * Materie primă pentru injecție, pe bucată:
 * (gramaj + culee ÷ cavități × (1 − culee reintrodusă)) × preț amestec × curs × rebut,
 * unde amestecul = granule × (1 − masterbatch) + masterbatch × % masterbatch.
 */
function closure_material_cost(array $cs, array $p, float $fx, float $consumption, array $s = []): float
{
    // 2.16.0: cu rețetă (lista comună de materii prime), prețul amestecului vine din rețetă.
    $recipe = $p['recipeId'] ?? null;
    $m = $recipe ? null : closure_material($cs, $p);
    if (!$recipe && !$m) {
        throw new RuntimeException('Alege rețeta de materii prime.');
    }
    $grams = required_number($p['grams'] ?? null, 'gramajul', true);
    $runner = $p['runnerGrams'] ?? 0;
    $perPiece = $runner > 0
        ? $grams + required_number($runner, 'culeea') / required_number($p['cavities'] ?? null, 'cavitățile matriței', true) * (1 - closure_share($p['regrindPct'] ?? 0, 'culeea reintrodusă'))
        : $grams;
    if ($recipe) {
        return $perPiece / 1000 * recipe_eur_kg($s, $recipe) * $fx * $consumption;
    }
    $resin = required_number($m['eurKg'] ?? null, 'prețul ' . $m['name'] . ' (€/kg)', true);
    $mb = closure_share($p['masterbatchPct'] ?? 0, 'procentul de masterbatch');
    $blend = $mb > 0 ? $resin * (1 - $mb) + required_number($cs['masterbatchEurKg'] ?? null, 'prețul masterbatch-ului (€/kg)') * $mb : $resin;
    return $perPiece / 1000 * $blend * $fx * $consumption;
}

/**
 * Productivitate: cavități × 3600 ÷ ciclu × eficiență; operatorii, consumul și costul orar
 * vin de la mașină, dacă produsul nu are valori proprii.
 */
function closure_production(array $machines, array $p, array $s = []): array
{
    // 2.22.0 · Familia de mașini de injecție (aceeași regulă ca closureProduction în closures.js): operatorii,
    // consumul și costul orar sunt media familiei; productivitatea vine din matriță sau din media familiei.
    $g = !empty($p['machineGroupId'])
        ? machine_group_average($s, $p['machineGroupId'], fn($m) => machine_is_injection($m) || in_array($p['family'], $m['families'] ?? [], true), machine_unit_rate('buc'))
        : null;
    $m = $g ? ['operators' => $g['operators'], 'energyKw' => $g['energyKw'], 'hourlyCost' => $g['hourlyCost'], 'hourlyOutput' => $g['rate']]
        : ($machines[$p['machineId'] ?? ''] ?? null);
    $of = $g ? ' (familia „' . $g['name'] . '”)' : '';
    if (!$g && (!$m || !$m['active'])) {
        throw new RuntimeException('Alege mașina de injecție.');
    }
    $output = (($p['cavities'] ?? null) !== null || ($p['cycleSeconds'] ?? null) !== null)
        ? required_number($p['cavities'] ?? null, 'cavitățile matriței', true) * 3600 / required_number($p['cycleSeconds'] ?? null, 'ciclul în secunde', true)
        : required_number($p['hourlyOutput'] ?? $m['hourlyOutput'] ?? null, 'cavitățile și ciclul', true);
    $efficiency = $p['efficiency'] ?? 1;
    if ($efficiency != 1) {
        if (closure_share($efficiency, 'eficiența') <= 0) {
            throw new RuntimeException('Completează eficiența (0–100%).');
        }
        $output = $output * $efficiency;
    }
    return [
        'hourlyOutput' => $output,
        'operators' => required_number($p['operators'] ?? $m['operators'] ?? null, 'operatorii pe mașină' . $of),
        'energyKw' => required_number($p['energyKw'] ?? $m['energyKw'] ?? null, 'consumul mașinii (kW)' . $of),
        'hourlyCost' => required_number($p['machineHourlyCost'] ?? $m['hourlyCost'] ?? 0, 'costul orar al mașinii'),
    ];
}

/**
 * Costuri de injecție în plus față de salarii și energie, pe bucată: amortizarea mașinii,
 * amortizarea matriței, schimbarea matriței (împărțită la lot) și operațiile suplimentare.
 */
function closure_extra_costs(array $p, array $prod, float $elec, float $fx, float $teamHour): array
{
    $machine = $prod['hourlyCost'] > 0 ? $prod['hourlyCost'] / $prod['hourlyOutput'] : 0.0;
    $mold = ($p['moldCostEur'] ?? 0) > 0 ? $p['moldCostEur'] * $fx / required_number($p['moldLifePieces'] ?? null, 'durata de viață a matriței (buc)', true) : 0.0;
    $setup = ($p['setupHours'] ?? 0) > 0
        ? $p['setupHours'] * ($teamHour + $prod['energyKw'] * $elec + $prod['hourlyCost']) / required_number($p['lotPieces'] ?? null, 'lotul de producție (buc)', true)
        : 0.0;
    $extra = ($p['extraPer1000'] ?? 0) > 0 ? $p['extraPer1000'] / 1000 : 0.0;
    return ['machine' => $machine, 'mold' => $mold, 'setup' => $setup, 'extra' => $extra];
}

/** Cutie + sac, cu taxa pe ambalaj din Cheltuieli (lei/kg), și opțional paletul, împărțite la bucățile din cutie. */
function closure_packaging_cost(array $cs, array $p, array $c): float
{
    $units = required_number($p['boxUnits'] ?? null, 'bucățile în cutie', true);
    $tax = required_number($c['packagingTax'] ?? null, 'taxa de ambalare');
    $cost = (required_number($cs['boxPrice'] ?? null, 'prețul cutiei') + required_number($cs['boxGrams'] ?? null, 'greutatea cutiei') / 1000 * $tax
        + required_number($cs['sackPrice'] ?? null, 'prețul sacului') + required_number($cs['sackGrams'] ?? null, 'greutatea sacului') / 1000 * $tax) / $units;
    if (($cs['palletCost'] ?? 0) > 0) {
        $cost += $cs['palletCost'] / (required_number($cs['boxesPerPallet'] ?? null, 'cutiile pe palet', true) * $units);
    }
    return $cost;
}

/** Aceeași ambalare, pe componente, pentru coloanele din Produse (cutie, sac, taxe, palet). */
function closure_packaging_parts(array $cs, array $p, array $c): array
{
    $units = $p['boxUnits'];
    $tax = $c['packagingTax'];
    return ['Cutie carton' => $cs['boxPrice'] / $units, 'Sac' => $cs['sackPrice'] / $units,
        'Taxe ambalaje' => ($cs['boxGrams'] / 1000 * $tax + $cs['sackGrams'] / 1000 * $tax) / $units,
        'Palet' => ($cs['palletCost'] ?? 0) > 0 ? $cs['palletCost'] / ($cs['boxesPerPallet'] * $units) : 0];
}

function closure_packing(array $cs, array $p): array
{
    $units = $p['boxUnits'] ?? null;
    return ['mode' => null, 'label' => 'Cutie carton', 'units' => $units,
        'unitsPerPallet' => $units !== null && ($cs['boxesPerPallet'] ?? null) !== null ? $units * $cs['boxesPerPallet'] : null, 'truckUnits' => null];
}

/** Transport pe bucată: paleți pe transport × cutii pe palet × bucăți în cutie. */
function closure_freight(array $s, array $cs, array $p, array $c, string $delivery, float $distance, float $quantity): float
{
    $palletUnits = required_number($cs['boxesPerPallet'] ?? null, 'cutiile pe palet', true) * required_number($p['boxUnits'] ?? null, 'bucățile în cutie', true);
    if ($delivery === 'pallex') {
        return required_number($s['transportPolicy']['pallexPrice'] ?? null, 'prețul Pallex pe palet') * ceil($quantity / $palletUnits) / $quantity;
    }
    if ($delivery === 'truck') {
        return $distance * $c['truckKm'] * $c['truckReturn'] / (required_number($cs['palletsTruck'] ?? null, 'paleții în mașina noastră', true) * $palletUnits);
    }
    if ($delivery === 'tir') {
        return $distance * $c['tirKm'] / (required_number($cs['palletsTir'] ?? null, 'paleții în camion', true) * $palletUnits);
    }
    throw new RuntimeException('Transport invalid.');
}

// 2.16.0 · Filete: aceleași reguli ca în interfață (closures.js: standardKey, closureKind, closureStandardKey).
/** „PCO 1810 (28mm)” → „PCO1810”; „Oil 29/21” → „OIL29/21”. */
function closure_standard_key(?string $text): string
{
    $t = preg_replace('/\(\s*\d+(?:[.,]\d+)?\s*mm\s*\)/iu', '', (string)$text, 1);
    return mb_strtoupper(preg_replace('/\s+/u', '', $t));
}

function closure_kind(array $p): string
{
    return ($p['closureKind'] ?? null) ?: (($p['family'] ?? '') === 'dosing' ? 'dosing' : (preg_match('/^m[aâ]ner/iu', (string)($p['name'] ?? '')) ? 'handle' : 'cap'));
}

function closure_product_standard(array $p): string
{
    return closure_standard_key($p['standard'] ?? $p['neck'] ?? '');
}


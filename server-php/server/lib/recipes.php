<?php
declare(strict_types=1);
/**
 * 2.16.0 · Lista comună de materii prime și rețete (Ambalaje flexibile, Flacoane PE/PP, Injecție).
 * Aceleași reguli și aceeași ordine a operațiilor ca în interfață (src/app/engine/recipes.js).
 */

const RECIPE_SECTIONS = ['film', 'blow', 'injection'];

function recipe_by_id(array $s, ?string $id): ?array
{
    if (!$id) {
        return null;
    }
    foreach ($s['flexSettings']['recipes'] ?? [] as $r) {
        if (($r['id'] ?? null) === $id) {
            return $r;
        }
    }
    return null;
}

function recipe_sections(array $r): array
{
    return !empty($r['sections']) ? $r['sections'] : RECIPE_SECTIONS;
}

/** Prețul rețetei în €/kg: Σ procent × preț materie primă; procentele trebuie să însumeze 100%. */
function recipe_eur_kg(array $s, string $id): float
{
    $r = recipe_by_id($s, $id);
    if (!$r) {
        throw new RuntimeException('Rețeta de materii prime aleasă nu mai există.');
    }
    if (empty($r['materials'])) {
        throw new RuntimeException('Rețeta „' . $r['name'] . '” nu are materii prime.');
    }
    $defs = array_column($s['flexSettings']['materials'] ?? [], null, 'id');
    $total = 0;
    $price = 0;
    foreach ($r['materials'] as $m) {
        $def = $defs[$m['materialId'] ?? ''] ?? null;
        if (!$def) {
            throw new RuntimeException('Rețeta „' . $r['name'] . '” folosește o materie primă inexistentă.');
        }
        $w = flex_share($m['pct'] ?? null, 'procentul din ' . $def['name']);
        $total += $w;
        $price += $w * required_number($def['eurKg'] ?? null, 'prețul ' . $def['name'] . ' (€/kg)', true);
    }
    if (abs($total - 1) > 1e-6) {
        throw new RuntimeException('Procentele rețetei „' . $r['name'] . '” trebuie să însumeze 100%.');
    }
    return $price;
}

/** Rețeta unui flacon suflat: a produsului; altfel (fără preț propriu €/kg) rețeta implicită a familiei. */
function product_recipe_id(array $s, array $p): ?string
{
    $own = $p['recipeId'] ?? null;
    if ($own) {
        return $own;
    }
    return ($p['materialEurKg'] ?? null) === null ? (($s['categories'][$p['family']]['recipeId'] ?? null) ?: null) : null;
}

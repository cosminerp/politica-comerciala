<?php
declare(strict_types=1);
/**
 * Motorul comercial pe server — calculul prețurilor pentru o ediție.
 *
 * Regulile de calcul sunt identice cu 0.31.0 (aceeași ordine a operațiilor, aceleași rotunjiri,
 * aceleași mesaje). Diferența: ediția este indexată o singură dată (produse, preforme, furnizori,
 * județe, ambalare), iar costul preformelor și al capacelor se calculează o singură dată pe cerere.
 * Nu se acceptă niciodată un preț trimis de browser.
 */

require_once __DIR__ . '/closures.php';
require_once __DIR__ . '/flex.php';
require_once __DIR__ . '/machine_groups.php';
require_once __DIR__ . '/recipes.php';
require_once __DIR__ . '/purchase.php';

function required_number(mixed $v, string $label, bool $positive = false): float
{
    if ((!is_int($v) && !is_float($v)) || !is_finite((float)$v) || $v < 0 || ($positive && $v <= 0)) {
        throw new RuntimeException('Completează ' . $label . '.');
    }
    return (float)$v;
}

function money(float $v, int $digits = 2): float
{
    if (!is_finite($v) || $digits < 0 || $digits > 6) {
        throw new RuntimeException('Valoare monetară invalidă.');
    }
    $f = 10 ** $digits;
    return floor(($v + PHP_FLOAT_EPSILON) * $f + .5) / $f;
}

function standard_key(string $s): string
{
    return preg_replace('/\s+/u', '', mb_strtoupper($s));
}

function formula_inputs(array $category, array $product): array
{
    $all = [];
    foreach (array_merge($category['formulaInputs'] ?? [], $product['formulaInputs'] ?? []) as $x) {
        $all[$x['key']] = $x;
    }
    return array_values($all);
}

/** Evaluator pentru formule: variabile, numere, paranteze, + - * /. Opțional, defalcarea liniară pe componente. */
final class Formula
{
    private array $tokens;
    private int $i = 0;

    private function __construct(string $raw, private array $vars, private ?array $parts)
    {
        preg_match_all('/[a-z_]+|\d+(?:\.\d+)?|[()+*\/-]/', $raw, $m);
        $this->tokens = $m[0];
        if (implode('', $this->tokens) !== preg_replace('/\s/', '', $raw)) {
            throw new RuntimeException('Formula acceptă doar variabile, numere, paranteze și operații aritmetice.');
        }
    }

    public static function evaluate(string $formula, array $vars, ?array $parts = null): array
    {
        $raw = trim($formula);
        if (!$raw || strlen($raw) > 500) {
            throw new RuntimeException('Formula trebuie să aibă între 1 și 500 de caractere.');
        }
        $parser = new self($raw, $vars, $parts);
        $v = $parser->add();
        if ($parser->i !== count($parser->tokens) || !is_finite((float)$v['value']) || $v['value'] < 0) {
            throw new RuntimeException('Formula nu produce un cost valid.');
        }
        return $v;
    }

    private static function scale(array $a, float|int $f): array
    {
        return array_map(fn($v) => $v * $f, $a);
    }

    private static function plus(array $a, array $b, int $f = 1): array
    {
        foreach ($b as $k => $v) {
            $a[$k] = ($a[$k] ?? 0) + $v * $f;
        }
        return $a;
    }

    private function atom(): array
    {
        $t = $this->tokens[$this->i++] ?? null;
        if ($t === '(') {
            $v = $this->add();
            if (($this->tokens[$this->i++] ?? null) !== ')') {
                throw new RuntimeException('Paranteze incomplete.');
            }
            return $v;
        }
        if ($t === '-') {
            $v = $this->atom();
            return ['value' => -$v['value'], 'parts' => self::scale($v['parts'], -1)];
        }
        if ($t === '+') {
            return $this->atom();
        }
        if ($t !== null && ctype_digit($t[0])) {
            return ['value' => (float)$t, 'parts' => []];
        }
        if ($t !== null && array_key_exists($t, $this->vars)) {
            return ['value' => $this->vars[$t], 'parts' => $this->parts[$t] ?? []];
        }
        throw new RuntimeException('Variabilă necunoscută: ' . ($t ?? 'sfârșit de formulă') . '.');
    }

    private function mult(): array
    {
        $v = $this->atom();
        while (in_array($this->tokens[$this->i] ?? null, ['*', '/'], true)) {
            $op = $this->tokens[$this->i++];
            $b = $this->atom();
            if ($op === '/' && $b['value'] == 0) {
                throw new RuntimeException('Împărțire la zero.');
            }
            if ($this->parts !== null && (($v['parts'] && $b['parts']) || ($op === '/' && $b['parts']))) {
                throw new RuntimeException('Formula neliniară nu permite defalcarea exactă.');
            }
            $v = $op === '*'
                ? ['value' => $v['value'] * $b['value'], 'parts' => self::plus(self::scale($v['parts'], $b['value']), self::scale($b['parts'], $v['value']))]
                : ['value' => $v['value'] / $b['value'], 'parts' => self::scale($v['parts'], 1 / $b['value'])];
        }
        return $v;
    }

    private function add(): array
    {
        $v = $this->mult();
        while (in_array($this->tokens[$this->i] ?? null, ['+', '-'], true)) {
            $f = $this->tokens[$this->i++] === '+' ? 1 : -1;
            $b = $this->mult();
            $v = ['value' => $v['value'] + $f * $b['value'], 'parts' => self::plus($v['parts'], $b['parts'], $f)];
        }
        return $v;
    }
}

function formula_eval(string $formula, array $vars, ?array $parts = null): array
{
    return Formula::evaluate($formula, $vars, $parts);
}

function formula_value(string $formula, array $vars): float
{
    return (float)Formula::evaluate($formula, $vars)['value'];
}

function validate_formula(string $f, array $inputs = [], bool $jar = false): void
{
    $v = ['material' => 1, 'material_net' => .95, 'rebuturi' => .03, 'transport_intrare' => .02, 'productie' => .3, 'salarii' => .1, 'bonuri' => .02, 'energie' => .13,
        'indirecte_productie' => .05, 'ambalare' => .1, 'capac' => .2, 'indirecte' => .1, 'profit' => .1, 'rebut' => 1.03, 'achizitie' => 1, 'gramaj' => 30, 'curs' => 5];
    $seen = [];
    foreach ($inputs as $x) {
        if (isset($seen[$x['key']]) || !preg_match('/^extra_[a-z_]{1,40}$/', $x['key'])) {
            throw new RuntimeException('Variabile suplimentare invalide.');
        }
        $seen[$x['key']] = true;
        $v[$x['key']] = $x['value'] ?? 1;
    }
    formula_value($f, $v);
    if ($jar && (!preg_match('/\bcapac\b/', $f) || formula_value($f, array_replace($v, ['capac' => 2])) <= formula_value($f, array_replace($v, ['capac' => 1])))) {
        throw new RuntimeException('Capacul trebuie să contribuie pozitiv la prețul borcanului.');
    }
    foreach ([.1, 2, 10] as $factor) {
        $w = $v;
        foreach ($w as $k => &$n) {
            if (!in_array($k, ['profit', 'indirecte', 'rebut', 'curs', 'gramaj'])) {
                $n *= $factor;
            }
        }
        unset($n);
        formula_value($f, $w);
    }
}

function supplier_display_name(array $s): string
{
    $name = trim($s['name']);
    return preg_match('/^(?:k[öo]ksan)(?:\s*[·,–-]?\s*turcia)?$/iu', $name)
        || (($s['id'] ?? '') === 'turcia' && preg_match('/^(?:turcia|kioxan|chioxan|kloxan|kioxa)(?:\s*[·,–-]?\s*turcia)?$/iu', $name))
        ? 'Köksan · Turcia' : $s['name'];
}

function supplier_mode(?array $s): string
{
    return $s['freightMode'] ?? ((($s['id'] ?? '') === 'alpla' || mb_strtoupper(trim($s['name'] ?? '')) === 'ALPLA') ? 'included' : 'unknown');
}

function pack_mode(array $p, ?string $selected = null): string
{
    return $selected ?? $p['defaultPackaging'] ?? (($p['packaging'] ?? null) === 'tray' ? 'tray' : 'bag');
}

function inclusions(array $p, bool $retail): array
{
    $eligible = $retail && in_array($p['family'], ['pet', 'hdpe']);
    $cap = $p['family'] === 'jars' || ($eligible && ($p['retailCapIncluded'] ?? true));
    $handle = $eligible && ($p['retailHandleIncluded'] ?? (($p['retailHandle'] ?? 0) > 0));
    $text = $cap && $handle ? 'Capac și mâner incluse'
        : ($cap ? 'Capac inclus'
            : ($handle ? 'Mâner inclus · capac neinclus'
                : (in_array($p['family'], ['pet', 'hdpe']) ? 'Capac și accesorii neincluse' : '')));
    return compact('cap', 'handle', 'text');
}

final class Engine
{
    private array $products;
    private array $preforms;
    private array $suppliers;
    private array $counties;
    private array $localities;
    private array $machines;
    private array $caps;
    private ?array $packRows = null;
    private ?array $offerGroups = null;
    private array $preformCosts = [];
    private array $capCosts = [];
    private array $accessoryCosts = [];
    private array $familyConfig = [];

    public function __construct(public readonly array $s)
    {
        $this->products = id_index($s['products'] ?? []);
        $this->preforms = id_index($s['preforms'] ?? []);
        $this->suppliers = id_index($s['suppliers'] ?? []);
        $this->counties = id_index($s['counties'] ?? []);
        $this->localities = id_index($s['localities'] ?? []);
        $this->machines = id_index($s['machines'] ?? []);
        $this->caps = id_index($s['caps'] ?? []);
    }

    public function product(string $id): ?array
    {
        return $this->products[$id] ?? null;
    }

    public function preform(string $id): ?array
    {
        return $this->preforms[$id] ?? null;
    }

    public function county(string $id): ?array
    {
        return $this->counties[$id] ?? null;
    }

    public function locality(string $id): ?array
    {
        return $this->localities[$id] ?? null;
    }

    /** Configurarea comună suprascrisă de cheltuielile specifice familiei. */
    private function config(string $family): array
    {
        return $this->familyConfig[$family] ??= array_replace($this->s['config'], $this->s['expenseOverrides'][$family] ?? []);
    }

    public function netGrams(array $p): mixed
    {
        return in_array($p['family'], ['pet', 'jars'], true) ? ($this->preforms[$p['preformId'] ?? '']['grams'] ?? null) : ($p['grams'] ?? null);
    }

    public function inboundCost(array $p): float
    {
        if (($p['freightMode'] ?? 'unknown') === 'unknown') {
            throw new RuntimeException('Precizează dacă transportul până la Focșani este inclus sau separat.');
        }
        if ($p['freightMode'] === 'included') {
            return 0;
        }
        $pieces = required_number($p['unitsPerBox'] ?? null, 'bucățile pe ambalaj', true);
        if (floor($pieces) != $pieces) {
            throw new RuntimeException('Bucățile pe ambalaj trebuie să fie întregi.');
        }
        if (!empty($p['octabinSize'])) {
            $capacity = $p['octabinSize'] === 'small' ? 104 : 52;
            $count = $p['octabinsPerShipment'] ?? $capacity;
            if (!is_numeric($count) || floor($count) != $count || $count < 1 || $count > $capacity) {
                throw new RuntimeException('Cantitate de octabine invalidă.');
            }
            $units = $pieces * $count;
        } else {
            $boxes = required_number($p['boxesPerPallet'] ?? null, 'cutiile pe palet', true);
            $pallets = required_number($p['palletsPerShipment'] ?? null, 'paleții transportați', true);
            $levels = required_number($p['stackLevels'] ?? null, 'stivuirea', true);
            if (floor($boxes) != $boxes || floor($pallets) != $pallets || floor($levels) != $levels || $pallets > 26 * $levels) {
                throw new RuntimeException('Cantități de transport invalide.');
            }
            $units = $pieces * $boxes * $pallets;
        }
        return required_number($p['freight'] ?? null, 'transportul materiei prime')
            * (($p['freightCurrency'] ?? 'EUR') === 'EUR' ? required_number($this->s['config']['fx'], 'cursul EUR/RON', true) : 1) / $units;
    }

    public function capCost(string $id): float
    {
        if (!array_key_exists($id, $this->capCosts)) {
            try {
                $p = $this->caps[$id] ?? null;
                if (!$p) {
                    throw new RuntimeException('Selectează capacul borcanului.');
                }
                $this->capCosts[$id] = required_number($p['unitPrice'], 'prețul capacului') * ($p['currency'] === 'EUR' ? required_number($this->s['config']['fx'], 'cursul EUR/RON', true) : 1) + $this->inboundCost($p);
            } catch (RuntimeException $e) {
                $this->capCosts[$id] = $e;
            }
        }
        $v = $this->capCosts[$id];
        if ($v instanceof RuntimeException) {
            throw new RuntimeException($v->getMessage());
        }
        return $v;
    }

    /**
     * 2.16.0 · Costul unui reper din Injecție pus pe flacon / borcan: formula lui fără indirectele generale și fără profit
     * (aceeași regulă ca accessoryCost în pricing.js). Se calculează o singură dată pe cerere.
     */
    public function accessoryCost(string $id): float
    {
        if (!array_key_exists($id, $this->accessoryCosts)) {
            try {
                $p = $this->products[$id] ?? null;
                if (!$p || !in_array($p['family'], CLOSURE_FAMILIES, true)) {
                    throw new RuntimeException('Reperul ales din Injecție nu mai există.');
                }
                if (!$p['active']) {
                    throw new RuntimeException('Reperul „' . $p['name'] . '” din Injecție este inactiv.');
                }
                $r = $this->price($p, ['county' => '', 'segment' => 'distributor', 'delivery' => 'exw', 'quantity' => 1000], true);
                if (!$r['ok']) {
                    throw new RuntimeException('Costul reperului „' . $p['name'] . '” din Injecție: ' . $r['error']);
                }
                $this->accessoryCosts[$id] = formula_value($r['formula'], array_replace($r['variables'], ['indirecte' => 0, 'profit' => 0]));
            } catch (RuntimeException $e) {
                $this->accessoryCosts[$id] = $e;
            }
        }
        $v = $this->accessoryCosts[$id];
        if ($v instanceof RuntimeException) {
            throw new RuntimeException($v->getMessage());
        }
        return $v;
    }

    /** Închiderile din Injecție care se potrivesc pe filetul flaconului (capace, pompițe, triggere; fără mânere). */
    public function fittingClosures(array $p): array
    {
        $key = closure_standard_key($this->preforms[$p['preformId'] ?? '']['neck'] ?? $p['neck'] ?? '');
        if ($key === '') {
            return [];
        }
        return array_values(array_filter($this->products, fn($x) => $x['active'] && in_array($x['family'], CLOSURE_FAMILIES, true)
            && closure_kind($x) !== 'handle' && closure_product_standard($x) === $key));
    }

    /** Accesoriile PF ale flaconului (vezi retailAccessoryLinks în pricing.js). */
    public function retailAccessoryLinks(array $p, ?string $chosen): array
    {
        $s = $this->s;
        $rawNeck = $this->preforms[$p['preformId'] ?? '']['neck'] ?? $p['neck'];
        $neck = standard_key($rawNeck);
        $dia = in_array($neck, ['PCO1810', 'PCO1881', '28/410']) ? 28 : ($neck === 'BRC38' ? 38 : ($neck === 'BRC48' ? 48 : null));
        $capRow = $handleRow = null;
        $legacyCap = $p['retailCap'] ?? null;
        $legacyHandle = $p['retailHandle'] ?? null;
        if (isset($s['retailAccessories'])) {
            $legacyCap = $legacyHandle = null;
            foreach ($s['retailAccessories']['caps'] as $x) {
                if (standard_key($x['standard']) === $neck) {
                    $capRow = $x;
                    $legacyCap = $x['price'];
                    break;
                }
            }
            foreach ($s['retailAccessories']['handles'] as $x) {
                if ($x['diameter'] === $dia) {
                    $handleRow = $x;
                    $legacyHandle = $x['price'];
                    break;
                }
            }
        }
        if ($chosen) {
            $x = $this->products[$chosen] ?? null;
            if (!$x || !$x['active'] || !in_array($x['family'], CLOSURE_FAMILIES, true)) {
                throw new RuntimeException('Închiderea aleasă nu mai există în Injecție.');
            }
            if (closure_kind($x) === 'handle' || closure_product_standard($x) !== closure_standard_key($rawNeck)) {
                throw new RuntimeException('Închiderea „' . $x['name'] . '” nu se potrivește pe filetul flaconului.');
            }
        }
        return ['chosen' => (bool)$chosen, 'capId' => $chosen ?: (($capRow['productId'] ?? null) ?: null),
            'handleId' => ($handleRow['productId'] ?? null) ?: null, 'legacyCap' => $legacyCap, 'legacyHandle' => $legacyHandle];
    }

    private function offerShipping(array $p, array $o, ?array $supplier): array
    {
        $s = $this->s;
        $v = array_replace($p, $o, ['unitsPerBox' => $o['unitsPerBox'] ?? $p['unitsPerBox'], 'boxesPerPallet' => $o['boxesPerPallet'] ?? $p['boxesPerPallet']]);
        if ($o['inheritShipping']) {
            $v = array_replace($v, [
                'freightMode' => supplier_mode($supplier),
                'freight' => $supplier['freight'] ?? null,
                'freightCurrency' => $supplier['freightCurrency'] ?? 'EUR',
                'palletsPerShipment' => $supplier['palletsPerShipment'] ?? $p['palletsPerShipment'],
                'stackLevels' => $supplier['stackLevels'] ?? 2,
            ]);
        }
        if (($s['preformLogisticsVersion'] ?? null) === 1) {
            $default = $p['octabinSize'] ?? (preg_match('/\b105\s*(?:mm)?\b/i', $p['neck']) ? 'small' : 'large');
            $size = ($s['preformCatalogVersion'] ?? null) === 1 ? ($o['octabinSize'] ?? $default) : $default;
            $capacity = $size === 'small' ? 104 : 52;
            $v = array_replace($v, [
                'unitsPerBox' => ($s['preformCatalogVersion'] ?? null) === 1 ? ($o['unitsPerBox'] ?? null) : $p['unitsPerBox'],
                'octabinSize' => $size,
                'boxesPerPallet' => 1,
                'stackLevels' => $capacity / 26,
                'octabinsPerShipment' => $o['inheritShipping'] ? $capacity : ($o['octabinsPerShipment'] ?? $capacity),
            ]);
        } else {
            unset($v['octabinSize'], $v['octabinsPerShipment']);
        }
        return $v;
    }

    private static function norm(mixed $t): string
    {
        return preg_replace('/\s+/u', '', mb_strtolower(trim((string)$t)));
    }

    /** Ofertele furnizorilor grupate după filetul și culoarea preformei, în ordinea originală. */
    private function offersFor(array $p): array
    {
        if ($this->offerGroups === null) {
            $this->offerGroups = [];
            foreach ($this->s['preformOffers'] ?? [] as $o) {
                $original = $this->preforms[$o['preformId']] ?? null;
                if ($original) {
                    $this->offerGroups[self::norm($original['neck']) . "\x1f" . self::norm($original['color'])][] = $o;
                }
            }
        }
        return $this->offerGroups[self::norm($p['neck']) . "\x1f" . self::norm($p['color'])] ?? [];
    }

    public function preformCost(string $id): array
    {
        if (!array_key_exists($id, $this->preformCosts)) {
            try {
                $this->preformCosts[$id] = $this->computePreformCost($id);
            } catch (RuntimeException $e) {
                $this->preformCosts[$id] = $e;
            }
        }
        $v = $this->preformCosts[$id];
        if ($v instanceof RuntimeException) {
            throw new RuntimeException($v->getMessage());
        }
        return $v;
    }

    private function computePreformCost(string $id): array
    {
        $s = $this->s;
        $p = $this->preforms[$id] ?? null;
        if (!$p) {
            throw new RuntimeException('Selectează preforma.');
        }
        if (($s['schemaVersion'] ?? 1) !== 2) {
            $sup = $this->suppliers[$p['supplierId'] ?? ''] ?? null;
            $rate = required_number($p['eurKg'] ?? $sup['eurKg'] ?? null, 'prețul preformei în €/kg', true);
            $in = $this->inboundCost($p);
            return ['eur1000' => $p['grams'] * $rate, 'inboundUnit' => $in, 'netUnit' => $p['grams'] * $rate * $s['config']['fx'] / 1000 + $in, 'supplier' => $sup['name'] ?? ''];
        }
        $manual = ($p['supplierSelection'] ?? 'auto_max') === 'manual';
        if ($manual) {
            $preferred = $this->suppliers[$p['preferredSupplierId'] ?? ''] ?? null;
            if (!$preferred) {
                throw new RuntimeException('Alege din nou furnizorul preferat; furnizorul selectat nu mai există.');
            }
            if (($preferred['active'] ?? true) === false) {
                throw new RuntimeException('Furnizorul preferat ' . supplier_display_name($preferred) . ' este inactiv. Alege alt furnizor sau reactivează-l.');
            }
        }
        $candidates = [];
        $errors = [];
        foreach ($this->offersFor($p) as $o) {
            if ($manual && $o['supplierId'] !== $p['preferredSupplierId']) {
                continue;
            }
            $sup = $this->suppliers[$o['supplierId']] ?? null;
            $original = $this->preforms[$o['preformId']] ?? null;
            if (!$o['active'] || !$sup || ($sup['active'] ?? true) === false || !$original || $original['grams'] != $p['grams']) {
                continue;
            }
            try {
                $key = standard_key($original['neck']);
                $default = isset($o['priceMode']) ? $o['priceMode'] === 'supplier' : ($o['price'] ?? null) === null;
                $specific = array_key_exists($key, $sup['standardRates'] ?? []);
                $value = $default ? ($specific ? $sup['standardRates'][$key] : ($sup['eurKg'] ?? null)) : $o['price'];
                if ($value === null) {
                    throw new RuntimeException('Completează tariful acestei preforme sau tariful preluat de la furnizor.');
                }
                $value = required_number($value, 'prețul furnizorului', true);
                $basis = $default ? ($specific ? ($sup['standardRateBasis'][$key] ?? 'kg') : 'kg') : $o['basis'];
                $currency = $default ? 'EUR' : $o['currency'];
                $raw = $value * ($basis === 'kg' ? $p['grams'] : 1);
                $fx = required_number($s['config']['fx'], 'cursul EUR/RON', true);
                $eur = $currency === 'EUR' ? $raw : $raw / $fx;
                $in = $this->inboundCost($this->offerShipping($original, $o, $sup));
                $candidates[] = ['eur1000' => $eur, 'inboundUnit' => $in, 'netUnit' => $eur * $fx / 1000 + $in, 'supplier' => supplier_display_name($sup), 'offerId' => $o['id']];
            } catch (Throwable $e) {
                $errors[] = supplier_display_name($sup) . ': ' . $e->getMessage();
            }
        }
        if ($errors) {
            throw new RuntimeException('Completează oferta furnizorului: ' . implode('; ', $errors));
        }
        if (!$candidates) {
            throw new RuntimeException($manual ? 'Furnizorul preferat nu mai oferă această preformă. Alege alt furnizor sau reactivează asocierea.' : 'Completează cel puțin un preț de furnizor pentru această preformă.');
        }
        usort($candidates, fn($a, $b) => ($b['netUnit'] <=> $a['netUnit']) ?: strcmp($a['offerId'], $b['offerId']));
        return $candidates[0];
    }

    private function productionSettings(array $p, float $q): array
    {
        $s = $this->s;
        if (($s['manualProductionVersion'] ?? null) !== 1 && ($p['productionMode'] ?? null) !== 'fixed'
            && ((($p['productionMode'] ?? null) === 'auto') || in_array($p['family'], $s['productionRouting'] ?? []))) {
            $rules = array_values(array_filter($s['productionRules'] ?? [], fn($r) => $r['active'] && $r['family'] === $p['family'] && $r['unit'] === $p['unit']
                && (($r['minVolumeMl'] == 0 && $r['maxVolumeMl'] === null) || ($p['volumeMl'] !== null && $p['volumeMl'] >= $r['minVolumeMl'] && ($r['maxVolumeMl'] === null || $p['volumeMl'] < $r['maxVolumeMl'])))
                && $q >= $r['minQuantity'] && ($r['maxQuantity'] === null || $q < $r['maxQuantity'])));
            usort($rules, fn($a, $b) => $b['priority'] <=> $a['priority']);
            if (!$rules || (isset($rules[1]) && $rules[0]['priority'] === $rules[1]['priority'])) {
                throw new RuntimeException('Reguli de fabricație lipsă sau suprapuse.');
            }
            $r = $rules[0];
            $m = $this->machines[$r['machineId']] ?? null;
            if (!$m || !$m['active'] || !in_array($p['family'], $m['families'])) {
                throw new RuntimeException('Utilaj indisponibil.');
            }
            if (!empty($m['outputUnit']) && $m['outputUnit'] !== $p['unit'] && ($r['hourlyOutput'] ?? null) === null) {
                throw new RuntimeException('Completează productivitatea regulii în ' . $p['unit'] . '/oră.');
            }
            return ['hourlyOutput' => $r['hourlyOutput'] ?? $m['hourlyOutput'], 'operators' => $m['operators'], 'energyKw' => $m['energyKw'],
                // 2.23.0: amortizarea + întreținerea utilajului (lei/oră), dacă e completată.
                'hourlyCost' => $m['hourlyCost'] ?? 0,
                'production' => ['machineId' => $m['id'], 'machineName' => $m['name'], 'ruleId' => $r['id'], 'ruleName' => $r['name'], 'quantity' => $q, 'hourlyOutput' => $r['hourlyOutput'] ?? $m['hourlyOutput']]];
        }
        $cat = $s['categories'][$p['family']];
        if (($s['schemaVersion'] ?? 1) !== 2) {
            return ['hourlyOutput' => $p['hourlyOutput'] ?? $cat['hourlyOutput'], 'operators' => $p['operators'] ?? $cat['operators'], 'energyKw' => $p['energyKw'] ?? $cat['energyKw']];
        }
        // 2.22.0 · Familia de utilaje: media utilajelor active ale familiei, compatibile cu familia produsului.
        if (!empty($p['machineGroupId'])) {
            $g = machine_group_average($s, $p['machineGroupId'], fn($m) => in_array($p['family'], $m['families'] ?? [], true), machine_unit_rate($p['unit']));
            return [
                'hourlyOutput' => $p['hourlyOutput'] ?? required_number($g['rate'], 'productivitatea (' . $p['unit'] . '/oră) la utilajele familiei „' . $g['name'] . '” sau productivitatea proprie a produsului', true),
                'operators' => $p['operators'] ?? required_number($g['operators'], 'operatorii la utilajele familiei „' . $g['name'] . '”'),
                'energyKw' => $p['energyKw'] ?? required_number($g['energyKw'], 'consumul (kW) la utilajele familiei „' . $g['name'] . '”'),
                'hourlyCost' => $g['hourlyCost'] ?? 0,
            ];
        }
        $m = $this->machines[$p['machineId'] ?? ''] ?? null;
        if (!$m || !$m['active']) {
            throw new RuntimeException('Alege un utilaj activ în Produse.');
        }
        if (!in_array($p['family'], $m['families'])) {
            throw new RuntimeException('Utilaj incompatibil cu familia produsului.');
        }
        if (!empty($m['outputUnit']) && $m['outputUnit'] !== $p['unit'] && ($p['hourlyOutput'] ?? null) === null) {
            throw new RuntimeException('Completează productivitatea proprie produsului în ' . $p['unit'] . '/oră.');
        }
        return ['hourlyOutput' => $p['hourlyOutput'] ?? $m['hourlyOutput'], 'operators' => $p['operators'] ?? $m['operators'], 'energyKw' => $p['energyKw'] ?? $m['energyKw'],
            'hourlyCost' => $m['hourlyCost'] ?? 0];
    }

    /** Primul rând din catalogul de ambalare cu aceeași familie și exact același volum (comparație strictă). */
    public function packRow(array $p): ?array
    {
        if ($this->packRows === null) {
            $this->packRows = [];
            foreach ($this->s['packagingCatalog']['rows'] ?? [] as $r) {
                $key = $r['family'] . "\x1f" . get_debug_type($r['volumeMl']) . ':' . var_export($r['volumeMl'], true);
                $this->packRows[$key] ??= $r;
            }
        }
        return $this->packRows[$p['family'] . "\x1f" . get_debug_type($p['volumeMl']) . ':' . var_export($p['volumeMl'], true)] ?? null;
    }

    public function usesPack(array $p): bool
    {
        return isset($this->s['packagingCatalog']) && $p['unit'] === 'buc' && in_array($p['family'], ['pet', 'jars', 'hdpe']);
    }

    public function packSpec(array $p, ?string $selected = null): ?array
    {
        if (!$this->usesPack($p)) {
            return null;
        }
        $s = $this->s;
        $mode = pack_mode($p, $selected);
        $labels = ['bag' => 'Sac / husă', 'tray' => 'Tăviță standard', 'mini' => 'Tăviță mini'];
        if (!isset($labels[$mode])) {
            throw new RuntimeException('Ambalare invalidă.');
        }
        $r = $this->packRow($p);
        $c = $this->config($p['family']);
        $label = ($s['packagingCatalog']['referenceVersion'] ?? null) === 1
            ? $labels[$mode] . (['bag' => '', 'tray' => ' · 800 × 1.200mm', 'mini' => ' · 400 × 800mm'][$mode])
            : ['bag' => 'Sac / husă', 'tray' => 'Tăviță carton normală', 'mini' => 'Tăviță carton mini'][$mode];
        return ['mode' => $mode, 'label' => $label, 'units' => $r[$mode] ?? null, 'unitsPerPallet' => $r['palletUnits'][$mode] ?? $p['unitsPerPallet'] ?? $c['unitsPallet'], 'truckUnits' => $r['truckUnits'][$mode] ?? $p['truckUnits']];
    }

    public function pallexCapacity(array $p, string $mode): mixed
    {
        $s = $this->s;
        $r = $this->packRow($p);
        if ($r && $mode !== 'bag') {
            $standard = $r['pallexPacks']['tray'] ?? null;
            if ($standard === null) {
                foreach ($s['transportPolicy']['pallexBands'] ?? [] as $b) {
                    if ($b['maxVolumeMl'] === null || $r['volumeMl'] <= $b['maxVolumeMl']) {
                        $standard = $b['trays'];
                        break;
                    }
                }
            }
            $count = $r['pallexPacks'][$mode] ?? ($standard === null ? null : $standard * ($mode === 'mini' ? 3 : 1));
            return $count !== null && $r[$mode] !== null ? $count * $r[$mode] : null;
        }
        return $r['pallexBagUnits'] ?? $r['palletUnits'][$mode] ?? $p['unitsPerPallet'] ?? $s['expenseOverrides'][$p['family']]['unitsPallet'] ?? $s['config']['unitsPallet'];
    }

    private function packingCost(array $p, array $c, array $ctx): array
    {
        $s = $this->s;
        $spec = $this->packSpec($p, $ctx['packaging'] ?? null);
        $row = $this->packRow($p);
        $mode = $spec['mode'];
        $enriched = ($s['packagingCatalog']['referenceVersion'] ?? null) === 1;
        $c['miniTrayPrice'] = $c['miniTrayPrice'] ?? ($enriched ? ($c['trayPrice'] ?? 0) * 210 / 700 : null);
        $c['shrinkPriceKg'] = $c['shrinkPriceKg'] ?? ($enriched ? $c['bagPriceKg'] : null);
        $units = required_number($spec['units'], 'bucățile în ambalaj', true);
        $tax = required_number($c['packagingTax'], 'taxa de ambalare');
        $weight = 0;
        $parts = [];
        if ($mode === 'bag') {
            $kg = required_number($row['bagGrams'] ?? $c['bagGrams'], 'gramajul husei') / 1000;
            $parts['Sac / husă'] = $kg * required_number($c['bagPriceKg'], 'prețul husei') / $units;
            $weight = $kg / $units;
        } else {
            $mini = $mode === 'mini';
            $kg = required_number($mini ? ($row['miniTrayGrams'] ?? $c['miniTrayGrams'] ?? null) : ($row['trayGrams'] ?? $c['trayGrams']), 'gramajul tăviței') / 1000;
            $parts[$mini ? 'Tăviță mini' : 'Tăviță standard'] = required_number($mini ? $c['miniTrayPrice'] : $c['trayPrice'], 'prețul tăviței') / $units;
            $weight = $kg / $units;
            $pallex = isset($s['transportPolicy']) && $ctx['delivery'] === 'pallex';
            $override = $pallex ? $this->pallexCapacity($p, $mode) : null;
            $pallet = required_number($override ?? $spec['unitsPerPallet'], 'bucățile pe palet', true);
            if ($pallet < $units) {
                throw new RuntimeException('Bucățile pe palet nu pot fi mai puține decât pe tăviță.');
            }
            $q = $ctx['quantity'] ?? 1000;
            $allocation = $pallex ? $q / ceil($q / $pallet) : $pallet;
            $stretch = required_number($c['stretchGrams'], 'stretchul pe palet') / 1000;
            $pkg = required_number($c['palletKg'], 'greutatea paletului');
            $parts['Stretch'] = $stretch * required_number($c['stretchPriceKg'], 'prețul stretchului') / $allocation;
            $parts['Palet'] = required_number($c['palletPrice'], 'prețul paletului') / $allocation;
            $weight += ($stretch + $pkg) / $allocation;
            if ($mini) {
                $shrink = required_number(($s['petCatalogVersion'] ?? null) === 1 ? $s['config']['shrinkGrams'] : ($row['shrinkGrams'] ?? $c['shrinkGrams'] ?? null), 'folia termocontractibilă') / 1000;
                $parts['Folie termocontractibilă'] = $shrink * required_number($c['shrinkPriceKg'], 'prețul foliei termo') / $units;
                $weight += $shrink / $units;
            } elseif (empty($s['packagingCatalog']['standardTrayNoSleeve']) && !empty($row['traySleeveGrams'])) {
                $sleeve = required_number($row['traySleeveGrams'], 'husa tăviței standard') / 1000;
                $parts['Husă tăviță standard'] = $sleeve * required_number($c['bagPriceKg'], 'prețul husei') / $units;
                $weight += $sleeve / $units;
            }
        }
        $parts['Taxe ambalaje'] = $weight * $tax;
        return ['total' => array_sum($parts), 'parts' => $parts];
    }

    /** Categoria folosită la preț: clienții producători se reîncadrează după cantitate, dacă familia are praguri. */
    public function effectiveSegment(array $p, array $ctx): string
    {
        return flex_tier_segment($this->s, $p, $ctx['segment'], $ctx['quantity'] ?? 1000);
    }

    public function markup(array $p, array $ctx): float
    {
        $s = $this->s;
        $cat = $s['categories'][$p['family']];
        $county = $this->counties[$ctx['county']] ?? null;
        if (!$county) {
            throw new RuntimeException('Selectează județul.');
        }
        $ctx['segment'] = $this->effectiveSegment($p, $ctx);
        $fam = flex_settings_for($s, $p) ? flex_family($s['flexSettings'], $p['flex']['familyId'] ?? null) : null;
        $q = $ctx['quantity'] ?? 1000;
        $rules = array_values(array_filter($s['quantityPolicies'] ?? [], fn($r) => $r['active'] && $r['family'] === $p['family'] && $r['unit'] === $p['unit']
            && (empty($r['countyId']) || $r['countyId'] === $ctx['county']) && $q >= $r['minQuantity'] && ($r['maxQuantity'] === null || $q < $r['maxQuantity']) && isset($r['rates'][$ctx['segment']])));
        $specific = array_values(array_filter($rules, fn($r) => ($r['countyId'] ?? null) === $ctx['county']));
        $selected = $specific ?: $rules;
        if (count($selected) > 1 && !(!empty($p['markupOverridesQuantity']) && isset($p['markup'][$ctx['segment']]))) {
            throw new RuntimeException('Adaosuri pe cantitate suprapuse.');
        }
        $rate = ($ctx['clientRates'][$p['family']] ?? null)
            ?? (!empty($p['markupOverridesQuantity']) ? ($p['markup'][$ctx['segment']] ?? null) : null)
            ?? $selected[0]['rates'][$ctx['segment']]
            ?? $p['markup'][$ctx['segment']]
            ?? ($fam['rates'][$ctx['segment']] ?? null)
            ?? $s['policyOverrides'][$ctx['county'] . ':' . $p['family']][$ctx['segment']]
            ?? ($cat['rateSource'] === 'county' ? $county['rates'][$ctx['segment']] : $cat['rates'][$ctx['segment']]);
        $rate = required_number($rate, 'adaosul pentru această categorie comercială');
        return $cat['rateMode'] === 'compound' ? required_number($cat['distributionFactor'], 'factorul de distribuție', true) * (1 + $rate) - 1 : $rate;
    }

    /**
     * 2.27.0 · Culoarea are prețul produsului de bază (aceeași regulă ca variants.js): baza, inactivă dacă oricare
     * dintre ele este inactivă. Produsele fără culoare rămân neschimbate.
     */
    public function priceSource(array $p): array
    {
        if (empty($p['colorOf'])) {
            return $p;
        }
        $b = $this->products[$p['colorOf']] ?? null;
        if (!$b) {
            throw new RuntimeException('Produsul de bază al culorii „' . $p['name'] . '” nu mai există.');
        }
        if (!empty($b['colorOf'])) {
            throw new RuntimeException('Produsul de bază al culorii „' . $p['name'] . '” este tot o culoare.');
        }
        return $b['active'] && $p['active'] ? $b : array_replace($b, ['active' => false]);
    }

    public function price(array $p, array $ctx, bool $factory = false): array
    {
        if (!empty($p['colorOf'])) {
            try {
                $p = $this->priceSource($p);
            } catch (Throwable $e) {
                return ['ok' => false, 'error' => $e->getMessage(), 'net' => 0, 'gross' => 0, 'display' => 0];
            }
        }
        // 2.22.0 · Reperul cu prețul pe kg din produsul la kilogram (aceeași regulă ca în pricing.js): prețul pe kg este
        // al produsului la kg (aceeași politică), iar unitățile (rolă, bucată, set) vin din gramajul reperului.
        if ($p['family'] === FLEX_FAMILY && !empty($p['flex']['priceFromId']) && flex_settings_for($this->s, $p)) {
            return $this->priceFromKgBase($p, $ctx, $factory);
        }
        $s = $this->s;
        $empty = ['ok' => false, 'net' => 0, 'gross' => 0, 'display' => 0, 'material' => 0, 'processing' => 0, 'packaging' => 0, 'overhead' => 0, 'base' => 0, 'freight' => 0,
            'accessories' => 0, 'capCost' => 0, 'markup' => 0, 'formula' => '', 'preformEur1000' => null, 'inboundUnit' => 0, 'reviewed' => $p['reviewed']];
        try {
            if (!$p['active']) {
                throw new RuntimeException('Produs inactiv.');
            }
            $q = $ctx['quantity'] ?? 1000;
            if (!is_numeric($q) || !is_finite((float)$q) || $q <= 0 || $q > 1e9 || ($p['unit'] !== 'kg' && floor($q) != $q)) {
                throw new RuntimeException('Cantitate invalidă.');
            }
            $c = $this->config($p['family']);
            $cat = $s['categories'][$p['family']];
            $model = $p['model'] ?? $cat['model'];
            $cs = closure_settings_for($s, $p);
            $fl = flex_settings_for($s, $p);
            $fam = $fl ? flex_require_family($fl, $p) : null;
            $geo = $fl ? flex_geometry($fl, $fam, flex_effective_config($s, $p)) : null;
            $stages = null;
            if ($fl && $model !== 'purchase') {
                $model = 'flex';
            }
            if ($fl) {
                $empty['flex'] = ['netGrams' => $geo['netGrams'], 'grossGrams' => $geo['grossGrams'], 'setGrams' => $geo['setGrams'] ?? null, 'rollKg' => $geo['rollKg'] ?? null,
                    'kgPer' => $geo['kgPer'], 'density' => $geo['density']];
            }
            $empty['packing'] = $cs ? closure_packing($cs, $p)
                : ($fl ? ['mode' => null, 'label' => null, 'units' => null, 'unitsPerPallet' => null, 'truckUnits' => null] : $this->packSpec($p, $ctx['packaging'] ?? null));
            required_number($c['fx'], 'cursul EUR/RON', true);
            if (!$factory) {
                required_number($c['vat'], 'TVA');
                if ($c['vat'] > 1) {
                    throw new RuntimeException('TVA invalid.');
                }
            }
            if (!is_int($c['rounding']) || $c['rounding'] < 2 || $c['rounding'] > 6) {
                throw new RuntimeException('Alege între 2 și 6 zecimale.');
            }
            $consumption = $model === 'purchase' || $fl ? 1 : 1 + required_number($c['scrapPer1000'], 'rebuturile la 1.000 bucăți') / 1000;
            $material = $processing = $packaging = $inbound = $salary = $meal = $energy = 0;
            $extras = null;
            $amort = 0.0;
            $eur = null;
            $pc = null;
            if ($model === 'purchase') {
                // Produs cumpărat (inclusiv un flexibil cumpărat): costul vine din oferta de achiziție activă.
                $pc = purchase_unit_cost($s, $p, (float)$c['fx'], $this->netGrams($p));
                $material = $pc ? $pc['cost'] : ($cs ? closure_purchase_cost($p, (float)$c['fx']) : required_number($p['acquisition'], 'prețul de achiziție'));
                if ($pc) {
                    $empty['purchase'] = ['offerId' => $pc['offer']['id'], 'unitCost' => $pc['cost'], 'inbound' => $pc['inbound']];
                }
            } elseif ($fl) {
                $fc = flex_cost($this->machines, $fl, $fam, $p, $geo, $c, $q, $s);
                $consumption = $fc['consumption'];
                $material = $fc['material'];
                $salary = $fc['salary'];
                $meal = $fc['meal'];
                $energy = $fc['energy'];
                $processing = $fc['processing'];
                $packaging = $fc['packaging'];
                $empty['packagingDetails'] = $fc['packagingParts'];
                $stages = $fc['stages'];
                // 2.19.0: pașii traseului (intern, pentru Verificare și fișa de calcul; agenții nu îi primesc).
                $empty['flexStages'] = $stages;
            } else {
                if ($model === 'pet') {
                    $f = $this->preformCost($p['preformId'] ?? '');
                    $material = $f['netUnit'] * $consumption;
                    $eur = $f['eur1000'];
                    $inbound = $f['inboundUnit'] * $consumption;
                    $empty['supplier'] = $f['supplier'];
                } elseif ($cs) {
                    $material = closure_material_cost($cs, $p, (float)$c['fx'], $consumption, $s);
                } else {
                    // 2.16.0: materia primă din rețetă (lista comună), altfel prețul €/kg vechi al produsului / familiei.
                    $rid = product_recipe_id($s, $p);
                    $kg = $p['unit'] === 'kg' ? 1 : required_number($p['grams'], 'gramajul', true) / 1000;
                    $material = $kg * ($rid ? recipe_eur_kg($s, $rid) : required_number($p['materialEurKg'] ?? $cat['materialEurKg'], 'rețeta de materii prime', true)) * $c['fx'] * $consumption;
                }
                $settings = $cs ? closure_production($this->machines, $p, $s) : $this->productionSettings($p, $q);
                if (isset($settings['production'])) {
                    $empty['production'] = $settings['production'];
                }
                $output = required_number($settings['hourlyOutput'], 'productivitatea netă pe oră', true);
                $workers = required_number($settings['operators'], 'operatorii alocați');
                $kw = required_number($settings['energyKw'], 'consumul utilajului');
                $sal = required_number($c['salary'], 'salariul lunar');
                $days = required_number($c['days'], 'zilele de lucru', true);
                $hours = required_number($c['hours'], 'orele de lucru', true);
                $bon = required_number($c['meal'], 'bonurile de masă');
                $elec = required_number($c['electricity'], 'tariful energiei');
                $salary = $sal / $days / $hours * $workers / $output;
                $meal = $bon / $hours * $workers / $output;
                $energy = $kw * $elec / $output;
                $processing = (($sal / $days + $bon) / $hours * $workers + $kw * $elec) / $output;
                // 2.23.0: amortizarea + întreținerea utilajului (PET, borcane, PE / PP), doar dacă e completată.
                if (!$cs && ($settings['hourlyCost'] ?? 0) > 0) {
                    $amort = required_number($settings['hourlyCost'], 'amortizarea utilajului') / $output;
                    $processing += $amort;
                }
                if ($cs) {
                    $extras = closure_extra_costs($p, $settings, $elec, (float)$c['fx'], ($sal / $days + $bon) / $hours * $workers);
                    $processing = $processing + $extras['machine'] + $extras['mold'] + $extras['setup'] + $extras['extra'];
                    $packaging = closure_packaging_cost($cs, $p, $c);
                    $empty['packagingDetails'] = closure_packaging_parts($cs, $p, $c);
                } elseif ($this->usesPack($p)) {
                    $r = $this->packingCost($p, $c, $ctx);
                    $packaging = $r['total'];
                    $empty['packagingDetails'] = $r['parts'];
                } elseif (($s['schemaVersion'] ?? 1) === 2 && isset($p['packagingFlags'])) {
                    $flags = $p['packagingFlags'];
                    if (($p['packaging'] ?? null) === 'manual') {
                        $packaging = required_number($p['packagingCost'], 'costul ambalării');
                    } else {
                        if ($flags['bag']) {
                            $packaging += required_number($c['bagGrams'], 'gramajul sacului') / 1000 * (required_number($c['bagPriceKg'], 'prețul husei') + required_number($c['packagingTax'], 'taxa ambalaj')) / required_number($p['packUnits'] ?? null, 'bucățile în sac', true);
                        }
                        if ($flags['tray']) {
                            $packaging += (required_number($c['trayPrice'], 'prețul tăviței') + required_number($c['trayGrams'], 'gramajul tăviței') / 1000 * required_number($c['packagingTax'], 'taxa ambalaj')) / required_number($p['trayUnits'] ?? null, 'bucățile pe tăviță', true);
                        }
                    }
                    $units = $flags['stretch'] || $flags['pallet'] ? required_number($p['unitsPerPallet'] ?? $c['unitsPallet'], 'bucățile pe palet', true) : 1;
                    if ($flags['stretch']) {
                        $packaging += required_number($c['stretchGrams'], 'stretchul') / 1000 * (required_number($c['stretchPriceKg'], 'prețul stretch') + required_number($c['packagingTax'], 'taxa ambalaj')) / $units;
                    }
                    if ($flags['pallet']) {
                        $packaging += (required_number($c['palletPrice'], 'prețul paletului') + required_number($c['palletKg'], 'greutatea paletului') * required_number($c['packagingTax'], 'taxa ambalaj')) / $units;
                    }
                } else {
                    if (($p['packaging'] ?? null) === 'manual') {
                        $packaging = required_number($p['packagingCost'], 'ambalarea');
                    } else {
                        $units = required_number($p['packUnits'] ?? null, 'bucățile în ambalaj', true);
                        $packaging = ($p['packaging'] ?? null) === 'bag'
                            ? ($c['bagGrams'] / 1000 * ($c['bagPriceKg'] + $c['packagingTax'])) / $units
                            : ($c['trayPrice'] + $c['trayGrams'] / 1000 * $c['packagingTax']) / $units;
                    }
                    $packaging += $c['stretchGrams'] / 1000 * ($c['stretchPriceKg'] + $c['packagingTax']) / required_number($c['unitsPallet'], 'unități pe palet', true);
                    if ($p['includePallet']) {
                        $packaging += ($c['palletPrice'] + $c['palletKg'] * $c['packagingTax']) / $c['unitsPallet'];
                    }
                }
            }
            $overhead = $model === 'purchase' ? 0 : ($processing + $packaging) * required_number($c['productionOverhead'], 'indirectele de producție');
            $formula = $fl ? ($p['formula'] ?: DEFAULT_FLEX_FORMULA)
                : ($p['formula'] ?: ($cs && $model !== 'purchase' ? (($cs['formula'] ?? '') ?: DEFAULT_CLOSURE_FORMULA) : $cat['formula']));
            // 2.16.0: capacul borcanului poate fi un reper din Injecție (capProductId) sau un capac cumpărat (capId).
            $cap = $p['family'] === 'jars' ? (!empty($p['capProductId']) ? $this->accessoryCost($p['capProductId']) : $this->capCost($p['capId'] ?? '')) : 0;
            if ($p['family'] === 'jars' && !preg_match('/\bcapac\b/', $formula)) {
                throw new RuntimeException('Formula borcanelor trebuie să includă capacul.');
            }
            $materialNet = $model === 'purchase' ? $material : ($material - $inbound) / $consumption;
            $reject = $material - $materialNet - $inbound;
            preg_match_all('/[a-z_]+/', $formula, $m);
            $used = $m[0];
            $vars = ['material' => $material, 'material_net' => $materialNet, 'rebuturi' => $reject, 'transport_intrare' => $inbound, 'productie' => $processing + $overhead,
                'salarii' => $salary, 'bonuri' => $meal, 'energie' => $energy, 'indirecte_productie' => $overhead, 'ambalare' => $packaging, 'capac' => $cap,
                'indirecte' => in_array('indirecte', $used) ? required_number($c['indirect'], 'indirectele generale') : 0,
                'profit' => in_array('profit', $used) ? required_number($c['profit'], 'profitul în bază') : 0,
                'rebut' => $consumption, 'achizitie' => $pc ? $pc['cost'] : ($p['acquisition'] ?? 0), 'gramaj' => $this->netGrams($p) ?? 0, 'curs' => $c['fx']];
            $extra = formula_inputs($cat, $p);
            foreach ($extra as $x) {
                $vars[$x['key']] = in_array($x['key'], $used) ? required_number($x['value'], $x['label']) : 0;
            }
            $base = formula_value($formula, $vars);
            if ($p['family'] === 'jars' && formula_value($formula, array_replace($vars, ['capac' => $cap + max(1, $cap)])) <= $base) {
                throw new RuntimeException('Capacul nu contribuie pozitiv la preț.');
            }
            $freight = $accessories = 0;
            if (!$factory) {
                $county = $this->counties[$ctx['county']] ?? null;
                if (!$county) {
                    throw new RuntimeException('Selectează județul.');
                }
                $local = !empty($ctx['locality']) ? ($this->localities[$ctx['locality']] ?? null) : null;
                if (!empty($ctx['locality']) && (!$local || $local['countyId'] !== $ctx['county'])) {
                    throw new RuntimeException('Localitatea nu aparține județului.');
                }
                $distance = $local['distance'] ?? $county['distance'];
                $delivery = $ctx['delivery'];
                $mode = pack_mode($p, $ctx['packaging'] ?? null);
                $row = $this->packRow($p);
                if ($delivery !== 'exw' && $cs) {
                    $freight = closure_freight($s, $cs, $p, $c, $delivery, (float)$distance, (float)$q);
                } elseif ($delivery !== 'exw' && $fl) {
                    $freight = flex_freight($s, $fl, $fam, $p, (float)$q, !empty($ctx['fullPallet']));
                } elseif ($delivery !== 'exw' && isset($s['transportPolicy'])) {
                    if ($delivery === 'pallex') {
                        $capacity = required_number($this->pallexCapacity($p, $mode), 'capacitatea pe palet în Cheltuieli → Transport · cantități', true);
                        $freight = $s['transportPolicy']['pallexPrice'] * ceil($q / $capacity) / $q;
                    } else {
                        $truck = $row['truckUnits'][$mode] ?? $p['truckUnits'];
                        $capacity = $delivery === 'tir' ? ($row['tirUnits'][$mode] ?? ($truck === null ? null : floor($truck * $c['tirCapacityFactor']))) : $truck;
                        $freight = $distance * ($delivery === 'tir' ? $c['tirKm'] : $c['truckKm'] * $c['truckReturn']) / required_number($capacity, ($delivery === 'tir' ? 'capacitatea TIR-ului' : 'capacitatea camionului') . ' în Cheltuieli → Transport · cantități', true);
                    }
                } elseif ($delivery !== 'exw') {
                    $capacity = required_number($empty['packing']['truckUnits'] ?? $p['truckUnits'], 'cantitatea pe camion', true);
                    if ($delivery === 'truck') {
                        $freight = $distance * $c['truckKm'] * $c['truckReturn'] / $capacity;
                    }
                    if ($delivery === 'tir') {
                        $freight = $distance * $c['tirKm'] / ($capacity * $c['tirCapacityFactor']);
                    }
                    if ($delivery === 'pallex') {
                        $freight = $c['pallexRate'] * $distance / 30 / required_number($empty['packing']['unitsPerPallet'] ?? $c['unitsPallet'], 'unități pe palet', true);
                    }
                }
                if ($ctx['segment'] === 'retail' && in_array($p['family'], ['pet', 'hdpe'])) {
                    $inc = inclusions($p, true);
                    $links = $this->retailAccessoryLinks($p, ($ctx['accessory'] ?? null) ?: null);
                    // 2.16.0: închiderea aleasă în ofertă se include întotdeauna (înlocuiește capacul implicit).
                    if ($inc['cap'] || $links['chosen']) {
                        $accessories += $links['capId'] ? $this->accessoryCost($links['capId']) : required_number($links['legacyCap'], 'costul capacului PF');
                        $empty['accessory'] = $links['capId'];
                    }
                    if ($inc['handle']) {
                        $accessories += $links['handleId'] ? $this->accessoryCost($links['handleId']) : required_number($links['legacyHandle'], 'costul mânerului PF');
                    }
                }
            }
            $empty['segment'] = $factory ? $ctx['segment'] : $this->effectiveSegment($p, $ctx);
            $markup = $factory ? 0 : $this->markup($p, $ctx);
            $raw = required_number($base * (1 + $markup) + $freight + $accessories, 'prețul final');
            $net = money($raw, $c['rounding']);
            $gross = $factory ? $net : money($net * (1 + $c['vat']));
            $breakdownNote = '';
            try {
                $materials = ['Materie primă' => $materialNet, 'Rebuturi material' => $reject, 'Transport materie primă' => $inbound];
                $production = $stages !== null ? flex_stage_labels($stages) + ['Indirecte de producție' => $overhead]
                    : ['Salarii' => $salary, 'Bonuri de masă' => $meal, 'Energie electrică' => $energy]
                    + ($extras ? ['Amortizare mașină' => $extras['machine'], 'Amortizare matriță' => $extras['mold'], 'Schimbare matriță' => $extras['setup'], 'Operații suplimentare' => $extras['extra']]
                        : ($amort > 0 ? ['Amortizare mașină' => $amort] : []))
                    + ['Indirecte de producție' => $overhead];
                $parts = ['material' => $materials, 'material_net' => ['Materie primă' => $materialNet], 'rebuturi' => ['Rebuturi material' => $reject], 'transport_intrare' => ['Transport materie primă' => $inbound],
                    'productie' => $production, 'salarii' => ['Salarii' => $salary], 'bonuri' => ['Bonuri de masă' => $meal], 'energie' => ['Energie electrică' => $energy],
                    'indirecte_productie' => ['Indirecte de producție' => $overhead], 'ambalare' => $empty['packagingDetails'] ?? ['Ambalare' => $packaging], 'capac' => ['Capac borcan' => $cap],
                    'achizitie' => ['Achiziție produs' => $pc ? $pc['cost'] : ($p['acquisition'] ?? 0)]];
                foreach ($extra as $x) {
                    $parts[$x['key']] = [$x['label'] => $vars[$x['key']]];
                }
                $r = formula_eval($formula, array_replace($vars, ['indirecte' => 0, 'profit' => 0]), $parts);
                $breakdown = $r['parts'];
                $represented = array_sum($breakdown);
                if (abs($r['value'] - $represented) > 1e-10) {
                    $breakdown['Alte valori din formulă'] = $r['value'] - $represented;
                }
                $withIndirect = formula_value($formula, array_replace($vars, ['profit' => 0]));
                $breakdown['Indirecte generale'] = $withIndirect - $r['value'];
                $breakdown['Profit în formula de bază'] = $base - $withIndirect;
            } catch (Throwable $e) {
                $breakdown = ['Formula de bază' => $base];
                $breakdownNote = 'Formula personalizată nu permite separarea exactă a componentelor.';
            }
            $breakdown['Adaos comercial'] = $base * $markup;
            $breakdown['Transport livrare'] = $freight;
            $breakdown['Accesorii incluse'] = $accessories;
            $breakdown['Rotunjire'] = $net - $raw;
            return array_replace($empty, ['ok' => true, 'rawNet' => $raw, 'net' => $net, 'gross' => $gross, 'breakdown' => $breakdown, 'breakdownNote' => $breakdownNote, 'variables' => $vars,
                'display' => $ctx['segment'] === 'retail' ? $gross : $net, 'material' => $material, 'processing' => $processing, 'packaging' => $packaging, 'overhead' => $overhead, 'base' => $base,
                'freight' => $freight, 'accessories' => $accessories, 'capCost' => $cap, 'markup' => $markup, 'formula' => $formula, 'preformEur1000' => $eur, 'inboundUnit' => $inbound]);
        } catch (Throwable $e) {
            return array_replace($empty, ['error' => $e->getMessage()]);
        }
    }

    public static function unitFactor(array $p, string $unit): float
    {
        if (in_array($p['family'], ['pet', 'jars']) && ($p['unit'] !== 'buc' || $unit !== 'buc')) {
            throw new RuntimeException('PET-urile și borcanele PET se vând doar la bucată.');
        }
        if (in_array($p['family'], CLOSURE_FAMILIES, true) && ($p['unit'] !== 'buc' || $unit !== 'buc')) {
            throw new RuntimeException('Capacele, mânerele și pompițele se vând doar la bucată.');
        }
        if ($unit === $p['unit']) {
            return 1;
        }
        $s = $p['unitSpecs'] ?? null;
        if (!$s || !$s['verified']) {
            throw new RuntimeException('Administratorul trebuie să valideze conversiile.');
        }
        $pieces = ['buc' => 1, 'kg' => ($s['pieceGrams'] ?? 0) > 0 ? 1000 / $s['pieceGrams'] : null, 'rolă' => $s['piecesPerRoll'], 'set' => $s['piecesPerSet']];
        $from = $pieces[$p['unit']] ?? null;
        $to = $pieces[$unit] ?? null;
        if (!$from || !$to || $from <= 0 || $to <= 0) {
            throw new RuntimeException('Lipsește conversia verificată.');
        }
        return $to / $from;
    }

    public static function baseQuantity(array $p, mixed $q, string $unit): array
    {
        if (!is_numeric($q) || !is_finite((float)$q) || $q <= 0 || $q > 1e9 || ($unit !== 'kg' && floor($q) != $q)) {
            throw new RuntimeException('Cantitate invalidă.');
        }
        $factor = self::unitFactor($p, $unit);
        $raw = $q * $factor;
        $rounded = floor($raw + .5);
        if ($raw > 1e9) {
            throw new RuntimeException('Cantitate prea mare după conversie.');
        }
        if ($p['unit'] !== 'kg' && abs($raw - $rounded) > 1e-7) {
            throw new RuntimeException('Alege un multiplu întreg al unității de bază.');
        }
        return ['factor' => $factor, 'quantity' => $p['unit'] === 'kg' ? $raw : $rounded];
    }

    /** 2.22.0 · Prețul reperului din produsul la kilogram (vezi price()). */
    private function priceFromKgBase(array $p, array $ctx, bool $factory): array
    {
        $fail = fn(string $msg) => ['ok' => false, 'net' => 0, 'gross' => 0, 'display' => 0, 'material' => 0, 'processing' => 0, 'packaging' => 0, 'overhead' => 0,
            'base' => 0, 'freight' => 0, 'accessories' => 0, 'capCost' => 0, 'markup' => 0, 'formula' => '', 'preformEur1000' => null, 'inboundUnit' => 0,
            'reviewed' => $p['reviewed'], 'error' => $msg];
        try {
            if (!$p['active']) {
                throw new RuntimeException('Produs inactiv.');
            }
            $base = flex_price_base($this->s, $p);
            $fs = $this->s['flexSettings'];
            $geo = flex_geometry($fs, flex_require_family($fs, $p), flex_effective_config($this->s, $p));
        } catch (Throwable $e) {
            return $fail($e instanceof RuntimeException ? $e->getMessage() : 'Calcul indisponibil.');
        }
        $r = $this->price($base, $ctx, $factory);
        $r['reviewed'] = $p['reviewed'];
        $r['priceFrom'] = ['id' => $base['id'], 'name' => $base['name']];
        $r['flex'] = ['netGrams' => $geo['netGrams'], 'grossGrams' => $geo['grossGrams'], 'setGrams' => $geo['setGrams'] ?? null, 'rollKg' => $geo['rollKg'] ?? null,
            'kgPer' => $geo['kgPer'], 'density' => $geo['density']];
        return $r;
    }

    /** Conversia unității: la flexibile din geometrie (kg pe unitate), la celelalte din conversiile verificate. */
    public function unitFactorFor(array $p, string $unit): float
    {
        $p = $this->priceSource($p);
        $fl = flex_settings_for($this->s, $p);
        if (!$fl) {
            return self::unitFactor($p, $unit);
        }
        $fam = flex_require_family($fl, $p);
        $geo = flex_geometry($fl, $fam, flex_effective_config($this->s, $p));
        if ($p['unit'] !== 'kg') {
            throw new RuntimeException('Produsele flexibile se calculează pe kilogram.');
        }
        if (!in_array($unit, flex_units($fam, $geo), true)) {
            throw new RuntimeException('Unitate indisponibilă pentru acest produs: ' . $unit . '.');
        }
        return (float)$geo['kgPer'][$unit];
    }

    public function baseQuantityFor(array $p, mixed $q, string $unit): array
    {
        if (!flex_settings_for($this->s, $p)) {
            return self::baseQuantity($p, $q, $unit);
        }
        if (!is_numeric($q) || !is_finite((float)$q) || $q <= 0 || $q > 1e9 || ($unit !== 'kg' && floor($q) != $q)) {
            throw new RuntimeException('Cantitate invalidă.');
        }
        $factor = $this->unitFactorFor($p, $unit);
        $raw = $q * $factor;
        if ($raw > 1e9) {
            throw new RuntimeException('Cantitate prea mare după conversie.');
        }
        return ['factor' => $factor, 'quantity' => $raw];
    }

    public function priceForUnit(array $p, array $ctx, string $unit): array
    {
        try {
            $conv = $this->baseQuantityFor($p, $ctx['quantity'] ?? 1000, $unit);
            $r = $this->price($p, array_replace($ctx, ['quantity' => $conv['quantity']]));
            if (!$r['ok'] || $conv['factor'] == 1) {
                return $r;
            }
            $factor = $conv['factor'];
            $raw = $r['rawNet'] * $factor;
            $net = money($raw, $this->s['config']['rounding']);
            $gross = money($net * (1 + $this->s['config']['vat']));
            foreach (['material', 'processing', 'packaging', 'overhead', 'base', 'freight', 'accessories', 'capCost', 'inboundUnit'] as $k) {
                $r[$k] *= $factor;
            }
            foreach (['breakdown', 'packagingDetails'] as $k) {
                if (isset($r[$k])) {
                    $r[$k] = array_map(fn($v) => $v * $factor, $r[$k]);
                }
            }
            $r['breakdown']['Rotunjire'] = $net - $raw;
            return array_replace($r, ['rawNet' => $raw, 'net' => $net, 'gross' => $gross, 'display' => $ctx['segment'] === 'retail' ? $gross : $net]);
        } catch (Throwable $e) {
            return ['ok' => false, 'error' => $e->getMessage()];
        }
    }

    /** Ce vede un agent despre un produs: fără costuri interne, doar prețul de vânzare. */
    public function selling(array $p, array $ctx, ?string $unit = null): array
    {
        $unit ??= $p['unit'];
        $r = $this->priceForUnit($p, $ctx, $unit);
        $options = [];
        foreach (['buc', 'kg', 'rolă', 'set'] as $u) {
            try {
                $this->unitFactorFor($p, $u);
                $options[] = $u;
            } catch (Throwable) {
            }
        }
        $v = array_intersect_key($p, array_flip(['id', 'name', 'family', 'neck', 'volumeMl', 'reviewed', 'petGroupId', 'petUsual', 'flexCategoryId', 'closureKind', 'standard', 'neckMm', 'subcategoryId']));
        $v = array_replace($v, [
            'priceDecimals' => $this->s['config']['rounding'],
            'grams' => $this->netGrams($p),
            'unit' => $unit,
            'baseUnit' => $p['unit'],
            'unitOptions' => $options,
            'packUnits' => $r['packing']['units'] ?? $p['packUnits'] ?? null,
            'packaging' => $r['packing']['mode'] ?? null,
            'packagingLabel' => $r['packing']['label'] ?? null,
            'packagingOptions' => $this->usesPack($p) ? [['value' => 'bag', 'label' => 'Sac / husă'], ['value' => 'tray', 'label' => 'Tăviță standard'], ['value' => 'mini', 'label' => 'Tăviță mini']] : [],
            'price' => $r['ok']
                ? array_intersect_key($r, array_flip(['ok', 'net', 'gross', 'display']))
                : ['ok' => false, 'error' => preg_match('/convers|Cantitat|multiplu/', $r['error']) ? $r['error'] : 'Preț indisponibil. Contactează administratorul.'],
        ]);
        if (!in_array($p['family'], ['pet', 'jars', 'closures', 'dosing']) && isset($p['unitSpecs']) && empty($p['flex'])) {
            $v['unitSpecs'] = $p['unitSpecs'];
        }
        if (!empty($p['colorOf'])) {
            $v['colorOf'] = $p['colorOf'];
            $v['color'] = $p['color'] ?? null;
        }
        if (flex_settings_for($this->s, $p)) {
            try {
                $v['flex'] = flex_public($this->s, $this->priceSource($p));
            } catch (Throwable) {
                $v['flex'] = flex_public($this->s, $p);
            }
            $v['grams'] = $r['flex']['netGrams'] ?? null;
        }
        // 2.16.0: la persoane fizice, flaconul se ofertează cu capacul implicit sau cu altă închidere potrivită (pompiță etc.).
        if (($ctx['segment'] ?? '') === 'retail' && in_array($p['family'], ['pet', 'hdpe'], true)) {
            $fit = $this->fittingClosures($p);
            if ($fit) {
                $v['accessory'] = $r['accessory'] ?? null;
                $v['accessoryOptions'] = array_map(fn($x) => ['value' => $x['id'], 'label' => $x['name']], $fit);
            }
        }
        return $v;
    }
}

// Funcții păstrate pentru restul serverului (aceleași nume ca în 0.31.0).
function base_quantity(array $p, mixed $q, string $unit): array
{
    return Engine::baseQuantity($p, $q, $unit);
}

function net_grams(Engine $e, array $p): mixed
{
    return $e->netGrams($p);
}

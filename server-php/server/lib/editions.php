<?php
declare(strict_types=1);
/**
 * Edițiile politicii comerciale: denumirea reviziilor, detectarea modificărilor de cost,
 * salvarea (cu ciornă nouă la modificări de cost), verificarea pentru activare.
 */

function next_revision_name(array $editions, ?DateTimeImmutable $date = null): string
{
    $tz = new DateTimeZone('Europe/Bucharest');
    $date = ($date ?? new DateTimeImmutable('now', $tz))->setTimezone($tz);
    if ((int)$date->format('d') > 20) {
        $date = $date->modify('first day of next month');
    }
    $months = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
    $prefix = 'Politică comercială · ' . $months[(int)$date->format('n') - 1] . ' ' . $date->format('Y') . ' · revizia ';
    $n = 0;
    foreach ($editions as $e) {
        if (preg_match('/^' . preg_quote($prefix, '/') . '(\d+)/iu', $e['name'], $m)) {
            $n = max($n, (int)$m[1]);
        }
    }
    return $prefix . ($n + 1);
}

const REVISION_IGNORED = ['name', 'note', 'source', 'sourceRow', 'sourceFile', 'warnings', 'origins', 'code', 'serialNumber', 'manufacturer', 'year', 'location', 'section', 'capabilities', 'capacityNote'];

function revision_omit(mixed $o, array $keys): array
{
    return array_diff_key((array)$o, array_flip($keys));
}

function revision_clean(mixed $o): array
{
    return revision_omit($o, REVISION_IGNORED);
}

function revision_list(array $rows): array
{
    $r = array_map('revision_clean', array_values($rows));
    usort($r, fn($a, $b) => strcmp((string)($a['id'] ?? ''), (string)($b['id'] ?? '')));
    return $r;
}

/** Ordinea cheilor și forma numerelor din JSON nu sunt modificări comerciale. */
function revision_same(mixed $a, mixed $b): bool
{
    if (is_array($a) && is_array($b)) {
        if (count($a) !== count($b)) {
            return false;
        }
        foreach ($a as $k => $v) {
            if (!array_key_exists($k, $b) || !revision_same($v, $b[$k])) {
                return false;
            }
        }
        return true;
    }
    if (is_numeric($a) && is_numeric($b) && !is_bool($a) && !is_bool($b)) {
        return (float)$a === (float)$b;
    }
    return $a === $b;
}

/** Tot ce influențează prețul unei variante; folosit pentru a anula bifa „Verificat” la schimbări de cost. */
final class CostInputs
{
    private array $preforms;
    private array $caps;
    private array $machines;
    private array $shared = [];
    private array $offersByPreform = [];
    private array $purchaseByProduct = [];

    public function __construct(private array $s)
    {
        $this->preforms = id_index($s['preforms']);
        $this->caps = id_index($s['caps']);
        $this->machines = id_index($s['machines'] ?? []);
        foreach ($s['preformOffers'] ?? [] as $o) {
            $this->offersByPreform[$o['preformId']][] = $o;
        }
        foreach ($s['purchaseOffers'] ?? [] as $o) {
            $this->purchaseByProduct[$o['productId'] ?? ''][] = $o;
        }
    }

    private function sharedFor(string $family, string $model): array
    {
        $key = $family . "\x1f" . $model;
        if (isset($this->shared[$key])) {
            return $this->shared[$key];
        }
        $s = $this->s;
        $config = array_replace($s['config'], $s['expenseOverrides'][$family] ?? []);
        if ($model === 'purchase') {
            $config = array_intersect_key($config, array_flip(['fx', 'fxUsd', 'vat', 'rounding', 'indirect', 'profit', 'truckKm', 'truckReturn', 'tirKm', 'tirCapacityFactor', 'pallexRate', 'unitsPallet']));
        }
        return $this->shared[$key] = [
            'config' => $config,
            'category' => $s['categories'][$family],
            'counties' => revision_list($s['counties']),
            'localities' => revision_list($s['localities'] ?? []),
            'transport' => $s['transportPolicy'] ?? null,
            'quantityPolicies' => revision_list(array_filter($s['quantityPolicies'] ?? [], fn($q) => $q['family'] === $family)),
            'policyOverrides' => $s['policyOverrides'],
        ];
    }

    private function groupOf(?string $id): ?array
    {
        if (!$id) {
            return null;
        }
        $g = machine_group($this->s, $id);
        $ids = array_flip($g['machineIds'] ?? []);
        return ['group' => $g, 'machines' => revision_list(array_values(array_filter($this->s['machines'] ?? [], fn($m) => isset($ids[$m['id']]))))];
    }

    private function priceFromOf(array $p): ?array
    {
        $id = $p['flex']['priceFromId'] ?? null;
        if (!$id || $id === $p['id']) {
            return null;
        }
        foreach ($this->s['products'] as $b) {
            if ($b['id'] === $id) {
                return empty($b['flex']['priceFromId']) ? $this->of($b) : null;
            }
        }
        return null;
    }

    public function of(array $p): array
    {
        $s = $this->s;
        $pf = $this->preforms[$p['preformId'] ?? ''] ?? null;
        $std = standard_key($pf['neck'] ?? $p['neck']);
        // Ofertele se caută după preformId exact, ca în versiunea originală (inclusiv preformId null).
        $preformId = $p['preformId'] ?? null;
        $offers = $preformId === null ? [] : ($this->offersByPreform[$preformId] ?? []);
        $ids = array_column($offers, 'supplierId');
        $ids[] = $pf['supplierId'] ?? null;
        $suppliers = [];
        foreach ($s['suppliers'] as $x) {
            if (in_array($x['id'], $ids, true)) {
                $rates = array_filter($x['standardRates'] ?? [], fn($k) => standard_key((string)$k) === $std, ARRAY_FILTER_USE_KEY);
                $suppliers[] = array_replace(revision_clean($x), [
                    'standardRates' => $rates,
                    'standardRateBasis' => array_filter($x['standardRateBasis'] ?? [], fn($k) => standard_key((string)$k) === $std, ARRAY_FILTER_USE_KEY),
                    'eurKg' => count($rates) ? null : $x['eurKg'],
                ]);
            }
        }
        $model = $p['model'] ?? $s['categories'][$p['family']]['model'];
        $shared = $this->sharedFor($p['family'], $model);
        $row = null;
        foreach ($s['packagingCatalog']['rows'] ?? [] as $r) {
            if ($r['family'] === $p['family'] && $r['volumeMl'] === $p['volumeMl']) {
                $row = revision_clean($r);
                break;
            }
        }
        $standard = $pf['neck'] ?? $p['neck'];
        $n = standard_key($standard);
        $diameter = in_array($n, ['PCO1810', 'PCO1881', '28/410']) ? 28 : ($n === 'BRC38' ? 38 : ($n === 'BRC48' ? 48 : null));
        return [
            // 2.19.0: subcategoria ține doar de organizare (filtre), nu schimbă prețul: nu creează revizie de costuri.
            'product' => revision_omit(revision_clean($p), ['id', 'active', 'reviewed', 'petGroupId', 'petUsual', 'subcategoryId']),
            'purchase' => revision_list($this->purchaseByProduct[$p['id']] ?? []),
            'config' => $shared['config'],
            'category' => $shared['category'],
            'preform' => $pf ? revision_clean($pf) : null,
            'offers' => revision_list($offers),
            'suppliers' => revision_list($suppliers),
            'cap' => revision_clean($this->caps[$p['capId'] ?? ''] ?? null),
            'machine' => revision_clean($this->machines[$p['machineId'] ?? ''] ?? null),
            // 2.22.0: familia de utilaje (membrii ei) și produsul la kilogram din care reperul își ia prețul.
            'machineGroup' => $this->groupOf($p['machineGroupId'] ?? null),
            'priceFrom' => $this->priceFromOf($p),
            'packaging' => $model === 'purchase' ? null : array_replace(revision_omit($s['packagingCatalog'] ?? [], ['rows']), ['row' => $row, 'shrinkGrams' => $s['config']['shrinkGrams'] ?? null]),
            'retail' => in_array($p['family'], ['pet', 'hdpe'])
                ? ['caps' => array_values(array_filter($s['retailAccessories']['caps'] ?? [], fn($c) => standard_key($c['standard']) === standard_key($standard))),
                    'handles' => array_values(array_filter($s['retailAccessories']['handles'] ?? [], fn($h) => $h['diameter'] === $diameter))]
                : null,
            'counties' => $shared['counties'],
            'localities' => $shared['localities'],
            'transport' => $shared['transport'],
            'quantityPolicies' => $shared['quantityPolicies'],
            'policyOverrides' => $shared['policyOverrides'],
            'rules' => ($p['productionMode'] ?? '') === 'auto' ? revision_list(array_filter($s['productionRules'] ?? [], fn($r) => $r['family'] === $p['family'])) : [],
            'autoMachines' => ($p['productionMode'] ?? '') === 'auto' ? revision_list(array_filter($s['machines'] ?? [], fn($m) => in_array($p['family'], $m['families']))) : [],
        ];
    }
}

function changed_cost_products(array $before, array $after): array
{
    $old = array_column($before['products'], null, 'id');
    $a = new CostInputs($before);
    $b = new CostInputs($after);
    $changed = [];
    foreach ($after['products'] as $p) {
        if (isset($old[$p['id']]) && !revision_same($a->of($old[$p['id']]), $b->of($p))) {
            $changed[] = $p['id'];
        }
    }
    return $changed;
}

function cost_settings_changed(array $before, array $after, ?array $changed = null): bool
{
    foreach (['suppliers', 'preforms', 'preformOffers', 'caps', 'machines'] as $k) {
        $old = array_column($before[$k] ?? [], null, 'id');
        foreach ($after[$k] ?? [] as $row) {
            if (isset($old[$row['id']]) && !revision_same(revision_clean($old[$row['id']]), revision_clean($row))) {
                return true;
            }
        }
    }
    foreach (['config', 'expenseOverrides', 'categories', 'transportPolicy', 'retailAccessories', 'policyOverrides', 'counties', 'localities', 'quantityPolicies', 'closureSettings', 'flexSettings', 'segmentTiers', 'purchaseRules', 'materialIndices'] as $k) {
        if (!revision_same($before[$k] ?? null, $after[$k] ?? null)) {
            return true;
        }
    }
    // 2.22.0: familiile de utilaje, fără denumiri și note (aceeași regulă ca în revisions.js).
    if (!revision_same(revision_list($before['machineGroups'] ?? []), revision_list($after['machineGroups'] ?? []))) {
        return true;
    }
    return count($changed ?? changed_cost_products($before, $after)) > 0;
}

function ro_comma_diacritics(string $t): string
{
    return strpbrk($t, "\xC5") === false ? $t : strtr($t, ['ş' => 'ș', 'ţ' => 'ț', 'Ş' => 'Ș', 'Ţ' => 'Ț']);
}

function get_edition(string $id): array
{
    $e = first('SELECT * FROM editions WHERE id=?', $id);
    if (!$e) {
        fail('Ediția nu există.', 404);
    }
    // 2.19.0: diacriticele românești corecte (ș, ț cu virgulă) în locul celor cu sedilă (ş, ţ) din datele inițiale
    // (județe, denumiri). Aceeași lungime, doar în textul ediției; calculul nu se schimbă.
    $e['stateRaw'] = ro_comma_diacritics($e['state']);
    $e['state'] = decode($e['stateRaw']);
    return $e;
}

function working_edition(array $user): ?string
{
    $id = setting('working_edition_v2');
    $e = $id ? first('SELECT id FROM editions WHERE id=?', $id) : null;
    if (!$e) {
        $e = first('SELECT id FROM editions ORDER BY updated_at DESC LIMIT 1');
    }
    return $e['id'] ?? null;
}

/** Păstrează forma originală a obiectelor JSON ({} vs []) editând obiectul decodat al cererii. */
function save_commercial_edition(array $u, array $b, object $bo): array
{
    // 2.19.0: aceleași diacritice ca la citire (ș, ț), ca o ediție veche salvată din nou să nu pară o schimbare de costuri.
    if (isset($bo->state)) {
        $in = jencode($bo->state);
        $fixed = ro_comma_diacritics($in);
        if ($fixed !== $in) {
            $bo->state = json_decode($fixed);
            $b['state'] = json_decode($fixed, true);
        }
    }
    $s = $b['state'] ?? [];
    // 2.15.0: ce este folosit nu se șterge — mesajul spune ce element lipsește și unde apare.
    require_once __DIR__ . '/integrity.php';
    try {
        $prev = get_edition((string)($b['id'] ?? ''))['state'];
    } catch (ApiError) {
        $prev = null;
    }
    if (is_array($prev) && is_array($s)) {
        try {
            integrity_guard($prev, $s);
        } catch (ApiError $err) {
            throw $err;
        } catch (Throwable) {
            // stare malformată: o refuză validarea de mai jos, cu mesajul ei
        }
    }
    validate_state($s);
    $name = trim((string)($b['name'] ?? ''));
    if (!$name || mb_strlen($name) > 250) {
        fail('Completează numele ediției.');
    }
    return atomic(function () use ($u, $b, $bo, $s, $name) {
        $e = get_edition((string)($b['id'] ?? ''));
        if ($e['revision'] !== ($b['revision'] ?? null) || working_edition($u) !== $e['id']) {
            fail('Configurația a fost modificată între timp. Reîncarcă datele.', 409);
        }
        // Istoricul prețurilor de achiziție: valorile salvate rămân, operațiile noi primesc autorul și revizia.
        $purchaseLog = [];
        if (!empty($bo->state->purchaseOffers)) {
            $purchaseLog = purchase_stamp($bo->state, $e['state'], $u, '');
            $s = json_decode(json_encode($bo->state), true);
        }
        $changed = changed_cost_products($e['state'], $s);
        $costChange = cost_settings_changed($e['state'], $s, $changed);
        // Din 1.1.0 nu mai există bifa „Verificat”: se ofertează orice produs activ cu preț calculabil.
        // Câmpul rămâne în date și este marcat mereu, ca revenirea la o versiune veche să vadă aceleași produse.
        mark_all_reviewed($bo->state);
        $fork = $costChange || $e['status'] === 'published';
        $date = now_iso();
        $id = $fork ? uuid() : $e['id'];
        $finalName = $costChange && $name === $e['name'] ? next_revision_name(rows('SELECT name FROM editions')) : $name;
        purchase_set_edition($bo->state, $finalName);
        $json = jencode($bo->state);
        if ($fork) {
            // Reperul de concurență al sursei avansează; instantaneul ei comercial rămâne neatins.
            sql('UPDATE editions SET revision=revision+1 WHERE id=?', $e['id']);
            sql('INSERT INTO editions(id,name,status,revision,parent_id,state,created_at,updated_at,created_by) VALUES(?,?,?,1,?,?,?,?,?)', $id, $finalName, 'draft', $e['id'], $json, $date, $date, $u['id']);
            set_setting('working_edition_v2', $id);
        } else {
            sql('UPDATE editions SET name=?,state=?,revision=revision+1,updated_at=? WHERE id=?', $finalName, $json, $date, $id);
        }
        audit($u, $costChange ? 'Revizie de costuri creată' : ($fork ? 'Catalog completat în ciornă' : 'Ediție salvată'), $finalName . ' · ' . count($changed) . (count($changed) === 1 ? ' variantă cu date de calcul modificate' : ' variante cu date de calcul modificate'));
        foreach (array_slice($purchaseLog, 0, 200) as $line) {
            audit($u, 'Preț de achiziție', mb_substr($finalName . ' · ' . $line, 0, 1000));
        }
        return ['ok' => true, 'id' => $id, 'name' => $finalName, 'costRevision' => $costChange, 'changedVariants' => count($changed)];
    });
}

/** Marchează toate produsele ca „verificate” (câmp păstrat doar pentru compatibilitate). Întoarce true dacă a schimbat ceva. */
function mark_all_reviewed(object $state): bool
{
    $changed = false;
    foreach ($state->products ?? [] as $p) {
        if (($p->reviewed ?? null) !== true) {
            $p->reviewed = true;
            $changed = true;
        }
    }
    return $changed;
}

/** Aceeași ediție salvată și același context pentru previzualizarea activării și pentru activare. */
function publication_readiness(array $state): array
{
    $engine = new Engine($state);
    $empty = ['active' => 0, 'ready' => 0, 'unreviewed' => 0, 'invalid' => 0];
    $r = $empty + ['families' => [], 'issues' => [], 'groups' => $empty, 'familyGroups' => []];
    $groups = [];
    $rank = ['invalid' => 0, 'unreviewed' => 1, 'ready' => 2];
    foreach ($state['products'] as $p) {
        if (!$p['active']) {
            continue;
        }
        $family = $p['family'];
        $r['families'][$family] ??= $empty;
        $price = $engine->price($p, ['county' => 'vrancea', 'segment' => 'distributor', 'delivery' => 'exw', 'quantity' => 1000]);
        $key = $price['ok'] ? 'ready' : 'invalid';
        $group = in_array($p['family'], ['pet', 'jars'], true) ? ($p['petGroupId'] ?? $p['id']) : $p['id'];
        if (!isset($groups[$group]) || $rank[$key] > $rank[$groups[$group]['key']]) {
            $groups[$group] = ['family' => $family, 'key' => $key];
        }
        $r['active']++;
        $r['families'][$family]['active']++;
        $r[$key]++;
        $r['families'][$family][$key]++;
        if (!$price['ok'] && count($r['issues']) < 8) {
            $r['issues'][] = ['id' => $p['id'], 'name' => $p['name'] . ($p['grams'] !== null ? ' · ' . $p['grams'] . ' g' : ''), 'error' => $price['error'] ?? 'Preț indisponibil.'];
        }
    }
    foreach ($groups as $g) {
        $r['groups']['active']++;
        $r['groups'][$g['key']]++;
        $r['familyGroups'][$g['family']] ??= $empty;
        $r['familyGroups'][$g['family']]['active']++;
        $r['familyGroups'][$g['family']][$g['key']]++;
    }
    return $r;
}

function publication_block_reason(array $r): string
{
    if ($r['ready']) {
        return '';
    }
    return 'Nu există produse active cu preț calculabil.' . (!empty($r['issues']) ? ' ' . $r['issues'][0]['name'] . ': ' . $r['issues'][0]['error'] : ' Activează cel puțin un produs în Produse.');
}

function clone_edition(array $u, array $b): array
{
    return atomic(function () use ($u, $b) {
        $old = get_edition((string)($b['id'] ?? ''));
        $id = uuid();
        $date = now_iso();
        $name = mb_substr((string)($b['name'] ?? next_revision_name(rows('SELECT name FROM editions'))), 0, 250);
        sql('INSERT INTO editions(id,name,status,revision,parent_id,state,created_at,updated_at,created_by) VALUES(?,?,?,1,?,?,?,?,?)', $id, $name, 'draft', $old['id'], $old['stateRaw'], $date, $date, $u['id']);
        set_setting('working_edition_v2', $id);
        audit($u, 'Revizie creată', $name);
        return ['id' => $id];
    });
}

function publish_edition(array $u, array $b): array
{
    if (($b['confirm'] ?? false) !== true) {
        fail('Confirmă verificarea politicii.');
    }
    return atomic(function () use ($u, $b) {
        $e = get_edition((string)($b['id'] ?? ''));
        if ($e['status'] !== 'draft' || $e['revision'] !== ($b['revision'] ?? null) || working_edition($u) !== $e['id']) {
            fail('Ediția s-a modificat. Reîncarcă.', 409);
        }
        validate_state($e['state']);
        $readiness = publication_readiness($e['state']);
        if (!$readiness['ready']) {
            fail(publication_block_reason($readiness));
        }
        $state = decode($e['stateRaw'], false);
        if (mark_all_reviewed($state)) {
            sql('UPDATE editions SET state=?,status=?,updated_at=? WHERE id=?', jencode($state), 'published', now_iso(), $e['id']);
        } else {
            sql('UPDATE editions SET status=?,updated_at=? WHERE id=?', 'published', now_iso(), $e['id']);
        }
        set_setting('active_edition', $e['id']);
        audit($u, 'Ediție activată', $e['name']);
        return ['ok' => true];
    });
}

function previous_published_edition(?array $ed): ?array
{
    $seen = [];
    $id = $ed['parent_id'] ?? null;
    while ($id && !isset($seen[$id])) {
        $seen[$id] = true;
        $row = first('SELECT id,status,parent_id FROM editions WHERE id=?', $id);
        if (!$row) {
            return null;
        }
        if ($row['status'] === 'published') {
            return get_edition($id);
        }
        $id = $row['parent_id'];
    }
    return null;
}

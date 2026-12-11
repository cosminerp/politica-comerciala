<?php
declare(strict_types=1);

// Biblioteca reperelor flexibile configurate: tot ce s-a configurat vreodată (produsele clienților, pozițiile
// configurate din oferte, produsele din catalog), grupat pe identitatea configurației (flex_identity).
// La ofertare, agentul vede întâi reperele clientului, apoi pe cele ofertate altor clienți și catalogul:
// același reper nu se mai introduce de două ori.

const LIBRARY_LIMIT = 400;

/** @return array{0: ?array, 1: array} setările flexibilelor din ediția activă și produsele ei */
function library_edition(): array
{
    $active = setting('active_edition');
    if (!$active) {
        return [null, []];
    }
    try {
        [, $engine] = edition_engine($active);
    } catch (Throwable) {
        return [null, []];
    }
    $fs = $engine->s['flexSettings'] ?? null;
    return [$fs && ($fs['version'] ?? null) === 1 ? $fs : null, $engine->s['products'] ?? []];
}

function flex_library(array $u, ?string $clientId): array
{
    [$fs, $products] = library_edition();
    $fam = fn(string $id) => $fs ? flex_family($fs, $id) : null;
    $groups = [];
    $add = function (array $cfg, string $name, string $at, array $src) use (&$groups, $fam) {
        $cfg = flex_clean_config($cfg);
        if (!is_string($cfg['familyId']) || $cfg['familyId'] === '' || !($cfg['widthMm'] > 0)) {
            return;
        }
        $k = flex_identity($fam($cfg['familyId']), $cfg);
        $g = $groups[$k] ?? ['key' => $k, 'familyId' => $cfg['familyId'], 'config' => $cfg, 'name' => $name, 'at' => '', 'names' => [], 'clients' => [],
            'offers' => 0, 'catalog' => null, 'clientProduct' => null, 'own' => false];
        if ($at >= $g['at']) {
            [$g['config'], $g['at']] = [$cfg, $at];
        }
        $g['names'][$name] = ($g['names'][$name] ?? 0) + 1;
        if (!empty($src['clientId'])) {
            $g['clients'][$src['clientId']] = $src['client'] ?? '';
            $g['own'] = $g['own'] || $src['clientId'] === $src['for'];
        }
        $g['offers'] += !empty($src['offer']) ? 1 : 0;
        if (!empty($src['catalog'])) {
            $g['catalog'] ??= $src['catalog'];
        }
        if (!empty($src['clientProduct']) && $src['clientId'] === $src['for']) {
            $g['clientProduct'] = $src['clientProduct'];
        }
        $groups[$k] = $g;
    };
    $names = [];
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'client:%'") as $r) {
        $c = decode($r['value']);
        $names[$c['id']] = $c['name'];
        foreach ($c['products'] ?? [] as $p) {
            if (isset($p['config'])) {
                $add($p['config'], (string)$p['name'], (string)($p['updatedAt'] ?? $p['createdAt'] ?? ''),
                    ['clientId' => $c['id'], 'client' => $c['name'], 'for' => $clientId, 'clientProduct' => ['id' => $p['id'], 'name' => $p['name']]]);
            }
        }
    }
    foreach (rows("SELECT customer, created_at, snapshot FROM offers WHERE snapshot LIKE '%\"kind\":\"config\"%' ORDER BY created_at") as $r) {
        $s = decode($r['snapshot']);
        $cid = $s['clientId'] ?? null;
        foreach ($s['lines'] ?? [] as $l) {
            if (($l['kind'] ?? '') === 'config' && isset($l['flex']['config'])) {
                $add($l['flex']['config'], (string)$l['name'], (string)$r['created_at'],
                    ['clientId' => $cid ?? ('nume:' . fold_text((string)$r['customer'])), 'client' => $cid ? ($names[$cid] ?? $r['customer']) : $r['customer'], 'for' => $clientId, 'offer' => true]);
            }
        }
    }
    foreach ($products as $p) {
        if (($p['family'] ?? '') === FLEX_FAMILY && !empty($p['flex']) && ($p['active'] ?? true)) {
            $add($p['flex'], (string)$p['name'], '', ['catalog' => ['id' => $p['id'], 'name' => $p['name']]]);
        }
    }
    $out = [];
    foreach ($groups as $g) {
        arsort($g['names']);
        $f = $fam($g['familyId']);
        $spec = '';
        $grams = null;
        if ($f && $fs) {
            try {
                $cfg = flex_apply_recipe($fs, $g['config']);
                $geo = flex_geometry($fs, $f, $cfg);
                [$spec, $grams] = [flex_spec_text($fs, $f, $cfg, $geo), $geo['netGrams'] ?? null];
            } catch (Throwable) {
            }
        }
        $clients = array_map(fn($id, $n) => ['id' => $id, 'name' => $n], array_keys($g['clients']), $g['clients']);
        $out[] = ['key' => $g['key'], 'familyId' => $g['familyId'], 'familyName' => $f['name'] ?? '', 'config' => $g['config'],
            // Denumirea: a produsului clientului, a catalogului sau cea mai folosită.
            'name' => $g['clientProduct']['name'] ?? $g['catalog']['name'] ?? (string)array_key_first($g['names']),
            'spec' => $spec, 'netGrams' => $grams, 'clients' => $clients, 'offers' => $g['offers'], 'lastAt' => $g['at'] ?: null,
            'catalog' => $g['catalog'], 'clientProduct' => $g['clientProduct'], 'own' => $g['own']];
    }
    // Întâi reperele clientului, apoi cele folosite cel mai recent; catalogul la urmă.
    usort($out, fn($a, $b) => [$b['own'], $b['lastAt'] !== null, (string)$b['lastAt']] <=> [$a['own'], $a['lastAt'] !== null, (string)$a['lastAt']]
        ?: strcmp($a['name'], $b['name']));
    return ['items' => array_slice($out, 0, LIBRARY_LIMIT), 'total' => count($out)];
}

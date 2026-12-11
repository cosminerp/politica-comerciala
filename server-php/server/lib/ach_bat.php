<?php
declare(strict_types=1);
/**
 * Bunul de tipar (BAT) la comenzile de etichete și la alte produse tipărite (categoriile cu „fișiere de tipar”):
 * pe fiecare linie, noi încărcăm grafica (PDF, AI, EPS, CDR, imagini), furnizorul o vede în portal / link și poate trimite BAT-ul lui,
 * iar noi îl aprobăm sau cerem corecturi (motivul îl vede furnizorul). Comanda nu pleacă la furnizor fără grafică pe aceste linii.
 * Fișierele sunt rânduri ach:file:<id> cu lineId și kind („grafica” de la noi, „bat” = dovada de tipar); decizia stă pe linie (line.bat).
 */

const ACH_BAT_LABELS = [
    'lipsa' => 'Lipsește grafica', 'asteapta_bat' => 'Grafică trimisă, așteaptă BAT', 'de_aprobat' => 'BAT de aprobat',
    'corecturi' => 'Corecturi cerute', 'aprobat' => 'BAT aprobat',
];

/** Linia cere fișiere de tipar? (categoria produsului are „Fișiere de tipar / BAT”). */
function ach_line_artwork(array $l): bool
{
    $p = ach_get('prod', $l['productId'] ?? '');
    $c = $p ? ach_get('cat', $p['categoryId']) : null;
    return (bool)($c['artwork'] ?? false);
}

/** Fișierele comenzii, pe linii (lineId => listă, cele mai vechi primele). */
function ach_order_line_files(string $orderId): array
{
    $out = [];
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'ach:file:%' AND JSON_UNQUOTE(JSON_EXTRACT(`value`,'$.entityId'))=?", $orderId) as $r) {
        $f = decode($r['value']);
        if ($f['entity'] === 'order' && !empty($f['lineId'])) {
            $out[$f['lineId']][] = $f;
        }
    }
    foreach ($out as &$list) {
        usort($list, fn($a, $b) => strcmp($a['createdAt'], $b['createdAt']));
    }
    unset($list);
    return $out;
}

function ach_bat_file_public(array $f): array
{
    return ['id' => $f['id'], 'name' => $f['name'], 'size' => $f['size'], 'mime' => $f['mime'], 'kind' => $f['kind'] ?? 'grafica', 'createdAt' => $f['createdAt'],
        'by' => $f['uploader']['name'] ?? '—', 'fromSupplier' => in_array($f['uploader']['kind'] ?? '', ['supplier', 'link'], true)];
}

/** Starea BAT a unei linii: lipsă / așteaptă BAT / de aprobat / corecturi / aprobat. */
function ach_bat_state(array $l, array $files): array
{
    $needs = ach_line_artwork($l);
    $d = $l['bat'] ?? null;
    // Decizia contează doar cât timp fișierul la care se referă există.
    if ($d && !in_array($d['fileId'] ?? '', array_column($files, 'id'), true)) {
        $d = null;
    }
    $last = $files ? $files[count($files) - 1] : null;
    $newer = $last && (!$d || strcmp($last['createdAt'], $d['at']) > 0);
    if (!$files) {
        $status = 'lipsa';
    } elseif ($d && !$newer) {
        $status = $d['status'];
    } else {
        $status = in_array($last['uploader']['kind'] ?? '', ['supplier', 'link'], true) || ($last['kind'] ?? '') === 'bat' ? 'de_aprobat' : 'asteapta_bat';
    }
    return ['needs' => $needs || (bool)$files, 'required' => $needs, 'status' => $status, 'label' => ACH_BAT_LABELS[$status],
        'files' => array_map('ach_bat_file_public', $files), 'decision' => $d];
}

/** BAT-ul pe toată comanda: starea fiecărei linii + câte lipsesc / sunt de aprobat. */
function ach_order_bat(array $o, ?array $files = null): array
{
    $files ??= ach_order_line_files($o['id']);
    $lines = [];
    $sum = ['needs' => 0, 'missing' => 0, 'pending' => 0, 'approved' => 0, 'missingNames' => []];
    foreach ($o['lines'] as $l) {
        $st = ach_bat_state($l, $files[$l['id']] ?? []);
        $lines[$l['id']] = $st;
        if (!$st['needs']) {
            continue;
        }
        $sum['needs']++;
        if ($st['status'] === 'lipsa' && $st['required']) {
            $sum['missing']++;
            $sum['missingNames'][] = $l['description'];
        }
        $sum['pending'] += $st['status'] === 'de_aprobat' ? 1 : 0;
        $sum['approved'] += $st['status'] === 'aprobat' ? 1 : 0;
    }
    return ['lines' => $lines, 'summary' => $sum];
}

/** Comanda nu pleacă la furnizor fără grafică pe liniile de etichete (și celelalte produse tipărite). */
function ach_bat_require_files(array $o): void
{
    $s = ach_order_bat($o)['summary'];
    if ($s['missing'] > 0) {
        fail('Încarcă grafica (bunul de tipar) înainte de trimitere, pe: ' . implode(', ', array_slice($s['missingNames'], 0, 5)) . '.');
    }
}

function ach_bat_line(array &$o, string $lineId): array
{
    foreach ($o['lines'] as $l) {
        if ($l['id'] === $lineId) {
            return $l;
        }
    }
    fail('Linia nu mai există în comandă.', 404);
}

/** Încărcarea unui fișier pe o linie (de la noi: grafică sau BAT primit pe e-mail; de la furnizor: BAT). */
function ach_bat_upload_check(array $o, string $lineId, bool $fromSupplier): array
{
    $l = ach_bat_line($o, $lineId);
    if (in_array($o['status'], ['anulata', 'inchisa'], true)) {
        fail('Comanda este închisă; fișierele nu se mai pot adăuga.');
    }
    if ($fromSupplier) {
        if (!ach_line_artwork($l)) {
            fail('Această poziție nu are fișiere de tipar.');
        }
        if (empty($o['sentAt'])) {
            fail('Comanda nu a fost încă trimisă.');
        }
        $mine = array_filter(ach_order_line_files($o['id'])[$lineId] ?? [], fn($f) => in_array($f['uploader']['kind'] ?? '', ['supplier', 'link'], true));
        if (count($mine) >= 20) {
            fail('Pe această poziție sunt deja 20 de fișiere trimise. Scrieți-ne dacă mai trebuie adăugate.');
        }
    }
    return $l;
}

/** După încărcarea unui fișier pe linie: jurnal (vizibil furnizorului) + anunț. */
function ach_bat_uploaded(array $o, array $f, bool $fromSupplier): void
{
    $l = ach_bat_line($o, $f['lineId']);
    $what = ($f['kind'] ?? '') === 'bat' ? 'BAT' : 'Grafică';
    ach_log('order', $o, 'bat', $what . ' încărcat' . ($what === 'Grafică' ? 'ă' : '') . ' pentru ' . $l['description'] . ': ' . $f['name'], true);
    ach_order_store($o);
    if ($fromSupplier) {
        ach_notify(ach_emails('edit'), 'BAT de aprobat: ' . $o['number'], 'BAT de aprobat', [
            'Furnizorul a trimis bunul de tipar pentru ' . $l['description'] . ' (comanda ' . $o['number'] . ').',
            'Verificați fișierul și aprobați-l sau cereți corecturi; tipărirea începe doar după aprobare.'], ach_app_link('comanda', $o['id']));
    }
}

/** BAT-ul aprobat nu se șterge (rămâne dovada a ceea ce s-a tipărit); se înlocuiește prin corecturi. */
function ach_bat_file_locked(array $f): bool
{
    if (empty($f['lineId']) || $f['entity'] !== 'order') {
        return false;
    }
    $o = ach_get('order', $f['entityId']);
    foreach ($o['lines'] ?? [] as $l) {
        if ($l['id'] === $f['lineId'] && ($l['bat']['status'] ?? null) === 'aprobat' && ($l['bat']['fileId'] ?? null) === $f['id']) {
            return true;
        }
    }
    return false;
}

/** Aprobarea BAT-ului sau cererea de corecturi (cu motiv, vizibil furnizorului). */
function ach_bat_decide(array $o, array $b, array $u): array
{
    $lineId = (string)($b['lineId'] ?? '');
    $decision = ($b['decision'] ?? '') === 'aproba' ? 'aprobat' : (($b['decision'] ?? '') === 'corecturi' ? 'corecturi' : fail('Alege: aprobă BAT-ul sau cere corecturi.'));
    $note = ach_text($b, 'note', 2000);
    if ($decision === 'corecturi' && $note === null) {
        fail('Scrie ce trebuie corectat (furnizorul vede mesajul).');
    }
    if (in_array($o['status'], ['anulata', 'inchisa'], true)) {
        fail('Comanda este închisă.');
    }
    $files = ach_order_line_files($o['id'])[$lineId] ?? [];
    $l = ach_bat_line($o, $lineId);
    if (!$files) {
        fail('Nu există încă niciun fișier de aprobat pe această poziție.');
    }
    $last = $files[count($files) - 1];
    foreach ($o['lines'] as &$x) {
        if ($x['id'] === $lineId) {
            $x['bat'] = ['status' => $decision, 'note' => $note, 'at' => now_iso(), 'by' => $u['name'], 'fileId' => $last['id'], 'fileName' => $last['name']];
        }
    }
    unset($x);
    $msg = $decision === 'aprobat'
        ? 'BAT aprobat pentru ' . $l['description'] . ' (' . $last['name'] . '). Se poate tipări.'
        : 'Corecturi cerute la BAT pentru ' . $l['description'] . ': ' . $note;
    ach_log('order', $o, 'bat', $msg, true);
    ach_order_store($o);
    // Furnizorul află imediat (dacă avem adresa și e-mailul este configurat).
    $to = $o['contactEmail'] ?: (ach_get('sup', $o['supplierId'])['email'] ?? null);
    if ($to && !empty($o['sentAt']) && !empty($o['token'])) {
        ach_notify([$to], ($decision === 'aprobat' ? 'BAT aprobat' : 'Corecturi la BAT') . ' · comanda ' . $o['number'], $decision === 'aprobat' ? 'BAT aprobat' : 'Corecturi la BAT', [
            $msg, $decision === 'aprobat' ? 'Vă mulțumim! Puteți începe tipărirea.' : 'Vă rugăm să trimiteți un BAT corectat din linkul comenzii.'],
            ach_supplier_url('comanda=' . $o['token']));
    }
    return ['status' => $decision];
}

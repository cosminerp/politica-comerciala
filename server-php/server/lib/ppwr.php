<?php
declare(strict_types=1);
/**
 * 2.20.0 · Documentația produselor, gestionată de responsabilul cu documentația:
 *   - dosarele PPWR (Regulamentul (UE) 2025/40): fișa tehnică de produs (STP), Anexa A și Declarația UE de conformitate,
 *     cu rapoartele de încercări (fișierele originale, neschimbate);
 *   - fișele de prezentare (RO / EN), cu poza produsului și cotele desenate automat (ex. dozele PET);
 *   - documentele generale ale categoriei (catalog, fișele aparatelor), încărcate ca PDF, cu revizii.
 * Toate se generează din datele produsului, cu șabloane aprobate și revizii; clientul le descarcă din portal doar pentru
 * produsele ofertate lui, iar fiecare descărcare se trece în jurnal.
 *
 * Fără tabele noi: rânduri JSON în settings.
 *   ppwr:cfg                   datele firmei, persoanele care semnează, semnăturile și ștampila
 *   ppwr:roles                 {userId: {role, only}} — responsabil documentație / doar citire; „only” = cont doar pentru documentație
 *   ppwr:cat:<id>              categoria: codul familiei, prima revizie, istoricul vechi (ce a schimbat responsabilul)
 *   ppwr:tpl:<cat>:<tip>       șablonul (ciorna „live” + reviziile aprobate) — tipurile vin din categorie (stp, aa, doc, fp, fpen…)
 *   ppwr:dos:<productId>       dosarul produsului: câmpurile, modificările pe produs / pe client, reviziile emise
 *   ppwr:rep:<id>              raportul de încercări (laborator, număr, dată, analize, materiale) + fișierul original
 *   ppwr:gen:<id>              documentul general al categoriei (PDF), cu reviziile lui
 *   ppwr:file:<id>             fișierele încărcate (rapoarte, fotografii, semnături, ștampila, PDF-uri); conținutul în data_dir/ppwr
 *   ppwr:log:<AAAA-LL>         jurnalul descărcărilor (cine, ce document, ce revizie, când)
 * Fișierele livrate cu platforma (pozele dozelor, capacele, catalogul) au id-ul „res:<nume>” și stau în resources/ppwr-res.
 *
 * Reviziile: o revizie emisă păstrează intrările (revizia șablonului, câmpurile, modificările, rapoartele, semnatarii)
 * și documentul rezultat, deci PDF-ul unei revizii vechi iese identic oricând. Trei niveluri:
 *   - generală (șablonul aprobat) → revizie nouă la toate produsele categoriei, cu variantele clienților preluate;
 *   - pe produs (câmpuri / blocuri modificate pentru produs) → revizie nouă la produs și la variantele clienților;
 *   - pe client (blocuri modificate doar pentru un client) → revizia „N.k” doar pentru acel client.
 */

const PPWR = 'ppwr:';
const PPWR_ROLES = ['manager' => 'Responsabil documentație', 'viewer' => 'Doar citire'];
const PPWR_MATERIALS = ['PET', 'rPET', 'HDPE', 'rHDPE', 'LDPE', 'rLDPE', 'PP', 'rPP'];
const PPWR_KINDS = [
    'migration' => 'Migrare globală de componenți', 'organoleptic' => 'Organoleptice', 'heavy_metals' => 'Conținut de metale grele',
    'pfas' => 'PFAS', 'fluorine' => 'Fluor total', 'mechanical' => 'Încercări mecanice', 'other' => 'Altă analiză',
];
const PPWR_FILE_MAX = 30 * 1024 * 1024;
const PPWR_CHUNK = 3 * 1024 * 1024;
const PPWR_FILE_TYPES = ['application/pdf' => 'pdf', 'image/jpeg' => 'jpg', 'image/png' => 'png'];
const PPWR_ID = '/^[A-Za-z0-9_.:-]{1,100}$/D';
const PPWR_LANGS = ['ro' => 'Română', 'en' => 'Engleză'];

// ——— Stocare ————————————————————————————————————————————————————————————————————————————————————————

function ppwr_get(string $key, mixed $default = null): mixed
{
    $v = setting(PPWR . $key);
    return $v !== null ? decode($v) : $default;
}

function ppwr_put(string $key, mixed $value): void
{
    set_setting(PPWR . $key, jencode($value));
}

function ppwr_all(string $prefix): array
{
    $out = [];
    foreach (rows('SELECT `key`, `value` FROM settings WHERE `key` LIKE ? ORDER BY `key`', PPWR . $prefix . ':%') as $r) {
        $out[substr($r['key'], strlen(PPWR . $prefix) + 1)] = decode($r['value']);
    }
    return $out;
}

function ppwr_id_ok(mixed $id): bool
{
    return is_string($id) && preg_match(PPWR_ID, $id) === 1;
}

function ppwr_now(): string
{
    return now_iso();
}

/** Data în format românesc (zz.ll.aaaa), în ora României. */
function ppwr_date(string $iso): string
{
    try {
        $d = new DateTimeImmutable($iso);
    } catch (Throwable) {
        return $iso;
    }
    return $d->setTimezone(new DateTimeZone('Europe/Bucharest'))->format('d.m.Y');
}

/** Număr scris ca în limba documentului: RO 6.000 / 0,5 · EN 6,000 / 0.5. */
function ppwr_num(mixed $v, int $max = 2, string $lang = 'ro'): string
{
    if ($v === null || $v === '') {
        return '—';
    }
    if (!is_numeric($v)) {
        return (string)$v;
    }
    $f = (float)$v;
    $d = abs($f - round($f)) < 1e-9 ? 0 : $max;
    [$dec, $th] = $lang === 'en' ? ['.', ','] : [',', '.'];
    $s = number_format($f, $d, $dec, $th);
    return $d ? rtrim(rtrim($s, '0'), $dec) : $s;
}

// ——— Configurație și roluri ————————————————————————————————————————————————————————————————————————

function ppwr_cfg(): array
{
    $c = ppwr_get('cfg', []);
    $def = [
        'company' => ['name' => 'ELECTRIC SRL', 'address' => 'B-dul București nr. 16A, 620034 Focșani, jud. Vrancea', 'country' => 'România',
            'cui' => 'RO1447920', 'contact' => 'office@electricsrl.ro · +40 237 22 10 82'],
        'signers' => [
            'prepared' => ['name' => 'Pastama Daniela Florina', 'role' => 'Întocmit', 'fileId' => null],
            'checked' => ['name' => 'Puflea Daniel', 'role' => 'Verificat', 'fileId' => null],
            'approved' => ['name' => 'Buzaianu Toni', 'role' => 'Aprobat', 'fileId' => null],
        ],
        'docSigner' => ['name' => 'Buzaianu Toni', 'function' => 'Administrator'],
        'place' => 'Focșani',
        'stampFileId' => null,
    ];
    return array_replace_recursive($def, $c);
}

function ppwr_cfg_save(array $u, array $b): array
{
    ppwr_need($u, 'edit');
    $c = ppwr_cfg();
    $t = fn($v, $max = 200) => mb_substr(trim(clean_text((string)($v ?? ''))), 0, $max);
    foreach (['name', 'address', 'country', 'cui', 'contact'] as $k) {
        if (isset($b['company'][$k])) {
            $c['company'][$k] = $t($b['company'][$k], 250);
        }
    }
    foreach (['prepared', 'checked', 'approved'] as $k) {
        if (isset($b['signers'][$k])) {
            $c['signers'][$k]['name'] = $t($b['signers'][$k]['name'] ?? $c['signers'][$k]['name'], 120);
            if (array_key_exists('fileId', $b['signers'][$k])) {
                $c['signers'][$k]['fileId'] = ppwr_image_ref($b['signers'][$k]['fileId']);
            }
        }
    }
    foreach (['name', 'function'] as $k) {
        if (isset($b['docSigner'][$k])) {
            $c['docSigner'][$k] = $t($b['docSigner'][$k], 120);
        }
    }
    if (isset($b['place'])) {
        $c['place'] = $t($b['place'], 80);
    }
    if (array_key_exists('stampFileId', $b)) {
        $c['stampFileId'] = ppwr_image_ref($b['stampFileId']);
    }
    if ($c['company']['name'] === '' || $c['docSigner']['name'] === '') {
        fail('Completați numele firmei și persoana care semnează declarația.');
    }
    ppwr_put('cfg', $c);
    audit($u, 'Documentație · setări', 'Datele firmei și semnatarii');
    return ['ok' => true, 'cfg' => $c];
}

/** O imagine încărcată (semnătură, ștampilă, fotografie) sau una livrată cu platforma (res:…), ori null. */
function ppwr_image_ref(mixed $id): ?string
{
    if ($id === null || $id === '') {
        return null;
    }
    $f = ppwr_id_ok($id) ? ppwr_file_meta($id) : null;
    if (!$f || !in_array($f['mime'], ['image/jpeg', 'image/png'], true)) {
        fail('Imaginea aleasă nu există (se acceptă JPG sau PNG).');
    }
    return $id;
}

function ppwr_roles(): array
{
    return $GLOBALS['ppwr_roles'] ??= ppwr_get('roles', []);
}

function ppwr_role(array $u): ?string
{
    if (($u['role'] ?? '') === 'admin') {
        return 'admin';
    }
    $r = ppwr_roles()[$u['id']]['role'] ?? null;
    return isset(PPWR_ROLES[$r]) ? $r : null;
}

/** Cont doar pentru documentație (nu vede politica comercială, clienții sau ofertele). */
function ppwr_only(array $u): bool
{
    return ($u['role'] ?? '') !== 'admin' && (ppwr_roles()[$u['id']]['only'] ?? false) === true;
}

function ppwr_me(array $u): array
{
    $role = ppwr_role($u);
    return ['role' => $role, 'roleName' => $role === 'admin' ? 'Administrator' : ($role ? PPWR_ROLES[$role] : null), 'only' => ppwr_only($u),
        'can' => ['view' => $role !== null, 'edit' => in_array($role, ['admin', 'manager'], true), 'admin' => $role === 'admin']];
}

function ppwr_need(array $u, string $right): void
{
    if (!(ppwr_me($u)['can'][$right] ?? false)) {
        fail($right === 'view' ? 'Nu ai acces la documentația produselor. Cere-l administratorului (Echipă & acces).'
            : 'Doar responsabilul cu documentația sau administratorul pot modifica documentația.', 403);
    }
}

function ppwr_role_set(array $u, array $b): array
{
    admin($u);
    $id = (string)($b['id'] ?? '');
    $target = first('SELECT id,name,role FROM users WHERE id=?', $id) ?? fail('Cont inexistent.', 404);
    $role = $b['role'] ?? null;
    if ($role !== null && !isset(PPWR_ROLES[$role])) {
        fail('Rol necunoscut.');
    }
    $roles = ppwr_get('roles', []);
    $only = ($b['only'] ?? false) === true && $target['role'] !== 'admin';
    if ($only && (ach_roles()[$id]['only'] ?? false) === true) {
        fail('Contul este deja „doar achiziții”. Un cont poate fi limitat la un singur modul.');
    }
    $roles[$id] = ['role' => $target['role'] === 'admin' ? null : $role, 'only' => $only];
    if ($roles[$id]['role'] === null && !$only) {
        unset($roles[$id]);
    }
    ppwr_put('roles', $roles);
    $GLOBALS['ppwr_roles'] = null;
    if ($id !== $u['id']) {
        sql('DELETE FROM sessions WHERE user_id=?', $id);
    }
    audit($u, 'Acces documentație', $target['name'] . ' → ' . (PPWR_ROLES[$role] ?? 'fără acces') . ($only ? ' (doar documentație)' : ''));
    return ['ok' => true];
}

// ——— Categorii și șabloane ——————————————————————————————————————————————————————————————————————————

function ppwr_resource(): array
{
    return $GLOBALS['ppwr_resource'] ??= resource_json('ppwr-templates.json');
}

/** Categoriile cunoscute (din resursă), cu setările modificate de responsabil (cod familie, prima revizie, istoric vechi). */
function ppwr_categories(): array
{
    if (isset($GLOBALS['ppwr_categories'])) {
        return $GLOBALS['ppwr_categories'];
    }
    $out = [];
    foreach (ppwr_resource()['categories'] as $c) {
        $saved = ppwr_get('cat:' . $c['id'], []);
        $cat = array_diff_key($c, ['templates' => 1]);
        foreach (['name', 'familyCode', 'startRev', 'namePattern', 'legacyRevisions'] as $k) {
            if (array_key_exists($k, $saved)) {
                $cat[$k] = $saved[$k];
            }
        }
        $cat['types'] = array_keys($c['templates']);
        $cat['typeInfo'] = [];
        foreach ($c['templates'] as $t => $tpl) {
            $cat['typeInfo'][$t] = ['name' => $tpl['name'], 'short' => $tpl['short'], 'code' => $tpl['code'], 'suffix' => $tpl['suffix'] ?? '',
                'layout' => $tpl['layout'] ?? 'document', 'lang' => $tpl['lang'] ?? 'ro'];
        }
        $out[$c['id']] = $cat;
    }
    return $GLOBALS['ppwr_categories'] = $out;
}

function ppwr_category(string $id): array
{
    return ppwr_categories()[$id] ?? fail('Categoria de documentație nu există.', 404);
}

function ppwr_types(string $cat): array
{
    return ppwr_category($cat)['types'];
}

function ppwr_field_defs(string $cat): array
{
    $out = [];
    foreach (ppwr_category($cat)['fields'] as $f) {
        $out[$f['key']] = $f;
    }
    return $out;
}

function ppwr_category_save(array $u, array $b): array
{
    ppwr_need($u, 'edit');
    $cat = ppwr_category((string)($b['id'] ?? ''));
    $saved = ppwr_get('cat:' . $cat['id'], []);
    $issued = array_filter(ppwr_dossiers(), fn($d) => $d['cat'] === $cat['id'] && ppwr_has_revisions($d));
    if (isset($b['familyCode'])) {
        $code = strtoupper(trim((string)$b['familyCode']));
        if (!preg_match('/^[A-Z0-9-]{1,12}$/D', $code)) {
            fail('Codul familiei: litere mari, cifre sau cratimă (ex. 283).');
        }
        if ($code !== $cat['familyCode'] && $issued) {
            fail('Codul familiei nu se mai schimbă după emiterea primelor documente (codurile emise rămân valabile).');
        }
        $saved['familyCode'] = $code;
    }
    if (isset($b['startRev'])) {
        $n = (int)$b['startRev'];
        if ($n < 0 || $n > 99) {
            fail('Prima revizie emisă din platformă: între 0 și 99.');
        }
        if ($n !== (int)$cat['startRev'] && $issued) {
            fail('Prima revizie nu se mai schimbă după emiterea primelor documente.');
        }
        $saved['startRev'] = $n;
    }
    if (isset($b['name'])) {
        $saved['name'] = mb_substr(trim(clean_text((string)$b['name'])), 0, 120) ?: $cat['name'];
    }
    if (isset($b['namePattern'])) {
        $saved['namePattern'] = mb_substr(trim(clean_text((string)$b['namePattern'])), 0, 200) ?: $cat['namePattern'];
    }
    if (isset($b['legacyRevisions']) && is_array($b['legacyRevisions'])) {
        $rows = [];
        foreach (array_slice($b['legacyRevisions'], 0, 20) as $r) {
            $rev = mb_substr(trim((string)($r['rev'] ?? '')), 0, 12);
            $date = (string)($r['date'] ?? '');
            $desc = mb_substr(trim(clean_text((string)($r['desc'] ?? ''))), 0, 300);
            if ($rev === '' || $desc === '' || !preg_match('/^\d{4}-\d{2}-\d{2}$/D', $date)) {
                fail('Istoricul vechi: fiecare rând are revizia, data și descrierea.');
            }
            $rows[] = ['rev' => $rev, 'date' => $date, 'desc' => $desc];
        }
        $saved['legacyRevisions'] = $rows;
    }
    ppwr_put('cat:' . $cat['id'], $saved);
    $GLOBALS['ppwr_categories'] = null;
    audit($u, 'Documentație · categorie', $cat['name']);
    return ['ok' => true];
}

function ppwr_type_ok(string $cat, mixed $t): string
{
    return in_array($t, ppwr_types($cat), true) ? $t : fail('Tip de document necunoscut.');
}

/** Șablonul: ciorna (live) și reviziile aprobate. La prima folosire se creează revizia 1 din resursă. */
function ppwr_tpl_row(string $cat, string $type): array
{
    $c = ppwr_category($cat);
    ppwr_type_ok($cat, $type);
    $row = ppwr_get('tpl:' . $cat . ':' . $type);
    if (!$row) {
        $src = null;
        foreach (ppwr_resource()['categories'] as $rc) {
            if ($rc['id'] === $cat) {
                $src = $rc['templates'][$type];
            }
        }
        $desc = $c['kind'] === 'presentation' ? 'Șablonul inițial, din fișele de prezentare existente (aceeași așezare, poza mărită).'
            : 'Șablonul inițial, din fișele ' . ($type === 'doc' ? 'și draftul declarației ' : '') . 'existente.';
        $row = ['cat' => $cat, 'type' => $type, 'live' => $src,
            'revisions' => [['rev' => 1, 'date' => '2026-10-14T00:00:00Z', 'desc' => $desc, 'by' => ['id' => '', 'name' => 'ELECTRIC'], 'tpl' => $src]]];
    }
    return $row;
}

function ppwr_tpl_approved(string $cat, string $type, ?int $rev = null): array
{
    $row = ppwr_tpl_row($cat, $type);
    $list = $row['revisions'];
    if ($rev !== null) {
        foreach ($list as $r) {
            if ($r['rev'] === $rev) {
                return $r;
            }
        }
    }
    return $list[count($list) - 1];
}

// ——— Blocurile șablonului ———————————————————————————————————————————————————————————————————————————

const PPWR_BLOCK_TYPES = ['title', 'h', 'p', 'box', 'ul', 'checks', 'kv', 'table', 'auto', 'hero', 'spec', 'gallery', 'feature'];
const PPWR_AUTO = ['drawings', 'reports', 'revisions', 'signoff', 'docSignature'];
/** Metadatele șablonului pe care le poate schimba responsabilul (textul simplu; codul și tipul rămân fixe). */
const PPWR_TPL_META = ['title' => 120, 'subtitle' => 120, 'footer' => 160, 'site' => 80];

/** Textul unui bloc: un singur font și aceeași mărime; îngroșat doar prin **...**; fără alte formatări. */
function ppwr_text(mixed $v, int $max = 3000): string
{
    $s = clean_text(str_replace(["\r\n", "\r", "\t"], ["\n", "\n", ' '], (string)($v ?? '')));
    $s = preg_replace('/[ ]{2,}/u', ' ', $s);
    return mb_substr(trim($s), 0, $max);
}

/** Un bloc verificat (din editor): tipul, conținutul și condiția pe câmpuri; restul câmpurilor se ignoră. */
function ppwr_clean_block(mixed $b): array
{
    if (!is_array($b) || !in_array($b['t'] ?? '', PPWR_BLOCK_TYPES, true) || !ppwr_id_ok($b['id'] ?? null)) {
        fail('Blocul documentului nu este valid.');
    }
    $o = ['id' => $b['id'], 't' => $b['t']];
    $kvRows = function ($rows, int $max) {
        $out = [];
        foreach (array_slice(is_array($rows) ? $rows : [], 0, $max) as $r) {
            $k = ppwr_text($r[0] ?? '', 200);
            $v = ppwr_text($r[1] ?? '', 1000);
            ($k !== '' || $v !== '') && $out[] = [$k, $v];
        }
        return $out;
    };
    switch ($b['t']) {
        case 'title':
        case 'h':
        case 'p':
        case 'box':
            $o['text'] = ppwr_text($b['text'] ?? '', $b['t'] === 'h' || $b['t'] === 'title' ? 200 : 3000);
            if ($o['text'] === '') {
                fail('Un bloc de text nu poate fi gol. Ștergeți blocul dacă nu mai este necesar.');
            }
            foreach (['small', 'center'] as $k) {
                if (!empty($b[$k])) {
                    $o[$k] = true;
                }
            }
            break;
        case 'ul':
        case 'checks':
            $items = [];
            foreach (array_slice(is_array($b['items'] ?? null) ? $b['items'] : [], 0, 40) as $it) {
                if ($b['t'] === 'checks') {
                    $tx = ppwr_text($it['text'] ?? '', 600);
                    $tx !== '' && $items[] = ['text' => $tx, 'on' => ($it['on'] ?? false) === true];
                } else {
                    $tx = ppwr_text($it, 1500);
                    $tx !== '' && $items[] = $tx;
                }
            }
            if (!$items) {
                fail('Lista nu poate fi goală. Ștergeți blocul dacă nu mai este necesar.');
            }
            $o['items'] = $items;
            if ($b['t'] === 'ul') {
                $o['level'] = ($b['level'] ?? 1) === 2 ? 2 : 1;
            }
            break;
        case 'kv':
            $o['rows'] = $kvRows($b['rows'] ?? null, 40);
            if (!$o['rows']) {
                fail('Tabelul nu poate fi gol.');
            }
            break;
        case 'table':
            $cols = [];
            foreach (array_slice(is_array($b['cols'] ?? null) ? $b['cols'] : [], 0, 10) as $c) {
                $cols[] = ['label' => ppwr_text($c['label'] ?? '', 80), 'w' => max(4, min(80, (float)($c['w'] ?? 10))),
                    'align' => in_array($c['align'] ?? 'left', ['left', 'center', 'right'], true) ? ($c['align'] ?? 'left') : 'left'];
            }
            if (!$cols) {
                fail('Tabelul trebuie să aibă cel puțin o coloană.');
            }
            $rows = [];
            foreach (array_slice(is_array($b['rows'] ?? null) ? $b['rows'] : [], 0, 60) as $r) {
                $row = [];
                foreach ($cols as $i => $_) {
                    $row[] = ppwr_text($r[$i] ?? '', 800);
                }
                $rows[] = $row;
            }
            $o['cols'] = $cols;
            $o['rows'] = $rows;
            break;
        case 'auto':
            if (!in_array($b['kind'] ?? '', PPWR_AUTO, true)) {
                fail('Bloc automat necunoscut.');
            }
            $o['kind'] = $b['kind'];
            break;
        case 'hero':
            $o['text'] = ppwr_text($b['text'] ?? '', 40);
            $o['badge'] = ppwr_text($b['badge'] ?? '', 20);
            $o['sub'] = ppwr_text($b['sub'] ?? '', 120);
            if ($o['text'] === '') {
                fail('Titlul mare al fișei nu poate fi gol.');
            }
            break;
        case 'spec':
            $o['title'] = ppwr_text($b['title'] ?? '', 80);
            $o['rows'] = $kvRows($b['rows'] ?? null, 16);
            $o['note'] = ppwr_text($b['note'] ?? '', 600);
            if (!$o['rows']) {
                fail('Specificațiile nu pot fi goale.');
            }
            break;
        case 'gallery':
            $o['title'] = ppwr_text($b['title'] ?? '', 80);
            $o['sub'] = ppwr_text($b['sub'] ?? '', 120);
            $o['style'] = ($b['style'] ?? '') === 'tiles' ? 'tiles' : 'row';
            $items = [];
            foreach (array_slice(is_array($b['items'] ?? null) ? $b['items'] : [], 0, 8) as $it) {
                $img = ppwr_image_ref($it['img'] ?? null);
                $ti = ppwr_text($it['title'] ?? '', 60);
                $tx = ppwr_text($it['text'] ?? '', 300);
                ($img || $ti !== '' || $tx !== '') && $items[] = ['img' => $img, 'title' => $ti, 'text' => $tx];
            }
            if (!$items) {
                fail('Galeria trebuie să aibă cel puțin o imagine sau un text.');
            }
            $o['items'] = $items;
            break;
        case 'feature':
            $o['title'] = ppwr_text($b['title'] ?? '', 80);
            $o['heading'] = ppwr_text($b['heading'] ?? '', 120);
            $o['text'] = ppwr_text($b['text'] ?? '', 600);
            $o['img'] = ppwr_image_ref($b['img'] ?? null);
            if ($o['heading'] === '' && $o['text'] === '') {
                fail('Secțiunea trebuie să aibă un titlu sau un text.');
            }
            break;
    }
    if (isset($b['when']) && is_array($b['when'])) {
        $when = [];
        foreach (array_slice($b['when'], 0, 4, true) as $k => $vals) {
            if (is_string($k) && preg_match('/^[A-Za-z]{1,30}$/D', $k) && is_array($vals)) {
                $vals = array_values(array_filter(array_map(fn($v) => mb_substr((string)$v, 0, 30), array_slice($vals, 0, 20)), fn($v) => $v !== ''));
                $vals && $when[$k] = $vals;
            }
        }
        $when && $o['when'] = $when;
    }
    return $o;
}

/**
 * Blocurile după modificări: {blockId: bloc | {hidden: true}}; blocurile adăugate au `after` (blocul după care stau).
 * Ordinea: blocul din șablon (sau înlocuitorul lui), apoi blocurile adăugate după el, în ordinea adăugării.
 */
function ppwr_merge(array $blocks, array $ov): array
{
    $added = [];
    foreach ($ov as $id => $b) {
        if (isset($b['after'])) {
            $added[$b['after']][] = $b + ['id' => $id];
        }
    }
    $out = [];
    $emit = function (array $b, string $source) use (&$emit, &$out, $ov, $added) {
        $id = $b['id'];
        if (isset($ov[$id]) && !isset($ov[$id]['after'])) {
            if (!empty($ov[$id]['hidden'])) {
                $out[] = ['id' => $id, 't' => 'hidden', 'source' => 'override'];
            } else {
                $out[] = array_diff_key($ov[$id], ['after' => 1]) + ['id' => $id, 'source' => 'override'];
            }
        } else {
            $out[] = $b + ['source' => $source];
        }
        foreach ($added[$id] ?? [] as $a) {
            if (!empty($a['hidden'])) {
                continue;
            }
            $emit(array_diff_key($a, ['after' => 1]), 'added');
        }
    };
    foreach ($blocks as $b) {
        $emit($b, $b['source'] ?? 'template');
    }
    return $out;
}

/** Condiția blocului: fiecare câmp din `when` are una dintre valorile date (ex. material HDPE, standard 202). */
function ppwr_when_ok(array $b, array $fields): bool
{
    foreach ($b['when'] ?? [] as $k => $vals) {
        if (!in_array((string)($fields[$k] ?? ''), array_map('strval', $vals), true)) {
            return false;
        }
    }
    return true;
}

// ——— Produsele din platformă și dosarele ————————————————————————————————————————————————————————————————

/** Produsul aparține categoriei? (familia, familia flexibilă, standardul gâtului) */
function ppwr_match(array $c, array $p): bool
{
    $m = $c['match'] ?? [];
    if ($p['family'] !== ($m['family'] ?? '')) {
        return false;
    }
    if (array_key_exists('flexFamilyId', $m) && ($p['flex']['familyId'] ?? null) !== $m['flexFamilyId']) {
        return false;
    }
    if (isset($m['neck']) && !preg_match('~' . str_replace('~', '\~', $m['neck']) . '~u', trim((string)($p['neck'] ?? '')))) {
        return false;
    }
    return true;
}

/**
 * Produsele categoriilor, din ediția activă (publicată) și, pentru produsele încă nepublicate, din ediția de lucru
 * (responsabilul poate pregăti documentația înainte de activare). Cu dimensiunile și greutatea rolei calculate.
 */
function ppwr_platform_products(?string $cat = null): array
{
    if (!isset($GLOBALS['ppwr_platform'])) {
        $all = [];
        $ids = array_values(array_unique(array_filter([setting('active_edition'), setting('working_edition_v2')])));
        foreach ($ids as $n => $edId) {
            try {
                [, $engine] = edition_engine($edId);
            } catch (Throwable) {
                continue;
            }
            $s = $engine->s;
            $fs = $s['flexSettings'] ?? null;
            foreach (ppwr_categories() as $c) {
                foreach ($s['products'] ?? [] as $p) {
                    if (isset($all[$p['id']]) || !ppwr_match($c, $p)) {
                        continue;
                    }
                    $rec = ['id' => $p['id'], 'cat' => $c['id'], 'name' => $p['name'], 'active' => (bool)$p['active'], 'draft' => $n > 0 && count($ids) > 1];
                    if ($p['family'] === 'film') {
                        $f = $p['flex'] ?? [];
                        $roll = null;
                        try {
                            $fam = $fs ? flex_family($fs, $f['familyId'] ?? null) : null;
                            if ($fam && ($f['piecesPerRoll'] ?? null)) {
                                $geo = flex_geometry($fs, $fam, $f);
                                $roll = $geo['rollKg'] ? round($geo['rollKg'] * 1000) : null;
                            }
                        } catch (Throwable) {
                            $roll = null;
                        }
                        $rec += ['width' => $f['widthMm'] ?? null, 'length' => $f['lengthMm'] ?? null, 'gusset' => ($f['sideGussetMm'] ?? 0) ?: null,
                            'thickness' => $f['thicknessUm'] ?? null, 'bagsPerRoll' => $f['piecesPerRoll'] ?? null, 'rollWeight' => $roll,
                            'printed' => !empty($f['printed']), 'guess' => ppwr_bag_guess($p['name'], $f, $fs ?? [])];
                    } else {
                        $neck = trim((string)($p['neck'] ?? ''));
                        $rec += ['volumeMl' => $p['volumeMl'] ?? null, 'neck' => $neck, 'standard' => preg_match('/(\d{3})/', $neck, $m) ? $m[1] : null,
                            'grams' => $p['grams'] ?? null];
                    }
                    $all[$p['id']] = $rec;
                }
            }
        }
        $GLOBALS['ppwr_platform'] = $all;
    }
    return $cat === null ? $GLOBALS['ppwr_platform'] : array_filter($GLOBALS['ppwr_platform'], fn($p) => $p['cat'] === $cat);
}

function ppwr_dossiers(): array
{
    return $GLOBALS['ppwr_dossiers'] ??= ppwr_all('dos');
}

function ppwr_dossier(string $pid): ?array
{
    return ppwr_id_ok($pid) ? (ppwr_dossiers()[$pid] ?? null) : null;
}

function ppwr_dossier_put(array $d): void
{
    ppwr_put('dos:' . $d['id'], $d);
    $GLOBALS['ppwr_dossiers'][$d['id']] = $d;
}

function ppwr_has_revisions(array $d): bool
{
    foreach (ppwr_types($d['cat']) as $t) {
        if (!empty($d['docs'][$t]['revisions'])) {
            return true;
        }
    }
    return false;
}

/** Câmpurile efective: valorile din dosar, completate cu cele din produsul din platformă și cu valorile implicite. */
function ppwr_fields(array $d, ?array $platform = null): array
{
    $platform ??= ppwr_platform_products()[$d['id']] ?? [];
    $defs = ppwr_field_defs($d['cat']);
    $f = $d['fields'] ?? [];
    foreach ($defs as $k => $def) {
        if (($f[$k] ?? null) === null && isset($def['platform']) && ($platform[$def['platform']] ?? null) !== null) {
            $f[$k] = $platform[$def['platform']];
        }
        if (($f[$k] ?? null) === null && array_key_exists('default', $def)) {
            $f[$k] = $def['default'];
        }
    }
    if (isset($defs['virgin'])) {
        $pcr = (float)($f['pcr'] ?? 0);
        $pir = (float)($f['pir'] ?? 0);
        $f['virgin'] = $f['virgin'] ?? max(0, 100 - $pcr - $pir);
    }
    if (isset($defs['unitsPerPallet']) && ($f['unitsPerPallet'] ?? null) === null && is_numeric($f['unitsPerBox'] ?? null) && is_numeric($f['boxesPerPallet'] ?? null)) {
        $f['unitsPerPallet'] = (int)round($f['unitsPerBox'] * $f['boxesPerPallet']);
    }
    return $f;
}

/** Valoarea unui câmp, verificată după definiția lui din categorie. */
function ppwr_field_value(array $def, mixed $v): mixed
{
    switch ($def['type']) {
        case 'text':
            return mb_substr(trim(clean_text((string)$v)), 0, (int)($def['max'] ?? 120));
        case 'select':
            $ok = array_map(fn($o) => (string)$o[0], $def['options']);
            in_array((string)$v, $ok, true) || fail($def['label'] . ': valoare necunoscută.');
            return (string)$v;
        case 'image':
            return ppwr_image_ref($v);
        case 'percent':
        case 'num':
            if (!is_numeric($v) || (float)$v < 0 || (float)$v > ($def['type'] === 'percent' ? 100 : 100000)) {
                fail($def['label'] . ': valoare numerică invalidă' . ($def['type'] === 'percent' ? ' (între 0 și 100).' : '.'));
            }
            return $v + 0;
    }
    fail('Câmp necunoscut.');
}

/** Cheia produsului în cod (ex. 202-250 → FP-202-250), după modelul categoriei. */
function ppwr_key(array $cat, array $f): ?string
{
    if (($cat['codeStyle'] ?? 'index') !== 'key') {
        return null;
    }
    $miss = false;
    $k = preg_replace_callback('/\{(\w+)\}/', function ($m) use ($f, &$miss) {
        $v = $f[$m[1]] ?? null;
        if ($v === null || $v === '') {
            $miss = true;
            return '';
        }
        return is_numeric($v) ? (string)($v + 0) : (string)$v;
    }, $cat['keyPattern'] ?? '{index}');
    $k = strtoupper((string)preg_replace('/[^A-Za-z0-9-]+/', '', $k));
    return $miss || $k === '' ? null : mb_substr($k, 0, 24);
}

function ppwr_dossier_save(array $u, array $b): array
{
    ppwr_need($u, 'edit');
    $pid = (string)($b['productId'] ?? '');
    $platform = ppwr_platform_products();
    $cur = ppwr_dossier($pid);
    if (!$cur && !isset($platform[$pid])) {
        fail('Produsul nu există în platformă sau nu face parte dintr-o categorie cu documentație.');
    }
    $catId = $cur['cat'] ?? $platform[$pid]['cat'];
    $cat = ppwr_category($catId);
    $defs = ppwr_field_defs($catId);
    $d = $cur ?? ['id' => $pid, 'cat' => $catId, 'index' => null, 'key' => null, 'fields' => [], 'docs' => [], 'createdAt' => ppwr_now(),
        'createdBy' => ['id' => $u['id'], 'name' => $u['name']]];
    $all = ppwr_dossiers();
    if (array_key_exists('index', $b) && $b['index'] !== null) {
        $idx = (int)$b['index'];
        if ($idx < 1 || $idx > 999) {
            fail('Numărul produsului în familie: între 1 și 999.');
        }
        foreach ($all as $o) {
            if ($o['id'] !== $pid && $o['cat'] === $catId && (int)$o['index'] === $idx) {
                fail('Numărul ' . $idx . ' este folosit deja de alt produs din familie.');
            }
        }
        if ($cur && (int)$cur['index'] !== $idx && ppwr_has_revisions($cur) && ($cat['codeStyle'] ?? 'index') === 'index') {
            fail('Numărul produsului nu se mai schimbă după emiterea documentelor (codul emis rămâne valabil).');
        }
        $d['index'] = $idx;
    }
    if ($d['index'] === null) {
        $used = array_map(fn($o) => (int)$o['index'], array_filter($all, fn($o) => $o['cat'] === $catId));
        $d['index'] = $used ? max($used) + 1 : 1;
    }
    $f = $d['fields'];
    foreach ($b['fields'] ?? [] as $k => $v) {
        if (!isset($defs[$k])) {
            continue;
        }
        if ($v === null || $v === '') {
            unset($f[$k]);
            continue;
        }
        $f[$k] = ppwr_field_value($defs[$k], $v);
    }
    if (isset($defs['pcr'])) {
        if (((float)($f['pcr'] ?? 0)) + ((float)($f['pir'] ?? 0)) > 100.0001) {
            fail('PCR + PIR nu pot depăși 100%.');
        }
        if (isset($f['virgin']) && abs((float)$f['virgin'] + (float)($f['pcr'] ?? 0) + (float)($f['pir'] ?? 0) - 100) > 0.01) {
            fail('Material virgin + PCR + PIR trebuie să însumeze 100%.');
        }
    }
    $d['fields'] = $f;
    // Codul pe cheie (ex. FP-202-250): se recalculează până la prima emitere, apoi rămâne fix.
    if (($cat['codeStyle'] ?? 'index') === 'key' && !ppwr_has_revisions($d)) {
        $key = ppwr_key($cat, ppwr_fields($d, $platform[$pid] ?? []));
        foreach ($all as $o) {
            if ($key !== null && $o['id'] !== $pid && $o['cat'] === $catId && ($o['key'] ?? null) === $key) {
                fail('Codul ' . $key . ' este folosit deja de alt produs din categorie (alt dosar are aceleași date).');
            }
        }
        $d['key'] = $key;
    }
    $d['updatedAt'] = ppwr_now();
    ppwr_dossier_put($d);
    audit($u, 'Documentație · dosar', ppwr_values($d, null)['name']);
    return ['ok' => true, 'dossier' => ppwr_dossier_view($d)];
}

/** Dosarele pentru toate produsele categoriei care nu au încă dosar, cu datele din modelele categoriei (unde se potrivesc). */
function ppwr_dossier_bulk(array $u, array $b): array
{
    ppwr_need($u, 'edit');
    $cat = ppwr_category((string)($b['cat'] ?? ''));
    $made = [];
    $defs = ppwr_field_defs($cat['id']);
    $keyStyle = ($cat['codeStyle'] ?? 'index') === 'key';
    // Întâi produsele care se potrivesc cu un model (își păstrează numărul din fișele vechi), apoi celelalte (numere noi, după modele).
    $todo = [];
    foreach (ppwr_platform_products($cat['id']) as $p) {
        if (!ppwr_dossier($p['id'])) {
            $todo[] = [$p, ppwr_preset_for($cat, $p)];
        }
    }
    usort($todo, fn($a, $b) => ($a[1] === null) <=> ($b[1] === null));
    $reserved = max(array_merge([0], array_map(fn($pr) => (int)($pr['index'] ?? 0), $cat['presets'] ?? [])));
    foreach ($todo as [$p, $preset]) {
        if (!$preset && $keyStyle) {
            continue;
        }
        $fields = array_intersect_key($preset ?? ($p['guess'] ?? []), $defs);
        $index = null;
        if (!$keyStyle) {
            $used = array_map(fn($o) => (int)$o['index'], array_filter(ppwr_dossiers(), fn($o) => $o['cat'] === $cat['id']));
            $index = isset($preset['index']) && !in_array((int)$preset['index'], $used, true) ? (int)$preset['index'] : max(array_merge($used, [$reserved])) + 1;
        }
        $r = ppwr_dossier_save($u, ['productId' => $p['id'], 'fields' => $fields] + ($index !== null ? ['index' => $index] : []));
        $made[] = $r['dossier']['id'];
    }
    return ['ok' => true, 'created' => count($made)];
}

/**
 * Modelul categoriei care se potrivește produsului: standard + volum la doze; la saci (2.20.1) capacitatea și culoarea
 * deduse din denumirea produsului și din rețetă (de ex. „Sac menajer 35L negru”, rețeta rLDPE Negru). null dacă nu există.
 */
function ppwr_preset_for(array $cat, array $p): ?array
{
    $g = $p['guess'] ?? [];
    foreach ($cat['presets'] ?? [] as $pr) {
        if (isset($pr['standard'], $pr['volume']) && (string)$pr['standard'] === (string)($p['standard'] ?? '') && (float)$pr['volume'] === (float)($p['volumeMl'] ?? -1)) {
            return $pr;
        }
        if (isset($pr['capacity'], $pr['color'], $g['capacity'], $g['color']) && (float)$pr['capacity'] === (float)$g['capacity']
            && clean_fold((string)$pr['color']) === clean_fold((string)$g['color'])) {
            return $pr;
        }
    }
    return null;
}

/** Capacitatea, culoarea și materialul unui sac, deduse din denumire și din rețeta produsului (pot lipsi). */
function ppwr_bag_guess(string $name, array $flex, array $fs): array
{
    $out = [];
    $n = clean_fold($name);
    if (preg_match('/(\d{2,3})\s*(l|litri)\b/u', $n, $m)) {
        $out['capacity'] = (int)$m[1];
    }
    $recipe = null;
    foreach ($fs['recipes'] ?? [] as $r) {
        if (($r['id'] ?? null) === ($flex['recipeId'] ?? null)) {
            $recipe = $r;
        }
    }
    $colors = ['negru' => 'Negru', 'neagra' => 'Negru', 'negri' => 'Negru', 'negre' => 'Negru', 'black' => 'Negru',
        'albastru' => 'Albastru', 'albastra' => 'Albastru', 'albastri' => 'Albastru', 'albastre' => 'Albastru', 'blue' => 'Albastru',
        'galben' => 'Galben', 'galbena' => 'Galben', 'galbeni' => 'Galben', 'galbene' => 'Galben', 'yellow' => 'Galben', 'maro' => 'Maro', 'brown' => 'Maro',
        'rosu' => 'Roșu', 'rosie' => 'Roșu', 'rosii' => 'Roșu', 'red' => 'Roșu', 'verde' => 'Verde', 'verzi' => 'Verde', 'green' => 'Verde', 'gri' => 'Gri', 'grey' => 'Gri',
        'transparent' => 'Transparent', 'transparenti' => 'Transparent', 'alb' => 'Alb', 'alba' => 'Alb', 'albi' => 'Alb', 'albe' => 'Alb', 'white' => 'Alb'];
    foreach ([$n, clean_fold((string)($recipe['name'] ?? ''))] as $txt) {
        foreach ($colors as $w => $c) {
            if (preg_match('/\b' . $w . '\b/u', $txt)) {
                $out['color'] ??= $c;
            }
        }
    }
    $mats = $recipe['materials'] ?? $flex['materials'] ?? [];
    usort($mats, fn($a, $b) => ($b['pct'] ?? 0) <=> ($a['pct'] ?? 0));
    $main = $mats[0]['materialId'] ?? null;
    $map = ['hdpe' => 'HDPE', 'ldpe' => 'LDPE', 'lldpe' => 'LDPE', 'ldpe-rec' => 'rLDPE', 'rldpe-color' => 'rLDPE', 'rldpe-black' => 'rLDPE', 'pp' => 'PP'];
    if ($main && isset($map[$main])) {
        $out['material'] = $map[$main];
    } elseif ($main) {
        foreach ($fs['materials'] ?? [] as $m) {
            if ($m['id'] === $main && preg_match('/\b(r?)(hdpe|ldpe|pp)\b/iu', (string)$m['name'], $mm)) {
                $out['material'] = ($mm[1] ? 'r' : '') . strtoupper($mm[2]);
            }
        }
    }
    return $out;
}

function ppwr_dossier_delete(array $u, array $b): array
{
    ppwr_need($u, 'edit');
    $d = ppwr_dossier((string)($b['productId'] ?? '')) ?? fail('Dosarul nu există.', 404);
    if (ppwr_has_revisions($d)) {
        fail('Dosarul are documente emise și nu se șterge (documentele emise rămân valabile). Puteți dezactiva produsul din politica comercială.');
    }
    sql('DELETE FROM settings WHERE `key`=?', PPWR . 'dos:' . $d['id']);
    unset($GLOBALS['ppwr_dossiers'][$d['id']]);
    audit($u, 'Documentație · dosar șters', $d['id']);
    return ['ok' => true];
}

// ——— Valorile câmpurilor automate ——————————————————————————————————————————————————————————————————————

function ppwr_material_base(string $m): string
{
    return ltrim($m, 'r');
}

function ppwr_codes(array $d): array
{
    $cat = ppwr_category($d['cat']);
    $out = [];
    foreach ($cat['typeInfo'] as $t => $ti) {
        if (($cat['codeStyle'] ?? 'index') === 'key') {
            $out[$t] = $ti['code'] . '-' . ($d['key'] ?? '…') . $ti['suffix'];
        } else {
            $out[$t] = $ti['code'] . '-' . $cat['familyCode'] . '-' . str_pad((string)(int)$d['index'], 2, '0', STR_PAD_LEFT) . $ti['suffix'];
        }
    }
    return $out;
}

/** Numele documentului: cel scris în dosar sau cel format după modelul categoriei ({camp}, {camp|upper}). */
function ppwr_doc_name(array $cat, array $f, string $lang = 'ro'): string
{
    if (($f['docName'] ?? '') !== '') {
        return $f['docName'];
    }
    return preg_replace_callback('/\{(\w+)(\|upper)?\}/', function ($m) use ($f, $lang) {
        $v = $f[$m[1]] ?? null;
        if ($v === null || $v === '') {
            return '…';
        }
        $s = is_numeric($v) ? ppwr_num($v, 2, $lang) : (string)$v;
        return !empty($m[2]) ? mb_strtoupper($s) : $s;
    }, $cat['namePattern']);
}

/**
 * Valorile câmpurilor automate ({{...}}) pentru un document. $reports: rapoartele aplicabile (lista completă).
 * Bifele {{chk:camp=valoare}} și condițiile blocurilor folosesc valorile brute („_camp”).
 */
function ppwr_values(array $d, ?array $reports, array $extra = []): array
{
    $cat = ppwr_category($d['cat']);
    $defs = ppwr_field_defs($d['cat']);
    $lang = $extra['lang'] ?? 'ro';
    $f = $extra['fields'] ?? ppwr_fields($d);
    $cfg = $extra['cfg'] ?? ppwr_cfg();
    $v = ['name' => ppwr_doc_name($cat, $f, $lang)];
    foreach (ppwr_codes($d) as $t => $code) {
        $v['code' . ucfirst($t)] = $code;
    }
    foreach ($defs as $k => $def) {
        $raw = $f[$k] ?? null;
        if ($def['type'] === 'image') {
            continue;
        }
        $v['_' . $k] = $raw === null ? '' : (string)$raw;
        if ($k === 'docName') {
            continue;
        }
        $v[$k] = in_array($def['type'], ['num', 'percent'], true) ? ppwr_num($raw, 2, $lang) : ($raw === null || $raw === '' ? '…' : (string)$raw);
    }
    if (isset($defs['material'])) {
        $m = (string)($f['material'] ?? '');
        $pcr = (float)($f['pcr'] ?? 0);
        $pir = (float)($f['pir'] ?? 0);
        $codesMat = ['PET' => '01', 'HDPE' => '02', 'LDPE' => '04', 'PP' => '05'];
        $base = ppwr_material_base($m);
        $v += ['materialBase' => $base !== '' ? $base : '…',
            'materialCode' => $base !== '' ? $base . (str_starts_with($m, 'r') ? '(r)' : '') . '-' . ($codesMat[$base] ?? '—') : '—',
            'rawSource' => $pcr + $pir > 0 ? 'producătorul de regranulat' : 'producătorul de granule', 'recycled' => ppwr_num($pcr + $pir, 2, $lang)];
    }
    if (isset($defs['palletWeight'])) {
        // 2.20.1: greutatea paletului pe produs (în locul listei cu toate capacitățile din fișele vechi).
        $pw = $f['palletWeight'] ?? null;
        $v['palletWeightText'] = is_numeric($pw) && (float)$pw > 0 ? ppwr_num($pw, 0, $lang) . ' kg' : ($lang === 'en' ? 'agreed on order' : 'se stabilește la comandă');
    }
    $v += [
        'companyName' => $cfg['company']['name'], 'companyAddress' => $cfg['company']['address'], 'companyCountry' => $cfg['company']['country'],
        'companyCui' => $cfg['company']['cui'], 'contact' => $cfg['company']['contact'],
        'signerName' => $cfg['docSigner']['name'], 'signerFunction' => $cfg['docSigner']['function'], 'place' => $cfg['place'],
        'rev' => $extra['rev'] ?? '—', 'date' => isset($extra['date']) ? ppwr_date($extra['date']) : '—',
        'clientName' => $extra['clientName'] ?? '',
    ];
    foreach (PPWR_KINDS as $k => $_) {
        $refs = [];
        foreach ($reports ?? [] as $r) {
            foreach ($r['analyses'] as $a) {
                if ($a['kind'] === $k) {
                    $refs[$r['id']] = $r['lab'] . ', raport de încercare nr. ' . $r['number'] . ' din ' . ppwr_date($r['date'] . 'T12:00:00Z')
                        . ($r['method'] !== '' ? ' (' . $r['method'] . ')' : '');
                    break;
                }
            }
        }
        $v['report:' . $k] = $refs ? implode('; ', $refs) : '—';
    }
    return $v;
}

// ——— Rapoartele de încercări (doar categoriile PPWR) ————————————————————————————————————————————————————

/**
 * 2.20.1: rapoartele de încercări primite (IBA București), livrate cu platforma ca PDF-uri originale (aceiași octeți) și
 * înregistrate o singură dată, la prima folosire. Datele (număr, dată, analize, metodă, probă) sunt cele din rapoarte.
 */
const PPWR_SEED_REPORTS = [
    ['id' => 'iba-1103', 'number' => '1103', 'date' => '2024-03-13', 'file' => 'Raport_IBA_1103_metale_grele_HDPE.pdf', 'annex' => [],
        'title' => 'Pungi, saci, folii, huse, folii termocontractibile HDPE – conținut de metale grele', 'method' => 'spectrometrie ICP-MS',
        'analyses' => [['heavy_metals', 'Conținut de metale grele în produsul finit (Pb, Cd, Cr; suma < 100 ppm)', '2024-03-12']],
        'materials' => ['HDPE', 'rHDPE'],
        'note' => 'Proba: pungi HDPE albastre (cod probă 0668). Se aplică sacilor din HDPE; pentru sacul alb este recomandată și o încercare pe o probă albă (pigmentul diferă).'],
    ['id' => 'iba-1166', 'number' => '1166', 'date' => '2024-03-18', 'file' => 'Raport_IBA_1166_migrare_HDPE.pdf', 'annex' => [],
        'title' => 'Pungi, saci, folii, huse, folii termocontractibile HDPE – migrare globală, organoleptice, migrare specifică', 'method' => 'SR EN 1186-7:2003, SR EN 1186-2:2003',
        'analyses' => [['migration', 'Migrare globală de componenți (10 zile la 40 °C)', '2024-03-16'], ['organoleptic', 'Modificări organoleptice', '2024-03-11'],
            ['other', 'Migrare specifică de metale și migrare colorant', '2024-03-12']],
        'materials' => ['HDPE', 'rHDPE'],
        'note' => 'Proba: pungi HDPE albastre (cod probă 0668). Se aplică sacilor din HDPE; pentru sacul alb este recomandată și o încercare pe o probă albă (pigmentul diferă).'],
    ['id' => 'iba-1104', 'number' => '1104', 'date' => '2024-03-13', 'file' => 'Raport_IBA_1104_metale_grele_LDPE.pdf', 'annex' => [],
        'title' => 'Pungi, saci, folii, huse, folii termocontractibile LDPE – conținut de metale grele', 'method' => 'spectrometrie ICP-MS',
        'analyses' => [['heavy_metals', 'Conținut de metale grele în produsul finit (Pb, Cd, Cr; suma < 100 ppm)', '2024-03-12']],
        'materials' => ['LDPE', 'rLDPE'],
        'note' => 'Proba: pungi LDPE transparente (cod probă 0669). Se aplică sacilor din LDPE și rLDPE.'],
    ['id' => 'iba-1167', 'number' => '1167', 'date' => '2024-03-18', 'file' => 'Raport_IBA_1167_migrare_LDPE.pdf', 'annex' => [],
        'title' => 'Pungi, saci, folii, huse, folii termocontractibile LDPE – migrare globală, organoleptice, migrare specifică', 'method' => 'SR EN 1186-7:2003, SR EN 1186-2:2003',
        'analyses' => [['migration', 'Migrare globală de componenți (10 zile la 40 °C)', '2024-03-16'], ['organoleptic', 'Modificări organoleptice', '2024-03-11'],
            ['other', 'Migrare specifică de metale și migrare colorant', '2024-03-12']],
        'materials' => ['LDPE', 'rLDPE'],
        'note' => 'Proba: pungi LDPE transparente (cod probă 0669). Se aplică sacilor din LDPE și rLDPE.'],
    ['id' => 'iba-4659', 'number' => '4659', 'date' => '2026-10-05', 'file' => 'Raport_IBA_4659_PFAS.pdf', 'annex' => ['Raport_IBA_4659_Anexa_1_PFAS.pdf'],
        'title' => 'Ambalaje flexibile din PE – conținut de substanțe polifluoroalchilice (PFAS, PPWR)', 'method' => 'DIN EN 17681-1:2025-06, DIN EN 17681-2:2022-11',
        'analyses' => [['pfas', 'Conținut PFAS – analiză țintită, 47 de compuși (anexa 1), nedetectabil (< 0,01 mg/kg)', '2026-09-30']],
        'materials' => ['HDPE', 'rHDPE', 'LDPE', 'rLDPE'],
        'note' => 'Proba: saci PE transparenți, neimprimați (cod probă 2592). Fluorul total nu a fost determinat în acest raport.'],
];

function ppwr_seed_reports(): void
{
    $seed = ppwr_get('seed', []);
    if (($seed['reports'] ?? 0) >= 1) {
        return;
    }
    atomic(function () {
        $seed = ppwr_get('seed', []);
        if (($seed['reports'] ?? 0) >= 1) {
            return;
        }
        $cats = array_keys(array_filter(ppwr_categories(), fn($c) => $c['kind'] === 'ppwr'));
        foreach (PPWR_SEED_REPORTS as $s) {
            if (ppwr_get('rep:' . $s['id']) || !ppwr_res_meta('res:' . $s['file'])) {
                continue;
            }
            ppwr_put('rep:' . $s['id'], ['id' => $s['id'], 'createdAt' => ppwr_now(), 'createdBy' => ['id' => '', 'name' => 'ELECTRIC (livrat cu platforma)'],
                'lab' => 'IBA București', 'number' => $s['number'], 'date' => $s['date'], 'title' => $s['title'], 'method' => $s['method'],
                'analyses' => array_map(fn($a) => ['kind' => $a[0], 'name' => $a[1], 'date' => $a[2]], $s['analyses']), 'categories' => $cats,
                'materials' => $s['materials'], 'fileId' => 'res:' . $s['file'], 'annexFileIds' => array_map(fn($f) => 'res:' . $f, $s['annex']),
                'active' => true, 'note' => $s['note'], 'seed' => true, 'updatedAt' => ppwr_now()]);
        }
        ppwr_put('seed', array_replace($seed, ['reports' => 1]));
    });
}

function ppwr_reports(): array
{
    ppwr_seed_reports();
    $all = ppwr_all('rep');
    uasort($all, fn($a, $b) => strcmp($b['date'], $a['date']) ?: strcmp($a['number'], $b['number']));
    return $all;
}

/** Rapoartele active valabile pentru produs: aceeași categorie și materialul produsului (fără materiale = toate). */
function ppwr_reports_for(string $cat, string $material, ?array $all = null): array
{
    if (ppwr_category($cat)['kind'] !== 'ppwr') {
        return [];
    }
    $out = [];
    foreach ($all ?? ppwr_reports() as $r) {
        if (!($r['active'] ?? true) || !in_array($cat, $r['categories'], true)) {
            continue;
        }
        if ($r['materials'] && !in_array($material, $r['materials'], true)) {
            continue;
        }
        $out[] = $r;
    }
    return $out;
}

function ppwr_report_save(array $u, array $b): array
{
    ppwr_need($u, 'edit');
    $id = (string)($b['id'] ?? '');
    $cur = $id !== '' ? (ppwr_id_ok($id) ? ppwr_get('rep:' . $id) : null) : null;
    if ($id !== '' && !$cur) {
        fail('Raportul nu există.', 404);
    }
    $lab = mb_substr(trim(clean_text((string)($b['lab'] ?? ''))), 0, 120);
    $number = mb_substr(trim(clean_text((string)($b['number'] ?? ''))), 0, 40);
    $date = (string)($b['date'] ?? '');
    if ($lab === '' || $number === '' || !preg_match('/^\d{4}-\d{2}-\d{2}$/D', $date)) {
        fail('Completați laboratorul, numărul și data raportului.');
    }
    $analyses = [];
    foreach (array_slice(is_array($b['analyses'] ?? null) ? $b['analyses'] : [], 0, 20) as $a) {
        $kind = (string)($a['kind'] ?? '');
        if (!isset(PPWR_KINDS[$kind])) {
            fail('Tip de analiză necunoscut.');
        }
        $name = mb_substr(trim(clean_text((string)($a['name'] ?? ''))), 0, 120) ?: PPWR_KINDS[$kind];
        $adate = (string)($a['date'] ?? '');
        $analyses[] = ['kind' => $kind, 'name' => $name, 'date' => preg_match('/^\d{4}-\d{2}-\d{2}$/D', $adate) ? $adate : null];
    }
    if (!$analyses) {
        fail('Alegeți cel puțin o analiză din raport.');
    }
    $ppwrCats = array_keys(array_filter(ppwr_categories(), fn($c) => $c['kind'] === 'ppwr'));
    $cats = array_values(array_intersect(is_array($b['categories'] ?? null) ? $b['categories'] : [], $ppwrCats));
    if (!$cats) {
        fail('Alegeți categoria de produse pentru care este valabil raportul.');
    }
    $materials = array_values(array_intersect(is_array($b['materials'] ?? null) ? $b['materials'] : [], PPWR_MATERIALS));
    $fileId = (string)($b['fileId'] ?? ($cur['fileId'] ?? ''));
    $file = ppwr_id_ok($fileId) ? ppwr_file_meta($fileId) : null;
    if (!$file || $file['mime'] !== 'application/pdf') {
        fail('Încărcați raportul în format PDF (fișierul original de la laborator).');
    }
    // Fișierul raportului nu se schimbă după salvare: un raport nou = o înregistrare nouă.
    if ($cur && $cur['fileId'] !== $fileId && ppwr_report_used($cur['id'])) {
        fail('Raportul este folosit în documente emise; fișierul lui nu se înlocuiește. Adăugați raportul nou ca înregistrare separată.');
    }
    $annex = [];
    foreach (array_slice(is_array($b['annexFileIds'] ?? null) ? $b['annexFileIds'] : [], 0, 5) as $aid) {
        $af = ppwr_id_ok($aid) ? ppwr_file_meta($aid) : null;
        $af && $af['mime'] === 'application/pdf' && $annex[] = $aid;
    }
    $r = $cur ?? ['id' => uuid(), 'createdAt' => ppwr_now(), 'createdBy' => ['id' => $u['id'], 'name' => $u['name']]];
    $r = array_replace($r, ['lab' => $lab, 'number' => $number, 'date' => $date, 'title' => mb_substr(trim(clean_text((string)($b['title'] ?? ''))), 0, 200),
        'method' => mb_substr(trim(clean_text((string)($b['method'] ?? ''))), 0, 200), 'analyses' => $analyses, 'categories' => $cats,
        'materials' => $materials, 'fileId' => $fileId, 'annexFileIds' => $annex, 'active' => ($b['active'] ?? true) !== false,
        'note' => mb_substr(trim(clean_text((string)($b['note'] ?? ''))), 0, 500), 'updatedAt' => ppwr_now()]);
    ppwr_put('rep:' . $r['id'], $r);
    audit($u, 'Documentație · raport de încercări', $r['lab'] . ' nr. ' . $r['number']);
    return ['ok' => true, 'report' => $r, 'affected' => ppwr_reports_pending()];
}

function ppwr_report_used(string $id): bool
{
    foreach (ppwr_dossiers() as $d) {
        foreach (ppwr_types($d['cat']) as $t) {
            foreach ($d['docs'][$t]['revisions'] ?? [] as $r) {
                if (in_array($id, $r['inputs']['reportIds'] ?? [], true)) {
                    return true;
                }
            }
            foreach ($d['docs'][$t]['clients'] ?? [] as $cv) {
                foreach ($cv['revisions'] ?? [] as $r) {
                    if (in_array($id, $r['inputs']['reportIds'] ?? [], true)) {
                        return true;
                    }
                }
            }
        }
    }
    return false;
}

function ppwr_report_delete(array $u, array $b): array
{
    ppwr_need($u, 'edit');
    $r = ppwr_id_ok($b['id'] ?? null) ? ppwr_get('rep:' . $b['id']) : null;
    $r || fail('Raportul nu există.', 404);
    if (ppwr_report_used($r['id'])) {
        fail('Raportul apare în documente emise. Îl puteți retrage (inactiv): nu se mai folosește în reviziile noi, iar documentele vechi rămân neschimbate.');
    }
    sql('DELETE FROM settings WHERE `key`=?', PPWR . 'rep:' . $r['id']);
    audit($u, 'Documentație · raport șters', $r['lab'] . ' nr. ' . $r['number']);
    return ['ok' => true];
}

// ——— Fișiere —————————————————————————————————————————————————————————————————————————————————————

function ppwr_files_dir(): string
{
    $d = $GLOBALS['data_dir'] . '/ppwr';
    if (!is_dir($d) && !mkdir($d, 0700, true) && !is_dir($d)) {
        fail('Folderul fișierelor de documentație nu poate fi creat (drepturi de scriere în folderul de date).', 500);
    }
    return $d;
}

/** Fișierele livrate cu platforma: res:<nume> din resources/ppwr-res (poze, catalog, fișele aparatelor). */
function ppwr_res_meta(string $id): ?array
{
    $name = substr($id, 4);
    if (!preg_match('/^[A-Za-z0-9_.-]{1,80}$/D', $name) || str_contains($name, '..')) {
        return null;
    }
    $p = resource_path('ppwr-res/' . $name);
    if (!is_file($p)) {
        return null;
    }
    $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
    $mime = ['pdf' => 'application/pdf', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png'][$ext] ?? null;
    return $mime ? ['id' => $id, 'name' => $name, 'mime' => $mime, 'size' => filesize($p), 'res' => true, 'createdAt' => '2026-10-14T00:00:00Z',
        'uploader' => ['id' => '', 'name' => 'ELECTRIC']] : null;
}

/** Metadatele unui fișier (încărcat sau livrat cu platforma), fără cale; null dacă nu există. */
function ppwr_file_meta(string $id): ?array
{
    if (str_starts_with($id, 'res:')) {
        return ppwr_res_meta($id);
    }
    return ppwr_id_ok($id) ? ppwr_get('file:' . $id) : null;
}

/** Încărcare pe bucăți de 3 MB: {name, size, total, index, uploadId, data, purpose}. PDF, JPG sau PNG, până la 30 MB. */
function ppwr_file_upload(array $u, array $b): array
{
    ppwr_need($u, 'edit');
    $dir = ppwr_files_dir();
    $total = (int)($b['total'] ?? 1);
    $index = (int)($b['index'] ?? 0);
    $purpose = in_array($b['purpose'] ?? '', ['report', 'photo', 'signature', 'stamp', 'image', 'general'], true) ? $b['purpose'] : 'report';
    if ($total < 1 || $total > (int)ceil(PPWR_FILE_MAX / PPWR_CHUNK) || $index < 0 || $index >= $total) {
        fail('Încărcarea nu este validă.');
    }
    $bytes = base64_decode((string)($b['data'] ?? ''), true);
    if ($bytes === false || $bytes === '' || strlen($bytes) > PPWR_CHUNK) {
        fail('Fișierul nu a fost primit complet.');
    }
    if ($index === 0) {
        $size = (int)($b['size'] ?? 0);
        if ($size < 1 || $size > PPWR_FILE_MAX) {
            fail('Fișierul depășește 30 MB.');
        }
        foreach (glob($dir . '/tmp-*') ?: [] as $old) {
            @filemtime($old) < time() - 86400 && @unlink($old);
        }
        $id = bin2hex(random_bytes(16));
        $meta = ['name' => mb_substr(trim((string)preg_replace('/[^\pL\pN\s.\-_()]/u', '_', basename((string)($b['name'] ?? 'fisier')))), 0, 180) ?: 'fisier',
            'size' => $size, 'total' => $total, 'next' => 1, 'user' => $u['id'], 'purpose' => $purpose];
        file_put_contents($dir . '/tmp-' . $id, $bytes, LOCK_EX) === strlen($bytes) || fail('Fișierul nu a putut fi salvat pe server.', 500);
    } else {
        $id = (string)($b['uploadId'] ?? '');
        $meta = preg_match('/^[a-f0-9]{32}$/D', $id) && is_file($dir . '/tmp-' . $id . '.json') ? json_decode((string)file_get_contents($dir . '/tmp-' . $id . '.json'), true) : null;
        if (!$meta || $meta['user'] !== $u['id'] || $meta['next'] !== $index || $meta['total'] !== $total) {
            fail('Încărcarea a expirat. Încercați din nou.');
        }
        file_put_contents($dir . '/tmp-' . $id, $bytes, FILE_APPEND | LOCK_EX) === strlen($bytes) || fail('Fișierul nu a putut fi salvat pe server.', 500);
        $meta['next']++;
    }
    $tmp = $dir . '/tmp-' . $id;
    if ($index < $total - 1) {
        file_put_contents($tmp . '.json', json_encode($meta), LOCK_EX);
        return ['done' => false, 'uploadId' => $id, 'next' => $index + 1];
    }
    @unlink($tmp . '.json');
    clearstatcache(true, $tmp);
    if (filesize($tmp) !== $meta['size']) {
        @unlink($tmp);
        fail('Fișierul nu a fost primit complet. Încercați din nou.');
    }
    $mime = function_exists('finfo_open') ? (string)finfo_file(finfo_open(FILEINFO_MIME_TYPE), $tmp) : '';
    if ($mime === '' || $mime === 'application/octet-stream') {
        $head = (string)file_get_contents($tmp, false, null, 0, 8);
        $mime = str_starts_with($head, '%PDF') ? 'application/pdf' : (str_starts_with($head, "\xFF\xD8") ? 'image/jpeg' : (str_starts_with($head, "\x89PNG") ? 'image/png' : $mime));
    }
    $pdfOnly = in_array($meta['purpose'], ['report', 'general'], true);
    if (!isset(PPWR_FILE_TYPES[$mime]) || (!$pdfOnly && $mime === 'application/pdf') || ($pdfOnly && $mime !== 'application/pdf')) {
        @unlink($tmp);
        fail($meta['purpose'] === 'report' ? 'Rapoartele se încarcă în format PDF (fișierul original de la laborator).'
            : ($pdfOnly ? 'Documentele generale se încarcă în format PDF.' : 'Se acceptă imagini JPG sau PNG.'));
    }
    if ($mime === 'image/png' && !function_exists('imagecreatefrompng')) {
        // Fără GD: PNG-ul trebuie să fie obișnuit (8 biți pe canal, neîntrețesut), ca să apară în PDF.
        require_once __DIR__ . '/ppwr_pdf.php';
        $head = (string)file_get_contents($tmp, false, null, 0, 33);
        $ok = strlen($head) === 33 && ord($head[24]) === 8 && ord($head[28]) === 0;
        if (!$ok) {
            @unlink($tmp);
            fail('Imaginea PNG are un format special (16 biți sau întrețesută). Salvați-o ca PNG obișnuit sau ca JPG.');
        }
    }
    $path = bin2hex(random_bytes(16));
    rename($tmp, $dir . '/' . $path) || fail('Fișierul nu a putut fi salvat pe server.', 500);
    $f = ['id' => uuid(), 'name' => $meta['name'], 'mime' => $mime, 'size' => $meta['size'], 'path' => $path, 'purpose' => $meta['purpose'],
        'sha256' => hash_file('sha256', $dir . '/' . $path), 'uploader' => ['id' => $u['id'], 'name' => $u['name']], 'createdAt' => ppwr_now()];
    if (str_starts_with($mime, 'image/') && function_exists('getimagesize')) {
        $sz = @getimagesize($dir . '/' . $path);
        $sz && $f += ['w' => $sz[0], 'h' => $sz[1]];
    }
    ppwr_put('file:' . $f['id'], $f);
    return ['done' => true, 'file' => array_diff_key($f, ['path' => 1])];
}

/** Imaginile disponibile în editor: cele livrate cu platforma și cele încărcate (fotografii, imagini de prezentare). */
function ppwr_images(): array
{
    $out = [];
    foreach (glob(resource_path('ppwr-res') . '/*.{jpg,jpeg,png}', GLOB_BRACE) ?: [] as $p) {
        $m = ppwr_res_meta('res:' . basename($p));
        $m && $out[] = ['id' => $m['id'], 'name' => $m['name'], 'res' => true, 'createdAt' => $m['createdAt']];
    }
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'ppwr:file:%'") as $r) {
        $f = decode($r['value']);
        if (str_starts_with($f['mime'] ?? '', 'image/') && in_array($f['purpose'] ?? '', ['photo', 'image'], true)) {
            $out[] = ['id' => $f['id'], 'name' => $f['name'], 'res' => false, 'createdAt' => $f['createdAt'], 'by' => $f['uploader']['name'] ?? ''];
        }
    }
    usort($out, fn($a, $b) => ($a['res'] <=> $b['res']) ?: strcmp($b['createdAt'], $a['createdAt']) ?: strcmp($a['name'], $b['name']));
    return $out;
}

function ppwr_file(string $id): array
{
    return ppwr_file_meta($id) ?: fail('Fișierul nu există.', 404);
}

function ppwr_file_path(array $f): string
{
    $p = !empty($f['res']) ? resource_path('ppwr-res/' . $f['name']) : ppwr_files_dir() . '/' . basename($f['path']);
    return is_file($p) ? $p : fail('Fișierul lipsește de pe server.', 404);
}

function ppwr_file_bytes(array $f): string
{
    return (string)file_get_contents(ppwr_file_path($f));
}

/** Fișierul original (raportul rămâne exact cum l-a emis laboratorul: aceiași octeți, aceeași semnătură digitală). */
function ppwr_file_send(array $f, bool $inline, ?string $name = null): never
{
    $p = ppwr_file_path($f);
    header('Content-Type: ' . $f['mime']);
    header('Content-Length: ' . filesize($p));
    header('Content-Disposition: ' . ($inline ? 'inline' : 'attachment') . "; filename*=UTF-8''" . rawurlencode($name ?? $f['name']));
    header('Cache-Control: private, no-store');
    readfile($p);
    exit;
}

// ——— Documentele generale ale categoriei (PDF încărcat, cu revizii) —————————————————————————————————————————

/** Documentele generale: cele livrate cu platforma (revizia 1), peste care stau cele salvate de responsabil. */
function ppwr_general(?string $cat = null): array
{
    $saved = ppwr_all('gen');
    $out = [];
    foreach (ppwr_categories() as $c) {
        foreach ($c['general'] ?? [] as $g) {
            $out[$g['id']] = ['id' => $g['id'], 'cat' => $c['id'], 'name' => $g['name'], 'lang' => $g['lang'], 'active' => true, 'when' => $g['when'] ?? null,
                'seed' => true, 'revisions' => [['rev' => 1, 'fileId' => $g['file'], 'date' => $g['date'] . 'T00:00:00Z', 'desc' => 'Documentul primit (livrat cu platforma).',
                    'by' => ['id' => '', 'name' => 'ELECTRIC']]]];
        }
    }
    foreach ($saved as $id => $g) {
        $out[$id] = $g + ['seed' => isset($out[$id])];
    }
    $out = array_filter($out, fn($g) => isset(ppwr_categories()[$g['cat']]) && ($cat === null || $g['cat'] === $cat));
    uasort($out, fn($a, $b) => strcmp($a['cat'], $b['cat']) ?: (($a['lang'] === 'ro' ? 0 : 1) <=> ($b['lang'] === 'ro' ? 0 : 1)) ?: strcoll($a['name'], $b['name']));
    return $out;
}

/** Salvează un document general: date noi sau o revizie nouă (alt fișier PDF). Fișierele vechi rămân în istoric. */
function ppwr_general_save(array $u, array $b): array
{
    ppwr_need($u, 'edit');
    $all = ppwr_general();
    $id = (string)($b['id'] ?? '');
    $cur = $id !== '' ? ($all[$id] ?? fail('Documentul nu există.', 404)) : null;
    $cat = ppwr_category((string)($b['cat'] ?? ($cur['cat'] ?? '')));
    $name = mb_substr(trim(clean_text((string)($b['name'] ?? ($cur['name'] ?? '')))), 0, 160);
    $lang = isset(PPWR_LANGS[$b['lang'] ?? '']) ? $b['lang'] : ($cur['lang'] ?? 'ro');
    if ($name === '') {
        fail('Scrieți denumirea documentului (așa o vede clientul în portal).');
    }
    $g = $cur ?? ['id' => 'gen-' . substr(uuid(), 0, 8), 'cat' => $cat['id'], 'revisions' => [], 'createdAt' => ppwr_now()];
    $g = array_diff_key($g, ['seed' => 1]);
    $g['name'] = $name;
    $g['lang'] = $lang;
    $g['active'] = ($b['active'] ?? ($cur['active'] ?? true)) !== false;
    if (array_key_exists('when', $b)) {
        $w = is_array($b['when']) ? ppwr_clean_block(['id' => 'w', 't' => 'p', 'text' => '-', 'when' => $b['when']])['when'] ?? null : null;
        $g['when'] = $w;
    }
    $fileId = (string)($b['fileId'] ?? '');
    $last = ppwr_last($g['revisions']);
    if ($fileId !== '' && (!$last || $last['fileId'] !== $fileId)) {
        $f = ppwr_file_meta($fileId);
        if (!$f || $f['mime'] !== 'application/pdf') {
            fail('Încărcați documentul în format PDF.');
        }
        $g['revisions'][] = ['rev' => $last ? $last['rev'] + 1 : 1, 'fileId' => $fileId, 'date' => ppwr_now(),
            'desc' => $last ? ppwr_desc($b['desc'] ?? '') : (mb_substr(trim(clean_text((string)($b['desc'] ?? ''))), 0, 300) ?: 'Prima emitere.'),
            'by' => ['id' => $u['id'], 'name' => $u['name']]];
    }
    if (!$g['revisions']) {
        fail('Încărcați fișierul PDF al documentului.');
    }
    $g['updatedAt'] = ppwr_now();
    ppwr_put('gen:' . $g['id'], $g);
    audit($u, 'Documentație · document general', $g['name'] . ' · rev. ' . ppwr_last($g['revisions'])['rev']);
    return ['ok' => true, 'general' => $g];
}

function ppwr_general_file(array $g, ?int $rev = null): array
{
    $r = ppwr_last($g['revisions']);
    if ($rev !== null) {
        foreach ($g['revisions'] as $x) {
            $x['rev'] === $rev && $r = $x;
        }
    }
    return [$r, ppwr_file($r['fileId'])];
}

function ppwr_general_name(array $g, array $r): string
{
    $base = trim((string)preg_replace('/[^A-Za-z0-9]+/', '_', strtr($g['name'], ['ă' => 'a', 'â' => 'a', 'î' => 'i', 'ș' => 's', 'ț' => 't', 'Ă' => 'A', 'Â' => 'A', 'Î' => 'I', 'Ș' => 'S', 'Ț' => 'T'])), '_');
    return $base . '_' . strtoupper($g['lang']) . '_Rev' . $r['rev'] . '.pdf';
}

// ——— Documentul: rezolvare, modificări, revizii ——————————————————————————————————————————————————————

function ppwr_client_name(string $cid): string
{
    $c = ppwr_id_ok($cid) ? setting('client:' . $cid) : null;
    return $c ? (decode($c)['name'] ?? $cid) : fail('Clientul nu există.', 404);
}

/** Intrările curente (ciorna) ale documentului de bază: șablonul aprobat + câmpurile + modificările pe produs + rapoartele. */
function ppwr_live_inputs(array $d, string $type): array
{
    $f = ppwr_fields($d);
    $tpl = ppwr_tpl_approved($d['cat'], $type);
    $cfg = ppwr_cfg();
    return ['tplRev' => $tpl['rev'], 'fields' => $f, 'overrides' => (object)($d['docs'][$type]['overrides'] ?? []),
        'reportIds' => array_map(fn($r) => $r['id'], ppwr_reports_for($d['cat'], (string)($f['material'] ?? ''))),
        'cfg' => ['company' => $cfg['company'], 'signers' => $cfg['signers'], 'docSigner' => $cfg['docSigner'], 'place' => $cfg['place'], 'stampFileId' => $cfg['stampFileId']]];
}

function ppwr_same(mixed $a, mixed $b): bool
{
    $norm = function ($v) use (&$norm) {
        if (is_object($v)) {
            $v = (array)$v;
        }
        if (is_array($v)) {
            if (!array_is_list($v)) {
                ksort($v);
            }
            return array_map($norm, $v);
        }
        return is_float($v) && floor($v) === $v ? (int)$v : $v;
    };
    return json_encode($norm($a)) === json_encode($norm($b));
}

function ppwr_last(array $list): ?array
{
    return $list ? $list[count($list) - 1] : null;
}

/** Ce s-a schimbat față de ultima revizie emisă (pentru „Emite revizia”). */
function ppwr_changes(array $live, ?array $last): array
{
    if (!$last) {
        return ['Prima emitere'];
    }
    $prev = $last['inputs'];
    $out = [];
    if ($live['tplRev'] !== $prev['tplRev']) {
        $out[] = 'Șablonul (revizia ' . $prev['tplRev'] . ' → ' . $live['tplRev'] . ')';
    }
    if (!ppwr_same($live['fields'], $prev['fields'])) {
        $out[] = 'Datele produsului';
    }
    if (!ppwr_same($live['overrides'], $prev['overrides'])) {
        $out[] = 'Textele modificate pentru produs';
    }
    if (!ppwr_same($live['reportIds'], $prev['reportIds'])) {
        $out[] = 'Rapoartele de încercări';
    }
    if (!ppwr_same($live['cfg']['signers'], $prev['cfg']['signers'] ?? null) || !ppwr_same($live['cfg']['company'], $prev['cfg']['company'] ?? null)
        || !ppwr_same($live['cfg']['docSigner'], $prev['cfg']['docSigner'] ?? null)) {
        $out[] = 'Datele firmei / semnatarii';
    }
    return $out;
}

/**
 * Documentul rezultat (modelul) din intrări: blocurile (șablon + modificări pe produs + pe client), valorile câmpurilor,
 * rapoartele, istoricul reviziilor și semnatarii. Același model se afișează în editor și se tipărește în PDF.
 * $tplOverride: șablonul dat explicit (previzualizarea ciornei de șablon).
 */
function ppwr_build(array $d, string $type, array $inputs, ?array $client, array $meta, ?array $tplOverride = null): array
{
    $cat = ppwr_category($d['cat']);
    $tpl = $tplOverride ?? ppwr_tpl_approved($d['cat'], $type, (int)$inputs['tplRev'])['tpl'];
    $blocks = ppwr_merge($tpl['blocks'], (array)$inputs['overrides']);
    if ($client) {
        $blocks = ppwr_merge($blocks, (array)($client['overrides'] ?? []));
    }
    $f = $inputs['fields'];
    $blocks = array_values(array_filter($blocks, fn($b) => $b['t'] !== 'hidden' && ppwr_when_ok($b, $f)));
    $all = ppwr_reports();
    $reports = [];
    foreach ($inputs['reportIds'] as $rid) {
        if (isset($all[$rid])) {
            $reports[] = $all[$rid];
        }
    }
    $lang = $tpl['lang'] ?? 'ro';
    $codes = ppwr_codes($d);
    $values = ppwr_values($d, $reports, ['fields' => $f, 'cfg' => $inputs['cfg'], 'rev' => $meta['rev'], 'date' => $meta['date'], 'clientName' => $client['name'] ?? '', 'lang' => $lang]);
    $rows = [];
    foreach ($reports as $r) {
        foreach ($r['analyses'] as $a) {
            // 2.20.1: data raportului (data emiterii), ca în trimiterile din documente; perioada analizei rămâne în raport.
            $rows[] = ['lab' => $r['lab'], 'number' => $r['number'], 'date' => ppwr_date($r['date'] . 'T12:00:00Z'), 'name' => $a['name'], 'reportId' => $r['id']];
        }
    }
    $accent = 'red';
    if (isset($cat['accent'])) {
        $accent = $cat['accent']['colors'][(string)($f[$cat['accent']['field']] ?? '')] ?? 'red';
    }
    $dr = $cat['drawing'] ?? ['kind' => 'bag'];
    $drawing = $dr['kind'] === 'can'
        ? ['kind' => 'can', 'width' => $f[$dr['width']] ?? null, 'height' => $f[$dr['height']] ?? null, 'photoFileId' => $f['photoFileId'] ?? null, 'lang' => $lang]
        : ['kind' => 'bag', 'width' => $f['width'] ?? null, 'length' => $f['length'] ?? null, 'gusset' => $f['gusset'] ?? null, 'thickness' => $f['thickness'] ?? null,
            'capacity' => $f['capacity'] ?? null, 'color' => $f['color'] ?? '', 'photoFileId' => $f['photoFileId'] ?? null];
    return [
        'type' => $type, 'cat' => $d['cat'], 'kind' => $cat['kind'], 'productId' => $d['id'], 'title' => $tpl['title'], 'docName' => $tpl['name'], 'short' => $tpl['short'],
        'layout' => $tpl['layout'] ?? 'document', 'lang' => $lang,
        'meta' => ['subtitle' => $tpl['subtitle'] ?? '', 'footer' => $tpl['footer'] ?? '', 'site' => $tpl['site'] ?? ''],
        'accent' => $accent,
        'code' => $codes[$type], 'rev' => $meta['rev'], 'date' => ppwr_date($meta['date']), 'draft' => $meta['draft'] ?? false,
        'client' => $client ? ['id' => $client['id'], 'name' => $client['name']] : null, 'signoff' => $tpl['signoff'] ?? 'none', 'numbered' => $tpl['numbered'] ?? true,
        'blocks' => $blocks, 'values' => $values,
        'reports' => $rows,
        'revisions' => $meta['history'] ?? [],
        'signers' => $inputs['cfg']['signers'], 'docSigner' => $inputs['cfg']['docSigner'], 'place' => $inputs['cfg']['place'],
        'stampFileId' => $inputs['cfg']['stampFileId'] ?? null,
        'drawing' => $drawing,
    ];
}

/** Istoricul afișat în document: rândurile vechi ale categoriei + reviziile emise până la revizia curentă inclusiv. */
function ppwr_history(array $d, string $type, ?string $clientId, array $upto): array
{
    $cat = ppwr_category($d['cat']);
    $rows = array_map(fn($r) => ['rev' => $r['rev'], 'date' => ppwr_date($r['date'] . 'T12:00:00Z'), 'desc' => $r['desc']], $cat['legacyRevisions'] ?? []);
    $doc = $d['docs'][$type] ?? [];
    // Reviziile emise, în ordine: de bază (N) și ale clientului (N.1, N.2…) imediat după baza lor.
    $list = [];
    foreach ($doc['revisions'] ?? [] as $r) {
        if ($r['num'] <= $upto['base']) {
            $list[] = [$r['num'], 0, ['rev' => (string)$r['num'], 'date' => ppwr_date($r['date']), 'desc' => $r['desc']]];
        }
    }
    if ($clientId !== null) {
        foreach ($doc['clients'][$clientId]['revisions'] ?? [] as $r) {
            if ($r['base'] > $upto['base'] || ($r['base'] === $upto['base'] && $r['sub'] > ($upto['sub'] ?? 0))) {
                continue;
            }
            $list[] = [$r['base'], $r['sub'], ['rev' => $r['rev'], 'date' => ppwr_date($r['date']), 'desc' => $r['desc']]];
        }
    }
    usort($list, fn($a, $b) => $a[0] <=> $b[0] ?: $a[1] <=> $b[1]);
    foreach ($list as $x) {
        $rows[] = $x[2];
    }
    if ($upto['draft'] ?? false) {
        $rows[] = ['rev' => $upto['label'], 'date' => '—', 'desc' => 'Ciornă – în lucru (neemisă).'];
    }
    return $rows;
}

/** Ciorna documentului (de bază sau a variantei clientului), cu revizia care s-ar emite. */
function ppwr_live_model(array $d, string $type, ?string $clientId): array
{
    $cat = ppwr_category($d['cat']);
    $doc = $d['docs'][$type] ?? [];
    $lastBase = ppwr_last($doc['revisions'] ?? []);
    if ($clientId === null) {
        $inputs = ppwr_live_inputs($d, $type);
        $num = $lastBase ? $lastBase['num'] + 1 : (int)$cat['startRev'];
        $label = (string)$num;
        $history = ppwr_history($d, $type, null, ['base' => $num - 1, 'draft' => true, 'label' => $label]);
        $model = ppwr_build($d, $type, $inputs, null, ['rev' => $label, 'date' => ppwr_now(), 'draft' => true, 'history' => $history]);
        $model['pending'] = ppwr_changes($inputs, $lastBase);
        return $model;
    }
    $cv = $doc['clients'][$clientId] ?? ['overrides' => [], 'revisions' => []];
    $client = ['id' => $clientId, 'name' => ppwr_client_name($clientId), 'overrides' => $cv['overrides'] ?? []];
    if (!$lastBase) {
        // Varianta clientului pornește de la documentul de bază emis.
        $inputs = ppwr_live_inputs($d, $type);
        $base = (int)$cat['startRev'];
    } else {
        $inputs = $lastBase['inputs'];
        $base = $lastBase['num'];
    }
    $subs = array_filter($cv['revisions'] ?? [], fn($r) => $r['base'] === $base);
    $sub = $subs ? max(array_map(fn($r) => $r['sub'], $subs)) + 1 : 1;
    $label = $base . '.' . $sub;
    $history = ppwr_history($d, $type, $clientId, ['base' => $base, 'sub' => $sub - 1, 'draft' => true, 'label' => $label]);
    $model = ppwr_build($d, $type, $inputs, $client, ['rev' => $label, 'date' => ppwr_now(), 'draft' => true, 'history' => $history]);
    $lastClient = ppwr_last($cv['revisions'] ?? []);
    $model['pending'] = !$lastBase ? ['Documentul de bază nu este emis încă'] : (!$lastClient ? ['Prima emitere pentru client']
        : (ppwr_same($client['overrides'], $lastClient['inputs']['clientOverrides'] ?? []) && $lastClient['base'] === $base ? [] : ['Textele modificate pentru client']));
    return $model;
}

/** O revizie emisă (de bază sau a clientului); null = ultima. */
function ppwr_issued(array $d, string $type, ?string $clientId, ?string $rev = null): ?array
{
    $doc = $d['docs'][$type] ?? [];
    $list = $clientId === null ? ($doc['revisions'] ?? []) : ($doc['clients'][$clientId]['revisions'] ?? []);
    if ($rev === null) {
        return ppwr_last($list);
    }
    foreach ($list as $r) {
        if ((string)$r['rev'] === $rev) {
            return $r;
        }
    }
    return null;
}

/** Documentul pe care îl primește clientul: varianta lui emisă, dacă există, altfel documentul de bază emis. */
function ppwr_client_doc(array $d, string $type, string $clientId): ?array
{
    return ppwr_issued($d, $type, $clientId) ?? ppwr_issued($d, $type, null);
}

/** Emite revizia de bază a unui document (din intrările date) și preia variantele clienților pe noua bază. */
function ppwr_issue_base(array &$d, string $type, array $inputs, string $desc, string $kind, array $u): array
{
    $cat = ppwr_category($d['cat']);
    $doc = $d['docs'][$type] ?? ['overrides' => [], 'revisions' => [], 'clients' => []];
    $doc['revisions'] ??= [];
    $last = ppwr_last($doc['revisions']);
    $num = $last ? $last['num'] + 1 : (int)$cat['startRev'];
    $date = ppwr_now();
    $rev = ['rev' => (string)$num, 'num' => $num, 'date' => $date, 'desc' => $desc, 'kind' => $kind, 'by' => ['id' => $u['id'], 'name' => $u['name']], 'inputs' => $inputs];
    $doc['revisions'][] = $rev;
    $d['docs'][$type] = $doc;
    $history = ppwr_history($d, $type, null, ['base' => $num]);
    $d['docs'][$type]['revisions'][count($doc['revisions']) - 1]['model'] = ppwr_build($d, $type, $inputs, null, ['rev' => (string)$num, 'date' => $date, 'history' => $history]);
    // Variantele clienților: aceleași modificări (cele emise ultima dată), pe noua revizie de bază.
    foreach ($d['docs'][$type]['clients'] ?? [] as $cid => $cv) {
        $lastC = ppwr_last($cv['revisions'] ?? []);
        if (!$lastC) {
            continue;
        }
        $ov = $lastC['inputs']['clientOverrides'] ?? [];
        $client = ['id' => $cid, 'name' => ppwr_client_name($cid), 'overrides' => $ov];
        $label = $num . '.1';
        $crev = ['rev' => $label, 'base' => $num, 'sub' => 1, 'date' => $date, 'desc' => 'Preluarea reviziei ' . $num . ': ' . $desc, 'kind' => 'rebase',
            'by' => ['id' => $u['id'], 'name' => $u['name']], 'inputs' => $inputs + ['clientOverrides' => $ov]];
        $d['docs'][$type]['clients'][$cid]['revisions'][] = $crev;
        $h = ppwr_history($d, $type, $cid, ['base' => $num, 'sub' => 1]);
        $n = count($d['docs'][$type]['clients'][$cid]['revisions']) - 1;
        $d['docs'][$type]['clients'][$cid]['revisions'][$n]['model'] = ppwr_build($d, $type, $inputs, $client, ['rev' => $label, 'date' => $date, 'history' => $h]);
    }
    return $rev;
}

function ppwr_desc(mixed $v): string
{
    $s = mb_substr(trim(clean_text((string)($v ?? ''))), 0, 300);
    return $s !== '' ? $s : fail('Scrieți pe scurt ce s-a modificat (apare în istoricul reviziilor).');
}

/** „Emite revizia” pe produs: tipurile alese (implicit cele cu modificări), din ciorna curentă. */
function ppwr_issue(array $u, array $b): array
{
    ppwr_need($u, 'edit');
    $d = ppwr_dossier((string)($b['productId'] ?? '')) ?? fail('Dosarul nu există.', 404);
    $all = ppwr_types($d['cat']);
    $types = is_array($b['types'] ?? null) ? array_values(array_intersect($b['types'], $all)) : $all;
    $types || fail('Alegeți documentele de emis.');
    $clientId = ($b['clientId'] ?? null) ?: null;
    $desc = ppwr_desc($b['desc'] ?? '');
    ppwr_check_ready($d);
    return atomic(function () use ($u, $d, $types, $clientId, $desc) {
        $GLOBALS['ppwr_dossiers'] = null;
        $d = ppwr_dossier($d['id']);
        $issued = [];
        foreach ($types as $type) {
            if ($clientId === null) {
                $inputs = ppwr_live_inputs($d, $type);
                $last = ppwr_last($d['docs'][$type]['revisions'] ?? []);
                if ($last && !ppwr_changes($inputs, $last) && count($types) > 1) {
                    continue;
                }
                $rev = ppwr_issue_base($d, $type, $inputs, $desc, 'product', $u);
                $issued[] = ['type' => $type, 'rev' => $rev['rev']];
            } else {
                $base = ppwr_last($d['docs'][$type]['revisions'] ?? []) ?? fail('Emiteți întâi documentul de bază; varianta clientului pornește de la el.');
                $cv = $d['docs'][$type]['clients'][$clientId] ?? ['overrides' => [], 'revisions' => []];
                $cv['revisions'] ??= [];
                $lastC = ppwr_last($cv['revisions']);
                if ($lastC && $lastC['base'] === $base['num'] && ppwr_same($cv['overrides'] ?? [], $lastC['inputs']['clientOverrides'] ?? []) && count($types) > 1) {
                    continue;
                }
                $subs = array_filter($cv['revisions'], fn($r) => $r['base'] === $base['num']);
                $sub = $subs ? max(array_map(fn($r) => $r['sub'], $subs)) + 1 : 1;
                $label = $base['num'] . '.' . $sub;
                $date = ppwr_now();
                $inputs = $base['inputs'];
                $inputs['clientOverrides'] = $cv['overrides'] ?? [];
                $cv['revisions'][] = ['rev' => $label, 'base' => $base['num'], 'sub' => $sub, 'date' => $date, 'desc' => $desc, 'kind' => 'client',
                    'by' => ['id' => $u['id'], 'name' => $u['name']], 'inputs' => $inputs];
                $d['docs'][$type]['clients'][$clientId] = $cv;
                $client = ['id' => $clientId, 'name' => ppwr_client_name($clientId), 'overrides' => $inputs['clientOverrides']];
                $h = ppwr_history($d, $type, $clientId, ['base' => $base['num'], 'sub' => $sub]);
                $n = count($cv['revisions']) - 1;
                $d['docs'][$type]['clients'][$clientId]['revisions'][$n]['model'] = ppwr_build($d, $type, $base['inputs'], $client, ['rev' => $label, 'date' => $date, 'history' => $h]);
                $issued[] = ['type' => $type, 'rev' => $label];
            }
        }
        if (!$issued) {
            fail('Nu există modificări de emis: documentele sunt identice cu ultimele revizii.');
        }
        ppwr_dossier_put($d);
        $name = ppwr_values($d, null)['name'];
        $ti = ppwr_category($d['cat'])['typeInfo'];
        audit($u, 'Documentație · revizie emisă', $name . ' · ' . implode(', ', array_map(fn($i) => $ti[$i['type']]['short'] . ' rev. ' . $i['rev'], $issued))
            . ($clientId ? ' · ' . ppwr_client_name($clientId) : '') . ' · ' . $desc);
        return ['ok' => true, 'issued' => $issued, 'dossier' => ppwr_dossier_view($d)];
    });
}

/** Un dosar se emite doar complet: câmpurile obligatorii ale categoriei (altfel documentul ar avea „…”). */
function ppwr_check_ready(array $d): void
{
    $f = ppwr_fields($d);
    $miss = [];
    foreach (ppwr_field_defs($d['cat']) as $k => $def) {
        if (!empty($def['required']) && (($f[$k] ?? null) === null || $f[$k] === '')) {
            $miss[] = mb_strtolower($def['label']);
        }
    }
    if ($miss) {
        fail('Completați în dosar: ' . implode(', ', $miss) . '.');
    }
    if (($d['key'] ?? null) === null && (ppwr_category($d['cat'])['codeStyle'] ?? 'index') === 'key') {
        fail('Codul documentului nu se poate forma: salvați din nou dosarul cu datele complete.');
    }
}

/** Modificarea unui bloc pe produs sau pe client (ciornă): bloc nou / înlocuit, ascuns (hidden) sau revenire la șablon (null). */
function ppwr_override(array $u, array $b): array
{
    ppwr_need($u, 'edit');
    return atomic(function () use ($u, $b) {
        $GLOBALS['ppwr_dossiers'] = null;
        $d = ppwr_dossier((string)($b['productId'] ?? '')) ?? fail('Dosarul nu există.', 404);
        $type = ppwr_type_ok($d['cat'], $b['type'] ?? null);
        $clientId = ($b['clientId'] ?? null) ?: null;
        $clientId !== null && ppwr_client_name($clientId);
        $id = (string)($b['blockId'] ?? '');
        if (!ppwr_id_ok($id)) {
            fail('Blocul nu este valid.');
        }
        $doc = $d['docs'][$type] ?? ['overrides' => [], 'revisions' => [], 'clients' => []];
        $ov = $clientId === null ? ($doc['overrides'] ?? []) : ($doc['clients'][$clientId]['overrides'] ?? []);
        $ov = (array)$ov;
        $block = $b['block'] ?? null;
        if ($block === null) {
            unset($ov[$id]);
        } elseif (($block['hidden'] ?? false) === true) {
            if (isset($ov[$id]['after'])) {
                unset($ov[$id]); // un bloc adăugat și apoi ascuns dispare de tot
            } else {
                $ov[$id] = ['hidden' => true];
            }
        } else {
            $clean = ppwr_clean_block(array_replace($block, ['id' => $id]));
            if (isset($block['after'])) {
                ppwr_id_ok($block['after']) || fail('Poziția blocului nu este validă.');
                $clean['after'] = $block['after'];
            } elseif (isset($ov[$id]['after'])) {
                $clean['after'] = $ov[$id]['after'];
            }
            $ov[$id] = $clean;
        }
        if (count($ov) > 200) {
            fail('Prea multe modificări pe același document.');
        }
        if ($clientId === null) {
            $doc['overrides'] = $ov;
        } else {
            $doc['clients'][$clientId]['overrides'] = $ov;
            $doc['clients'][$clientId]['revisions'] ??= [];
        }
        $d['docs'][$type] = $doc;
        ppwr_dossier_put($d);
        return ['ok' => true];
    });
}

// ——— Șabloane: ciorna, aprobarea (revizia generală) ————————————————————————————————————————————————————

function ppwr_template_save(array $u, array $b): array
{
    ppwr_need($u, 'edit');
    $cat = ppwr_category((string)($b['cat'] ?? ''))['id'];
    $type = ppwr_type_ok($cat, $b['type'] ?? null);
    $row = ppwr_tpl_row($cat, $type);
    $blocks = [];
    $seen = [];
    foreach (is_array($b['blocks'] ?? null) ? array_slice($b['blocks'], 0, 300) : [] as $bl) {
        $c = ppwr_clean_block($bl);
        if (isset($seen[$c['id']])) {
            fail('Blocuri cu același identificator.');
        }
        $seen[$c['id']] = true;
        $blocks[] = $c;
    }
    if (!$blocks) {
        fail('Șablonul nu poate fi gol.');
    }
    $row['live']['blocks'] = $blocks;
    foreach (PPWR_TPL_META as $k => $max) {
        if (isset($b['meta'][$k]) && array_key_exists($k, $row['live'])) {
            $v = ppwr_text($b['meta'][$k], $max);
            $k === 'title' && $v === '' && fail('Titlul documentului nu poate fi gol.');
            $row['live'][$k] = $v;
        }
    }
    ppwr_put('tpl:' . $cat . ':' . $type, $row);
    return ['ok' => true];
}

/** Revizia generală: șablonul aprobat devine revizia nouă și se emite automat la toate produsele categoriei care au documente emise. */
function ppwr_template_issue(array $u, array $b): array
{
    ppwr_need($u, 'edit');
    $cat = ppwr_category((string)($b['cat'] ?? ''))['id'];
    $type = ppwr_type_ok($cat, $b['type'] ?? null);
    $desc = ppwr_desc($b['desc'] ?? '');
    return atomic(function () use ($u, $cat, $type, $desc) {
        $row = ppwr_tpl_row($cat, $type);
        $last = ppwr_last($row['revisions']);
        if (ppwr_same($row['live'], $last['tpl'])) {
            fail('Șablonul nu are modificări față de revizia aprobată ' . $last['rev'] . '.');
        }
        $rev = $last['rev'] + 1;
        $row['revisions'][] = ['rev' => $rev, 'date' => ppwr_now(), 'desc' => $desc, 'by' => ['id' => $u['id'], 'name' => $u['name']], 'tpl' => $row['live']];
        ppwr_put('tpl:' . $cat . ':' . $type, $row);
        $GLOBALS['ppwr_dossiers'] = null;
        $count = 0;
        $clients = 0;
        foreach (ppwr_dossiers() as $d) {
            if ($d['cat'] !== $cat || empty($d['docs'][$type]['revisions'])) {
                continue;
            }
            $lastRev = ppwr_last($d['docs'][$type]['revisions']);
            $inputs = $lastRev['inputs'];
            $inputs['tplRev'] = $rev;
            ppwr_issue_base($d, $type, $inputs, 'Revizie generală: ' . $desc, 'general', $u);
            ppwr_dossier_put($d);
            $count++;
            $clients += count(array_filter($d['docs'][$type]['clients'] ?? [], fn($cv) => !empty($cv['revisions'])));
        }
        audit($u, 'Documentație · revizie generală', ppwr_category($cat)['typeInfo'][$type]['short'] . ' · șablon rev. ' . $rev . ' · ' . $count . ' documente · ' . $desc);
        return ['ok' => true, 'rev' => $rev, 'documents' => $count, 'clientVariants' => $clients];
    });
}

/** Renunță la ciorna șablonului (revine la ultima revizie aprobată). */
function ppwr_template_discard(array $u, array $b): array
{
    ppwr_need($u, 'edit');
    $cat = ppwr_category((string)($b['cat'] ?? ''))['id'];
    $type = ppwr_type_ok($cat, $b['type'] ?? null);
    $row = ppwr_tpl_row($cat, $type);
    $row['live'] = ppwr_last($row['revisions'])['tpl'];
    ppwr_put('tpl:' . $cat . ':' . $type, $row);
    return ['ok' => true];
}

/** Rapoartele s-au schimbat: produsele cu documente emise care folosesc alte rapoarte decât cele valabile acum. */
function ppwr_reports_pending(): array
{
    $out = [];
    foreach (ppwr_dossiers() as $d) {
        if (ppwr_category($d['cat'])['kind'] !== 'ppwr') {
            continue;
        }
        $f = ppwr_fields($d);
        $now = array_map(fn($r) => $r['id'], ppwr_reports_for($d['cat'], (string)($f['material'] ?? '')));
        foreach (ppwr_types($d['cat']) as $t) {
            $last = ppwr_last($d['docs'][$t]['revisions'] ?? []);
            if ($last && !ppwr_same($last['inputs']['reportIds'], $now)) {
                $out[] = ['productId' => $d['id'], 'type' => $t];
            }
        }
    }
    return $out;
}

/** Actualizează rapoartele în toate documentele afectate (revizie nouă cu aceleași texte și date). */
function ppwr_reports_apply(array $u, array $b): array
{
    ppwr_need($u, 'edit');
    $desc = ppwr_desc($b['desc'] ?? '');
    return atomic(function () use ($u, $desc) {
        $GLOBALS['ppwr_dossiers'] = null;
        $n = 0;
        foreach (ppwr_reports_pending() as $p) {
            $d = ppwr_dossier($p['productId']);
            $f = ppwr_fields($d);
            $last = ppwr_last($d['docs'][$p['type']]['revisions']);
            $inputs = $last['inputs'];
            $inputs['reportIds'] = array_map(fn($r) => $r['id'], ppwr_reports_for($d['cat'], (string)($f['material'] ?? '')));
            ppwr_issue_base($d, $p['type'], $inputs, $desc, 'reports', $u);
            ppwr_dossier_put($d);
            $n++;
        }
        audit($u, 'Documentație · rapoarte actualizate', $n . ' documente · ' . $desc);
        return ['ok' => true, 'documents' => $n];
    });
}

// ——— Vederi pentru interfață ————————————————————————————————————————————————————————————————————————

function ppwr_rev_view(array $r): array
{
    return array_intersect_key($r, array_flip(['rev', 'num', 'base', 'sub', 'date', 'desc', 'kind', 'by']));
}

function ppwr_dossier_view(array $d, ?array $platform = null): array
{
    $platform ??= ppwr_platform_products();
    $f = ppwr_fields($d, $platform[$d['id']] ?? []);
    $docs = [];
    foreach (ppwr_types($d['cat']) as $t) {
        $doc = $d['docs'][$t] ?? [];
        $last = ppwr_last($doc['revisions'] ?? []);
        $clients = [];
        foreach ($doc['clients'] ?? [] as $cid => $cv) {
            $lc = ppwr_last($cv['revisions'] ?? []);
            $clients[] = ['id' => $cid, 'name' => (decode(setting('client:' . $cid) ?? '{}')['name'] ?? $cid), 'overrides' => count((array)($cv['overrides'] ?? [])),
                'last' => $lc ? ppwr_rev_view($lc) : null,
                'pending' => !$lc || !ppwr_same((array)($cv['overrides'] ?? []), (array)($lc['inputs']['clientOverrides'] ?? []))];
        }
        $live = ppwr_live_inputs($d, $t);
        $docs[$t] = ['last' => $last ? ppwr_rev_view($last) : null, 'count' => count($doc['revisions'] ?? []), 'overrides' => count((array)($doc['overrides'] ?? [])),
            'pending' => ppwr_changes($live, $last), 'clients' => $clients];
    }
    $p = $platform[$d['id']] ?? null;
    $missing = [];
    foreach (ppwr_field_defs($d['cat']) as $k => $def) {
        if (!empty($def['required']) && (($f[$k] ?? null) === null || $f[$k] === '')) {
            $missing[] = $def['label'];
        }
    }
    return ['id' => $d['id'], 'cat' => $d['cat'], 'index' => $d['index'], 'key' => $d['key'] ?? null, 'codes' => ppwr_codes($d), 'fields' => (object)($d['fields'] ?? []),
        'effective' => $f, 'missing' => $missing, 'name' => ppwr_values($d, null, ['fields' => $f])['name'],
        'product' => $p ? ['name' => $p['name'], 'active' => $p['active'], 'draft' => $p['draft']] : null,
        'platform' => $p, 'docs' => $docs, 'updatedAt' => $d['updatedAt'] ?? $d['createdAt'] ?? null];
}

function ppwr_report_view(array $r): array
{
    $f = ppwr_file_meta($r['fileId']);
    return $r + ['file' => $f ? ['id' => $f['id'], 'name' => $f['name'], 'size' => $f['size'], 'sha256' => $f['sha256'] ?? null] : null, 'used' => ppwr_report_used($r['id'])];
}

function ppwr_general_view(array $g): array
{
    $last = ppwr_last($g['revisions']);
    $f = ppwr_file_meta($last['fileId']);
    return $g + ['last' => $last, 'file' => $f ? ['name' => $f['name'], 'size' => $f['size']] : null];
}

/** Clienții care au ofertat produsele categoriilor (pentru variantele pe client și pentru portal): productId → {clientId: nume}. */
function ppwr_offered_map(): array
{
    $out = [];
    $ids = array_keys(ppwr_platform_products());
    if (!$ids) {
        return [];
    }
    $ids = array_flip($ids);
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'client:%'") as $r) {
        $c = decode($r['value']);
        if (!isset($c['id'])) {
            continue;
        }
        try {
            $known = portal_known($c);
        } catch (Throwable) {
            continue;
        }
        foreach (array_keys($known['offered']) as $ref) {
            if (preg_match('/^[pr]:([^:]+)/', $ref, $m) && isset($ids[$m[1]])) {
                $out[$m[1]][$c['id']] = $c['name'];
            }
        }
    }
    return $out;
}

function ppwr_boot(array $u): array
{
    ppwr_need($u, 'view');
    $platform = ppwr_platform_products();
    $dossiers = [];
    foreach (ppwr_dossiers() as $d) {
        if (isset(ppwr_categories()[$d['cat']])) {
            $dossiers[] = ppwr_dossier_view($d, $platform);
        }
    }
    usort($dossiers, fn($a, $b) => strcmp($a['cat'], $b['cat']) ?: $a['index'] <=> $b['index']);
    $templates = [];
    foreach (ppwr_categories() as $c) {
        foreach ($c['types'] as $t) {
            $row = ppwr_tpl_row($c['id'], $t);
            $last = ppwr_last($row['revisions']);
            $templates[$c['id']][$t] = ['rev' => $last['rev'], 'date' => $last['date'], 'name' => $row['live']['name'], 'short' => $row['live']['short'],
                'layout' => $row['live']['layout'] ?? 'document', 'lang' => $row['live']['lang'] ?? 'ro',
                'draft' => !ppwr_same($row['live'], $last['tpl']), 'revisions' => array_map(fn($r) => array_diff_key($r, ['tpl' => 1]), $row['revisions'])];
        }
    }
    $clients = [];
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'client:%'") as $r) {
        $c = decode($r['value']);
        isset($c['id']) && $clients[] = ['id' => $c['id'], 'name' => $c['name'] ?? $c['id']];
    }
    usort($clients, fn($a, $b) => strcoll($a['name'], $b['name']));
    $files = [];
    $cfg = ppwr_cfg();
    foreach (array_filter([$cfg['stampFileId'], $cfg['signers']['prepared']['fileId'], $cfg['signers']['checked']['fileId'], $cfg['signers']['approved']['fileId']]) as $fid) {
        $f = ppwr_file_meta($fid);
        $f && $files[$fid] = ['id' => $f['id'], 'name' => $f['name'], 'mime' => $f['mime']];
    }
    return ['me' => ppwr_me($u), 'cfg' => $cfg, 'files' => (object)$files, 'categories' => array_values(ppwr_categories()), 'dossiers' => $dossiers,
        'platform' => array_values(array_filter($platform, fn($p) => !ppwr_dossier($p['id']))), 'templates' => $templates,
        'reports' => array_values(array_map('ppwr_report_view', ppwr_reports())), 'kinds' => PPWR_KINDS, 'materials' => PPWR_MATERIALS,
        'general' => array_values(array_map('ppwr_general_view', ppwr_general())), 'langs' => PPWR_LANGS,
        'reportsPending' => ppwr_reports_pending(), 'clients' => $clients, 'offered' => (object)ppwr_offered_map(), 'roles' => PPWR_ROLES];
}

// ——— Jurnalul descărcărilor ——————————————————————————————————————————————————————————————————————————

function ppwr_log(array $entry): void
{
    $key = 'log:' . gmdate('Y-m');
    atomic(function () use ($key, $entry) {
        $list = ppwr_get($key, []);
        $list[] = $entry + ['at' => ppwr_now(), 'ip' => mb_substr((string)($_SERVER['REMOTE_ADDR'] ?? ''), 0, 64)];
        ppwr_put($key, array_slice($list, -20000));
    });
}

function ppwr_log_list(array $u, array $q): array
{
    ppwr_need($u, 'view');
    $month = preg_match('/^\d{4}-\d{2}$/D', (string)($q['month'] ?? '')) ? $q['month'] : gmdate('Y-m');
    $months = array_map(fn($k) => substr($k, 4), array_keys(ppwr_all('log')));
    rsort($months);
    return ['month' => $month, 'months' => array_values(array_unique(array_merge([gmdate('Y-m')], $months))), 'entries' => array_reverse(ppwr_get('log:' . $month, []))];
}

// ——— Eligibilitatea clientului (portal) ————————————————————————————————————————————————————————————————

/** Produsele ofertate clientului care fac parte dintr-o categorie cu documentație: productId → produsul din platformă. */
function ppwr_client_offered(array $c): array
{
    $known = portal_known($c);
    $platform = ppwr_platform_products();
    $out = [];
    foreach (array_keys($known['offered']) as $ref) {
        if (preg_match('/^[pr]:([^:]+)/', $ref, $m) && isset($platform[$m[1]])) {
            $out[$m[1]] = $platform[$m[1]];
        }
    }
    return $out;
}

/** Produsele ofertate clientului cu cel puțin un document emis (doar acestea au documentație în portal). */
function ppwr_client_products(array $c): array
{
    $out = [];
    foreach (ppwr_client_offered($c) as $pid => $_) {
        $d = ppwr_dossier($pid);
        if (!$d || !isset(ppwr_categories()[$d['cat']])) {
            continue;
        }
        foreach (ppwr_types($d['cat']) as $t) {
            if (ppwr_issued($d, $t, null)) {
                $out[$pid] = $d;
                break;
            }
        }
    }
    return $out;
}

/** Documentele generale pe care le vede clientul: categoria are produse ofertate lui (și se potrivește condiția, ex. standardul). */
function ppwr_client_general(array $c): array
{
    $offered = ppwr_client_offered($c);
    $out = [];
    foreach (ppwr_general() as $g) {
        if (!$g['active']) {
            continue;
        }
        foreach ($offered as $pid => $p) {
            if ($p['cat'] !== $g['cat']) {
                continue;
            }
            $d = ppwr_dossier($pid);
            $f = $d ? ppwr_fields($d, $p) : ppwr_fields(['id' => $pid, 'cat' => $p['cat'], 'fields' => []], $p);
            if (ppwr_when_ok(['when' => $g['when'] ?? []], $f)) {
                $out[$g['id']] = $g;
                break;
            }
        }
    }
    return $out;
}

function ppwr_portal_list(array $c): array
{
    $out = [];
    $all = ppwr_reports();
    foreach (ppwr_client_products($c) as $pid => $d) {
        $cat = ppwr_category($d['cat']);
        $docs = [];
        $ids = [];
        foreach ($cat['types'] as $t) {
            $r = ppwr_client_doc($d, $t, $c['id']);
            if (!$r) {
                continue;
            }
            $docs[] = ['type' => $t, 'name' => $r['model']['docName'], 'short' => $cat['typeInfo'][$t]['short'], 'lang' => $cat['typeInfo'][$t]['lang'],
                'code' => $r['model']['code'], 'rev' => $r['rev'], 'date' => $r['model']['date']];
            foreach ($r['inputs']['reportIds'] ?? [] as $rid) {
                $ids[$rid] = true;
            }
        }
        // Rapoartele: cele din documentele emise (aceleași pe care le citează Anexa A).
        $reports = [];
        foreach (array_keys($ids) as $rid) {
            if (isset($all[$rid])) {
                $r = $all[$rid];
                $reports[] = ['id' => $rid, 'lab' => $r['lab'], 'number' => $r['number'], 'date' => ppwr_date($r['date'] . 'T12:00:00Z'),
                    'analyses' => implode(', ', array_map(fn($a) => $a['name'], $r['analyses'])), 'annexes' => count($r['annexFileIds'] ?? [])];
            }
        }
        $first = ppwr_client_doc($d, $docs[0]['type'], $c['id']);
        $out[] = ['productId' => $pid, 'cat' => $d['cat'], 'catName' => $cat['name'], 'kind' => $cat['kind'], 'name' => $first['model']['values']['name'],
            'code' => $docs[0]['code'], 'docs' => $docs, 'reports' => $reports];
    }
    usort($out, fn($a, $b) => strcmp($a['kind'], $b['kind']) ?: strcmp($a['code'], $b['code']));
    $general = [];
    foreach (ppwr_client_general($c) as $g) {
        $last = ppwr_last($g['revisions']);
        $general[] = ['id' => $g['id'], 'cat' => $g['cat'], 'catName' => ppwr_category($g['cat'])['name'], 'name' => $g['name'], 'lang' => $g['lang'],
            'rev' => $last['rev'], 'date' => ppwr_date($last['date'])];
    }
    return ['products' => $out, 'general' => $general];
}

/** Rapoartele pe care clientul le poate descărca: doar cele citate în documentele produselor lui. */
function ppwr_client_report(array $c, string $reportId, ?string $annexId): array
{
    foreach (ppwr_client_products($c) as $d) {
        foreach (ppwr_types($d['cat']) as $t) {
            if (in_array($reportId, ppwr_client_doc($d, $t, $c['id'])['inputs']['reportIds'] ?? [], true)) {
                $r = ppwr_get('rep:' . $reportId) ?? fail('Raportul nu există.', 404);
                if ($annexId !== null) {
                    in_array($annexId, $r['annexFileIds'] ?? [], true) || fail('Anexa nu există.', 404);
                    return [$r, ppwr_file($annexId), $d];
                }
                return [$r, ppwr_file($r['fileId']), $d];
            }
        }
    }
    fail('Raportul nu este disponibil pentru produsele dumneavoastră.', 404);
}

// ——— API ——————————————————————————————————————————————————————————————————————————————————————————

function ppwr_pdf_for(array $model): string
{
    require_once __DIR__ . '/ppwr_pdf.php';
    return ppwr_render_pdf($model);
}

function ppwr_pdf_name(array $model): string
{
    return preg_replace('/[^A-Za-z0-9_.-]+/', '_', $model['code'] . '_Rev' . $model['rev'] . ($model['client'] ? '_' . $model['client']['name'] : '')
        . ($model['draft'] ? ($model['lang'] === 'en' ? '_DRAFT' : '_CIORNA') : '')) . '.pdf';
}

function ppwr_handle(string $path, string $method, array $b, array $u): mixed
{
    if ($path === 'ppwr/boot' && $method === 'GET') {
        return ppwr_boot($u);
    }
    ppwr_need($u, 'view');
    if ($path === 'ppwr/doc' && $method === 'GET') {
        $d = ppwr_dossier((string)($_GET['productId'] ?? '')) ?? fail('Dosarul nu există.', 404);
        $type = ppwr_type_ok($d['cat'], $_GET['type'] ?? null);
        $cid = ($_GET['clientId'] ?? '') ?: null;
        $rev = ($_GET['rev'] ?? '') ?: null;
        if ($rev !== null) {
            $r = ppwr_issued($d, $type, $cid, $rev) ?? fail('Revizia nu există.', 404);
            return ['model' => $r['model'], 'issued' => ppwr_rev_view($r)];
        }
        $model = ppwr_live_model($d, $type, $cid);
        $doc = $d['docs'][$type] ?? [];
        $list = $cid === null ? ($doc['revisions'] ?? []) : ($doc['clients'][$cid]['revisions'] ?? []);
        $tpl = ppwr_tpl_approved($d['cat'], $type)['tpl'];
        return ['model' => $model, 'revisions' => array_map('ppwr_rev_view', array_reverse($list)), 'templateBlocks' => $tpl['blocks'],
            'overrides' => (object)($cid === null ? ($doc['overrides'] ?? []) : ($doc['clients'][$cid]['overrides'] ?? [])),
            'productOverrides' => (object)($doc['overrides'] ?? [])];
    }
    if ($path === 'ppwr/pdf' && $method === 'GET') {
        $d = ppwr_dossier((string)($_GET['productId'] ?? '')) ?? fail('Dosarul nu există.', 404);
        $type = ppwr_type_ok($d['cat'], $_GET['type'] ?? null);
        $cid = ($_GET['clientId'] ?? '') ?: null;
        $rev = ($_GET['rev'] ?? '') ?: null;
        $model = $rev !== null ? (ppwr_issued($d, $type, $cid, $rev) ?? fail('Revizia nu există.', 404))['model'] : ppwr_live_model($d, $type, $cid);
        $pdf = ppwr_pdf_for($model);
        $model['draft'] || ppwr_log(['by' => ['type' => 'user', 'id' => $u['id'], 'name' => $u['name']], 'client' => $model['client'],
            'productId' => $d['id'], 'doc' => $type, 'code' => $model['code'], 'rev' => $model['rev']]);
        download_bytes($pdf, 'application/pdf', ppwr_pdf_name($model), ($_GET['download'] ?? '') !== '1');
    }
    if ($path === 'ppwr/template' && $method === 'GET') {
        $cat = ppwr_category((string)($_GET['cat'] ?? ''))['id'];
        $type = ppwr_type_ok($cat, $_GET['type'] ?? null);
        $row = ppwr_tpl_row($cat, $type);
        $tplRev = ($_GET['rev'] ?? '') !== '' ? (int)$_GET['rev'] : null;
        return ['live' => $row['live'], 'approved' => ppwr_last($row['revisions'])['tpl'], 'version' => $tplRev !== null ? ppwr_tpl_approved($cat, $type, $tplRev)['tpl'] : null,
            'revisions' => array_map(fn($r) => array_diff_key($r, ['tpl' => 1]), array_reverse($row['revisions'])),
            'documents' => count(array_filter(ppwr_dossiers(), fn($d) => $d['cat'] === $cat && !empty($d['docs'][$type]['revisions'])))];
    }
    if (($path === 'ppwr/template/preview' || $path === 'ppwr/template/model') && $method === 'GET') {
        // Ciorna șablonului pe un produs ales sau pe datele exemplu (previzualizare în editor și PDF).
        $cat = ppwr_category((string)($_GET['cat'] ?? ''))['id'];
        $type = ppwr_type_ok($cat, $_GET['type'] ?? null);
        $row = ppwr_tpl_row($cat, $type);
        $d = ppwr_dossier((string)($_GET['productId'] ?? '')) ?? ppwr_sample_dossier($cat);
        $d['cat'] === $cat || fail('Produsul ales nu face parte din categorie.');
        $inputs = ppwr_live_inputs($d, $type);
        $inputs['overrides'] = (object)[];
        $model = ppwr_build($d, $type, $inputs, null, ['rev' => '—', 'date' => ppwr_now(), 'draft' => true,
            'history' => ppwr_history($d, $type, null, ['base' => 0, 'draft' => true, 'label' => '—'])], $row['live']);
        if ($path === 'ppwr/template/model') {
            return ['model' => $model];
        }
        download_bytes(ppwr_pdf_for($model), 'application/pdf', 'Sablon_' . strtoupper($type) . '_CIORNA.pdf', true);
    }
    if ($path === 'ppwr/drawing' && $method === 'GET') {
        require_once __DIR__ . '/ppwr_pdf.php';
        $d = ppwr_dossier((string)($_GET['productId'] ?? '')) ?? ppwr_sample_dossier((string)($_GET['cat'] ?? array_key_first(ppwr_categories())));
        $type = ppwr_types($d['cat'])[0];
        $m = ppwr_build($d, $type, ppwr_live_inputs($d, $type), null, ['rev' => '—', 'date' => ppwr_now(), 'draft' => true]);
        header('Content-Type: image/svg+xml');
        header('Cache-Control: private, no-store');
        echo ppwr_drawing_svg($m['drawing']);
        exit;
    }
    if (preg_match('~^ppwr/file/([A-Za-z0-9_.:%-]{1,140})$~', $path, $m) && $method === 'GET') {
        ppwr_file_send(ppwr_file(rawurldecode($m[1])), ($_GET['download'] ?? '') !== '1');
    }
    if ($path === 'ppwr/general/file' && $method === 'GET') {
        $g = ppwr_general()[(string)($_GET['id'] ?? '')] ?? fail('Documentul nu există.', 404);
        [$r, $f] = ppwr_general_file($g, ($_GET['rev'] ?? '') !== '' ? (int)$_GET['rev'] : null);
        ppwr_log(['by' => ['type' => 'user', 'id' => $u['id'], 'name' => $u['name']], 'client' => null, 'productId' => null, 'doc' => 'general',
            'code' => $g['name'] . ' (' . strtoupper($g['lang']) . ')', 'rev' => (string)$r['rev'], 'generalId' => $g['id']]);
        ppwr_file_send($f, ($_GET['download'] ?? '') !== '1', ppwr_general_name($g, $r));
    }
    if ($path === 'ppwr/log' && $method === 'GET') {
        return ppwr_log_list($u, $_GET);
    }
    if ($path === 'ppwr/images' && $method === 'GET') {
        return ['images' => ppwr_images()];
    }
    if ($method !== 'POST') {
        fail('Operațiune inexistentă.', 404);
    }
    return match ($path) {
        'ppwr/config' => atomic(fn() => ppwr_cfg_save($u, $b)),
        'ppwr/category' => atomic(fn() => ppwr_category_save($u, $b)),
        'ppwr/file' => ppwr_file_upload($u, $b),
        'ppwr/report/save' => atomic(fn() => ppwr_report_save($u, $b)),
        'ppwr/report/delete' => atomic(fn() => ppwr_report_delete($u, $b)),
        'ppwr/reports/apply' => ppwr_reports_apply($u, $b),
        'ppwr/dossier/save' => atomic(fn() => ppwr_dossier_save($u, $b)),
        'ppwr/dossier/bulk' => atomic(fn() => ppwr_dossier_bulk($u, $b)),
        'ppwr/dossier/delete' => atomic(fn() => ppwr_dossier_delete($u, $b)),
        'ppwr/doc/override' => ppwr_override($u, $b),
        'ppwr/doc/issue' => ppwr_issue($u, $b),
        'ppwr/template/save' => atomic(fn() => ppwr_template_save($u, $b)),
        'ppwr/template/issue' => ppwr_template_issue($u, $b),
        'ppwr/template/discard' => atomic(fn() => ppwr_template_discard($u, $b)),
        'ppwr/general/save' => atomic(fn() => ppwr_general_save($u, $b)),
        default => fail('Operațiune inexistentă.', 404),
    };
}

/** Dosarul exemplu pentru previzualizarea șablonului, când nu este ales un produs (ultimul model al categoriei). */
function ppwr_sample_dossier(string $cat): array
{
    $c = ppwr_category($cat);
    $p = $c['presets'][count($c['presets']) - 1] ?? [];
    $defs = ppwr_field_defs($cat);
    $fields = array_intersect_key($p, $defs) + ($c['kind'] === 'ppwr' ? ['brand' => 'ALBIO', 'food' => 'no', 'process' => 'film'] : []);
    $d = ['id' => 'exemplu', 'cat' => $cat, 'index' => $p['index'] ?? 1, 'docs' => [], 'fields' => $fields];
    $d['key'] = ppwr_key($c, ppwr_fields($d, []));
    return $d;
}

/** Arhivă ZIP scrisă direct (fără extensia zip a serverului): fișierele comprimate cu deflate, numele în UTF-8. */
function ppwr_zip(array $files): string
{
    $t = getdate();
    $time = ($t['hours'] << 11) | ($t['minutes'] << 5) | intdiv($t['seconds'], 2);
    $date = (max(0, $t['year'] - 1980) << 9) | ($t['mon'] << 5) | $t['mday'];
    $out = '';
    $dir = '';
    $n = 0;
    foreach ($files as $name => $data) {
        $name = (string)$name;
        $crc = crc32($data);
        $z = gzdeflate($data, 6);
        $method = 8;
        if ($z === false || strlen($z) >= strlen($data)) {
            $z = $data;
            $method = 0;
        }
        $head = pack('vvvvvVVVvv', 20, 0x0800, $method, $time, $date, $crc, strlen($z), strlen($data), strlen($name), 0);
        $dir .= pack('V', 0x02014b50) . pack('v', 20) . $head . pack('vvvVV', 0, 0, 0, 0, strlen($out)) . $name;
        $out .= pack('V', 0x04034b50) . $head . $name . $z;
        $n++;
    }
    return $out . $dir . pack('VvvvvVVv', 0x06054b50, 0, 0, $n, $n, strlen($dir), strlen($out), 0);
}

// ——— Portal ———————————————————————————————————————————————————————————————————————————————————————

function ppwr_portal_handle(string $path, array $acc, array $c): mixed
{
    if ($path === 'portal/ppwr') {
        return ppwr_portal_list($c);
    }
    $who = ['type' => 'client', 'id' => $acc['id'] ?? $c['id'], 'name' => ($acc['name'] ?? '') !== '' ? $acc['name'] . ' · ' . $c['name'] : $c['name']];
    $client = ['id' => $c['id'], 'name' => $c['name']];
    if ($path === 'portal/ppwr/general') {
        $g = ppwr_client_general($c)[(string)($_GET['id'] ?? '')] ?? fail('Documentul nu este disponibil.', 404);
        [$r, $f] = ppwr_general_file($g);
        ppwr_log(['by' => $who, 'client' => $client, 'productId' => null, 'doc' => 'general', 'code' => $g['name'] . ' (' . strtoupper($g['lang']) . ')',
            'rev' => (string)$r['rev'], 'generalId' => $g['id']]);
        ppwr_file_send($f, ($_GET['download'] ?? '') !== '1', ppwr_general_name($g, $r));
    }
    $products = ppwr_client_products($c);
    if ($path === 'portal/ppwr/pdf') {
        $d = $products[(string)($_GET['productId'] ?? '')] ?? fail('Documentația nu este disponibilă pentru acest produs.', 404);
        $type = ppwr_type_ok($d['cat'], $_GET['type'] ?? null);
        $r = ppwr_client_doc($d, $type, $c['id']) ?? fail('Documentul nu este emis încă.', 404);
        $pdf = ppwr_pdf_for($r['model']);
        ppwr_log(['by' => $who, 'client' => $client, 'productId' => $d['id'], 'doc' => $type, 'code' => $r['model']['code'], 'rev' => $r['rev']]);
        download_bytes($pdf, 'application/pdf', ppwr_pdf_name($r['model']), ($_GET['download'] ?? '') !== '1');
    }
    if ($path === 'portal/ppwr/report') {
        [$r, $f, $d] = ppwr_client_report($c, (string)($_GET['id'] ?? ''), ($_GET['annex'] ?? '') ?: null);
        ppwr_log(['by' => $who, 'client' => $client, 'productId' => $d['id'], 'doc' => 'report',
            'code' => $r['lab'] . ' nr. ' . $r['number'] . (($_GET['annex'] ?? '') ? ' · anexă' : ''), 'rev' => null, 'reportId' => $r['id']]);
        ppwr_file_send($f, ($_GET['download'] ?? '') !== '1');
    }
    if ($path === 'portal/ppwr/zip') {
        $d = $products[(string)($_GET['productId'] ?? '')] ?? fail('Documentația nu este disponibilă pentru acest produs.', 404);
        $files = [];
        $ids = [];
        $code = '';
        foreach (ppwr_types($d['cat']) as $t) {
            $r = ppwr_client_doc($d, $t, $c['id']);
            if (!$r) {
                continue;
            }
            $code === '' && $code = $r['model']['code'];
            $files[ppwr_pdf_name($r['model'])] = ppwr_pdf_for($r['model']);
            foreach ($r['inputs']['reportIds'] ?? [] as $rid) {
                $ids[$rid] = true;
            }
        }
        foreach (array_keys($ids) as $rid) {
            $r = ppwr_get('rep:' . $rid);
            if (!$r) {
                continue;
            }
            $f = ppwr_file_meta($r['fileId']);
            $f && $files['Rapoarte/' . $f['name']] = ppwr_file_bytes($f);
            foreach ($r['annexFileIds'] ?? [] as $aid) {
                $af = ppwr_file_meta($aid);
                $af && $files['Rapoarte/' . $af['name']] = ppwr_file_bytes($af);
            }
        }
        $bytes = ppwr_zip($files);
        ppwr_log(['by' => $who, 'client' => $client, 'productId' => $d['id'], 'doc' => 'zip', 'code' => $code . ' · dosar complet', 'rev' => null]);
        $kind = ppwr_category($d['cat'])['kind'] === 'ppwr' ? 'Dosar_PPWR_' : 'Documentatie_';
        download_bytes($bytes, 'application/zip', $kind . $code . '.zip', false);
    }
    fail('Operațiune inexistentă.', 404);
}

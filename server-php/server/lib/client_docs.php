<?php
declare(strict_types=1);
/**
 * 2.24.0 · Documentele clienților și contractele.
 *
 *  - Documentele fiecărui client, pe tipuri: contracte și acte adiționale, certificatul de înregistrare (CUI),
 *    documentație tehnică, alte documente. Le încarcă echipa (din fișa clientului) sau clientul (din portal); fiecare
 *    vede ce i se arată și ce a încărcat.
 *  - Contractele se generează din șabloane cu revizii (editorul intern, aceleași fonturi, îngroșate doar titlurile):
 *    contractul preia datele clientului (din registru / portal) și termenul de plată agreat. La o revizie nouă a
 *    șablonului, clienții cu contract pe o revizie mai veche primesc un act adițional (articolele schimbate).
 *  - Trimiterea (portal / e-mail), deschiderea și semnarea (acceptare electronică în portal: numele, funcția, data,
 *    IP-ul, amprenta documentului) se trec în jurnalul fiecărui document.
 *
 * Fără tabele noi: rânduri JSON în settings.
 *   cdoc:cfg            numerotarea contractelor (prefix, numărul următor)
 *   cdoc:tpl:<id>       șablonul de contract: ciorna și reviziile publicate (titlul, preambulul, articolele, nota)
 *   cdoc:doc:<id>       documentul clientului: încărcat (fișierul) sau generat (contract / act adițional, cu articolele
 *                       și datele clientului „înghețate” la emitere: PDF-ul iese identic oricând), cu jurnalul
 * Fișierele încărcate stau în data_dir/documente-clienti, cu nume aleatoriu; descărcarea trece prin verificarea drepturilor.
 */

const CDOC = 'cdoc:';
const CDOC_TYPES = [
    'contract' => 'Contract',
    'addendum' => 'Act adițional',
    'cui' => 'Certificat de înregistrare (CUI)',
    'technical' => 'Documentație tehnică',
    'other' => 'Alt document',
];
/** Ce poate încărca clientul din portal. */
const CDOC_CLIENT_TYPES = ['cui', 'contract', 'other'];
const CDOC_FILE_MAX = 30 * 1024 * 1024;
const CDOC_CHUNK = 3 * 1024 * 1024;
const CDOC_MIMES = [
    'application/pdf' => 'pdf', 'image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp',
    'application/msword' => 'doc', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' => 'docx',
    'application/vnd.ms-excel' => 'xls', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' => 'xlsx',
];
const CDOC_STATUS = [
    'draft' => 'Ciornă (netrimis)', 'sent' => 'Trimis', 'viewed' => 'Deschis de client', 'signed' => 'Semnat', 'cancelled' => 'Anulat',
];

// ——— Stocare ————————————————————————————————————————————————————————————————————————————————————————

function cdoc_get(string $k, mixed $def = null): mixed
{
    $v = setting(CDOC . $k);
    return $v === null ? $def : decode($v);
}

function cdoc_put(string $k, mixed $v): void
{
    set_setting(CDOC . $k, jencode($v));
}

function cdoc_del(string $k): void
{
    sql('DELETE FROM settings WHERE `key`=?', CDOC . $k);
}

/** Documentele unui client (sau toate), cele mai noi întâi. */
function cdoc_docs(?string $clientId = null): array
{
    $rows = $clientId === null
        ? rows("SELECT `value` FROM settings WHERE `key` LIKE 'cdoc:doc:%'")
        : rows("SELECT `value` FROM settings WHERE `key` LIKE 'cdoc:doc:%' AND JSON_UNQUOTE(JSON_EXTRACT(`value`,'$.clientId'))=?", $clientId);
    $out = array_map(fn($r) => decode($r['value']), $rows);
    usort($out, fn($a, $b) => strcmp($b['createdAt'], $a['createdAt']));
    return $out;
}

function cdoc_doc(string $id): array
{
    $d = preg_match('/^[A-Za-z0-9-]{1,100}$/D', $id) ? cdoc_get('doc:' . $id) : null;
    if (!$d) {
        fail('Documentul nu există.', 404);
    }
    return $d;
}

function cdoc_put_doc(array $d): void
{
    $d['updatedAt'] = now_iso();
    cdoc_put('doc:' . $d['id'], $d);
}

function cdoc_event(array &$d, string $kind, array $who, array $extra = []): void
{
    $d['events'][] = ['at' => now_iso(), 'kind' => $kind, 'by' => $who] + $extra;
    $d['events'] = array_slice($d['events'], -200);
}

function cdoc_staff(array $u): array
{
    return ['kind' => 'staff', 'id' => $u['id'], 'name' => $u['name']];
}

function cdoc_client_who(array $acc, array $c): array
{
    return ['kind' => 'client', 'id' => $c['id'], 'name' => $c['name'] . ' (' . $acc['email'] . ')'];
}

/** Șabloanele de contract și reviziile publicate: administratorul și responsabilul cu documentația. */
function cdoc_can_manage(array $u): bool
{
    if ($u['role'] === 'admin') {
        return true;
    }
    require_once __DIR__ . '/ppwr.php';
    return ppwr_role($u) === 'manager';
}

function cdoc_need_manage(array $u): void
{
    cdoc_can_manage($u) || fail('Contractele și șabloanele lor le gestionează administratorul sau responsabilul cu documentația.', 403);
}

// ——— Fișierele ——————————————————————————————————————————————————————————————————————————————————

function cdoc_dir(): string
{
    $d = $GLOBALS['data_dir'] . '/documente-clienti';
    if (!is_dir($d) && !mkdir($d, 0700, true) && !is_dir($d)) {
        fail('Folderul documentelor nu poate fi creat (drepturi de scriere în folderul de date).', 500);
    }
    return $d;
}

function cdoc_file_mime(string $path, string $name): string
{
    $mime = function_exists('finfo_open') ? (string)finfo_file(finfo_open(FILEINFO_MIME_TYPE), $path) : '';
    if ($mime === '' || $mime === 'application/octet-stream') {
        $head = (string)file_get_contents($path, false, null, 0, 8);
        $mime = str_starts_with($head, '%PDF') ? 'application/pdf' : (str_starts_with($head, "\xFF\xD8") ? 'image/jpeg'
            : (str_starts_with($head, "\x89PNG") ? 'image/png' : $mime));
    }
    $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
    $byExt = ['docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'doc' => 'application/msword', 'xls' => 'application/vnd.ms-excel'];
    if (isset($byExt[$ext]) && in_array($mime, ['application/zip', 'application/octet-stream', 'application/x-ole-storage', 'application/CDFV2', 'application/vnd.ms-office'], true)) {
        $mime = $byExt[$ext];
    }
    return $mime;
}

/**
 * Încărcarea pe bucăți de 3 MB (maximum 30 MB): {name, size, total, index, uploadId, data}. La ultima bucată, $done
 * primește fișierul salvat și întoarce documentul creat.
 */
function cdoc_upload(array $b, array $who, callable $done): array
{
    $dir = cdoc_dir();
    $total = (int)($b['total'] ?? 1);
    $index = (int)($b['index'] ?? 0);
    $owner = $who['kind'] . ':' . $who['id'];
    if ($total < 1 || $total > (int)ceil(CDOC_FILE_MAX / CDOC_CHUNK) || $index < 0 || $index >= $total) {
        fail('Încărcarea nu este validă.');
    }
    $bytes = base64_decode((string)($b['data'] ?? ''), true);
    if ($bytes === false || $bytes === '' || strlen($bytes) > CDOC_CHUNK) {
        fail('Fișierul nu a fost primit complet.');
    }
    if ($index === 0) {
        $size = (int)($b['size'] ?? 0);
        if ($size < 1 || $size > CDOC_FILE_MAX) {
            fail('Fișierul depășește 30 MB.');
        }
        foreach (glob($dir . '/tmp-*') ?: [] as $old) {
            @filemtime($old) < time() - 86400 && @unlink($old);
        }
        $id = bin2hex(random_bytes(16));
        $name = mb_substr(trim((string)preg_replace('/[^\pL\pN\s.\-_()]/u', '_', basename(clean_text((string)($b['name'] ?? 'document'))))), 0, 180) ?: 'document';
        $meta = ['name' => $name, 'size' => $size, 'total' => $total, 'next' => 1, 'owner' => $owner];
        file_put_contents($dir . '/tmp-' . $id, $bytes, LOCK_EX) === strlen($bytes) || fail('Fișierul nu a putut fi salvat pe server.', 500);
    } else {
        $id = (string)($b['uploadId'] ?? '');
        $meta = preg_match('/^[a-f0-9]{32}$/D', $id) && is_file($dir . '/tmp-' . $id . '.json') ? json_decode((string)file_get_contents($dir . '/tmp-' . $id . '.json'), true) : null;
        if (!$meta || $meta['owner'] !== $owner || $meta['next'] !== $index || $meta['total'] !== $total) {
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
    $mime = cdoc_file_mime($tmp, $meta['name']);
    if (!isset(CDOC_MIMES[$mime])) {
        @unlink($tmp);
        fail('Se acceptă PDF, imagini (JPG, PNG), Word sau Excel.');
    }
    $path = bin2hex(random_bytes(16));
    rename($tmp, $dir . '/' . $path) || fail('Fișierul nu a putut fi salvat pe server.', 500);
    $file = ['name' => $meta['name'], 'mime' => $mime, 'size' => $meta['size'], 'path' => $path, 'sha256' => hash_file('sha256', $dir . '/' . $path)];
    return ['done' => true] + $done($file);
}

function cdoc_send_file(array $file, bool $inline): never
{
    $p = cdoc_dir() . '/' . basename($file['path']);
    if (!is_file($p)) {
        fail('Fișierul lipsește de pe server.', 404);
    }
    $inline = $inline && in_array($file['mime'], ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'], true);
    header('Content-Type: ' . $file['mime']);
    header('Content-Length: ' . filesize($p));
    header('Content-Disposition: ' . ($inline ? 'inline' : 'attachment') . "; filename*=UTF-8''" . rawurlencode($file['name']));
    if ($file['mime'] !== 'application/pdf') {
        header("Content-Security-Policy: default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox");
    }
    readfile($p);
    exit;
}

/** Un document încărcat: tipul, titlul (implicit numele fișierului), vizibil clientului sau doar intern. */
function cdoc_new_upload(string $clientId, array $file, string $type, string $title, bool $visible, array $who): array
{
    isset(CDOC_TYPES[$type]) || fail('Alegeți tipul documentului.');
    $d = ['id' => uuid(), 'clientId' => $clientId, 'type' => $type, 'title' => $title !== '' ? $title : $file['name'], 'source' => $who['kind'],
        'visible' => $who['kind'] === 'client' ? true : $visible, 'file' => $file, 'status' => null, 'events' => [], 'createdAt' => now_iso(), 'createdBy' => $who];
    cdoc_event($d, 'uploaded', $who);
    cdoc_put_doc($d);
    return $d;
}

// ——— Șabloanele de contract ——————————————————————————————————————————————————————————————————————

/** Câmpurile automate din șablon (în text: {{camp}}). */
const CDOC_FIELDS = [
    'numarContract' => 'numărul contractului', 'dataContract' => 'data contractului', 'firmaNoastra' => 'firma noastră',
    'cuiNostru' => 'CUI-ul nostru', 'adresaNoastra' => 'sediul nostru', 'reprezentantNostru' => 'cine semnează pentru noi',
    'functieReprezentant' => 'funcția lui', 'localitate' => 'localitatea semnării', 'client' => 'denumirea clientului',
    'cuiClient' => 'CUI-ul clientului', 'regComClient' => 'nr. registrul comerțului', 'adresaClient' => 'sediul social al clientului',
    'adresaLivrare' => 'adresa de descărcare', 'puncteLucru' => 'punctele de lucru', 'contactClient' => 'persoana de contact',
    'emailClient' => 'e-mailul clientului', 'telefonClient' => 'telefonul clientului', 'termenPlata' => 'termenul de plată (ex. 30 de zile)',
    'conditiiPlata' => 'condițiile de plată',
];

function cdoc_default_template(): array
{
    $a = fn(string $id, string $title, string $text) => ['id' => $id, 'title' => $title, 'text' => $text];
    return [
        'title' => 'Contract de vânzare-cumpărare',
        'intro' => "Între {{firmaNoastra}}, cu sediul în {{adresaNoastra}}, CUI {{cuiNostru}}, reprezentată de {{reprezentantNostru}}, în calitate de {{functieReprezentant}}, denumită în continuare Vânzătorul,\n\nși {{client}}, cu sediul în {{adresaClient}}, CUI {{cuiClient}}, nr. de înregistrare {{regComClient}}, denumită în continuare Cumpărătorul,\n\ns-a încheiat prezentul contract, în următoarele condiții:",
        'articles' => [
            $a('obiect', 'Obiectul contractului', 'Vânzătorul livrează Cumpărătorului ambalaje (flacoane, borcane, capace, ambalaje flexibile și alte produse din oferta Vânzătorului), în cantitățile, la prețurile și în condițiile stabilite prin comenzile confirmate de părți.'),
            $a('pret', 'Prețul și condițiile de plată', "Prețurile sunt cele din ofertele și confirmările de comandă transmise Cumpărătorului, fără TVA.\n\nCumpărătorul plătește facturile în termen de {{termenPlata}} de la data emiterii facturii. {{conditiiPlata}}\n\nÎntârzierea plății atrage penalități de 0,1% pe zi din suma neachitată, fără a depăși valoarea acesteia."),
            $a('livrare', 'Livrarea', "Livrarea se face la adresa de descărcare a Cumpărătorului ({{adresaLivrare}}) sau la punctele lui de lucru, ori prin ridicare de la sediul Vânzătorului, după cum se stabilește la comandă.\n\nPunctele de lucru ale Cumpărătorului: {{puncteLucru}}."),
            $a('calitate', 'Calitatea și recepția', 'Produsele respectă specificațiile din fișele tehnice ale Vânzătorului. Cumpărătorul verifică marfa la recepție; neconformitățile se comunică în scris în cel mult 5 zile lucrătoare de la livrare.'),
            $a('obligatii', 'Obligațiile părților', "Vânzătorul livrează produsele conforme, la termenele confirmate, împreună cu documentele de însoțire.\n\nCumpărătorul plătește prețul la termen și preia marfa la data și locul convenite."),
            $a('forta', 'Forța majoră', 'Niciuna dintre părți nu răspunde pentru neexecutarea obligațiilor cauzată de forța majoră, notificată celeilalte părți în cel mult 5 zile de la apariție.'),
            $a('durata', 'Durata și încetarea', 'Contractul se încheie pe durată nedeterminată, de la data semnării. Oricare parte îl poate denunța cu o notificare scrisă de 30 de zile, fără a afecta comenzile în curs.'),
            $a('litigii', 'Litigii', 'Neînțelegerile se rezolvă pe cale amiabilă; în caz contrar, de instanțele competente de la sediul Vânzătorului.'),
            $a('final', 'Dispoziții finale', "Modificările contractului se fac prin act adițional, semnat de ambele părți. Semnarea electronică în portalul clienților ELECTRIC, cu contul Cumpărătorului, are aceeași valoare ca semnătura olografă.\n\nPersoana de contact a Cumpărătorului: {{contactClient}}, {{telefonClient}}, {{emailClient}}."),
        ],
    ];
}

function cdoc_templates(): array
{
    $list = array_map(fn($r) => decode($r['value']), rows("SELECT `value` FROM settings WHERE `key` LIKE 'cdoc:tpl:%'"));
    if (!$list) {
        // Primul șablon: ciorna de pornire, de verificat și publicat (revizia 1) înainte de prima generare.
        $t = ['id' => uuid(), 'name' => 'Contract de vânzare-cumpărare', 'draft' => cdoc_default_template() + ['updatedAt' => now_iso(), 'updatedBy' => null],
            'revisions' => [], 'createdAt' => now_iso()];
        cdoc_put('tpl:' . $t['id'], $t);
        $list = [$t];
    }
    usort($list, fn($a, $b) => strcmp($a['createdAt'], $b['createdAt']));
    return $list;
}

function cdoc_template(string $id): array
{
    $t = preg_match('/^[A-Za-z0-9-]{1,100}$/D', $id) ? cdoc_get('tpl:' . $id) : null;
    $t || fail('Șablonul nu există.', 404);
    return $t;
}

function cdoc_last_rev(array $t): ?array
{
    return $t['revisions'] ? $t['revisions'][array_key_last($t['revisions'])] : null;
}

/** Conținutul șablonului (titlu, preambul, articole), curățat. */
function cdoc_clean_content(array $b): array
{
    $t = fn($v, $max) => mb_substr(trim(str_replace("\r", '', clean_text((string)($v ?? '')))), 0, $max);
    $title = $t($b['title'] ?? '', 200);
    $title !== '' || fail('Completează titlul contractului.');
    $articles = [];
    $ids = [];
    foreach (array_slice((array)($b['articles'] ?? []), 0, 60) as $a) {
        $id = preg_match('/^[A-Za-z0-9_-]{1,60}$/D', (string)($a['id'] ?? '')) ? $a['id'] : substr(bin2hex(random_bytes(6)), 0, 12);
        isset($ids[$id]) && ($id = substr(bin2hex(random_bytes(6)), 0, 12));
        $ids[$id] = true;
        $title2 = $t($a['title'] ?? '', 200);
        $text = $t($a['text'] ?? '', 12000);
        if ($title2 === '' && $text === '') {
            continue;
        }
        $title2 !== '' || fail('Fiecare articol are un titlu.');
        $articles[] = ['id' => $id, 'title' => $title2, 'text' => $text];
    }
    $articles || fail('Contractul are cel puțin un articol.');
    return ['title' => $title, 'intro' => $t($b['intro'] ?? '', 6000), 'articles' => $articles];
}

function cdoc_template_save(array $u, array $b): array
{
    cdoc_need_manage($u);
    return atomic(function () use ($u, $b) {
        $content = cdoc_clean_content($b);
        $name = mb_substr(trim(clean_text((string)($b['name'] ?? ''))), 0, 120) ?: $content['title'];
        if (!empty($b['id'])) {
            $t = cdoc_template((string)$b['id']);
        } else {
            $t = ['id' => uuid(), 'revisions' => [], 'createdAt' => now_iso()];
        }
        $t['name'] = $name;
        $t['draft'] = $content + ['updatedAt' => now_iso(), 'updatedBy' => cdoc_staff($u)];
        cdoc_put('tpl:' . $t['id'], $t);
        audit($u, 'Contracte · șablon salvat', $name);
        return ['template' => cdoc_template_view($t)];
    });
}

/** Ce s-a schimbat între două revizii (pe articole): noi, modificate, scoase; și preambulul / titlul. */
function cdoc_changes(?array $from, array $to): array
{
    $old = $from ? array_column($from['articles'], null, 'id') : [];
    $new = array_column($to['articles'], null, 'id');
    $out = ['added' => [], 'changed' => [], 'removed' => [], 'intro' => $from !== null && ($from['intro'] ?? '') !== ($to['intro'] ?? '')];
    foreach ($to['articles'] as $i => $a) {
        if (!isset($old[$a['id']])) {
            $out['added'][] = $a['id'];
        } elseif ($old[$a['id']]['title'] !== $a['title'] || $old[$a['id']]['text'] !== $a['text']) {
            $out['changed'][] = $a['id'];
        }
    }
    foreach ($old as $id => $a) {
        isset($new[$id]) || $out['removed'][] = $id;
    }
    return $out;
}

function cdoc_template_publish(array $u, array $b): array
{
    cdoc_need_manage($u);
    return atomic(function () use ($u, $b) {
        $t = cdoc_template((string)($b['id'] ?? ''));
        $content = cdoc_clean_content($t['draft']);
        $last = cdoc_last_rev($t);
        if ($last && cdoc_same_content($last, $content)) {
            fail('Ciorna este la fel cu revizia ' . $last['rev'] . ': nu este nimic de publicat.');
        }
        $note = mb_substr(trim(clean_text((string)($b['note'] ?? ''))), 0, 500);
        if ($last && $note === '') {
            fail('Scrie pe scurt ce se schimbă (apare în istoricul reviziilor).');
        }
        $rev = ($last['rev'] ?? 0) + 1;
        $t['revisions'][] = $content + ['rev' => $rev, 'note' => $note ?: 'Prima revizie', 'publishedAt' => now_iso(), 'by' => cdoc_staff($u),
            'changes' => cdoc_changes($last, $content)];
        // Ciorna devine textul publicat (corectat), ca să nu apară „modificări nepublicate” imediat după publicare.
        $t['draft'] = $content + ['updatedAt' => $t['draft']['updatedAt'] ?? now_iso(), 'updatedBy' => $t['draft']['updatedBy'] ?? cdoc_staff($u)];
        cdoc_put('tpl:' . $t['id'], $t);
        audit($u, 'Contracte · revizie publicată', $t['name'] . ' · revizia ' . $rev);
        return ['template' => cdoc_template_view($t)];
    });
}

function cdoc_same_content(array $a, array $b): bool
{
    $k = fn($x) => jencode(['title' => $x['title'], 'intro' => $x['intro'] ?? '', 'articles' => $x['articles']]);
    return $k($a) === $k($b);
}

function cdoc_template_view(array $t): array
{
    $last = cdoc_last_rev($t);
    return ['id' => $t['id'], 'name' => $t['name'], 'draft' => $t['draft'], 'createdAt' => $t['createdAt'],
        'draftChanged' => !$last || !cdoc_same_content($last, $t['draft']),
        'revisions' => array_map(fn($r) => $r, $t['revisions']), 'lastRev' => $last['rev'] ?? null];
}

// ——— Contractele și actele adiționale ——————————————————————————————————————————————————————————————

function cdoc_cfg(): array
{
    return array_replace(['prefix' => 'CTR', 'next' => 1], cdoc_get('cfg', []));
}

/** Termenul de plată, ca text: „30 de zile”, „1 zi”, „la livrare”. */
function cdoc_payment_text(?int $days): string
{
    if ($days === null) {
        return '';
    }
    if ($days === 0) {
        return 'la livrare';
    }
    return $days . ($days === 1 ? ' zi' : ($days < 20 ? ' zile' : ' de zile'));
}

/** Datele clientului folosite în contract (înghețate la emitere). */
function cdoc_client_values(array $c): array
{
    require_once __DIR__ . '/ppwr.php';
    $cfg = ppwr_cfg();
    $hq = address_text($c['hq'] ?? null);
    $delivery = address_text(!empty($c['deliverySame']) && !empty($c['hq']) ? $c['hq'] : ($c['delivery'] ?? null));
    $points = array_map(fn($w) => $w['name'] . ' (' . address_text($w) . ')', $c['workPoints'] ?? []);
    $days = isset($c['paymentDays']) && $c['paymentDays'] !== null ? (int)$c['paymentDays'] : null;
    return [
        'firmaNoastra' => $cfg['company']['name'], 'cuiNostru' => $cfg['company']['cui'], 'adresaNoastra' => $cfg['company']['address'],
        'reprezentantNostru' => $cfg['docSigner']['name'], 'functieReprezentant' => $cfg['docSigner']['function'], 'localitate' => $cfg['place'],
        'client' => $c['name'], 'cuiClient' => $c['cui'] ?? '', 'regComClient' => $c['company']['regCom'] ?? '', 'adresaClient' => $hq ?: $delivery,
        'adresaLivrare' => $delivery ?: $hq, 'puncteLucru' => $points ? implode('; ', $points) : 'nu sunt declarate',
        'contactClient' => $c['contactName'] ?? '', 'emailClient' => $c['email'] ?? '', 'telefonClient' => $c['phone'] ?? '',
        // un câmp gol ar apărea „…” în document: condițiile de plată lipsă = nimic
        'termenPlata' => cdoc_payment_text($days) ?: 'stabilit la fiecare comandă', 'conditiiPlata' => ($c['paymentNote'] ?? '') !== '' ? $c['paymentNote'] : ' ',
        'paymentDays' => $days,
    ];
}

/** Contractul clientului (cel mai nou, neanulat) și actele lui adiționale. */
function cdoc_contract_chain(string $clientId, ?array $docs = null): array
{
    $docs ??= cdoc_docs($clientId);
    $contract = null;
    foreach ($docs as $d) {
        if ($d['type'] === 'contract' && !empty($d['generated']) && $d['status'] !== 'cancelled') {
            $contract = $d;
            break;
        }
    }
    if (!$contract) {
        return ['contract' => null, 'addenda' => [], 'rev' => null];
    }
    $addenda = array_values(array_filter($docs, fn($d) => $d['type'] === 'addendum' && ($d['generated']['contractId'] ?? null) === $contract['id'] && $d['status'] !== 'cancelled'));
    usort($addenda, fn($a, $b) => $a['generated']['no'] <=> $b['generated']['no']);
    $rev = $contract['generated']['templateRev'];
    foreach ($addenda as $a) {
        $rev = max($rev, $a['generated']['templateRev']);
    }
    return ['contract' => $contract, 'addenda' => $addenda, 'rev' => $rev];
}

function cdoc_issue_contract(array $u, string $templateId, array $c): array
{
    $t = cdoc_template($templateId);
    $rev = cdoc_last_rev($t) ?? fail('Publică întâi revizia 1 a șablonului (după verificare).');
    $chain = cdoc_contract_chain($c['id']);
    if ($chain['contract']) {
        fail($c['name'] . ' are deja contractul ' . $chain['contract']['generated']['number'] . ': modificările se fac prin act adițional.');
    }
    $cfg = cdoc_cfg();
    $number = $cfg['prefix'] . '-' . str_pad((string)$cfg['next'], 4, '0', STR_PAD_LEFT);
    $cfg['next']++;
    cdoc_put('cfg', $cfg);
    $who = cdoc_staff($u);
    $d = ['id' => uuid(), 'clientId' => $c['id'], 'type' => 'contract', 'title' => $rev['title'] . ' nr. ' . $number, 'source' => 'generated', 'visible' => false,
        'status' => 'draft', 'events' => [], 'createdAt' => now_iso(), 'createdBy' => $who,
        'generated' => ['kind' => 'contract', 'templateId' => $t['id'], 'templateName' => $t['name'], 'templateRev' => $rev['rev'], 'number' => $number,
            'date' => now_iso(), 'title' => $rev['title'], 'intro' => $rev['intro'], 'articles' => $rev['articles'], 'values' => cdoc_client_values($c)]];
    cdoc_event($d, 'issued', $who, ['note' => 'Revizia ' . $rev['rev'] . ' a șablonului']);
    cdoc_put_doc($d);
    return $d;
}

function cdoc_issue_addendum(array $u, array $c, array $chain, array $t): ?array
{
    $rev = cdoc_last_rev($t);
    if (!$rev || !$chain['contract'] || $chain['rev'] >= $rev['rev'] || $chain['contract']['generated']['templateId'] !== $t['id']) {
        return null;
    }
    // Ce se schimbă față de revizia pe care o are clientul acum (contractul sau ultimul act adițional).
    $from = null;
    foreach ($t['revisions'] as $r) {
        $r['rev'] === $chain['rev'] && ($from = $r);
    }
    $ch = cdoc_changes($from, $rev);
    $no = count($chain['addenda']) + 1;
    $number = $chain['contract']['generated']['number'];
    $who = cdoc_staff($u);
    $d = ['id' => uuid(), 'clientId' => $c['id'], 'type' => 'addendum', 'title' => 'Act adițional nr. ' . $no . ' la contractul ' . $number, 'source' => 'generated',
        'visible' => false, 'status' => 'draft', 'events' => [], 'createdAt' => now_iso(), 'createdBy' => $who,
        'generated' => ['kind' => 'addendum', 'contractId' => $chain['contract']['id'], 'contractNumber' => $number, 'contractDate' => $chain['contract']['generated']['date'],
            'no' => $no, 'templateId' => $t['id'], 'templateName' => $t['name'], 'templateRev' => $rev['rev'], 'fromRev' => $chain['rev'], 'date' => now_iso(),
            'title' => $rev['title'], 'note' => $rev['note'], 'articles' => $rev['articles'], 'previous' => $from['articles'] ?? [], 'changes' => $ch,
            'values' => cdoc_client_values($c)]];
    cdoc_event($d, 'issued', $who, ['note' => 'Revizia ' . $chain['rev'] . ' → ' . $rev['rev']]);
    cdoc_put_doc($d);
    return $d;
}

/** Lista contractelor: toți clienții activi, cu termenul de plată, contractul, revizia și ce urmează. */
function cdoc_overview(array $u): array
{
    $templates = cdoc_templates();
    $last = [];
    foreach ($templates as $t) {
        $last[$t['id']] = cdoc_last_rev($t)['rev'] ?? null;
    }
    $all = cdoc_docs();
    $byClient = [];
    foreach ($all as $d) {
        $byClient[$d['clientId']][] = $d;
    }
    $rows = [];
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'client:%'") as $r) {
        $c = decode($r['value']);
        if (($c['active'] ?? true) === false) {
            continue;
        }
        $docs = $byClient[$c['id']] ?? [];
        $chain = cdoc_contract_chain($c['id'], $docs);
        $open = array_values(array_filter([$chain['contract'], ...$chain['addenda']], fn($d) => $d && $d['status'] !== 'signed'));
        $tplId = $chain['contract']['generated']['templateId'] ?? null;
        $rows[] = [
            'clientId' => $c['id'], 'name' => $c['name'], 'cui' => $c['cui'] ?? '', 'segment' => $c['segment'],
            'paymentDays' => $c['paymentDays'] ?? null, 'paymentNote' => $c['paymentNote'] ?? '',
            'contract' => $chain['contract'] ? cdoc_doc_view($chain['contract']) : null,
            'addenda' => array_map('cdoc_doc_view', $chain['addenda']), 'rev' => $chain['rev'],
            'behind' => $tplId && $chain['rev'] !== null && ($last[$tplId] ?? null) !== null && $chain['rev'] < $last[$tplId],
            'open' => array_map(fn($d) => ['id' => $d['id'], 'title' => $d['title'], 'status' => $d['status']], $open),
            'uploads' => count(array_filter($docs, fn($d) => empty($d['generated']))),
            'portal' => (bool)portal_get_safe($c['id']),
        ];
    }
    usort($rows, fn($a, $b) => strcmp(fold_text($a['name']), fold_text($b['name'])));
    return ['rows' => $rows, 'templates' => array_map('cdoc_template_view', $templates), 'fields' => CDOC_FIELDS, 'status' => CDOC_STATUS,
        'types' => CDOC_TYPES, 'canManage' => cdoc_can_manage($u), 'cfg' => cdoc_cfg()];
}

function portal_get_safe(string $clientId): ?array
{
    require_once __DIR__ . '/portal.php';
    $a = portal_get($clientId);
    return $a && in_array($a['status'] ?? '', ['active', 'invited'], true) ? $a : null;
}

function cdoc_doc_view(array $d, bool $forClient = false): array
{
    $v = ['id' => $d['id'], 'clientId' => $d['clientId'], 'type' => $d['type'], 'typeName' => CDOC_TYPES[$d['type']] ?? $d['type'], 'title' => $d['title'],
        'source' => $d['source'], 'visible' => $d['visible'], 'status' => $d['status'], 'statusName' => $d['status'] ? CDOC_STATUS[$d['status']] : null,
        'createdAt' => $d['createdAt'], 'createdBy' => $d['createdBy']['name'] ?? '', 'byClient' => ($d['createdBy']['kind'] ?? '') === 'client',
        'file' => !empty($d['file']) ? ['name' => $d['file']['name'], 'mime' => $d['file']['mime'], 'size' => $d['file']['size']] : null,
        'signature' => $d['signature'] ?? null];
    if (!empty($d['generated'])) {
        $g = $d['generated'];
        $v['generated'] = ['kind' => $g['kind'], 'number' => $g['number'] ?? $g['contractNumber'], 'no' => $g['no'] ?? null, 'templateRev' => $g['templateRev'],
            'fromRev' => $g['fromRev'] ?? null, 'date' => $g['date'], 'templateName' => $g['templateName'], 'note' => $g['note'] ?? null];
    }
    if ($forClient) {
        unset($v['visible'], $v['createdBy']);
        $v['signature'] = isset($d['signature']) ? array_intersect_key($d['signature'], array_flip(['name', 'role', 'at', 'by'])) : null;
    } else {
        $v['events'] = $d['events'];
    }
    return $v;
}

// ——— PDF-ul contractului / actului adițional ——————————————————————————————————————————————————————

/** Textul unui articol: paragrafe (rând gol între ele) și liste („- ” la început de rând). */
function cdoc_text_blocks(string $text): array
{
    $out = [];
    foreach (preg_split('/\n\s*\n/', trim($text)) as $para) {
        $lines = array_values(array_filter(array_map('trim', explode("\n", $para)), fn($l) => $l !== ''));
        if (!$lines) {
            continue;
        }
        if (count(array_filter($lines, fn($l) => str_starts_with($l, '- '))) === count($lines)) {
            $out[] = ['t' => 'ul', 'items' => array_map(fn($l) => substr($l, 2), $lines)];
        } else {
            $out[] = ['t' => 'p', 'text' => implode(' ', $lines)];
        }
    }
    return $out;
}

/** Îngroșarea se folosește doar la titluri: „**” scris în text se scoate. */
function cdoc_plain(string $s): string
{
    return str_replace('**', '', $s);
}

function cdoc_pdf_model(array $d, ?array $sample = null): array
{
    require_once __DIR__ . '/ppwr.php';
    $cfg = ppwr_cfg();
    $g = $sample ?? $d['generated'];
    $values = array_map(fn($v) => is_string($v) ? cdoc_plain($v) : $v, $g['values']);
    $date = date('d.m.Y', strtotime($g['date']));
    $values['numarContract'] = $g['number'] ?? ($g['contractNumber'] ?? '—');
    $values['dataContract'] = date('d.m.Y', strtotime($g['kind'] === 'addendum' ? $g['contractDate'] : $g['date']));
    $blocks = [];
    $artNo = fn(array $arts, string $id) => (array_search($id, array_column($arts, 'id'), true) ?: 0) + 1;
    if ($g['kind'] === 'addendum') {
        $title = 'Act adițional nr. ' . $g['no'] . ' la contractul nr. ' . $g['contractNumber'];
        $blocks[] = ['t' => 'p', 'text' => 'Între ' . $values['firmaNoastra'] . ', în calitate de Vânzător, și ' . $values['client'] . ' (CUI ' . $values['cuiClient']
            . '), în calitate de Cumpărător, părți ale contractului nr. ' . $g['contractNumber'] . ' din ' . $values['dataContract'] . ', s-a încheiat prezentul act adițional, '
            . 'potrivit reviziei ' . $g['templateRev'] . ' a condițiilor contractuale' . (!empty($g['note']) ? ' (' . cdoc_plain($g['note']) . ')' : '') . ', după cum urmează:'];
        $n = 0;
        $prev = array_column($g['previous'] ?? [], null, 'id');
        foreach ($g['articles'] as $a) {
            $num = $artNo($g['articles'], $a['id']);
            if (in_array($a['id'], $g['changes']['changed'], true)) {
                $blocks[] = ['t' => 'h', 'text' => 'Art. ' . (++$n) . '. Se modifică articolul ' . $num . ' (' . cdoc_plain($a['title']) . ')'];
                $blocks[] = ['t' => 'p', 'text' => 'Articolul ' . $num . ' va avea următorul cuprins:'];
                array_push($blocks, ...cdoc_text_blocks(cdoc_plain($a['text'])));
            } elseif (in_array($a['id'], $g['changes']['added'], true)) {
                $blocks[] = ['t' => 'h', 'text' => 'Art. ' . (++$n) . '. Se introduce articolul ' . $num . ' (' . cdoc_plain($a['title']) . ')'];
                $blocks[] = ['t' => 'p', 'text' => 'Cu următorul cuprins:'];
                array_push($blocks, ...cdoc_text_blocks(cdoc_plain($a['text'])));
            }
        }
        foreach ($g['changes']['removed'] as $id) {
            $num = $artNo($g['previous'] ?? [], $id);
            $blocks[] = ['t' => 'h', 'text' => 'Art. ' . (++$n) . '. Se abrogă articolul ' . $num . ' (' . cdoc_plain($prev[$id]['title'] ?? '') . ') din versiunea anterioară'];
        }
        $blocks[] = ['t' => 'h', 'text' => 'Art. ' . (++$n) . '. Dispoziții finale'];
        $blocks[] = ['t' => 'p', 'text' => 'Celelalte prevederi ale contractului rămân neschimbate. Actul adițional intră în vigoare la data semnării de către ambele părți.'];
    } else {
        $title = $g['title'] . ' nr. ' . $g['number'] . ' din ' . $date;
        $g['intro'] !== '' && array_push($blocks, ...cdoc_text_blocks(cdoc_plain($g['intro'])));
        foreach ($g['articles'] as $i => $a) {
            $blocks[] = ['t' => 'h', 'text' => 'Art. ' . ($i + 1) . '. ' . cdoc_plain($a['title'])];
            array_push($blocks, ...cdoc_text_blocks(cdoc_plain($a['text'])));
        }
    }
    // Semnăturile: Vânzătorul (reprezentantul firmei) și Cumpărătorul (semnarea electronică din portal sau olografă).
    $s = $d['signature'] ?? null;
    $clientSign = $s
        ? ($s['by'] === 'portal'
            ? 'Semnat electronic în portalul clienților de ' . $s['name'] . ($s['role'] !== '' ? ', ' . $s['role'] : '') . ', la ' . date('d.m.Y H:i', strtotime($s['at']))
                . ' (IP ' . $s['ip'] . '). Amprenta documentului: ' . substr($s['hash'], 0, 16)
            : 'Semnat olograf de ' . $s['name'] . ($s['role'] !== '' ? ', ' . $s['role'] : '') . ', la ' . date('d.m.Y', strtotime($s['at'])))
        : 'Semnătura: ____________________';
    $blocks[] = ['t' => 'p', 'text' => 'Încheiat la ' . $values['localitate'] . ', la data ' . $date . ', în format electronic, câte un exemplar pentru fiecare parte.'];
    $blocks[] = ['t' => 'table', 'cols' => [['label' => 'VÂNZĂTOR', 'w' => 50, 'align' => 'left'], ['label' => 'CUMPĂRĂTOR', 'w' => 50, 'align' => 'left']], 'rows' => [
        [$values['firmaNoastra'], $values['client']],
        ['prin ' . $values['reprezentantNostru'] . ', ' . $values['functieReprezentant'], $s ? $s['name'] . ($s['role'] !== '' ? ', ' . $s['role'] : '') : 'prin reprezentantul legal'],
        ['Semnătura și ștampila', $clientSign],
    ]];
    $code = $g['kind'] === 'addendum' ? $g['contractNumber'] . '/AA' . $g['no'] : $g['number'];
    return ['type' => 'contract', 'layout' => 'document', 'lang' => 'ro', 'title' => $title, 'docName' => $g['kind'] === 'addendum' ? 'Act adițional' : 'Contract',
        'short' => '', 'meta' => ['subtitle' => '', 'footer' => '', 'site' => ''], 'accent' => 'red', 'code' => $code, 'rev' => $g['templateRev'], 'date' => $date,
        // exemplul șablonului (client fictiv) are „CIORNĂ” pe pagină; documentele clienților nu
        'draft' => $sample !== null && ($d['id'] ?? '') === 'exemplu', 'client' => null, 'signoff' => 'none', 'numbered' => false,
        'blocks' => $blocks, 'values' => $values + ['companyName' => $cfg['company']['name']], 'reports' => [], 'revisions' => [],
        'signers' => $cfg['signers'], 'docSigner' => $cfg['docSigner'], 'place' => $cfg['place'], 'stampFileId' => null, 'drawing' => null,
        'footerLabel' => $g['kind'] === 'addendum' ? 'Act adițional' : 'Contract'];
}

function cdoc_pdf(array $d, ?array $sample = null): string
{
    require_once __DIR__ . '/ppwr_pdf.php';
    return ppwr_render_pdf(cdoc_pdf_model($d, $sample));
}

/** Amprenta conținutului emis (numărul, articolele, datele clientului): se trece la semnare și pe PDF. */
function cdoc_content_hash(array $d): string
{
    $g = $d['generated'];
    return hash('sha256', jencode(['id' => $d['id'], 'kind' => $g['kind'], 'number' => $g['number'] ?? $g['contractNumber'], 'no' => $g['no'] ?? null,
        'rev' => $g['templateRev'], 'title' => $g['title'], 'intro' => $g['intro'] ?? '', 'articles' => $g['articles'], 'values' => $g['values']]));
}

function cdoc_pdf_name(array $d): string
{
    $g = $d['generated'];
    return 'ELECTRIC_' . ($g['kind'] === 'addendum' ? 'Act-aditional-' . $g['no'] . '_' . $g['contractNumber'] : 'Contract_' . $g['number']) . '.pdf';
}

/** Exemplul șablonului (ciorna sau o revizie), cu un client fictiv: pentru verificare înainte de publicare. */
function cdoc_template_sample(array $t, ?int $rev): string
{
    $content = $t['draft'];
    if ($rev !== null) {
        foreach ($t['revisions'] as $r) {
            $r['rev'] === $rev && ($content = $r);
        }
    }
    $client = ['id' => 'exemplu', 'name' => 'CLIENT EXEMPLU SRL', 'cui' => 'RO12345678', 'company' => ['regCom' => 'J39/1/2020'],
        'hq' => ['street' => 'Str. Exemplului nr. 1', 'city' => 'Focșani', 'county' => 'vrancea', 'postalCode' => ''], 'deliverySame' => true,
        'contactName' => 'Ion Popescu', 'email' => 'ion@exemplu.ro', 'phone' => '0722 000 000', 'paymentDays' => 30, 'paymentNote' => 'Plata prin ordin de plată.',
        'workPoints' => [['name' => 'Depozit', 'street' => 'Str. Depozitelor 4', 'city' => 'Buzău', 'county' => 'buzau', 'postalCode' => '']]];
    $g = ['kind' => 'contract', 'templateRev' => $rev ?? (cdoc_last_rev($t)['rev'] ?? 0) + 1, 'number' => 'EXEMPLU', 'date' => now_iso(), 'title' => $content['title'],
        'intro' => $content['intro'] ?? '', 'articles' => $content['articles'], 'values' => cdoc_client_values($client)];
    return cdoc_pdf(['id' => 'exemplu', 'status' => 'draft', 'generated' => $g], $g);
}

// ——— Trimiterea, semnarea ———————————————————————————————————————————————————————————————————————————

function cdoc_send(array $u, array $b): array
{
    cdoc_need_manage($u);
    $channel = in_array($b['channel'] ?? '', ['portal', 'email'], true) ? $b['channel'] : fail('Alege cum se trimite: în portal sau pe e-mail.');
    $ids = array_slice(array_values(array_filter((array)($b['ids'] ?? []), 'is_string')), 0, 500);
    $ids || fail('Alege documentele de trimis.');
    $sent = [];
    $errors = [];
    foreach ($ids as $id) {
        try {
            $sent[] = atomic(function () use ($u, $id, $channel) {
                $d = cdoc_doc($id);
                empty($d['generated']) && fail('Se trimit doar contractele și actele adiționale generate.');
                in_array($d['status'], ['cancelled', 'signed'], true) && fail($d['title'] . ' este ' . CDOC_STATUS[$d['status']] . '.');
                $c = client_get($d['clientId']) ?? fail('Clientul nu mai există.');
                $acc = portal_get_safe($c['id']);
                $to = '';
                if ($channel === 'email') {
                    $to = $acc['email'] ?? ($c['email'] ?? '');
                    filter_var($to, FILTER_VALIDATE_EMAIL) || fail($c['name'] . ': nu are adresă de e-mail (fișa clientului sau contul din portal).');
                    require_once __DIR__ . '/portal.php';
                    [$text, $html] = portal_mail_body(
                        $d['title'],
                        ['Bună ziua,', 'Vă transmitem ' . mb_strtolower(CDOC_TYPES[$d['type']]) . 'ul „' . $d['title'] . '”. Îl puteți citi și semna în portalul clienților ELECTRIC, la „Documente”.',
                            $acc ? 'Autentificați-vă cu adresa ' . $acc['email'] . '.' : 'Dacă nu aveți încă cont în portal, vă trimitem invitația separat.'],
                        'Deschide documentele', portal_url('/documente'), 'Documentul rămâne disponibil în portal, împreună cu istoricul semnăturilor.'
                    );
                    portal_send_mail($to, $d['title'] . ' · ELECTRIC SRL', $text, $html);
                }
                $d['visible'] = true;
                $d['status'] = $d['status'] === 'draft' ? 'sent' : $d['status'];
                cdoc_event($d, 'sent', cdoc_staff($u), ['channel' => $channel] + ($to !== '' ? ['to' => $to] : []));
                cdoc_put_doc($d);
                return ['id' => $d['id'], 'title' => $d['title']];
            });
        } catch (ApiError $e) {
            $errors[] = $e->getMessage();
        }
    }
    $sent && audit($u, 'Contracte · trimise', count($sent) . ' documente · ' . ($channel === 'email' ? 'e-mail' : 'portal'));
    return ['sent' => $sent, 'errors' => $errors];
}

/** Semnarea în portal: numele, funcția, acceptarea; se păstrează data, IP-ul, browserul și amprenta conținutului. */
function cdoc_portal_sign(array $acc, array $c, array $b): array
{
    return atomic(function () use ($acc, $c, $b) {
        $d = cdoc_doc((string)($b['id'] ?? ''));
        ($d['clientId'] === $c['id'] && $d['visible'] && !empty($d['generated'])) || fail('Documentul nu există.', 404);
        $d['status'] === 'signed' && fail('Documentul este deja semnat.');
        $d['status'] === 'cancelled' && fail('Documentul a fost anulat.');
        ($b['accept'] ?? false) === true || fail('Bifați că ați citit și acceptați documentul.');
        $name = mb_substr(clean_field('person', $b['name'] ?? '', 'Numele', true), 0, 120);
        $role = mb_substr(clean_field('text', $b['role'] ?? '', 'Funcția'), 0, 120);
        mb_strlen($name) >= 3 || fail('Scrieți numele complet al persoanei care semnează.');
        if ($d['type'] === 'addendum') {
            // Actul adițional se semnează după contract.
            $parent = cdoc_get('doc:' . $d['generated']['contractId']);
            ($parent && $parent['status'] === 'signed') || fail('Semnați întâi contractul, apoi actul adițional.');
        }
        $who = cdoc_client_who($acc, $c);
        $d['signature'] = ['by' => 'portal', 'name' => $name, 'role' => $role, 'at' => now_iso(), 'ip' => $_SERVER['REMOTE_ADDR'] ?? '',
            'ua' => mb_substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 300), 'account' => $acc['email'], 'hash' => cdoc_content_hash($d)];
        $d['status'] = 'signed';
        cdoc_event($d, 'signed', $who, ['ip' => $d['signature']['ip']]);
        cdoc_put_doc($d);
        try {
            require_once __DIR__ . '/mail.php';
            $cfg = smtp_config();
            $to = $cfg['replyTo'] ?: $cfg['from'];
            if ($cfg['configured'] && $to) {
                $text = $c['name'] . ' a semnat în portal „' . $d['title'] . '” (' . $name . ($role !== '' ? ', ' . $role : '') . ', ' . date('d.m.Y H:i') . ').';
                portal_send_mail($to, 'Semnat în portal · ' . $d['title'], $text, '<p style="font:14px Arial">' . htmlspecialchars($text, ENT_QUOTES, 'UTF-8') . '</p>');
            }
        } catch (Throwable) {
        }
        return ['doc' => cdoc_doc_view($d, true)];
    });
}

/** Semnat pe hârtie (sau cu semnătură electronică în afara portalului): echipa notează cine și când. */
function cdoc_mark_signed(array $u, array $b): array
{
    cdoc_need_manage($u);
    return atomic(function () use ($u, $b) {
        $d = cdoc_doc((string)($b['id'] ?? ''));
        empty($d['generated']) && fail('Se marchează doar contractele și actele adiționale generate.');
        in_array($d['status'], ['signed', 'cancelled'], true) && fail('Documentul este ' . CDOC_STATUS[$d['status']] . '.');
        $name = mb_substr(clean_field('person', $b['name'] ?? '', 'Numele', true), 0, 120);
        $at = preg_match('/^\d{4}-\d{2}-\d{2}$/D', (string)($b['date'] ?? '')) ? $b['date'] . 'T12:00:00.000Z' : now_iso();
        $d['signature'] = ['by' => 'paper', 'name' => $name, 'role' => mb_substr(clean_field('text', $b['role'] ?? '', 'Funcția'), 0, 120), 'at' => $at,
            'note' => mb_substr(clean_field('text', $b['note'] ?? '', 'Observații'), 0, 300), 'markedBy' => cdoc_staff($u), 'hash' => cdoc_content_hash($d)];
        $d['status'] = 'signed';
        $d['visible'] = true;
        cdoc_event($d, 'marked_signed', cdoc_staff($u));
        cdoc_put_doc($d);
        audit($u, 'Contracte · semnat olograf', $d['title']);
        return ['doc' => cdoc_doc_view($d)];
    });
}

function cdoc_cancel(array $u, array $b): array
{
    cdoc_need_manage($u);
    return atomic(function () use ($u, $b) {
        $d = cdoc_doc((string)($b['id'] ?? ''));
        empty($d['generated']) && fail('Documentele încărcate se șterg, nu se anulează.');
        $d['status'] === 'signed' && fail('Un document semnat nu se anulează: se face un act adițional.');
        if ($d['type'] === 'contract') {
            foreach (cdoc_contract_chain($d['clientId'])['addenda'] as $a) {
                $a['status'] === 'signed' && fail('Contractul are acte adiționale semnate.');
            }
        }
        $d['status'] = 'cancelled';
        $d['visible'] = false;
        cdoc_event($d, 'cancelled', cdoc_staff($u), ['note' => mb_substr(clean_field('text', $b['reason'] ?? '', 'Motivul'), 0, 300)]);
        cdoc_put_doc($d);
        audit($u, 'Contracte · anulat', $d['title']);
        return ['doc' => cdoc_doc_view($d)];
    });
}

// ——— Punctele de lucru ——————————————————————————————————————————————————————————————————————————————

/** Punctele de lucru ale clientului (le adaugă clientul în portal sau echipa în fișa clientului). */
function cdoc_work_points_clean(mixed $list, bool $formal): array
{
    is_array($list) && array_is_list($list) || fail('Date invalide.');
    count($list) <= 50 || fail('Cel mult 50 de puncte de lucru.');
    $out = [];
    foreach ($list as $w) {
        is_array($w) || fail('Date invalide.');
        $name = mb_substr(clean_field('text', $w['name'] ?? '', 'Denumirea punctului de lucru'), 0, 120);
        $name !== '' || fail(($formal ? 'Completați' : 'Completează') . ' denumirea punctului de lucru (ex. Depozit Buzău).');
        $addr = address_in($w, 'punctul de lucru „' . $name . '”', true, $formal);
        $out[] = ['id' => preg_match('/^[A-Za-z0-9-]{1,60}$/D', (string)($w['id'] ?? '')) ? $w['id'] : uuid(), 'name' => $name] + $addr + [
            'contactName' => mb_substr(clean_field('person', $w['contactName'] ?? '', 'Persoana de contact'), 0, 120),
            'phone' => mb_substr(clean_field('phone', $w['phone'] ?? '', 'Telefon'), 0, 40),
            'notes' => mb_substr(clean_field('text', $w['notes'] ?? '', 'Indicații'), 0, 300),
        ];
    }
    return $out;
}

function cdoc_work_points_save(string $clientId, mixed $list, array $who, bool $formal): array
{
    return atomic(function () use ($clientId, $list, $who, $formal) {
        $c = client_get($clientId) ?? fail('Clientul nu există.', 404);
        $prev = array_column($c['workPoints'] ?? [], null, 'id');
        $next = cdoc_work_points_clean($list, $formal);
        foreach ($next as &$w) {
            $w['createdBy'] = $prev[$w['id']]['createdBy'] ?? $who['kind'];
            $w['createdAt'] = $prev[$w['id']]['createdAt'] ?? now_iso();
        }
        unset($w);
        $c['workPoints'] = $next;
        $c['updatedAt'] = now_iso();
        client_put($c);
        return ['workPoints' => $next];
    });
}

// ——— Rutele echipei: /api/cdoc/... ———————————————————————————————————————————————————————————————————

function cdoc_handle(string $path, string $method, array $b, array $u): mixed
{
    if ($path === 'cdoc/overview' && $method === 'GET') {
        return cdoc_overview($u);
    }
    if ($path === 'cdoc/client' && $method === 'GET') {
        $c = client_get((string)($_GET['id'] ?? '')) ?? fail('Clientul nu există.', 404);
        $docs = cdoc_docs($c['id']);
        $chain = cdoc_contract_chain($c['id'], $docs);
        return ['docs' => array_map('cdoc_doc_view', $docs), 'workPoints' => $c['workPoints'] ?? [], 'paymentDays' => $c['paymentDays'] ?? null,
            'paymentNote' => $c['paymentNote'] ?? '', 'types' => CDOC_TYPES, 'status' => CDOC_STATUS, 'canManage' => cdoc_can_manage($u),
            'contractId' => $chain['contract']['id'] ?? null, 'rev' => $chain['rev']];
    }
    if ($path === 'cdoc/upload' && $method === 'POST') {
        $c = client_get((string)($b['clientId'] ?? '')) ?? fail('Clientul nu există.', 404);
        $type = (string)($b['type'] ?? '');
        $title = mb_substr(trim(clean_text((string)($b['title'] ?? ''))), 0, 200);
        $visible = ($b['visible'] ?? true) !== false;
        return cdoc_upload($b, cdoc_staff($u), function ($file) use ($c, $type, $title, $visible, $u) {
            $d = cdoc_new_upload($c['id'], $file, $type, $title, $visible, cdoc_staff($u));
            audit($u, 'Documente client · încărcat', $c['name'] . ' · ' . $d['title']);
            return ['doc' => cdoc_doc_view($d)];
        });
    }
    if ($path === 'cdoc/doc/update' && $method === 'POST') {
        return atomic(function () use ($b, $u) {
            $d = cdoc_doc((string)($b['id'] ?? ''));
            if (isset($b['visible']) && empty($d['generated'])) {
                $d['visible'] = $b['visible'] === true;
            }
            if (isset($b['type']) && empty($d['generated'])) {
                isset(CDOC_TYPES[$b['type']]) && !in_array($b['type'], ['addendum'], true) || fail('Tip de document invalid.');
                $d['type'] = $b['type'];
            }
            if (isset($b['title'])) {
                $t = mb_substr(trim(clean_text((string)$b['title'])), 0, 200);
                $t !== '' || fail('Completează titlul documentului.');
                $d['title'] = $t;
            }
            cdoc_event($d, 'updated', cdoc_staff($u));
            cdoc_put_doc($d);
            return ['doc' => cdoc_doc_view($d)];
        });
    }
    if ($path === 'cdoc/doc/delete' && $method === 'POST') {
        return atomic(function () use ($b, $u) {
            $d = cdoc_doc((string)($b['id'] ?? ''));
            !empty($d['generated']) && fail('Contractele și actele adiționale nu se șterg: se anulează (rămân în istoric).');
            @unlink(cdoc_dir() . '/' . basename($d['file']['path']));
            cdoc_del('doc:' . $d['id']);
            audit($u, 'Documente client · șters', $d['title']);
            return ['ok' => true];
        });
    }
    if ($path === 'cdoc/file' && $method === 'GET') {
        $d = cdoc_doc((string)($_GET['id'] ?? ''));
        empty($d['file']) && fail('Documentul nu are fișier.', 404);
        cdoc_send_file($d['file'], ($_GET['download'] ?? '') !== '1');
    }
    if ($path === 'cdoc/pdf' && $method === 'GET') {
        $d = cdoc_doc((string)($_GET['id'] ?? ''));
        empty($d['generated']) && fail('Documentul nu este generat.', 404);
        download_bytes(cdoc_pdf($d), 'application/pdf', cdoc_pdf_name($d), ($_GET['download'] ?? '') !== '1');
    }
    if ($path === 'cdoc/workpoints' && $method === 'POST') {
        $r = cdoc_work_points_save((string)($b['clientId'] ?? ''), $b['workPoints'] ?? null, cdoc_staff($u), false);
        audit($u, 'Client · puncte de lucru', (string)($b['clientId'] ?? ''));
        return $r;
    }
    if ($path === 'cdoc/template/save' && $method === 'POST') {
        return cdoc_template_save($u, $b);
    }
    if ($path === 'cdoc/template/publish' && $method === 'POST') {
        return cdoc_template_publish($u, $b);
    }
    if ($path === 'cdoc/template/pdf' && $method === 'GET') {
        cdoc_need_manage($u);
        $t = cdoc_template((string)($_GET['id'] ?? ''));
        $rev = isset($_GET['rev']) && $_GET['rev'] !== '' ? (int)$_GET['rev'] : null;
        download_bytes(cdoc_template_sample($t, $rev), 'application/pdf', 'ELECTRIC_Sablon-contract' . ($rev ? '_rev' . $rev : '_ciorna') . '.pdf', true);
    }
    if ($path === 'cdoc/contracts/issue' && $method === 'POST') {
        cdoc_need_manage($u);
        $t = cdoc_template((string)($b['templateId'] ?? ''));
        $ids = isset($b['clientIds']) ? array_values(array_filter((array)$b['clientIds'], 'is_string')) : null;
        $made = [];
        $errors = [];
        foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'client:%'") as $r) {
            $c = decode($r['value']);
            if (($c['active'] ?? true) === false || ($ids !== null ? !in_array($c['id'], $ids, true) : ($c['paymentDays'] ?? null) === null)) {
                continue;
            }
            try {
                if ($ids === null && cdoc_contract_chain($c['id'])['contract']) {
                    continue;
                }
                $made[] = cdoc_doc_view(atomic(fn() => cdoc_issue_contract($u, $t['id'], $c)));
            } catch (ApiError $e) {
                $errors[] = $e->getMessage();
            }
        }
        $made && audit($u, 'Contracte · generate', count($made) . ' contracte · ' . $t['name']);
        return ['made' => $made, 'errors' => $errors];
    }
    if ($path === 'cdoc/contracts/addenda' && $method === 'POST') {
        cdoc_need_manage($u);
        $t = cdoc_template((string)($b['templateId'] ?? ''));
        $ids = isset($b['clientIds']) ? array_values(array_filter((array)$b['clientIds'], 'is_string')) : null;
        $made = [];
        foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'client:%'") as $r) {
            $c = decode($r['value']);
            if (($c['active'] ?? true) === false || ($ids !== null && !in_array($c['id'], $ids, true))) {
                continue;
            }
            $d = atomic(function () use ($u, $c, $t) {
                $chain = cdoc_contract_chain($c['id']);
                // Un act adițional încă nesemnat pe aceeași revizie nu se dublează.
                foreach ($chain['addenda'] as $a) {
                    if ($a['generated']['templateRev'] === (cdoc_last_rev($t)['rev'] ?? null)) {
                        return null;
                    }
                }
                return cdoc_issue_addendum($u, $c, $chain, $t);
            });
            $d && ($made[] = cdoc_doc_view($d));
        }
        $made && audit($u, 'Contracte · acte adiționale', count($made) . ' · ' . $t['name']);
        return ['made' => $made];
    }
    if ($path === 'cdoc/send' && $method === 'POST') {
        return cdoc_send($u, $b);
    }
    if ($path === 'cdoc/mark-signed' && $method === 'POST') {
        return cdoc_mark_signed($u, $b);
    }
    if ($path === 'cdoc/cancel' && $method === 'POST') {
        return cdoc_cancel($u, $b);
    }
    if ($path === 'cdoc/settings' && $method === 'POST') {
        cdoc_need_manage($u);
        $cfg = cdoc_cfg();
        $prefix = strtoupper(trim((string)($b['prefix'] ?? $cfg['prefix'])));
        preg_match('/^[A-Z]{1,8}$/D', $prefix) || fail('Prefixul are 1–8 litere (ex. CTR).');
        $next = (int)($b['next'] ?? $cfg['next']);
        $next >= 1 && $next <= 999999 || fail('Numărul următor este între 1 și 999999.');
        cdoc_put('cfg', ['prefix' => $prefix, 'next' => $next]);
        return ['cfg' => cdoc_cfg()];
    }
    if ($path === 'cdoc/journal' && $method === 'GET') {
        $names = [];
        foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'client:%'") as $r) {
            $c = decode($r['value']);
            $names[$c['id']] = $c['name'];
        }
        $out = [];
        foreach (cdoc_docs() as $d) {
            foreach ($d['events'] as $e) {
                $out[] = $e + ['docId' => $d['id'], 'title' => $d['title'], 'type' => $d['type'], 'clientId' => $d['clientId'], 'client' => $names[$d['clientId']] ?? '—'];
            }
        }
        usort($out, fn($a, $b) => strcmp($b['at'], $a['at']));
        return ['events' => array_slice($out, 0, 1000)];
    }
    if ($path === 'cdoc/all' && $method === 'GET') {
        $names = [];
        foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'client:%'") as $r) {
            $c = decode($r['value']);
            $names[$c['id']] = $c['name'];
        }
        return ['docs' => array_map(fn($d) => cdoc_doc_view($d) + ['client' => $names[$d['clientId']] ?? '—'], cdoc_docs()), 'types' => CDOC_TYPES, 'status' => CDOC_STATUS];
    }
    fail('Operațiune inexistentă.', 404);
}

// ——— Portalul clienților: /api/portal/docs... ————————————————————————————————————————————————————————

function cdoc_portal_list(array $acc, array $c): array
{
    $docs = array_values(array_filter(cdoc_docs($c['id']), fn($d) => $d['visible'] && $d['status'] !== 'cancelled'));
    $chain = cdoc_contract_chain($c['id']);
    $toSign = array_values(array_filter($docs, fn($d) => !empty($d['generated']) && in_array($d['status'], ['sent', 'viewed'], true)));
    return [
        'docs' => array_map(fn($d) => cdoc_doc_view($d, true) + ['own' => ($d['createdBy']['kind'] ?? '') === 'client'], $docs),
        'types' => CDOC_TYPES, 'clientTypes' => CDOC_CLIENT_TYPES, 'status' => CDOC_STATUS,
        'toSign' => count($toSign), 'contract' => $chain['contract'] && $chain['contract']['visible'] ? ['number' => $chain['contract']['generated']['number'], 'status' => $chain['contract']['status']] : null,
        'payment' => ['days' => $c['paymentDays'] ?? null, 'text' => cdoc_payment_text(isset($c['paymentDays']) && $c['paymentDays'] !== null ? (int)$c['paymentDays'] : null), 'note' => $c['paymentNote'] ?? ''],
        'workPoints' => $c['workPoints'] ?? [],
    ];
}

function cdoc_portal_handle(string $path, string $method, array $b, array $acc, array $c): mixed
{
    if ($path === 'portal/docs' && $method === 'GET') {
        return cdoc_portal_list($acc, $c);
    }
    if ($path === 'portal/docs/upload' && $method === 'POST') {
        throttle('pdocs:' . $c['id'], 400);
        $type = (string)($b['type'] ?? '');
        in_array($type, CDOC_CLIENT_TYPES, true) || fail('Alegeți tipul documentului.');
        $title = mb_substr(trim(clean_text((string)($b['title'] ?? ''))), 0, 200);
        // Spațiul unui client: maximum 300 MB de documente încărcate de el.
        $used = array_sum(array_map(fn($d) => ($d['createdBy']['kind'] ?? '') === 'client' ? (int)($d['file']['size'] ?? 0) : 0, cdoc_docs($c['id'])));
        (int)($b['index'] ?? 0) === 0 && $used + (int)($b['size'] ?? 0) > 300 * 1024 * 1024 && fail('Spațiul pentru documente este plin (300 MB). Ștergeți documente vechi.');
        $who = cdoc_client_who($acc, $c);
        return cdoc_upload($b, $who, function ($file) use ($c, $type, $title, $who) {
            $d = cdoc_new_upload($c['id'], $file, $type, $title, true, $who);
            return ['doc' => cdoc_doc_view($d, true) + ['own' => true]];
        });
    }
    if ($path === 'portal/docs/delete' && $method === 'POST') {
        return atomic(function () use ($b, $c) {
            $d = cdoc_doc((string)($b['id'] ?? ''));
            ($d['clientId'] === $c['id'] && ($d['createdBy']['kind'] ?? '') === 'client') || fail('Puteți șterge doar documentele încărcate de dumneavoastră.', 403);
            @unlink(cdoc_dir() . '/' . basename($d['file']['path']));
            cdoc_del('doc:' . $d['id']);
            return ['ok' => true];
        });
    }
    if (preg_match('~^portal/docs/(file|pdf)/([A-Za-z0-9-]{1,100})$~', $path, $m) && $method === 'GET') {
        $d = cdoc_doc($m[2]);
        ($d['clientId'] === $c['id'] && $d['visible'] && $d['status'] !== 'cancelled') || fail('Documentul nu există.', 404);
        $who = cdoc_client_who($acc, $c);
        if ($m[1] === 'pdf') {
            empty($d['generated']) && fail('Documentul nu există.', 404);
            atomic(function () use ($d, $who) {
                $d = cdoc_doc($d['id']);
                $d['status'] === 'sent' && ($d['status'] = 'viewed');
                cdoc_event($d, 'viewed', $who, ['ip' => $_SERVER['REMOTE_ADDR'] ?? '']);
                cdoc_put_doc($d);
            });
            download_bytes(cdoc_pdf(cdoc_doc($d['id'])), 'application/pdf', cdoc_pdf_name($d), ($_GET['download'] ?? '') !== '1');
        }
        empty($d['file']) && fail('Documentul nu are fișier.', 404);
        cdoc_send_file($d['file'], ($_GET['download'] ?? '') !== '1');
    }
    if ($path === 'portal/docs/sign' && $method === 'POST') {
        throttle('psign:' . $c['id'], 30);
        return cdoc_portal_sign($acc, $c, $b);
    }
    if ($path === 'portal/workpoints' && $method === 'POST') {
        throttle('pwork:' . $c['id'], 60);
        return cdoc_work_points_save($c['id'], $b['workPoints'] ?? null, cdoc_client_who($acc, $c), true);
    }
    fail('Operațiune inexistentă.', 404);
}

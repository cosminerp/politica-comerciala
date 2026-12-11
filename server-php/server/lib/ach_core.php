<?php
declare(strict_types=1);
/**
 * Achiziții — nucleul modulului: comenzi la furnizori pentru materii prime, ambalaje, consumabile și produse
 * pe care le fabricăm noi, dar le cumpărăm de la alți producători când suntem la capacitate maximă.
 *
 * Fără tabele noi: fiecare înregistrare este un rând JSON în tabela settings (ca la clienți și comenzi):
 *   ach:cfg            parametrii modulului (USD, prefix, toleranță, condiții, puncte de livrare, date firmă)
 *   ach:roles          rolurile colegilor în achiziții {userId: {role, only, email}}
 *   ach:cat:<id>       categorii cu câmpuri proprii        ach:prod:<id>   materiale și produse cumpărate
 *   ach:sup:<id>       furnizori (cu persoanele de contact) ach:price:<id> prețuri (cu istoric, propuneri)
 *   ach:order:<id>     comenzi (linii, recepții, jurnal)    ach:oidx        rezumatul comenzilor pentru liste
 *   ach:cnt:<an>       numerotarea CA-AAAA-0001             ach:file:<id>   fișiere (conținutul stă în data_dir)
 *   ach:suser:<id>     conturile furnizorilor (portal)      ach:ssess:<h>   sesiunile portalului furnizorilor
 *   ach:feed           activitatea recentă (panoul Acasă)
 * Cursul EUR și TVA-ul vin din ediția activă a politicii comerciale (aceiași parametri peste tot); USD este propriu.
 */

const ACH = 'ach:';
const ACH_STATUSES = [
    'ciorna' => 'Ciornă', 'asteapta_aprobare' => 'În aprobare', 'respinsa' => 'Respinsă', 'aprobata' => 'Aprobată',
    'trimisa' => 'Trimisă', 'confirmata' => 'Confirmată', 'receptie_partiala' => 'Recepție parțială',
    'receptionata' => 'Recepționată', 'inchisa' => 'Închisă', 'anulata' => 'Anulată',
];
const ACH_OPEN = ['trimisa', 'confirmata', 'receptie_partiala'];
const ACH_UNITS = ['kg' => 'kg', 'buc' => 'buc', 'm' => 'm', 'm2' => 'm²', 'l' => 'l', 'rola' => 'rolă', 'set' => 'set', 'palet' => 'palet'];
const ACH_CURRENCIES = ['EUR', 'RON', 'USD'];
const ACH_ROLES = ['admin' => 'Administrator', 'buyer' => 'Achiziții', 'approver' => 'Aprobator', 'viewer' => 'Doar citire'];
const ACH_ID = '/^[A-Za-z0-9-]{1,64}$/D';
const ACH_FILE_MAX = 5 * 1024 * 1024;
const ACH_EVENTS_MAX = 200;

// ——— Stocare ————————————————————————————————————————————————————————————————————————————————

function ach_key(string $kind, string $id = ''): string
{
    return ACH . $kind . ($id !== '' ? ':' . $id : '');
}

function ach_id_ok(mixed $id): bool
{
    return is_string($id) && preg_match(ACH_ID, $id) === 1;
}

/** O înregistrare (null dacă lipsește sau identificatorul este invalid). */
function ach_get(string $kind, mixed $id): ?array
{
    if (!ach_id_ok($id)) {
        return null;
    }
    $all = $GLOBALS['ach_cache'][$kind] ?? null;
    if ($all !== null) {
        return $all[$id] ?? null;
    }
    $v = setting(ach_key($kind, $id));
    return $v ? decode($v) : null;
}

function ach_need_doc(string $kind, mixed $id, string $missing): array
{
    $d = ach_get($kind, $id);
    if (!$d) {
        fail($missing, 404);
    }
    return $d;
}

function ach_put(string $kind, array $doc): void
{
    set_setting(ach_key($kind, $doc['id']), jencode($doc));
    if (isset($GLOBALS['ach_cache'][$kind])) {
        $GLOBALS['ach_cache'][$kind][$doc['id']] = $doc;
    }
}

function ach_del(string $kind, string $id): void
{
    sql('DELETE FROM settings WHERE `key`=?', ach_key($kind, $id));
    unset($GLOBALS['ach_cache'][$kind][$id]);
}

/** Toate înregistrările unui tip (id → document), citite o singură dată pe cerere. */
function ach_all(string $kind): array
{
    if (!isset($GLOBALS['ach_cache'][$kind])) {
        $out = [];
        foreach (rows('SELECT `value` FROM settings WHERE `key` LIKE ?', ACH . $kind . ':%') as $r) {
            $d = decode($r['value']);
            $out[$d['id']] = $d;
        }
        $GLOBALS['ach_cache'][$kind] = $out;
    }
    return $GLOBALS['ach_cache'][$kind];
}

function ach_doc(string $name, mixed $default = []): mixed
{
    $v = setting(ACH . $name);
    return $v ? decode($v) : $default;
}

function ach_set_doc(string $name, mixed $value): void
{
    set_setting(ACH . $name, jencode($value));
}

/**
 * Scrieri serializate (aceeași blocare ca restul platformei). Cache-ul cererii se golește la intrare,
 * iar activitatea se adaugă în fluxul global o singură dată, înainte de confirmarea tranzacției.
 */
function ach_tx(callable $fn): mixed
{
    return atomic(function () use ($fn) {
        $GLOBALS['ach_cache'] = [];
        $GLOBALS['ach_params'] = null;
        $GLOBALS['ach_roles'] = null;
        $GLOBALS['ach_feed_pending'] = [];
        $value = $fn();
        if (!empty($GLOBALS['ach_feed_pending'])) {
            $feed = array_slice(array_merge(array_reverse($GLOBALS['ach_feed_pending']), ach_doc('feed', [])), 0, 150);
            ach_set_doc('feed', $feed);
            $GLOBALS['ach_feed_pending'] = [];
        }
        return $value;
    });
}

// ——— Parametri ———————————————————————————————————————————————————————————————————————————————

function ach_cfg_defaults(): array
{
    return [
        'fxUsd' => 4.38, 'fxDate' => null, 'fxSource' => 'manual', 'fxEurFallback' => 5.09, 'prefix' => 'CA', 'paymentDays' => 30, 'tolerance' => 2,
        'conditions' => "Vă rugăm să confirmați comanda, termenul de livrare și prețul în cel mult 2 zile lucrătoare.\nOrice diferență de cantitate, preț sau termen se comunică înainte de livrare.\nPe avizul de însoțire și pe factură se trece numărul acestei comenzi.\nMarfa se livrează împreună cu certificatul de analiză sau declarația de conformitate, unde este cazul.",
        'deliveryPoints' => [['name' => 'Sediu Focșani', 'address' => 'B-dul București nr. 16A, Focșani, jud. Vrancea']],
        'company' => ['name' => 'ELECTRIC SRL', 'cui' => 'RO1447920', 'regCom' => 'J1991000559395', 'address' => 'B-dul București nr. 16A, Focșani, jud. Vrancea',
            'phone' => '+40 237 22 10 82', 'email' => 'office@electricsrl.ro', 'site' => 'www.electricsrl.ro'],
        'mailCc' => '',
        // Prețul țintă din politica comercială: vizibil colegilor de la achiziții (administratorul îl vede mereu).
        'showTarget' => true, 'policyTolerance' => 0,
    ];
}

function ach_cfg(): array
{
    $c = ach_doc('cfg', []);
    $d = ach_cfg_defaults();
    $c = array_replace($d, $c);
    $c['company'] = array_replace($d['company'], (array)($c['company'] ?? []));
    return $c;
}

/** Cursul EUR și TVA-ul din ediția activă (politica comercială), USD din parametrii modulului. */
function ach_params(): array
{
    if (!empty($GLOBALS['ach_params'])) {
        return $GLOBALS['ach_params'];
    }
    $cfg = ach_cfg();
    $active = setting('active_edition');
    $row = $active ? first("SELECT name, JSON_EXTRACT(state,'$.config.fx') AS fx, JSON_EXTRACT(state,'$.config.vat') AS vat FROM editions WHERE id=?", $active) : null;
    $eur = $row && is_numeric($row['fx']) && (float)$row['fx'] > 0 ? (float)$row['fx'] : (float)$cfg['fxEurFallback'];
    $vat = $row && is_numeric($row['vat']) && (float)$row['vat'] >= 0 && (float)$row['vat'] < 1 ? round((float)$row['vat'] * 100, 2) : 21.0;
    return $GLOBALS['ach_params'] = ['eur' => $eur, 'usd' => max(0.0001, (float)$cfg['fxUsd']), 'vat' => $vat, 'edition' => $row['name'] ?? null,
        'fromEdition' => (bool)$row, 'usdDate' => $cfg['fxDate'], 'usdSource' => $cfg['fxSource']];
}

function ach_today(): string
{
    return (new DateTimeImmutable('now', new DateTimeZone('Europe/Bucharest')))->format('Y-m-d');
}

/** Data locală (România) a unui moment ISO. */
function ach_local(?string $iso, string $format = 'Y-m-d'): ?string
{
    if (!$iso) {
        return null;
    }
    try {
        return (new DateTimeImmutable($iso))->setTimezone(new DateTimeZone('Europe/Bucharest'))->format($format);
    } catch (Throwable) {
        return null;
    }
}

function ach_date_ro(?string $d): string
{
    if (!$d) {
        return '—';
    }
    $t = strlen($d) > 10 ? ach_local($d) : $d;
    return $t ? substr($t, 8, 2) . '.' . substr($t, 5, 2) . '.' . substr($t, 0, 4) : '—';
}

// ——— Roluri și drepturi ——————————————————————————————————————————————————————————————————————

function ach_roles(): array
{
    return $GLOBALS['ach_roles'] ??= ach_doc('roles', []);
}

/** Rolul colegului în achiziții: administratorii platformei sunt administratori și aici. */
function ach_role(array $u): ?string
{
    if (($u['role'] ?? '') === 'admin') {
        return 'admin';
    }
    $r = ach_roles()[$u['id']]['role'] ?? null;
    return isset(ACH_ROLES[$r]) ? $r : null;
}

/** Cont doar pentru achiziții (nu vede politica comercială, clienții sau ofertele). */
function ach_only(array $u): bool
{
    // Fără rol, un cont „doar achiziții” rămâne blocat (nu devine cont obișnuit al platformei).
    return ($u['role'] ?? '') !== 'admin' && (ach_roles()[$u['id']]['only'] ?? false) === true;
}

function ach_me(array $u): array
{
    $role = ach_role($u);
    return ['role' => $role, 'roleName' => $role ? ACH_ROLES[$role] : null, 'only' => ach_only($u),
        'email' => ach_roles()[$u['id']]['email'] ?? '',
        'can' => ['view' => $role !== null, 'edit' => in_array($role, ['admin', 'buyer'], true), 'approve' => in_array($role, ['admin', 'approver'], true),
            'act' => in_array($role, ['admin', 'buyer', 'approver'], true), 'admin' => $role === 'admin']];
}

function ach_need(array $u, string $right): void
{
    $can = ach_me($u)['can'];
    if (!($can[$right] ?? false)) {
        fail(match ($right) {
            'view' => 'Nu ai acces la modulul Achiziții. Cere-l administratorului (Echipă & acces).',
            'approve' => 'Doar administratorul sau aprobatorul pot aproba comenzile.',
            'admin' => 'Doar administratorul poate modifica setările achizițiilor.',
            default => 'Rolul tău în achiziții nu permite această operațiune.',
        }, 403);
    }
}

/** Numele colegilor (pentru jurnal, documente și liste). */
function ach_user_names(): array
{
    static $names = null;
    return $names ??= array_column(rows('SELECT id,name FROM users'), 'name', 'id');
}

/** Adresele de notificare ale colegilor cu un anumit drept (aprobare / editare). */
function ach_emails(string $right): array
{
    $roles = ach_roles();
    $out = [];
    foreach (rows('SELECT id,role FROM users WHERE active=1') as $u) {
        $email = $roles[$u['id']]['email'] ?? '';
        if ($email !== '' && (ach_me($u)['can'][$right] ?? false)) {
            $out[] = $email;
        }
    }
    return array_values(array_unique($out));
}

/** Administratorii platformei (aprobă comenzile peste politica comercială), cu adresa din „Echipă & acces”. */
function ach_admin_emails(): array
{
    $roles = ach_roles();
    $out = [];
    foreach (rows("SELECT id FROM users WHERE active=1 AND role='admin'") as $u) {
        $email = $roles[$u['id']]['email'] ?? '';
        if ($email !== '') {
            $out[] = $email;
        }
    }
    return array_values(array_unique($out));
}

function ach_user_email(?string $userId): ?string
{
    $e = $userId ? (ach_roles()[$userId]['email'] ?? '') : '';
    return $e !== '' ? $e : null;
}

// ——— Intrări ——————————————————————————————————————————————————————————————————————————————

function ach_str(array $a, string $k, int $max = 190): ?string
{
    if (!isset($a[$k]) || $a[$k] === null || is_array($a[$k])) {
        return null;
    }
    $v = clean_text((string)$a[$k]);
    return $v === '' ? null : mb_substr($v, 0, $max);
}

function ach_text(array $a, string $k, int $max = 5000): ?string
{
    if (!isset($a[$k]) || $a[$k] === null || is_array($a[$k])) {
        return null;
    }
    $v = clean_check('notes', (string)$a[$k])[0];
    return $v === '' ? null : mb_substr($v, 0, $max);
}

/** Un câmp cu reguli (clean.php): nume, telefon, e-mail, CUI, cod…; null dacă e gol, oprire cu mesaj dacă e greșit. */
function ach_kind(array $a, string $k, string $kind, string $label, int $max = 190): ?string
{
    if (!isset($a[$k]) || $a[$k] === null || is_array($a[$k])) {
        return null;
    }
    $v = clean_field($kind, $a[$k], $label);
    return $v === '' ? null : mb_substr($v, 0, $max);
}

function ach_num(array $a, string $k, string $label = ''): ?float
{
    if (!isset($a[$k]) || $a[$k] === '' || $a[$k] === null) {
        return null;
    }
    $v = $a[$k];
    if (is_string($v)) {
        $v = str_replace([' ', "\u{00A0}"], '', trim($v));
        // Format românesc: „1.234,5” sau „1,5”. Fără virgulă, punctul este separator zecimal.
        if (str_contains($v, ',')) {
            $v = str_replace(',', '.', str_replace('.', '', $v));
        }
    }
    if (is_bool($v) || !is_numeric($v) || !is_finite((float)$v) || abs((float)$v) > 1e12) {
        fail('Valoare numerică invalidă' . ($label !== '' ? ' pentru „' . $label . '”' : '') . '.');
    }
    return (float)$v;
}

function ach_int(array $a, string $k, string $label = ''): ?int
{
    $n = ach_num($a, $k, $label);
    return $n === null ? null : (int)round($n);
}

function ach_bool(array $a, string $k): bool
{
    return !empty($a[$k]);
}

function ach_date(array $a, string $k): ?string
{
    $v = ach_str($a, $k, 30);
    if ($v === null) {
        return null;
    }
    $d = DateTimeImmutable::createFromFormat('!Y-m-d', substr($v, 0, 10));
    if (!$d || $d->format('Y-m-d') !== substr($v, 0, 10)) {
        fail('Dată invalidă.');
    }
    return $d->format('Y-m-d');
}

function ach_email_ok(?string $e): bool
{
    return $e !== null && strlen($e) <= 250 && filter_var($e, FILTER_VALIDATE_EMAIL) !== false && !preg_match('/[\r\n]/', $e);
}

// ——— Calcule de preț (port fidel din modulul inițial) ————————————————————————————————————————

function ach_unit_label(?string $u): string
{
    return ACH_UNITS[$u] ?? (string)$u;
}

const ACH_TRANSPORT = ['furnizor' => 'Livrare de către furnizor', 'electric' => 'Ridicare cu transportul ELECTRIC', 'transportator' => 'Transportator contractat'];
const ACH_PACK_PLURAL = ['cutie' => 'cutii', 'octabină' => 'octabine', 'octabina' => 'octabine', 'sac' => 'saci', 'palet' => 'paleți', 'bax' => 'baxuri', 'rolă' => 'role',
    'rola' => 'role', 'bidon' => 'bidoane', 'butoi' => 'butoaie', 'container' => 'containere', 'ladă' => 'lăzi', 'set' => 'seturi', 'flacon' => 'flacoane', 'cartuș' => 'cartușe',
    'pachet' => 'pachete', 'colet' => 'colete', 'ambalaj' => 'ambalaje', 'big' => 'big bag-uri', 'bigbag' => 'big bag-uri'];

/** Numele ambalajului (primul cuvânt din „Ambalaj” al produsului): cutie, octabină, sac… */
function ach_pack_noun(?string $name): string
{
    $w = mb_strtolower(trim((string)preg_split('/[\s,(]+/u', trim((string)$name))[0]));
    // „500 buc/cutie” sau un nume fără litere: „ambalaj”.
    return $w === '' || !preg_match('/^\p{L}+$/u', $w) ? 'ambalaj' : $w;
}

/** „1 cutie”, „5 cutii”, „21 de cutii” (regula românească pentru „de”). */
function ach_pack_count(float $n, ?string $name): string
{
    $noun = ach_pack_noun($name);
    $plural = ACH_PACK_PLURAL[$noun] ?? $noun;
    $int = abs($n - round($n)) < 1e-9;
    $word = $int && (int)round($n) === 1 ? $noun : $plural;
    $de = $int && ((int)round($n) % 100 >= 20 || ((int)round($n) % 100 === 0 && (int)round($n) > 0));
    return ach_fmt($n, 3) . ($de ? ' de ' : ' ') . $word;
}

/** Câți lei valorează o unitate din moneda dată. */
function ach_fx(string $cur): float
{
    $p = ach_params();
    return match ($cur) {
        'RON' => 1.0,
        'USD' => $p['usd'],
        default => $p['eur'],
    };
}

function ach_convert(?float $amount, string $from, string $to): ?float
{
    if ($amount === null) {
        return null;
    }
    return $from === $to ? $amount : $amount * ach_fx($from) / ach_fx($to);
}

function ach_kg_per_unit(array $product): ?float
{
    if (($product['unit'] ?? '') === 'kg') {
        return 1.0;
    }
    $w = (float)($product['weightG'] ?? 0);
    return $w > 0 ? $w / 1000 : null;
}

/** Prețul de bază sau prețul treptei de cantitate potrivite. */
function ach_tier_price(array $price, ?float $qty): ?float
{
    $p = isset($price['price']) ? (float)$price['price'] : null;
    if ($qty !== null && is_array($price['tiers'] ?? null)) {
        $best = null;
        foreach ($price['tiers'] as $t) {
            $min = (float)($t['min'] ?? 0);
            if ($min > 0 && $qty >= $min && is_numeric($t['price'] ?? null) && ($best === null || $min > $best[0])) {
                $best = [$min, (float)$t['price']];
            }
        }
        if ($best) {
            $p = $best[1];
        }
    }
    return $p;
}

/** Prețul pe unitatea de măsură a produsului, în moneda prețului. */
function ach_price_per_unit(array $price, array $product, ?float $qty = null): ?float
{
    $mode = $price['mode'] ?? 'buc';
    $per = (float)($price['perQty'] ?? 1) ?: 1.0;
    $kpu = ach_kg_per_unit($product);
    if ($mode === 'kg_buc') {
        return $kpu === null ? null : (float)($price['priceKg'] ?? 0) * $kpu + (float)($price['priceConv'] ?? 0) / 1000;
    }
    $p = ach_tier_price($price, $qty);
    if ($p === null) {
        return null;
    }
    if ($mode === 'kg') {
        $perKg = $p / $per;
        return ($product['unit'] ?? '') === 'kg' ? $perKg : ($kpu === null ? null : $perKg * $kpu);
    }
    return $p / $per;
}

/** Prețul adus la EUR/kg și EUR/unitate (comparabil între furnizori și monede), la cursul curent. */
function ach_normalize(array $price, array $product): array
{
    $unit = ach_price_per_unit($price, $product);
    if ($unit === null) {
        return ['eurKg' => null, 'eurUnit' => null];
    }
    $eurUnit = ach_convert($unit, $price['currency'] ?? 'EUR', 'EUR');
    $kpu = ach_kg_per_unit($product);
    $eurKg = ($product['unit'] ?? '') === 'kg' ? $eurUnit : ($kpu ? $eurUnit / $kpu : null);
    return ['eurKg' => $eurKg !== null ? round($eurKg, 6) : null, 'eurUnit' => round($eurUnit, 6)];
}

function ach_fmt(mixed $n, int $dec = 4): string
{
    if ($n === null || $n === '') {
        return '—';
    }
    $s = number_format((float)$n, $dec, ',', '.');
    return str_contains($s, ',') ? rtrim(rtrim($s, '0'), ',') : $s;
}

function ach_money(mixed $n, int $dec = 2): string
{
    return $n === null || $n === '' ? '—' : number_format((float)$n, $dec, ',', '.');
}

/** Prețul exact cum l-a dat furnizorul. */
function ach_price_text(array $price, array $product): string
{
    $mode = $price['mode'] ?? 'buc';
    $per = (float)($price['perQty'] ?? 1) ?: 1.0;
    $u = ach_unit_label($product['unit'] ?? 'buc');
    $c = $price['currency'] ?? 'EUR';
    if ($mode === 'kg_buc') {
        return ach_fmt($price['priceKg']) . ' ' . $c . '/kg + ' . ach_fmt($price['priceConv']) . ' ' . $c . '/1.000 ' . $u;
    }
    $unitTxt = $mode === 'kg' ? ($per >= 1000 ? 't' : 'kg') : ($per >= 1000 ? '1.000 ' . $u : $u);
    return ach_fmt($price['price']) . ' ' . $c . '/' . $unitTxt;
}

/** Linia de comandă dintr-un preț de furnizor, în moneda comenzii. */
function ach_line_from_price(array $price, array $product, float $qty, string $orderCur): array
{
    $unitPrice = ach_price_per_unit($price, $product, $qty);
    if ($unitPrice === null) {
        fail('Prețul pentru „' . $product['name'] . '” nu se poate calcula: lipsește greutatea pe bucată.');
    }
    $unitPrice = ach_convert($unitPrice, $price['currency'], $orderCur);
    $per = (float)($price['perQty'] ?? 1) ?: 1.0;
    $u = ach_unit_label($product['unit']);
    if ($price['mode'] === 'kg_buc') {
        $disp = $unitPrice * 1000;
        $dispPer = '1.000 ' . $u;
    } elseif ($price['mode'] === 'kg' && $product['unit'] !== 'kg') {
        $disp = ach_convert(ach_tier_price($price, $qty) / $per, $price['currency'], $orderCur);
        $dispPer = 'kg';
    } else {
        $disp = ach_convert(ach_tier_price($price, $qty), $price['currency'], $orderCur);
        $dispPer = $price['mode'] === 'kg' ? ($per >= 1000 ? 't' : 'kg') : ($per >= 1000 ? '1.000 ' . $u : $u);
    }
    return ['unitPrice' => round($unitPrice, 6), 'dispPrice' => round($disp, 6), 'dispPer' => $dispPer];
}

/** Câte unități de produs încap într-o unitate de afișare a prețului (1.000 buc, 1 t, 1 kg la un produs pe bucată). */
function ach_disp_factor(string $dispPer, array $product): float
{
    if (str_starts_with($dispPer, '1.000')) {
        return 1000;
    }
    $kpu = ach_kg_per_unit($product);
    if ($dispPer === 't') {
        return ($product['unit'] ?? '') === 'kg' ? 1000 : ($kpu ? 1000 / $kpu : 1000);
    }
    if ($dispPer === 'kg' && ($product['unit'] ?? '') !== 'kg') {
        return $kpu ? 1 / $kpu : 1;
    }
    return 1;
}

function ach_vat_for(string $regime): float
{
    return $regime === 'RO' ? ach_params()['vat'] : 0.0;
}

// ——— Jurnal ————————————————————————————————————————————————————————————————————————————————

/** Cine face acțiunea: colegul autentificat, contul furnizorului sau persoana care confirmă prin link. */
function ach_actor(): array
{
    return $GLOBALS['ach_actor'] ?? ['kind' => 'system', 'id' => null, 'name' => 'Sistem'];
}

/**
 * Adaugă un eveniment în jurnalul înregistrării (cel mai nou primul) și în activitatea recentă.
 * $visible = îl vede și furnizorul (în portal și pe linkul comenzii).
 */
function ach_log(string $entity, array &$doc, string $action, string $message, bool $visible = false, ?array $actor = null): void
{
    $a = $actor ?? ach_actor();
    $e = ['at' => now_iso(), 'by' => $a['id'], 'kind' => $a['kind'], 'actor' => $a['name'], 'action' => $action, 'message' => mb_substr($message, 0, 4000), 'visible' => $visible];
    $doc['events'] = array_slice(array_merge([$e], $doc['events'] ?? []), 0, ACH_EVENTS_MAX);
    $GLOBALS['ach_feed_pending'][] = $e + ['entity' => $entity, 'entityId' => $doc['id'], 'title' => $doc['number'] ?? $doc['name'] ?? ''];
}

// ——— E-mail ————————————————————————————————————————————————————————————————————————————————

function ach_mail_ready(): bool
{
    require_once __DIR__ . '/mail.php';
    return smtp_config()['configured'];
}

/** Corpul e-mailului, în stilul platformei. $blocks = paragrafe text sau ['html' => ...] pentru tabele. */
function ach_mail_body(string $tag, string $title, array $blocks, ?string $button, ?string $link, string $note = ''): array
{
    $h = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $co = ach_cfg()['company'];
    $text = $title . "\n\n";
    $html = '<!doctype html><html lang="ro"><body style="margin:0;background:#f4f2ee;font-family:Arial,Helvetica,sans-serif;color:#1b2533">'
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f2ee;padding:28px 10px"><tr><td align="center">'
        . '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e7e2da">'
        . '<tr><td style="background:#101b2d;padding:20px 28px"><span style="font-size:24px;font-weight:bold;color:#ff3b22;letter-spacing:.3px">electric</span>'
        . '<span style="display:block;color:#c9a96e;font-size:11px;letter-spacing:2px;text-transform:uppercase;margin-top:4px">' . $h($tag) . '</span></td></tr>'
        . '<tr><td style="padding:28px 28px 6px"><h1 style="margin:0 0 14px;font-size:20px;color:#101b2d">' . $h($title) . '</h1>';
    foreach ($blocks as $b) {
        if (is_array($b)) {
            $html .= $b['html'];
            $text .= ($b['text'] ?? '') . "\n\n";
        } else {
            $html .= '<p style="margin:0 0 12px;font-size:14.5px;line-height:1.6;color:#3a4656">' . nl2br($h($b)) . '</p>';
            $text .= $b . "\n\n";
        }
    }
    if ($button && $link) {
        $html .= '<p style="margin:22px 0"><a href="' . $h($link) . '" style="display:inline-block;background:#e6332a;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:13px 24px;border-radius:10px">' . $h($button) . '</a></p>';
        $text .= $button . ":\n" . $link . "\n\n";
    }
    if ($note !== '' || $link) {
        $html .= '<p style="margin:0 0 22px;font-size:12.5px;line-height:1.6;color:#7a8594">' . $h($note) . ($link ? '<br>Dacă butonul nu funcționează, copiați adresa: <span style="word-break:break-all">' . $h($link) . '</span>' : '') . '</p>';
        $text .= $note !== '' ? $note . "\n\n" : '';
    }
    $html .= '</td></tr><tr><td style="padding:16px 28px;border-top:1px solid #efeae3;font-size:12px;color:#8a93a0">' . $h($co['name'] . ' · ' . $co['address'] . ' · ' . $co['phone'] . ' · ' . $co['site']) . '</td></tr>'
        . '</table></td></tr></table></body></html>';
    $text .= "Cu stimă,\n" . $co['name'] . "\n" . $co['address'] . ' · ' . $co['phone'];
    return [$text, $html];
}

/**
 * Trimite un e-mail prin SMTP-ul platformei („E-mail & documente”). $attach = [[bytes, nume, tip]].
 * Aruncă ApiError cu un mesaj clar dacă SMTP nu este configurat sau refuză mesajul.
 */
function ach_send_mail(array $to, string $subject, array $body, array $cc = [], ?string $replyTo = null, array $attach = []): void
{
    require_once __DIR__ . '/mail.php';
    $mail = smtp_mailer(smtp_config(true));
    foreach ($to as $t) {
        $mail->addAddress($t);
    }
    foreach ($cc as $c) {
        $mail->addCC($c);
    }
    if ($replyTo) {
        $mail->clearReplyTos();
        $mail->addReplyTo($replyTo);
    }
    $mail->Subject = $subject;
    $mail->isHTML(true);
    [$mail->AltBody, $mail->Body] = $body;
    foreach ($attach as [$bytes, $name, $type]) {
        $mail->addStringAttachment($bytes, $name, 'base64', $type);
    }
    try {
        $mail->send();
    } catch (\PHPMailer\PHPMailer\Exception) {
        fail(smtp_error_message($mail->getSMTPInstance()), 502);
    } finally {
        $mail->smtpClose();
    }
}

/** Notificare internă: nu blochează acțiunea dacă e-mailul nu este configurat sau nu pleacă. */
function ach_notify(array $emails, string $subject, string $title, array $blocks, ?string $link = null): void
{
    $emails = array_values(array_unique(array_filter($emails, 'ach_email_ok')));
    if (!$emails || !ach_mail_ready()) {
        return;
    }
    try {
        ach_send_mail($emails, $subject, ach_mail_body('Achiziții', $title, $blocks, $link ? 'Deschide în platformă' : null, $link));
    } catch (Throwable $e) {
        error_log('ELECTRIC achiziții: notificare nereușită: ' . $e->getMessage());
    }
}

function ach_base_url(): string
{
    return rtrim($GLOBALS['config']['origin'], '/') . ($GLOBALS['basePath'] ?? '');
}

/** Legătura către o înregistrare din platformă (deschide direct comanda / furnizorul / produsul). */
function ach_app_link(string $kind, string $id): string
{
    return ach_base_url() . '/#ach/' . $kind . '/' . $id;
}

function ach_supplier_url(string $hash = ''): string
{
    return ach_base_url() . '/furnizor/' . ($hash !== '' ? '#' . $hash : '');
}

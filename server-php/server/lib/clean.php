<?php
declare(strict_types=1);
/**
 * Corectura datelor introduse — aceleași reguli ca în interfață (src/lib/clean.js):
 * spații și caractere invizibile, diacritice corecte (ș, ț cu virgulă), majuscule la nume, localități și străzi,
 * telefoane, e-mailuri, CUI (cifra de control), Nr. Reg. Com., cod poștal, coduri, numere.
 * clean_field() întoarce valoarea corectată sau oprește cu un mesaj clar ce nu se poate corecta.
 */

const CLEAN_MAP = ['ş' => 'ș', 'Ş' => 'Ș', 'ţ' => 'ț', 'Ţ' => 'Ț', 'ã' => 'ă', 'Ã' => 'Ă', 'ǎ' => 'ă', 'Ǎ' => 'Ă', "\u{2019}" => "'", "\u{2018}" => "'", "\u{02BC}" => "'"];
const CLEAN_SMALL = ['de', 'din', 'lui', 'cel', 'la', 'pe', 'sub', 'cu', 'și', 'si', 'a', 'al', 'ale', 'în', 'in', 'fără'];
const CLEAN_ABBR = ['nr.', 'bl.', 'sc.', 'et.', 'ap.', 'jud.', 'com.', 'sat.'];
const CLEAN_EMAIL = '/^[a-z0-9!#$%&\'*+\/=?^_`{|}~-]+(\.[a-z0-9!#$%&\'*+\/=?^_`{|}~-]+)*@[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$/D';

function clean_fold(string $s): string
{
    if (class_exists('Normalizer')) {
        $s = Normalizer::normalize($s, Normalizer::FORM_D) ?: $s;
        $s = (string)preg_replace('/\p{Mn}/u', '', $s);
    } else {
        $s = strtr($s, ['ă' => 'a', 'â' => 'a', 'î' => 'i', 'ș' => 's', 'ş' => 's', 'ț' => 't', 'ţ' => 't', 'Ă' => 'A', 'Â' => 'A', 'Î' => 'I', 'Ș' => 'S', 'Ş' => 'S', 'Ț' => 'T', 'Ţ' => 'T']);
    }
    return mb_strtolower($s);
}

/** Spații, caractere invizibile, diacritice corecte. Textul pe mai multe rânduri își păstrează rândurile. */
function clean_text(?string $s, bool $multiline = false): string
{
    $s = (string)$s;
    if (!mb_check_encoding($s, 'UTF-8')) {
        $s = mb_scrub($s, 'UTF-8');
    }
    if (class_exists('Normalizer')) {
        $s = Normalizer::normalize($s, Normalizer::FORM_C) ?: $s;
    }
    $s = (string)preg_replace('/\r\n?|\x{2028}|\x{2029}/u', "\n", $s);
    $s = strtr($s, CLEAN_MAP);
    $s = (string)preg_replace('/[\x{00AD}\x{200B}-\x{200D}\x{2060}\x{FEFF}\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $s);
    $s = (string)preg_replace('/[\t\x{00A0}\x{1680}\x{2000}-\x{200A}\x{202F}\x{205F}\x{3000}]/u', ' ', $s);
    if (!$multiline) {
        return trim((string)preg_replace('/ {2,}/', ' ', str_replace("\n", ' ', $s)));
    }
    $lines = array_map(fn($l) => trim((string)preg_replace('/ {2,}/', ' ', $l)), explode("\n", $s));
    return trim((string)preg_replace('/\n{3,}/', "\n\n", implode("\n", $lines)));
}

function clean_punct(string $s): string
{
    $s = (string)preg_replace('/ +([,;])(?=\S)/u', '$1 ', $s);
    $s = (string)preg_replace('/ +([,;:!?%)\]])/u', '$1', $s);
    $s = (string)preg_replace('/ +\.(?=\s|$)/u', '.', $s);
    $s = (string)preg_replace('/([(\[]) +/u', '$1', $s);
    $s = (string)preg_replace('/([,;])(?=\p{L})/u', '$1 ', $s);
    $s = (string)preg_replace('/(\p{Ll}{2,})\.(?=\p{Lu}\p{Ll})/u', '$1. ', $s);
    return trim((string)preg_replace('/ {2,}/', ' ', $s));
}

function clean_up_first(string $w): string
{
    return $w === '' ? $w : mb_strtoupper(mb_substr($w, 0, 1)) . mb_substr($w, 1);
}

function clean_title(string $w): string
{
    return $w === '' ? $w : mb_strtoupper(mb_substr($w, 0, 1)) . mb_strtolower(mb_substr($w, 1));
}

function clean_careless(string $s): bool
{
    $l = (string)preg_replace('/[^\p{L}]/u', '', $s);
    return mb_strlen($l) > 1 && ($l === mb_strtolower($l) || $l === mb_strtoupper($l));
}

function clean_title_word(string $w, bool $force): string
{
    if (preg_match('/\d/', $w)) {
        return $w;
    }
    $parts = explode('-', $w);
    if (count($parts) > 1 && count(array_filter($parts, fn($p) => mb_strlen($p) > 1)) === count($parts)) {
        return implode('-', array_map(fn($p) => $force ? clean_title($p) : clean_up_first($p), $parts));
    }
    return $force ? clean_title($w) : clean_up_first($w);
}

function clean_title_words(string $s, bool $small, bool $force): string
{
    $out = [];
    foreach (explode(' ', $s) as $i => $w) {
        $lw = mb_strtolower($w);
        $out[] = $i > 0 && $small && (in_array($lw, CLEAN_SMALL, true) || in_array($lw, CLEAN_ABBR, true)) ? $lw : clean_title_word($w, $force);
    }
    return implode(' ', $out);
}

/** Cifrele în localitate: doar la început („23 August”, „1 Decembrie”) sau după „Sector”. */
function clean_city_digits(string $v): string
{
    if (preg_match('/sector/i', $v) || !preg_match('/\p{L}/u', $v, $m, PREG_OFFSET_CAPTURE)) {
        return $v;
    }
    $i = $m[0][1];
    return substr($v, 0, $i) . (string)preg_replace('/\p{N}/u', '', substr($v, $i));
}

function clean_places(): array
{
    static $p = null;
    return $p ??= json_decode((string)file_get_contents(dirname(__DIR__) . '/resources/ro-places.json'), true);
}

function clean_cui_valid(string $digits): bool
{
    if (!preg_match('/^[1-9]\d{1,9}$/D', $digits)) {
        return false;
    }
    $body = str_pad(substr($digits, 0, -1), 9, '0', STR_PAD_LEFT);
    $sum = 0;
    for ($i = 0; $i < 9; $i++) {
        $sum += (int)$body[$i] * (int)'753217532'[$i];
    }
    $c = ($sum * 10) % 11;
    return ($c === 10 ? 0 : $c) === (int)substr($digits, -1);
}

/** Un număr de telefon: [valoare, eroare]. */
function clean_phone_one(string $p): array
{
    $ext = '';
    if (preg_match('/\s*(?:int\.?|interior)\s*(\d{1,5})\s*$/i', $p, $m, PREG_OFFSET_CAPTURE)) {
        $ext = ' int. ' . $m[1][0];
        $p = substr($p, 0, $m[0][1]);
    }
    $p = (string)preg_replace('/\(\s*0\s*\)/', '', $p, 1);
    $plus = (bool)preg_match('/^\s*(\+|00)/', $p);
    $d = (string)preg_replace('/\D/', '', $p);
    if (preg_match('/^\s*00/', $p)) {
        $d = substr($d, 2);
    }
    $intl = false;
    if ($plus) {
        if (str_starts_with($d, '40')) {
            [$nat, $intl] = ['0' . substr($d, 2), true];
        } elseif (strlen($d) >= 8 && strlen($d) <= 15) {
            return ['+' . $d . $ext, null];
        } else {
            return [null, 'Numărul internațional are 8–15 cifre după +.'];
        }
    } elseif (str_starts_with($d, '40') && strlen($d) === 11) {
        [$nat, $intl] = ['0' . substr($d, 2), true];
    } else {
        $nat = $d;
    }
    if (strlen($nat) !== 10 || $nat[0] !== '0') {
        return [null, 'Telefonul are 10 cifre (ex. 0722 123 456) sau începe cu + pentru alte țări.'];
    }
    $f = preg_match('/^0[23]1/', $nat) ? substr($nat, 0, 3) . ' ' . substr($nat, 3, 3) . ' ' . substr($nat, 6)
        : substr($nat, 0, 4) . ' ' . substr($nat, 4, 3) . ' ' . substr($nat, 7);
    return [($intl ? '+40 ' . substr($f, 1) : $f) . $ext, null];
}

function clean_email_fix(string $e): string
{
    $e = clean_fold(clean_text($e));
    $e = str_replace(',', '.', (string)preg_replace('/\s/', '', $e));
    $e = (string)preg_replace('/[^a-z0-9.!#$%&\'*+\/=?^_`{|}~@-]/', '', $e);
    $e = (string)preg_replace('/@{2,}/', '@', $e);
    $e = (string)preg_replace('/\.{2,}/', '.', $e);
    $e = (string)preg_replace('/^\.+|\.+$/', '', $e);
    $e = (string)preg_replace('/\.con$/', '.com', $e);
    $e = (string)preg_replace('/\.(?=@)/', '', $e);
    return str_replace('@.', '@', $e);
}

const CLEAN_FORMS = [
    ['/(^|\s)s\.?\s?r\.?\s?l\.?\s?-?\s?d\.?$/i', 'SRL-D'], ['/(^|\s)s\.?\s?r\.?\s?l\.?$/i', 'SRL'], ['/(^|\s)s\.?\s?a\.?$/i', 'SA'],
    ['/(^|\s)p\.?\s?f\.?\s?a\.?$/i', 'PFA'], ['/(^|\s)i\.\s?i\.?$|(^|\s)ii$/i', 'II'], ['/(^|\s)i\.\s?f\.?$|(^|\s)if$/i', 'IF'],
    ['/(^|\s)s\.?\s?n\.?\s?c\.?$/i', 'SNC'], ['/(^|\s)s\.?\s?c\.?\s?s\.?$/i', 'SCS'], ['/(^|\s)gmbh$/i', 'GmbH'], ['/(^|\s)ltd\.?$/i', 'Ltd'],
    ['/(^|\s)llc$/i', 'LLC'], ['/(^|\s)kft\.?$/i', 'Kft.'], ['/(^|\s)s\.?\s?p\.?\s?a\.?$/i', 'S.p.A.'], ['/(^|\s)s\.?\s?r\.?\s?o\.?$/i', 's.r.o.'],
    ['/(^|\s)sp\.?\s?z\s?o\.?\s?o\.?$/i', 'sp. z o.o.'],
];

function clean_company_form(string $v): string
{
    foreach (CLEAN_FORMS as [$re, $rep]) {
        if (preg_match($re, $v, $m, PREG_OFFSET_CAPTURE)) {
            return trim(rtrim(substr($v, 0, $m[0][1]), " ,") . ' ' . $rep);
        }
    }
    return $v;
}

/** Numărul ca text în format românesc (virgulă zecimală, fără separator de mii). */
function clean_decimal_text(string $s, bool $signed = false, bool $integer = false): string
{
    $s = (string)preg_replace('/\s/', '', $s);
    $neg = $signed && str_starts_with($s, '-');
    $dot = str_contains($s, '.');
    $comma = str_contains($s, ',');
    if ($dot && $comma) {
        $dec = strrpos($s, '.') > strrpos($s, ',') ? '.' : ',';
        $s = str_replace($dec === '.' ? ',' : '.', '', $s);
        if ($dec === '.') {
            $s = str_replace('.', ',', $s);
        }
    } elseif ($dot) {
        $s = substr_count($s, '.') > 1 || $integer ? str_replace('.', '', $s) : preg_replace('/\./', ',', $s, 1);
    }
    $s = (string)preg_replace('/[^\d,]/', '', $s);
    $i = strpos($s, ',');
    if ($i !== false) {
        $s = substr($s, 0, $i + 1) . str_replace(',', '', substr($s, $i + 1));
    }
    if ($integer) {
        $s = explode(',', $s)[0];
    }
    $s = (string)preg_replace('/^0+(?=\d)/', '', $s);
    $s = (string)preg_replace('/^,/', '0,', $s);
    $s = (string)preg_replace('/,$/', '', $s);
    return $s === '' ? '' : ($neg ? '-' : '') . $s;
}

/** Corectura completă a unui câmp: [valoare, eroare]. Aceleași tipuri ca în interfață. */
function clean_check(string $kind, ?string $v): array
{
    $v = (string)$v;
    switch ($kind) {
        case 'raw':
            return [$v, null];
        case 'notes':
            return [implode("\n", array_map('clean_punct', explode("\n", clean_text($v, true)))), null];
        case 'search':
            return [clean_text($v), null];
        case 'text':
            return [clean_punct(clean_text($v)), null];
        case 'product':
            $v = clean_punct((string)preg_replace('/[@#$^=_{}\[\]<>|\\\\~`]/', '', clean_text($v)));
            return [clean_up_first((string)preg_replace('/(\d)\s*[xX*×]\s*(?=\d)/u', '$1×', $v)), null];
        case 'person':
            $v = (string)preg_replace('/[^\p{L}\p{M} \'.-]/u', '', clean_text($v));
            foreach (['/\s*-\s*/' => '-', '/-{2,}/' => '-', '/\.{2,}/' => '.', "/'{2,}/" => "'", '/\.(?=\p{L})/u' => '. ', '/ {2,}/' => ' ', '/^[-\'. ]+|[-\' ]+$/' => ''] as $re => $rep) {
                $v = (string)preg_replace($re, $rep, $v);
            }
            $v = clean_title_words($v, false, clean_careless($v));
            return [$v, $v !== '' && mb_strlen((string)preg_replace('/[^\p{L}]/u', '', $v)) < 2 ? 'Numele trebuie să aibă cel puțin două litere.' : null];
        case 'company':
            $v = clean_punct((string)preg_replace('/[^\p{L}\p{M}\p{N} &.,\'"„”“()\/+!-]/u', '', clean_text($v)));
            if (clean_careless($v) && $v === mb_strtolower($v)) {
                $v = clean_title_words($v, true, true);
            }
            $v = clean_up_first(clean_company_form($v));
            return [$v, $v !== '' && !preg_match('/\p{L}/u', $v) ? 'Denumirea trebuie să conțină litere.' : null];
        case 'street':
            $v = (string)preg_replace('/[^\p{L}\p{M}\p{N} .,\'"„”“()\/+\x{2013}-]/u', '', clean_text($v));
            $lazy = clean_careless($v);
            $v = (string)preg_replace('/^[Ss][Tt][Rr](?:\.|\s)\s*/', 'Str. ', $v);
            $v = (string)preg_replace_callback('/(^|[\s,(])([Nn][Rr]|[Bb][Ll]|[Ss][Cc]|[Ee][Tt]|[Aa][Pp])(?:\.\s*|\s+|(?=\p{N}))(?=\p{N}|\p{L}\p{N}|\p{L}(?!\p{L}))/u', fn($m) => $m[1] . strtolower($m[2]) . '. ', $v);
            $v = (string)preg_replace_callback('/(^|[\s,(])(bl|sc)\. ([a-z])(?=\p{N}|[\s,]|$)/u', fn($m) => $m[1] . $m[2] . '. ' . strtoupper($m[3]), $v);
            $v = (string)preg_replace_callback('/(\p{N})([a-z])(?!\p{L})/u', fn($m) => $m[1] . strtoupper($m[2]), $v);
            $v = clean_punct((string)preg_replace('/\s*\/\s*/', '/', $v));
            if ($lazy) {
                $v = clean_title_words($v, true, true);
            }
            $v = clean_up_first($v);
            return [$v, $v !== '' && !preg_match('/\p{L}/u', $v) ? 'Adresa trebuie să conțină numele străzii.' : null];
        case 'city':
            $v = clean_city_digits(clean_text($v));
            $v = (string)preg_replace('/[^\p{L}\p{M}\p{N} .\'-]/u', '', $v);
            $v = trim((string)preg_replace('/ {2,}/', ' ', (string)preg_replace('/\s*-\s*/', '-', $v)));
            $sec = preg_match('/^(.*?)[\s,]*sector\s*(\d)$/i', $v, $m) ? $m : null;
            $base = $sec ? ($sec[1] !== '' ? $sec[1] : 'București') : $v;
            $known = clean_places()['cities'][trim((string)preg_replace('/[\s-]+/', ' ', clean_fold($base)))] ?? null;
            $base = $known ?? (clean_careless($base) ? clean_title_words($base, true, true) : clean_up_first($base));
            $v = $sec ? $base . ', Sector ' . $sec[2] : $base;
            return [$v, $v !== '' && mb_strlen((string)preg_replace('/[^\p{L}]/u', '', $v)) < 2 ? 'Localitatea trebuie să aibă cel puțin două litere.' : null];
        case 'country':
            $v = (string)preg_replace('/[^\p{L}\p{M} .\'-]/u', '', clean_text($v));
            $k = trim((string)preg_replace('/\s+/', ' ', clean_fold($v)));
            return [clean_places()['countries'][$k] ?? (clean_careless($v) ? clean_title_words($v, true, true) : clean_up_first($v)), null];
        case 'postal':
            $v = (string)preg_replace('/\D/', '', $v);
            return [$v, $v !== '' && strlen($v) !== 6 ? 'Codul poștal are 6 cifre.' : null];
        case 'cui':
            $v = (string)preg_replace('/[^RO\d]/', '', mb_strtoupper($v));
            $d = (string)preg_replace('/\D/', '', $v);
            $v = (str_starts_with($v, 'RO') ? 'RO' : '') . $d;
            if ($v === '') {
                return ['', null];
            }
            return [$v, clean_cui_valid($d) ? null : 'CUI invalid: verificați cifrele (cifra de control nu se potrivește).'];
        case 'vat':
            $v = (string)preg_replace('/[^A-Z0-9]/', '', strtoupper(clean_fold($v)));
            if ($v === '') {
                return ['', null];
            }
            if (preg_match('/^RO\d|^\d+$/D', $v)) {
                return clean_check('cui', $v);
            }
            return [$v, preg_match('/^[A-Z]{2}[A-Z0-9]{2,13}$/D', $v) ? null : 'Codul de TVA începe cu codul țării (ex. DE123456789).'];
        case 'regcom':
            $v = (string)preg_replace('/[^A-Z0-9\/.]/', '', strtoupper(clean_fold($v)));
            if ($v === '') {
                return ['', null];
            }
            $ok = preg_match('~^[JFC]\d{1,2}/\d{1,8}/(\d{2}|\d{4})$~D', $v) || preg_match('/^(ROONRC\.)?[JFC]\d{13}$/D', $v);
            return [$v, $ok ? null : 'Nr. Reg. Com. are forma J39/123/1991 sau J1991000123395.'];
        case 'phone':
            $res = [];
            foreach (preg_split('/[,;]|\s\/\s|\ssau\s/i', clean_text($v)) as $p) {
                $p = trim($p);
                if ($p === '') {
                    continue;
                }
                [$f, $err] = clean_phone_one($p);
                if ($err) {
                    return [clean_text($v), $err];
                }
                $res[] = $f;
            }
            return [implode(', ', $res), null];
        case 'email':
            $v = clean_email_fix($v);
            return [$v, $v !== '' && !preg_match(CLEAN_EMAIL, $v) ? 'Adresa de e-mail nu este completă (ex. nume@firma.ro).' : null];
        case 'emails':
            $list = array_values(array_filter(array_map('clean_email_fix', preg_split('/[\s,;]+/', clean_fold($v)))));
            foreach ($list as $e) {
                if (!preg_match(CLEAN_EMAIL, $e)) {
                    return [implode(', ', $list), 'Adresă de e-mail greșită: ' . $e];
                }
            }
            return [implode(', ', $list), null];
        case 'url':
            $v = (string)preg_replace('~/+$~', '', (string)preg_replace('/\s/', '', clean_fold(clean_text($v))));
            $ok = $v === '' || preg_match('~^(https?://)?([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?(/\S*)?$~D', $v);
            return [$v, $ok ? null : 'Adresa site-ului nu este completă (ex. www.firma.ro).'];
        case 'host':
            return [(string)preg_replace('/\s/', '', clean_fold(clean_text($v))), null];
        case 'code':
            $v = (string)preg_replace('/[^A-Z0-9 .\/_+#-]/', '', strtoupper(clean_fold(clean_text($v))));
            return [trim((string)preg_replace('~\s*([-/])\s*~', '$1', $v)), null];
        case 'prefix':
            return [substr((string)preg_replace('/[^A-Z0-9]/', '', strtoupper(clean_fold($v))), 0, 12), null];
        case 'username':
            return [(string)preg_replace('/[^a-z0-9._@-]/', '', str_replace(' ', '.', clean_fold(clean_text($v)))), null];
        case 'login':
            return [(string)preg_replace('/\s/', '', $v), null];
        case 'integer':
            return [clean_decimal_text($v, false, true), null];
        case 'decimal':
            return [clean_decimal_text($v), null];
        default:
            return [clean_text($v), null];
    }
}

/** Valoarea corectată; ce nu se poate corecta oprește salvarea cu mesajul câmpului. */
function clean_field(string $kind, mixed $v, string $label = '', bool $required = false): string
{
    if ($v !== null && !is_string($v) && !is_int($v) && !is_float($v)) {
        fail('Verifică datele introduse' . ($label !== '' ? ': ' . $label : '') . '.');
    }
    [$value, $err] = clean_check($kind, $v === null ? '' : (string)$v);
    if ($err) {
        fail(($label !== '' ? $label . ': ' : '') . $err);
    }
    if ($required && $value === '') {
        fail('Completează ' . ($label !== '' ? mb_strtolower($label) : 'câmpul') . '.');
    }
    return $value;
}

/** Toate textele unei cereri: spații, caractere invizibile, diacritice (parolele, codurile și fișierele rămân neatinse). */
function clean_body(mixed &$v, string $key = ''): void
{
    if (is_string($v)) {
        // Parolele (și „current” / „next” la schimbarea parolei), codurile, fișierele și starea ediției rămân exact cum au venit.
        if ($key === '' || !preg_match('/pass|secret|token|apikey|api_key|^key$|^current$|^next$|content|chunk|proof|signature|base64|^data$|^state$/i', $key)) {
            $v = clean_text($v, str_contains($v, "\n"));
        }
        return;
    }
    if ($key === 'state') {
        return;
    }
    if (is_array($v)) {
        foreach ($v as $k => &$x) {
            clean_body($x, is_string($k) ? $k : $key);
        }
        unset($x);
    } elseif (is_object($v)) {
        foreach (get_object_vars($v) as $k => $x) {
            clean_body($x, (string)$k);
            $v->$k = $x;
        }
    }
}

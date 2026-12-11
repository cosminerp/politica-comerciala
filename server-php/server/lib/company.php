<?php
declare(strict_types=1);
/**
 * Datele firmei clientului: verificarea CUI-ului în registrul public ANAF (serviciul web „PlatitorTvaRest”, v9),
 * sediul social și adresa de descărcare. Totul se păstrează în rândul `client:<id>` (fără tabele noi).
 * Câmpurile vechi `county`, `city`, `address` rămân adresa de descărcare (cea folosită la transport în oferte),
 * așa că o versiune anterioară a platformei citește în continuare clienții fără nicio conversie.
 */

const ANAF_URL = 'https://webservicesp.anaf.ro/api/PlatitorTvaRest/v9/tva';
const ANAF_PROOF_HOURS = 6;
const COUNTY_AUTO = ['AB' => 'alba', 'AR' => 'arad', 'AG' => 'arges', 'BC' => 'bacau', 'BH' => 'bihor', 'BN' => 'bistrita-nasaud', 'BT' => 'botosani', 'BV' => 'brasov',
    'BR' => 'braila', 'BZ' => 'buzau', 'CS' => 'caras-severin', 'CL' => 'calarasi', 'CJ' => 'cluj', 'CT' => 'constanta', 'CV' => 'covasna', 'DB' => 'dambovita', 'DJ' => 'dolj',
    'GL' => 'galati', 'GR' => 'giurgiu', 'GJ' => 'gorj', 'HR' => 'harghita', 'HD' => 'hunedoara', 'IL' => 'ialomita', 'IS' => 'iasi', 'IF' => 'ilfov', 'MM' => 'maramures',
    'MH' => 'mehedinti', 'MS' => 'mures', 'NT' => 'neamt', 'OT' => 'olt', 'PH' => 'prahova', 'SM' => 'satu-mare', 'SJ' => 'salaj', 'SB' => 'sibiu', 'SV' => 'suceava',
    'TR' => 'teleorman', 'TM' => 'timis', 'TL' => 'tulcea', 'VS' => 'vaslui', 'VL' => 'valcea', 'VN' => 'vrancea', 'B' => 'bucuresti'];

/** CUI-ul fără prefixul RO și fără spații; null dacă nu are forma unui cod fiscal. */
function cui_digits(string $cui): ?string
{
    $s = strtoupper(preg_replace('/[\s.\-]+/', '', $cui));
    if (str_starts_with($s, 'RO')) {
        $s = substr($s, 2);
    }
    return preg_match('/^[1-9][0-9]{1,9}$/D', $s) ? $s : null;
}

/** Cifra de control a codului de identificare fiscală (cheia 753217532). */
function cui_valid(string $digits): bool
{
    $body = str_pad(substr($digits, 0, -1), 9, '0', STR_PAD_LEFT);
    $key = '753217532';
    $sum = 0;
    for ($i = 0; $i < 9; $i++) {
        $sum += (int)$body[$i] * (int)$key[$i];
    }
    $check = ($sum * 10) % 11;
    return ($check === 10 ? 0 : $check) === (int)substr($digits, -1);
}

/** CUI-ul afișat: cu RO în față pentru plătitorii de TVA. */
function cui_display(string $digits, bool $vat): string
{
    return ($vat ? 'RO' : '') . $digits;
}

/** Județele din ediția activă: id => denumire (aceleași ca la transport). */
function company_counties(): array
{
    static $list = null;
    if ($list === null) {
        $active = setting('active_edition');
        $list = $active ? array_column(get_edition($active)['state']['counties'] ?? [], 'name', 'id') : [];
    }
    return $list;
}

/** Județul din registru → județul din platformă. Bucureștiul, dacă nu are tarif propriu, se tratează ca Ilfov. */
function company_county(string $name, string $auto): ?string
{
    $counties = company_counties();
    $f = fold_text(preg_replace('/^(JUD(E[TȚŢ]UL)?\.?|MUNICIPIUL)\s+/iu', '', trim($name)));
    foreach ($counties as $id => $n) {
        if (fold_text($n) === $f) {
            return $id;
        }
    }
    $id = COUNTY_AUTO[strtoupper(trim($auto))] ?? (str_contains($f, 'bucuresti') ? 'bucuresti' : null);
    if ($id === 'bucuresti' && !isset($counties['bucuresti'])) {
        $id = 'ilfov';
    }
    return $id !== null && isset($counties[$id]) ? $id : null;
}

/** Adresa în forma platformei: stradă (cu număr și detalii), localitate, județ, cod poștal. */
function company_address(array $a, string $p): array
{
    $g = fn($k) => trim((string)($a[$p . $k] ?? ''));
    $street = $g('denumire_Strada');
    $no = $g('numar_Strada');
    $details = $g('detalii_Adresa');
    $line = trim($street . ($no !== '' ? ' nr. ' . $no : ''));
    if ($details !== '') {
        $line = $line !== '' ? $line . ', ' . $details : $details;
    }
    return ['street' => mb_substr($line, 0, 300), 'city' => mb_substr($g('denumire_Localitate'), 0, 200),
        'county' => company_county($g('denumire_Judet'), $g('cod_JudetAuto')), 'countyName' => mb_substr($g('denumire_Judet'), 0, 100),
        'postalCode' => mb_substr($g('cod_Postal'), 0, 20)];
}

/** Interogarea registrului ANAF; cel mult o cerere pe secundă din instalare (limita serviciului). */
function anaf_request(string $digits): array
{
    if (!function_exists('curl_init')) {
        fail('Extensia PHP cURL nu este activată: CUI-ul nu poate fi verificat la ANAF.', 503);
    }
    $url = (string)($GLOBALS['config']['anaf_url'] ?? ANAF_URL);
    if (!str_starts_with($url, 'https://')) {
        fail('Adresa serviciului ANAF nu este validă.', 500);
    }
    $lock = fopen($GLOBALS['data_dir'] . '/anaf.lock', 'c+');
    if ($lock && flock($lock, LOCK_EX)) {
        $last = (float)stream_get_contents($lock);
        $wait = $last + 1.1 - microtime(true);
        if ($wait > 0 && $wait < 3) {
            usleep((int)($wait * 1e6));
        }
    }
    try {
        $c = curl_init($url);
        curl_setopt_array($c, [
            CURLOPT_POST => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'Accept: application/json'],
            CURLOPT_POSTFIELDS => jencode([['cui' => (int)$digits, 'data' => (new DateTimeImmutable('now', new DateTimeZone('Europe/Bucharest')))->format('Y-m-d')]]),
            CURLOPT_TIMEOUT => 20,
            CURLOPT_CONNECTTIMEOUT => 8,
            CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_SSL_VERIFYHOST => 2,
            CURLOPT_USERAGENT => 'ELECTRIC-comercial/' . APP_VERSION,
        ]);
        $raw = curl_exec($c);
        $status = curl_getinfo($c, CURLINFO_RESPONSE_CODE);
        curl_close($c);
    } finally {
        if ($lock) {
            ftruncate($lock, 0);
            rewind($lock);
            fwrite($lock, (string)microtime(true));
            flock($lock, LOCK_UN);
            fclose($lock);
        }
    }
    $json = is_string($raw) ? json_decode($raw, true) : null;
    // La „negăsit” serviciul poate răspunde și cu 404, dar tot cu lista notFound.
    if (!is_array($json) || ($status !== 200 && !($status === 404 && isset($json['notFound'])))) {
        fail('Registrul ANAF nu răspunde acum' . ($status ? ' (cod ' . $status . ')' : '') . '. Reîncearcă peste un minut: clientul se salvează doar cu CUI-ul verificat.', 502);
    }
    return $json;
}

/** Verifică CUI-ul la ANAF și întoarce datele oficiale ale firmei, plus dovada semnată folosită la salvare. */
function anaf_lookup(array $u, string $cui): array
{
    $digits = cui_digits($cui);
    if ($digits === null) {
        fail('CUI-ul are între 2 și 10 cifre (prefixul RO este opțional).');
    }
    if (!cui_valid($digits)) {
        fail('CUI-ul ' . $digits . ' nu este valid: cifra de control nu corespunde. Verifică cifrele.');
    }
    throttle('anaf:' . $u['id'], 40);
    $json = anaf_request($digits);
    $found = null;
    foreach ($json['found'] ?? [] as $f) {
        if ((string)($f['date_generale']['cui'] ?? '') === $digits) {
            $found = $f;
        }
    }
    if (!$found) {
        fail('CUI-ul ' . $digits . ' nu figurează în registrul ANAF. Verifică cifrele.', 404);
    }
    $g = $found['date_generale'];
    $state = trim((string)($g['stare_inregistrare'] ?? ''));
    $removed = trim((string)($found['stare_inactiv']['dataRadiere'] ?? '')) !== '' || str_contains(fold_text($state), 'radiere');
    if ($removed) {
        fail('Firma cu CUI ' . $digits . ' (' . trim((string)$g['denumire']) . ') figurează radiată la ANAF: nu poate fi adăugată ca client.');
    }
    $hq = company_address($found['adresa_sediu_social'] ?? [], 's');
    if ($hq['street'] === '' && $hq['city'] === '') {
        $hq = company_address($found['adresa_domiciliu_fiscal'] ?? [], 'd');
    }
    $vat = ($found['inregistrare_scop_Tva']['scpTVA'] ?? false) === true;
    $company = [
        'source' => 'anaf', 'cui' => $digits, 'cuiDisplay' => cui_display($digits, $vat), 'name' => mb_substr(trim(preg_replace('/\s+/u', ' ', (string)$g['denumire'])), 0, 250),
        'regCom' => mb_substr(trim((string)($g['nrRegCom'] ?? '')), 0, 60), 'vatPayer' => $vat, 'inactive' => ($found['stare_inactiv']['statusInactivi'] ?? false) === true,
        'eFactura' => ($g['statusRO_e_Factura'] ?? false) === true, 'state' => mb_substr($state, 0, 200), 'caen' => mb_substr((string)($g['cod_CAEN'] ?? ''), 0, 10),
        'phone' => mb_substr(trim((string)($g['telefon'] ?? '')), 0, 60), 'addressText' => mb_substr(trim((string)($g['adresa'] ?? '')), 0, 500), 'hq' => $hq,
        'checkedAt' => now_iso(), 'checkedBy' => $u['id'],
    ];
    if ($company['name'] === '') {
        fail('Registrul ANAF nu a întors denumirea firmei. Reîncearcă peste un minut.', 502);
    }
    audit($u, 'CUI verificat la ANAF', $digits . ' · ' . $company['name']);
    $warnings = [];
    if ($company['inactive']) {
        $warnings[] = 'Contribuabil declarat inactiv la ANAF.';
    }
    if (!$vat) {
        $warnings[] = 'Nu este înregistrat în scopuri de TVA.';
    }
    return ['company' => $company, 'proof' => anaf_proof_seal($company), 'warnings' => $warnings];
}

function anaf_proof_seal(array $company): string
{
    $payload = rtrim(strtr(base64_encode(jencode($company)), '+/', '-_'), '=');
    return $payload . '.' . hash_hmac('sha256', 'anaf|' . $payload, $GLOBALS['secret']);
}

/** Dovada verificării (semnată de server): datele din registru nu pot fi modificate din browser. */
function anaf_proof_open(string $proof): array
{
    $parts = explode('.', $proof);
    if (count($parts) !== 2 || !hash_equals(hash_hmac('sha256', 'anaf|' . $parts[0], $GLOBALS['secret']), $parts[1])) {
        fail('Verificarea CUI-ului nu este validă. Verifică din nou CUI-ul la ANAF.');
    }
    $c = json_decode((string)base64_decode(strtr($parts[0], '-_', '+/')), true);
    if (!is_array($c) || strtotime($c['checkedAt'] ?? '') < time() - ANAF_PROOF_HOURS * 3600) {
        fail('Verificarea CUI-ului a expirat. Verifică din nou CUI-ul la ANAF.');
    }
    return $c;
}

/** Adresă introdusă (sediu social sau descărcare): stradă, localitate, județ obligatorii. */
function address_in(mixed $a, string $label, bool $required = true, bool $formal = false): ?array
{
    $fill = $formal ? 'Completați ' : 'Completează ';
    if (!is_array($a)) {
        if ($required) {
            fail($fill . $label . '.');
        }
        return null;
    }
    // Corectura (clean.php): stradă, localitate cu majuscule și diacritice, cod poștal doar cifre.
    $t = fn($kind, $k, $max, $what) => mb_substr(clean_field($kind, $a[$k] ?? '', ucfirst($what) . ' (' . $label . ')'), 0, $max);
    $out = ['street' => $t('street', 'street', 300, 'strada'), 'city' => $t('city', 'city', 200, 'localitatea'), 'county' => (string)($a['county'] ?? ''),
        'postalCode' => $t('postal', 'postalCode', 20, 'codul poștal')];
    $counties = company_counties();
    if ($out['county'] !== '' && !isset($counties[$out['county']])) {
        fail('Județul ales (' . $label . ') nu există.');
    }
    if ($required && ($out['street'] === '' || $out['city'] === '' || $out['county'] === '')) {
        fail($fill . $label . ': stradă și număr, localitate și județ.');
    }
    if ($out['postalCode'] !== '' && !preg_match('/^[0-9]{6}$/D', $out['postalCode'])) {
        fail('Codul poștal (' . $label . ') are 6 cifre.');
    }
    return $out;
}

/** Adresa de descărcare devine adresa folosită la transport (câmpurile vechi ale clientului). */
function client_apply_delivery(array &$c): void
{
    $d = !empty($c['deliverySame']) && !empty($c['hq']) ? $c['hq'] : ($c['delivery'] ?? null);
    if ($d) {
        $c['county'] = $d['county'] ?: ($c['county'] ?? '');
        $c['city'] = $d['city'];
        $c['address'] = $d['street'];
    }
}

/** Textul unei adrese, pentru fișă și e-mailuri. */
function address_text(?array $a): string
{
    if (!$a) {
        return '';
    }
    $county = company_counties()[$a['county'] ?? ''] ?? '';
    if (str_contains(fold_text($a['city'] ?? ''), 'bucuresti')) {
        $county = '';
    }
    return implode(', ', array_filter([$a['street'] ?? '', $a['city'] ?? '', $county !== '' ? 'jud. ' . $county : '', $a['postalCode'] ?? '']));
}

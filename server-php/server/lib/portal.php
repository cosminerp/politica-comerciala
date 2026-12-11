<?php
declare(strict_types=1);
/**
 * Portalul clienților (comercial.electricsrl.ro/client): clientul vede produsele lui, prețurile calculate pentru el
 * după politica comercială activă, evoluția prețurilor din ofertele primite, și își face liste de calcul pe care
 * le poate trimite ca cerere. Conturile le creăm noi (invitație pe e-mail, activare cu parolă aleasă de client).
 *
 * Separare totală de platforma internă: alt cookie (electric_portal), alte rute (/api/portal/...), conturi și sesiuni
 * păstrate în tabela settings (portal:<client>, psess:<hash>), fără tabele noi. Clientul nu primește niciodată costuri,
 * adaosuri, categoria internă, numele colegilor sau alte date interne: răspunsurile sunt construite pe liste albe.
 */

const PORTAL_ACCOUNT = 'portal:';
const PORTAL_SESSION = 'psess:';
const PORTAL_REQUEST = 'preq:';
const PORTAL_COOKIE = 'electric_portal';
const PORTAL_SESSION_MS = 12 * 3600000;
const PORTAL_INVITE_HOURS = 168;
const PORTAL_RESET_HOURS = 2;
const PORTAL_DELIVERIES = ['exw' => 'Ridicare de la fabrica ELECTRIC din Focșani', 'truck' => 'Livrare cu transportul ELECTRIC'];

function portal_now_ms(): int
{
    return (int)(microtime(true) * 1000);
}

function portal_get(string $clientId): ?array
{
    if (!preg_match('/^[A-Za-z0-9_-]{1,100}$/D', $clientId)) {
        return null;
    }
    $v = setting(PORTAL_ACCOUNT . $clientId);
    return $v ? decode($v) : null;
}

function portal_put(array $a): void
{
    set_setting(PORTAL_ACCOUNT . $a['clientId'], jencode($a));
}

function portal_email_norm(string $email): string
{
    return strtolower(trim($email));
}

/** Contul după adresa de e-mail (adresele sunt unice între conturile de portal). */
function portal_by_email(string $email): ?array
{
    $email = portal_email_norm($email);
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'portal:%'") as $r) {
        $a = decode($r['value']);
        if (portal_email_norm($a['email'] ?? '') === $email) {
            return $a;
        }
    }
    return null;
}

/** Ce vede echipa despre accesul clientului (fără parole sau coduri). */
function portal_status(?array $a): ?array
{
    if (!$a) {
        return null;
    }
    $pending = !empty($a['token']) && ($a['token']['expires'] ?? 0) > portal_now_ms() && ($a['token']['kind'] ?? '') === 'activate';
    return ['status' => $a['status'], 'email' => $a['email'], 'invitedAt' => $a['invitedAt'] ?? null, 'activatedAt' => $a['activatedAt'] ?? null,
        'lastLoginAt' => $a['lastLoginAt'] ?? null, 'invitePending' => $pending, 'inviteExpires' => $pending ? gmdate('c', intdiv($a['token']['expires'], 1000)) : null];
}

/** Adresa portalului (merge și dacă platforma este într-un subfolder). */
function portal_url(string $hash = ''): string
{
    return rtrim($GLOBALS['config']['origin'], '/') . ($GLOBALS['basePath'] ?? '') . '/client/' . ($hash !== '' ? '#' . $hash : '');
}

function portal_issue_token(array &$a, string $kind, int $hours): string
{
    $token = bin2hex(random_bytes(32));
    $a['token'] = ['hash' => hash('sha256', $token), 'kind' => $kind, 'expires' => portal_now_ms() + $hours * 3600000];
    return $token;
}

/** Contul care deține un cod de activare / resetare valid. */
function portal_by_token(string $token): ?array
{
    if (!preg_match('/^[a-f0-9]{64}$/D', $token)) {
        return null;
    }
    $hash = hash('sha256', $token);
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'portal:%'") as $r) {
        $a = decode($r['value']);
        if (!empty($a['token']) && hash_equals($a['token']['hash'], $hash) && $a['token']['expires'] > portal_now_ms() && $a['status'] !== 'disabled') {
            return $a;
        }
    }
    return null;
}

/** E-mail simplu (text + HTML) prin SMTP-ul configurat în „E-mail & documente”. */
function portal_send_mail(string $to, string $subject, string $text, string $html): void
{
    require_once __DIR__ . '/mail.php';
    $mail = smtp_mailer(smtp_config(true));
    $mail->addAddress($to);
    $mail->Subject = $subject;
    $mail->isHTML(true);
    $mail->Body = $html;
    $mail->AltBody = $text;
    try {
        $mail->send();
    } catch (\PHPMailer\PHPMailer\Exception $e) {
        fail(smtp_error_message($mail->getSMTPInstance()), 502);
    } finally {
        $mail->smtpClose();
    }
}

/** Mesajul de invitație / resetare, în stilul portalului. */
function portal_mail_body(string $title, array $paragraphs, string $button, string $link, string $note): array
{
    $h = fn($s) => htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $text = $title . "\n\n" . implode("\n\n", $paragraphs) . "\n\n" . $button . ":\n" . $link . "\n\n" . $note . "\n\nCu stimă,\nEchipa ELECTRIC SRL\nFocșani · B-dul București nr. 16A · +40 237 22 10 82 · www.electricsrl.ro";
    $html = '<!doctype html><html lang="ro"><body style="margin:0;background:#f4f2ee;font-family:Arial,Helvetica,sans-serif;color:#1b2533">'
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f2ee;padding:32px 12px"><tr><td align="center">'
        . '<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e7e2da">'
        . '<tr><td style="background:#101b2d;padding:22px 32px"><span style="font-size:24px;font-weight:bold;color:#ff3b22;letter-spacing:.3px">electric</span>'
        . '<span style="display:block;color:#c9a96e;font-size:11px;letter-spacing:2px;text-transform:uppercase;margin-top:4px">Portalul clienților</span></td></tr>'
        . '<tr><td style="padding:32px 32px 8px"><h1 style="margin:0 0 16px;font-size:21px;color:#101b2d">' . $h($title) . '</h1>';
    foreach ($paragraphs as $p) {
        $html .= '<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#3a4656">' . $h($p) . '</p>';
    }
    $html .= '<p style="margin:26px 0"><a href="' . $h($link) . '" style="display:inline-block;background:#e6332a;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:14px 26px;border-radius:10px">' . $h($button) . '</a></p>'
        . '<p style="margin:0 0 24px;font-size:12.5px;line-height:1.6;color:#7a8594">' . $h($note) . '<br>Dacă butonul nu funcționează, copiați adresa: <span style="word-break:break-all">' . $h($link) . '</span></p></td></tr>'
        . '<tr><td style="padding:18px 32px;border-top:1px solid #efeae3;font-size:12px;color:#8a93a0">ELECTRIC SRL · Fabricat în România · Focșani, B-dul București nr. 16A · +40 237 22 10 82 · www.electricsrl.ro</td></tr>'
        . '</table></td></tr></table></body></html>';
    return [$text, $html];
}

/** Echipa: invitație (sau reinvitare) în portal. Adresa de e-mail o stabilim noi, în fișa clientului. */
function portal_invite(array $u, array $b): array
{
    $c = client_get((string)($b['clientId'] ?? ''));
    if (!$c || ($c['active'] ?? true) === false) {
        fail('Clientul nu există sau este inactiv.', 404);
    }
    if (empty($c['company']) && $c['segment'] !== 'retail') {
        fail('Verifică mai întâi CUI-ul clientului la ANAF (Editează → Verifică la ANAF). La activare, clientul confirmă sediul social preluat din registru și adresa de descărcare.');
    }
    $email = portal_email_norm((string)($b['email'] ?? $c['email'] ?? ''));
    if ($email === '' || strlen($email) > 250 || !filter_var($email, FILTER_VALIDATE_EMAIL) || preg_match('/[\r\n]/', $email)) {
        fail('Completează adresa de e-mail a clientului (în fișa clientului).');
    }
    $other = portal_by_email($email);
    if ($other && $other['clientId'] !== $c['id']) {
        fail('Adresa ' . $email . ' are deja acces în portal pentru alt client.', 409);
    }
    $a = portal_get($c['id']) ?? ['clientId' => $c['id'], 'status' => 'invited', 'createdAt' => now_iso()];
    if ($a['status'] === 'disabled') {
        $a['status'] = !empty($a['password']) ? 'active' : 'invited';
    }
    if (portal_email_norm($a['email'] ?? '') !== $email) {
        // Adresă nouă: contul se reactivează de la zero (parola veche nu mai este valabilă).
        $a = array_replace($a, ['email' => $email, 'status' => 'invited', 'password' => null, 'activatedAt' => null]);
        portal_end_sessions($c['id']);
    }
    $token = portal_issue_token($a, 'activate', PORTAL_INVITE_HOURS);
    $a = array_replace($a, ['invitedAt' => now_iso(), 'invitedBy' => $u['id']]);
    if (($c['email'] ?? '') !== $email) {
        $c['email'] = $email;
        client_put($c);
    }
    portal_put($a);
    audit($u, 'Invitație în portalul clienților', $c['name'] . ' → ' . $email);
    $link = portal_url('activare=' . $token);
    [$text, $html] = portal_mail_body(
        'Contul dumneavoastră în portalul clienților ELECTRIC',
        [
            'Bună ziua' . (trim($c['contactName'] ?? '') !== '' ? ', ' . trim($c['contactName']) : '') . ',',
            'V-am creat acces în portalul clienților ELECTRIC SRL pentru ' . $c['name'] . '. Acolo vedeți produsele ofertate, prețurile actualizate pentru compania dumneavoastră și evoluția lor, puteți calcula prețuri pentru alte cantități sau produse și ne puteți trimite cereri de ofertă.',
            'Utilizatorul dumneavoastră este adresa ' . $email . '. Pentru a activa contul, alegeți o parolă, apoi confirmați datele firmei (sediul social și adresa de descărcare a mărfii):',
        ],
        'Activează contul',
        $link,
        'Linkul este personal și este valabil 7 zile. Dacă nu ați solicitat acest acces, ignorați mesajul.'
    );
    try {
        portal_send_mail($email, 'Acces în portalul clienților ELECTRIC', $text, $html);
        return ['sent' => true, 'portal' => portal_status($a)];
    } catch (ApiError $e) {
        // Fără SMTP funcțional, colegul primește linkul și îl trimite el clientului.
        return ['sent' => false, 'message' => $e->getMessage(), 'link' => $link, 'portal' => portal_status($a)];
    }
}

/** Echipa: oprește sau repornește accesul în portal. */
function portal_set_access(array $u, array $b): array
{
    $c = client_get((string)($b['clientId'] ?? ''));
    $a = $c ? portal_get($c['id']) : null;
    if (!$a) {
        fail('Clientul nu are cont în portal.', 404);
    }
    $on = ($b['enabled'] ?? false) === true;
    $a['status'] = $on ? (!empty($a['password']) ? 'active' : 'invited') : 'disabled';
    if (!$on) {
        $a['token'] = null;
        portal_end_sessions($c['id']);
    }
    portal_put($a);
    audit($u, $on ? 'Acces portal repornit' : 'Acces portal oprit', $c['name']);
    return ['portal' => portal_status($a)];
}

function portal_end_sessions(string $clientId): void
{
    foreach (rows("SELECT `key`,`value` FROM settings WHERE `key` LIKE 'psess:%'") as $r) {
        $s = decode($r['value']);
        if (($s['clientId'] ?? '') === $clientId || ($s['expires'] ?? 0) < portal_now_ms()) {
            sql('DELETE FROM settings WHERE `key`=?', $r['key']);
        }
    }
}

function portal_cookie(string $value, int $expires): void
{
    setcookie(PORTAL_COOKIE, $value, ['expires' => $expires, 'path' => '/', 'secure' => str_starts_with($GLOBALS['config']['origin'], 'https:'), 'httponly' => true, 'samesite' => 'Strict']);
}

function portal_session_create(string $clientId): void
{
    // Curățenie: sesiunile expirate dispar la fiecare autentificare.
    foreach (rows("SELECT `key`,`value` FROM settings WHERE `key` LIKE 'psess:%'") as $r) {
        if ((decode($r['value'])['expires'] ?? 0) < portal_now_ms()) {
            sql('DELETE FROM settings WHERE `key`=?', $r['key']);
        }
    }
    $token = bin2hex(random_bytes(32));
    set_setting(PORTAL_SESSION . hash('sha256', $token), jencode(['clientId' => $clientId, 'expires' => portal_now_ms() + PORTAL_SESSION_MS]));
    portal_cookie($token, time() + intdiv(PORTAL_SESSION_MS, 1000));
}

/** Clientul autentificat în portal (cont activ, client activ). */
function portal_current(): array
{
    $token = $_COOKIE[PORTAL_COOKIE] ?? '';
    if (!preg_match('/^[a-f0-9]{64}$/D', $token)) {
        fail('Autentificați-vă pentru a continua.', 401);
    }
    $raw = setting(PORTAL_SESSION . hash('sha256', $token));
    $s = $raw ? decode($raw) : null;
    $a = $s && $s['expires'] > portal_now_ms() ? portal_get($s['clientId']) : null;
    $c = $a && $a['status'] === 'active' ? client_get($a['clientId']) : null;
    if (!$c || ($c['active'] ?? true) === false) {
        fail('Sesiunea a expirat. Autentificați-vă din nou.', 401);
    }
    return ['account' => $a, 'client' => $c];
}

function portal_password_ok(string $p): void
{
    if (mb_strlen($p) < 10 || strlen($p) > 1024) {
        fail('Parola trebuie să aibă cel puțin 10 caractere.');
    }
}

// ——— Prețuri pentru client ————————————————————————————————————————————————————————————————————

function portal_engine(): array
{
    $active = setting('active_edition');
    if (!$active) {
        fail('Prețurile sunt în curs de actualizare. Reveniți în câteva minute.', 503);
    }
    return edition_engine($active);
}

/** Condițiile de calcul ale clientului: județul, categoria și adaosurile lui (interne, nu se trimit în portal). */
function portal_ctx(array $c, Engine $engine, string $delivery): array
{
    $county = ($c['county'] ?? '') !== '' && $engine->county($c['county']) ? $c['county'] : 'vrancea';
    return ['county' => $county, 'segment' => $c['segment'], 'delivery' => isset(PORTAL_DELIVERIES[$delivery]) ? $delivery : 'exw', 'locality' => '',
        'quantity' => 1000, 'clientRates' => client_rates($c['id']), 'negotiations' => client_negotiations($c['id'])];
}

function portal_usual(array $p): bool
{
    return !in_array($p['family'], ['pet', 'jars'], true) || ($p['petUsual'] ?? true) !== false;
}

/**
 * Ce a primit clientul până acum: produse din oferte și produsele lui configurate (pentru acces și „Produsele mele”).
 * 2.17.0: `offered` = doar produsele din ofertele emise pentru client; numai la acestea portalul arată prețuri.
 * Restul catalogului se vede fără preț și se poate cere ofertă pentru el.
 */
function portal_known(array $c): array
{
    $rows = portal_offer_rows($c);
    $refs = [];
    $offered = [];
    $configs = [];
    foreach ($rows as $r) {
        foreach ($r['snapshot']['lines'] as $l) {
            $ref = portal_line_ref($l);
            if ($ref) {
                $refs[$ref] = true;
                $offered[$ref] = true;
                if (str_starts_with($ref, 'c:') && isset($l['flex']['config'])) {
                    $configs[substr($ref, 2)] = ['config' => $l['flex']['config'], 'name' => $l['name']];
                }
            }
        }
    }
    foreach ($c['products'] ?? [] as $p) {
        $refs['c:' . $p['id']] = true;
        $configs[$p['id']] = ['config' => $p['config'], 'name' => $p['name']];
    }
    return ['rows' => $rows, 'refs' => $refs, 'offered' => $offered, 'configs' => $configs];
}

/** 2.17.0: prețul se arată doar la produsele ofertate clientului; la celelalte linia rămâne „la cerere”. */
function portal_hide_price(array $line): array
{
    if (!empty($line['ok']) || isset($line['unitPrice'])) {
        $line = array_diff_key($line, ['unitPrice' => 1, 'total' => 1]);
    }
    // Erorile de cantitate / unitate rămân (clientul trebuie să le corecteze); altfel: „preț la cerere”.
    $keep = empty($line['ok']) && preg_match('/convers|Cantitat|cantitatea|multiplu|întreg/u', (string)($line['error'] ?? ''));
    return array_replace($line, ['ok' => false, 'request' => true, 'error' => $keep ? $line['error'] : 'Preț la cerere: adăugați produsul în listă și cereți oferta.']);
}

function portal_line_ref(array $l): ?string
{
    $kind = $l['kind'] ?? 'catalog';
    if ($kind === 'recipe' && !empty($l['productId'])) {
        return 'r:' . $l['productId'] . ':' . $l['recipeId'];
    }
    if ($kind === 'config') {
        return 'c:' . (string)($l['clientProductId'] ?? $l['key'] ?? $l['id']);
    }
    return 'p:' . $l['id'];
}

/** Ofertele clientului: legate prin identificator; cele vechi prin denumire, doar dacă denumirea este unică. */
function portal_offer_rows(array $c): array
{
    $same = 0;
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'client:%'") as $r) {
        $same += fold_text(decode($r['value'])['name'] ?? '') === fold_text($c['name']) ? 1 : 0;
    }
    $out = [];
    foreach (client_offer_rows($c, ['role' => 'admin', 'id' => '']) as $r) {
        if (($r['snapshot']['clientId'] ?? null) === null && $same > 1) {
            continue;
        }
        $out[] = $r;
    }
    return $out;
}

/** Produsul pentru o referință din portal; clientul poate calcula doar produse permise. */
function portal_product(Engine $engine, array $known, string $ref): array
{
    $fs = $engine->s['flexSettings'] ?? null;
    if (preg_match('/^p:([A-Za-z0-9_.:-]{1,100})$/D', $ref, $m)) {
        $p = $engine->product($m[1]);
        if (!$p || !$p['active'] || (!portal_usual($p) && !isset($known['refs'][$ref]))) {
            fail('Produsul nu mai este disponibil.', 404);
        }
        return $p;
    }
    if (preg_match('/^r:([A-Za-z0-9_.-]{1,100}):([A-Za-z0-9_.-]{1,100})$/D', $ref, $m)) {
        $p = $engine->product($m[1]);
        if (!$p || !$p['active'] || !$fs || !flex_settings_for($engine->s, $p)) {
            fail('Produsul nu mai este disponibil.', 404);
        }
        try {
            return flex_recipe_product($fs, $p, $m[2], 'rcp:' . $p['id'] . ':' . $m[2]);
        } catch (RuntimeException $e) {
            fail('Rețeta aleasă nu mai este disponibilă.', 404);
        }
    }
    if (preg_match('/^c:(.{1,120})$/Ds', $ref, $m) && isset($known['configs'][$m[1]]) && $fs) {
        $k = $known['configs'][$m[1]];
        try {
            $cfg = flex_apply_recipe($fs, flex_clean_config($k['config']));
            $fam = flex_family($fs, $cfg['familyId']);
            if (!$fam || ($fam['active'] ?? true) === false) {
                throw new RuntimeException('');
            }
            return flex_configured_product($cfg, $k['name'], $m[1]);
        } catch (RuntimeException $e) {
            fail('Produsul nu mai este disponibil.', 404);
        }
    }
    fail('Produsul nu este disponibil în portal.', 404);
}

function portal_units(Engine $engine, array $p): array
{
    $out = [];
    foreach (['buc', 'kg', 'rolă', 'set'] as $u) {
        try {
            $engine->unitFactorFor($p, $u);
            $out[] = $u;
        } catch (Throwable) {
        }
    }
    return $out;
}

/** Descrierea scurtă a produsului, ca în ofertă. */
function portal_spec(Engine $engine, array $p, bool $retail): string
{
    $fs = flex_settings_for($engine->s, $p);
    if ($fs) {
        try {
            $fam = flex_require_family($fs, $p);
            $cfg = flex_effective_config($engine->s, $p);
            return flex_spec_text($fs, $fam, $cfg, flex_geometry($fs, $fam, $cfg));
        } catch (Throwable) {
            return '';
        }
    }
    $g = $engine->netGrams($p);
    return implode(' · ', array_filter([price_list_label((string)($p['neck'] ?? '')), $g !== null ? rtrim(rtrim(number_format((float)$g, 2, ',', '.'), '0'), ',') . ' g' : '',
        inclusions($p, $retail)['text']]));
}

/** O poziție calculată pentru client: preț unitar, valoare, minim de fabricație. Fără nimic intern. */
function portal_price_line(Engine $engine, array $ctx, array $p, ?string $unit, float $qty, ?string $packaging, ?string $accessory = null): array
{
    $retail = $ctx['segment'] === 'retail';
    $units = portal_units($engine, $p);
    $unit = $unit !== null && in_array($unit, $units, true) ? $unit : ($units[0] ?? $p['unit']);
    $out = ['name' => price_list_product_name($p), 'family' => $p['family'], 'familyName' => family_labels($engine->s)[$p['family']] ?? '', 'spec' => portal_spec($engine, $p, $retail),
        'unit' => $unit, 'units' => $units, 'quantity' => $qty, 'packagingOptions' => $engine->usesPack($p) ? [['value' => 'bag', 'label' => 'Sac / husă'], ['value' => 'tray', 'label' => 'Tăviță standard'], ['value' => 'mini', 'label' => 'Tăviță mini']] : [],
        'vat' => $retail ? 'TVA inclus' : 'fără TVA'];
    if (!($qty > 0) || $qty > 1e9) {
        return $out + ['ok' => false, 'error' => 'Introduceți cantitatea.'];
    }
    $price = $engine->priceForUnit($p, array_replace($ctx, ['quantity' => $qty, 'packaging' => $packaging, 'accessory' => $accessory]), $unit);
    if (!$price['ok']) {
        $safe = preg_match('/convers|Cantitat|multiplu|întreg/u', (string)$price['error']);
        return $out + ['ok' => false, 'error' => $safe ? $price['error'] : 'Pentru acest produs vă transmitem prețul personal. Trimiteți-ne cererea.'];
    }
    if (!empty($ctx['negotiations'][$p['id']])) {
        // Produs cu preț negociat: aceeași regulă ca la o nouă ofertă (lista de acum − reducerea negociată).
        try {
            $price = negotiation_continue($ctx, $p, $price, (float)$engine->baseQuantityFor($p, $qty, $unit)['factor'], $engine->s);
        } catch (Throwable) {
        }
    }
    $out += ['ok' => true, 'unitPrice' => $price['display'], 'total' => round($price['display'] * $qty, 2), 'packaging' => $price['packing']['mode'] ?? null,
        'packagingLabel' => $price['packing']['label'] ?? null];
    $fs = flex_settings_for($engine->s, $p);
    if ($fs) {
        try {
            $fam = flex_require_family($fs, $p);
            $geo = flex_geometry($fs, $fam, flex_effective_config($engine->s, $p));
            $check = flex_minimum_check($geo, flex_minimum($fam, $p), $unit, $qty);
            $out += ['kg' => $check['kg'], 'pieces' => $check['pieces'] !== null ? floor($check['pieces'] + 1e-6) : null, 'minimumText' => $check['text'] ?: null,
                'belowMinimum' => !$check['ok'], 'minInUnit' => $check['minInUnit'] ?? null, 'netGrams' => $geo['netGrams'] ?? null,
                // Desenul tehnic și fișa produsului (dimensiuni, material, gramaj), desenate în portal.
                'drawing' => flex_drawing_info($fs, $fam, flex_effective_config($engine->s, $p), $geo)];
        } catch (Throwable) {
        }
    }
    return $out;
}

/** Descrierea unei poziții din oferta emisă (ca în PDF). */
function portal_snapshot_spec(array $l): string
{
    return $l['flex']['spec'] ?? implode(' · ', array_filter([$l['neck'] ?? '', isset($l['grams']) ? rtrim(rtrim(number_format((float)$l['grams'], 2, ',', '.'), '0'), ',') . ' g' : '', $l['inclusions'] ?? '']));
}

const FAMILY_LABELS = ['pet' => 'Flacoane PET', 'jars' => 'Borcane PET', 'closures' => 'Capace & mânere', 'dosing' => 'Pompițe & triggere', 'hdpe' => 'Flacoane PE/PP', 'film' => 'Ambalaje flexibile'];

/** 2.16.0: denumirile familiilor din ediție (redenumite de administrator), peste cele implicite. */
function family_labels(?array $state): array
{
    $out = FAMILY_LABELS;
    foreach ((array)($state['familyLabels'] ?? []) as $k => $v) {
        if (isset($out[$k]) && is_string($v) && trim($v) !== '') {
            $out[$k] = trim($v);
        }
    }
    return $out;
}

/** „Produsele mele”: ultima poziție ofertată pentru fiecare produs, cu prețul de acum în aceleași condiții. */
/** Ziua (în ora României) a unei date ISO, pentru compararea reviziilor. */
function portal_day(string $iso): string
{
    try {
        return (new DateTimeImmutable($iso))->setTimezone(new DateTimeZone('Europe/Bucharest'))->format('Y-m-d');
    } catch (Throwable) {
        return substr($iso, 0, 10);
    }
}

/**
 * 2.20.1: ofertele clientului grupate pe dosar (oferta inițială și reviziile ei, legate prin oferta părinte), în ordinea emiterii.
 * Fiecare grup: id-urile ofertelor, de la prima la ultima revizie.
 */
function portal_offer_chains(array $rows): array
{
    $byId = array_column($rows, null, 'id');
    $chains = [];
    foreach ($rows as $r) {
        $cur = $r;
        $seen = [];
        while (!empty($cur['parent_id']) && isset($byId[$cur['parent_id']]) && !isset($seen[$cur['id']])) {
            $seen[$cur['id']] = true;
            $cur = $byId[$cur['parent_id']];
        }
        $root = $cur['snapshot']['rootId'] ?? $cur['id'];
        $chains[$root][] = $r['id'];
    }
    return array_values($chains);
}

function portal_overview(array $acc, array $c): array
{
    [$e, $engine] = portal_engine();
    $known = portal_known($c);
    $retail = $c['segment'] === 'retail';
    $mine = [];
    $offers = [];
    $chains = portal_offer_chains($known['rows']);
    foreach ($known['rows'] as $r) {
        $s = $r['snapshot'];
        // Pozițiile ofertei, ca în PDF (prețul ofertat, pe unitatea ofertei, cu ambalarea aleasă); produsul se deschide din „Produsele mele”.
        $offerLines = array_map(fn($l) => ['ref' => portal_line_ref($l), 'name' => $l['name'], 'spec' => portal_snapshot_spec($l), 'quantity' => $l['quantity'], 'unit' => $l['unit'],
            'unitPrice' => $l['unitPrice'], 'packaging' => $l['packagingLabel'] ?? null], $s['lines']);
        $offers[$r['id']] = ['id' => $r['id'], 'number' => $s['number'], 'date' => $r['created_at'], 'title' => $s['title'], 'revision' => $s['revision'] ?? null,
            'positions' => count($s['lines']), 'delivery' => $s['delivery'] === 'exw' ? 'Ridicare de la fabrică' : 'Transport inclus', 'vat' => !empty($s['retail']) ? 'TVA inclus' : 'fără TVA',
            'lines' => $offerLines];
        foreach ($s['lines'] as $l) {
            $ref = portal_line_ref($l);
            if (!$ref) {
                continue;
            }
            $spec = portal_snapshot_spec($l);
            $point = ['date' => $r['created_at'], 'price' => $l['unitPrice'], 'unit' => $l['unit'], 'number' => $s['number']];
            $item = $mine[$ref] ?? ['ref' => $ref, 'history' => []];
            // 2.20.1: o revizie care doar preia poziția în aceeași zi, la același preț, nu e un punct nou în evoluție.
            $prev = $item['history'] ? $item['history'][array_key_last($item['history'])] : null;
            if ($prev && $prev['unit'] === $point['unit'] && abs((float)$prev['price'] - (float)$point['price']) < 1e-9
                && portal_day($prev['date']) === portal_day($point['date'])) {
                array_pop($item['history']);
            }
            $item['history'][] = $point;
            $mine[$ref] = array_replace($item, ['name' => $l['name'], 'spec' => $spec, 'family' => $l['family'] ?? 'film', 'familyName' => family_labels($engine->s)[$l['family'] ?? 'film'] ?? '',
                'last' => ['price' => $l['unitPrice'], 'unit' => $l['unit'], 'quantity' => $l['quantity'], 'date' => $r['created_at'], 'number' => $s['number'],
                    'delivery' => $s['delivery'], 'packaging' => $l['packaging'] ?? null, 'packagingLabel' => $l['packagingLabel'] ?? null, 'accessory' => $l['accessory'] ?? null,
                    'vat' => !empty($s['retail']) ? 'TVA inclus' : 'fără TVA']]);
        }
    }
    // 2.20.1: o ofertă și reviziile ei sunt un singur document pentru client: ultima revizie (cu toate pozițiile), un singur PDF;
    // reviziile anterioare rămân doar ca istoric.
    $list = [];
    foreach ($chains as $ids) {
        $last = $offers[end($ids)];
        $last['previous'] = array_map(fn($id) => array_intersect_key($offers[$id], array_flip(['id', 'number', 'date', 'revision', 'positions'])), array_reverse(array_slice($ids, 0, -1)));
        // Ultima revizie conține toate pozițiile reviziilor anterioare? (o poziție scoasă de agent nu mai e ofertată)
        $now = array_flip(array_filter(array_column($last['lines'], 'ref')));
        $last['cumulative'] = true;
        foreach (array_slice($ids, 0, -1) as $id) {
            foreach ($offers[$id]['lines'] as $l) {
                if ($l['ref'] && !isset($now[$l['ref']])) {
                    $last['cumulative'] = false;
                }
            }
        }
        $list[] = $last;
    }
    usort($list, fn($a, $b) => strcmp($b['date'], $a['date']));
    foreach ($c['products'] ?? [] as $cp) {
        $ref = 'c:' . $cp['id'];
        $mine[$ref] ??= ['ref' => $ref, 'history' => [], 'name' => $cp['name'], 'spec' => '', 'family' => 'film', 'familyName' => family_labels($engine->s)['film'], 'last' => null];
    }
    // Prețul de acum, în aceleași condiții (cantitate, unitate, ambalare; livrare EXW sau cu transportul nostru).
    foreach ($mine as $ref => &$item) {
        try {
            $p = portal_product($engine, $known, $ref);
            $last = $item['last'];
            $delivery = ($last['delivery'] ?? 'exw') === 'exw' ? 'exw' : 'truck';
            $line = portal_price_line($engine, portal_ctx($c, $engine, $delivery), $p, $last['unit'] ?? null, (float)($last['quantity'] ?? 1000), $last['packaging'] ?? null, $last['accessory'] ?? null);
            if (!isset($known['offered'][$ref])) {
                $line = portal_hide_price($line);
            }
            $item['spec'] = $line['spec'] ?: $item['spec'];
            $item['now'] = array_intersect_key($line, array_flip(['ok', 'request', 'unitPrice', 'unit', 'units', 'quantity', 'error', 'minimumText', 'belowMinimum', 'kg', 'pieces', 'vat', 'packagingOptions', 'packaging', 'packagingLabel']));
            $item['offered'] = isset($known['offered'][$ref]);
            $item['drawing'] = $line['drawing'] ?? null;
            $item['now']['delivery'] = $delivery;
            $item['available'] = true;
        } catch (ApiError $err) {
            $item['available'] = false;
        }
    }
    unset($item);
    $requests = portal_requests($c['id']);
    return [
        'client' => ['name' => $c['name'], 'city' => $c['city'] ?? '', 'county' => ($engine->county($c['county'] ?? '')['name'] ?? ''), 'contactName' => $c['contactName'] ?? '',
            'email' => $acc['email'], 'retail' => $retail],
        'policy' => ['since' => $e['updated_at'] ?? $e['created_at']],
        'deliveries' => array_map(fn($k, $v) => ['value' => $k, 'label' => $v], array_keys(PORTAL_DELIVERIES), PORTAL_DELIVERIES),
        'mine' => array_values($mine),
        'offers' => $list,
        // Cererile trimise (fără configurația internă a pozițiilor, păstrată doar pentru echipă).
        'requests' => array_map(fn($r) => array_replace(array_intersect_key($r, array_flip(['id', 'number', 'createdAt', 'status', 'note', 'lines', 'delivery', 'total', 'address', 'offerNumber'])),
            ['lines' => array_map(fn($l) => array_diff_key($l, ['config' => 1]), $r['lines'] ?? [])]), $requests),
        'company' => ['phone' => '+40 237 22 10 82', 'mobile' => '+40 760 244 514', 'email' => 'office@electricsrl.ro', 'site' => 'www.electricsrl.ro'],
        'profile' => portal_profile($c),
        'counties' => portal_counties(),
        // 2.24.0: documente de semnat (contract, acte adiționale) — anunțul de pe pagina de start.
        'docsToSign' => (function () use ($c) {
            require_once __DIR__ . '/client_docs.php';
            return count(array_filter(cdoc_docs($c['id']), fn($d) => $d['visible'] && !empty($d['generated']) && in_array($d['status'], ['sent', 'viewed'], true)));
        })(),
    ];
}

/** Catalogul de produse uzuale (toate familiile); prețul clientului doar la produsele ofertate lui (2.17.0). */
function portal_catalog(array $c, string $delivery): array
{
    [, $engine] = portal_engine();
    $known = portal_known($c);
    $ctx = portal_ctx($c, $engine, $delivery);
    $fs = $engine->s['flexSettings'] ?? null;
    $out = [];
    foreach ($engine->s['products'] as $p) {
        if (!$p['active'] || !portal_usual($p)) {
            continue;
        }
        $unit = $p['unit'];
        $line = portal_price_line($engine, $ctx, $p, $unit, $unit === 'kg' ? 1000.0 : 1000.0, null);
        // 2.17.0: prețul doar la produsele ofertate clientului; restul catalogului se vede și se cere ofertă.
        $offered = isset($known['offered']['p:' . $p['id']]) && !empty($line['ok']);
        $item = ['ref' => 'p:' . $p['id'], 'mine' => isset($known['refs']['p:' . $p['id']]), 'offered' => $offered]
            + array_intersect_key($offered ? $line : portal_hide_price($line), array_flip(['name', 'family', 'familyName', 'spec', 'unit', 'units', 'unitPrice', 'vat', 'packagingOptions', 'minimumText', 'quantity', 'drawing', 'request']));
        $item['volumeMl'] = $p['volumeMl'] ?? null;
        // 2.19.0: subcategoria (la flexibile: familia flexibilă), pentru al doilea rând de filtre.
        $item['sub'] = !empty($p['flex']['familyId']) ? 'f:' . $p['flex']['familyId'] : ($p['subcategoryId'] ?? null);
        if ($fs && flex_settings_for($engine->s, $p)) {
            $item['recipes'] = array_values(array_map(fn($r) => ['ref' => 'r:' . $p['id'] . ':' . $r['id'], 'name' => $r['name']],
                array_filter($fs['recipes'] ?? [], fn($r) => ($r['active'] ?? true) !== false && ($r['id'] !== ($p['flex']['recipeId'] ?? null)) && in_array('film', recipe_sections($r), true)
                    && (empty($r['families']) || in_array($p['flex']['familyId'], $r['families'], true)))));
        }
        $out[] = $item;
    }
    usort($out, fn($a, $b) => array_search($a['family'], array_keys(FAMILY_LABELS)) <=> array_search($b['family'], array_keys(FAMILY_LABELS))
        ?: ($a['volumeMl'] ?? 0) <=> ($b['volumeMl'] ?? 0) ?: strcmp($a['name'], $b['name']));
    $labels = family_labels($engine->s);
    $subs = [];
    foreach ($engine->s['subcategories'] ?? [] as $fam => $list) {
        foreach ($list as $x) {
            ($x['active'] ?? true) !== false && $subs[$fam][] = ['value' => $x['id'], 'label' => $x['name']];
        }
    }
    foreach ($fs['families'] ?? [] as $f) {
        ($f['active'] ?? true) !== false && $subs['film'][] = ['value' => 'f:' . $f['id'], 'label' => $f['name']];
    }
    return ['products' => $out, 'families' => array_map(fn($k, $v) => ['value' => $k, 'label' => $v], array_keys($labels), $labels), 'subs' => (object)$subs];
}

/** Calculatorul clientului: pozițiile listei lui, cu prețurile de acum. */
function portal_price(array $c, array $b): array
{
    [, $engine] = portal_engine();
    $known = portal_known($c);
    $items = $b['items'] ?? null;
    if (!is_array($items) || !array_is_list($items) || count($items) > 200) {
        fail('Lista poate avea cel mult 200 de poziții.');
    }
    $ctx = portal_ctx($c, $engine, (string)($b['delivery'] ?? 'exw'));
    $out = [];
    $total = 0.0;
    foreach ($items as $i) {
        $ref = (string)($i['ref'] ?? '');
        $key = (string)($i['key'] ?? $ref);
        try {
            $p = portal_product($engine, $known, $ref);
            $line = portal_price_line($engine, $ctx, $p, isset($i['unit']) ? (string)$i['unit'] : null, (float)($i['quantity'] ?? 0),
                in_array($i['packaging'] ?? null, ['bag', 'tray', 'mini'], true) ? $i['packaging'] : null, is_string($i['accessory'] ?? null) ? mb_substr($i['accessory'], 0, 100) : null);
            if (!isset($known['offered'][$ref])) {
                // 2.17.0: produs neofertat clientului — fără preț; poziția intră în cerere și o ofertează agentul.
                $line = portal_hide_price($line);
            }
            if (str_starts_with($ref, 'c:')) {
                // Reperul configurat al clientului: dimensiunile lui (pentru oferta făcută din cerere).
                $line['config'] = flex_clean_config($p['flex']);
            }
        } catch (ApiError $err) {
            $line = ['ok' => false, 'error' => $err->getMessage()];
        }
        $total += !empty($line['ok']) ? $line['total'] : 0;
        $out[] = ['key' => mb_substr($key, 0, 200), 'ref' => $ref] + $line;
    }
    return ['lines' => $out, 'total' => round($total, 2), 'vat' => $ctx['segment'] === 'retail' ? 'TVA inclus' : 'fără TVA', 'delivery' => $ctx['delivery']];
}

function portal_requests(string $clientId): array
{
    $out = [];
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'preq:%'") as $r) {
        $q = decode($r['value']);
        if (($q['clientId'] ?? '') === $clientId) {
            $out[] = $q;
        }
    }
    usort($out, fn($a, $b) => strcmp($b['createdAt'], $a['createdAt']));
    return $out;
}

/** 2.17.0: cererea din portal ofertată — legată de oferta emisă pentru același client. */
function portal_link_request(string $id, ?string $clientId, string $offerId, string $number, array $u): void
{
    $raw = setting(PORTAL_REQUEST . $id);
    if (!$raw) {
        return;
    }
    $q = decode($raw);
    if (($q['clientId'] ?? null) !== $clientId) {
        return;
    }
    set_setting(PORTAL_REQUEST . $id, jencode(array_replace($q, ['status' => 'offered', 'offerId' => $offerId, 'offerNumber' => $number,
        'handledAt' => now_iso(), 'handledBy' => $u['id']])));
}

/**
 * 2.17.0: cererile din portal pentru echipă (agenți și administrator): cele noi și cele ofertate în ultimele 30 de zile,
 * cu clientul, categoria lui și pozițiile cerute (precompletate la ofertare).
 */
function portal_staff_requests(): array
{
    $clients = [];
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'client:%'") as $r) {
        $c = decode($r['value']);
        $clients[$c['id']] = $c;
    }
    $since = gmdate('Y-m-d\TH:i:s', time() - 30 * 86400);
    $out = [];
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'preq:%'") as $r) {
        $q = decode($r['value']);
        $c = $clients[$q['clientId'] ?? ''] ?? null;
        if (!$c || (($q['status'] ?? 'new') !== 'new' && strcmp((string)($q['handledAt'] ?? $q['createdAt']), $since) < 0)) {
            continue;
        }
        $out[] = array_replace(array_intersect_key($q, array_flip(['id', 'number', 'createdAt', 'status', 'note', 'delivery', 'address', 'email', 'offerId', 'offerNumber', 'handledAt'])), [
            'client' => ['id' => $c['id'], 'name' => $c['name'], 'segment' => $c['segment'], 'city' => $c['city'] ?? ''],
            'lines' => array_map(fn($l) => array_intersect_key($l, array_flip(['ref', 'name', 'spec', 'familyName', 'unit', 'quantity', 'packagingLabel', 'request', 'ok'])), $q['lines'] ?? []),
        ]);
    }
    usort($out, fn($a, $b) => (($a['status'] === 'new') <=> ($b['status'] === 'new')) * -1 ?: strcmp($b['createdAt'], $a['createdAt']));
    return ['requests' => $out];
}

/** Cererea clientului: pozițiile cu prețurile de la momentul trimiterii; echipa o vede în fișa clientului. */
function portal_send_request(array $acc, array $c, array $b): array
{
    $key = (string)($b['requestKey'] ?? '');
    if (!preg_match('/^[a-f0-9-]{36}$/iD', $key)) {
        fail('Cerere invalidă. Reîncărcați pagina.');
    }
    foreach (portal_requests($c['id']) as $q) {
        if (($q['requestKey'] ?? '') === $key) {
            return ['request' => $q];
        }
    }
    if (empty($c['confirmedAt'])) {
        fail('Confirmați mai întâi datele firmei (sediul social și adresa de descărcare), din „Contul meu”.');
    }
    $note = trim((string)($b['note'] ?? ''));
    if (mb_strlen($note) > 2000) {
        fail('Mesajul poate avea cel mult 2.000 de caractere.');
    }
    $priced = portal_price($c, $b);
    $lines = array_values(array_filter($priced['lines'], fn($l) => !empty($l['name'])));
    if (!$lines) {
        fail('Adăugați cel puțin un produs în listă.');
    }
    $now = now_iso();
    $q = ['id' => uuid(), 'number' => 'CER-' . gmdate('Ymd') . '-' . strtoupper(bin2hex(random_bytes(3))), 'clientId' => $c['id'], 'createdAt' => $now, 'status' => 'new',
        'requestKey' => $key, 'note' => $note, 'delivery' => $priced['delivery'], 'vat' => $priced['vat'], 'total' => $priced['total'], 'email' => $acc['email'],
        'address' => $priced['delivery'] === 'truck' ? portal_profile($c)['deliveryText'] : '',
        'lines' => array_map(fn($l) => array_intersect_key($l, array_flip(['ref', 'name', 'spec', 'familyName', 'unit', 'quantity', 'packaging', 'packagingLabel', 'ok', 'request', 'unitPrice', 'total', 'minimumText', 'belowMinimum', 'kg', 'pieces', 'error', 'config'])), $lines)];
    set_setting(PORTAL_REQUEST . $q['id'], jencode($q));
    // Anunțăm biroul (dacă e-mailul este configurat); cererea rămâne oricum în fișa clientului.
    try {
        require_once __DIR__ . '/mail.php';
        $cfg = smtp_config();
        $to = $cfg['replyTo'] ?: $cfg['from'];
        if ($cfg['configured'] && $to) {
            $list = implode("\n", array_map(fn($l) => '• ' . $l['name'] . ' — ' . number_format((float)$l['quantity'], $l['unit'] === 'kg' ? 2 : 0, ',', '.') . ' ' . $l['unit']
                . (!empty($l['ok']) ? ' · ' . number_format((float)$l['unitPrice'], 4, ',', '.') . ' lei/' . $l['unit'] : (!empty($l['request']) ? ' · preț la cerere' : '')), $q['lines']));
            $text = 'Cerere nouă din portalul clienților: ' . $c['name'] . ' (' . $acc['email'] . ")\n\n" . $list . ($note !== '' ? "\n\nMesaj: " . $note : '')
                . "\n\nLivrare: " . PORTAL_DELIVERIES[$q['delivery']] . ($q['address'] !== '' ? ' · ' . $q['address'] : '') . "\nCererea este în platformă: Ofertare → Cereri de ofertă din portal (și Clienți → " . $c['name'] . ' → Cereri din portal).';
            $h = fn($s) => htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
            portal_send_mail($to, 'Cerere din portal · ' . $c['name'] . ' · ' . $q['number'], $text, '<pre style="font:14px Arial">' . $h($text) . '</pre>');
        }
    } catch (Throwable) {
    }
    return ['request' => $q];
}

/** Datele firmei, așa cum le vede și le confirmă clientul (fără observațiile interne sau categoria). */
function portal_profile(array $c): array
{
    $retail = $c['segment'] === 'retail';
    $legacy = ['street' => $c['address'] ?? '', 'city' => $c['city'] ?? '', 'county' => $c['county'] ?? '', 'postalCode' => ''];
    $co = $c['company'] ?? null;
    return [
        'name' => $c['name'], 'cui' => $c['cui'] ?? '', 'regCom' => $co['regCom'] ?? '', 'vatPayer' => $co['vatPayer'] ?? null, 'verified' => (bool)$co, 'retail' => $retail,
        'registry' => $co ? ['hq' => array_intersect_key($co['hq'], array_flip(['street', 'city', 'county', 'postalCode'])), 'checkedAt' => $co['checkedAt']] : null,
        'hq' => $retail ? null : ($c['hq'] ?? null),
        'deliverySame' => !$retail && !empty($c['deliverySame']) && !empty($c['hq']),
        'delivery' => $c['delivery'] ?? (($c['deliverySame'] ?? false) ? null : $legacy),
        'deliveryText' => address_text(!empty($c['deliverySame']) && !empty($c['hq']) ? $c['hq'] : ($c['delivery'] ?? $legacy)),
        'hqText' => address_text($c['hq'] ?? null),
        'deliveryNotes' => $c['deliveryNotes'] ?? '', 'contactName' => $c['contactName'] ?? '', 'phone' => $c['phone'] ?? '',
        'confirmedAt' => $c['confirmedAt'] ?? null,
        // 2.24.0: termenul de plată agreat (evidențiat în portal) și punctele de lucru.
        'paymentDays' => $c['paymentDays'] ?? null, 'paymentNote' => $c['paymentNote'] ?? '', 'workPoints' => $c['workPoints'] ?? [],
    ];
}

/** Județele pentru adrese (Bucureștiul se tarifează ca Ilfov, dacă nu are tarif propriu). */
function portal_counties(): array
{
    $list = company_counties();
    $out = [];
    foreach ($list as $id => $name) {
        $out[] = ['id' => $id, 'name' => $id === 'ilfov' && !isset($list['bucuresti']) ? 'Ilfov / București' : $name];
    }
    usort($out, fn($a, $b) => strcmp(fold_text($a['name']), fold_text($b['name'])));
    return $out;
}

/** Clientul confirmă (sau actualizează) sediul social, adresa de descărcare și persoana de contact. */
function portal_save_profile(array $acc, array $b): array
{
    $retail = false;
    $hq = null;
    $clean = function (array $c) use ($b, &$retail, &$hq) {
        $retail = $c['segment'] === 'retail';
        $hq = $retail ? null : address_in($b['hq'] ?? null, 'sediul social', true, true);
        $same = !$retail && ($b['deliverySame'] ?? false) === true;
        $delivery = $same ? null : address_in($b['delivery'] ?? null, $retail ? 'adresa de livrare' : 'adresa de descărcare', true, true);
        $contact = mb_substr(clean_field('person', $b['contactName'] ?? '', 'Persoana de contact'), 0, 250);
        $phone = mb_substr(clean_field('phone', $b['phone'] ?? '', 'Telefon'), 0, 60);
        $notes = mb_substr(clean_field('text', $b['deliveryNotes'] ?? '', 'Indicații'), 0, 500);
        if ($contact === '') {
            fail('Completați persoana de contact.');
        }
        if ($phone === '') {
            fail('Completați un număr de telefon valid.');
        }
        return ['hq' => $hq, 'deliverySame' => $same, 'delivery' => $delivery, 'contactName' => $contact, 'phone' => $phone, 'deliveryNotes' => $notes];
    };
    throttle('pprofile:' . $acc['clientId'], 30);
    return atomic(function () use ($acc, $clean) {
        $c = client_get($acc['clientId']);
        if (!$c) {
            fail('Contul nu mai este disponibil.', 401);
        }
        $next = $clean($c);
        $prev = array_intersect_key($c, array_flip(['hq', 'deliverySame', 'delivery', 'contactName', 'phone', 'deliveryNotes', 'county', 'city', 'address', 'confirmedAt', 'confirmedBy']));
        $c['addressHistory'] = array_slice(array_merge([$prev + ['changedAt' => now_iso()]], $c['addressHistory'] ?? []), 0, 20);
        $first = empty($c['confirmedAt']);
        $c = array_replace($c, $next, ['confirmedAt' => now_iso(), 'confirmedBy' => $acc['email'], 'updatedAt' => now_iso()]);
        client_apply_delivery($c);
        client_put($c);
        // Anunțăm biroul (dacă e-mailul este configurat); datele sunt oricum în fișa clientului.
        try {
            require_once __DIR__ . '/mail.php';
            $cfg = smtp_config();
            $to = $cfg['replyTo'] ?: $cfg['from'];
            if ($cfg['configured'] && $to) {
                $p = portal_profile($c);
                $text = ($first ? 'Clientul și-a confirmat datele în portal: ' : 'Clientul și-a actualizat datele în portal: ') . $c['name'] . ' (' . $acc['email'] . ")\n\n"
                    . ($p['hqText'] !== '' ? 'Sediul social: ' . $p['hqText'] . "\n" : '') . 'Adresa de descărcare: ' . ($p['deliverySame'] ? 'aceeași cu sediul social' : $p['deliveryText'])
                    . ($p['deliveryNotes'] !== '' ? "\nIndicații: " . $p['deliveryNotes'] : '') . "\nContact: " . $p['contactName'] . ' · ' . $p['phone'];
                $h = fn($s) => htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
                portal_send_mail($to, ($first ? 'Date confirmate' : 'Date actualizate') . ' în portal · ' . $c['name'], $text, '<pre style="font:14px Arial">' . $h($text) . '</pre>');
            }
        } catch (Throwable) {
        }
        return ['profile' => portal_profile($c)];
    });
}

/** Toate rutele /api/portal/... (înainte de autentificarea echipei). */
function portal_handle(string $path, string $method, array $b): mixed
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    if ($path === 'portal/login' && $method === 'POST') {
        $email = portal_email_norm((string)($b['email'] ?? ''));
        $password = (string)($b['password'] ?? '');
        throttle('pip:' . $ip, 60);
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) > 1024) {
            fail('Adresa de e-mail sau parola nu sunt corecte.', 401);
        }
        throttle('plogin:' . $email, 8);
        $a = portal_by_email($email);
        // Fără cont, verificarea rulează oricum (același timp de răspuns): nu dezvăluim ce adrese au cont.
        $ok = secure_password_verify($password, $a['password'] ?? 'sha384:$2y$12$s/xbvORVDEjLaK0w0aExoO/gZvzRF/kl35beqxaWt7GwrDvDIaNZ.');
        $c = $ok && $a && $a['status'] === 'active' ? client_get($a['clientId']) : null;
        if (!$c || ($c['active'] ?? true) === false) {
            fail('Adresa de e-mail sau parola nu sunt corecte.', 401);
        }
        sql('DELETE FROM attempts WHERE `key`=?', 'plogin:' . $email);
        $a['lastLoginAt'] = now_iso();
        portal_put($a);
        portal_session_create($a['clientId']);
        return ['ok' => true];
    }
    if ($path === 'portal/logout' && $method === 'POST') {
        $token = $_COOKIE[PORTAL_COOKIE] ?? '';
        if (preg_match('/^[a-f0-9]{64}$/D', $token)) {
            sql('DELETE FROM settings WHERE `key`=?', PORTAL_SESSION . hash('sha256', $token));
        }
        portal_cookie('', 1);
        return ['ok' => true];
    }
    if ($path === 'portal/token' && $method === 'POST') {
        throttle('ptoken:' . $ip, 30);
        $a = portal_by_token((string)($b['token'] ?? ''));
        $c = $a ? client_get($a['clientId']) : null;
        if (!$c) {
            fail('Linkul nu mai este valabil. Cereți-ne o invitație nouă sau folosiți „Am uitat parola”.', 410);
        }
        return ['kind' => $a['token']['kind'], 'email' => $a['email'], 'company' => $c['name']];
    }
    if ($path === 'portal/activate' && $method === 'POST') {
        throttle('ptoken:' . $ip, 30);
        $password = (string)($b['password'] ?? '');
        portal_password_ok($password);
        return atomic(function () use ($b, $password) {
            $a = portal_by_token((string)($b['token'] ?? ''));
            $c = $a ? client_get($a['clientId']) : null;
            if (!$c || ($c['active'] ?? true) === false) {
                fail('Linkul nu mai este valabil. Cereți-ne o invitație nouă sau folosiți „Am uitat parola”.', 410);
            }
            $first = $a['status'] !== 'active';
            $a = array_replace($a, ['password' => secure_password_hash($password), 'status' => 'active', 'token' => null, 'lastLoginAt' => now_iso()]);
            if ($first) {
                $a['activatedAt'] = now_iso();
            }
            portal_end_sessions($a['clientId']);
            portal_put($a);
            portal_session_create($a['clientId']);
            return ['ok' => true];
        });
    }
    if ($path === 'portal/forgot' && $method === 'POST') {
        // Același răspuns indiferent dacă adresa există (nu dezvăluim cine are cont).
        throttle('pforgot:' . $ip, 10);
        $email = portal_email_norm((string)($b['email'] ?? ''));
        if (filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throttle('pforgot:' . $email, 3);
            $a = portal_by_email($email);
            $c = $a && in_array($a['status'], ['active', 'invited'], true) ? client_get($a['clientId']) : null;
            if ($c && ($c['active'] ?? true) !== false) {
                // Cont încă neactivat: primește din nou linkul de activare.
                $active = $a['status'] === 'active';
                $token = portal_issue_token($a, $active ? 'reset' : 'activate', $active ? PORTAL_RESET_HOURS : PORTAL_INVITE_HOURS);
                portal_put($a);
                [$text, $html] = portal_mail_body($active ? 'Resetarea parolei' : 'Activarea contului', ['Bună ziua,', $active
                    ? 'Am primit o cerere de schimbare a parolei pentru contul ' . $email . ' din portalul clienților ELECTRIC.'
                    : 'Contul ' . $email . ' din portalul clienților ELECTRIC nu este încă activat. Alegeți o parolă pentru a-l activa.'],
                    $active ? 'Alege o parolă nouă' : 'Activează contul', portal_url(($active ? 'resetare=' : 'activare=') . $token),
                    $active ? 'Linkul este valabil 2 ore. Dacă nu ați cerut schimbarea parolei, ignorați mesajul: parola actuală rămâne valabilă.'
                        : 'Linkul este valabil 7 zile.');
                try {
                    portal_send_mail($email, 'Resetarea parolei · portalul clienților ELECTRIC', $text, $html);
                } catch (Throwable) {
                }
            }
        }
        return ['ok' => true];
    }

    if ($path === 'portal/session' && $method === 'GET') {
        // Verificare fără eroare: pagina de autentificare apare direct, fără răspunsuri 401 în consolă.
        try {
            portal_current();
            return ['in' => true];
        } catch (ApiError) {
            return ['in' => false];
        }
    }

    $me = portal_current();
    $acc = $me['account'];
    $c = $me['client'];
    if ($path === 'portal/me' && $method === 'GET') {
        return portal_overview($acc, $c);
    }
    if ($path === 'portal/catalog' && $method === 'POST') {
        return portal_catalog($c, (string)($b['delivery'] ?? 'exw'));
    }
    if ($path === 'portal/price' && $method === 'POST') {
        return portal_price($c, $b);
    }
    if ($path === 'portal/request' && $method === 'POST') {
        return atomic(fn() => portal_send_request($acc, $c, $b));
    }
    if ($path === 'portal/profile' && $method === 'POST') {
        return portal_save_profile($acc, $b);
    }
    if ($path === 'portal/password' && $method === 'POST') {
        throttle('ppass:' . $c['id'], 8);
        if (!secure_password_verify((string)($b['current'] ?? ''), $acc['password'] ?? '')) {
            fail('Parola actuală nu este corectă.');
        }
        $next = (string)($b['next'] ?? '');
        portal_password_ok($next);
        $acc['password'] = secure_password_hash($next);
        portal_put($acc);
        portal_end_sessions($c['id']);
        portal_session_create($c['id']);
        return ['ok' => true];
    }
    // 2.24.0: documentele firmei (contracte, acte adiționale, CUI, alte documente), semnarea și punctele de lucru.
    if (str_starts_with($path, 'portal/docs') || $path === 'portal/workpoints') {
        require_once __DIR__ . '/client_docs.php';
        return cdoc_portal_handle($path, $method, $b, $acc, $c);
    }
    // 2.20.0: documentația produselor ofertate (PPWR, fișe de prezentare, documente generale) și descărcările ei, în jurnal.
    if (($path === 'portal/ppwr' || str_starts_with($path, 'portal/ppwr/')) && $method === 'GET') {
        require_once __DIR__ . '/ppwr.php';
        return ppwr_portal_handle($path, $acc, $c);
    }
    if (preg_match('~^portal/offer/([A-Za-z0-9-]{1,100})/pdf$~', $path, $m) && $method === 'GET') {
        foreach (portal_offer_rows($c) as $r) {
            if ($r['id'] === $m[1]) {
                require_once __DIR__ . '/pdf.php';
                // Numele fișierului din portal: fără categoria internă (clientul vede doar oferta lui).
                download_bytes(offer_pdf($r['snapshot']), 'application/pdf', 'ELECTRIC_Oferta_' . $r['snapshot']['number'] . '_' . offer_local_date($r['snapshot'], 'Y-m-d') . '.pdf',
                    ($_GET['download'] ?? '') !== '1');
            }
        }
        fail('Oferta nu există.', 404);
    }
    fail('Operațiune inexistentă.', 404);
}

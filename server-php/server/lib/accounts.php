<?php
declare(strict_types=1);
/**
 * 2.21.0 · Conturi și acces (doar administratorul): toate conturile platformei într-un singur loc.
 *  - colegii: rolul (administrator / agent), dacă pot oferta și negocia sub politică, accesul la Achiziții și la
 *    Documentație (și conturile limitate la un singur modul), starea, ultima intrare, ofertele emise;
 *  - clienții cu cont în portalul clienților (activ, invitat, oprit), ultima vizită, și clienții fără cont;
 *  - furnizorii cu cont în portalul furnizorilor, ultima intrare, și furnizorii fără cont.
 * Datele rămân unde erau (users, settings); ultima intrare a colegilor se notează în settings (ulogin:<id>).
 * Fără tabele noi. Drepturile se schimbă prin rutele existente (users/*, portal-admin/*, ach/suser/*) și două rute
 * noi: rolul colegului (accounts/role) și oprirea / repornirea accesului unui furnizor (ach/suser/access).
 */

const USER_LOGIN = 'ulogin:';

/** Ultima intrare a colegului (la autentificare). */
function user_login_mark(string $id): void
{
    set_setting(USER_LOGIN . $id, now_iso());
}

function accounts_overview(array $u): array
{
    admin($u);
    require_once __DIR__ . '/ach_api.php';
    $now = (int)(microtime(true) * 1000);

    // ——— Colegii ———
    $logins = [];
    foreach (rows("SELECT `key`,`value` FROM settings WHERE `key` LIKE 'ulogin:%'") as $r) {
        $logins[substr($r['key'], strlen(USER_LOGIN))] = $r['value'];
    }
    $online = [];
    foreach (rows('SELECT user_id, COUNT(*) AS n FROM sessions WHERE expires_at>? GROUP BY user_id', $now) as $r) {
        $online[$r['user_id']] = (int)$r['n'];
    }
    $offers = [];
    foreach (rows('SELECT created_by, COUNT(*) AS n, MAX(created_at) AS last FROM offers GROUP BY created_by') as $r) {
        $offers[$r['created_by']] = ['n' => (int)$r['n'], 'last' => $r['last']];
    }
    $neg = negotiators();
    $ach = ach_roles();
    $docs = ppwr_roles();
    $colleagues = [];
    foreach (rows('SELECT id,username,name,role,active,created_at FROM users ORDER BY name') as $x) {
        $admin = $x['role'] === 'admin';
        $a = $ach[$x['id']] ?? [];
        $d = $docs[$x['id']] ?? [];
        $achOnly = !$admin && ($a['only'] ?? false) === true;
        $docsOnly = !$admin && ($d['only'] ?? false) === true;
        $colleagues[] = [
            'id' => $x['id'], 'username' => $x['username'], 'name' => $x['name'], 'role' => $admin ? 'admin' : 'agent',
            'active' => (bool)$x['active'], 'createdAt' => $x['created_at'], 'lastLoginAt' => $logins[$x['id']] ?? null,
            'online' => ($online[$x['id']] ?? 0) > 0 && (bool)$x['active'],
            'offers' => $offers[$x['id']]['n'] ?? 0, 'lastOfferAt' => $offers[$x['id']]['last'] ?? null,
            // Ofertează orice coleg activ care nu este limitat la Achiziții sau la Documentație.
            'canOffer' => !$achOnly && !$docsOnly,
            'negotiator' => $admin || in_array($x['id'], $neg, true),
            'procurement' => $admin ? 'admin' : (isset(ACH_ROLES[$a['role'] ?? '']) ? $a['role'] : null),
            'procurementOnly' => $achOnly,
            'docs' => $admin ? 'admin' : (isset(PPWR_ROLES[$d['role'] ?? '']) ? $d['role'] : null),
            'docsOnly' => $docsOnly,
        ];
    }

    // ——— Clienții (portalul clienților) ———
    $portal = [];
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'portal:%'") as $r) {
        $a = decode($r['value']);
        if (is_array($a) && isset($a['clientId'])) {
            $portal[$a['clientId']] = $a;
        }
    }
    $psess = [];
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'psess:%'") as $r) {
        $s = decode($r['value']);
        if (($s['expires'] ?? 0) > $now && isset($s['clientId'])) {
            $psess[$s['clientId']] = true;
        }
    }
    $requests = [];
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'preq:%'") as $r) {
        $q = decode($r['value']);
        if (($q['status'] ?? '') === 'new' && isset($q['clientId'])) {
            $requests[$q['clientId']] = ($requests[$q['clientId']] ?? 0) + 1;
        }
    }
    $clients = [];
    $clientsWithout = [];
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'client:%'") as $r) {
        $c = decode($r['value']);
        if (!is_array($c) || !isset($c['id'])) {
            continue;
        }
        $base = ['clientId' => $c['id'], 'client' => $c['name'] ?? '—', 'city' => $c['city'] ?? '', 'contactName' => $c['contactName'] ?? '',
            'clientActive' => ($c['active'] ?? true) !== false];
        $a = $portal[$c['id']] ?? null;
        if ($a) {
            $clients[] = $base + portal_status($a) + ['online' => isset($psess[$c['id']]) && $a['status'] !== 'disabled', 'requests' => $requests[$c['id']] ?? 0];
            continue;
        }
        $email = trim((string)($c['email'] ?? ''));
        $missing = [];
        if (!$base['clientActive']) {
            $missing[] = 'client inactiv';
        }
        if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $missing[] = 'e-mailul clientului';
        }
        if (empty($c['company']) && ($c['segment'] ?? '') !== 'retail') {
            $missing[] = 'verificarea CUI la ANAF';
        }
        $clientsWithout[] = $base + ['email' => $email, 'missing' => $missing];
    }
    $byName = fn($k) => fn($x, $y) => strcmp(fold_text((string)$x[$k]), fold_text((string)$y[$k]));
    usort($clients, $byName('client'));
    usort($clientsWithout, $byName('client'));

    // ——— Furnizorii (portalul furnizorilor) ———
    $sups = ach_all('sup');
    $ssess = [];
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'ach:ssess:%'") as $r) {
        $s = decode($r['value']);
        if (($s['expires'] ?? 0) > $now && isset($s['userId'])) {
            $ssess[$s['userId']] = true;
        }
    }
    $suppliers = [];
    $withAccount = [];
    foreach (ach_all('suser') as $a) {
        $s = $sups[$a['supplierId']] ?? null;
        $withAccount[$a['supplierId']] = true;
        $suppliers[] = ach_suser_public($a) + ['supplierId' => $a['supplierId'], 'supplier' => $s['name'] ?? '—', 'supplierActive' => (bool)($s['active'] ?? false),
            'online' => isset($ssess[$a['id']]) && $a['active']];
    }
    $suppliersWithout = [];
    foreach ($sups as $s) {
        if (($s['active'] ?? false) && !isset($withAccount[$s['id']])) {
            $suppliersWithout[] = ['supplierId' => $s['id'], 'supplier' => $s['name'], 'email' => $s['email'] ?? ''];
        }
    }
    usort($suppliers, $byName('supplier'));
    usort($suppliersWithout, $byName('supplier'));

    return [
        'colleagues' => $colleagues, 'clients' => $clients, 'clientsWithout' => $clientsWithout,
        'suppliers' => $suppliers, 'suppliersWithout' => $suppliersWithout,
        // Aceleași date ca la Echipă & acces, pentru dialogurile de acces (Achiziții, Documentație).
        'team' => ['negotiators' => $neg, 'procurement' => $ach, 'procurementRoles' => ACH_ROLES, 'docs' => $docs, 'docsRoles' => PPWR_ROLES],
        'me' => $u['id'],
    ];
}

/** Rolul colegului: administrator sau agent. Propriul rol nu se schimbă (rămâne mereu un administrator). */
function accounts_set_role(array $u, array $b): array
{
    admin($u);
    $id = (string)($b['id'] ?? '');
    $t = first('SELECT id,name,role FROM users WHERE id=?', $id) ?? fail('Cont inexistent.', 404);
    $role = (string)($b['role'] ?? '');
    if (!in_array($role, ['admin', 'agent'], true)) {
        fail('Rol necunoscut.');
    }
    if ($id === $u['id']) {
        fail('Nu îți poți schimba propriul rol.');
    }
    if ($t['role'] !== $role) {
        sql('UPDATE users SET role=? WHERE id=?', $role, $id);
        // Noul rol se aplică imediat: colegul se autentifică din nou.
        sql('DELETE FROM sessions WHERE user_id=?', $id);
        audit($u, 'Rol schimbat', $t['name'] . ' → ' . ($role === 'admin' ? 'Administrator' : 'Agent'));
    }
    return ['ok' => true];
}

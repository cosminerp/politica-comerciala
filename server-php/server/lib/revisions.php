<?php
declare(strict_types=1);
/**
 * 2.18.0 · Reviziile politicii comerciale:
 * - administratorul activează orice revizie (de pe ea se ofertează), inclusiv o ciornă anterioară sau o revizie din arhivă;
 * - la activare, clienții ofertați primesc automat revizia ofertei: aceleași produse, cantități, ambalări și închideri,
 *   la prețurile reviziei activate (documente noi, cele vechi rămân în istoric), trimise și pe e-mail, cu PDF-ul;
 * - administratorul șterge o revizie: ofertele făcute pe ea dispar (copia rămâne în date), clientul revine la oferta
 *   anterioară. O revizie cu comenzi confirmate nu se șterge.
 */

const REOFFER_QUEUE = 'reoffer-mail-queue';

/** Revizia cu starea ei, fără instantaneul complet (rapid). */
function revision_row(string $id): array
{
    $e = first('SELECT id,name,status,revision,parent_id,created_at,updated_at FROM editions WHERE id=?', $id);
    if (!$e) {
        fail('Revizia nu mai există. Reîncarcă pagina.', 404);
    }
    return $e;
}

/** Ultima ofertă din dosarul fiecărui client activ, emisă pe altă revizie decât $editionId. */
function reoffer_candidates(string $editionId): array
{
    $out = [];
    foreach (rows("SELECT `value` FROM settings WHERE `key` LIKE 'client:%'") as $r) {
        $c = decode($r['value']);
        if (!is_array($c) || ($c['active'] ?? true) === false) {
            continue;
        }
        $last = client_latest_offer($c);
        if (!$last) {
            continue;
        }
        $ed = first('SELECT edition_id FROM offers WHERE id=?', $last['id']);
        if (!$ed || $ed['edition_id'] === $editionId) {
            continue;
        }
        $out[] = ['client' => $c, 'offer' => $last];
    }
    usort($out, fn($a, $b) => strcmp(fold_text($a['client']['name']), fold_text($b['client']['name'])));
    return $out;
}

/** Adresa la care pleacă oferta automată: e-mailul din fișă, altfel contul clientului din portal. */
function reoffer_email(array $c): string
{
    $mail = trim((string)($c['email'] ?? ''));
    if (!filter_var($mail, FILTER_VALIDATE_EMAIL)) {
        $acc = setting('portal:' . $c['id']);
        $mail = $acc ? trim((string)(decode($acc)['email'] ?? '')) : '';
    }
    return filter_var($mail, FILTER_VALIDATE_EMAIL) ? $mail : '';
}

/** Ce se întâmplă la activare: revizia, verificarea ciornei și clienții care primesc automat oferta nouă. */
function activation_preview(array $u, string $id): array
{
    admin($u);
    $e = revision_row($id);
    $out = ['id' => $e['id'], 'name' => $e['name'], 'status' => $e['status'], 'active' => $e['id'] === setting('active_edition')];
    if ($e['status'] === 'draft') {
        $out['readiness'] = publication_readiness(get_edition($id)['state']);
    }
    require_once __DIR__ . '/mail.php';
    $list = reoffer_candidates($id);
    $out['smtp'] = smtp_config()['configured'];
    $out['clients'] = array_map(fn($x) => ['id' => $x['client']['id'], 'name' => $x['client']['name'], 'offer' => $x['offer']['number'],
        'email' => reoffer_email($x['client']), 'lines' => count($x['offer']['snapshot']['lines'] ?? [])], $list);
    $out['pendingMails'] = count(reoffer_queue_pending());
    return $out;
}

/**
 * Activează revizia $b['id'] pentru ofertare. Ciorna trece prin aceeași verificare ca la „Activează ediția”.
 * Apoi (implicit) reofertează automat clienții și pune ofertele în coada de e-mail.
 */
function edition_activate(array $u, array $b): array
{
    admin($u);
    if (($b['confirm'] ?? false) !== true) {
        fail('Confirmă activarea reviziei.');
    }
    $id = (string)($b['id'] ?? '');
    atomic(function () use ($u, $id) {
        $e = get_edition($id);
        if ($e['status'] === 'draft') {
            validate_state($e['state']);
            $ready = publication_readiness($e['state']);
            if (!$ready['ready']) {
                fail(publication_block_reason($ready));
            }
            $state = decode($e['stateRaw'], false);
            mark_all_reviewed($state);
            sql('UPDATE editions SET state=?,status=?,updated_at=? WHERE id=?', jencode($state), 'published', now_iso(), $id);
        }
        set_setting('active_edition', $id);
        audit($u, 'Revizie activată pentru ofertare', $e['name']);
    });
    return ['ok' => true, 'id' => $id] + edition_after_activation($u, $id, $b);
}

/** După activare (din „Activează ediția” sau din Versiuni & istoric): reofertarea automată, dacă e cerută. */
function edition_after_activation(array $u, string $id, array $b): array
{
    if (($b['reoffer'] ?? true) === false) {
        return ['reoffer' => null];
    }
    @set_time_limit(300);
    return ['reoffer' => auto_reoffer($u, $id, ($b['mail'] ?? true) !== false)];
}

/** Poziția din oferta veche, ca cerere de ofertă (aceleași câmpuri ca la reofertarea din interfață). */
function reoffer_item(array $l): ?array
{
    $kind = $l['kind'] ?? 'catalog';
    $it = ['id' => (string)$l['id'], 'quantity' => (float)$l['quantity'], 'unit' => $l['unit']];
    if ($kind === 'recipe') {
        if (empty($l['productId']) || empty($l['recipeId'])) {
            return null;
        }
        return $it + ['productId' => $l['productId'], 'recipeId' => $l['recipeId']];
    }
    if ($kind === 'config') {
        if (empty($l['flex']['config'])) {
            return null;
        }
        return $it + ['config' => $l['flex']['config'], 'name' => (string)$l['name'], 'clientProductId' => $l['clientProductId'] ?? null];
    }
    if (in_array($l['packaging'] ?? null, ['bag', 'tray', 'mini'], true)) {
        $it['packaging'] = $l['packaging'];
    }
    if (!empty($l['accessory'])) {
        $it['accessory'] = (string)$l['accessory'];
    }
    return $it;
}

/** Cererea pentru revizia automată a ofertei $last (ultima din dosarul clientului $c), pe revizia $editionId. */
function reoffer_request(array $c, array $last, string $editionId): array
{
    $s = $last['snapshot'];
    $days = (int)round((strtotime((string)($s['validUntil'] ?? '')) - strtotime(substr((string)($s['date'] ?? ''), 0, 10))) / 86400);
    $days = $days >= 7 && $days <= 366 ? $days : 30;
    $items = [];
    $notes = [];
    foreach ($s['lines'] ?? [] as $l) {
        $it = reoffer_item($l);
        if ($it === null) {
            $notes[] = $l['name'] . ': poziția nu se poate prelua automat';
            continue;
        }
        if (!empty($l['negotiated'])) {
            $it['negotiatedFrom'] = $s['number'];
        }
        $items[] = $it;
    }
    $q = ['county' => $c['county'] ?: $s['county'], 'segment' => $c['segment'], 'delivery' => $s['delivery'], 'offerKind' => 'custom', 'historicalEdition' => false,
        'editionId' => $editionId, 'title' => preg_replace('/(\s·\s(revizie|revizia \d+))+$/iu', '', (string)$s['title']) ?: 'Ofertă ' . $c['name'],
        'customer' => $c['name'], 'customerContact' => (string)($s['customerContact'] ?? ''), 'deliveryCity' => (string)($s['deliveryCity'] ?? ''),
        'deliveryAddress' => (string)($s['deliveryAddress'] ?? ''), 'paymentTerms' => (string)($s['paymentTerms'] ?? ''), 'deliveryTime' => (string)($s['deliveryTime'] ?? ''),
        'orderConditions' => (string)($s['orderConditions'] ?? ''), 'validUntil' => gmdate('Y-m-d', time() + $days * 86400), 'notes' => (string)($s['notes'] ?? ''),
        'requestKey' => uuid(), 'clientId' => $c['id'], 'parentId' => $last['id'], 'items' => $items];
    return [$q, $notes];
}

/**
 * Pozițiile care se pot oferta pe revizia nouă. Un produs dezactivat sau fără preț nu oprește oferta: rămâne pe dinafară,
 * cu motivul în raport. Prețul negociat continuă cu aceeași regulă ca la o nouă negociere: lista de acum − reducerea de atunci.
 */
function reoffer_checked_items(array $u, array $q, array &$notes): array
{
    [$e, $engine] = edition_engine($q['editionId']);
    $ok = [];
    foreach ($q['items'] as $it) {
        $from = $it['negotiatedFrom'] ?? null;
        unset($it['negotiatedFrom']);
        $one = array_replace($q, ['items' => [$it]]);
        try {
            quote_snapshot($engine, checked('quoteSchema', $one), $e['name'], 'VERIFICARE', now_iso(), true, $u);
        } catch (ApiError $err) {
            $notes[] = ($it['name'] ?? (($p = $engine->product($it['productId'] ?? $it['id'])) ? $p['name'] : $it['id'])) . ': ' . $err->getMessage();
            continue;
        }
        if ($from !== null && can_negotiate($u)) {
            try {
                $chk = negotiation_check($u, checked('quoteSchema', $one), $it['id']);
                if (!empty($chk['floor']) && $chk['floor']['floor'] < $chk['listPrice'] - 1e-9) {
                    $it['negotiated'] = ['price' => $chk['floor']['floor'], 'reason' => 'Reofertare automată: aceeași reducere ca în ' . $from];
                }
            } catch (ApiError) {
                // fără preț negociat: rămâne prețul de listă al reviziei
            }
        }
        $ok[] = $it;
    }
    return $ok;
}

/** Reofertarea automată: o revizie de ofertă pentru fiecare client, pe revizia activată; e-mailurile intră în coadă. */
function auto_reoffer(array $u, string $editionId, bool $mail): array
{
    require_once __DIR__ . '/mail.php';
    $smtp = smtp_config()['configured'];
    $issued = [];
    $skipped = [];
    $queue = reoffer_queue();
    foreach (reoffer_candidates($editionId) as $x) {
        $c = $x['client'];
        try {
            [$q, $notes] = reoffer_request($c, $x['offer'], $editionId);
            $q['items'] = reoffer_checked_items($u, $q, $notes);
            if (!$q['items']) {
                $skipped[] = ['client' => $c['name'], 'reason' => 'niciun produs din oferta ' . $x['offer']['number'] . ' nu se mai poate oferta' . ($notes ? ' (' . implode('; ', array_slice($notes, 0, 3)) . ')' : '')];
                continue;
            }
            $r = atomic(fn() => issue_price_list(checked('quoteSchema', $q), $u));
            $row = first('SELECT number FROM offers WHERE id=?', $r['id']);
            $to = reoffer_email($c);
            $status = !$mail ? 'off' : (!$smtp ? 'nosmtp' : ($to === '' ? 'noemail' : 'queued'));
            if ($status === 'queued') {
                $queue[] = ['offerId' => $r['id'], 'number' => $row['number'], 'clientId' => $c['id'], 'client' => $c['name'], 'to' => $to,
                    'previous' => $x['offer']['number'], 'requestKey' => uuid(), 'status' => 'pending', 'createdAt' => now_iso(), 'by' => $u['id']];
            }
            $issued[] = ['client' => $c['name'], 'number' => $row['number'], 'offerId' => $r['id'], 'previous' => $x['offer']['number'], 'email' => $to,
                'mail' => $status, 'notes' => $notes];
            audit($u, 'Reofertare automată', $row['number'] . ' · ' . $c['name'] . ' · din ' . $x['offer']['number']);
        } catch (ApiError $err) {
            $skipped[] = ['client' => $c['name'], 'reason' => $err->getMessage()];
        }
    }
    reoffer_queue_save($queue);
    return ['issued' => $issued, 'skipped' => $skipped, 'smtp' => $smtp, 'mail' => $mail, 'pendingMails' => count(reoffer_queue_pending())];
}

function reoffer_queue(): array
{
    $raw = setting(REOFFER_QUEUE);
    $q = $raw ? decode($raw) : [];
    return is_array($q) ? array_values($q) : [];
}

function reoffer_queue_save(array $q): void
{
    // Se păstrează ultimele 500 de trimiteri (cele în așteptare nu se pierd).
    $pending = array_values(array_filter($q, fn($x) => $x['status'] === 'pending'));
    $done = array_values(array_filter($q, fn($x) => $x['status'] !== 'pending'));
    set_setting(REOFFER_QUEUE, jencode(array_merge(array_slice($done, -max(0, 500 - count($pending))), $pending)));
}

function reoffer_queue_pending(): array
{
    return array_values(array_filter(reoffer_queue(), fn($x) => $x['status'] === 'pending'));
}

/** Mesajul ofertei automate (același stil ca trimiterea din fereastra ofertei). */
function reoffer_mail_body(array $o, string $previous): array
{
    $place = $o['delivery'] === 'exw' ? 'Ridicare de la fabrica ELECTRIC SRL din Focșani. Transportul nu este inclus.'
        : 'Transportul este inclus până la ' . delivery_place($o) . '.';
    $date = (new DateTimeImmutable($o['date']))->setTimezone(new DateTimeZone('Europe/Bucharest'))->format('d.m.Y');
    return ['subject' => 'ELECTRIC SRL · ' . $o['title'] . ' · ' . $o['number'],
        'message' => "Bună ziua,\n\nVă transmitem atașat lista de prețuri actualizată" . ($o['customer'] ? ' pentru ' . $o['customer'] : '') . ', cu aceleași produse ca în oferta '
            . $previous . ', la prețurile în vigoare din ' . $date . ".\n\n" . $place . "\n\nIstoricul ofertelor și al prețurilor îl găsiți și în portalul clienților ELECTRIC. "
            . "Pentru detalii sau ajustarea selecției de produse, ne puteți răspunde la acest mesaj.\n\nCu stimă,\nEchipa ELECTRIC SRL"];
}

/** Trimite următorul e-mail din coadă (unul pe cerere, ca pagina să arate progresul și să nu depășească timpul serverului). */
function reoffer_mail_next(array $u): array
{
    admin($u);
    require_once __DIR__ . '/mail.php';
    require_once __DIR__ . '/pdf.php';
    $queue = reoffer_queue();
    $i = null;
    foreach ($queue as $k => $x) {
        if ($x['status'] === 'pending') {
            $i = $k;
            break;
        }
    }
    if ($i === null) {
        return ['done' => true, 'remaining' => 0];
    }
    $item = $queue[$i];
    $row = first('SELECT id,snapshot FROM offers WHERE id=?', $item['offerId']);
    if (!$row) {
        $item['status'] = 'skipped';
        $item['error'] = 'Oferta a fost ștearsă.';
    } elseif (!smtp_config()['configured']) {
        fail('E-mailul nu este configurat (Administrare → E-mail & documente). Ofertele sunt deja în portal și în dosarele clienților.', 409);
    } else {
        $snap = decode($row['snapshot']);
        $snap['id'] = $row['id'];
        $m = reoffer_mail_body($snap, $item['previous']) + ['to' => $item['to'], 'requestKey' => $item['requestKey'], 'confirm' => true];
        try {
            $res = deliver_smtp_offer(smtp_mailer(smtp_config(true)), $snap, offer_pdf($snap), $m, $u);
            $item['status'] = !empty($res['accepted']) ? 'sent' : 'failed';
        } catch (ApiError $err) {
            $item['status'] = 'failed';
            $item['error'] = $err->getMessage();
        }
        $item['sentAt'] = now_iso();
    }
    $queue = reoffer_queue();
    foreach ($queue as $k => $x) {
        if ($x['requestKey'] === $item['requestKey']) {
            $queue[$k] = $item;
        }
    }
    reoffer_queue_save($queue);
    return ['done' => false, 'item' => $item, 'remaining' => count(reoffer_queue_pending())];
}

/** Coada de e-mail: în așteptare și ultimele trimiteri (pentru Versiuni & istoric). */
function reoffer_queue_status(array $u): array
{
    admin($u);
    $q = reoffer_queue();
    return ['pending' => array_values(array_filter($q, fn($x) => $x['status'] === 'pending')),
        'recent' => array_slice(array_reverse(array_values(array_filter($q, fn($x) => $x['status'] !== 'pending'))), 0, 40)];
}

/** Coada: anularea trimiterilor rămase (ofertele rămân emise, în portal și în dosare). */
function reoffer_queue_cancel(array $u): array
{
    admin($u);
    $q = array_map(fn($x) => $x['status'] === 'pending' ? array_replace($x, ['status' => 'cancelled']) : $x, reoffer_queue());
    reoffer_queue_save($q);
    audit($u, 'Trimiteri automate anulate', 'coada e-mailurilor de reofertare');
    return ['ok' => true];
}

/** Înainte de ștergere: ofertele care dispar, comenzile care o opresc și revizia care devine activă. */
function edition_delete_preview(array $u, string $id): array
{
    admin($u);
    $e = revision_row($id);
    $offers = rows('SELECT id,number,customer FROM offers WHERE edition_id=? ORDER BY created_at', $id);
    $orders = orders_for_offers(array_column($offers, 'id'));
    $blocked = array_values(array_map(fn($o) => $o['number'], array_filter($offers, fn($o) => !empty($orders[$o['id']]))));
    $reason = '';
    if ((int)first('SELECT COUNT(*) AS n FROM editions')['n'] <= 1) {
        $reason = 'Este singura revizie. Creează sau activează altă revizie înainte.';
    } elseif ($blocked) {
        $reason = 'Revizia are oferte cu comenzi confirmate (' . implode(', ', array_slice($blocked, 0, 5)) . (count($blocked) > 5 ? '…' : '') . '): nu se poate șterge.';
    }
    $active = $e['id'] === setting('active_edition');
    $next = $active ? revision_next_active($e) : null;
    if ($active && !$next && $reason === '') {
        $reason = 'Este singura revizie activabilă. Activează altă revizie înainte de ștergere.';
    }
    return ['id' => $e['id'], 'name' => $e['name'], 'status' => $e['status'], 'active' => $active, 'working' => $e['id'] === setting('working_edition_v2'),
        'offers' => count($offers), 'clients' => count(array_unique(array_map(fn($o) => fold_text($o['customer']), $offers))),
        'numbers' => array_slice(array_column($offers, 'number'), 0, 12), 'blocked' => $blocked, 'canDelete' => $reason === '', 'reason' => $reason,
        'nextActive' => $next ? ['id' => $next['id'], 'name' => $next['name']] : null];
}

/** Revizia care devine activă după ștergerea celei active: revizia publicată anterioară, altfel cea mai nouă publicată. */
function revision_next_active(array $e): ?array
{
    $prev = previous_published_edition($e);
    if ($prev) {
        return ['id' => $prev['id'], 'name' => $prev['name']];
    }
    return first("SELECT id,name FROM editions WHERE status='published' AND id<>? ORDER BY created_at DESC LIMIT 1", $e['id']);
}

/** Ștergerea reviziei (administrator): ofertele ei dispar (copii păstrate), reviziile următoare se leagă de cea anterioară. */
function edition_delete(array $u, array $b): array
{
    admin($u);
    if (($b['confirm'] ?? false) !== true) {
        fail('Confirmă ștergerea reviziei.');
    }
    $id = (string)($b['id'] ?? '');
    return atomic(function () use ($u, $id) {
        $pre = edition_delete_preview($u, $id);
        if (!$pre['canDelete']) {
            fail($pre['reason'], 409);
        }
        $e = first('SELECT * FROM editions WHERE id=?', $id);
        $offers = rows('SELECT id,number FROM offers WHERE edition_id=? ORDER BY created_at DESC', $id);
        foreach ($offers as $o) {
            offer_delete($u, $o['id']);
        }
        // Cererile din portal ofertate pe aceste oferte redevin „noi” (le ofertează din nou agentul).
        $gone = array_flip(array_column($offers, 'id'));
        foreach (rows("SELECT `key`,`value` FROM settings WHERE `key` LIKE 'preq:%'") as $r) {
            $q = decode($r['value']);
            if (($q['status'] ?? '') === 'offered' && isset($gone[$q['offerId'] ?? ''])) {
                unset($q['offerId'], $q['offerNumber'], $q['handledAt'], $q['handledBy']);
                $q['status'] = 'new';
                set_setting($r['key'], jencode($q));
            }
        }
        set_setting('edition-deleted:' . $id, jencode(['edition' => $e, 'offers' => array_column($offers, 'number'), 'deletedAt' => now_iso(), 'deletedBy' => $u['id']]));
        sql('UPDATE editions SET parent_id=? WHERE parent_id=?', $e['parent_id'], $id);
        sql('DELETE FROM editions WHERE id=?', $id);
        if ($pre['active']) {
            set_setting('active_edition', $pre['nextActive']['id']);
        }
        if (setting('working_edition_v2') === $id) {
            $w = first("SELECT id FROM editions WHERE status='draft' ORDER BY updated_at DESC LIMIT 1") ?? first('SELECT id FROM editions ORDER BY updated_at DESC LIMIT 1');
            set_setting('working_edition_v2', $w['id']);
        }
        // E-mailurile automate încă netrimise pentru ofertele șterse nu mai pleacă.
        reoffer_queue_save(array_map(fn($x) => $x['status'] === 'pending' && isset($gone[$x['offerId']]) ? array_replace($x, ['status' => 'skipped', 'error' => 'Revizia a fost ștearsă.']) : $x, reoffer_queue()));
        audit($u, 'Revizie ștearsă', $e['name'] . ' · ' . count($offers) . ' oferte șterse' . ($pre['active'] ? ' · activă acum: ' . $pre['nextActive']['name'] : ''));
        return ['ok' => true, 'offers' => count($offers), 'active' => $pre['active'] ? $pre['nextActive'] : null];
    });
}

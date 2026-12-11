<?php
declare(strict_types=1);
/**
 * E-mail prin SMTP (port 587, STARTTLS obligatoriu) cu PHPMailer inclus. Identic cu 0.31.0:
 * rezultatul trimiterii se decide după răspunsul serverului la DATA, nu după QUIT.
 */

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\SMTP;

require_once dirname(__DIR__).'/vendor/phpmailer/src/Exception.php';
require_once dirname(__DIR__).'/vendor/phpmailer/src/SMTP.php';
require_once dirname(__DIR__).'/vendor/phpmailer/src/PHPMailer.php';

/** Keep the DATA result even if QUIT subsequently fails or clears the SMTP error. */
class ElectricSmtp extends SMTP {
    public string $deliveryState = 'failed';
    public string $stage = 'connect';

    public function authenticate($username, $password, $authtype = null, $OAuth = null) {
        $this->stage = 'auth';
        return parent::authenticate($username, $password, $authtype, $OAuth);
    }

    protected function sendCommand($command, $commandstring, $expect) {
        if ($command === 'STARTTLS') $this->stage = 'tls';
        if (str_starts_with($command, 'AUTH') || $command === 'Username' || $command === 'Password') $this->stage = 'auth';
        if ($command === 'MAIL FROM') $this->stage = 'sender';
        if ($command === 'RCPT TO') $this->stage = 'recipient';
        // After sending the terminator, a missing reply is NOT proof of rejection.
        if ($command === 'DATA END') $this->deliveryState = 'uncertain';
        $ok = parent::sendCommand($command, $commandstring, $expect);
        if ($command === 'DATA END') {
            $code = (int)substr($this->getLastReply(), 0, 3);
            if ($ok) $this->deliveryState = 'accepted';
            elseif ($code >= 400 && $code <= 599) $this->deliveryState = 'failed';
        }
        return $ok;
    }
}

function smtp_config(bool $secret = false): array {
    $raw = setting('email'); $v = $raw ? decode($raw) : [];
    $smtp = ($v['transport'] ?? '') === 'smtp';
    $out = [
        'transport'=>'smtp', 'host'=>$smtp ? ($v['host'] ?? '') : '', 'port'=>587,
        'security'=>'starttls', 'username'=>$smtp ? ($v['username'] ?? '') : '',
        'name'=>$v['name'] ?? 'ELECTRIC SRL', 'from'=>$v['from'] ?? '', 'replyTo'=>$v['replyTo'] ?? '',
        'passwordConfigured'=>$smtp && !empty($v['smtpPassword']),
    ];
    $out['configured'] = $out['passwordConfigured'] && $out['host'] !== '' && $out['username'] !== '' && $out['from'] !== '';
    if ($secret && $out['configured']) $out['password'] = unseal($v['smtpPassword']);
    return $out;
}

function save_smtp_config(array $body): void {
    foreach (['host','username','name','from','replyTo','password'] as $key) {
        if (isset($body[$key]) && !is_string($body[$key])) fail('Setări SMTP invalide.');
    }
    $host = strtolower(trim($body['host'] ?? ''));
    // Exactly one DNS hostname or IPv4 address: no URLs, host lists or port overrides.
    if (!$host || strlen($host)>253 || !filter_var($host, FILTER_VALIDATE_DOMAIN, FILTER_FLAG_HOSTNAME))
        fail('Introdu numele serverului SMTP, fără https:// sau port.');
    if (isset($body['port']) && $body['port'] !== 587 || isset($body['security']) && $body['security'] !== 'starttls')
        fail('Conexiunea folosește portul 587 și STARTTLS.');
    $username = trim($body['username'] ?? '');
    if (!$username || strlen($username)>254 || preg_match('/[\x00-\x1f\x7f]/', $username)) fail('Utilizator SMTP invalid.');
    $name = trim($body['name'] ?? '');
    if (!$name || mb_strlen($name)>100 || preg_match('/[\r\n<>]/', $name)) fail('Numele expeditorului este invalid.');
    foreach (['from','replyTo'] as $key) {
        $body[$key] = trim($body[$key] ?? '');
        if (strlen($body[$key])>254 || !filter_var($body[$key], FILTER_VALIDATE_EMAIL) || preg_match('/[\r\n]/', $body[$key]))
            fail('Verifică adresele expeditorului și pentru răspunsuri.');
    }
    $password = $body['password'] ?? '';
    if (strlen($password)>4096 || str_contains($password, "\0")) fail('Parolă SMTP invalidă.');
    $raw = setting('email'); $old = $raw ? decode($raw) : [];
    $sameIdentity = ($old['transport'] ?? '') === 'smtp' && ($old['host'] ?? '') === $host && ($old['username'] ?? '') === $username;
    $encrypted = $password !== '' ? seal($password) : ($sameIdentity ? ($old['smtpPassword'] ?? null) : null);
    if (!$encrypted) fail('Introdu parola SMTP. Dacă schimbi serverul sau utilizatorul, completează din nou parola.');
    set_setting('email', jencode([
        'transport'=>'smtp', 'host'=>$host, 'port'=>587, 'security'=>'starttls', 'username'=>$username,
        'name'=>$name, 'from'=>$body['from'], 'replyTo'=>$body['replyTo'], 'smtpPassword'=>$encrypted,
    ]));
}

/** Imports never overwrite this installation's working SMTP credentials or sender identity. */
function import_email_settings(?array $incoming): void {
    $raw = setting('email'); $old = $raw ? decode($raw) : [];
    if (($old['transport'] ?? '') === 'smtp' && !empty($old['smtpPassword'])) return;
    if ($incoming) {
        $value = [];
        foreach (['name','from','replyTo'] as $key) {
            $v = $incoming[$key] ?? '';
            if (!is_string($v) || strlen($v)>400 || preg_match('/[\r\n<>]/', $v)) fail('Expeditor invalid în fișierul de import.');
            if ($key !== 'name' && $v !== '' && !filter_var($v,FILTER_VALIDATE_EMAIL)) fail('Adresă de e-mail invalidă în import.');
            $value[$key] = $v;
        }
        set_setting('email', jencode($value));
    } else sql('DELETE FROM settings WHERE `key`=?', 'email');
}

function smtp_mailer(array $c): PHPMailer {
    if (empty($c['configured']) || !isset($c['password'])) fail('Configurează SMTP în „E-mail & documente”.',409);
    $mail = new PHPMailer(true);
    $mail->setSMTPInstance(new ElectricSmtp());
    $mail->isSMTP();
    $mail->Host = $c['host']; $mail->Port = 587;
    $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
    $mail->SMTPAutoTLS = false; $mail->SMTPAuth = true;
    $mail->Username = $c['username']; $mail->Password = $c['password'];
    $mail->SMTPOptions = ['ssl'=>['verify_peer'=>true,'verify_peer_name'=>true,'allow_self_signed'=>false]];
    $mail->Timeout = 20; $mail->getSMTPInstance()->Timelimit = 25; $mail->SMTPDebug = 0;
    $mail->CharSet = 'UTF-8'; $mail->Encoding = 'base64'; $mail->XMailer = 'ELECTRIC';
    $mail->setFrom($c['from'], $c['name']); $mail->addReplyTo($c['replyTo']);
    return $mail;
}

function smtp_error_message(ElectricSmtp $smtp): string {
    return match ($smtp->stage) {
        'tls'=>'Conexiunea STARTTLS nu a reușit. IT trebuie să verifice certificatul și setările TLS ale serverului SMTP.',
        'auth'=>'Autentificarea SMTP a eșuat. Verifică utilizatorul, parola și permisiunea de trimitere prin SMTP.',
        'sender'=>'Serverul SMTP a refuzat expeditorul. Verifică adresa și dreptul contului de a trimite de pe ea.',
        'recipient'=>'Serverul SMTP a refuzat mesajul. Verifică destinatarul, dimensiunea atașamentului și regulile serverului.',
        default=>'Conectarea SMTP nu a reușit. Verifică serverul și accesul la portul 587.',
    };
}

function smtp_check_connection(): array {
    $mail = smtp_mailer(smtp_config(true));
    try {
        if (!$mail->smtpConnect($mail->SMTPOptions)) fail(smtp_error_message($mail->getSMTPInstance()),502);
        return ['ok'=>true,'message'=>'Conexiunea STARTTLS și autentificarea SMTP funcționează. Nu s-a trimis niciun e-mail.'];
    } catch (\PHPMailer\PHPMailer\Exception $e) {
        fail(smtp_error_message($mail->getSMTPInstance()),502);
    } finally { $mail->smtpClose(); }
}

function reserve_mail_delivery(array $o, array $m, array $u): ?array {
    $hash = hash('sha256', jencode(['id'=>$o['id'],'to'=>$m['to'],'subject'=>$m['subject'],'message'=>$m['message']]));
    return atomic(function() use ($o,$m,$u,$hash) {
        $existing = first('SELECT * FROM deliveries WHERE request_key=?', $m['requestKey']);
        if ($existing) {
            if ($existing['actor'] !== $u['id'] || $existing['payload_hash'] !== $hash) fail('Cheia trimiterii este deja folosită.',409);
            if ($existing['status'] === 'accepted') return ['accepted'=>true,'id'=>$existing['provider_id']];
            if ($existing['status'] !== 'failed') fail('Trimitere în curs sau neconfirmată. Verifică istoricul și jurnalul SMTP înainte de a iniția o altă trimitere.',409);
        }
        // Also guard new keys and retries of older failures while another attempt is pending.
        if (first("SELECT id FROM deliveries WHERE offer_id=? AND LOWER(recipient)=LOWER(?) AND status IN ('pending','uncertain') LIMIT 1",$o['id'],$m['to']))
            fail('Există deja o trimitere în curs sau neconfirmată către acest destinatar. Administratorul trebuie să verifice jurnalul SMTP.',409);
        if ($existing) {
            sql('UPDATE deliveries SET status=?,created_at=? WHERE request_key=?','pending',now_iso(),$m['requestKey']);
        } else {
            sql('INSERT INTO deliveries(id,offer_id,recipient,subject,actor,request_key,payload_hash,status,created_at) VALUES(?,?,?,?,?,?,?,?,?)',
                uuid(),$o['id'],$m['to'],$m['subject'],$u['id'],$m['requestKey'],$hash,'pending',now_iso());
        }
        return null;
    });
}

function deliver_smtp_offer(PHPMailer $mail, array $o, string $pdf, array $m, array $u): array {
    $mail->addAddress($m['to']); $mail->Subject = $m['subject']; $mail->Body = $m['message'];
    $mail->MessageID = '<electric-'.$m['requestKey'].'@'.substr(strrchr($mail->From,'@'),1).'>';
    $mail->addStringAttachment($pdf, offer_file_name($o), 'base64', 'application/pdf');
    // Validate and build MIME before reserving the attempt.
    $mail->preSend();
    $prior = reserve_mail_delivery($o,$m,$u);
    if ($prior) return $prior;
    $smtp = $mail->getSMTPInstance();
    try { $mail->postSend(); }
    catch (Throwable $e) { /* Decide from the SMTP DATA result, never from QUIT or raw provider text. */ }
    finally { $mail->smtpClose(); }
    $status = $smtp->deliveryState;
    $messageId = $status === 'accepted' ? $mail->getLastMessageID() : null;
    atomic(function() use ($status,$messageId,$m,$u,$o) {
        sql('UPDATE deliveries SET status=?,provider_id=? WHERE request_key=?',$status,$messageId,$m['requestKey']);
        audit($u, $status==='accepted'?'E-mail acceptat de SMTP':($status==='uncertain'?'E-mail neconfirmat':'E-mail respins'),$o['number'].' → '.$m['to']);
    });
    if ($status === 'uncertain') fail('Serverul SMTP nu a confirmat rezultatul. Mesajul poate fi deja trimis. Administratorul trebuie să verifice jurnalul SMTP înainte de o nouă trimitere.',409);
    if ($status !== 'accepted') fail(smtp_error_message($smtp),502);
    return ['accepted'=>true,'id'=>$messageId];
}

function send_offer_mail(array $o,string $pdf,array $body,array $u):array {
    $m = mail_input($body);
    if (($m['confirm']??false)!==true) fail('Confirmă destinatarul și mesajul.');
    return deliver_smtp_offer(smtp_mailer(smtp_config(true)),$o,$pdf,$m,$u);
}

/** CLI only: IT reconciles ambiguous results against the actual SMTP log. Never sends mail. */
function resolve_mail_delivery(string $key, string $status, string $note): void {
    if (!in_array($status,['accepted','failed'],true) || mb_strlen(trim($note))<10 || mb_strlen($note)>1000)
        fail('Alege accepted sau failed și descrie verificarea jurnalului SMTP (10–1.000 caractere).');
    atomic(function() use ($key,$status,$note) {
        $row=first('SELECT * FROM deliveries WHERE request_key=?',$key);
        if (!$row || !in_array($row['status'],['pending','uncertain'],true)) fail('Trimiterea nu are un rezultat neconfirmat.');
        if ($row['status']==='pending' && time()-strtotime($row['created_at'])<600) fail('Trimiterea poate fi încă în curs. Așteaptă minimum 10 minute.');
        sql('UPDATE deliveries SET status=? WHERE request_key=?',$status,$key);
        audit(['id'=>$row['actor']],'Rezultat SMTP verificat de IT',$key.' → '.$status.' · '.$note);
    });
}

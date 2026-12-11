import * as React from 'react';
import { toast } from 'sonner';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/button-dialog';
import { CheckboxField } from './ui/form-controls';
import { apiRequest, familyNames } from '../lib/format';

// 2.18.0 · Reviziile politicii: activarea oricărei revizii (de pe ea se ofertează), ștergerea (administrator),
// reofertarea automată a clienților la activare și trimiterea ofertelor pe e-mail (câte una, cu progres).

var MAIL_LABEL = {
  queued: 'pe e-mail (în curs)',
  nosmtp: 'fără e-mail: SMTP neconfigurat',
  noemail: 'fără e-mail: clientul nu are adresă',
  off: 'fără e-mail (ales la activare)',
};

/** Clienții care primesc automat revizia ofertei și opțiunile (reofertare, e-mail). */
export function ReofferOptions({ preview, value, onChange }) {
  if (!preview) return <p className="muted">Se pregătește lista clienților…</p>;
  let list = preview.clients || [],
    noMail = list.filter((c) => !c.email).length;
  return (
    <div className="reoffer-options" data-reoffer-options>
      <CheckboxField checked={value.reoffer} onChange={(v) => onChange({ ...value, reoffer: v })}>
        <b>Reofertează automat clienții ({list.length})</b>
      </CheckboxField>
      <p className="help-text">
        Fiecare client primește revizia ultimei lui oferte: aceleași produse, cantități, ambalări și
        închideri, la prețurile acestei revizii. Ofertele vechi rămân în istoric (dosar și portal). Prețurile
        negociate continuă cu aceeași reducere.
      </p>
      <CheckboxField
        checked={value.reoffer && value.mail && preview.smtp}
        disabled={!value.reoffer || !preview.smtp}
        onChange={(v) => onChange({ ...value, mail: v })}
      >
        Trimite ofertele și pe e-mail, cu PDF-ul
      </CheckboxField>
      {!preview.smtp && (
        <p className="warning-block">
          E-mailul nu este configurat (Administrare → E-mail &amp; documente): ofertele apar doar în portal și
          în dosarele clienților.
        </p>
      )}
      {list.length > 0 && value.reoffer && (
        <details className="reoffer-clients" open={list.length <= 8}>
          <summary>
            {list.length === 1 ? '1 client' : list.length + ' clienți'}
            {noMail ? ' · ' + noMail + ' fără adresă de e-mail' : ''}
          </summary>
          <ul>
            {list.map((c) => (
              <li key={c.id}>
                <b>{c.name}</b>
                <small className="muted">
                  {' · din '}
                  {c.offer}
                  {' · '}
                  {c.lines === 1 ? '1 produs' : c.lines + ' produse'}
                  {' · '}
                  {c.email || 'fără e-mail'}
                </small>
              </li>
            ))}
          </ul>
        </details>
      )}
      {list.length === 0 && (
        <p className="muted">Niciun client de reofertat: ultimele oferte sunt deja pe această revizie.</p>
      )}
    </div>
  );
}

/** Activarea unei revizii din Versiuni & istoric (ciornă anterioară, arhivă sau revizia în lucru). */
export function ActivateRevisionDialog({ revision, onClose, onDone }) {
  let [preview, setPreview] = React.useState(null),
    [err, setErr] = React.useState(''),
    [busy, setBusy] = React.useState(false),
    [opts, setOpts] = React.useState({ reoffer: true, mail: true });
  React.useEffect(() => {
    if (!revision) return;
    (setPreview(null), setErr(''));
    apiRequest('edition/activate-preview', { id: revision.id })
      .then(setPreview)
      .catch((e) => setErr(e.message));
  }, [revision?.id]);
  if (!revision) return null;
  let ready = preview?.readiness,
    blocked = ready && !ready.ready;
  async function go() {
    setBusy(true);
    try {
      let r = await apiRequest('edition/activate', {
        id: revision.id,
        confirm: true,
        reoffer: opts.reoffer,
        mail: opts.mail && !!preview?.smtp,
      });
      onDone(r);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="revision-dialog" data-activate-revision>
        <DialogHeader>
          <DialogTitle>Activează revizia pentru ofertare</DialogTitle>
          <DialogDescription>
            <b>{revision.name}</b> devine revizia de pe care se ofertează (agenți, portal, oferte noi).
            Ofertele deja emise rămân documente fixe.
          </DialogDescription>
        </DialogHeader>
        {err && <p className="warning-block">{err}</p>}
        {ready && (
          <div className={'publication-counts compact'}>
            <div className="publication-ready">
              <b>{ready.groups?.ready ?? ready.ready}</b>
              <span>Gata de ofertare</span>
            </div>
            <div className="publication-incomplete">
              <b>{ready.groups?.invalid ?? ready.invalid}</b>
              <span>Cu date lipsă</span>
            </div>
            {Object.entries(ready.familyGroups || {}).length > 0 && (
              <small className="muted">
                {Object.entries(ready.familyGroups)
                  .map(([f, x]) => (familyNames[f] || f) + ' ' + x.ready)
                  .join(' · ')}
              </small>
            )}
          </div>
        )}
        {blocked && (
          <p className="warning-block">
            Revizia nu are produse active cu preț calculabil: completează-le în Produse.
          </p>
        )}
        <ReofferOptions preview={preview} value={opts} onChange={setOpts} />
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={onClose}>
            Renunță
          </Button>
          <Button disabled={busy || !preview || blocked} onClick={go}>
            {busy ? 'Se activează și se reofertează…' : 'Activează revizia'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Ștergerea unei revizii: ce oferte dispar, ce revizie devine activă; oprită de comenzile confirmate. */
export function DeleteRevisionDialog({ revision, onClose, onDone }) {
  let [p, setP] = React.useState(null),
    [err, setErr] = React.useState(''),
    [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    if (!revision) return;
    (setP(null), setErr(''));
    apiRequest('edition/delete-preview', { id: revision.id })
      .then(setP)
      .catch((e) => setErr(e.message));
  }, [revision?.id]);
  if (!revision) return null;
  async function go() {
    setBusy(true);
    try {
      let r = await apiRequest('edition/delete', { id: revision.id, confirm: true });
      toast.success(
        'Revizia a fost ștearsă' +
          (r.offers ? ', împreună cu ' + (r.offers === 1 ? 'o ofertă' : r.offers + ' oferte') : '') +
          '.' +
          (r.active ? ' Activă acum: ' + r.active.name + '.' : ''),
      );
      onDone(r);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="revision-dialog" data-delete-revision>
        <DialogHeader>
          <DialogTitle>Șterge revizia</DialogTitle>
          <DialogDescription>
            <b>{revision.name}</b>
          </DialogDescription>
        </DialogHeader>
        {err && <p className="warning-block">{err}</p>}
        {!p && !err && <p className="muted">Se verifică ofertele reviziei…</p>}
        {p && (
          <div className="revision-delete-facts">
            {p.offers > 0 ? (
              <p>
                {p.offers === 1 ? 'O ofertă' : p.offers + ' oferte'} ({p.clients}{' '}
                {p.clients === 1 ? 'client' : 'clienți'}) făcute pe această revizie dispar:{' '}
                <small className="muted">
                  {p.numbers.join(', ')}
                  {p.offers > p.numbers.length ? '…' : ''}
                </small>
                . Clienții revin la oferta anterioară din dosar și din portal. O copie rămâne în date.
              </p>
            ) : (
              <p>Nu există oferte făcute pe această revizie.</p>
            )}
            {p.active && p.nextActive && (
              <p className="warning-block">
                Este revizia activă. După ștergere se ofertează de pe <b>{p.nextActive.name}</b>.
              </p>
            )}
            {p.working && (
              <p className="muted">Este ciorna în lucru: se continuă în cea mai nouă ciornă rămasă.</p>
            )}
            {!p.canDelete && <p className="warning-block">{p.reason}</p>}
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={onClose}>
            Renunță
          </Button>
          <Button variant="destructive" disabled={busy || !p?.canDelete} onClick={go}>
            {busy ? 'Se șterge…' : 'Șterge revizia' + (p?.offers ? ' și ofertele ei' : '')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Rezultatul reofertării automate și trimiterea e-mailurilor (câte unul pe cerere, cu progres). Pagina poate fi
 * închisă: trimiterile rămase se reiau din Versiuni & istoric.
 */
export function ReofferResultDialog({ result, onClose }) {
  let r = result?.reoffer,
    [sent, setSent] = React.useState([]),
    [running, setRunning] = React.useState(false),
    [remaining, setRemaining] = React.useState(r?.pendingMails || 0),
    stop = React.useRef(false);
  let run = React.useCallback(async () => {
    (setRunning(true), (stop.current = false));
    try {
      for (let i = 0; i < 500 && !stop.current; i++) {
        let x = await apiRequest('edition/reoffer-mail', {});
        if (x.done) {
          setRemaining(0);
          break;
        }
        (setSent((s) => [...s, x.item]), setRemaining(x.remaining));
      }
    } catch (e) {
      toast.error(e.message);
    } finally {
      setRunning(false);
    }
  }, []);
  React.useEffect(() => {
    r?.pendingMails > 0 && run();
    return () => {
      stop.current = true;
    };
  }, [r]);
  if (!r) return null;
  let ok = sent.filter((x) => x.status === 'sent').length,
    bad = sent.filter((x) => x.status !== 'sent');
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="revision-dialog" data-reoffer-result>
        <DialogHeader>
          <DialogTitle>Reofertare automată</DialogTitle>
          <DialogDescription>
            {r.issued.length === 0
              ? r.pendingMails
                ? 'Trimiterea pe e-mail a ofertelor emise automat.'
                : 'Nicio ofertă nouă: ultimele oferte ale clienților erau deja pe această revizie.'
              : (r.issued.length === 1 ? 'O ofertă nouă emisă' : r.issued.length + ' oferte noi emise') +
                ' pe revizia activă. Clienții le văd în portal, cu istoricul.'}
          </DialogDescription>
        </DialogHeader>
        {(running || remaining > 0 || sent.length > 0) && (
          <div className="reoffer-progress" data-reoffer-progress>
            <b>
              E-mail: {ok} trimise{bad.length ? ' · ' + bad.length + ' netrimise' : ''}
              {remaining > 0 ? ' · ' + remaining + ' în așteptare' : ''}
            </b>
            {running && <small className="muted">Se trimit, unul câte unul…</small>}
            {!running && remaining > 0 && (
              <Button size="sm" variant="outline" onClick={run}>
                Continuă trimiterea
              </Button>
            )}
          </div>
        )}
        <ul className="reoffer-list">
          {r.issued.map((x) => {
            let s = sent.find((y) => y.offerId === x.offerId);
            return (
              <li key={x.offerId}>
                <b>{x.client}</b>
                <small className="muted">
                  {' · '}
                  {x.number}
                  {' (din '}
                  {x.previous}
                  {') · '}
                  {s
                    ? s.status === 'sent'
                      ? 'trimisă la ' + s.to
                      : 'e-mail netrimis: ' + (s.error || s.status)
                    : MAIL_LABEL[x.mail] || ''}
                </small>
                {x.notes?.length > 0 && <small className="warning-text">{x.notes.join('; ')}</small>}
              </li>
            );
          })}
          {r.skipped.map((x, i) => (
            <li key={'s' + i} className="skipped">
              <b>{x.client}</b>
              <small className="warning-text"> · nereofertat: {x.reason}</small>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <Button onClick={onClose}>{running ? 'Închide (trimiterea continuă mai târziu)' : 'Gata'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Versiuni & istoric: e-mailurile reofertării încă netrimise și ultimele trimiteri. */
export function ReofferQueueNote({ reloadKey, onSend }) {
  let [q, setQ] = React.useState(null),
    load = React.useCallback(
      () =>
        apiRequest('edition/reoffer-queue')
          .then(setQ)
          .catch(() => setQ(null)),
      [],
    );
  React.useEffect(() => {
    load();
  }, [load, reloadKey]);
  if (!q || (!q.pending.length && !q.recent.length)) return null;
  let failed = q.recent.filter((x) => x.status === 'failed');
  return (
    <section className="panel reoffer-queue" data-reoffer-queue>
      <div>
        <b>Reofertare automată · e-mail</b>
        <small className="muted">
          {q.pending.length
            ? ' ' + q.pending.length + ' în așteptare'
            : ' toate trimise' + (failed.length ? ' · ' + failed.length + ' eșuate recent' : '')}
        </small>
      </div>
      {q.pending.length > 0 && (
        <div className="row-actions">
          <Button
            size="sm"
            onClick={() => onSend({ reoffer: { issued: [], skipped: [], pendingMails: q.pending.length } })}
          >
            Trimite acum
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              apiRequest('edition/reoffer-cancel', {})
                .then(load)
                .catch((e) => toast.error(e.message))
            }
          >
            Anulează trimiterile
          </Button>
        </div>
      )}
      {failed.length > 0 && (
        <details>
          <summary>E-mailuri netrimise</summary>
          <ul>
            {failed.map((x) => (
              <li key={x.requestKey}>
                {x.client} · {x.number} · {x.to}: {x.error || 'respins'}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

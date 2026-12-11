import * as React from 'react';
import { toast } from 'sonner';
import {
  CircleCheckIcon,
  DatabaseBackupIcon,
  DownloadIcon,
  LaptopIcon,
  LoaderCircleIcon,
  RotateCcwIcon,
  TriangleAlertIcon,
  UploadIcon,
} from '../icons';
import { Button } from '../components/ui/button-dialog';
import { Checkbox } from '../components/ui/alert-checkbox-table';
import { FilePicker } from '../components/ui/form-controls';
import { apiRequest } from '../lib/format';

// 2.25.0 · Copia completă: TOT (conturile, edițiile, ofertele, clienții, comenzile, achizițiile, documentele,
// setările și fișierele încărcate), de pe server pe laptop și înapoi. Aceeași pagină pe server și pe laptop.

var CHUNK = 2 * 1024 * 1024;

export var formatBytes = (n) =>
  n >= 1073741824
    ? (n / 1073741824).toLocaleString('ro-RO', { maximumFractionDigits: 1 }) + ' GB'
    : n >= 1048576
      ? (n / 1048576).toLocaleString('ro-RO', { maximumFractionDigits: 1 }) + ' MB'
      : Math.max(1, Math.round(n / 1024)).toLocaleString('ro-RO') + ' KB';

var when = (iso) =>
  iso ? new Date(iso).toLocaleString('ro-RO', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

async function uploadFile(file, onProgress) {
  let id = '',
    offset = 0;
  while (offset < file.size) {
    let part = file.slice(offset, offset + CHUNK),
      r = await fetch('api/transfer/full-upload?id=' + encodeURIComponent(id) + '&offset=' + offset, {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: part,
        cache: 'no-store',
      }),
      j = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(j.error || 'Încărcarea nu a reușit.');
    ((id = j.id), (offset = j.received), onProgress(offset / file.size));
  }
  return id;
}

/** Descărcarea fără să treacă prin memoria browserului (fișierul poate avea sute de MB). */
function download(path, params) {
  let a = document.createElement('a');
  ((a.href = 'api/' + path + '?' + new URLSearchParams(params)), (a.download = params.name || ''));
  (document.body.appendChild(a), a.click(), a.remove());
}

function Progress({ value, label }) {
  return (
    <div className="copy-progress" role="status">
      <div className="copy-progress-bar">
        <span style={{ width: Math.round((value ?? 0) * 100) + '%' }} />
      </div>
      <small>{label}</small>
    </div>
  );
}

function CheckResult({ check, busy, onApply, onCancel, firstRun }) {
  let [ok, setOk] = React.useState(false),
    s = check.source;
  return (
    <section className="panel copy-check" data-copy-check>
      <div className="panel-title">
        <div>
          <h2>{firstRun ? 'Ce conține copia' : 'Verifică înainte de înlocuire'}</h2>
          <p>
            Copie de pe <b>{s.laptop ? 'laptop' : 'server'}</b> · făcută {when(s.createdAt)}
            {s.by?.name ? ' de ' + s.by.name : ''} · versiunea {s.appVersion}
          </p>
        </div>
      </div>
      <div className="panel-pad">
        {check.warnings.map((w) => (
          <p key={w} className="copy-warn" data-copy-warning>
            <TriangleAlertIcon size={16} />
            <span>{w}</span>
          </p>
        ))}
        {check.identical && !check.empty && (
          <p className="copy-note">Copia are exact aceleași date ca aici.</p>
        )}
        <table className="copy-table">
          <thead>
            <tr>
              <th>Ce conține</th>
              {!check.empty && <th>Aici acum</th>}
              <th>În copie</th>
            </tr>
          </thead>
          <tbody>
            {check.categories.map((c) => (
              <tr key={c.key} data-copy-row={c.key} className={c.same || check.empty ? '' : 'diff'}>
                <td>{c.label}</td>
                {!check.empty && (
                  <td>
                    {c.here}
                    {c.key === 'files' && c.hereBytes ? <small> · {formatBytes(c.hereBytes)}</small> : null}
                  </td>
                )}
                <td>
                  <b>{c.copy}</b>
                  {c.key === 'files' && c.copyBytes ? <small> · {formatBytes(c.copyBytes)}</small> : null}
                  {!check.empty && !c.same && <small className="copy-diff"> diferă</small>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <label className="transfer-confirm">
          <Checkbox checked={ok} disabled={busy} onCheckedChange={(v) => setOk(v === true)} />
          {firstRun
            ? 'Aduc pe laptop datele din această copie.'
            : 'Am înțeles: tot ce este aici se înlocuiește cu copia. Înainte se face automat o copie de siguranță.'}
        </label>
        <div className="row-actions">
          <Button
            variant={firstRun ? 'default' : 'destructive'}
            disabled={busy || !ok}
            onClick={onApply}
            data-copy-apply
          >
            <UploadIcon size={16} />
            {firstRun ? 'Adu datele pe laptop' : 'Înlocuiește tot cu copia'}
          </Button>
          <Button variant="ghost" disabled={busy} onClick={onCancel}>
            Renunță
          </Button>
        </div>
      </div>
    </section>
  );
}

/** Importul (încărcare → verificare → copie de siguranță → înlocuire); folosit și la prima pornire a laptopului. */
export function CompleteImport({
  firstRun = false,
  onDone,
  restoreId = null,
  onRestoreHandled,
  disabled = false,
}) {
  let [busy, setBusy] = React.useState(false),
    [progress, setProgress] = React.useState(null),
    [check, setCheck] = React.useState(null),
    [error, setError] = React.useState(''),
    [done, setDone] = React.useState(null);
  async function verify(id) {
    setProgress({ value: 1, label: 'Se verifică copia (suma de control) și se despachetează fișierele…' });
    setCheck(await apiRequest('transfer/full-check', { id }));
  }
  async function run(fn) {
    (setBusy(true), setError(''));
    try {
      await fn();
    } catch (e) {
      (setError(e.message), setCheck(null));
    } finally {
      (setBusy(false), setProgress(null));
    }
  }
  React.useEffect(() => {
    restoreId && (run(() => verify(restoreId)), onRestoreHandled?.());
  }, [restoreId]);
  let choose = (file) =>
    run(async () => {
      if (!/\.electric-copie$/i.test(file.name))
        throw Error(
          'Alege fișierul copiei complete (.electric-copie), descărcat cu „Exportă copia completă”.',
        );
      (setCheck(null), setDone(null));
      let id = await uploadFile(file, (v) =>
        setProgress({
          value: v,
          label: 'Se încarcă ' + formatBytes(v * file.size) + ' din ' + formatBytes(file.size) + '…',
        }),
      );
      await verify(id);
    });
  let apply = () =>
    run(async () => {
      setProgress({ value: 0.3, label: 'Se face copia de siguranță a datelor de aici…' });
      let b = await apiRequest('transfer/full-backup', { id: check.id });
      setProgress({ value: 0.75, label: 'Se înlocuiesc datele…' });
      let a = await apiRequest('transfer/full-apply', { id: check.id, confirm: true });
      (setCheck(null), setDone({ ...a, backup: b.backup }));
      toast.success(firstRun ? 'Datele au fost aduse pe laptop.' : 'Datele au fost înlocuite cu copia.');
      onDone?.(a);
    });
  return (
    <div className="copy-import" data-copy-import>
      {!check && !done && (
        <>
          <FilePicker
            id="complete-file"
            accept=".electric-copie"
            disabled={busy || disabled}
            onFile={choose}
            label="Alege copia completă (.electric-copie)"
          />
          <small>Selectarea fișierului nu schimbă nimic: întâi vezi ce conține.</small>
        </>
      )}
      {progress && <Progress {...progress} />}
      {error && (
        <p className="error-banner" role="alert">
          {error}
        </p>
      )}
      {check && (
        <CheckResult
          check={check}
          busy={busy}
          firstRun={firstRun}
          onApply={apply}
          onCancel={() => {
            // fișierele despachetate pe server / laptop nu mai ocupă spațiu
            apiRequest('transfer/full-cancel', { id: check.id }).catch(() => {});
            (setCheck(null), setError(''));
          }}
        />
      )}
      {done && (
        <div className="transfer-success" role="status" data-copy-done>
          <CircleCheckIcon size={22} />
          <div>
            <b>{firstRun ? 'Datele sunt pe laptop.' : 'Gata: datele de aici sunt cele din copie.'}</b>
            <p>
              {done.backup
                ? 'Copia de siguranță a datelor de dinainte: ' + done.backup + '.'
                : 'Autentifică-te cu utilizatorul și parola de pe server.'}
              {done.loggedOut && done.backup ? ' Autentifică-te din nou.' : ''}
            </p>
            <Button size="sm" onClick={() => window.location.reload()}>
              Continuă
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Pagina Export & import: secțiunea copiei complete. */
export function CompleteCopy({ laptop, dirty }) {
  let [busy, setBusy] = React.useState(false),
    [exp, setExp] = React.useState(null),
    [error, setError] = React.useState(''),
    [backups, setBackups] = React.useState(null),
    [restoreId, setRestoreId] = React.useState(null);
  let loadBackups = () =>
    apiRequest('transfer/full-backups')
      .then((r) => setBackups(r.backups))
      .catch(() => setBackups([]));
  React.useEffect(() => {
    loadBackups();
  }, []);
  let exportCopy = async () => {
    (setBusy(true), setError(''), setExp(null));
    try {
      let r = await apiRequest('transfer/full-export', {});
      (setExp(r), download('transfer/full-download', { id: r.id, name: r.name }));
      toast.success('Copia completă este gata: ' + r.name);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  let restore = async (b) => {
    try {
      setRestoreId((await apiRequest('transfer/full-restore', { name: b.name })).id);
    } catch (e) {
      toast.error(e.message);
    }
  };
  return (
    <section className="panel complete-copy" data-complete-copy>
      <div className="panel-title">
        <div>
          <h2>
            <LaptopIcon size={18} />
            {laptop ? 'Laptop → server: copia completă' : 'Server → laptop: copia completă'}
          </h2>
          <p>
            Tot: conturile, edițiile, ofertele, clienții, comenzile, achizițiile, documentele, setările și
            fișierele încărcate. {laptop ? 'Pe server' : 'Pe laptop'} se importă aici, la „Importă copia
            completă”, și înlocuiește tot ce era acolo.
          </p>
        </div>
      </div>
      {dirty && (
        <p className="error-banner" role="alert">
          Ai modificări nesalvate. Apasă „Salvează modificările” înainte de export sau import.
        </p>
      )}
      <div className="transfer-grid panel-pad">
        <div>
          <h3>
            <DownloadIcon size={18} />
            Exportă copia completă
          </h3>
          <Button disabled={busy || dirty} onClick={exportCopy} data-complete-export>
            {busy ? <LoaderCircleIcon className="spin" size={16} /> : <DownloadIcon size={16} />}
            {busy ? 'Se pregătește copia…' : 'Exportă copia completă'}
          </Button>
          <small>
            {exp
              ? 'Descărcată: ' + exp.name + ' · ' + formatBytes(exp.bytes)
              : 'Fișier .electric-copie · poate dura un minut dacă sunt multe documente.'}
          </small>
          {error && (
            <p className="error-banner" role="alert">
              {error}
            </p>
          )}
        </div>
        <div>
          <h3>
            <UploadIcon size={18} />
            Importă copia completă
          </h3>
          <CompleteImport
            restoreId={restoreId}
            onRestoreHandled={() => setRestoreId(null)}
            onDone={loadBackups}
            disabled={dirty}
          />
        </div>
      </div>
      <p className="subtle-note panel-pad">
        {laptop
          ? 'Lucrează într-un singur loc odată: când te întorci, exportă de aici și importă pe server. Dacă pe server s-a schimbat ceva între timp, importul îți spune ce anume se pierde.'
          : 'Înainte de plecare: exportă de aici și importă pe laptop. La întoarcere: exportă de pe laptop și importă aici. Setările de e-mail și cheia AI de aici rămân neschimbate.'}{' '}
        Fișierul conține toate datele companiei: păstrează-l în siguranță.
      </p>
      <details className="copy-backups panel-pad" data-copy-backups>
        <summary>
          <DatabaseBackupIcon size={16} />
          Copiile de siguranță făcute înainte de import ({backups?.length ?? '…'})
        </summary>
        {backups?.length ? (
          <ul>
            {backups.map((b) => (
              <li key={b.name} data-copy-backup={b.name}>
                <span>
                  <b>{when(b.createdAt)}</b>
                  <small>{formatBytes(b.bytes)}</small>
                </span>
                <span className="row-actions">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => download('transfer/full-backup-download', { name: b.name })}
                  >
                    <DownloadIcon size={14} />
                    Descarcă
                  </Button>
                  <Button size="sm" variant="outline" disabled={dirty} onClick={() => restore(b)}>
                    <RotateCcwIcon size={14} />
                    Restaurează
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">Se fac automat la fiecare import (se păstrează ultimele 3).</p>
        )}
      </details>
    </section>
  );
}

import * as React from 'react';
import { toast } from 'sonner';
import { CheckIcon, PencilIcon, UploadIcon, XIcon } from '../../icons';
import { ART_ACCEPT, sizeText, uploadFile } from '../../../lib/upload';
import { achApi, act, dateTimeRo } from './ach-common';
import { ReasonDialog } from './order-dialogs';

// Bunul de tipar (BAT) pe linia comenzii: grafica noastră, BAT-ul furnizorului, aprobare sau corecturi.

export var BAT_TONE = {
  lipsa: 'red',
  asteapta_bat: 'amber',
  de_aprobat: 'amber',
  corecturi: 'red',
  aprobat: 'green',
};

export function BatBlock({ order, line, canEdit, canAct, onChanged }) {
  let bat = line.bat,
    [busy, setBusy] = React.useState(''),
    [fix, setFix] = React.useState(false),
    [all, setAll] = React.useState(false),
    input = React.useRef(null),
    kindRef = React.useRef('grafica'),
    open = !['anulata', 'inchisa'].includes(order.status);
  if (!bat) return null;
  let st = bat.status,
    last = bat.files[bat.files.length - 1];
  async function upload(e) {
    let files = [...(e.target.files || [])];
    e.target.value = '';
    if (!files.length) return;
    for (let f of files) {
      setBusy('Se încarcă ' + f.name + '…');
      try {
        await uploadFile(
          f,
          { entity: 'order', entityId: order.id, lineId: line.id, kind: kindRef.current },
          (b) => achApi('file/upload', b),
          (p) => setBusy('Se încarcă ' + f.name + ' · ' + Math.round(p * 100) + '%'),
        );
        toast.success('„' + f.name + '” a fost încărcat.');
      } catch (err) {
        toast.error(err.message);
      }
    }
    setBusy('');
    onChanged();
  }
  let pick = (kind) => {
    kindRef.current = kind;
    input.current?.click();
  };
  let decide = (decision, note) =>
    act(
      () => achApi('order/' + order.id + '/bat', { lineId: line.id, decision, note }),
      decision === 'aproba'
        ? 'BAT aprobat. Furnizorul poate tipări.'
        : 'Corecturile au fost trimise furnizorului.',
    ).then((r) => (r && onChanged(), r));
  return (
    <div className={'ach-bat ' + BAT_TONE[st]} data-bat={st}>
      <div className="ach-bat-head">
        <b>Bun de tipar</b>
        <span className={'ach-bat-chip ' + BAT_TONE[st]}>{bat.label}</span>
      </div>
      {bat.decision && st === 'corecturi' && bat.decision.note && (
        <small className="ach-bat-note">Corecturi: {bat.decision.note}</small>
      )}
      {st === 'aprobat' && bat.decision && (
        <small className="ach-bat-note">
          Aprobat de {bat.decision.by}, {dateTimeRo(bat.decision.at)} · {bat.decision.fileName}
        </small>
      )}
      {bat.files.length > 0 && (
        <ul className="ach-bat-files">
          {(all ? bat.files : bat.files.slice(-3)).map((f) => (
            <li key={f.id}>
              <span className="ach-bat-file">
                <a href={'api/ach/file/' + f.id} target="_blank" rel="noreferrer">
                  {f.name}
                </a>
                <small>
                  {f.kind === 'bat' ? 'BAT' : 'grafică'} · {f.fromSupplier ? 'furnizor' : f.by} ·{' '}
                  {dateTimeRo(f.createdAt)} · {sizeText(f.size)}
                </small>
              </span>
              {canEdit && open && !f.fromSupplier && !(st === 'aprobat' && bat.decision?.fileId === f.id) && (
                <button
                  type="button"
                  className="rec-btn neutral icon"
                  aria-label={'Șterge ' + f.name}
                  onClick={async () =>
                    confirm('Ștergi fișierul „' + f.name + '”?') &&
                    (await act(() => achApi('file/delete', { id: f.id }), 'Fișierul a fost șters.')) &&
                    onChanged()
                  }
                >
                  <XIcon size={13} />
                </button>
              )}
            </li>
          ))}
          {!all && bat.files.length > 3 && (
            <li>
              <button type="button" className="ach-link" onClick={() => setAll(true)}>
                Toate fișierele ({bat.files.length})
              </button>
            </li>
          )}
        </ul>
      )}
      {open && (canEdit || canAct) && (
        <div className="ach-bat-actions">
          {canEdit && (
            <button
              type="button"
              className="rec-btn neutral"
              disabled={!!busy}
              onClick={() => pick('grafica')}
            >
              <UploadIcon size={13} /> {bat.files.length ? 'Grafică nouă' : 'Încarcă grafica'}
            </button>
          )}
          {canEdit && order.sentAt && (
            <button type="button" className="rec-btn neutral" disabled={!!busy} onClick={() => pick('bat')}>
              <UploadIcon size={13} /> BAT primit
            </button>
          )}
          {canAct && last && ['asteapta_bat', 'de_aprobat', 'corecturi'].includes(st) && (
            <button
              type="button"
              className="rec-btn brand"
              disabled={!!busy}
              onClick={() => decide('aproba')}
            >
              <CheckIcon size={13} /> Aprobă BAT
            </button>
          )}
          {canAct && last && ['de_aprobat', 'aprobat'].includes(st) && (
            <button type="button" className="rec-btn neutral" disabled={!!busy} onClick={() => setFix(true)}>
              <PencilIcon size={13} /> Cere corecturi
            </button>
          )}
        </div>
      )}
      {busy && <small className="ach-bat-busy">{busy}</small>}
      {st === 'lipsa' && bat.required && (
        <small className="ach-bat-note">
          Comanda nu se poate trimite furnizorului fără grafică pe această poziție.
        </small>
      )}
      <input ref={input} type="file" hidden multiple accept={ART_ACCEPT} onChange={upload} />
      <ReasonDialog
        open={fix}
        onClose={() => setFix(false)}
        title={'Corecturi la BAT · ' + line.description}
        description="Furnizorul vede mesajul și trimite un BAT corectat din linkul comenzii."
        label="Ce trebuie corectat"
        confirm="Trimite corecturile"
        onSubmit={(note) => decide('corecturi', note)}
      />
    </div>
  );
}

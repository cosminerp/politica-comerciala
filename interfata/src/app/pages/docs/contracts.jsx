import * as React from 'react';
import { toast } from 'sonner';
import {
  ActivityIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  DownloadIcon,
  EyeIcon,
  FileTextIcon,
  LayersIcon,
  MailIcon,
  MapPinIcon,
  PencilIcon,
  PlusIcon,
  SendIcon,
  Trash2Icon,
  UploadIcon,
  UsersIcon,
} from '../../icons';
import { Badge, ListHeader } from '../../components/record/Record';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/button-dialog';
import { CheckboxField, Field, Input, Textarea } from '../../components/ui/form-controls';
import { apiRequest } from '../../lib/format';
import { focusTo, useFocus } from '../../lib/focus';
import { Loading, dateRo, dateTimeRo } from '../procurement/ach-common';
import { useDocs } from './docs-common';
import './contracts.css';
import { sizeText, uploadFile } from '../../../lib/upload';

// 2.24.0 · Contractele și documentele clienților (echipa): contractele din șabloane cu revizii, actele adiționale la o
// revizie nouă, trimiterea în portal / pe e-mail, semnarea (în portal sau notată de echipă) și jurnalul; documentele
// încărcate de echipă sau de client (certificat CUI, contracte semnate, alte documente); punctele de lucru.

export var cdocApi = (path, body) => apiRequest('cdoc/' + path, body);
export var docFileUrl = (id, download) =>
  'api/cdoc/file?id=' + encodeURIComponent(id) + (download ? '&download=1' : '');
export var docPdfUrl = (id, download) =>
  'api/cdoc/pdf?id=' + encodeURIComponent(id) + (download ? '&download=1' : '');

var TONE = { draft: 'slate', sent: 'blue', viewed: 'amber', signed: 'green', cancelled: 'red' };
var EVENT = {
  uploaded: 'încărcat',
  issued: 'emis',
  sent: 'trimis',
  viewed: 'deschis de client',
  signed: 'semnat în portal',
  marked_signed: 'semnat (notat de echipă)',
  cancelled: 'anulat',
  updated: 'modificat',
};
var CHANNEL = { portal: 'în portal', email: 'pe e-mail' };

function useCdoc(path) {
  let [data, setData] = React.useState(null),
    [error, setError] = React.useState(''),
    load = React.useCallback(async () => {
      if (!path) return null;
      try {
        let d = await cdocApi(path);
        setData(d);
        setError('');
        return d;
      } catch (e) {
        setError(e.message);
        return null;
      }
    }, [path]);
  React.useEffect(() => {
    load();
  }, [load]);
  return [data, load, error];
}

async function act(fn, ok) {
  try {
    let r = await fn();
    ok && toast.success(typeof ok === 'function' ? ok(r) : ok);
    return r ?? true;
  } catch (e) {
    toast.error(e.message);
    return null;
  }
}

export function StatusBadge({ d }) {
  if (!d.status) return null;
  return (
    <Badge tone={TONE[d.status]} data-doc-status={d.status}>
      {d.statusName}
    </Badge>
  );
}

function eventText(e) {
  return (
    (EVENT[e.kind] || e.kind) +
    (e.channel ? ' ' + CHANNEL[e.channel] : '') +
    (e.to ? ' (' + e.to + ')' : '') +
    (e.note ? ' · ' + e.note : '') +
    (e.ip ? ' · IP ' + e.ip : '')
  );
}

function Events({ events }) {
  return (
    <ol className="cd-events" data-doc-events>
      {[...(events || [])].reverse().map((e, i) => (
        <li key={i}>
          <b>{dateTimeRo(e.at)}</b> · {eventText(e)}
          <small>{e.by?.name}</small>
        </li>
      ))}
    </ol>
  );
}

/** Dialogul „semnat pe hârtie”: cine a semnat pentru client și când. */
function MarkSigned({ doc, onClose, onDone }) {
  let [v, setV] = React.useState({
      name: '',
      role: '',
      date: new Date().toISOString().slice(0, 10),
      note: '',
    }),
    set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="admin-dialog cd-dialog">
        <DialogHeader>
          <DialogTitle>Semnat de client</DialogTitle>
          <DialogDescription>
            {doc.title} · semnat pe hârtie sau cu semnătură electronică în afara portalului
          </DialogDescription>
        </DialogHeader>
        <div className="cd-form">
          <Field label="Numele celui care a semnat">
            <Input aria-label="Numele semnatarului" value={v.name} onChange={set('name')} />
          </Field>
          <Field label="Funcția">
            <Input aria-label="Funcția semnatarului" value={v.role} onChange={set('role')} />
          </Field>
          <Field label="Data semnării">
            <Input aria-label="Data semnării" type="date" value={v.date} onChange={set('date')} />
          </Field>
          <Field label="Observații (ex. exemplarul scanat încărcat la documente)">
            <Input aria-label="Observații semnare" value={v.note} onChange={set('note')} />
          </Field>
        </div>
        <div className="flex-item-actions">
          <Button variant="outline" onClick={onClose}>
            Renunță
          </Button>
          <Button
            data-dialog-primary
            disabled={v.name.trim().length < 3}
            onClick={async () =>
              (await act(() => cdocApi('mark-signed', { id: doc.id, ...v }), 'Semnarea a fost notată.')) &&
              (onClose(), onDone())
            }
          >
            Salvează
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Rândul unui contract / act adițional, cu acțiunile lui. */
function GeneratedDoc({ d, canManage, onChanged }) {
  let [open, setOpen] = React.useState(false),
    [mark, setMark] = React.useState(false),
    live = !['signed', 'cancelled'].includes(d.status);
  return (
    <li className="cd-gen" data-generated-doc={d.id}>
      <div className="cd-gen-head">
        <FileTextIcon size={16} />
        <span>
          <b>{d.title}</b>
          <small>
            {dateRo(d.generated.date)} · revizia {d.generated.templateRev} a șablonului
            {d.generated.fromRev ? ' (de la revizia ' + d.generated.fromRev + ')' : ''}
            {d.signature &&
              ' · semnat de ' +
                d.signature.name +
                (d.signature.role ? ', ' + d.signature.role : '') +
                ' la ' +
                dateRo(d.signature.at) +
                (d.signature.by === 'portal' ? ' (în portal)' : ' (notat de echipă)')}
          </small>
        </span>
        <StatusBadge d={d} />
      </div>
      <div className="cd-actions">
        <a className="cc-link" href={docPdfUrl(d.id)} target="_blank" rel="noreferrer" data-doc-pdf>
          <EyeIcon size={13} /> PDF
        </a>
        {canManage && live && (
          <>
            <button
              type="button"
              className="cc-link"
              data-send-portal
              onClick={async () =>
                (await act(
                  () => cdocApi('send', { ids: [d.id], channel: 'portal' }),
                  (r) => (r.errors.length ? r.errors[0] : 'Trimis în portalul clientului.'),
                )) && onChanged()
              }
            >
              <SendIcon size={13} /> În portal
            </button>
            <button
              type="button"
              className="cc-link"
              data-send-email
              onClick={async () => {
                let r = await act(() => cdocApi('send', { ids: [d.id], channel: 'email' }));
                r &&
                  (r.errors.length
                    ? toast.error(r.errors[0])
                    : toast.success('Trimis pe e-mail și în portal.'));
                r && onChanged();
              }}
            >
              <MailIcon size={13} /> Pe e-mail
            </button>
            <button type="button" className="cc-link" data-mark-signed onClick={() => setMark(true)}>
              <PencilIcon size={13} /> Semnat pe hârtie
            </button>
            <button
              type="button"
              className="cc-link danger"
              onClick={async () => {
                let reason = window.prompt('Motivul anulării (rămâne în jurnal):', '');
                reason !== null &&
                  (await act(() => cdocApi('cancel', { id: d.id, reason }), 'Documentul a fost anulat.')) &&
                  onChanged();
              }}
            >
              Anulează
            </button>
          </>
        )}
        <button type="button" className="cc-link" aria-expanded={open} onClick={() => setOpen(!open)}>
          <ActivityIcon size={13} /> Jurnal ({d.events.length})
        </button>
      </div>
      {open && <Events events={d.events} />}
      {mark && <MarkSigned doc={d} onClose={() => setMark(false)} onDone={onChanged} />}
    </li>
  );
}

/** Încărcarea unui document (echipa): tipul, titlul, vizibil clientului. */
function UploadDoc({ clientId, types, onDone }) {
  let [type, setType] = React.useState('cui'),
    [title, setTitle] = React.useState(''),
    [visible, setVisible] = React.useState(true),
    [busy, setBusy] = React.useState(0),
    ref = React.useRef(null);
  async function upload(f) {
    setBusy(0.01);
    try {
      await uploadFile(
        f,
        { clientId, type, title, visible },
        (b) => cdocApi('upload', b),
        (p) => setBusy(Math.max(0.01, p)),
      );
      toast.success('Documentul a fost încărcat.');
      setTitle('');
      onDone();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(0);
    }
  }
  return (
    <div className="cd-upload" data-doc-upload>
      <select
        className="native-choice"
        aria-label="Tipul documentului"
        value={type}
        onChange={(e) => setType(e.target.value)}
      >
        {Object.entries(types)
          .filter(([k]) => k !== 'addendum')
          .map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
      </select>
      <Input
        aria-label="Titlul documentului"
        placeholder="Titlu (opțional; implicit numele fișierului)"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <CheckboxField checked={visible} onChange={setVisible}>
        Vizibil clientului în portal
      </CheckboxField>
      <input
        ref={ref}
        type="file"
        hidden
        accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx"
        onChange={(e) => (e.target.files?.[0] && upload(e.target.files[0]), (e.target.value = ''))}
      />
      <Button size="sm" disabled={busy > 0} onClick={() => ref.current?.click()}>
        <UploadIcon size={14} />
        {busy > 0 ? 'Se încarcă… ' + Math.round(busy * 100) + '%' : 'Încarcă document'}
      </Button>
    </div>
  );
}

/** Fișa clientului → „Documente”: contractul cu actele adiționale și documentele încărcate. */
export function ClientDocsPanel({ client, onChanged }) {
  let [data, load] = useCdoc('client?id=' + encodeURIComponent(client.id)),
    [tpl, setTpl] = React.useState(null),
    reload = async () => (await load(), onChanged?.());
  React.useEffect(() => {
    data?.canManage &&
      !tpl &&
      cdocApi('overview').then(
        (o) => setTpl(o.templates),
        () => {},
      );
  }, [data?.canManage]);
  if (!data) return <Loading />;
  let gen = data.docs.filter((d) => d.generated && d.status !== 'cancelled'),
    uploads = data.docs.filter((d) => !d.generated),
    published = (tpl || []).filter((t) => t.lastRev),
    contractTpl = gen.find((d) => d.type === 'contract')?.generated,
    behind =
      contractTpl &&
      published.find((t) => t.name === contractTpl.templateName && t.lastRev > (data.rev || 0));
  return (
    <div className="cd-client" data-client-docs>
      <section className="cd-block">
        <h4>
          Contract și acte adiționale
          {data.paymentDays != null && (
            <span className="cd-pay" data-pay-term>
              Termen de plată: <b>{data.paymentDays === 0 ? 'la livrare' : data.paymentDays + ' zile'}</b>
            </span>
          )}
        </h4>
        {gen.length ? (
          <ul className="cd-gen-list">
            {gen.map((d) => (
              <GeneratedDoc key={d.id} d={d} canManage={data.canManage} onChanged={reload} />
            ))}
          </ul>
        ) : (
          <p className="muted">
            Fără contract.{' '}
            {data.paymentDays == null
              ? 'Termenul de plată se stabilește în „Editează” (politica specială a clientului).'
              : ''}
          </p>
        )}
        {data.canManage && (
          <div className="cd-actions">
            {!data.contractId &&
              published.map((t) => (
                <Button
                  key={t.id}
                  size="sm"
                  data-issue-contract
                  onClick={async () =>
                    (await act(
                      () => cdocApi('contracts/issue', { templateId: t.id, clientIds: [client.id] }),
                      (r) =>
                        r.errors.length
                          ? r.errors[0]
                          : 'Contractul a fost generat (ciornă): verifică PDF-ul și trimite-l.',
                    )) && reload()
                  }
                >
                  <PlusIcon size={14} /> Generează contractul · {t.name} (rev. {t.lastRev})
                </Button>
              ))}
            {behind && (
              <Button
                size="sm"
                data-issue-addendum
                onClick={async () =>
                  (await act(
                    () => cdocApi('contracts/addenda', { templateId: behind.id, clientIds: [client.id] }),
                    (r) =>
                      r.made.length
                        ? 'Actul adițional a fost generat (ciornă).'
                        : 'Nu este nevoie de act adițional.',
                  )) && reload()
                }
              >
                <PlusIcon size={14} /> Act adițional pentru revizia {behind.lastRev}
              </Button>
            )}
            {!data.contractId && !published.length && tpl && (
              <small className="muted">
                Publică întâi o revizie a șablonului (Documente → Contracte → Șabloane).
              </small>
            )}
          </div>
        )}
      </section>
      <section className="cd-block">
        <h4>Documentele firmei</h4>
        <UploadDoc clientId={client.id} types={data.types} onDone={reload} />
        {uploads.length ? (
          <table className="client-table cd-table">
            <thead>
              <tr>
                <th>Document</th>
                <th>Tip</th>
                <th>Încărcat</th>
                <th>În portal</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {uploads.map((d) => (
                <tr key={d.id} data-uploaded-doc={d.id}>
                  <td>
                    <a href={docFileUrl(d.id)} target="_blank" rel="noreferrer" className="row-link">
                      <b>{d.title}</b>
                    </a>
                    <small>
                      {d.file?.name} · {d.file && sizeText(d.file.size)}
                    </small>
                  </td>
                  <td>{d.typeName}</td>
                  <td>
                    {dateRo(d.createdAt)}
                    <small>{d.byClient ? 'de client, în portal' : d.createdBy}</small>
                  </td>
                  <td>
                    {d.byClient ? (
                      <small className="cell-small">da (de la client)</small>
                    ) : (
                      <CheckboxField
                        checked={d.visible}
                        onChange={async (v) =>
                          (await act(() => cdocApi('doc/update', { id: d.id, visible: v }))) && reload()
                        }
                      >
                        vizibil
                      </CheckboxField>
                    )}
                  </td>
                  <td>
                    <div className="cd-actions">
                      <a className="cc-link" href={docFileUrl(d.id, true)} aria-label={'Descarcă ' + d.title}>
                        <DownloadIcon size={13} />
                      </a>
                      <button
                        type="button"
                        className="cc-link danger"
                        aria-label={'Șterge ' + d.title}
                        onClick={async () =>
                          window.confirm('Ștergi documentul „' + d.title + '”?') &&
                          (await act(
                            () => cdocApi('doc/delete', { id: d.id }),
                            'Documentul a fost șters.',
                          )) &&
                          reload()
                        }
                      >
                        <Trash2Icon size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="muted">Niciun document încărcat (certificat CUI, contract semnat, alte documente).</p>
        )}
      </section>
    </div>
  );
}

var blankPoint = () => ({
  id: '',
  name: '',
  street: '',
  city: '',
  county: '',
  postalCode: '',
  contactName: '',
  phone: '',
  notes: '',
});

/** Punctele de lucru ale clientului (le poate adăuga și clientul, din portal). */
export function WorkPointsPanel({ client, counties, onChanged }) {
  let [list, setList] = React.useState(client.workPoints || []),
    [edit, setEdit] = React.useState(null);
  React.useEffect(() => setList(client.workPoints || []), [client]);
  async function save(next) {
    let r = await act(
      () => cdocApi('workpoints', { clientId: client.id, workPoints: next }),
      'Punctele de lucru au fost salvate.',
    );
    r && (setList(r.workPoints), setEdit(null), onChanged?.());
  }
  let county = (id) => counties.find((c) => c.id === id)?.name || '';
  return (
    <div className="cd-points" data-work-points>
      {list.length ? (
        <ul className="cd-point-list">
          {list.map((w) => (
            <li key={w.id}>
              <MapPinIcon size={15} />
              <span>
                <b>{w.name}</b>
                <small>
                  {[w.street, w.city, county(w.county) && 'jud. ' + county(w.county), w.postalCode]
                    .filter(Boolean)
                    .join(', ')}
                  {(w.contactName || w.phone) && ' · ' + [w.contactName, w.phone].filter(Boolean).join(' · ')}
                  {w.createdBy === 'client' && ' · adăugat de client'}
                </small>
              </span>
              <button type="button" className="cc-link" onClick={() => setEdit({ ...blankPoint(), ...w })}>
                <PencilIcon size={13} /> Modifică
              </button>
              <button
                type="button"
                className="cc-link danger"
                aria-label={'Șterge ' + w.name}
                onClick={() =>
                  window.confirm('Ștergi punctul de lucru „' + w.name + '”?') &&
                  save(list.filter((x) => x.id !== w.id))
                }
              >
                <Trash2Icon size={13} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">Niciun punct de lucru. Clientul le poate adăuga și din portal (Contul meu).</p>
      )}
      <Button size="sm" variant="outline" data-add-point onClick={() => setEdit(blankPoint())}>
        <PlusIcon size={14} /> Punct de lucru
      </Button>
      {edit && (
        <Dialog open onOpenChange={(o) => !o && setEdit(null)}>
          <DialogContent className="admin-dialog cd-dialog">
            <DialogHeader>
              <DialogTitle>{edit.id ? 'Punct de lucru' : 'Punct de lucru nou'}</DialogTitle>
              <DialogDescription>{client.name}</DialogDescription>
            </DialogHeader>
            <div className="cd-form">
              {[
                ['name', 'Denumirea (ex. Depozit Buzău)'],
                ['street', 'Stradă, număr'],
                ['city', 'Localitate'],
              ].map(([k, l]) => (
                <Field key={k} label={l}>
                  <Input
                    aria-label={l}
                    value={edit[k]}
                    onChange={(e) => setEdit({ ...edit, [k]: e.target.value })}
                  />
                </Field>
              ))}
              <Field label="Județ">
                <select
                  className="native-choice"
                  aria-label="Județul punctului de lucru"
                  value={edit.county}
                  onChange={(e) => setEdit({ ...edit, county: e.target.value })}
                >
                  <option value="">Alege județul</option>
                  {counties.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              {[
                ['postalCode', 'Cod poștal (opțional)'],
                ['contactName', 'Persoana de contact (opțional)'],
                ['phone', 'Telefon (opțional)'],
                ['notes', 'Indicații (program, rampă…)'],
              ].map(([k, l]) => (
                <Field key={k} label={l}>
                  <Input
                    aria-label={l}
                    value={edit[k]}
                    onChange={(e) => setEdit({ ...edit, [k]: e.target.value })}
                  />
                </Field>
              ))}
            </div>
            <div className="flex-item-actions">
              <Button variant="outline" onClick={() => setEdit(null)}>
                Renunță
              </Button>
              <Button
                data-dialog-primary
                disabled={!edit.name.trim() || !edit.street.trim() || !edit.city.trim() || !edit.county}
                onClick={() =>
                  save(
                    edit.id
                      ? list.map((x) => (x.id === edit.id ? edit : x))
                      : [...list, { ...edit, id: undefined }],
                  )
                }
              >
                Salvează
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

// ——— Documente → Contracte ———————————————————————————————————————————————————————————————————————————

function TemplateEditor({ tpl, fields, onClose, onSaved }) {
  let [v, setV] = React.useState(() => ({
      name: tpl?.name || 'Contract de vânzare-cumpărare',
      title: tpl?.draft.title || 'Contract de vânzare-cumpărare',
      intro: tpl?.draft.intro || '',
      articles: (tpl?.draft.articles || []).map((a) => ({ ...a })),
    })),
    [busy, setBusy] = React.useState(false),
    [note, setNote] = React.useState(''),
    [publishing, setPublishing] = React.useState(false),
    [cur, setCur] = React.useState(tpl),
    setArt = (i, k, x) =>
      setV((s) => ({ ...s, articles: s.articles.map((a, j) => (j === i ? { ...a, [k]: x } : a)) })),
    move = (i, d) =>
      setV((s) => {
        let a = [...s.articles];
        [a[i], a[i + d]] = [a[i + d], a[i]];
        return { ...s, articles: a };
      }),
    // 2.24.0: fără modificări față de ultima revizie publicată → nu e nimic de publicat
    last = cur?.revisions?.[cur.revisions.length - 1],
    key = (x) =>
      JSON.stringify([
        (x.title || '').trim(),
        (x.intro || '').trim(),
        (x.articles || [])
          .filter((a) => (a.title || '').trim() || (a.text || '').trim())
          .map((a) => [(a.title || '').trim(), (a.text || '').trim()]),
      ]),
    unchanged = !!last && key(last) === key(v);
  async function save() {
    setBusy(true);
    let r = await act(
      () => cdocApi('template/save', { id: cur?.id, ...v }),
      'Ciorna șablonului a fost salvată.',
    );
    setBusy(false);
    r && (setCur(r.template), onSaved());
    return r;
  }
  async function publish() {
    let saved = await save();
    if (!saved) return;
    let r = await act(
      () => cdocApi('template/publish', { id: saved.template.id, note }),
      (x) => 'Revizia ' + x.template.lastRev + ' a fost publicată.',
    );
    r && (setCur(r.template), setPublishing(false), setNote(''), onSaved());
  }
  return (
    <div className="cd-editor" data-contract-editor>
      <div className="cd-editor-head">
        <Button variant="outline" size="sm" onClick={onClose}>
          ← Șabloanele
        </Button>
        <h3>{v.name}</h3>
        <span className="cd-editor-actions">
          <Button size="sm" variant="outline" disabled={busy} onClick={save} data-template-save>
            Salvează ciorna
          </Button>
          {cur && (
            <a
              className="cc-link"
              href={'api/cdoc/template/pdf?id=' + cur.id}
              target="_blank"
              rel="noreferrer"
              data-template-pdf
            >
              <EyeIcon size={13} /> PDF exemplu (ciorna)
            </a>
          )}
          <Button
            size="sm"
            disabled={busy || unchanged}
            title={
              unchanged ? 'Textul este la fel cu revizia ' + last.rev + ': nimic de publicat.' : undefined
            }
            onClick={() => setPublishing(true)}
            data-template-publish
          >
            {unchanged ? 'Publicat · revizia ' + last.rev : 'Publică revizia ' + ((cur?.lastRev || 0) + 1)}
          </Button>
        </span>
      </div>
      <p className="help-text">
        Un singur font, ca în celelalte documente; îngroșate sunt doar titlurile articolelor. Paragrafele se
        despart printr-un rând gol; un rând care începe cu „- ” devine listă. Câmpurile automate se scriu
        între acolade duble, ex. {'{{termenPlata}}'}.
      </p>
      <details className="cd-fields" data-template-fields>
        <summary>Câmpurile automate ({Object.keys(fields || {}).length})</summary>
        <p className="help-text">
          {Object.entries(fields || {}).map(([k, l]) => (
            <code key={k} title={l}>
              {'{{' + k + '}}'}
            </code>
          ))}
        </p>
      </details>
      <div className="cd-form two">
        <Field label="Denumirea șablonului (în listă)">
          <Input
            aria-label="Denumirea șablonului"
            value={v.name}
            onChange={(e) => setV({ ...v, name: e.target.value })}
          />
        </Field>
        <Field label="Titlul documentului">
          <Input
            aria-label="Titlul contractului"
            value={v.title}
            onChange={(e) => setV({ ...v, title: e.target.value })}
          />
        </Field>
      </div>
      <Field label="Preambulul (părțile)">
        <Textarea
          aria-label="Preambulul"
          rows={5}
          value={v.intro}
          onChange={(e) => setV({ ...v, intro: e.target.value })}
        />
      </Field>
      <ol className="cd-articles">
        {v.articles.map((a, i) => (
          <li key={a.id || i} data-article={i + 1}>
            <div className="cd-article-head">
              <b>Art. {i + 1}.</b>
              <Input
                aria-label={'Titlul articolului ' + (i + 1)}
                value={a.title}
                onChange={(e) => setArt(i, 'title', e.target.value)}
              />
              <button
                type="button"
                className="cc-link"
                disabled={i === 0}
                aria-label="Mută în sus"
                onClick={() => move(i, -1)}
              >
                <ArrowUpIcon size={13} />
              </button>
              <button
                type="button"
                className="cc-link"
                disabled={i === v.articles.length - 1}
                aria-label="Mută în jos"
                onClick={() => move(i, 1)}
              >
                <ArrowDownIcon size={13} />
              </button>
              <button
                type="button"
                className="cc-link danger"
                aria-label={'Scoate articolul ' + (i + 1)}
                onClick={() => setV((s) => ({ ...s, articles: s.articles.filter((_, j) => j !== i) }))}
              >
                <Trash2Icon size={13} />
              </button>
            </div>
            <Textarea
              aria-label={'Textul articolului ' + (i + 1)}
              rows={Math.min(10, Math.max(3, Math.ceil((a.text || '').length / 110)))}
              value={a.text}
              onChange={(e) => setArt(i, 'text', e.target.value)}
            />
          </li>
        ))}
      </ol>
      <Button
        size="sm"
        variant="outline"
        onClick={() => setV((s) => ({ ...s, articles: [...s.articles, { id: '', title: '', text: '' }] }))}
      >
        <PlusIcon size={14} /> Articol
      </Button>
      {cur?.revisions?.length > 0 && (
        <section className="cd-revs" data-template-revisions>
          <h4>Reviziile publicate</h4>
          <table className="client-table">
            <thead>
              <tr>
                <th>Revizia</th>
                <th>Publicată</th>
                <th>Ce s-a schimbat</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {[...cur.revisions].reverse().map((r) => (
                <tr key={r.rev}>
                  <td>
                    <b>{r.rev}</b>
                  </td>
                  <td>
                    {dateTimeRo(r.publishedAt)}
                    <small>{r.by?.name}</small>
                  </td>
                  <td>
                    {r.note}
                    <small>
                      {[
                        r.changes.added.length && r.changes.added.length + ' articole noi',
                        r.changes.changed.length && r.changes.changed.length + ' modificate',
                        r.changes.removed.length && r.changes.removed.length + ' scoase',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </small>
                  </td>
                  <td>
                    <a
                      className="cc-link"
                      href={'api/cdoc/template/pdf?id=' + cur.id + '&rev=' + r.rev}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <EyeIcon size={13} /> PDF
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {publishing && (
        <Dialog open onOpenChange={(o) => !o && setPublishing(false)}>
          <DialogContent className="admin-dialog cd-dialog">
            <DialogHeader>
              <DialogTitle>Publică revizia {(cur?.lastRev || 0) + 1}</DialogTitle>
              <DialogDescription>
                {cur?.lastRev
                  ? 'Clienții cu contract pe o revizie mai veche vor primi un act adițional (îl generezi din lista contractelor).'
                  : 'Prima revizie: din ea se generează contractele clienților.'}
              </DialogDescription>
            </DialogHeader>
            <Field
              label={
                cur?.lastRev ? 'Ce se schimbă (apare în istoric și în actul adițional)' : 'Notă (opțional)'
              }
            >
              <Textarea
                aria-label="Nota reviziei"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </Field>
            <div className="flex-item-actions">
              <Button variant="outline" onClick={() => setPublishing(false)}>
                Renunță
              </Button>
              <Button
                data-dialog-primary
                disabled={busy || (!!cur?.lastRev && !note.trim())}
                onClick={publish}
              >
                Publică
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function ContractsList({ data, reload, go }) {
  let [q, setQ] = React.useState(''),
    [tplId, setTplId] = React.useState(''),
    [busy, setBusy] = React.useState(false),
    published = data.templates.filter((t) => t.lastRev),
    tpl = published.find((t) => t.id === tplId) || published[0],
    rows = data.rows.filter((r) => !q || (r.name + ' ' + r.cui).toLowerCase().includes(q.toLowerCase())),
    withoutContract = data.rows.filter((r) => r.paymentDays != null && !r.contract).length,
    behind = data.rows.filter((r) => r.behind).length,
    drafts = data.rows.flatMap((r) => r.open.filter((d) => d.status === 'draft').map((d) => d.id));
  async function bulk(fn, ok) {
    setBusy(true);
    let r = await act(fn, ok);
    setBusy(false);
    r && reload();
  }
  return (
    <section className="panel ach-list" data-contracts-list>
      <ListHeader
        icon={FileTextIcon}
        tone="brand"
        title="Contractele clienților"
        count={rows.length}
        unit={['client', 'clienți']}
        sort="nume"
      >
        <Input
          className="rec-search"
          placeholder="Caută client sau CUI…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Caută client"
        />
      </ListHeader>
      {data.canManage && (
        <div className="cd-bulk">
          {published.length > 1 && (
            <select
              className="native-choice"
              aria-label="Șablonul"
              value={tpl?.id || ''}
              onChange={(e) => setTplId(e.target.value)}
            >
              {published.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} · rev. {t.lastRev}
                </option>
              ))}
            </select>
          )}
          {!published.length ? (
            <small className="muted">
              Publică întâi revizia 1 a șablonului (fila „Șabloane”), după verificare.
            </small>
          ) : (
            <>
              <Button
                size="sm"
                disabled={busy || !withoutContract}
                data-bulk-issue
                onClick={() =>
                  bulk(
                    () => cdocApi('contracts/issue', { templateId: tpl.id }),
                    (r) =>
                      r.made.length +
                      ' contracte generate (ciorne): verifică-le și trimite-le.' +
                      (r.errors.length ? ' ' + r.errors[0] : ''),
                  )
                }
              >
                <PlusIcon size={14} /> Contracte pentru clienții cu termen de plată ({withoutContract})
              </Button>
              <Button
                size="sm"
                disabled={busy || !behind}
                data-bulk-addenda
                onClick={() =>
                  bulk(
                    () => cdocApi('contracts/addenda', { templateId: tpl.id }),
                    (r) => r.made.length + ' acte adiționale generate (ciorne).',
                  )
                }
              >
                <PlusIcon size={14} /> Acte adiționale pentru revizia {tpl.lastRev} ({behind})
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy || !drafts.length}
                data-bulk-send
                onClick={() =>
                  bulk(
                    () => cdocApi('send', { ids: drafts, channel: 'portal' }),
                    (r) =>
                      r.sent.length +
                      ' documente trimise în portal.' +
                      (r.errors.length ? ' ' + r.errors.length + ' cu erori: ' + r.errors[0] : ''),
                  )
                }
              >
                <SendIcon size={14} /> Trimite ciornele în portal ({drafts.length})
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy || !drafts.length}
                onClick={() =>
                  bulk(
                    () => cdocApi('send', { ids: drafts, channel: 'email' }),
                    (r) =>
                      r.sent.length +
                      ' documente trimise pe e-mail.' +
                      (r.errors.length ? ' ' + r.errors.length + ' cu erori: ' + r.errors[0] : ''),
                  )
                }
              >
                <MailIcon size={14} /> Pe e-mail ({drafts.length})
              </Button>
            </>
          )}
        </div>
      )}
      <table className="ach-table cd-overview">
        <thead>
          <tr>
            <th>Client</th>
            <th>Termen de plată</th>
            <th>Contract</th>
            <th>Revizia</th>
            <th>De semnat</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.clientId} data-contract-row={r.clientId}>
              <td>
                <button
                  type="button"
                  className="row-link"
                  onClick={() => focusTo(go, 'clients', { clientId: r.clientId, tab: 'docs' })}
                >
                  <b>{r.name}</b>
                </button>
                <small>
                  {r.cui}
                  {r.portal ? ' · cont în portal' : ' · fără cont în portal'}
                </small>
              </td>
              <td>
                {r.paymentDays == null ? (
                  <small className="cell-small">neagreat</small>
                ) : (
                  <b>{r.paymentDays === 0 ? 'la livrare' : r.paymentDays + ' zile'}</b>
                )}
              </td>
              <td>
                {r.contract ? (
                  <>
                    <a className="row-link" href={docPdfUrl(r.contract.id)} target="_blank" rel="noreferrer">
                      {r.contract.generated.number}
                    </a>{' '}
                    <StatusBadge d={r.contract} />
                    {r.addenda.length > 0 && (
                      <small>
                        {r.addenda.length} {r.addenda.length === 1 ? 'act adițional' : 'acte adiționale'} ·{' '}
                        {r.addenda.filter((a) => a.status === 'signed').length} semnate
                      </small>
                    )}
                  </>
                ) : (
                  <small className="cell-small">fără contract</small>
                )}
              </td>
              <td>
                {r.rev ?? '—'}
                {r.behind && (
                  <Badge tone="amber" data-behind>
                    act adițional necesar
                  </Badge>
                )}
              </td>
              <td>
                {r.open.length ? (
                  r.open.map((d) => (
                    <small key={d.id} className="cell-small">
                      {d.title} · {data.status[d.status]}
                    </small>
                  ))
                ) : (
                  <small className="cell-small">—</small>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="panel-pad cd-numbering">
        <NumberingForm cfg={data.cfg} canManage={data.canManage} onSaved={reload} />
      </div>
    </section>
  );
}

function NumberingForm({ cfg, canManage, onSaved }) {
  let [v, setV] = React.useState({ prefix: cfg.prefix, next: String(cfg.next) });
  return (
    <div className="cd-form two">
      <Field label="Prefixul contractelor">
        <Input
          aria-label="Prefixul contractelor"
          disabled={!canManage}
          value={v.prefix}
          onChange={(e) => setV({ ...v, prefix: e.target.value })}
        />
      </Field>
      <Field label="Numărul următor">
        <Input
          aria-label="Numărul următor"
          disabled={!canManage}
          inputMode="numeric"
          value={v.next}
          onChange={(e) => setV({ ...v, next: e.target.value })}
        />
      </Field>
      {canManage && (
        <Button
          size="sm"
          variant="outline"
          onClick={async () =>
            (await act(
              () => cdocApi('settings', { prefix: v.prefix, next: +v.next }),
              'Numerotarea a fost salvată.',
            )) && onSaved()
          }
        >
          Salvează numerotarea
        </Button>
      )}
    </div>
  );
}

function TemplatesList({ data, reload }) {
  let [open, setOpen] = React.useState(null);
  if (open)
    return (
      <section className="panel panel-pad">
        <TemplateEditor
          key={open.id || 'nou'}
          tpl={open.id ? data.templates.find((t) => t.id === open.id) : null}
          fields={data.fields}
          onClose={() => (setOpen(null), reload())}
          onSaved={reload}
        />
      </section>
    );
  return (
    <section className="panel ach-list" data-contract-templates>
      <ListHeader
        icon={LayersIcon}
        tone="slate"
        title="Șabloanele de contract"
        count={data.templates.length}
        unit={['șablon', 'șabloane']}
        actions={
          data.canManage && (
            <Button size="sm" variant="outline" onClick={() => setOpen({})}>
              <PlusIcon size={14} /> Șablon nou
            </Button>
          )
        }
      />
      <table className="ach-table">
        <thead>
          <tr>
            <th>Șablon</th>
            <th>Revizia publicată</th>
            <th>Ciorna</th>
          </tr>
        </thead>
        <tbody>
          {data.templates.map((t) => (
            <tr key={t.id} data-template={t.id}>
              <td>
                <button
                  type="button"
                  className="row-link"
                  onClick={() => data.canManage && setOpen({ id: t.id })}
                >
                  <b>{t.name}</b>
                </button>
                <small>{t.draft.articles.length} articole</small>
              </td>
              <td>
                {t.lastRev ? (
                  <>
                    revizia <b>{t.lastRev}</b>
                    <small>{dateRo(t.revisions[t.revisions.length - 1].publishedAt)}</small>
                  </>
                ) : (
                  <Badge tone="amber">nepublicat · de verificat</Badge>
                )}
              </td>
              <td>
                {t.draftChanged ? (
                  <Badge tone="blue">modificări nepublicate</Badge>
                ) : (
                  <small className="cell-small">la fel ca revizia</small>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="help-text panel-pad">
        Textul de pornire este un model: verificați-l (eventual cu un jurist) înainte de a publica revizia 1.
        După publicare, fiecare modificare devine o revizie nouă, iar clienții cu contract primesc act
        adițional.
      </p>
    </section>
  );
}

function Journal() {
  let [data] = useCdoc('journal'),
    [q, setQ] = React.useState(''),
    rows = (data?.events || []).filter(
      (e) => !q || JSON.stringify(e).toLowerCase().includes(q.toLowerCase()),
    );
  return (
    <section className="panel ach-list" data-contracts-journal>
      <ListHeader
        icon={ActivityIcon}
        tone="slate"
        title="Jurnalul contractelor și documentelor"
        count={data ? rows.length : null}
        unit={['eveniment', 'evenimente']}
        sort="dată"
      >
        <Input
          className="rec-search"
          placeholder="Caută client, document, persoană…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Caută în jurnal"
        />
      </ListHeader>
      {!data ? (
        <Loading />
      ) : (
        <table className="ach-table">
          <thead>
            <tr>
              <th>Când</th>
              <th>Client</th>
              <th>Document</th>
              <th>Ce s-a întâmplat</th>
              <th>Cine</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e, i) => (
              <tr key={i}>
                <td>{dateTimeRo(e.at)}</td>
                <td>{e.client}</td>
                <td>{e.title}</td>
                <td>{eventText(e)}</td>
                <td>
                  {e.by?.name}
                  <small className="cell-small">
                    {e.by?.kind === 'client' ? 'portalul clienților' : 'echipa ELECTRIC'}
                  </small>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export function ContractsView() {
  let { go } = useDocs(),
    [data, reload, error] = useCdoc('overview'),
    [tab, setTab] = React.useState('list');
  useFocus('doc-contracts', (t) => t.tab && setTab(t.tab));
  if (error) return <p className="error-banner">{error}</p>;
  if (!data) return <Loading />;
  return (
    <div className="cd-page" data-contracts-page>
      <div className="client-tabs cd-tabs" role="tablist">
        {[
          ['list', 'Contracte'],
          ['templates', 'Șabloane și revizii'],
          ['journal', 'Jurnal'],
        ].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>
            {l}
          </button>
        ))}
      </div>
      {tab === 'list' && <ContractsList data={data} reload={reload} go={go} />}
      {tab === 'templates' && <TemplatesList data={data} reload={reload} />}
      {tab === 'journal' && <Journal />}
    </div>
  );
}

/** Documente → Documentele clienților: tot ce s-a încărcat (de echipă sau de clienți), pe tipuri. */
export function ClientDocsView() {
  let { go } = useDocs(),
    [data] = useCdoc('all'),
    [q, setQ] = React.useState(''),
    [type, setType] = React.useState('');
  if (!data) return <Loading />;
  let rows = data.docs.filter(
    (d) =>
      (!type || d.type === type) &&
      (!q || (d.client + ' ' + d.title + ' ' + (d.file?.name || '')).toLowerCase().includes(q.toLowerCase())),
  );
  return (
    <section className="panel ach-list" data-client-docs-all>
      <ListHeader
        icon={UsersIcon}
        tone="teal"
        title="Documentele clienților"
        count={rows.length}
        unit={['document', 'documente']}
        sort="dată"
      >
        <Input
          className="rec-search"
          placeholder="Caută client sau document…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Caută documente"
        />
        <select
          className="native-choice"
          aria-label="Tipul documentului"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option value="">Toate tipurile</option>
          {Object.entries(data.types).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
      </ListHeader>
      <table className="ach-table">
        <thead>
          <tr>
            <th>Client</th>
            <th>Document</th>
            <th>Tip</th>
            <th>Stare</th>
            <th>Data</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((d) => (
            <tr key={d.id}>
              <td>
                <button
                  type="button"
                  className="row-link"
                  onClick={() => focusTo(go, 'clients', { clientId: d.clientId, tab: 'docs' })}
                >
                  {d.client}
                </button>
              </td>
              <td>
                <a
                  className="row-link"
                  href={d.generated ? docPdfUrl(d.id) : docFileUrl(d.id)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <b>{d.title}</b>
                </a>
                <small>
                  {d.byClient
                    ? 'încărcat de client în portal'
                    : d.generated
                      ? 'generat din șablon'
                      : d.createdBy}
                </small>
              </td>
              <td>{d.typeName}</td>
              <td>
                {d.status ? (
                  <StatusBadge d={d} />
                ) : d.visible ? (
                  <small className="cell-small">vizibil clientului</small>
                ) : (
                  <small className="cell-small">intern</small>
                )}
              </td>
              <td>{dateRo(d.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

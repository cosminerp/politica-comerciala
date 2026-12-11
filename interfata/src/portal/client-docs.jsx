import * as React from 'react';
import { portalApi } from './api';
import { date } from './format';
import { CheckIcon, CloseIcon, DownloadIcon, FileIcon, PlusIcon, ShieldIcon, TrashIcon } from './icons';
import { DocumentsPage } from './documents';
import { sizeText, uploadFile } from '../lib/upload';

// 2.24.0 · Portalul clienților → „Documente”: contractul și actele adiționale (citire și semnare în portal), documentele
// firmei (certificatul CUI, contracte semnate, alte documente — încărcate de client sau de ELECTRIC) și documentația
// tehnică a produselor ofertate. Termenul de plată agreat apare evidențiat; punctele de lucru se adaugă din „Contul meu”.

var docUrl = (kind, id, download) =>
  '../api/portal/docs/' + kind + '/' + encodeURIComponent(id) + (download ? '?download=1' : '');

export function paymentText(days) {
  if (days == null) return '';
  if (days === 0) return 'la livrare';
  return days + (days === 1 ? ' zi' : days < 20 ? ' zile' : ' de zile');
}

/** Termenul de plată agreat, evidențiat (pagina de start, Documente, Contul meu). */
export function PaymentTerm({ days, note, compact }) {
  if (days == null) return null;
  return (
    <div className={'p-payterm' + (compact ? ' compact' : '')} data-payment-term>
      <span className="p-payterm-label">Termen de plată agreat</span>
      <b>{paymentText(days)}</b>
      <small>
        {days === 0 ? 'plata la livrare' : 'de la data facturii'}
        {note ? ' · ' + note : ''}
      </small>
    </div>
  );
}

function SignDialog({ doc, me, onClose, onSigned }) {
  let [name, setName] = React.useState(me.profile.contactName || ''),
    [role, setRole] = React.useState(''),
    [accept, setAccept] = React.useState(false),
    [opened, setOpened] = React.useState(false),
    [busy, setBusy] = React.useState(false),
    [error, setError] = React.useState('');
  async function sign(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await portalApi('docs/sign', { id: doc.id, name, role, accept });
      onSigned();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="p-modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form
        className="p-modal s-modal p-sign"
        role="dialog"
        aria-modal="true"
        aria-label={'Semnare · ' + doc.title}
        onSubmit={sign}
      >
        <div className="p-modal-bar">
          <button
            className="p-btn p-bar-save"
            disabled={busy || !accept || name.trim().length < 3}
            aria-hidden="true"
            tabIndex={-1}
          >
            <CheckIcon size={15} /> Semnează
          </button>
          <button type="button" className="p-icon-btn p-modal-close" onClick={onClose} aria-label="Închide">
            <CloseIcon />
          </button>
        </div>
        <span className="p-eyebrow">Semnare în portal</span>
        <h2>{doc.title}</h2>
        <p className="p-muted">
          Citiți documentul, apoi semnați în numele firmei {me.client.name}. Semnarea electronică în portal
          are aceeași valoare ca semnătura olografă (prevăzută în contract); se păstrează numele, data, adresa
          IP și amprenta documentului.
        </p>
        <a
          className="p-btn wide"
          href={docUrl('pdf', doc.id)}
          target="_blank"
          rel="noreferrer"
          onClick={() => setOpened(true)}
          data-sign-read
        >
          <FileIcon size={16} /> Citește documentul (PDF)
        </a>
        <div className="p-two-fields">
          <label className="p-field">
            <span>Numele persoanei care semnează</span>
            <input
              aria-label="Numele semnatarului"
              required
              minLength={3}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="p-field">
            <span>Funcția (ex. Administrator)</span>
            <input
              aria-label="Funcția semnatarului"
              maxLength={120}
              value={role}
              onChange={(e) => setRole(e.target.value)}
            />
          </label>
        </div>
        <label className="p-check">
          <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
          <span className="p-check-box">
            <CheckIcon size={14} />
          </span>
          <span>
            Am citit {doc.type === 'addendum' ? 'actul adițional' : 'contractul'} și sunt de acord cu el, în
            numele firmei {me.client.name}.
          </span>
        </label>
        {!opened && <p className="p-muted small">Recomandăm să deschideți documentul înainte de semnare.</p>}
        {error && <p className="p-error">{error}</p>}
        <div className="s-modal-actions">
          <button type="button" className="p-btn" onClick={onClose}>
            Renunță
          </button>
          <button
            className="p-btn primary"
            disabled={busy || !accept || name.trim().length < 3}
            data-sign-submit
          >
            <CheckIcon size={16} /> {busy ? 'Se semnează…' : 'Semnează'}
          </button>
        </div>
      </form>
    </div>
  );
}

var STATUS_TONE = { sent: 'warn', viewed: 'warn', signed: 'ok' };

function UploadForm({ types, clientTypes, onDone, notify }) {
  let [type, setType] = React.useState(clientTypes[0]),
    [title, setTitle] = React.useState(''),
    [busy, setBusy] = React.useState(0),
    ref = React.useRef(null);
  async function upload(f) {
    setBusy(0.01);
    try {
      if (f.size > 30 * 1024 * 1024) throw new Error('Fișierul depășește 30 MB.');
      await uploadFile(
        f,
        { type, title },
        (b) => portalApi('docs/upload', b),
        (p) => setBusy(Math.max(0.01, p)),
      );
      setTitle('');
      notify('Documentul a fost încărcat. Echipa ELECTRIC îl vede în fișa firmei.');
      onDone();
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setBusy(0);
    }
  }
  return (
    <div className="p-upload" data-portal-upload>
      <label className="p-field">
        <span>Tipul documentului</span>
        <select
          className="p-select"
          aria-label="Tipul documentului"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          {clientTypes.map((k) => (
            <option key={k} value={k}>
              {k === 'contract' ? 'Contract semnat (scanat)' : types[k]}
            </option>
          ))}
        </select>
      </label>
      <label className="p-field">
        <span>Titlu (opțional)</span>
        <input
          aria-label="Titlul documentului"
          maxLength={200}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="ex. Certificat de înregistrare 2026"
        />
      </label>
      <input
        ref={ref}
        type="file"
        hidden
        accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx"
        onChange={(e) => (e.target.files?.[0] && upload(e.target.files[0]), (e.target.value = ''))}
      />
      <button
        type="button"
        className="p-btn primary"
        disabled={busy > 0}
        onClick={() => ref.current?.click()}
        data-portal-upload-btn
      >
        <PlusIcon size={16} />{' '}
        {busy > 0 ? 'Se încarcă… ' + Math.round(busy * 100) + '%' : 'Încarcă documentul'}
      </button>
      <small className="p-muted">PDF, imagini (JPG, PNG), Word sau Excel · maximum 30 MB.</small>
    </div>
  );
}

/** Pagina „Documente” a portalului: contracte, documentele firmei, documentația tehnică. */
export function CompanyDocsPage({ me, notify, reload }) {
  let [data, setData] = React.useState(null),
    [error, setError] = React.useState(''),
    [tab, setTab] = React.useState(() =>
      window.location.hash.includes('documentatie') ? 'tech' : 'contracts',
    ),
    [sign, setSign] = React.useState(null),
    load = React.useCallback(() => portalApi('docs').then(setData, (e) => setError(e.message)), []);
  React.useEffect(() => {
    load();
  }, [load]);
  let gen = (data?.docs || []).filter((d) => d.generated),
    files = (data?.docs || []).filter((d) => !d.generated);
  return (
    <div className="p-wrap">
      <div className="p-pagehead">
        <div className="p-pagehead-main">
          <span className="p-pagehead-icon" aria-hidden="true">
            <ShieldIcon size={18} />
          </span>
          <span className="p-eyebrow">Documente</span>
          <h1>{tab === 'tech' ? 'Documentația produselor' : 'Documentele firmei'}</h1>
          <p>
            Contractul și actele adiționale, documentele firmei și documentația tehnică a produselor ofertate.
          </p>
        </div>
      </div>
      {data && <PaymentTerm days={data.payment.days} note={data.payment.note} />}
      <div className="p-tabs" role="tablist">
        {[
          ['contracts', 'Contracte', data?.toSign ? data.toSign : null],
          ['files', 'Documentele firmei', files.length || null],
          ['tech', 'Documentație tehnică', null],
        ].map(([k, l, n]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            data-docs-tab={k}
          >
            {l}
            {n ? <b className="p-badge">{n}</b> : null}
          </button>
        ))}
      </div>
      {error && <p className="p-error">{error}</p>}
      {!data && !error && <p className="p-muted">Se încarcă…</p>}
      {data && tab === 'contracts' && (
        <section className="p-card p-pad p-docs" data-portal-contracts>
          <h2>Contract și acte adiționale</h2>
          {gen.length ? (
            <ul className="p-offer-list big">
              {gen.map((d) => (
                <li key={d.id} data-portal-contract={d.id}>
                  <span className="p-offer-icon">
                    <FileIcon size={18} />
                  </span>
                  <span>
                    <b>{d.title}</b>
                    <small>
                      {date(d.generated.date)}
                      {d.signature
                        ? ' · semnat de ' +
                          d.signature.name +
                          ' la ' +
                          date(d.signature.at) +
                          (d.signature.by === 'portal' ? ' (în portal)' : '')
                        : ''}
                    </small>
                    <em className={'p-chip ' + (STATUS_TONE[d.status] || '')}>
                      {d.status === 'signed' ? 'Semnat' : 'De semnat'}
                    </em>
                  </span>
                  <span className="p-doc-actions">
                    <a className="p-btn small" href={docUrl('pdf', d.id)} target="_blank" rel="noreferrer">
                      Vezi
                    </a>
                    {d.status !== 'signed' && (
                      <button
                        type="button"
                        className="p-btn small primary"
                        onClick={() => setSign(d)}
                        data-sign-open
                      >
                        Semnează
                      </button>
                    )}
                    <a
                      className="p-icon-btn"
                      href={docUrl('pdf', d.id, true)}
                      aria-label={'Descarcă ' + d.title}
                    >
                      <DownloadIcon />
                    </a>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-muted">
              Nu aveți încă un contract în portal. Consultantul ELECTRIC vi-l trimite aici pentru semnare.
            </p>
          )}
        </section>
      )}
      {data && tab === 'files' && (
        <section className="p-card p-pad p-docs" data-portal-files>
          <h2>Documentele firmei</h2>
          <p className="p-muted">
            Încărcați certificatul de înregistrare (CUI), contractul semnat sau alte documente; le vedeți aici
            și pe cele trimise de ELECTRIC.
          </p>
          <UploadForm types={data.types} clientTypes={data.clientTypes} notify={notify} onDone={load} />
          {files.length > 0 && (
            <ul className="p-offer-list">
              {files.map((d) => (
                <li key={d.id} data-portal-file={d.id}>
                  <span className="p-offer-icon">
                    <FileIcon size={18} />
                  </span>
                  <span>
                    <b>{d.title}</b>
                    <small>
                      {d.typeName} · {date(d.createdAt)} ·{' '}
                      {d.own ? 'încărcat de dumneavoastră' : 'de la ELECTRIC'}
                      {d.file ? ' · ' + sizeText(d.file.size) : ''}
                    </small>
                  </span>
                  <span className="p-doc-actions">
                    <a className="p-btn small" href={docUrl('file', d.id)} target="_blank" rel="noreferrer">
                      Vezi
                    </a>
                    {d.own && (
                      <button
                        type="button"
                        className="p-icon-btn"
                        aria-label={'Șterge ' + d.title}
                        onClick={async () => {
                          try {
                            await portalApi('docs/delete', { id: d.id });
                            notify('Documentul a fost șters.');
                            load();
                          } catch (e) {
                            notify(e.message, 'error');
                          }
                        }}
                      >
                        <TrashIcon />
                      </button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      {tab === 'tech' && <DocumentsPage embedded />}
      {sign && (
        <SignDialog
          doc={sign}
          me={me}
          onClose={() => setSign(null)}
          onSigned={() => {
            setSign(null);
            notify('Mulțumim! Documentul a fost semnat.');
            load();
            reload?.();
          }}
        />
      )}
    </div>
  );
}

var blank = () => ({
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

/** „Contul meu” → punctele de lucru (depozite, magazine, fabrici): le adaugă și le modifică clientul. */
export function WorkPointsCard({ me, notify, reload }) {
  let [list, setList] = React.useState(me.profile.workPoints || []),
    [edit, setEdit] = React.useState(null),
    [busy, setBusy] = React.useState(false),
    counties = me.counties,
    county = (id) => counties.find((c) => c.id === id)?.name || '';
  React.useEffect(() => setList(me.profile.workPoints || []), [me]);
  async function save(next) {
    setBusy(true);
    try {
      let r = await portalApi('workpoints', { workPoints: next });
      setList(r.workPoints);
      setEdit(null);
      notify('Punctele de lucru au fost salvate.');
      reload?.();
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setBusy(false);
    }
  }
  let set = (k) => (e) => setEdit({ ...edit, [k]: e.target.value }),
    ok = edit && edit.name.trim() && edit.street.trim() && edit.city.trim() && edit.county;
  return (
    <section className="p-card p-pad" data-portal-workpoints>
      <div className="p-company-card-head">
        <h2>Puncte de lucru</h2>
        {!edit && (
          <button className="p-btn small" onClick={() => setEdit(blank())} data-add-workpoint>
            <PlusIcon size={14} /> Adaugă
          </button>
        )}
      </div>
      <p className="p-muted">
        Depozite, magazine sau fabrici unde livrăm. Sediul social se preia din registrul ANAF.
      </p>
      {list.length > 0 && (
        <ul className="p-points">
          {list.map((w) => (
            <li key={w.id}>
              <span>
                <b>{w.name}</b>
                <small>
                  {[w.street, w.city, county(w.county) && 'jud. ' + county(w.county), w.postalCode]
                    .filter(Boolean)
                    .join(', ')}
                  {(w.contactName || w.phone) && ' · ' + [w.contactName, w.phone].filter(Boolean).join(' · ')}
                </small>
              </span>
              <button className="p-btn small" onClick={() => setEdit({ ...blank(), ...w })}>
                Modifică
              </button>
              <button
                className="p-icon-btn"
                aria-label={'Șterge ' + w.name}
                disabled={busy}
                onClick={() => save(list.filter((x) => x.id !== w.id))}
              >
                <TrashIcon />
              </button>
            </li>
          ))}
        </ul>
      )}
      {edit && (
        <form
          className="p-form p-point-form"
          onSubmit={(e) => {
            e.preventDefault();
            ok &&
              save(
                edit.id
                  ? list.map((x) => (x.id === edit.id ? edit : x))
                  : [...list, { ...edit, id: undefined }],
              );
          }}
        >
          <label className="p-field">
            <span>Denumirea (ex. Depozit Buzău)</span>
            <input
              aria-label="Denumirea punctului de lucru"
              maxLength={120}
              value={edit.name}
              onChange={set('name')}
            />
          </label>
          <label className="p-field">
            <span>Stradă, număr</span>
            <input
              aria-label="Strada punctului de lucru"
              maxLength={300}
              value={edit.street}
              onChange={set('street')}
            />
          </label>
          <div className="p-two-fields">
            <label className="p-field">
              <span>Localitate</span>
              <input
                aria-label="Localitatea punctului de lucru"
                maxLength={200}
                value={edit.city}
                onChange={set('city')}
              />
            </label>
            <label className="p-field">
              <span>Județ</span>
              <select
                className="p-select"
                aria-label="Județul punctului de lucru"
                value={edit.county}
                onChange={set('county')}
              >
                <option value="">Alegeți județul</option>
                {counties.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="p-two-fields">
            <label className="p-field">
              <span>Persoana de contact (opțional)</span>
              <input
                aria-label="Contactul punctului de lucru"
                maxLength={120}
                value={edit.contactName}
                onChange={set('contactName')}
              />
            </label>
            <label className="p-field">
              <span>Telefon (opțional)</span>
              <input
                aria-label="Telefonul punctului de lucru"
                type="tel"
                maxLength={40}
                value={edit.phone}
                onChange={set('phone')}
              />
            </label>
          </div>
          <label className="p-field">
            <span>Indicații (program de primire, rampă…)</span>
            <input
              aria-label="Indicații punct de lucru"
              maxLength={300}
              value={edit.notes}
              onChange={set('notes')}
            />
          </label>
          <div className="p-company-actions">
            <button type="button" className="p-btn" onClick={() => setEdit(null)}>
              Renunță
            </button>
            <button className="p-btn primary" disabled={busy || !ok} data-save-workpoint>
              {busy ? 'Se salvează…' : 'Salvează punctul de lucru'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

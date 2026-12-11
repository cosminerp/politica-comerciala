import * as React from 'react';
import { fileUrl, orderPdfUrl, parseNum, supplierApi } from './api';
import { ART_ACCEPT, FILE_ACCEPT, sizeText, uploadFile } from '../lib/upload';
import { TRANSPORT, packCount, packsTotal, weekdayDate } from '../lib/packs';
import { num, shortDate } from '../portal/format';
import { CheckIcon, DownloadIcon, FileIcon, PlusIcon, SendIcon, TrashIcon, TruckIcon } from '../portal/icons';

// Comanda văzută de furnizor: din portal (cont) sau din linkul primit pe e-mail (fără cont).
// Confirmarea are aceleași câmpuri ca documentul: cantitatea, prețul (în unitatea de preț a comenzii) și data livrării.

export var UNIT = {
  kg: 'kg',
  buc: 'buc',
  m: 'm',
  m2: 'm²',
  l: 'l',
  rola: 'rolă',
  set: 'set',
  palet: 'palet',
};
export var money = (v, cur) => num(v, 2) + ' ' + (cur || '');
export var fmt = (v, d = 4) => {
  if (v == null || !Number.isFinite(+v)) return '—';
  let s = num(v, d);
  return s.includes(',') ? s.replace(/0+$/, '').replace(/,$/, '') : s;
};
var input = (v, d = 4) => (v == null || !Number.isFinite(+v) ? '' : fmt(v, d).replace(/\./g, ''));

export var STATUS_TONE = {
  trimisa: 'gold',
  confirmata: 'ok',
  receptie_partiala: 'ok',
  receptionata: 'ok',
  inchisa: '',
  anulata: '',
  asteapta_aprobare: 'gold',
};

export function StatusChip({ order }) {
  return (
    <span className={'p-chip ' + (STATUS_TONE[order.status] || '')}>
      {order.status === 'trimisa' ? 'De confirmat' : order.statusLabel}
    </span>
  );
}

function factorOf(l) {
  return l.unitPrice > 0 ? l.dispPrice / l.unitPrice : 1;
}

export function OrderView({ data, mode, token, onChanged, notify }) {
  let o = data.order,
    linkMode = mode === 'link',
    api = (path, body) => supplierApi((linkMode ? 'link/' + token : 'order/' + o.id) + '/' + path, body),
    ref = { ...o, token: linkMode ? token : null },
    received = Object.fromEntries(data.lines.map((l) => [l.id, l.receivedQty || 0])),
    messages = data.events.filter((e) => e.action === 'comentariu'),
    activity = data.events.filter((e) => e.action !== 'comentariu');
  return (
    <div className="p-wrap narrow s-order">
      <div className="p-pagehead">
        <div className="p-pagehead-main">
          <span className="p-pagehead-icon" aria-hidden="true">
            <FileIcon size={18} />
          </span>
          <span className="p-eyebrow">
            {data.company?.name || 'ELECTRIC SRL'} · comandă către {data.supplier.name}
          </span>
          <h1>
            Comanda <span className="s-nowrap">{o.number}</span>
          </h1>
          <p className="s-head-meta">
            <StatusChip order={o} />
            <span>Trimisă {shortDate(o.sentAt)}</span>
            {o.confirmedAt && (
              <span>
                Confirmată {shortDate(o.confirmedAt)}
                {o.confirmedByName ? ' de ' + o.confirmedByName : ''}
              </span>
            )}
          </p>
        </div>
        <div className="p-pagehead-actions s-actions">
          <a className="p-btn small" href={orderPdfUrl(ref)} target="_blank" rel="noreferrer">
            <FileIcon size={16} /> Vezi PDF
          </a>
          <a className="p-btn small" href={orderPdfUrl(ref, true)}>
            <DownloadIcon size={16} /> Descarcă
          </a>
        </div>
      </div>
      {o.status === 'anulata' && (
        <p className="p-error">Comanda a fost anulată. Nu mai este necesară livrarea.</p>
      )}
      {o.status === 'asteapta_aprobare' && (
        <p className="s-note">
          Am primit confirmarea dumneavoastră cu modificări. Colegii noștri o verifică; vă anunțăm imediat ce
          este aprobată.
        </p>
      )}
      <section className="p-card s-terms">
        <div>
          <small>Încărcare la dumneavoastră</small>
          <b>{o.loadingDate ? weekdayDate(o.loadingDate) : '—'}</b>
        </div>
        <div>
          <small>Descărcare la ELECTRIC</small>
          <b>{o.requestedDate ? weekdayDate(o.requestedDate) : '—'}</b>
        </div>
        {o.unloadWindow && (
          <div className="wide">
            <small>Program de descărcare</small>
            <b>{o.unloadWindow}</b>
          </div>
        )}
        <div>
          <small>Transport</small>
          <b>{TRANSPORT[o.transport || 'furnizor']}</b>
        </div>
        <div>
          <small>Livrare confirmată</small>
          <b>{o.confirmedDate ? shortDate(o.confirmedDate) : '—'}</b>
        </div>
        <div>
          <small>Termen de plată</small>
          <b>{o.paymentDays != null ? o.paymentDays + ' zile' : '—'}</b>
        </div>
        <div>
          <small>Condiții de livrare</small>
          <b>{o.deliveryTerms || '—'}</b>
        </div>
        {o.deliveryPoint && (
          <div className="wide">
            <small>Adresa de livrare</small>
            <b>{o.deliveryPoint.split('\n').join(' · ')}</b>
          </div>
        )}
        <div className="wide total">
          <small>Valoare fără TVA</small>
          <b>{money(o.totalNet, o.currency)}</b>
          <span className="p-muted">
            {o.vatRegime === 'UE'
              ? 'Taxare inversă (UE)'
              : o.vatRegime === 'NONUE'
                ? 'TVA în vamă'
                : 'TVA ' +
                  fmt(o.vatRate, 2) +
                  '%: ' +
                  money(o.totalVat, o.currency) +
                  ' · Total ' +
                  money(o.totalGross, o.currency)}
          </span>
        </div>
      </section>
      {o.notesSupplier && (
        <section className="p-card p-pad s-notes">
          <h2>Observații</h2>
          <p>{o.notesSupplier}</p>
        </section>
      )}
      <section className="p-card s-lines-card">
        <div className="s-card-head">
          <h2>Produse</h2>
          <span className="p-muted">
            {data.lines.length === 1 ? 'o poziție' : data.lines.length + ' poziții'}
            {packsTotal(data.lines) ? ' · ' + packsTotal(data.lines, (v) => fmt(v, 0)) : ''}
          </span>
        </div>
        <ul className="s-lines">
          {data.lines.map((l, i) => (
            <li key={l.id}>
              <span className="s-pos">{i + 1}</span>
              <div className="s-line-main">
                <b>{l.description}</b>
                <small>
                  {[
                    l.supplierCode && 'Codul dvs.: ' + l.supplierCode,
                    l.productCode && 'Cod ELECTRIC: ' + l.productCode,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
                {l.requestedDate && <small>Livrare: {shortDate(l.requestedDate)}</small>}
                {received[l.id] > 0 && (
                  <small className="s-received">
                    <TruckIcon size={14} /> Recepționat: {fmt(received[l.id], 3)} din {fmt(l.qty, 3)}{' '}
                    {UNIT[l.unit] || l.unit}
                  </small>
                )}
                {l.bat && (
                  <LineBat
                    order={o}
                    line={l}
                    linkMode={linkMode}
                    token={token}
                    onChanged={onChanged}
                    notify={notify}
                  />
                )}
              </div>
              <div className="s-line-num">
                <span>
                  {l.packs > 0
                    ? packCount(l.packs, l.packName, (v) => fmt(v, 0))
                    : fmt(l.qty, 3) + ' ' + (UNIT[l.unit] || l.unit)}
                </span>
                {l.packs > 0 && (
                  <small>
                    {fmt(l.qty, 3)} {UNIT[l.unit] || l.unit} ({fmt(l.packQty, 3)} / {l.packName})
                  </small>
                )}
                <small>
                  {fmt(l.dispPrice)} {o.currency} / {l.dispPer}
                </small>
                <b>{money(l.total, o.currency)}</b>
              </div>
            </li>
          ))}
        </ul>
      </section>
      {data.canConfirm && (
        <ConfirmForm data={data} linkMode={linkMode} api={api} onChanged={onChanged} notify={notify} />
      )}
      {data.receipts.length > 0 && (
        <section className="p-card p-pad">
          <h2>Recepții la ELECTRIC</h2>
          <ul className="p-offer-list">
            {data.receipts.map((r) => (
              <li key={r.id}>
                <span className="p-offer-icon">
                  <TruckIcon size={18} />
                </span>
                <span>
                  <b>
                    {{ aviz: 'Aviz', factura: 'Factură', cmr: 'CMR', altul: 'Document' }[r.docType] ||
                      'Document'}{' '}
                    {r.docNumber || ''}
                  </b>
                  <small>
                    Primit {shortDate(r.receivedAt)} · {r.lines.length}{' '}
                    {r.lines.length === 1 ? 'poziție' : 'poziții'}
                    {r.lines.some((x) => !x.conform) && ' · cu observații de calitate'}
                  </small>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="p-two s-bottom">
        <Messages messages={messages} linkMode={linkMode} api={api} onChanged={onChanged} notify={notify} />
        {linkMode ? (
          <Activity events={activity} />
        ) : (
          <Documents data={data} onChanged={onChanged} notify={notify} />
        )}
      </div>
      {!linkMode && activity.length > 0 && (
        <div className="s-activity-wide">
          <Activity events={activity} />
        </div>
      )}
    </div>
  );
}

function ConfirmForm({ data, linkMode, api, onChanged, notify }) {
  let o = data.order,
    first = !o.confirmedAt,
    [rows, setRows] = React.useState(() =>
      Object.fromEntries(
        data.lines.map((l) => [
          l.id,
          {
            qty: input(l.confQty ?? l.qty, 3),
            packs: l.packs > 0 ? input((l.confQty ?? l.qty) / l.packQty, 3) : '',
            price: input(l.confPrice != null ? l.confPrice * factorOf(l) : l.dispPrice),
            date: l.confDate || l.requestedDate || o.requestedDate || '',
            note: l.confNote || '',
          },
        ]),
      ),
    ),
    [name, setName] = React.useState(o.confirmedByName || ''),
    [note, setNote] = React.useState(o.supplierNote || ''),
    [busy, setBusy] = React.useState(false),
    [error, setError] = React.useState(''),
    set = (id, k, v) => setRows((r) => ({ ...r, [id]: { ...r[id], [k]: v } })),
    diffs = data.lines.filter((l) => {
      let r = rows[l.id],
        q = l.packs > 0 && r.packs !== '' ? parseNum(r.packs) * l.packQty : parseNum(r.qty),
        p = parseNum(r.price);
      return (
        (q != null && Math.abs(q - l.qty) > 1e-9) ||
        (p != null && Math.abs(p - l.dispPrice) > Math.max(1e-6, l.dispPrice * 1e-6))
      );
    });
  async function submit(e) {
    e.preventDefault();
    setError('');
    let lines = [];
    for (let l of data.lines) {
      let r = rows[l.id],
        q = l.packs > 0 && r.packs !== '' ? parseNum(r.packs) * l.packQty : parseNum(r.qty),
        p = parseNum(r.price);
      if (Number.isNaN(q) || Number.isNaN(p) || (q != null && q < 0) || (p != null && p < 0))
        return setError('Verificați cantitatea și prețul pentru „' + l.description + '”.');
      lines.push({ id: l.id, confQty: q, confPrice: p, confDate: r.date || null, confNote: r.note || null });
    }
    if (linkMode && !name.trim()) return setError('Completați numele persoanei care confirmă.');
    setBusy(true);
    try {
      let res = await api('confirm', { lines, note, name, confirmedByName: name });
      notify(
        res.hasChanges
          ? 'Mulțumim! Confirmarea a fost transmisă. Modificările vor fi verificate de colegii noștri.'
          : 'Mulțumim! Comanda a fost confirmată.',
      );
      await onChanged(res.order);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="p-card p-pad s-confirm" onSubmit={submit}>
      <span className="p-eyebrow">{first ? 'Pasul următor' : 'Confirmarea dumneavoastră'}</span>
      <h2>{first ? 'Confirmați comanda' : 'Actualizați confirmarea'}</h2>
      <p className="p-muted">
        Verificați cantitățile, prețul și data la care marfa este disponibilă. Dacă nu puteți livra exact,
        modificați valorile și scrieți stocul pe fiecare poziție; colegii noștri vor vedea diferențele.
      </p>
      <div className="s-confirm-rows">
        {data.lines.map((l) => (
          <div key={l.id} className={'s-confirm-row' + (diffs.includes(l) ? ' changed' : '')}>
            <div className="s-confirm-name">
              <b>{l.description}</b>
              <small>
                Comandat:{' '}
                {l.packs > 0
                  ? packCount(l.packs, l.packName, (v) => fmt(v, 0)) +
                    ' (' +
                    fmt(l.qty, 3) +
                    ' ' +
                    (UNIT[l.unit] || l.unit) +
                    ')'
                  : fmt(l.qty, 3) + ' ' + (UNIT[l.unit] || l.unit)}{' '}
                la {fmt(l.dispPrice)} {o.currency} / {l.dispPer}
              </small>
            </div>
            {l.packs > 0 ? (
              <label className="p-field">
                <span>
                  Câte {packCount(2, l.packName).replace(/^2 /, '')} ({fmt(l.packQty, 3)}{' '}
                  {UNIT[l.unit] || l.unit})
                </span>
                <input
                  inputMode="numeric"
                  data-kind="integer"
                  value={rows[l.id].packs}
                  onChange={(e) => set(l.id, 'packs', e.target.value)}
                />
              </label>
            ) : (
              <label className="p-field">
                <span>Cantitate ({UNIT[l.unit] || l.unit})</span>
                <input
                  inputMode="decimal"
                  data-kind={['buc', 'rola', 'set', 'palet'].includes(l.unit) ? 'integer' : 'decimal'}
                  value={rows[l.id].qty}
                  onChange={(e) => set(l.id, 'qty', e.target.value)}
                />
              </label>
            )}
            <label className="p-field">
              <span>
                Preț ({o.currency} / {l.dispPer})
              </span>
              <input
                inputMode="decimal"
                value={rows[l.id].price}
                onChange={(e) => set(l.id, 'price', e.target.value)}
              />
            </label>
            <label className="p-field">
              <span>Disponibil / livrare</span>
              <input
                type="date"
                value={rows[l.id].date}
                onChange={(e) => set(l.id, 'date', e.target.value)}
              />
            </label>
            <label className="p-field s-confirm-note">
              <span>Stoc / observație (opțional)</span>
              <input
                value={rows[l.id].note}
                placeholder="ex. 15 în stoc, restul din 14.10"
                maxLength={190}
                onChange={(e) => set(l.id, 'note', e.target.value)}
              />
            </label>
          </div>
        ))}
      </div>
      <div className="s-confirm-foot">
        {linkMode && (
          <label className="p-field">
            <span>Numele dumneavoastră</span>
            <input required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
        )}
        <label className="p-field">
          <span>Observații (opțional)</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
      </div>
      {diffs.length > 0 && (
        <p className="s-note">
          Ați modificat {diffs.length === 1 ? 'o poziție' : diffs.length + ' poziții'}. Comanda va fi marcată
          „confirmată cu modificări”, iar colegii noștri vor verifica diferențele.
        </p>
      )}
      {error && <p className="p-error">{error}</p>}
      <button className="p-btn primary" disabled={busy}>
        <CheckIcon size={17} />{' '}
        {busy ? 'Se trimite…' : first ? 'Confirm comanda' : 'Trimite confirmarea actualizată'}
      </button>
    </form>
  );
}

function Messages({ messages, linkMode, api, onChanged, notify }) {
  let [text, setText] = React.useState(''),
    [name, setName] = React.useState(''),
    [busy, setBusy] = React.useState(false),
    [error, setError] = React.useState('');
  async function send(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    setError('');
    try {
      let res = await api('comment', { message: text, name });
      setText('');
      notify('Mesajul a fost trimis.');
      await onChanged(res.order);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="p-card p-pad">
      <h2>Mesaje</h2>
      {messages.length ? (
        <ul className="s-messages">
          {[...messages].reverse().map((m, i) => (
            <li key={i} className={m.kind === 'user' ? 'ours' : 'theirs'}>
              <small>
                {m.actor} ·{' '}
                {new Date(m.at).toLocaleString('ro-RO', { dateStyle: 'short', timeStyle: 'short' })}
              </small>
              <p>{m.message}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="p-muted">Niciun mesaj încă. Scrieți-ne dacă aveți întrebări despre comandă.</p>
      )}
      <form className="p-form" onSubmit={send}>
        {linkMode && (
          <label className="p-field">
            <span>Numele dumneavoastră</span>
            <input required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
        )}
        <label className="p-field">
          <span>Mesaj către ELECTRIC</span>
          <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        {error && <p className="p-error">{error}</p>}
        <button className="p-btn small" disabled={busy || !text.trim()}>
          <SendIcon size={15} /> {busy ? 'Se trimite…' : 'Trimite mesajul'}
        </button>
      </form>
    </section>
  );
}

function Activity({ events }) {
  return (
    <section className="p-card p-pad">
      <h2>Istoric</h2>
      {events.length ? (
        <ul className="s-timeline">
          {events.map((e, i) => (
            <li key={i}>
              <small>
                {new Date(e.at).toLocaleString('ro-RO', { dateStyle: 'short', timeStyle: 'short' })}
              </small>
              <span>{e.message}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="p-muted">Fără evenimente.</p>
      )}
    </section>
  );
}

function Documents({ data, onChanged, notify }) {
  let [busy, setBusy] = React.useState(false),
    [error, setError] = React.useState(''),
    files = (data.files || []).filter((f) => !f.lineId);
  async function upload(e) {
    let f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setBusy(true);
    setError('');
    try {
      await uploadFile(f, { orderId: data.order.id }, (b) => supplierApi('file/upload', b));
      notify('Documentul „' + f.name + '” a fost încărcat.');
      await onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  async function remove(f) {
    if (!confirm('Ștergeți documentul „' + f.name + '”?')) return;
    try {
      await supplierApi('file/delete', { id: f.id });
      await onChanged();
    } catch (err) {
      setError(err.message);
    }
  }
  return (
    <section className="p-card p-pad">
      <h2>Documente</h2>
      <p className="p-muted s-small">
        Certificate de analiză, declarații de conformitate, avize sau facturi (PDF, imagini, Word, Excel;
        maximum 60 MB).
      </p>
      {files.length > 0 && (
        <ul className="p-offer-list">
          {files.map((f) => (
            <li key={f.id}>
              <span className="p-offer-icon">
                <FileIcon size={18} />
              </span>
              <span>
                <a className="p-name-link" href={fileUrl(f.id)} target="_blank" rel="noreferrer">
                  {f.name}
                </a>
                <small>
                  {f.uploader} · {shortDate(f.createdAt)} · {sizeText(f.size)}
                </small>
              </span>
              {f.own && (
                <span className="p-offer-actions">
                  <button className="p-icon-btn" aria-label={'Șterge ' + f.name} onClick={() => remove(f)}>
                    <TrashIcon size={17} />
                  </button>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {error && <p className="p-error">{error}</p>}
      <label className={'p-btn small s-upload' + (busy ? ' busy' : '')}>
        <PlusIcon size={16} /> {busy ? 'Se încarcă…' : 'Încarcă un document'}
        <input type="file" disabled={busy} onChange={upload} accept={FILE_ACCEPT} />
      </label>
    </section>
  );
}

var BAT_TEXT = {
  lipsa: ['Grafica urmează', ''],
  asteapta_bat: ['Așteptăm BAT-ul dumneavoastră', 'gold'],
  de_aprobat: ['BAT trimis, în verificare la noi', 'gold'],
  corecturi: ['Corecturi cerute', 'bad'],
  aprobat: ['BAT aprobat · puteți tipări', 'ok'],
};

/** Bunul de tipar pe poziție: grafica de la ELECTRIC, BAT-ul trimis de furnizor și decizia noastră. */
function LineBat({ order, line, linkMode, token, onChanged, notify }) {
  let bat = line.bat,
    [busy, setBusy] = React.useState(''),
    [error, setError] = React.useState(''),
    [by, setBy] = React.useState(''),
    input = React.useRef(null),
    [label, tone] = BAT_TEXT[bat.status] || [bat.label, ''],
    canUpload = !!order.sentAt && !['anulata', 'inchisa'].includes(order.status) && bat.required,
    url = (f) =>
      linkMode ? '../api/furnizor/link/' + token + '/file/' + encodeURIComponent(f.id) : fileUrl(f.id);
  async function upload(e) {
    let files = [...(e.target.files || [])];
    e.target.value = '';
    if (!files.length) return;
    if (linkMode && by.trim().length < 2) {
      setError('Scrieți numele dumneavoastră înainte de a trimite BAT-ul.');
      return;
    }
    setError('');
    for (let f of files) {
      setBusy('Se încarcă ' + f.name + '…');
      try {
        await uploadFile(
          f,
          linkMode ? { lineId: line.id, by } : { orderId: order.id, lineId: line.id },
          (b) => supplierApi(linkMode ? 'link/' + token + '/file/upload' : 'file/upload', b),
          (p) => setBusy('Se încarcă ' + f.name + ' · ' + Math.round(p * 100) + '%'),
        );
        notify('BAT-ul „' + f.name + '” a fost trimis.');
      } catch (err) {
        setError(err.message);
      }
    }
    setBusy('');
    await onChanged();
  }
  return (
    <div className="s-bat">
      <div className="s-bat-head">
        <b>Bun de tipar</b>
        <span className={'p-chip ' + tone}>{label}</span>
      </div>
      {bat.status === 'corecturi' && bat.decision?.note && (
        <small className="s-bat-note">Ce trebuie corectat: {bat.decision.note}</small>
      )}
      {bat.status !== 'aprobat' && bat.required && (
        <small className="s-bat-note">Tipărirea începe doar după aprobarea BAT-ului de către ELECTRIC.</small>
      )}
      {bat.files.length > 0 && (
        <ul className="s-bat-files">
          {bat.files.map((f) => (
            <li key={f.id}>
              <a className="p-name-link" href={url(f)} target="_blank" rel="noreferrer">
                {f.name}
              </a>
              <small>
                {f.fromSupplier ? 'BAT trimis de dumneavoastră' : 'Grafică ELECTRIC'} ·{' '}
                {shortDate(f.createdAt)} · {sizeText(f.size)}
              </small>
            </li>
          ))}
        </ul>
      )}
      {canUpload && bat.status !== 'aprobat' && (
        <div className="s-bat-upload">
          {linkMode && (
            <input
              className="s-bat-by"
              aria-label="Numele dumneavoastră"
              data-kind="person"
              placeholder="Numele dumneavoastră"
              value={by}
              onChange={(e) => setBy(e.target.value)}
            />
          )}
          <button
            type="button"
            className="p-btn small"
            disabled={!!busy}
            onClick={() => input.current?.click()}
          >
            <PlusIcon size={16} /> {busy ? 'Se încarcă…' : 'Trimiteți BAT-ul'}
          </button>
          <input ref={input} type="file" hidden multiple accept={ART_ACCEPT} onChange={upload} />
        </div>
      )}
      {busy && <small className="s-bat-note">{busy}</small>}
      {error && <p className="p-error">{error}</p>}
    </div>
  );
}

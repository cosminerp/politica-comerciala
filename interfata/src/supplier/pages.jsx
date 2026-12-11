import * as React from 'react';
import { parseNum, supplierApi } from './api';
import { fold, shortDate } from '../portal/format';
import {
  ArrowIcon,
  BoxIcon,
  CheckIcon,
  ChartIcon,
  CloseIcon,
  FileIcon,
  HomeIcon,
  MailIcon,
  PhoneIcon,
  PlusIcon,
  SearchIcon,
  SendIcon,
  TrashIcon,
  TruckIcon,
  UserIcon,
} from '../portal/icons';
import { StatusChip, UNIT, fmt, money } from './OrderView';

// Paginile portalului furnizorilor: Acasă, Comenzi, Prețuri, Contul meu.

export function HomePage({ me }) {
  let toConfirm = me.orders.filter((o) => o.status === 'trimisa'),
    delivering = me.orders.filter((o) => ['confirmata', 'receptie_partiala'].includes(o.status)),
    proposed = me.prices.filter((p) => p.status === 'propus');
  return (
    <>
      <section className="p-hero">
        <div className="p-hero-in">
          <span className="p-pagehead-icon" aria-hidden="true">
            <HomeIcon size={18} />
          </span>
          <span className="p-eyebrow light">{me.supplier.name}</span>
          <h1>
            Bună ziua
            {me.account.name && !me.account.name.includes('@') ? ', ' + me.account.name.split(/\s+/)[0] : ''}.
          </h1>
          <p>
            Aici vedeți comenzile {me.company.name}, le confirmați și ne transmiteți documentele și prețurile
            actualizate.
          </p>
          <div className="p-hero-actions">
            <a className="p-btn primary" href="#/comenzi">
              Comenzile mele <ArrowIcon size={16} />
            </a>
            <a className="p-btn ghost-light" href="#/preturi">
              Prețurile mele
            </a>
          </div>
        </div>
      </section>
      <div className="p-wrap">
        <div className="p-stats">
          <a className="p-stat" href="#/comenzi?f=confirmare">
            <CheckIcon />
            <b>{toConfirm.length}</b>
            <span>de confirmat</span>
          </a>
          <a className="p-stat" href="#/comenzi?f=livrare">
            <TruckIcon />
            <b>{delivering.length}</b>
            <span>în livrare</span>
          </a>
          <a className="p-stat" href="#/preturi">
            <ChartIcon />
            <b>{me.prices.filter((p) => p.status === 'activ').length}</b>
            <span>
              {proposed.length === 1
                ? 'prețuri active · o propunere în verificare'
                : proposed.length
                  ? 'prețuri active · ' + proposed.length + ' propuneri în verificare'
                  : 'prețuri active'}
            </span>
          </a>
          <a className="p-stat" href="#/comenzi">
            <BoxIcon />
            <b>{me.orders.length}</b>
            <span>comenzi primite</span>
          </a>
        </div>
        {(me.rfqs || []).length > 0 && (
          <a className="p-card s-rfq-banner" href="#/preturi">
            <b>
              {me.rfqs.length === 1
                ? 'Aveți o cerere de ofertă de la noi'
                : 'Aveți ' + me.rfqs.length + ' cereri de ofertă de la noi'}
            </b>
            <span>
              Propuneți prețurile în „Prețurile mele” <ArrowIcon size={15} />
            </span>
          </a>
        )}
        <div className="p-two">
          <section className="p-card p-pad">
            <div className="p-section-head tight">
              <h2>{toConfirm.length ? 'De confirmat' : 'Ultimele comenzi'}</h2>
              <a href="#/comenzi" className="p-more">
                Toate <ArrowIcon size={15} />
              </a>
            </div>
            <OrderList orders={(toConfirm.length ? toConfirm : me.orders).slice(0, 6)} />
          </section>
          <section className="p-card p-pad">
            <h2>Activitate recentă</h2>
            {me.events.length ? (
              <ul className="s-timeline">
                {me.events.slice(0, 10).map((e, i) => (
                  <li key={i}>
                    <small>
                      {new Date(e.at).toLocaleString('ro-RO', { dateStyle: 'short', timeStyle: 'short' })}
                      {e.entity === 'order' ? ' · ' + e.title : ''}
                    </small>
                    <span>{e.message}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="p-muted">Nicio activitate încă.</p>
            )}
            <div className="p-contact s-contact">
              <a href={'tel:' + (me.company.phone || '').replace(/\s/g, '')}>
                <PhoneIcon size={15} /> {me.company.phone}
              </a>
              <a href={'mailto:' + me.company.email}>
                <MailIcon size={15} /> {me.company.email}
              </a>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

export function OrderList({ orders }) {
  if (!orders.length) return <p className="p-muted">Nicio comandă.</p>;
  return (
    <ul className="p-offer-list s-orders">
      {orders.map((o) => (
        <li key={o.id}>
          <span className="p-offer-icon">
            <FileIcon size={18} />
          </span>
          <span>
            <a className="p-name-link" href={'#/comenzi/' + o.id}>
              <b>
                {o.number} <StatusChip order={o} />
              </b>
            </a>
            <small>
              {o.firstProduct}
              {o.lineCount > 1 ? ' + încă ' + (o.lineCount - 1) : ''} · trimisă {shortDate(o.sentAt)}
              {o.confirmedDate || o.requestedDate
                ? ' · livrare ' + shortDate(o.confirmedDate || o.requestedDate)
                : ''}
            </small>
          </span>
          <span className="s-order-value">{money(o.totalNet, o.currency)}</span>
        </li>
      ))}
    </ul>
  );
}

var FILTERS = [
  ['toate', 'Toate', () => true],
  ['confirmare', 'De confirmat', (o) => o.status === 'trimisa'],
  [
    'livrare',
    'În livrare',
    (o) => ['confirmata', 'receptie_partiala', 'asteapta_aprobare'].includes(o.status),
  ],
  ['finalizate', 'Finalizate', (o) => ['receptionata', 'inchisa'].includes(o.status)],
  ['anulate', 'Anulate', (o) => o.status === 'anulata'],
];

export function OrdersPage({ me, query }) {
  let [f, setF] = React.useState(FILTERS.some((x) => x[0] === query.f) ? query.f : 'toate'),
    [q, setQ] = React.useState(''),
    test = FILTERS.find((x) => x[0] === f)[2],
    list = me.orders.filter(
      (o) => test(o) && (!q || fold(o.number + ' ' + o.firstProduct).includes(fold(q))),
    );
  return (
    <div className="p-wrap narrow">
      <div className="p-pagehead">
        <div className="p-pagehead-main">
          <span className="p-pagehead-icon" aria-hidden="true">
            <FileIcon size={18} />
          </span>
          <span className="p-eyebrow">{me.supplier.name}</span>
          <h1>Comenzile mele</h1>
          <p>Comenzile primite de la {me.company.name}. Deschideți o comandă pentru a o confirma.</p>
        </div>
        <label className="p-search">
          <SearchIcon size={17} />
          <input placeholder="Caută după număr sau produs" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>
      <div className="p-pills" role="tablist">
        {FILTERS.map(([k, label, t]) => (
          <button key={k} role="tab" aria-selected={f === k} onClick={() => setF(k)}>
            {label} <small>{me.orders.filter(t).length}</small>
          </button>
        ))}
      </div>
      <section className="p-card p-pad">
        <OrderList orders={list} />
      </section>
    </div>
  );
}

var PRICE_STATUS = { activ: ['Activ', 'ok'], propus: ['În verificare', 'gold'], respins: ['Respins', ''] };

export function PricesPage({ me, reload, notify }) {
  let [propose, setPropose] = React.useState(null),
    active = me.prices.filter((p) => p.status === 'activ'),
    others = me.prices.filter((p) => p.status !== 'activ');
  return (
    <div className="p-wrap narrow">
      <div className="p-pagehead">
        <div className="p-pagehead-main">
          <span className="p-pagehead-icon" aria-hidden="true">
            <ChartIcon size={18} />
          </span>
          <span className="p-eyebrow">{me.supplier.name}</span>
          <h1>Prețurile mele</h1>
          <p>
            Prețurile valabile pentru produsele pe care ni le livrați. Un preț nou propus devine valabil după
            ce îl acceptă colegii de la achiziții.
          </p>
        </div>
      </div>
      {(me.rfqs || []).length > 0 && (
        <>
          <div className="p-section-head">
            <h2>Cereri de ofertă de la noi</h2>
          </div>
          {me.rfqs.map((r) => (
            <section key={r.id} className="p-card s-prices s-rfq" data-rfq={r.id}>
              <div className="s-rfq-head">
                <b>{r.kind === 'discount' ? 'Cerere de discount' : 'Cerere de ofertă'}</b>
                <small>
                  Trimisă {shortDate(r.createdAt)} · răspundeți până la {shortDate(r.until)}
                </small>
                {r.message && <p>{r.message}</p>}
              </div>
              {r.items.map((it) => (
                <div key={it.productId} className="s-price-row">
                  <div>
                    <b>
                      {it.productName}
                      {it.answered && (
                        <span className={'p-chip ' + (PRICE_STATUS[it.answered]?.[1] || '')}>
                          {it.answered === 'propus'
                            ? 'Propunere trimisă'
                            : PRICE_STATUS[it.answered]?.[0] || it.answered}
                        </span>
                      )}
                    </b>
                    <small>
                      {[
                        it.supplierCode && 'Codul dvs.: ' + it.supplierCode,
                        it.productCode && 'Cod ELECTRIC: ' + it.productCode,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </small>
                    <small>
                      {it.current
                        ? 'Prețul actual: ' + it.current
                        : 'Nu aveți încă preț la noi pentru acest produs.'}
                    </small>
                  </div>
                  <div className="s-price-val">
                    <button
                      className={'p-btn small' + (it.answered ? '' : ' primary')}
                      onClick={() =>
                        setPropose({
                          ...it,
                          display: it.current || 'fără preț înregistrat',
                          kind: r.kind,
                        })
                      }
                    >
                      {it.answered ? 'Propuneți din nou' : 'Propuneți preț'}
                    </button>
                  </div>
                </div>
              ))}
            </section>
          ))}
        </>
      )}
      <section className="p-card s-prices">
        {active.length ? (
          active.map((p) => (
            <div key={p.id} className="s-price-row">
              <div>
                <b>{p.productName}</b>
                <small>
                  {[
                    p.supplierCode && 'Codul dvs.: ' + p.supplierCode,
                    p.productCode && 'Cod ELECTRIC: ' + p.productCode,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
                <small>
                  Valabil din {shortDate(p.validFrom)}
                  {p.validTo ? ' până la ' + shortDate(p.validTo) : ''}
                  {p.expired && ' · expirat'}
                  {p.moq ? ' · MOQ ' + fmt(p.moq, 3) + ' ' + (UNIT[p.productUnit] || p.productUnit) : ''}
                  {p.leadDays ? ' · ' + p.leadDays + ' zile' : ''}
                </small>
              </div>
              <div className="s-price-val">
                <b>{p.display}</b>
                <button className="p-btn small" onClick={() => setPropose(p)}>
                  Propune preț nou
                </button>
              </div>
            </div>
          ))
        ) : (
          <p className="p-muted p-pad">Nu aveți încă prețuri înregistrate la noi.</p>
        )}
      </section>
      {others.length > 0 && (
        <>
          <div className="p-section-head">
            <h2>Propuneri</h2>
          </div>
          <section className="p-card s-prices">
            {others.map((p) => (
              <div key={p.id} className="s-price-row">
                <div>
                  <b>
                    {p.productName}{' '}
                    <span className={'p-chip ' + PRICE_STATUS[p.status][1]}>{PRICE_STATUS[p.status][0]}</span>
                  </b>
                  <small>
                    Trimisă {shortDate(p.createdAt)} · valabil din {shortDate(p.validFrom)}
                  </small>
                  {p.status === 'respins' && p.decisionNote && (
                    <small className="s-reason">Motiv: {p.decisionNote}</small>
                  )}
                </div>
                <div className="s-price-val">
                  <b>{p.display}</b>
                </div>
              </div>
            ))}
          </section>
        </>
      )}
      {propose && (
        <ProposeDialog
          price={propose}
          me={me}
          onClose={() => setPropose(null)}
          onDone={async () => {
            setPropose(null);
            notify('Propunerea a fost trimisă. Vă anunțăm decizia în portal.');
            await reload();
          }}
        />
      )}
    </div>
  );
}

function ProposeDialog({ price, me, onClose, onDone }) {
  let today = new Date().toISOString().slice(0, 10),
    unit = UNIT[price.productUnit] || price.productUnit,
    [v, setV] = React.useState({
      mode: price.mode,
      currency: price.currency,
      perQty: price.perQty || 1,
      price: '',
      priceKg: '',
      priceConv: '',
      validFrom: today,
      validTo: '',
      moq: price.moq ?? '',
      leadDays: price.leadDays ?? '',
      notes: '',
    }),
    [busy, setBusy] = React.useState(false),
    [error, setError] = React.useState(''),
    set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  async function submit(e) {
    e.preventDefault();
    setError('');
    let n = (k) => parseNum(v[k]);
    if (v.mode === 'kg_buc' ? !(n('priceKg') > 0) || !(n('priceConv') >= 0) : !(n('price') > 0))
      return setError('Completați prețul (număr pozitiv).');
    setBusy(true);
    try {
      await supplierApi('propose', {
        productId: price.productId,
        mode: v.mode,
        currency: v.currency,
        perQty: +v.perQty,
        price: n('price'),
        priceKg: n('priceKg'),
        priceConv: n('priceConv'),
        validFrom: v.validFrom || today,
        validTo: v.validTo || null,
        moq: n('moq'),
        leadDays: n('leadDays'),
        supplierCode: price.supplierCode,
        notes: v.notes,
      });
      await onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="p-modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form
        className="p-modal s-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Propune preț nou"
        onSubmit={submit}
      >
        {/* 2.23.0: trimiterea și X rămân sus, vizibile la derulare (butonul de jos rămâne pentru tastatură). */}
        <div className="p-modal-bar">
          <button className="p-btn p-bar-save" disabled={busy} aria-hidden="true" tabIndex={-1}>
            <SendIcon size={15} /> {busy ? 'Se trimite…' : 'Trimite'}
          </button>
          <button type="button" className="p-icon-btn p-modal-close" onClick={onClose} aria-label="Închide">
            <CloseIcon />
          </button>
        </div>
        <span className="p-eyebrow">Propunere de preț</span>
        <h2>{price.productName}</h2>
        <p className="p-muted">
          Prețul actual: {price.display}
          {price.kind === 'discount' ? ' · ne-ați ajuta cu un discount la cantitățile noastre' : ''}
        </p>
        <div className="s-grid">
          <label className="p-field">
            <span>Mod de preț</span>
            <select className="p-select" value={v.mode} onChange={set('mode')}>
              <option value="buc">Pe {unit}</option>
              <option value="kg">Pe kg</option>
              {price.productUnit !== 'kg' && price.productWeight > 0 && (
                <option value="kg_buc">Materie primă €/kg + manoperă / 1.000 {unit}</option>
              )}
            </select>
          </label>
          <label className="p-field">
            <span>Moneda</span>
            <select className="p-select" value={v.currency} onChange={set('currency')}>
              {(me.currencies || ['EUR', 'RON', 'USD']).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          {v.mode === 'kg_buc' ? (
            <>
              <label className="p-field">
                <span>Materie primă ({v.currency} / kg)</span>
                <input inputMode="decimal" required value={v.priceKg} onChange={set('priceKg')} />
              </label>
              <label className="p-field">
                <span>
                  Manoperă ({v.currency} / 1.000 {unit})
                </span>
                <input inputMode="decimal" required value={v.priceConv} onChange={set('priceConv')} />
              </label>
            </>
          ) : (
            <>
              <label className="p-field">
                <span>Preț ({v.currency})</span>
                <input inputMode="decimal" required value={v.price} onChange={set('price')} />
              </label>
              <label className="p-field">
                <span>Pentru</span>
                <select className="p-select" value={v.perQty} onChange={set('perQty')}>
                  <option value={1}>1 {v.mode === 'kg' ? 'kg' : unit}</option>
                  <option value={1000}>{v.mode === 'kg' ? '1 t (1.000 kg)' : '1.000 ' + unit}</option>
                </select>
              </label>
            </>
          )}
          <label className="p-field">
            <span>Valabil de la</span>
            <input type="date" required value={v.validFrom} onChange={set('validFrom')} />
          </label>
          <label className="p-field">
            <span>Valabil până la (opțional)</span>
            <input type="date" value={v.validTo} onChange={set('validTo')} />
          </label>
          <label className="p-field">
            <span>Cantitate minimă ({unit})</span>
            <input
              inputMode="decimal"
              data-kind={['buc', 'rola', 'set', 'palet'].includes(price.productUnit) ? 'integer' : 'decimal'}
              value={v.moq}
              onChange={set('moq')}
            />
          </label>
          <label className="p-field">
            <span>Termen de livrare (zile)</span>
            <input inputMode="numeric" value={v.leadDays} onChange={set('leadDays')} />
          </label>
        </div>
        <label className="p-field">
          <span>Motivul ajustării (opțional)</span>
          <textarea rows={2} value={v.notes} onChange={set('notes')} />
        </label>
        {error && <p className="p-error">{error}</p>}
        <div className="s-modal-actions">
          <button type="button" className="p-btn" onClick={onClose}>
            Renunță
          </button>
          <button className="p-btn primary" disabled={busy}>
            <SendIcon size={16} /> {busy ? 'Se trimite…' : 'Trimite propunerea'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function AccountPage({ me, reload, notify, onLogout }) {
  let [edit, setEdit] = React.useState(null);
  async function remove(c) {
    if (!confirm('Ștergeți contactul „' + c.name + '”?')) return;
    try {
      await supplierApi('contact', { action: 'delete', id: c.id });
      notify('Contactul a fost șters.');
      await reload();
    } catch (e) {
      notify(e.message, 'error');
    }
  }
  return (
    <div className="p-wrap narrow">
      <div className="p-pagehead">
        <div className="p-pagehead-main">
          <span className="p-pagehead-icon" aria-hidden="true">
            <UserIcon size={18} />
          </span>
          <span className="p-eyebrow">{me.supplier.name}</span>
          <h1>Contul meu</h1>
          <p>Persoanele de contact pentru comenzi și parola contului {me.account.email}.</p>
        </div>
      </div>
      <div className="p-two wide-left">
        <section className="p-card p-pad">
          <div className="p-section-head tight">
            <h2>Persoane de contact</h2>
            <button className="p-btn small" onClick={() => setEdit({})}>
              <PlusIcon size={16} /> Adaugă
            </button>
          </div>
          {me.contacts.length ? (
            <ul className="p-offer-list">
              {me.contacts.map((c) => (
                <li key={c.id}>
                  <span className="p-offer-icon">
                    <UserIcon size={18} />
                  </span>
                  <span>
                    <b>
                      {c.name} {c.getsOrders && <span className="p-chip gold">primește comenzile</span>}
                    </b>
                    <small>{[c.role, c.email, c.phone].filter(Boolean).join(' · ')}</small>
                  </span>
                  <span className="p-offer-actions">
                    <button className="p-btn small" onClick={() => setEdit(c)}>
                      Modifică
                    </button>
                    <button className="p-icon-btn" aria-label={'Șterge ' + c.name} onClick={() => remove(c)}>
                      <TrashIcon size={17} />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-muted">Adăugați persoanele care primesc și confirmă comenzile.</p>
          )}
        </section>
        <PasswordCard notify={notify} onLogout={onLogout} />
      </div>
      {edit && (
        <ContactDialog
          contact={edit}
          onClose={() => setEdit(null)}
          onDone={async () => {
            setEdit(null);
            notify('Contactul a fost salvat.');
            await reload();
          }}
        />
      )}
    </div>
  );
}

function ContactDialog({ contact, onClose, onDone }) {
  let [v, setV] = React.useState({ name: '', role: '', email: '', phone: '', getsOrders: false, ...contact }),
    [busy, setBusy] = React.useState(false),
    [error, setError] = React.useState(''),
    set = (k) => (e) =>
      setV((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await supplierApi('contact', { action: 'save', ...v });
      await onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="p-modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form
        className="p-modal s-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Persoană de contact"
        onSubmit={submit}
      >
        <div className="p-modal-bar">
          <button className="p-btn p-bar-save" disabled={busy} aria-hidden="true" tabIndex={-1}>
            {busy ? 'Se salvează…' : 'Salvează'}
          </button>
          <button type="button" className="p-icon-btn p-modal-close" onClick={onClose} aria-label="Închide">
            <CloseIcon />
          </button>
        </div>
        <h2>{contact.id ? 'Modifică contactul' : 'Contact nou'}</h2>
        <div className="s-grid">
          <label className="p-field">
            <span>Nume</span>
            <input required value={v.name} onChange={set('name')} />
          </label>
          <label className="p-field">
            <span>Funcția</span>
            <input value={v.role || ''} onChange={set('role')} />
          </label>
          <label className="p-field">
            <span>E-mail</span>
            <input type="email" value={v.email || ''} onChange={set('email')} />
          </label>
          <label className="p-field">
            <span>Telefon</span>
            <input type="tel" value={v.phone || ''} onChange={set('phone')} />
          </label>
        </div>
        <label className="p-check">
          <input type="checkbox" checked={!!v.getsOrders} onChange={set('getsOrders')} />
          <span className="p-check-box">
            <CheckIcon size={14} />
          </span>
          Primește comenzile ELECTRIC
        </label>
        {error && <p className="p-error">{error}</p>}
        <div className="s-modal-actions">
          <button type="button" className="p-btn" onClick={onClose}>
            Renunță
          </button>
          <button className="p-btn primary" disabled={busy}>
            {busy ? 'Se salvează…' : 'Salvează'}
          </button>
        </div>
      </form>
    </div>
  );
}

function PasswordCard({ notify, onLogout }) {
  let [cur, setCur] = React.useState(''),
    [next, setNext] = React.useState(''),
    [busy, setBusy] = React.useState(false),
    [error, setError] = React.useState('');
  async function submit(e) {
    e.preventDefault();
    if (next.length < 10) return setError('Parola nouă trebuie să aibă cel puțin 10 caractere.');
    setBusy(true);
    setError('');
    try {
      await supplierApi('password', { current: cur, next });
      setCur('');
      setNext('');
      notify('Parola a fost schimbată.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="p-card p-pad">
      <h2>Parola</h2>
      <form className="p-form" onSubmit={submit}>
        <label className="p-field">
          <span>Parola actuală</span>
          <input
            type="password"
            autoComplete="current-password"
            required
            value={cur}
            onChange={(e) => setCur(e.target.value)}
          />
        </label>
        <label className="p-field">
          <span>Parola nouă</span>
          <input
            type="password"
            autoComplete="new-password"
            required
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />
        </label>
        {error && <p className="p-error">{error}</p>}
        <button className="p-btn small" disabled={busy}>
          {busy ? 'Se salvează…' : 'Schimbă parola'}
        </button>
      </form>
      <button className="p-link s-logout" onClick={onLogout}>
        Ieșire din cont
      </button>
    </section>
  );
}

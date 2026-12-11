import * as React from 'react';
import { offerPdfUrl, portalApi, uuid } from './api';
import { date, fold, lei, num, pct, qty, shortDate } from './format';
import { CompanyForm, CompanySummary } from './company';
import { ProductDocLinks, useProductDocs } from './documents';
import { PaymentTerm, WorkPointsCard } from './client-docs';
import { flexDrawingSvg, flexSpecRows } from '../app/engine/drawing.js';
import {
  ArrowIcon,
  BoxIcon,
  ChartIcon,
  CheckIcon,
  CloseIcon,
  DownloadIcon,
  FactoryIcon,
  FileIcon,
  GridIcon,
  HomeIcon,
  ListIcon,
  MailIcon,
  PhoneIcon,
  PlusIcon,
  SearchIcon,
  SendIcon,
  TrashIcon,
  TruckIcon,
  UserIcon,
} from './icons';

// Paginile portalului. Tot ce se afișează vine din /api/portal (prețuri calculate pentru client, fără date interne).

var unitDecimals = (me) => (me.client.retail ? 2 : 4);
var DELIVERY_SHORT = { exw: 'ridicare de la fabrică', truck: 'livrare cu transportul ELECTRIC' };

// 2.21.0 · Antetul paginii ca în platforma Injecție: pictograma secțiunii într-un pătrat colorat, titlul, explicația.
export function PageHead({ icon: Icon, eyebrow, title, children, actions }) {
  return (
    <div className="p-pagehead">
      <div className={Icon ? 'p-pagehead-main' : undefined}>
        {Icon && (
          <span className="p-pagehead-icon" aria-hidden="true">
            <Icon size={18} />
          </span>
        )}
        {eyebrow && <span className="p-eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {children && <p>{children}</p>}
      </div>
      {actions && <div className="p-pagehead-actions">{actions}</div>}
    </div>
  );
}

function Empty({ icon: Icon, title, children, actions }) {
  return (
    <div className="p-empty">
      <span className="p-empty-icon">
        <Icon size={26} />
      </span>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {actions && <div className="p-empty-actions">{actions}</div>}
    </div>
  );
}

/** Tendința prețului: punctele din oferte și prețul de acum (ultimul punct). */
function Spark({ values, width = 120, height = 34 }) {
  if (values.length < 2) return null;
  let min = Math.min(...values),
    max = Math.max(...values),
    xy = values.map((v, i) => [
      4 + (i / (values.length - 1)) * (width - 8),
      max === min ? height / 2 : height - 4 - ((v - min) / (max - min)) * (height - 8),
    ]);
  return (
    <svg
      className="p-spark"
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      aria-hidden="true"
    >
      <polyline
        points={xy.map((p) => p.join(',')).join(' ')}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle cx={xy.at(-1)[0]} cy={xy.at(-1)[1]} r="3" fill="currentColor" />
    </svg>
  );
}

function Delta({ before, after, since }) {
  let d = pct(before, after);
  if (d == null) return null;
  let flat = Math.abs(d) < 0.05;
  return (
    <span
      className={'p-delta ' + (flat ? 'flat' : d > 0 ? 'up' : 'down')}
      title={since ? 'Față de oferta din ' + since : undefined}
    >
      {flat ? 'neschimbat' : (d > 0 ? '▲ +' : '▼ ') + num(d, 1) + '%'}
      {since && <small> față de {since}</small>}
    </span>
  );
}

function PriceTag({ me, price, unit, vat, big = false }) {
  return (
    <span className={'p-price' + (big ? ' big' : '')}>
      <b>{lei(price, unitDecimals(me))}</b>
      <small>
        / {unit} · {vat}
      </small>
    </span>
  );
}

/** Evoluția prețului unui produs: graficul punctelor din oferte și prețul actual. */
function useEscape(onClose) {
  React.useEffect(() => {
    let f = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, []);
}

function EvolutionDialog({ me, item, onClose }) {
  useEscape(onClose);
  let unit = item.now?.ok ? item.now.unit : item.last?.unit,
    pts = item.history
      .filter((h) => h.unit === unit)
      .map((h) => ({ label: shortDate(h.date), sub: h.number, v: h.price })),
    W = 560,
    H = 220,
    P = 36;
  item.now?.ok &&
    item.now.unit === unit &&
    pts.push({ label: 'Astăzi', sub: 'politica în vigoare', v: item.now.unitPrice, now: true });
  let vals = pts.map((p) => p.v),
    min = Math.min(...vals) * 0.98,
    max = Math.max(...vals) * 1.02,
    x = (i) => P + (pts.length === 1 ? (W - 2 * P) / 2 : (i / (pts.length - 1)) * (W - 2 * P)),
    y = (v) => (max === min ? H / 2 : H - P - ((v - min) / (max - min)) * (H - 2 * P));
  return (
    <div className="p-modal-back" onClick={onClose}>
      <div
        className="p-modal"
        role="dialog"
        aria-modal="true"
        aria-label={'Evoluția prețului ' + item.name}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="p-icon-btn p-modal-close" onClick={onClose} aria-label="Închide">
          <CloseIcon />
        </button>
        <span className="p-eyebrow">Evoluția prețului</span>
        <h2>{item.name}</h2>
        <p className="p-muted">{item.spec}</p>
        {pts.length ? (
          <svg className="p-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Graficul prețului">
            {[0, 0.5, 1].map((f) => (
              <g key={f}>
                <line x1={P} x2={W - P} y1={P + f * (H - 2 * P)} y2={P + f * (H - 2 * P)} className="grid" />
                <text x={P - 6} y={P + f * (H - 2 * P) + 4} textAnchor="end">
                  {num(max - f * (max - min), unitDecimals(me) > 2 ? 3 : 2)}
                </text>
              </g>
            ))}
            <polyline points={pts.map((p, i) => x(i) + ',' + y(p.v)).join(' ')} className="line" />
            {pts.map((p, i) => (
              <g key={i}>
                <circle cx={x(i)} cy={y(p.v)} r={p.now ? 5.5 : 4.5} className={p.now ? 'now' : 'dot'} />
                <text x={x(i)} y={H - 10} textAnchor="middle" className="label">
                  {p.label}
                </text>
              </g>
            ))}
          </svg>
        ) : (
          <p className="p-muted">Nu există încă prețuri ofertate pentru acest produs.</p>
        )}
        <table className="p-table">
          <thead>
            <tr>
              <th>Data</th>
              <th>Document</th>
              <th className="r">Preț / {unit}</th>
            </tr>
          </thead>
          <tbody>
            {[...pts].reverse().map((p, i) => (
              <tr key={i} className={p.now ? 'now' : undefined}>
                <td>{p.label}</td>
                <td>{p.sub}</td>
                <td className="r">
                  <b>{lei(p.v, unitDecimals(me))}</b>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Desenul tehnic și fișa produsului: desenate local din dimensiunile trimise de server (fără date interne).
var drawFam = (d) => ({ id: d.familyId, geometry: d.geometry, drawing: d.drawing, name: d.familyName });
function drawingSvg(d, annotate = true) {
  if (!d?.config) return '';
  try {
    return flexDrawingSvg(drawFam(d), d.config, d.material, annotate);
  } catch {
    return '';
  }
}

/** Miniatura desenului: deschide fișa produsului. */
function Thumb({ drawing, label, onClick }) {
  let svg = React.useMemo(() => drawingSvg(drawing, false), [drawing]);
  if (!svg) return null;
  return (
    <button
      type="button"
      className="p-thumb"
      aria-label={'Desenul tehnic · ' + label}
      title="Desenul tehnic și specificațiile"
      onClick={onClick}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

/** Denumirea produsului: deschide fișa (desen tehnic + specificații) când produsul are desen. */
function ProductName({ name, drawing, onOpen, children }) {
  return (
    <h3>
      {drawing ? (
        <button
          type="button"
          className="p-name-link"
          onClick={onOpen}
          title="Desenul tehnic și specificațiile"
        >
          {name}
        </button>
      ) : (
        name
      )}
      {children}
    </h3>
  );
}

/**
 * Fișa produsului: desenul tehnic, specificațiile, prețul (la produsele cu bucată, și echivalentul pe bucată)
 * și prețul ofertat. `sheet`: name, familyName, spec, drawing, price {ok, unitPrice, unit, vat, label},
 * offered {price, unit, number, date}, minimumText, actions.
 */
function ProductSheet({ me, sheet, onClose }) {
  useEscape(onClose);
  let d = sheet.drawing,
    svg = React.useMemo(() => drawingSvg(d), [d]),
    rows = d?.config ? flexSpecRows(drawFam(d), d.config, d) : [],
    p = sheet.price,
    dec = unitDecimals(me),
    perPiece = (x) => (x && x.unit === 'kg' && d?.netGrams > 0 ? (x.price * d.netGrams) / 1e3 : null),
    nowPiece = p?.ok ? perPiece({ unit: p.unit, price: p.unitPrice }) : null,
    offeredPiece = perPiece(sheet.offered);
  return (
    <div className="p-modal-back" onClick={onClose}>
      <div
        className="p-modal p-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={'Fișa produsului ' + sheet.name}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="p-icon-btn p-modal-close" onClick={onClose} aria-label="Închide">
          <CloseIcon />
        </button>
        <span className="p-eyebrow">{d?.familyName || sheet.familyName || 'Fișa produsului'}</span>
        <h2>{sheet.name}</h2>
        {sheet.spec && <p className="p-muted p-sheet-spec">{sheet.spec}</p>}
        <div className="p-sheet-body">
          <div className="p-sheet-drawing">
            {svg ? (
              <div className="p-drawing" dangerouslySetInnerHTML={{ __html: svg }} />
            ) : (
              <p className="p-muted">Desenul tehnic nu este disponibil pentru acest produs.</p>
            )}
            {svg && (
              <small className="p-fine">
                Desen tehnic generat din dimensiunile produsului. Imprimarea este ilustrativă: macheta se
                confirmă separat.
              </small>
            )}
          </div>
          <aside className="p-sheet-side">
            {p?.ok && (
              <div className="p-sheet-price">
                <PriceTag me={me} price={p.unitPrice} unit={p.unit} vat={p.vat} big />
                {p.label && <small className="p-muted">{p.label}</small>}
                {nowPiece != null && (
                  <small className="p-muted">
                    ≈ {lei(nowPiece, dec)} / buc ({num(d.netGrams, 3)} g / buc)
                  </small>
                )}
              </div>
            )}
            {!p?.ok && sheet.request && (
              <p className="p-request-price">
                <b>Preț la cerere</b>
                <small className="p-muted">Adăugați produsul în listă și vă trimitem oferta.</small>
              </p>
            )}
            {sheet.offered && (
              <p className="p-sheet-offered">
                Ofertat:{' '}
                <b>
                  {lei(sheet.offered.price, dec)} / {sheet.offered.unit}
                </b>
                {offeredPiece != null && <> (≈ {lei(offeredPiece, dec)} / buc)</>}
                {sheet.offered.packaging ? ' · ' + sheet.offered.packaging : ''} · {sheet.offered.number} ·{' '}
                {shortDate(sheet.offered.date)}
              </p>
            )}
            {rows.length > 0 && (
              <dl className="p-spec-rows">
                {rows.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            {sheet.minimumText && <p className="p-min">{sheet.minimumText}</p>}
            {sheet.actions && <div className="p-card-actions">{sheet.actions}</div>}
          </aside>
        </div>
      </div>
    </div>
  );
}

/** Ambalarea aleasă în ofertă (sac / husă, tăviță), ca în PDF; la produsele fără ambalare, nimic. */
function packLabel(x) {
  return (
    x?.packagingLabel ||
    { bag: 'Sac / husă', tray: 'Tăviță standard', mini: 'Tăviță mini' }[x?.packaging] ||
    ''
  );
}

/** Fișa unui produs din „Produsele mele”: prețul de azi în aceleași condiții și ultimul preț ofertat. */
function mineSheet(item, extra = {}) {
  let now = item.now;
  return {
    name: item.name,
    familyName: item.familyName,
    spec: item.spec,
    drawing: item.drawing,
    price: now?.ok
      ? {
          ok: true,
          unitPrice: now.unitPrice,
          unit: now.unit,
          vat: now.vat,
          label:
            'astăzi, la ' +
            qty(now.quantity, now.unit) +
            ' ' +
            now.unit +
            (packLabel(now) ? ' · ' + packLabel(now) : '') +
            ' · ' +
            DELIVERY_SHORT[now.delivery],
        }
      : null,
    offered: item.last
      ? {
          price: item.last.price,
          unit: item.last.unit,
          number: item.last.number,
          date: item.last.date,
          packaging: item.last.packagingLabel,
        }
      : null,
    request: !!now?.request,
    minimumText: now?.minimumText,
    ...extra,
  };
}

/** Butoanele din fișă: adaugă în listă (calculator) și evoluția prețului. */
function mineActions(item, { add, inList, onEvolution, close }) {
  let now = item.now;
  return (
    <>
      {(now?.ok || now?.request) && (
        <button
          className="p-btn primary small"
          disabled={inList(item.ref)}
          onClick={() => (
            add(
              { ...item, unit: now.unit, quantity: now.quantity },
              { unit: now.unit, quantity: now.quantity, packaging: now.packaging },
            ),
            close()
          )}
        >
          <PlusIcon size={15} /> {inList(item.ref) ? 'În listă' : now.ok ? 'Calculează' : 'Cere ofertă'}
        </button>
      )}
      {item.history.length > 0 && (
        <button className="p-btn small" onClick={() => (close(), onEvolution(item))}>
          <ChartIcon size={15} /> Evoluție
        </button>
      )}
    </>
  );
}

function ProductCard({ me, item, add, inList, onEvolution, onSheet, compact = false }) {
  let docs = useProductDocs(),
    now = item.now,
    last = item.last,
    sameUnit = now?.ok && last && now.unit === last.unit,
    values = item.history.filter((h) => h.unit === (now?.unit || last?.unit)).map((h) => h.price);
  now?.ok && sameUnit && values.push(now.unitPrice);
  return (
    <article className={'p-card p-product' + (compact ? ' compact' : '')}>
      <div className="p-product-top">
        <span className="p-chip">{item.familyName}</span>
        {inList(item.ref) && (
          <span className="p-chip ok">
            <CheckIcon size={13} /> în listă
          </span>
        )}
        <Thumb drawing={item.drawing} label={item.name} onClick={() => onSheet(item)} />
      </div>
      <ProductName name={item.name} drawing={item.drawing} onOpen={() => onSheet(item)} />
      <p className="p-spec">{item.spec}</p>
      {item.available === false || !now ? (
        <p className="p-muted p-unavailable">
          Produsul nu mai este în oferta curentă. Contactați consultantul pentru o alternativă.
        </p>
      ) : now.ok ? (
        <div className="p-product-price">
          <div>
            <PriceTag me={me} price={now.unitPrice} unit={now.unit} vat={now.vat} big />
            <small className="p-muted">
              la {qty(now.quantity, now.unit)} {now.unit}
              {packLabel(now) ? ' · ' + packLabel(now) : ''} · {DELIVERY_SHORT[now.delivery]}
            </small>
            {sameUnit && <Delta before={last.price} after={now.unitPrice} since={shortDate(last.date)} />}
          </div>
          <Spark values={values} />
        </div>
      ) : now.request ? (
        <p className="p-request-price">
          <b>Preț la cerere</b>
          <small className="p-muted">Adăugați produsul în listă și vă trimitem oferta.</small>
        </p>
      ) : (
        <p className="p-muted">{now.error}</p>
      )}
      {now?.minimumText && <p className="p-min">{now.minimumText}</p>}
      <div className="p-card-actions">
        {(now?.ok || now?.request) && (
          <button
            className="p-btn primary small"
            onClick={() =>
              add(
                { ...item, unit: now.unit, quantity: now.quantity },
                { unit: now.unit, quantity: now.quantity, packaging: now.packaging },
              )
            }
            disabled={inList(item.ref)}
          >
            <PlusIcon size={15} /> {inList(item.ref) ? 'În listă' : now.ok ? 'Calculează' : 'Cere ofertă'}
          </button>
        )}
        {item.history.length > 0 && (
          <button className="p-btn small" onClick={() => onEvolution(item)}>
            <ChartIcon size={15} /> Evoluție
          </button>
        )}
        <ProductDocLinks doc={docs[item.ref]} />
      </div>
    </article>
  );
}

export function HomePage({ me, list, add, inList }) {
  let [evo, setEvo] = React.useState(null),
    [sheet, setSheet] = React.useState(null),
    openSheet = (item) =>
      setSheet(
        mineSheet(item, {
          actions: mineActions(item, { add, inList, onEvolution: setEvo, close: () => setSheet(null) }),
        }),
      ),
    first = (me.client.contactName || '').trim().split(/\s+/)[0],
    lastOffer = me.offers[0],
    pending = me.requests.filter((r) => r.status === 'new').length;
  return (
    <>
      <section className="p-hero">
        <div className="p-hero-in">
          <span className="p-pagehead-icon" aria-hidden="true">
            <HomeIcon size={18} />
          </span>
          <span className="p-eyebrow light">{me.client.name}</span>
          <h1>Bună ziua{first ? ', ' + first : ''}.</h1>
          <p>
            Prețurile produselor ofertate dumneavoastră sunt actualizate după politica ELECTRIC în vigoare din{' '}
            {date(me.policy.since)}. Pentru celelalte produse din catalog cereți ofertă.
          </p>
          <div className="p-hero-actions">
            <a className="p-btn primary" href="#/produse">
              Produsele mele <ArrowIcon size={16} />
            </a>
            <a className="p-btn ghost-light" href="#/catalog">
              Catalogul complet
            </a>
          </div>
        </div>
      </section>
      <div className="p-wrap">
        {/* 2.24.0: documentele de semnat și termenul de plată agreat, evidențiate */}
        {me.docsToSign > 0 && (
          <a className="p-sign-banner" href="#/documente" data-home-sign>
            <b>
              {me.docsToSign === 1
                ? 'Aveți un document de semnat'
                : 'Aveți ' + me.docsToSign + ' documente de semnat'}
            </b>
            <span>Contractul sau actul adițional vă așteaptă în „Documente”.</span>
            <ArrowIcon size={16} />
          </a>
        )}
        <PaymentTerm days={me.profile.paymentDays} note={me.profile.paymentNote} compact />
        <div className="p-stats">
          <a className="p-stat" href="#/produse">
            <BoxIcon />
            <b>{me.mine.filter((m) => m.offered).length}</b>
            <span>produse ofertate</span>
          </a>
          <a className="p-stat" href="#/oferte">
            <FileIcon />
            <b>{lastOffer ? shortDate(lastOffer.date) : '—'}</b>
            <span>{lastOffer ? 'ultima ofertă · ' + lastOffer.number : 'nicio ofertă încă'}</span>
          </a>
          <a className="p-stat" href="#/lista">
            <ListIcon />
            <b>{list.lines.length}</b>
            <span>poziții în lista mea</span>
          </a>
          <a className="p-stat" href="#/oferte">
            <SendIcon />
            <b>{me.requests.length}</b>
            <span>
              {pending
                ? pending + (pending === 1 ? ' cerere în lucru' : ' cereri în lucru')
                : 'cereri trimise'}
            </span>
          </a>
        </div>
        <div className="p-section-head">
          <h2>Produsele mele</h2>
          <a href="#/produse" className="p-more">
            Toate produsele <ArrowIcon size={15} />
          </a>
        </div>
        {me.mine.length ? (
          <div className="p-grid p-grid-3">
            {me.mine.slice(0, 3).map((m) => (
              <ProductCard
                key={m.ref}
                me={me}
                item={m}
                add={add}
                inList={inList}
                onEvolution={setEvo}
                onSheet={openSheet}
                compact
              />
            ))}
          </div>
        ) : (
          <Empty
            icon={BoxIcon}
            title="Încă nu aveți produse ofertate"
            actions={
              <a className="p-btn primary" href="#/catalog">
                Deschide catalogul
              </a>
            }
          >
            Alegeți produse din catalog și cereți-ne oferta.
          </Empty>
        )}
        <div className="p-two">
          <section className="p-card p-pad">
            <div className="p-section-head tight">
              <h2>Oferte recente</h2>
              <a href="#/oferte" className="p-more">
                Toate <ArrowIcon size={15} />
              </a>
            </div>
            {me.offers.length ? (
              <ul className="p-offer-list">
                {me.offers.slice(0, 4).map((o) => (
                  <li key={o.id}>
                    <span className="p-offer-icon">
                      <FileIcon size={18} />
                    </span>
                    <span>
                      <b>
                        {o.title}
                        {o.revision > 1 && <span className="p-chip">Revizia {o.revision}</span>}
                      </b>
                      <small>
                        {o.number} · {shortDate(o.date)} · {o.positions}{' '}
                        {o.positions === 1 ? 'poziție' : 'poziții'}
                      </small>
                    </span>
                    <a
                      className="p-icon-btn"
                      href={offerPdfUrl(o.id, true)}
                      aria-label={'Descarcă ' + o.number}
                    >
                      <DownloadIcon />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="p-muted">Ofertele primite de la ELECTRIC vor apărea aici.</p>
            )}
          </section>
          <section className="p-card p-pad p-howto">
            <h2>Cum funcționează</h2>
            <ol>
              <li>
                <b>Verificați prețurile actuale</b> la produsele ofertate și evoluția lor.
              </li>
              <li>
                <b>Calculați</b> alte cantități sau adăugați în listă produse noi din catalog (preț la
                cerere).
              </li>
              <li>
                <b>Trimiteți cererea</b>. Consultantul ELECTRIC vă trimite oferta fermă, iar produsele
                ofertate apar cu preț în portal.
              </li>
            </ol>
            <div className="p-contact">
              <a href={'tel:' + me.company.phone.replace(/\s/g, '')}>
                <PhoneIcon size={16} /> {me.company.phone}
              </a>
              <a href={'mailto:' + me.company.email}>
                <MailIcon size={16} /> {me.company.email}
              </a>
            </div>
          </section>
        </div>
      </div>
      {evo && <EvolutionDialog me={me} item={evo} onClose={() => setEvo(null)} />}
      {sheet && <ProductSheet me={me} sheet={sheet} onClose={() => setSheet(null)} />}
    </>
  );
}

export function ProductsPage({ me, add, inList }) {
  let [evo, setEvo] = React.useState(null),
    [sheet, setSheet] = React.useState(null),
    openSheet = (item) =>
      setSheet(
        mineSheet(item, {
          actions: mineActions(item, { add, inList, onEvolution: setEvo, close: () => setSheet(null) }),
        }),
      ),
    [q, setQ] = React.useState(''),
    items = me.mine.filter((m) => fold(m.name + ' ' + m.spec).includes(fold(q)));
  return (
    <div className="p-wrap">
      <PageHead
        icon={BoxIcon}
        eyebrow="Prețuri pentru compania dumneavoastră"
        title="Produsele mele"
        actions={
          me.mine.length > 6 && (
            <label className="p-search">
              <SearchIcon size={17} />
              <input
                placeholder="Caută produsul…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                aria-label="Caută produsul"
              />
            </label>
          )
        }
      >
        Produsele din ofertele primite, cu prețul de astăzi în aceleași condiții (cantitate, ambalare,
        livrare) și evoluția față de ofertele anterioare.
      </PageHead>
      {items.length ? (
        <div className="p-grid">
          {items.map((m) => (
            <ProductCard
              key={m.ref}
              me={me}
              item={m}
              add={add}
              inList={inList}
              onEvolution={setEvo}
              onSheet={openSheet}
            />
          ))}
        </div>
      ) : (
        <Empty
          icon={BoxIcon}
          title={me.mine.length ? 'Niciun produs găsit' : 'Încă nu aveți produse ofertate'}
          actions={
            <a className="p-btn primary" href="#/catalog">
              Deschide catalogul
            </a>
          }
        >
          {me.mine.length ? 'Încercați altă căutare.' : 'Produsele din ofertele ELECTRIC vor apărea aici.'}
        </Empty>
      )}
      {evo && <EvolutionDialog me={me} item={evo} onClose={() => setEvo(null)} />}
      {sheet && <ProductSheet me={me} sheet={sheet} onClose={() => setSheet(null)} />}
    </div>
  );
}

export function CatalogPage({ me, add, inList, notify }) {
  let [data, setData] = React.useState(null),
    [sheet, setSheet] = React.useState(null),
    [fam, setFam] = React.useState('all'),
    [sub, setSub] = React.useState(null),
    [q, setQ] = React.useState(''),
    [recipe, setRecipe] = React.useState({});
  React.useEffect(() => {
    portalApi('catalog', { delivery: 'exw' })
      .then(setData)
      .catch((e) => notify(e.message, 'error'));
  }, []);
  let families = data ? data.families.filter((f) => data.products.some((p) => p.family === f.value)) : [],
    shown = data
      ? data.products.filter(
          (p) =>
            (fam === 'all' || p.family === fam) &&
            (!sub || p.sub === sub) &&
            fold(p.name + ' ' + p.spec).includes(fold(q)),
        )
      : [];
  return (
    <div className="p-wrap">
      <PageHead
        icon={GridIcon}
        eyebrow="Catalog ELECTRIC"
        title="Adăugați produse noi"
        actions={
          <label className="p-search">
            <SearchIcon size={17} />
            <input
              placeholder="Caută: volum, filet, material…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Caută în catalog"
            />
          </label>
        }
      >
        Toate produsele ELECTRIC. Prețul apare la produsele ofertate companiei dumneavoastră; pentru celelalte
        adăugați-le în listă și trimiteți cererea: consultantul vă trimite oferta, iar produsele intră în
        oferta dumneavoastră.
      </PageHead>
      {!data ? (
        <div className="p-skeleton-list">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} />
          ))}
        </div>
      ) : (
        <>
          <div className="p-pills" role="tablist" aria-label="Familii de produse">
            <button role="tab" aria-selected={fam === 'all'} onClick={() => (setFam('all'), setSub(null))}>
              Toate <small>{data.products.length}</small>
            </button>
            {families.map((f) => (
              <button
                key={f.value}
                role="tab"
                aria-selected={fam === f.value}
                onClick={() => (setFam(f.value), setSub(null))}
              >
                {f.label} <small>{data.products.filter((p) => p.family === f.value).length}</small>
              </button>
            ))}
          </div>
          {fam !== 'all' &&
            (() => {
              // 2.19.0: subcategoriile familiei alese (la ambalaje flexibile: Folii, Saci, Pungi…).
              let subs = (data.subs?.[fam] || []).filter((x) =>
                data.products.some((p) => p.family === fam && p.sub === x.value),
              );
              return subs.length > 1 ? (
                <div className="p-pills p-subpills" role="tablist" aria-label="Subcategorii">
                  <button role="tab" aria-selected={!sub} onClick={() => setSub(null)}>
                    Toate
                  </button>
                  {subs.map((x) => (
                    <button
                      key={x.value}
                      role="tab"
                      aria-selected={sub === x.value}
                      onClick={() => setSub(x.value)}
                    >
                      {x.label}{' '}
                      <small>
                        {data.products.filter((p) => p.family === fam && p.sub === x.value).length}
                      </small>
                    </button>
                  ))}
                </div>
              ) : null;
            })()}
          {shown.length ? (
            <div className="p-catalog">
              {shown.map((p) => {
                let r = recipe[p.ref] || '',
                  chosen = p.recipes?.find((x) => x.ref === r),
                  ref = chosen ? chosen.ref : p.ref,
                  addIt = () =>
                    add(chosen ? { ...p, ref, spec: 'Material: ' + chosen.name } : p, {
                      unit: p.unit,
                      quantity: p.quantity,
                    }),
                  open = () =>
                    setSheet({
                      name: p.name,
                      familyName: p.familyName,
                      spec: p.spec,
                      drawing: p.drawing,
                      price: p.offered
                        ? {
                            ok: true,
                            unitPrice: p.unitPrice,
                            unit: p.unit,
                            vat: p.vat,
                            label:
                              'la ' + qty(p.quantity, p.unit) + ' ' + p.unit + ' · ridicare de la fabrică',
                          }
                        : null,
                      request: !p.offered,
                      minimumText: p.minimumText,
                      actions: (
                        <button
                          className="p-btn primary small"
                          disabled={inList(ref)}
                          onClick={() => (addIt(), setSheet(null))}
                        >
                          <PlusIcon size={15} />{' '}
                          {inList(ref) ? 'În listă' : p.offered ? 'Adaugă în listă' : 'Cere ofertă'}
                        </button>
                      ),
                    });
                return (
                  <article key={p.ref} className={'p-row' + (p.drawing ? ' with-thumb' : '')}>
                    <div className="p-row-main">
                      <Thumb drawing={p.drawing} label={p.name} onClick={open} />
                      <span className="p-row-fam">{p.familyName}</span>
                      <ProductName name={p.name} drawing={p.drawing} onOpen={open}>
                        {p.mine && <span className="p-chip gold">ofertat</span>}
                      </ProductName>
                      <p className="p-spec">{p.spec}</p>
                      {p.recipes?.length > 0 && (
                        <label className="p-inline-select">
                          <span>Material</span>
                          <select
                            value={r}
                            onChange={(e) => setRecipe((x) => ({ ...x, [p.ref]: e.target.value }))}
                          >
                            <option value="">Ca în specificație</option>
                            {p.recipes.map((x) => (
                              <option key={x.ref} value={x.ref}>
                                {x.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                    </div>
                    <div className="p-row-price">
                      {!p.offered ? (
                        <span className="p-request-price">
                          <b>Preț la cerere</b>
                        </span>
                      ) : chosen ? (
                        <small className="p-muted">prețul se calculează în listă</small>
                      ) : (
                        <>
                          <PriceTag me={me} price={p.unitPrice} unit={p.unit} vat={p.vat} />
                          <small className="p-muted">
                            la {qty(p.quantity, p.unit)} {p.unit}
                          </small>
                        </>
                      )}
                      {p.minimumText && <small className="p-min">{p.minimumText}</small>}
                    </div>
                    <button
                      className={'p-btn small' + (inList(ref) ? '' : ' primary')}
                      disabled={inList(ref)}
                      onClick={addIt}
                    >
                      {inList(ref) ? (
                        <>
                          <CheckIcon size={15} /> În listă
                        </>
                      ) : (
                        <>
                          <PlusIcon size={15} /> {p.offered ? 'Adaugă' : 'Cere ofertă'}
                        </>
                      )}
                    </button>
                  </article>
                );
              })}
            </div>
          ) : (
            <Empty icon={GridIcon} title="Niciun produs găsit">
              Încercați altă căutare sau altă familie.
            </Empty>
          )}
        </>
      )}
      {sheet && <ProductSheet me={me} sheet={sheet} onClose={() => setSheet(null)} />}
    </div>
  );
}

/** Cantitatea unei poziții: număr + unitate. Valoarea se trimite la calcul doar după o scurtă pauză. */
function QtyInput({ value, unit, units, onChange, onUnit }) {
  let [text, setText] = React.useState(num(value, unit === 'kg' && value % 1 ? 2 : 0));
  React.useEffect(() => {
    setText(num(value, unit === 'kg' && value % 1 ? 2 : 0));
  }, [value, unit]);
  let commit = () => {
    let v = Number(String(text).replace(/\./g, '').replace(',', '.').replace(/\s/g, ''));
    v > 0 && Number.isFinite(v)
      ? onChange(unit === 'kg' ? Math.round(v * 100) / 100 : Math.round(v))
      : setText(num(value));
  };
  return (
    <div className="p-qty">
      <input
        inputMode="decimal"
        aria-label="Cantitate"
        data-kind={unit === 'kg' ? 'decimal' : 'integer'}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      {units && units.length > 1 ? (
        <select aria-label="Unitatea" value={unit} onChange={(e) => onUnit(e.target.value)}>
          {units.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
      ) : (
        <span>{unit}</span>
      )}
    </div>
  );
}

export function ListPage({ me, list, setList, notify, reload }) {
  let [priced, setPriced] = React.useState(null),
    [sheet, setSheet] = React.useState(null),
    [busy, setBusy] = React.useState(false),
    [note, setNote] = React.useState(''),
    [sent, setSent] = React.useState(null),
    key = React.useRef(uuid()),
    lines = list.lines;
  React.useEffect(() => {
    if (!lines.length)
      return void setPriced({ lines: [], total: 0, vat: me.client.retail ? 'TVA inclus' : 'fără TVA' });
    let stop = false,
      id = setTimeout(async () => {
        try {
          let r = await portalApi('price', {
            delivery: list.delivery,
            items: lines.map((l) => ({
              key: l.key,
              ref: l.ref,
              unit: l.unit,
              quantity: l.quantity,
              packaging: l.packaging,
            })),
          });
          stop || setPriced(r);
        } catch (e) {
          stop || notify(e.message, 'error');
        }
      }, 280);
    return () => {
      stop = true;
      clearTimeout(id);
    };
  }, [lines, list.delivery]);
  let byKey = Object.fromEntries((priced?.lines || []).map((l) => [l.key, l])),
    set = (k, patch) => {
      setList((l) => ({ ...l, lines: l.lines.map((x) => (x.key === k ? { ...x, ...patch } : x)) }));
      key.current = uuid();
    },
    below = lines.filter((l) => byKey[l.key]?.belowMinimum),
    // 2.17.0: pozițiile „la cerere” (produse neofertate încă) se trimit; doar erorile reale opresc trimiterea.
    asked = lines.filter(
      (l) => byKey[l.key]?.request && !/cantit|convers|multiplu|întreg/i.test(byKey[l.key].error || ''),
    ),
    failed = lines.filter((l) => byKey[l.key] && !byKey[l.key].ok && !asked.includes(l));
  async function send() {
    setBusy(true);
    try {
      let r = await portalApi('request', {
        requestKey: key.current,
        delivery: list.delivery,
        note,
        items: lines.map((l) => ({
          key: l.key,
          ref: l.ref,
          unit: l.unit,
          quantity: l.quantity,
          packaging: l.packaging,
        })),
      });
      setSent(r.request);
      key.current = uuid();
      reload();
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setBusy(false);
    }
  }
  if (sent)
    return (
      <div className="p-wrap">
        <div className="p-card p-success">
          <span className="p-success-icon">
            <CheckIcon size={30} />
          </span>
          <span className="p-eyebrow">Cererea {sent.number}</span>
          <h1>Mulțumim! Am primit cererea.</h1>
          <p>
            Consultantul ELECTRIC verifică pozițiile și vă confirmă oferta fermă și termenul de livrare.
            Cererea apare și în pagina Oferte.
          </p>
          <div className="p-hero-actions center">
            <button
              className="p-btn primary"
              onClick={() => {
                setList((l) => ({ ...l, lines: [] }));
                setNote('');
                setSent(null);
              }}
            >
              Golește lista și începe alta
            </button>
            <button className="p-btn" onClick={() => setSent(null)}>
              Păstrează lista
            </button>
          </div>
        </div>
      </div>
    );
  return (
    <div className="p-wrap">
      <PageHead icon={ListIcon} eyebrow="Calculator de prețuri și cerere de ofertă" title="Lista mea">
        Modificați cantitățile, unitatea, ambalarea sau livrarea: prețurile produselor ofertate se
        recalculează imediat. Produsele noi apar „la cerere”. Când lista este gata, trimiteți-ne cererea.
      </PageHead>
      {!lines.length ? (
        <Empty
          icon={ListIcon}
          title="Lista este goală"
          actions={
            <>
              <a className="p-btn primary" href="#/produse">
                Produsele mele
              </a>
              <a className="p-btn" href="#/catalog">
                Catalog
              </a>
            </>
          }
        >
          Adăugați produse din „Produsele mele” sau din catalog.
        </Empty>
      ) : (
        <div className="p-list-layout">
          <div className="p-list">
            {lines.map((l) => {
              let r = byKey[l.key],
                open = () =>
                  setSheet({
                    name: r.name,
                    familyName: r.familyName,
                    spec: r.spec,
                    drawing: r.drawing,
                    price: r.ok
                      ? {
                          ok: true,
                          unitPrice: r.unitPrice,
                          unit: r.unit,
                          vat: r.vat,
                          label:
                            'la ' +
                            qty(r.quantity, r.unit) +
                            ' ' +
                            r.unit +
                            ' · ' +
                            (list.delivery === 'truck' ? 'livrare ELECTRIC' : 'ridicare de la fabrică'),
                        }
                      : null,
                    minimumText: r.minimumText,
                  });
              return (
                <article key={l.key} className={'p-card p-line' + (r?.belowMinimum ? ' warn' : '')}>
                  <div className="p-line-head">
                    {r?.drawing && <Thumb drawing={r.drawing} label={r.name} onClick={open} />}
                    <div className="p-line-title">
                      <span className="p-row-fam">{r?.familyName || l.familyName}</span>
                      <ProductName name={r?.name || l.name} drawing={r?.drawing} onOpen={open} />
                      <p className="p-spec">{r?.spec || l.spec}</p>
                    </div>
                    <button
                      className="p-icon-btn"
                      aria-label={'Elimină ' + l.name}
                      onClick={() =>
                        setList((x) => ({ ...x, lines: x.lines.filter((y) => y.key !== l.key) }))
                      }
                    >
                      <TrashIcon />
                    </button>
                  </div>
                  <div className="p-line-body">
                    <div className="p-line-controls">
                      <QtyInput
                        value={l.quantity}
                        unit={l.unit}
                        units={r?.units}
                        onChange={(v) => set(l.key, { quantity: v })}
                        onUnit={(u) => set(l.key, { unit: u })}
                      />
                      {r?.packagingOptions?.length > 0 && (
                        <select
                          className="p-select"
                          aria-label="Ambalare"
                          value={l.packaging || r.packaging || 'bag'}
                          onChange={(e) => set(l.key, { packaging: e.target.value })}
                        >
                          {r.packagingOptions.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                    <div className="p-line-price">
                      {!r ? (
                        <span className="p-shimmer" />
                      ) : r.ok ? (
                        <>
                          <PriceTag me={me} price={r.unitPrice} unit={r.unit} vat={r.vat} />
                          <b className="p-line-total">{lei(r.total)}</b>
                        </>
                      ) : asked.includes(l) ? (
                        <span className="p-request-price">
                          <b>Preț la cerere</b>
                          <small className="p-muted">vă trimitem oferta</small>
                        </span>
                      ) : (
                        <small className="p-muted">{r.error}</small>
                      )}
                    </div>
                  </div>
                  {(r?.ok || r?.request) && (r.kg != null || r.minimumText) && (
                    <p className={'p-line-note' + (r.belowMinimum ? ' warn' : '')}>
                      {r.kg != null && (
                        <span>
                          ≈ {num(r.kg, 1)} kg{r.pieces != null ? ' · ' + num(r.pieces) + ' buc' : ''}
                        </span>
                      )}
                      {r.minimumText && (
                        <span>{r.belowMinimum ? 'Sub minim. ' + r.minimumText : r.minimumText}</span>
                      )}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
          <aside className="p-card p-summary">
            <h2>Rezumat</h2>
            <div className="p-delivery" role="radiogroup" aria-label="Livrare">
              {[
                ['exw', FactoryIcon, 'Ridicare de la fabrică', 'Focșani'],
                [
                  'truck',
                  TruckIcon,
                  'Livrare ELECTRIC',
                  me.profile.deliveryText || [me.client.city, me.client.county].filter(Boolean).join(', '),
                ],
              ].map(([v, Icon, label, sub]) => (
                <button
                  key={v}
                  role="radio"
                  aria-checked={list.delivery === v}
                  onClick={() => (setList((l) => ({ ...l, delivery: v })), (key.current = uuid()))}
                >
                  <Icon size={20} />
                  <span>
                    <b>{label}</b>
                    <small>{sub}</small>
                  </span>
                </button>
              ))}
            </div>
            {list.delivery === 'truck' && lines.some((l) => l.familyName === 'Ambalaje flexibile') && (
              <p className="p-fine p-pallex">
                Ambalajele flexibile se livrează pe paleți, prin Pallex: transportul este calculat pe numărul
                de paleți ai cantității.
              </p>
            )}
            <dl className="p-totals">
              <div>
                <dt>Poziții</dt>
                <dd>{lines.length}</dd>
              </div>
              {asked.length < lines.length && (
                <div className="total">
                  <dt>{asked.length ? 'Valoare estimată (produsele cu preț)' : 'Valoare estimată'}</dt>
                  <dd>
                    {priced ? lei(priced.total) : '…'}
                    <small>{priced?.vat}</small>
                  </dd>
                </div>
              )}
              {asked.length > 0 && (
                <div>
                  <dt>La cerere</dt>
                  <dd>{asked.length}</dd>
                </div>
              )}
            </dl>
            {asked.length > 0 && (
              <p className="p-fine">
                Pentru produsele „la cerere” consultantul ELECTRIC vă trimite oferta; după aceea prețul lor
                apare și aici, în portal.
              </p>
            )}
            <label className="p-field">
              <span>Mesaj pentru consultant (opțional)</span>
              <textarea
                rows={3}
                maxLength={2000}
                value={note}
                placeholder="Ex.: termen dorit, livrări eșalonate, culoare…"
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            {below.length > 0 && (
              <p className="p-error">Ajustați cantitățile sub minimul de fabricație înainte de trimitere.</p>
            )}
            <button
              className="p-btn primary wide"
              disabled={busy || !priced || below.length > 0 || failed.length === lines.length}
              onClick={send}
            >
              <SendIcon size={17} /> {busy ? 'Se trimite…' : 'Trimite cererea către ELECTRIC'}
            </button>
            <p className="p-fine">
              Prețuri estimative, calculate după politica comercială în vigoare. Oferta fermă și
              disponibilitatea vă sunt confirmate de consultantul ELECTRIC.
            </p>
          </aside>
        </div>
      )}
      {sheet && <ProductSheet me={me} sheet={sheet} onClose={() => setSheet(null)} />}
    </div>
  );
}

export function OffersPage({ me }) {
  let [open, setOpen] = React.useState(null),
    [sheet, setSheet] = React.useState(null),
    byRef = Object.fromEntries(me.mine.map((m) => [m.ref, m])),
    dec = unitDecimals(me),
    // Fișa unei poziții din ofertă: prețul ofertat în acea ofertă, desenul și prețul de azi ale produsului.
    openLine = (o, l) =>
      setSheet(
        mineSheet(byRef[l.ref], {
          offered: {
            price: l.unitPrice,
            unit: l.unit,
            number: o.number,
            date: o.date,
            packaging: l.packaging,
          },
        }),
      );
  return (
    <div className="p-wrap">
      <PageHead icon={FileIcon} eyebrow="Documente" title="Oferte și cereri">
        Ofertele transmise de ELECTRIC (PDF) și cererile trimise din portal.
      </PageHead>
      <div className="p-two wide-left">
        <section className="p-card p-pad">
          <h2>Oferte primite</h2>
          {me.offers.length ? (
            <ul className="p-offer-list big">
              {me.offers.map((o) => (
                <li key={o.id}>
                  <span className="p-offer-icon">
                    <FileIcon size={18} />
                  </span>
                  <span>
                    <b>
                      {o.title}
                      {o.revision > 1 && <span className="p-chip">Revizia {o.revision}</span>}
                    </b>
                    <small>
                      {o.number} · {date(o.date)} · {o.positions} {o.positions === 1 ? 'poziție' : 'poziții'}{' '}
                      · {o.delivery.toLowerCase()} · {o.vat}
                    </small>
                    {o.previous?.length > 0 && (
                      <small className="p-revnote">
                        {o.cumulative
                          ? 'Oferta completă, în ultima revizie: cuprinde și pozițiile din ' +
                            (o.previous.length === 1 ? 'revizia anterioară.' : 'reviziile anterioare.')
                          : 'Ultima revizie înlocuiește ' +
                            (o.previous.length === 1 ? 'revizia anterioară' : 'reviziile anterioare') +
                            ' (unele poziții nu mai sunt ofertate).'}
                      </small>
                    )}
                  </span>
                  <span className="p-offer-actions">
                    {o.lines?.length > 0 && (
                      <button
                        className="p-btn small"
                        aria-expanded={open === o.id}
                        onClick={() => setOpen(open === o.id ? null : o.id)}
                      >
                        Poziții
                      </button>
                    )}
                    <a className="p-btn small" href={offerPdfUrl(o.id)} target="_blank" rel="noreferrer">
                      Vezi
                    </a>
                    <a
                      className="p-icon-btn"
                      href={offerPdfUrl(o.id, true)}
                      aria-label={'Descarcă ' + o.number}
                    >
                      <DownloadIcon />
                    </a>
                  </span>
                  {o.previous?.length > 0 && (
                    <details className="p-prev-revs">
                      <summary>
                        {o.previous.length === 1
                          ? 'Revizia anterioară (istoric)'
                          : o.previous.length + ' revizii anterioare (istoric)'}
                      </summary>
                      <ul>
                        {o.previous.map((x) => (
                          <li key={x.id}>
                            <span>
                              {x.revision > 1 ? 'Revizia ' + x.revision : 'Oferta inițială'} ·{' '}
                              {shortDate(x.date)} · {x.positions} {x.positions === 1 ? 'poziție' : 'poziții'}{' '}
                              · {x.number}
                            </span>
                            <a href={offerPdfUrl(x.id)} target="_blank" rel="noreferrer">
                              PDF
                            </a>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                  {open === o.id && (
                    <ul className="p-offer-lines">
                      {o.lines.map((l, i) => {
                        let m = byRef[l.ref];
                        return (
                          <li key={i}>
                            {m?.drawing && (
                              <Thumb drawing={m.drawing} label={l.name} onClick={() => openLine(o, l)} />
                            )}
                            {!m?.drawing && <span className="p-thumb-ph" aria-hidden="true" />}
                            <span>
                              {m?.drawing ? (
                                <button type="button" className="p-name-link" onClick={() => openLine(o, l)}>
                                  {l.name}
                                </button>
                              ) : (
                                <b className="p-line-name">{l.name}</b>
                              )}
                              <small>{l.spec}</small>
                              {l.packaging && <small className="p-pack">Ambalare: {l.packaging}</small>}
                            </span>
                            <span className="r">
                              <b>
                                {lei(l.unitPrice, dec)} / {l.unit}
                              </b>
                              <small>
                                {qty(l.quantity, l.unit)} {l.unit}
                              </small>
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-muted">Ofertele primite de la ELECTRIC vor apărea aici.</p>
          )}
        </section>
        <section className="p-card p-pad">
          <h2>Cereri trimise</h2>
          {me.requests.length ? (
            <ul className="p-requests">
              {me.requests.map((r) => (
                <li key={r.id}>
                  <div>
                    <b>{r.number}</b>
                    <span className={'p-chip ' + (r.status === 'new' ? 'gold' : 'ok')}>
                      {r.status === 'offered'
                        ? 'Ofertată · ' + r.offerNumber
                        : r.status === 'done'
                          ? 'Preluată de consultant'
                          : 'Trimisă'}
                    </span>
                  </div>
                  <small>
                    {date(r.createdAt)} · {r.lines.length} {r.lines.length === 1 ? 'poziție' : 'poziții'} ·{' '}
                    {lei(r.total)}
                  </small>
                  <ul>
                    {r.lines.slice(0, 4).map((l, i) => (
                      <li key={i}>
                        {l.name} — {qty(l.quantity, l.unit)} {l.unit}
                      </li>
                    ))}
                    {r.lines.length > 4 && <li>… și încă {r.lines.length - 4}</li>}
                  </ul>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-muted">Cererile trimise din „Lista mea” apar aici.</p>
          )}
        </section>
      </div>
      {sheet && <ProductSheet me={me} sheet={sheet} onClose={() => setSheet(null)} />}
    </div>
  );
}

export function AccountPage({ me, notify, reload }) {
  let [cur, setCur] = React.useState(''),
    [next, setNext] = React.useState(''),
    [busy, setBusy] = React.useState(false),
    [editing, setEditing] = React.useState(false);
  async function change(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await portalApi('password', { current: cur, next });
      setCur('');
      setNext('');
      notify('Parola a fost schimbată.');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="p-wrap narrow">
      <PageHead icon={UserIcon} eyebrow="Contul meu" title={me.client.name}>
        {[me.profile.cui && 'CUI ' + me.profile.cui, me.profile.regCom].filter(Boolean).join(' · ')}
      </PageHead>
      <PaymentTerm days={me.profile.paymentDays} note={me.profile.paymentNote} />
      <section className="p-card p-pad p-company-card">
        <div className="p-company-card-head">
          <h2>Datele firmei</h2>
          {!editing && (
            <button className="p-btn small" onClick={() => setEditing(true)}>
              Modifică
            </button>
          )}
        </div>
        {editing ? (
          <CompanyForm
            me={me}
            submitLabel="Salvează datele"
            onCancel={() => setEditing(false)}
            onSaved={async () => {
              await reload();
              setEditing(false);
              notify('Datele firmei au fost actualizate.');
            }}
          />
        ) : (
          <CompanySummary me={me} />
        )}
      </section>
      <WorkPointsCard me={me} notify={notify} reload={reload} />
      <div className="p-two">
        <section className="p-card p-pad">
          <h2>Date de autentificare</h2>
          <p className="p-muted">
            Utilizator: <b>{me.client.email}</b>. Pentru schimbarea adresei, contactați consultantul ELECTRIC.
          </p>
          <form onSubmit={change} className="p-form">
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
                minLength={10}
                value={next}
                onChange={(e) => setNext(e.target.value)}
              />
              <small>Cel puțin 10 caractere.</small>
            </label>
            <button className="p-btn primary" disabled={busy || next.length < 10}>
              {busy ? 'Se salvează…' : 'Schimbă parola'}
            </button>
          </form>
        </section>
        <section className="p-card p-pad p-howto">
          <h2>Contact ELECTRIC</h2>
          <p className="p-muted">
            Pentru oferte ferme, comenzi și livrări, consultantul ELECTRIC vă stă la dispoziție.
          </p>
          <div className="p-contact">
            <a href={'tel:' + me.company.phone.replace(/\s/g, '')}>
              <PhoneIcon size={16} /> {me.company.phone}
            </a>
            <a href={'tel:' + me.company.mobile.replace(/\s/g, '')}>
              <PhoneIcon size={16} /> {me.company.mobile}
            </a>
            <a href={'mailto:' + me.company.email}>
              <MailIcon size={16} /> {me.company.email}
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}

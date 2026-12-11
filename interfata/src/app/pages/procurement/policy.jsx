import * as React from 'react';
import { toast } from 'sonner';
import { Button } from '../../components/ui/button-dialog';
import { CheckboxField, Field, Input, Textarea } from '../../components/ui/form-controls';
import { CoinsIcon, CopyIcon, MailIcon, SendIcon, ShieldCheckIcon } from '../../icons';
import {
  ErrorBox,
  Kpi,
  Loading,
  achApi,
  act,
  dateRo,
  fmt,
  fold,
  money,
  unitLabel,
  useAch,
  useAchLoad,
} from './ach-common';
import { Shell } from './order-dialogs';

// Prețul de achiziție față de politica comercială: cardul din fișa produsului, eticheta de lângă prețuri și linii,
// cererea de ofertă / discount către furnizori. Orice preț peste politică îl aprobă doar administratorul.

/** Prețul în EUR pe unitate; la bucăți mici (preforme, capace) pe 1.000 buc, ca în politica comercială. */
export var perUnit = (v, unit) =>
  v == null
    ? '—'
    : unit === 'buc' && v < 1
      ? money(v * 1000) + ' €/1.000 buc'
      : fmt(v, 4) + ' €/' + unitLabel(unit);

/** „+4,2%” / „−3,1%”. */
export var pctText = (v) =>
  v == null ? '' : (v > 0.00005 ? '+' : v < -0.00005 ? '−' : '') + fmt(Math.abs(v), 1) + '%';

/** Peste / sub / la politică (procentul doar dacă utilizatorul vede prețul țintă). */
export function PolicyTag({ above, diffPct, short }) {
  if (above == null && diffPct == null) return null;
  let tone = above ? 'up' : diffPct != null && diffPct < -0.00005 ? 'down' : 'eq',
    text = { up: 'peste politică', down: 'sub politică', eq: 'în politică' }[tone];
  return (
    <span
      className={'ach-pol-tag ' + tone}
      title={above ? 'Comanda la acest preț o aprobă doar administratorul' : 'Față de politica comercială'}
    >
      {diffPct != null ? pctText(diffPct) + (short ? '' : ' ' + text) : text}
    </span>
  );
}

/** Rândul de sub linia comenzii (editor, fișă): prețul țintă și diferența. */
export function PolicyLineHint({ policy, unit }) {
  if (!policy) return null;
  if (policy.error) return <small className="ach-pol-hint">Politica comercială: {policy.error}</small>;
  let target = policy.eurUnit != null ? perUnit(policy.eurUnit, unit) : null;
  return (
    <small className={'ach-pol-hint' + (policy.above ? ' up' : '')}>
      <PolicyTag above={policy.above} diffPct={policy.diffPct} short />{' '}
      {policy.above
        ? 'Peste politica comercială' +
          (target ? ' (' + target + ')' : '') +
          ': comanda o aprobă doar administratorul.'
        : target
          ? 'Politica comercială: ' + target
          : 'Legat de politica comercială'}
    </small>
  );
}

/** În fișa produsului: elementul din politică, prețul țintă, cel mai bun preț activ și ce poate face achizitorul. */
export function PolicyCard({ p, policy, suggest, best, canEdit, onChanged, onRfq }) {
  let { boot } = useAch();
  async function link(ref) {
    (await act(
      () => achApi('product/policy-link', { id: p.id, policyRef: ref }),
      ref
        ? 'Produsul a fost legat de politica comercială.'
        : 'Legătura cu politica comercială a fost scoasă.',
    )) && onChanged();
  }
  if (!policy) {
    if (!canEdit) return null;
    return (
      <section className="ach-policy none" data-policy="none">
        <div className="ach-policy-head">
          <ShieldCheckIcon size={16} />
          <div>
            <b>Nu este legat de politica comercială</b>
            <small>Fără legătură, sistemul nu poate compara prețul de achiziție cu politica.</small>
          </div>
        </div>
        {suggest ? (
          <div className="ach-policy-suggest">
            <span>
              Propunere: <b>{suggest.label}</b>
            </span>
            <button type="button" className="rec-btn brand" onClick={() => link(suggest.ref)}>
              Leagă
            </button>
          </div>
        ) : (
          <p className="ach-fine">Alege elementul din „Editează” → „Preț în politica comercială”.</p>
        )}
      </section>
    );
  }
  let pol = policy.eurUnit ?? null,
    b = best?.normEurUnit ?? null,
    diff = pol && b != null ? ((b - pol) / pol) * 100 : null,
    above = !!best?.policyAbove,
    own = policy.ref && !String(policy.ref).startsWith('purchase:');
  return (
    <section className={'ach-policy' + (above ? ' above' : '')} data-policy={above ? 'above' : 'ok'}>
      <div className="ach-policy-head">
        <ShieldCheckIcon size={16} />
        <div>
          <b>Politica comercială: {policy.label}</b>
          <small>
            {policy.hidden
              ? 'Prețul țintă îl vede administratorul.'
              : [policy.display, policy.note].filter(Boolean).join(' · ')}
          </small>
        </div>
        {canEdit && own && boot.me.platformAdmin && (
          <button
            type="button"
            className="ach-link"
            onClick={() => confirm('Scoți legătura cu politica comercială?') && link(null)}
          >
            Scoate legătura
          </button>
        )}
      </div>
      {policy.error && <p className="ach-warn">{policy.error}</p>}
      {pol != null && (
        <div className="ach-policy-grid">
          <div>
            <small>Preț țintă (politică)</small>
            <b>{perUnit(pol, p.unit)}</b>
          </div>
          <div>
            <small>Cel mai bun preț activ</small>
            <b>{perUnit(b, p.unit)}</b>
            {best && <small>{best.supplierName}</small>}
          </div>
          <div>
            <small>Diferență</small>
            <b className={diff > 0.00005 ? 'up' : diff < -0.00005 ? 'down' : undefined}>
              {diff != null ? pctText(diff) : '—'}
            </b>
          </div>
        </div>
      )}
      {above ? (
        <p className="ach-warn">
          Cel mai bun preț este peste politica comercială. O comandă la acest preț o aprobă doar
          administratorul. Cere un discount furnizorului sau o ofertă de la alt furnizor.
        </p>
      ) : (
        diff != null &&
        diff < -0.00005 && (
          <p className="ach-fine">
            Cumpărăm cu {fmt(-diff, 1)}% sub politică. Politica de vânzare nu se schimbă singură.
          </p>
        )
      )}
      {canEdit && onRfq && (
        <div className="ach-policy-actions">
          <button type="button" className="rec-btn neutral" onClick={() => onRfq('discount')}>
            <CoinsIcon size={13} /> Cere discount
          </button>
          <button type="button" className="rec-btn neutral" onClick={() => onRfq('oferta')}>
            <MailIcon size={13} /> Cere ofertă
          </button>
        </div>
      )}
    </section>
  );
}

/** Selectul „Preț în politica comercială” din formularul produsului (grupat, cu prețul dacă îl vede utilizatorul). */
export function PolicySelect({ value, onChange, disabled }) {
  let [items, setItems] = React.useState(null);
  React.useEffect(() => {
    achApi('policy/catalog').then(
      (r) => setItems(r.items),
      () => setItems([]),
    );
  }, []);
  let groups = {};
  for (let i of items || []) (groups[i.group] ||= []).push(i);
  return (
    <select
      className="native-choice"
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      aria-label="Preț în politica comercială"
    >
      <option value="">Fără legătură</option>
      {value && items && !items.some((i) => i.ref === value) && (
        <option value={value}>legătura de acum (nu mai există în politică)</option>
      )}
      {!items && value && <option value={value}>legătura de acum</option>}
      {Object.entries(groups).map(([g, list]) => (
        <optgroup key={g} label={g}>
          {list.map((i) => (
            <option key={i.ref} value={i.ref}>
              {i.label}
              {i.eur != null ? ' · ' + fmt(i.eur, 4) + ' €/' + i.unit : ''}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

/**
 * Cerere de ofertă / discount: unul sau mai multe produse, unul sau mai mulți furnizori.
 * Pe e-mail (cu link în portal, dacă furnizorul are cont) sau textul de copiat (WhatsApp, e-mailul meu).
 */
export function RfqDialog({
  open,
  onClose,
  products,
  kind: kind0 = 'oferta',
  preselect = [],
  related = [],
  onDone,
}) {
  let { boot } = useAch(),
    [kind, setKind] = React.useState(kind0),
    [mode, setMode] = React.useState('email'),
    [sel, setSel] = React.useState([]),
    [q, setQ] = React.useState(''),
    [message, setMessage] = React.useState(''),
    [busy, setBusy] = React.useState(false),
    [res, setRes] = React.useState(null);
  React.useEffect(() => {
    if (!open) return;
    setKind(kind0);
    setMode(boot.mail ? 'email' : 'manual');
    setSel(preselect.filter(Boolean));
    setQ('');
    setMessage('');
    setRes(null);
  }, [open]);
  let rel = new Set(related),
    sups = boot.suppliers
      .filter((s) => s.active !== false)
      .sort((a, b) => rel.has(b.id) - rel.has(a.id) || a.name.localeCompare(b.name, 'ro')),
    shown = sups.filter((s) => sel.includes(s.id) || !q || fold(s.name).includes(fold(q))),
    toggle = (id, on) => setSel((x) => (on ? [...new Set([...x, id])] : x.filter((y) => y !== id)));
  async function submit(e) {
    e.preventDefault();
    if (!sel.length) return toast.error('Alege cel puțin un furnizor.');
    setBusy(true);
    let r = await act(() =>
      achApi('rfq/send', {
        kind,
        mode,
        message,
        productIds: products.map((p) => p.id),
        supplierIds: sel,
      }),
    );
    setBusy(false);
    if (!r) return;
    onDone?.();
    r.failed?.length > 0 && toast.warning('Nu a plecat la: ' + r.failed.join(' '), { duration: 10000 });
    if (mode === 'email') {
      toast.success(
        (kind === 'discount' ? 'Cererea de discount' : 'Cererea de ofertă') +
          ' a fost trimisă: ' +
          r.sent.map((x) => x.supplierName).join(', ') +
          '.',
      );
      onClose();
    } else setRes(r.sent);
  }
  async function copy(t) {
    try {
      await navigator.clipboard.writeText(t);
      toast.success('Textul a fost copiat.');
    } catch {
      toast.info('Selectează și copiază textul.');
    }
  }
  return (
    <Shell
      open={open}
      onClose={onClose}
      wide
      title={kind === 'discount' ? 'Cere discount' : 'Cere ofertă'}
      description={
        'Pentru: ' +
        products.map((p) => p.name).join(', ') +
        '. Furnizorul răspunde cu un preț propus; devine valabil doar după ce îl accepți.'
      }
    >
      {res ? (
        <div className="ach-dialog-form">
          {res.map((x) => (
            <div key={x.supplierId} className="ach-rfq-result">
              <div className="ach-rfq-result-head">
                <b>{x.supplierName}</b>
                <small>{x.to.length ? x.to.join(', ') : 'fără adresă de e-mail'}</small>
                <Button type="button" variant="outline" onClick={() => copy(x.text)}>
                  <CopyIcon size={15} /> Copiază
                </Button>
              </div>
              <Textarea
                readOnly
                rows={7}
                value={x.text}
                onFocus={(e) => e.target.select()}
                aria-label={'Textul pentru ' + x.supplierName}
              />
            </div>
          ))}
          <div className="ach-dialog-actions">
            <Button type="button" onClick={onClose}>
              Gata
            </Button>
          </div>
        </div>
      ) : (
        <form className="ach-dialog-form" onSubmit={submit}>
          <div className="ach-segmented" role="radiogroup" aria-label="Ce ceri">
            <button
              type="button"
              role="radio"
              aria-checked={kind === 'discount'}
              onClick={() => setKind('discount')}
            >
              <CoinsIcon size={15} /> Discount
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={kind === 'oferta'}
              onClick={() => setKind('oferta')}
            >
              <MailIcon size={15} /> Ofertă
            </button>
          </div>
          <Field
            label={'Furnizori' + (sel.length ? ' (' + sel.length + ' aleși)' : '')}
            hint={
              kind === 'discount'
                ? 'De obicei furnizorul de la care cumpărăm acum.'
                : 'Alege și furnizori noi, ca să compari.'
            }
          >
            <Input value={q} placeholder="Caută furnizorul" onChange={(e) => setQ(e.target.value)} />
          </Field>
          <div className="ach-rfq-sups" role="group" aria-label="Furnizori">
            {shown.length ? (
              shown.map((s) => (
                <CheckboxField key={s.id} checked={sel.includes(s.id)} onChange={(on) => toggle(s.id, on)}>
                  {s.name}
                  {rel.has(s.id) && <small> · are preț</small>}
                  {!s.email && !(s.contacts || []).some((c) => c.getsOrders && c.email) && (
                    <small className="ach-rfq-noemail"> · fără e-mail</small>
                  )}
                </CheckboxField>
              ))
            ) : (
              <p className="muted">Niciun furnizor găsit.</p>
            )}
          </div>
          <Field label="Mesaj (opțional)" hint="Lista produselor și prețurile actuale se adaugă automat.">
            <Textarea
              rows={3}
              value={message}
              placeholder={
                kind === 'discount'
                  ? 'Bună ziua, avem în plan comenzi mai mari în perioada următoare…'
                  : 'Bună ziua,'
              }
              onChange={(e) => setMessage(e.target.value)}
            />
          </Field>
          <div className="ach-segmented" role="radiogroup" aria-label="Cum trimiți">
            <button
              type="button"
              role="radio"
              aria-checked={mode === 'email'}
              onClick={() => setMode('email')}
            >
              <MailIcon size={15} /> E-mail
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={mode === 'manual'}
              onClick={() => setMode('manual')}
            >
              <CopyIcon size={15} /> Text de copiat
            </button>
          </div>
          {mode === 'email' && !boot.mail && (
            <p className="ach-warn">
              E-mailul nu este configurat (E-mail & documente). Folosește textul de copiat.
            </p>
          )}
          <div className="ach-dialog-actions">
            <Button type="button" variant="ghost" onClick={onClose}>
              Renunță
            </Button>
            <Button type="submit" disabled={busy || (mode === 'email' && !boot.mail)}>
              <SendIcon size={15} /> {mode === 'email' ? 'Trimite cererea' : 'Pregătește textul'}
            </Button>
          </div>
        </form>
      )}
    </Shell>
  );
}

/**
 * Diferența de arătat pe un rând din analiză: dacă e peste politică, cea mai mare depășire (media plătită,
 * ultima achiziție sau cel mai bun preț activ), cu sursa; altfel media plătită sau cel mai bun preț.
 */
export function reportDiff(r) {
  let all = [
    [r.diffPct, r.qty > 0 ? 'media plătită' : 'cel mai bun preț'],
    [r.lastDiffPct, 'ultima achiziție'],
    [r.bestDiffPct, 'cel mai bun preț activ'],
  ].filter((x) => x[0] != null);
  if (!all.length) return [null, ''];
  return r.above ? all.reduce((a, b) => (b[0] > a[0] ? b : a)) : all[0];
}

var REPORT_TABS = [
  ['peste', 'Peste politică', (r) => r.above],
  ['sub', 'Sub politică', (r) => r.reco.includes('sub')],
  ['nelegate', 'Nelegate', (r) => !r.policy],
  ['toate', 'Toate', () => true],
];

/**
 * Analiza din „Rapoarte”: pe fiecare material / produs, prețul din politică față de ce plătim (media perioadei)
 * și de cel mai bun preț activ, impactul în euro și ce să facă achizițiile (discount, ofertă, renegociere, legare).
 */
export function PolicyReport({ from, to }) {
  let { boot, open: openRecord } = useAch(),
    can = boot.me.can,
    [d, reload, error] = useAchLoad(from && to ? 'policy/report?from=' + from + '&to=' + to : null),
    [tab, setTab] = React.useState('peste'),
    [all, setAll] = React.useState(false),
    [rfq, setRfq] = React.useState(null);
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!d) return <Loading />;
  let t = d.totals,
    rows = d.rows.filter(REPORT_TABS.find((x) => x[0] === tab)[2]),
    shown = all ? rows : rows.slice(0, 25),
    run = (r, k) =>
      k === 'leaga'
        ? openRecord('product', r.productId)
        : setRfq({
            kind: k === 'oferta' ? 'oferta' : 'discount',
            r,
            pre: k === 'oferta' ? [] : [r.best?.supplierId || r.last?.supplierId],
          });
  return (
    <section className="ach-pol-report" data-policy-report>
      <div className="ach-kpis four">
        <Kpi
          value={t.above}
          label="articole peste politică"
          tone={t.above ? 'red' : ''}
          onClick={() => setTab('peste')}
          hint="cel mai bun preț sau media plătită"
        />
        {d.visible ? (
          <Kpi
            value={money(t.aboveImpact, '€')}
            label="plătit peste politică"
            tone={t.aboveImpact > 0 ? 'red' : ''}
            hint="în perioadă, pe fiecare comandă aprobată"
          />
        ) : (
          <Kpi value={money(t.value, '€')} label="cumpărat în perioadă" hint="comenzi aprobate" />
        )}
        {d.visible ? (
          <Kpi
            value={money(-t.belowImpact || 0, '€')}
            label="cumpărat sub politică (economie)"
            tone={t.belowImpact < 0 ? 'green' : ''}
            onClick={() => setTab('sub')}
            hint={t.below === 1 ? 'un articol sub politică' : t.below + ' articole sub politică'}
          />
        ) : (
          <Kpi value={t.below} label="articole sub politică" onClick={() => setTab('sub')} />
        )}
        <Kpi
          value={t.unlinked}
          label="cumpărate fără legătură cu politica"
          tone={t.unlinked ? 'amber' : ''}
          onClick={() => setTab('nelegate')}
          hint="leagă-le ca să poată fi comparate"
        />
      </div>
      <div className="ach-views ach-pol-tabs" role="tablist" aria-label="Filtru">
        {REPORT_TABS.map(([k, label, f]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => (setTab(k), setAll(false))}>
            {label}
            <small className={k === 'peste' && t.above ? 'hot' : ''}>{d.rows.filter(f).length}</small>
          </button>
        ))}
      </div>
      {rows.length ? (
        <ul className="ach-pol-list">
          {shown.map((r) => (
            <li key={r.productId} className={r.above ? 'above' : undefined} data-product={r.productId}>
              <div className="ach-pol-name">
                <button type="button" className="ach-link" onClick={() => openRecord('product', r.productId)}>
                  {r.name}
                </button>
                <small>
                  {[
                    r.categoryName,
                    r.last && 'ultima: ' + r.last.supplierName + ', ' + dateRo(r.last.date),
                    r.suppliers + (r.suppliers === 1 ? ' furnizor' : ' furnizori'),
                    r.priceAgeDays > 180 && 'preț din ' + dateRo(r.best?.since),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
                {r.policy && <small>Politică: {r.policy.label}</small>}
              </div>
              <div className="ach-pol-num">
                <small>Politică</small>
                <b>
                  {r.policy?.eurUnit != null ? perUnit(r.policy.eurUnit, r.unit) : r.policy ? 'legat' : '—'}
                </b>
              </div>
              <div className="ach-pol-num">
                <small>{r.avgEurUnit != null ? 'Plătit (medie)' : 'Cel mai bun preț'}</small>
                <b>{perUnit(r.avgEurUnit ?? r.best?.eurUnit, r.unit)}</b>
                {r.last && r.qty > 0 && <small>ultima {perUnit(r.last.eurUnit, r.unit)}</small>}
                {r.avgEurUnit != null && r.best && <small>acum {perUnit(r.best.eurUnit, r.unit)}</small>}
              </div>
              <div className="ach-pol-num">
                <small>Față de politică</small>
                <b>
                  {r.policy ? (
                    <PolicyTag above={r.above} diffPct={reportDiff(r)[0]} short={reportDiff(r)[0] != null} />
                  ) : (
                    '—'
                  )}
                </b>
                {r.policy && reportDiff(r)[0] != null && <small>{reportDiff(r)[1]}</small>}
                {r.over > 0.005 && <small className="ach-up">+{money(r.over, '€')} plătit peste</small>}
                {r.under < -0.005 && <small className="ach-down">−{money(-r.under, '€')} sub politică</small>}
              </div>
              <div className="ach-pol-actions">
                {r.reco
                  .filter((k) => k !== 'sub')
                  .map((k) =>
                    can.edit ? (
                      <button
                        key={k}
                        type="button"
                        className={'rec-btn ' + (k === 'discount' ? 'brand' : 'neutral')}
                        onClick={() => run(r, k)}
                      >
                        {d.recoLabels[k]}
                      </button>
                    ) : (
                      <span key={k} className="ach-pol-reco">
                        {d.recoLabels[k]}
                      </span>
                    ),
                  )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted ach-empty">
          {tab === 'peste'
            ? 'Nimic peste politica comercială în perioadă.'
            : tab === 'sub'
              ? 'Niciun articol sub politică în perioadă.'
              : tab === 'nelegate'
                ? 'Toate articolele sunt legate de politica comercială.'
                : 'Fără date.'}
        </p>
      )}
      {!all && rows.length > shown.length && (
        <button type="button" className="ach-link" onClick={() => setAll(true)}>
          Toate ({rows.length})
        </button>
      )}
      <p className="ach-fine">
        EUR pe unitatea din Achiziții, fără transport. „Plătit” = media comenzilor aprobate în perioadă;
        diferența folosește prețul din politică de la data aprobării.{' '}
        {d.edition ? 'Politica activă: ' + d.edition + '.' : ''}
      </p>
      {rfq && (
        <RfqDialog
          open
          onClose={() => setRfq(null)}
          kind={rfq.kind}
          products={[{ id: rfq.r.productId, name: rfq.r.name }]}
          preselect={rfq.pre}
          related={[rfq.r.best?.supplierId, rfq.r.last?.supplierId].filter(Boolean)}
        />
      )}
    </section>
  );
}

import * as React from 'react';
import { toast } from 'sonner';
import { Button } from '../../components/ui/button-dialog';
import { Field, Input, Textarea } from '../../components/ui/form-controls';
import { RecordHeader, RecordSection } from '../../components/record/Record';
import { ClipboardCheckIcon, PlusIcon, SaveIcon, SendIcon, TriangleAlertIcon, XIcon } from '../../icons';
import {
  BackLink,
  achApi,
  fmt,
  money,
  moqHint,
  numInput,
  packHint,
  parseNum,
  qtyKind,
  today,
  unitLabel,
  useAch,
  useAchLoad,
} from './ach-common';
import { TRANSPORT, packCount, packNoun, packPlural, packsTotal } from '../../../lib/packs';
import { PolicyLineHint } from './policy';

// Ciorna comenzii: furnizor, condiții, linii (prețul vine din oferta activă a furnizorului și se poate ajusta),
// sugestii de ambalare și furnizori mai ieftini; „Trimite la aprobare” salvează și trimite într-un singur pas.

var uid = () => Math.random().toString(36).slice(2, 10);

function kgPerUnit(p) {
  if (!p) return null;
  if (p.unit === 'kg') return 1;
  return p.weightG > 0 ? p.weightG / 1000 : null;
}
export function dispFactor(per, p) {
  if (!per) return 1;
  if (per.startsWith('1.000')) return 1000;
  let k = kgPerUnit(p);
  if (per === 't') return p?.unit === 'kg' ? 1000 : k ? 1000 / k : 1000;
  if (per === 'kg' && p?.unit !== 'kg') return k ? 1 / k : 1;
  return 1;
}
function perOptions(p) {
  if (!p) return [];
  let u = unitLabel(p.unit),
    o = [u, '1.000 ' + u];
  p.unit === 'kg' ? o.push('t') : kgPerUnit(p) && o.push('kg');
  return [...new Set(o)];
}

function emptyLine() {
  return {
    key: uid(),
    productId: '',
    qty: '',
    priceId: null,
    dispPrice: '',
    dispPer: '',
    supplierCode: '',
    clientRef: '',
    requestedDate: '',
    packs: '',
    packQty: '',
    alternatives: [],
  };
}

/** Prețul liniei față de politica comercială, calculat pe loc din prețul scris (EUR pe unitatea produsului). */
function livePolicy(pol, l, p, cur, params, tol) {
  if (!pol) return null;
  if (pol.error) return pol;
  if (pol.hidden || pol.eurUnit == null) return null;
  let d = parseNum(l.dispPrice);
  if (!(d > 0) || !pol.eurUnit) return { ...pol, above: null, diffPct: null };
  let rate = cur === 'RON' ? 1 : cur === 'USD' ? params.usd : params.eur,
    eurUnit = ((d / dispFactor(l.dispPer, p)) * rate) / params.eur;
  return {
    ...pol,
    diffPct: ((eurUnit - pol.eurUnit) / pol.eurUnit) * 100,
    above: eurUnit > pol.eurUnit * (1 + (tol || 0) / 100) * (1 + 1e-6),
  };
}

/** Data ISO + n zile (calendaristice, ora locală). */
function addDays(iso, n) {
  let d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
}

var byName = (a, b) => a.name.localeCompare(b.name, 'ro');

/** Cantitatea în bucăți din ambalaje (21 de cutii × 13.000 buc). */
function fromPacks(packs, packQty) {
  let n = parseNum(packs),
    q = parseNum(packQty);
  return n > 0 && q > 0 ? numInput(n * q, 3) : null;
}

export function OrderEditor({ initial, onCancel, onSaved }) {
  let { boot } = useAch(),
    products = React.useMemo(() => Object.fromEntries(boot.products.map((p) => [p.id, p])), [boot.products]),
    suppliers = boot.suppliers.filter((s) => s.active || s.id === initial?.order?.supplierId),
    [f, setF] = React.useState(() => {
      let o = initial?.order;
      if (o)
        return {
          id: o.id,
          number: o.number,
          supplierId: o.supplierId,
          currency: o.currency,
          requestedDate: o.requestedDate || '',
          loadingDate: o.loadingDate || '',
          unloadWindow: o.unloadWindow || '',
          transport: o.transport || 'furnizor',
          deliveryPoint: o.deliveryPoint || '',
          paymentDays: o.paymentDays ?? '',
          deliveryTerms: o.deliveryTerms || '',
          contactEmail: o.contactEmail || '',
          notesSupplier: o.notesSupplier || '',
          notesInternal: o.notesInternal || '',
          lines: initial.lines.map((l) => ({
            key: l.id,
            id: l.id,
            productId: l.productId,
            qty: numInput(l.qty, 3),
            priceId: l.priceId,
            dispPrice: numInput(l.dispPrice),
            dispPer: l.dispPer,
            supplierCode: l.supplierCode || '',
            clientRef: l.clientRef || '',
            requestedDate: l.requestedDate || '',
            packs: l.packs ? numInput(l.packs, 0) : '',
            packQty: l.packQty ? numInput(l.packQty, 3) : '',
            alternatives: [],
          })),
        };
      let dp = boot.cfg.deliveryPoints[0];
      return {
        supplierId: initial?.supplierId || '',
        currency: 'EUR',
        requestedDate: '',
        loadingDate: '',
        unloadWindow: '',
        transport: 'furnizor',
        deliveryPoint: dp ? [dp.name, dp.address].filter(Boolean).join('\n') : '',
        paymentDays: '',
        deliveryTerms: '',
        contactEmail: '',
        notesSupplier: '',
        notesInternal: '',
        lines: initial?.productId ? [{ ...emptyLine(), productId: initial.productId }] : [emptyLine()],
      };
    }),
    [busy, setBusy] = React.useState(false),
    [allQuick, setAllQuick] = React.useState(false),
    supplier = suppliers.find((s) => s.id === f.supplierId),
    // Prețurile active ale furnizorului ales: termenul de livrare, cantitatea minimă și produsele propuse primele.
    [supData] = useAchLoad(
      f.supplierId ? 'prices?status=activ&supplierId=' + encodeURIComponent(f.supplierId) : null,
    ),
    supPrices = React.useMemo(() => {
      let m = {};
      for (let x of supData?.prices || []) x.supplierId === f.supplierId && (m[x.productId] ??= x);
      return m;
    }, [supData, f.supplierId]),
    // Termenul de livrare: cel mai lung din prețurile furnizorului pentru produsele comenzii, altfel cel din fișa furnizorului.
    lead = (() => {
      if (!supplier) return null;
      let days = f.lines
        .filter((l) => l.productId)
        .map((l) => supPrices[l.productId]?.leadDays ?? supplier.leadDays)
        .filter((d) => d > 0);
      return days.length ? Math.max(...days) : supplier.leadDays > 0 ? supplier.leadDays : null;
    })(),
    // Data propusă automat (cât timp colegul nu scrie alta); null = nu propunem (ciornă existentă, furnizor neschimbat).
    autoDate = React.useRef(initial?.order ? null : ''),
    set = (k, v) => setF((x) => ({ ...x, [k]: v })),
    setLine = (key, patch) =>
      setF((x) => ({ ...x, lines: x.lines.map((l) => (l.key === key ? { ...l, ...patch } : l)) })),
    vat = supplier ? (supplier.vatRegime === 'RO' ? boot.params.vat : 0) : boot.params.vat;

  // Descărcarea la noi, dacă nu e completată: azi + termenul de livrare al furnizorului (o dată scrisă de mână rămâne;
  // cea propusă urmează furnizorul și produsele alese, iar fără termen cunoscut rămâne necompletată).
  React.useEffect(() => {
    if (autoDate.current == null || f.requestedDate !== autoDate.current) return;
    let d = lead ? addDays(today(), lead) : '';
    autoDate.current = d;
    d !== f.requestedDate && set('requestedDate', d);
  }, [lead, f.requestedDate]);

  /** Prețul liniei din oferta activă a furnizorului (cantitatea contează la treptele de preț). */
  async function price(line, over = {}) {
    let sid = over.supplierId ?? f.supplierId,
      cur = over.currency ?? f.currency,
      qty = parseNum(over.qty ?? line.qty);
    if (!line.productId) return;
    try {
      let r = await achApi(
        'line-price?productId=' +
          line.productId +
          '&supplierId=' +
          (sid || '') +
          '&currency=' +
          cur +
          (qty > 0 ? '&qty=' + qty : ''),
      );
      let p = r.price;
      if (over.keepPrice) return setLine(line.key, { alternatives: r.alternatives, policy: r.policy });
      setLine(line.key, {
        alternatives: r.alternatives,
        policy: r.policy,
        ...(p
          ? {
              priceId: p.priceId,
              dispPrice: numInput(p.dispPrice),
              dispPer: p.dispPer,
              supplierCode: line.supplierCode || p.supplierCode || '',
            }
          : line.priceId || over.reset
            ? { priceId: null, dispPrice: '', dispPer: unitLabel(products[line.productId]?.unit) }
            : { dispPer: line.dispPer || unitLabel(products[line.productId]?.unit) }),
      });
    } catch (e) {
      toast.error(e.message);
    }
  }
  React.useEffect(() => {
    // La deschiderea unei ciorne: alternativele (alți furnizori) pentru fiecare linie.
    f.lines.forEach((l) => l.productId && price(l, { keepPrice: true }));
  }, []);
  function pickSupplier(id) {
    let s = suppliers.find((x) => x.id === id),
      contact = s?.contacts?.find((c) => c.getsOrders && c.email);
    // Fără dată de descărcare: o propunem din termenul noului furnizor (vezi efectul de mai sus).
    f.requestedDate || (autoDate.current = '');
    setF((x) => ({
      ...x,
      supplierId: id,
      currency: s?.currency || x.currency,
      paymentDays: s?.paymentDays ?? x.paymentDays,
      deliveryTerms: s?.deliveryTerms || x.deliveryTerms,
      contactEmail: contact?.email || s?.email || '',
    }));
    f.lines.forEach((l) => price(l, { supplierId: id, currency: s?.currency || f.currency, reset: true }));
  }
  function lineTotal(l) {
    let p = products[l.productId],
      q = parseNum(l.qty),
      d = parseNum(l.dispPrice);
    return q > 0 && d >= 0 ? (q * d) / dispFactor(l.dispPer, p) : 0;
  }
  let net = f.lines.reduce((s, l) => s + lineTotal(l), 0);
  async function save(submit) {
    if (!f.supplierId) return toast.error('Alege furnizorul.');
    let lines = [];
    for (let l of f.lines) {
      if (!l.productId) continue;
      let q = parseNum(l.qty),
        d = parseNum(l.dispPrice);
      if (Number.isNaN(q) || Number.isNaN(d))
        return toast.error('Verifică cantitățile și prețurile (numere).');
      lines.push({
        id: l.id,
        productId: l.productId,
        qty: q ?? 0,
        priceId: l.priceId,
        dispPrice: d,
        dispPer: l.dispPer || unitLabel(products[l.productId]?.unit),
        supplierCode: l.supplierCode,
        clientRef: l.clientRef,
        requestedDate: l.requestedDate || null,
        packs: parseNum(l.packs) > 0 ? parseNum(l.packs) : null,
        packQty: parseNum(l.packs) > 0 ? parseNum(l.packQty) : null,
      });
    }
    setBusy(true);
    try {
      let r = await achApi('order/save', { ...f, paymentDays: parseNum(f.paymentDays), lines }),
        sub = submit ? await achApi('order/' + r.id + '/submit', {}) : null;
      toast.success(
        submit
          ? 'Comanda ' + r.number + ' a fost trimisă la aprobare.'
          : 'Ciorna ' + r.number + ' a fost salvată.',
      );
      sub?.policyAbove?.length > 0 &&
        toast.warning(
          'Peste politica comercială la: ' +
            sub.policyAbove.join(', ') +
            '. Comanda o aprobă doar administratorul (a primit notificare).',
          { duration: 9000 },
        );
      onSaved(r.id);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }
  // Produsele cu preț activ la furnizorul ales apar primele în listă; restul, pe categorii.
  let byCat = React.useMemo(() => {
    let usable = (p) => p.active || f.lines.some((l) => l.productId === p.id),
      priced = boot.products.filter((p) => supPrices[p.id] && usable(p)).sort(byName),
      groups = priced.length ? [['Cu preț la ' + (supplier?.name || 'furnizor'), priced]] : [];
    for (let c of boot.categories) {
      let list = boot.products.filter((p) => p.categoryId === c.id && !supPrices[p.id] && usable(p));
      list.length && groups.push([c.name, list.sort(byName)]);
    }
    return { groups, priced };
  }, [boot.products, boot.categories, supPrices, supplier?.name]);
  // Adăugare rapidă: produsele furnizorului care nu sunt încă în comandă.
  let quick = byCat.priced.filter((p) => p.active && !f.lines.some((l) => l.productId === p.id));
  /** Completează prima linie goală (sau adaugă una) cu produsul și prețul furnizorului. */
  function addProduct(id) {
    let blank = f.lines.find((l) => !l.productId),
      nl = { ...(blank || emptyLine()), productId: id, dispPer: unitLabel(products[id]?.unit) };
    setF((x) => ({
      ...x,
      lines: blank ? x.lines.map((l) => (l.key === blank.key ? nl : l)) : [...x.lines, nl],
    }));
    price(nl, { reset: true });
  }
  return (
    <div className="ach-editor">
      <BackLink onClick={onCancel}>{f.id ? 'Înapoi la comandă' : 'Comenzi'}</BackLink>
      <RecordHeader
        icon={ClipboardCheckIcon}
        tone="orange"
        objectLabel="Comandă la furnizor"
        title={f.id ? 'Modifică ' + f.number : 'Comandă nouă'}
        subtitle="Ciornă · se aprobă înainte de trimiterea la furnizor"
        actions={[
          {
            key: 'submit',
            label: 'Trimite la aprobare',
            icon: SendIcon,
            variant: 'brand',
            onClick: () => save(true),
            disabled: busy,
          },
          {
            key: 'save',
            label: 'Salvează ciorna',
            icon: SaveIcon,
            onClick: () => save(false),
            disabled: busy,
          },
          { key: 'cancel', label: 'Renunță', icon: XIcon, onClick: onCancel },
        ]}
        fields={[
          { label: 'Valoare fără TVA', value: money(net, f.currency) },
          {
            label: vat ? 'TVA ' + fmt(vat, 2) + '%' : 'TVA',
            value: vat
              ? money((net * vat) / 100, f.currency)
              : supplier?.vatRegime === 'UE'
                ? 'taxare inversă'
                : 'în vamă',
          },
          { label: 'Total', value: money(net * (1 + vat / 100), f.currency) },
          {
            label: 'Ambalaje',
            value:
              packsTotal(
                f.lines.map((l) => ({
                  packs: parseNum(l.packs),
                  packName: packNoun(products[l.productId]?.packName),
                })),
                (v) => fmt(v, 0),
              ) || '—',
          },
        ]}
      />
      <RecordSection id="ach-ed-head" title="Furnizor și condiții">
        <div className="ach-form-grid">
          <Field label="Furnizor">
            <select
              className="native-choice"
              value={f.supplierId}
              onChange={(e) => pickSupplier(e.target.value)}
              aria-label="Furnizor"
            >
              <option value="">Alege furnizorul…</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Moneda comenzii">
            <select
              className="native-choice"
              value={f.currency}
              aria-label="Moneda comenzii"
              onChange={(e) => {
                set('currency', e.target.value);
                f.lines.forEach((l) => l.priceId && price(l, { currency: e.target.value }));
              }}
            >
              {boot.currencies.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Transport">
            <select
              className="native-choice"
              aria-label="Transport"
              value={f.transport}
              onChange={(e) => set('transport', e.target.value)}
            >
              {Object.entries(TRANSPORT).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Încărcare la furnizor">
            <Input type="date" value={f.loadingDate} onChange={(e) => set('loadingDate', e.target.value)} />
          </Field>
          <Field
            label="Descărcare la noi"
            hint={
              lead
                ? f.requestedDate && f.requestedDate === autoDate.current
                  ? 'propusă: azi + ' + lead + ' zile (termen de livrare)'
                  : 'termen de livrare: ' + lead + ' zile'
                : undefined
            }
          >
            <Input
              type="date"
              value={f.requestedDate}
              onChange={(e) => set('requestedDate', e.target.value)}
            />
          </Field>
          <Field label="Program de descărcare">
            <Input
              value={f.unloadWindow}
              placeholder="ex. descărcăm și dacă ajunge pe la 18:00"
              onChange={(e) => set('unloadWindow', e.target.value)}
            />
          </Field>
          <Field label="Termen de plată (zile)">
            <Input
              inputMode="numeric"
              value={f.paymentDays}
              onChange={(e) => set('paymentDays', e.target.value)}
            />
          </Field>
          <Field label="Condiții de livrare">
            <Input
              value={f.deliveryTerms}
              placeholder="ex. Franco Focșani"
              onChange={(e) => set('deliveryTerms', e.target.value)}
            />
          </Field>
          <Field label="E-mail pentru comandă">
            <Input
              type="email"
              value={f.contactEmail}
              onChange={(e) => set('contactEmail', e.target.value)}
            />
          </Field>
          <Field label="Adresa de livrare">
            <select
              className="native-choice"
              aria-label="Punct de livrare"
              value={boot.cfg.deliveryPoints.findIndex(
                (p) => [p.name, p.address].filter(Boolean).join('\n') === f.deliveryPoint,
              )}
              onChange={(e) => {
                let p = boot.cfg.deliveryPoints[+e.target.value];
                p && set('deliveryPoint', [p.name, p.address].filter(Boolean).join('\n'));
              }}
            >
              <option value={-1}>Altă adresă (scrisă mai jos)</option>
              {boot.cfg.deliveryPoints.map((p, i) => (
                <option key={i} value={i}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Adresa (apare pe comandă)">
            <Textarea
              rows={2}
              value={f.deliveryPoint}
              onChange={(e) => set('deliveryPoint', e.target.value)}
            />
          </Field>
        </div>
      </RecordSection>
      <RecordSection
        id="ach-ed-lines"
        title="Produse"
        count={f.lines.filter((l) => l.productId).length}
        actions={
          <button
            type="button"
            className="rec-btn neutral"
            onClick={() => setF((x) => ({ ...x, lines: [...x.lines, emptyLine()] }))}
          >
            <PlusIcon size={14} /> Linie
          </button>
        }
      >
        {quick.length > 0 && (
          <div className="ach-quick-add">
            <small>Furnizorul are prețuri pentru:</small>
            {(allQuick ? quick : quick.slice(0, 8)).map((p) => (
              <button
                key={p.id}
                type="button"
                className="ach-quick-chip"
                title={'Adaugă în comandă · ' + (supPrices[p.id]?.display || '')}
                onClick={() => addProduct(p.id)}
              >
                <PlusIcon size={12} />
                <span>{p.name}</span>
              </button>
            ))}
            {quick.length > 8 && (
              <button type="button" className="ach-link" onClick={() => setAllQuick((v) => !v)}>
                {allQuick ? 'mai puține' : '+' + (quick.length - 8)}
              </button>
            )}
          </div>
        )}
        <div className="ach-lines-edit">
          {f.lines.map((l, i) => {
            let p = products[l.productId],
              cheaper = l.alternatives.filter((a) => a.supplierId !== f.supplierId && !a.expired),
              mine = l.alternatives.find((a) => a.supplierId === f.supplierId),
              best =
                cheaper[0] &&
                (!mine || (cheaper[0].normEurUnit ?? Infinity) < (mine.normEurUnit ?? Infinity) * 0.995)
                  ? cheaper[0]
                  : null,
              hint = packHint(p, parseNum(l.qty)),
              // Cantitatea minimă din prețul furnizorului ales, dacă o are; altfel cea din fișa produsului.
              moq = moqHint(p, parseNum(l.qty), mine?.moq ?? supPrices[l.productId]?.moq),
              lp = livePolicy(l.policy, l, p, f.currency, boot.params, boot.cfg.policyTolerance);
            return (
              <div key={l.key} className="ach-line-edit">
                <span className="ach-line-pos">{i + 1}</span>
                <div className="ach-line-fields">
                  <Field label="Produs / material">
                    <select
                      className="native-choice"
                      aria-label={'Produsul liniei ' + (i + 1)}
                      value={l.productId}
                      onChange={(e) => {
                        let nl = {
                          ...l,
                          productId: e.target.value,
                          priceId: null,
                          dispPrice: '',
                          dispPer: unitLabel(products[e.target.value]?.unit),
                          supplierCode: '',
                          // Ambalajele produsului anterior nu se potrivesc cu cel nou.
                          packs: '',
                          packQty: '',
                          qty: l.packs ? '' : l.qty,
                          policy: null,
                        };
                        setLine(l.key, nl);
                        price(nl, { reset: true });
                      }}
                    >
                      <option value="">Alege produsul…</option>
                      {byCat.groups.map(([name, list]) => (
                        <optgroup key={name} label={name}>
                          {list.map((x) => (
                            <option key={x.id} value={x.id}>
                              {x.name}
                              {x.code ? ' · ' + x.code : ''}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </Field>
                  {(p?.packQty > 0 || l.packs) && (
                    <>
                      <Field label={'Câte ' + packPlural(p?.packName)}>
                        <Input
                          inputMode="numeric"
                          data-kind="integer"
                          value={l.packs}
                          placeholder="opțional"
                          onChange={(e) => {
                            let pq = l.packQty || numInput(p?.packQty, 3),
                              q = fromPacks(e.target.value, pq);
                            setLine(l.key, { packs: e.target.value, packQty: pq, ...(q ? { qty: q } : {}) });
                          }}
                          onBlur={() => l.priceId && price(l)}
                        />
                      </Field>
                      <Field label={unitLabel(p?.unit) + ' / ' + packNoun(p?.packName)}>
                        <Input
                          inputMode="decimal"
                          data-kind={qtyKind(p?.unit)}
                          value={l.packQty || numInput(p?.packQty, 3)}
                          onChange={(e) => {
                            let q = fromPacks(l.packs, e.target.value);
                            setLine(l.key, { packQty: e.target.value, ...(q ? { qty: q } : {}) });
                          }}
                        />
                      </Field>
                    </>
                  )}
                  <Field label={'Cantitate' + (p ? ' (' + unitLabel(p.unit) + ')' : '')}>
                    <Input
                      inputMode="decimal"
                      data-kind={qtyKind(p?.unit)}
                      value={l.qty}
                      onChange={(e) => setLine(l.key, { qty: e.target.value, packs: '' })}
                      onBlur={() => l.priceId && price(l)}
                    />
                  </Field>
                  <Field label={'Preț (' + f.currency + ')'}>
                    <div className="ach-price-input">
                      <Input
                        inputMode="decimal"
                        value={l.dispPrice}
                        onChange={(e) => setLine(l.key, { dispPrice: e.target.value, priceId: null })}
                      />
                      <select
                        className="native-choice"
                        aria-label="Unitatea prețului"
                        value={l.dispPer || ''}
                        onChange={(e) => setLine(l.key, { dispPer: e.target.value, priceId: null })}
                      >
                        {[...new Set([l.dispPer, ...perOptions(p)].filter(Boolean))].map((o) => (
                          <option key={o} value={o}>
                            / {o}
                          </option>
                        ))}
                      </select>
                    </div>
                  </Field>
                  <Field label="Valoare">
                    <b className="ach-line-total">{money(lineTotal(l), f.currency)}</b>
                  </Field>
                  <Field label="Cod furnizor">
                    <Input
                      value={l.supplierCode}
                      onChange={(e) => setLine(l.key, { supplierCode: e.target.value })}
                    />
                  </Field>
                  <Field label="Pentru (client / comandă)">
                    <Input
                      value={l.clientRef}
                      placeholder="opțional"
                      onChange={(e) => setLine(l.key, { clientRef: e.target.value })}
                    />
                  </Field>
                  <Field label="Livrare (dacă diferă)">
                    <Input
                      type="date"
                      value={l.requestedDate}
                      onChange={(e) => setLine(l.key, { requestedDate: e.target.value })}
                    />
                  </Field>
                </div>
                <button
                  type="button"
                  className="rec-btn neutral icon ach-line-del"
                  aria-label={'Șterge linia ' + (i + 1)}
                  onClick={() =>
                    setF((x) => ({
                      ...x,
                      lines: x.lines.length > 1 ? x.lines.filter((y) => y.key !== l.key) : [emptyLine()],
                    }))
                  }
                >
                  <XIcon size={15} />
                </button>
                {(l.productId || hint) && (
                  <div className="ach-line-hints">
                    {l.productId && f.supplierId && !mine && (
                      <span className="warn">
                        <TriangleAlertIcon size={13} /> Furnizorul nu are preț activ pentru acest produs:
                        completează prețul.
                      </span>
                    )}
                    {mine && <span>Preț din oferta furnizorului: {mine.display}</span>}
                    {lp && <PolicyLineHint policy={lp} unit={p?.unit} />}
                    {parseNum(l.packs) > 0 && (
                      <span>
                        {packCount(parseNum(l.packs), p?.packName, (v) => fmt(v, 0))} ={' '}
                        {fmt(parseNum(l.qty), 3)} {unitLabel(p?.unit)}
                      </span>
                    )}
                    {!(parseNum(l.packs) > 0) && hint && <span>{hint}</span>}
                    {moq && (
                      <span className="warn">
                        <TriangleAlertIcon size={13} /> {moq}
                      </span>
                    )}
                    {p && boot.categories.find((c) => c.id === p.categoryId)?.artwork && (
                      <span className="tip">
                        Cu bun de tipar: după salvare, încarci grafica pe această poziție în fișa comenzii
                        (fără ea, comanda nu pleacă la furnizor).
                      </span>
                    )}
                    {best && (
                      <span className="tip">
                        Mai ieftin la {best.supplierName}: {best.display} ({fmt(best.normEurUnit)} €/
                        {unitLabel(p?.unit)}
                        {mine?.normEurUnit ? ' față de ' + fmt(mine.normEurUnit) + ' €' : ''})
                        {f.lines.length === 1 && (
                          <button
                            type="button"
                            className="ach-link"
                            onClick={() => pickSupplier(best.supplierId)}
                          >
                            Folosește acest furnizor
                          </button>
                        )}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </RecordSection>
      <RecordSection id="ach-ed-notes" title="Observații">
        <div className="ach-form-grid two">
          <Field label="Observații pentru furnizor (apar pe comandă)">
            <Textarea
              rows={3}
              value={f.notesSupplier}
              onChange={(e) => set('notesSupplier', e.target.value)}
            />
          </Field>
          <Field label="Note interne (nu le vede furnizorul)">
            <Textarea
              rows={3}
              value={f.notesInternal}
              onChange={(e) => set('notesInternal', e.target.value)}
            />
          </Field>
        </div>
      </RecordSection>
      <div className="ach-editor-foot">
        <Button variant="ghost" onClick={onCancel}>
          Renunță
        </Button>
        <Button variant="outline" disabled={busy} onClick={() => save(false)}>
          <SaveIcon size={15} /> Salvează ciorna
        </Button>
        <Button disabled={busy} onClick={() => save(true)}>
          <SendIcon size={15} /> Trimite la aprobare
        </Button>
      </div>
    </div>
  );
}

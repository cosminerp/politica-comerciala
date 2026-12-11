import * as React from 'react';
import { toast } from 'sonner';
import './purchase.css';
import { ArrowRightIcon, SearchIcon, ShoppingBagIcon } from '../../icons';
import { ListHeader } from '../../components/record/Record';
import { Button } from '../../components/ui/button-dialog';
import { CheckboxField, Input, NativeSelect, UnitNumberInput } from '../../components/ui/form-controls';
import { familyNames, formatNumber } from '../../lib/format';
import { flash, focusTo, useFocus } from '../../lib/focus';
import {
  PURCHASE_STATUS,
  acceptPurchasePrices,
  currencyLabel,
  materialLabel,
  purchaseMaterials,
  purchasePreview,
  purchaseRows,
  purchaseRuleFor,
  resolvePurchaseRule,
  scopeLabel,
  setPurchaseRule,
} from '../../engine/purchase';
import { PurchaseDialog } from './PurchaseDialog';
import {
  PurchaseStatus,
  shortEdition,
  fmtMaterial,
  fmtPct,
  fmtPrice,
  fmtSigned,
  materialOptions,
  priceDecimals,
} from './purchase-ui';

// „Costuri de achiziție”: toate produsele cumpărate, cu starea indexării; previzualizarea modificărilor de materie
// primă (preț vechi → preț nou calculat) cu aprobare pe selecție; regulile de indexare pe familii.

var STATUS_ORDER = [
  'pending',
  'override',
  'auto',
  'manual',
  'no-material',
  'no-material-price',
  'no-base-material',
  'no-grams',
  'no-base',
  'error',
];

export function PurchasePage({ state, edit, locked, go }) {
  let rows = React.useMemo(() => purchaseRows(state), [state]),
    preview = React.useMemo(() => purchasePreview(state), [state]),
    [status, setStatus] = React.useState('all'),
    [family, setFamily] = React.useState('all'),
    [q, setQ] = React.useState(''),
    [materialRef, setMaterialRef] = React.useState(null),
    [open, setOpen] = React.useState(null),
    [focusId, setFocusId] = React.useState(null),
    previewRef = React.useRef(null),
    tableRef = React.useRef(null);
  useFocus('purchases', (t) => {
    // Fiecare salt arată exact ținta: filtrele rămase de dinainte se golesc.
    setStatus(t.status || 'all');
    setFamily('all');
    setQ('');
    setMaterialRef(t.materialRef || null);
    setFocusId(t.productId || null);
    t.productId && setOpen(t.productId);
    t.view === 'preview' && setTimeout(() => previewRef.current?.scrollIntoView({ block: 'start' }), 60);
    t.materialRef && setTimeout(() => tableRef.current?.scrollIntoView({ block: 'start' }), 60);
  });
  let counts = rows.reduce((m, r) => ((m[r.status] = (m[r.status] || 0) + 1), m), {}),
    needs = rows.filter((r) => PURCHASE_STATUS[r.status]?.tone === 'bad').length,
    shown = rows
      .filter(
        (r) =>
          (status === 'all' ||
            (status === 'needs' ? PURCHASE_STATUS[r.status]?.tone === 'bad' : r.status === status)) &&
          (family === 'all' || r.product.family === family) &&
          // Aceeași definiție ca „Folosit în”: relația activă, în modul indexat, după această materie.
          (!materialRef || (r.offer?.mode === 'indexed' && r.ix?.rule.materialRef === materialRef)) &&
          (r.product.name + ' ' + supplierName(state, r.offer)).toLowerCase().includes(q.toLowerCase()),
      )
      .sort(
        (a, b) =>
          STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) ||
          a.product.name.localeCompare(b.product.name, 'ro'),
      ),
    families = [...new Set(rows.map((r) => r.product.family))];
  return (
    <div className="purchase-page">
      <section className="panel">
        <div className="purchase-kpis panel-pad" role="group" aria-label="Filtru după stare">
          <button type="button" aria-pressed={status === 'all'} onClick={() => setStatus('all')}>
            <b>{rows.length}</b>
            <span>produse cumpărate</span>
          </button>
          {STATUS_ORDER.filter((s) => counts[s]).map((s) => (
            <button
              key={s}
              type="button"
              className={PURCHASE_STATUS[s].tone}
              aria-pressed={status === s}
              onClick={() => setStatus(status === s ? 'all' : s)}
            >
              <b>{counts[s]}</b>
              <span>{PURCHASE_STATUS[s].label}</span>
            </button>
          ))}
          {needs > 0 && (
            <button
              type="button"
              className="bad"
              aria-pressed={status === 'needs'}
              onClick={() => setStatus(status === 'needs' ? 'all' : 'needs')}
            >
              <b>{needs}</b>
              <span>necesită intervenție</span>
            </button>
          )}
        </div>
      </section>
      <div ref={previewRef} className="purchase-preview-list">
        {preview.map((g) => (
          <PreviewGroup
            key={g.material.ref}
            state={state}
            edit={edit}
            locked={locked}
            g={g}
            onOpen={setOpen}
          />
        ))}
      </div>
      <section className="panel purchase-list" ref={tableRef}>
        <ListHeader
          icon={ShoppingBagIcon}
          tone="violet"
          title={
            status === 'all'
              ? 'Toate produsele cumpărate'
              : status === 'needs'
                ? 'Necesită intervenție'
                : PURCHASE_STATUS[status]?.label
          }
          count={shown.length}
          unit={['produs', 'produse']}
          sort="stare, apoi denumire"
        />
        <div className="purchase-tools">
          <div className="client-search">
            <SearchIcon size={14} />
            <Input
              aria-label="Caută produs sau furnizor"
              placeholder="Caută produs sau furnizor…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="purchase-filter">
            <NativeSelect
              label="Familia"
              value={family}
              onChange={setFamily}
              options={[
                { value: 'all', label: 'Toate familiile' },
                ...families.map((f) => ({ value: f, label: familyNames[f] || f })),
              ]}
            />
          </div>
          {materialRef && (
            <Button size="sm" variant="outline" onClick={() => setMaterialRef(null)}>
              Indexate după{' '}
              {materialLabel(purchaseMaterials(state).find((m) => m.ref === materialRef)) || materialRef} ✕
            </Button>
          )}
        </div>
        {!shown.length ? (
          <p className="muted purchase-empty">
            {rows.length
              ? 'Niciun produs pentru filtrele alese.'
              : 'Nu există încă produse cumpărate. În Produse, la „Cum obținem produsul”, alege „Cumpărat”.'}
          </p>
        ) : (
          <table className="purchase-table">
            <colgroup>
              <col style={{ width: '27%' }} />
              <col style={{ width: '23%' }} />
              <col style={{ width: '15%' }} />
              <col style={{ width: '15%' }} />
              <col style={{ width: '20%' }} />
            </colgroup>
            <thead>
              <tr>
                <th>Produs · furnizor</th>
                <th>Mod · materie primă</th>
                <th className="num">Preț activ</th>
                <th className="num">Preț calculat</th>
                <th>Stare</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <Row
                  key={r.product.id}
                  state={state}
                  r={r}
                  focus={focusId === r.product.id}
                  onOpen={() => setOpen(r.product.id)}
                />
              ))}
            </tbody>
          </table>
        )}
      </section>
      <RulesPanel state={state} edit={edit} locked={locked} rows={rows} />
      <PurchaseDialog
        state={state}
        edit={edit}
        locked={locked}
        productId={open}
        go={go}
        onClose={() => (setOpen(null), focusId && flash('[data-purchase="' + focusId + '"]'))}
      />
    </div>
  );
}

var supplierName = (state, o) =>
  o ? state.suppliers.find((s) => s.id === o.supplierId)?.name || o.supplierName || '' : '';

function Row({ state, r, onOpen, focus }) {
  let { product: p, offer: o, ix, legacy } = r,
    d = o ? priceDecimals(o.unit) : 2;
  return (
    <tr className={'clickable' + (focus ? ' focus' : '')} data-purchase={p.id} onClick={onOpen}>
      <td>
        <b>{p.name}</b>
        <small>
          {[familyNames[p.family], supplierName(state, o) || (o ? 'furnizor necompletat' : '')]
            .filter(Boolean)
            .join(' · ')}
        </small>
      </td>
      <td>
        {o ? (
          o.mode === 'indexed' ? (
            <>
              <b>Indexat</b>
              <small>
                {ix.material ? materialLabel(ix.material) : 'fără materie primă'} · coef.{' '}
                {formatNumber(ix.rule.coefficient ?? 1, 2)}
                {ix.rule.from.materialRef && ix.rule.from.materialRef !== 'offer' ? ' · din familie' : ''}
              </small>
            </>
          ) : (
            <b>Manual</b>
          )
        ) : (
          <small>{legacy ? 'preț din fișa produsului, fără istoric' : 'fără preț'}</small>
        )}
      </td>
      <td className="num">
        <b>{o ? fmtPrice(o.activePrice, o) : legacy ? fmtPrice(legacy.price, legacy) : '—'}</b>
        {o?.base && <small title={o.base.edition || ''}>bază: {shortEdition(o.base.edition)}</small>}
      </td>
      <td className="num">
        {ix?.computed != null ? (
          <>
            {fmtPrice(ix.computed, o)}
            {ix.diff != null && Math.abs(ix.diff) > 1e-9 && (
              <small className={ix.diff > 0 ? 'purchase-up' : 'purchase-down'}>
                {fmtSigned(ix.diff, d)} · {fmtPct(ix.pct)}
              </small>
            )}
          </>
        ) : (
          <small>{ix?.error && o?.mode === 'indexed' ? ix.error : '—'}</small>
        )}
      </td>
      <td>
        <PurchaseStatus status={r.status} small />
      </td>
    </tr>
  );
}

/** O materie primă modificată: produsele afectate (preț vechi → nou), selecție și aprobare. */
function PreviewGroup({ state, edit, locked, g, onOpen }) {
  let ids = g.rows.map((r) => r.offer.id),
    [sel, setSel] = React.useState(() => new Set(ids)),
    seen = React.useRef(ids),
    m = g.material,
    chosen = ids.filter((id) => sel.has(id));
  React.useEffect(() => {
    // Rândurile noi intră selectate; selecția celor existente rămâne; cele aprobate dispar din listă.
    setSel((s) => new Set(ids.filter((id) => s.has(id) || !seen.current.includes(id))));
    seen.current = ids;
  }, [ids.join()]);
  function accept() {
    try {
      let probe = structuredClone(state);
      acceptPurchasePrices(probe, chosen);
    } catch (e) {
      return void toast.error(e.message);
    }
    edit((s) => acceptPurchasePrices(s, chosen));
    toast.success(
      chosen.length +
        (chosen.length === 1 ? ' preț aprobat' : ' prețuri aprobate') +
        '. Salvează revizia ca să intre în politica comercială.',
    );
  }
  return (
    <section className="purchase-preview" data-preview={m.ref}>
      <div className="purchase-preview-head">
        <div>
          <h3>
            {materialLabel(m)}:{' '}
            {g.change != null ? (
              <span className={g.change > 0 ? 'purchase-up' : 'purchase-down'}>
                {fmtSigned(g.change, 3)} {currencyLabel(m.currency)}/kg
              </span>
            ) : (
              'preț modificat'
            )}
          </h3>
          <small>
            {g.previous != null ? fmtMaterial(g.previous, m) + ' la ultima aprobare → ' : ''}
            {fmtMaterial(m.price, m)} acum · {g.rows.length}{' '}
            {g.rows.length === 1 ? 'produs cumpărat afectat' : 'produse cumpărate afectate'}. Prețurile active
            rămân până la aprobare.
          </small>
        </div>
        {!locked && (
          <div className="purchase-preview-actions">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSel(new Set(sel.size === ids.length ? [] : ids))}
            >
              {sel.size === ids.length ? 'Deselectează tot' : 'Selectează tot'}
            </Button>
            <Button size="sm" disabled={!chosen.length} onClick={accept}>
              Aprobă selecția ({chosen.length})
            </Button>
          </div>
        )}
      </div>
      <table className="purchase-table">
        <colgroup>
          <col className="check" style={{ width: '32px' }} />
          <col style={{ width: '32%' }} />
          <col />
          <col />
          <col />
          <col style={{ width: '10%' }} />
        </colgroup>
        <thead>
          <tr>
            <th />
            <th>Produs · furnizor</th>
            <th className="num">Preț vechi (activ)</th>
            <th className="num">Preț nou calculat</th>
            <th className="num">Diferență</th>
            <th className="num">%</th>
          </tr>
        </thead>
        <tbody>
          {g.rows.map((r) => {
            let o = r.offer,
              d = priceDecimals(o.unit);
            return (
              <tr key={o.id}>
                <td>
                  <input
                    type="checkbox"
                    aria-label={'Aprobă ' + r.product.name}
                    disabled={locked}
                    checked={sel.has(o.id)}
                    onChange={(e) =>
                      setSel((s) => {
                        let n = new Set(s);
                        e.target.checked ? n.add(o.id) : n.delete(o.id);
                        return n;
                      })
                    }
                  />
                </td>
                <td>
                  <button type="button" className="row-link" onClick={() => onOpen(r.product.id)}>
                    {r.product.name}
                  </button>
                  <small>
                    {[familyNames[r.product.family], supplierName(state, o)].filter(Boolean).join(' · ')}
                  </small>
                </td>
                <td className="num">{fmtPrice(o.activePrice, o)}</td>
                <td className="num">
                  <b>{fmtPrice(r.ix.computed, o)}</b>
                </td>
                <td className={'num ' + (r.ix.diff > 0 ? 'purchase-up' : 'purchase-down')}>
                  {fmtSigned(r.ix.diff, d)}
                </td>
                <td className={'num ' + (r.ix.diff > 0 ? 'purchase-up' : 'purchase-down')}>
                  {fmtPct(r.ix.pct)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

/** Regulile de indexare pe familii (moștenite de produse; produsul le poate suprascrie). */
function RulesPanel({ state, edit, locked, rows }) {
  let materials = purchaseMaterials(state),
    scopes = [
      ...Object.keys(state.categories || {}).map((f) => 'family:' + f),
      ...(state.flexSettings?.version === 1 ? state.flexSettings.families.map((f) => 'flex:' + f.id) : []),
    ],
    inheriting = (scope) =>
      rows.filter(
        (r) =>
          r.offer &&
          r.offer.mode === 'indexed' &&
          resolvePurchaseRule(state, r.product, r.offer).from.materialRef === scope,
      ).length,
    [all, setAll] = React.useState(false),
    shown = scopes.filter(
      (s) =>
        all ||
        purchaseRuleFor(state, s) ||
        rows.some(
          (r) => r.product.family === s.split(':')[1] || r.product.flex?.familyId === s.split(':')[1],
        ),
    );
  return (
    <section className="panel">
      <div className="panel-title">
        <div>
          <h2>Reguli de indexare pe familii</h2>
          <p className="muted">
            Materia primă și coeficientul se dau o singură dată pe familie; fiecare produs cumpărat le
            moștenește și le poate suprascrie în costul lui de achiziție. Familia flexibilă are prioritate
            față de „Ambalaje flexibile”.
          </p>
        </div>
        <CheckboxField checked={all} onChange={setAll}>
          Toate familiile
        </CheckboxField>
      </div>
      {!shown.length ? (
        <p className="muted purchase-empty">
          Regulile apar pentru familiile cu produse cumpărate (sau bifează „Toate familiile”).
        </p>
      ) : (
        <table className="purchase-rules">
          <colgroup>
            <col style={{ width: '20%' }} />
            <col style={{ width: '34%' }} />
            <col style={{ width: '12%' }} />
            <col />
            <col style={{ width: '10%' }} />
          </colgroup>
          <thead>
            <tr>
              <th>Familia</th>
              <th>Materia primă de referință</th>
              <th>Coeficient</th>
              <th>Formulă proprie (opțional)</th>
              <th>Produse care o folosesc</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((scope) => {
              let r = purchaseRuleFor(state, scope) || {},
                set = (patch) => edit((s) => setPurchaseRule(s, scope, patch));
              return (
                <tr key={scope}>
                  <td>{scopeLabel(state, scope)}</td>
                  <td>
                    <NativeSelect
                      label={'Materia primă · ' + scopeLabel(state, scope)}
                      disabled={locked}
                      value={r.materialRef || ''}
                      options={materialOptions(materials, 'Fără regulă')}
                      onChange={(v) => set({ materialRef: v || null })}
                    />
                  </td>
                  <td>
                    <UnitNumberInput
                      unit="×"
                      label={'Coeficient · ' + scopeLabel(state, scope)}
                      disabled={locked}
                      value={r.coefficient ?? null}
                      placeholder="1"
                      onChange={(v) => set({ coefficient: v })}
                    />
                  </td>
                  <td>
                    <Input
                      aria-label={'Formula · ' + scopeLabel(state, scope)}
                      disabled={locked}
                      value={r.formula || ''}
                      maxLength={500}
                      placeholder="baza + delta * kg * coef + fix"
                      onChange={(e) => set({ formula: e.target.value || null })}
                    />
                  </td>
                  <td>{inheriting(scope) || <span className="muted">—</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}

/** Cardul din Privire de ansamblu: prețuri de achiziție de aprobat / care necesită intervenție. */
export function PurchaseCard({ state, go }) {
  let rows = React.useMemo(() => purchaseRows(state), [state]);
  if (!rows.length) return null;
  let pending = rows.filter((r) => r.status === 'pending').length,
    bad = rows.filter((r) => PURCHASE_STATUS[r.status]?.tone === 'bad').length;
  return (
    <section className="panel purchase-card">
      <div className="purchase-card-head">
        <div>
          <h2>Costuri de achiziție</h2>
          <p className="muted">
            {rows.length} {rows.length === 1 ? 'produs cumpărat' : 'produse cumpărate'}
            {pending ? ' · ' + pending + ' prețuri calculate de aprobat' : ''}
            {bad ? ' · ' + bad + ' necesită intervenție' : ''}
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            focusTo(go, 'purchases', pending ? { view: 'preview' } : bad ? { status: 'needs' } : {})
          }
        >
          Costuri de achiziție
          <ArrowRightIcon size={13} />
        </Button>
      </div>
    </section>
  );
}

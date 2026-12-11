import * as React from 'react';
import './purchase.css';
import { ArrowRightIcon, PlusIcon, Trash2Icon } from '../../icons';
import { Button } from '../../components/ui/button-dialog';
import { Input, NativeSelect, UnitNumberInput } from '../../components/ui/form-controls';
import { formatNumber } from '../../lib/format';
import { flash, focusTo } from '../../lib/focus';
import {
  PURCHASE_STATUS,
  activePurchaseOffer,
  addMaterialIndex,
  currencyLabel,
  isPurchased,
  legacyPurchasePrice,
  materialLabel,
  priceUnitText,
  purchaseIndexation,
  purchaseMaterialRefs,
  purchasePreview,
  purchaseUnitCost,
  purchaseUnitsRatio,
  purchaseUsage,
  removeMaterialIndex,
} from '../../engine/purchase';
import { ExpenseZone } from '../closure-settings';
import { CalcValue } from '../../components/CalcValue';
import { LINK, fxRow, nf } from '../../lib/calc-explain';

/**
 * 2.24.0 · Costul de achiziție în lei pe unitatea de vânzare, ca valoare pe care se apasă: prețul activ al
 * furnizorului (× curs) ÷ câte unități de vânzare intră într-o unitate de achiziție.
 */
export function explainPurchaseUnit(state, p, inDialog) {
  let o = activePurchaseOffer(state, p),
    r = null,
    ratio = null,
    error = '';
  try {
    r = purchaseUnitCost(state, p, state.config?.fx);
    ratio = o && purchaseUnitsRatio(state, p, o.unit, o);
  } catch (e) {
    error = e.message;
  }
  let calc = inDialog
    ? LINK.here('Calculul prețului (prețul activ)', '[data-section="purchase-calc"]')
    : { label: 'Costul de achiziție', page: 'purchases', target: { productId: p.id } };
  return {
    title: 'Cost de achiziție · ' + p.name,
    subtitle: 'lei / ' + p.unit + ' · intră în calculul prețului de vânzare',
    value: r ? nf(r.cost, 4) + ' lei / ' + p.unit : null,
    formula:
      'lei / ' +
      p.unit +
      ' = preț activ' +
      (o?.currency === 'EUR' ? ' × curs euro' : o?.currency === 'USD' ? ' × curs dolar' : '') +
      (o && o.unit !== p.unit ? ' ÷ ' + p.unit + ' într-o unitate de achiziție (' + o.unit + ')' : '') +
      (r?.inbound ? ' + transportul de la furnizor' : ''),
    rows: o
      ? [
          {
            label: 'Preț activ',
            value: fmtPrice(o.activePrice, o),
            detail: o.mode === 'indexed' ? 'indexat după materia primă (după aprobare)' : 'preț manual',
            links: [calc],
          },
          fxRow(state, o.currency === 'EUR'),
          o.currency === 'USD' && {
            label: 'Curs dolar',
            value: state.config?.fxUsd ? nf(state.config.fxUsd, 4) + ' lei / $' : 'necompletat',
            links: [LINK.fx()],
          },
          r?.inbound > 0 && {
            label: 'Transport de la furnizor',
            value: nf(r.inbound, 5) + ' lei / ' + p.unit,
            detail: 'cost transport ÷ (bucăți în cutie × cutii pe palet × paleți pe transport)',
            links: [calc],
          },
          o.unit !== p.unit && {
            label: 'Unitatea de achiziție',
            value: ratio ? '1 ' + o.unit + ' = ' + nf(ratio, ratio < 10 ? 4 : 2) + ' ' + p.unit : '—',
            detail: 'conversia folosește gramajul / greutatea din fișa produsului, dacă unitățile diferă',
            links: [LINK.product(p.id)],
          },
        ]
      : [{ label: 'Furnizor activ', value: 'necompletat', links: [calc] }],
    missing: error ? [{ label: error, link: /curs/i.test(error) ? LINK.fx() : calc }] : [],
  };
}

// Bucățile comune ale costului de achiziție: starea, rezumatul din fișa produsului, legăturile din Cheltuieli.

/** Zecimalele unui preț de achiziție după unitate (la bucată prețurile sunt mici). */
export var priceDecimals = (unit) => (unit === 'buc' ? 4 : unit === '1000 buc' ? 2 : 3);
export var fmtPrice = (v, o) =>
  v == null ? '—' : formatNumber(v, priceDecimals(o.unit)) + ' ' + priceUnitText(o);
export var fmtMaterial = (v, m) =>
  v == null ? '—' : formatNumber(v, 3) + ' ' + currencyLabel(m?.currency || 'EUR') + '/kg';
export var fmtPct = (v) =>
  v == null ? '' : (v > 0 ? '+' : v < 0 ? '−' : '') + formatNumber(Math.abs(v) * 100, 1) + '%';
export var fmtSigned = (v, d) =>
  v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + formatNumber(Math.abs(v), d);

/** „Politică comercială · octombrie 2026 · revizia 4” → „oct. 2026 · rev. 4” (numele întreg rămâne în titlu). */
export function shortEdition(name) {
  if (!name) return 'nesalvat încă';
  let parts = String(name)
    .split('·')
    .map((x) => x.trim());
  return parts
    .slice(-2)
    .join(' · ')
    .replace(/revizia/i, 'rev.');
}

export function PurchaseStatus({ status, small }) {
  let s = PURCHASE_STATUS[status] || PURCHASE_STATUS.error;
  return <span className={'purchase-status ' + s.tone + (small ? ' small' : '')}>{s.label}</span>;
}

/** Rezumatul costului de achiziție în fișa produsului; „Cost de achiziție” deschide dialogul complet. */
export function PurchaseSummary({ state, p, onOpen, locked }) {
  let o = activePurchaseOffer(state, p),
    ix = o ? purchaseIndexation(state, p, o) : null,
    legacy = o ? null : legacyPurchasePrice(state, p),
    unitCost = null,
    supplier = o && (state.suppliers.find((s) => s.id === o.supplierId)?.name || o.supplierName);
  try {
    unitCost = purchaseUnitCost(state, p, state.config?.fx)?.cost ?? null;
  } catch {}
  return (
    <div className="purchase-summary">
      <div className="purchase-summary-main">
        {o ? (
          <>
            <b>{fmtPrice(o.activePrice, o)}</b>
            <small>
              {[
                supplier || 'furnizor necompletat',
                o.mode === 'indexed'
                  ? 'indexat după ' +
                    (ix.material ? materialLabel(ix.material) : 'materie primă neselectată') +
                    ' · coef. ' +
                    formatNumber(ix.rule.coefficient ?? 1, 2)
                  : 'preț manual',
              ]
                .filter(Boolean)
                .join(' · ')}
              {unitCost != null && (
                <>
                  {' · = '}
                  <CalcValue id="purchase-unit-summary" explain={() => explainPurchaseUnit(state, p, false)}>
                    {formatNumber(unitCost, 4) + ' lei / ' + p.unit}
                  </CalcValue>
                  {' în calculul prețului'}
                </>
              )}
            </small>
            {ix.status === 'pending' && (
              <small className="purchase-pending-line">
                Preț calculat: {fmtPrice(ix.computed, o)} ({fmtPct(ix.pct)}) — de aprobat
              </small>
            )}
          </>
        ) : legacy ? (
          <>
            <b>{fmtPrice(legacy.price, legacy)}</b>
            <small>Preț din fișa produsului, fără istoric și fără indexare.</small>
          </>
        ) : (
          <small>Produsul nu are încă preț de achiziție.</small>
        )}
      </div>
      <PurchaseStatus status={o ? ix.status : legacy ? 'manual' : 'no-base'} />
      <Button size="sm" variant={o ? 'outline' : 'default'} onClick={onOpen}>
        {locked ? 'Vezi costul de achiziție' : o ? 'Cost de achiziție' : 'Configurează costul de achiziție'}
        <ArrowRightIcon size={13} />
      </Button>
    </div>
  );
}

/** Butonul „Fabricat de noi / Cumpărat de la furnizor” pentru familiile fără injecție (PET, PE, flexibile). */
export function SourcingToggle({ state, edit, locked, p }) {
  let bought = isPurchased(state, p),
    set = (v) =>
      edit((s) => {
        let x = s.products.find((y) => y.id === p.id);
        x.model = v ? 'purchase' : null;
        x.reviewed = false;
      });
  return (
    <div className="closure-toggle large" role="group" aria-label={'Cum obținem ' + p.name}>
      <button type="button" disabled={locked} aria-pressed={!bought} onClick={() => set(false)}>
        Fabricat de noi
      </button>
      <button type="button" disabled={locked} aria-pressed={bought} onClick={() => set(true)}>
        Cumpărat de la furnizor
      </button>
    </div>
  );
}

/** Grupul „Produse achiziționate indexate” din „Folosit în” (Cheltuieli → materie primă). */
export function purchaseUsageGroup(state, ref, go, name) {
  return {
    title: 'Produse achiziționate indexate după ' + name,
    items: purchaseUsage(state, ref).map((x) => ({
      key: 'po-' + x.id,
      label: x.name,
      sub: [PURCHASE_STATUS[x.status]?.label, !x.active && 'inactiv'].filter(Boolean).join(' · '),
      inactive: !x.active,
      onClick: () => focusTo(go, 'purchases', { productId: x.id }),
    })),
  };
}

/** Banda din Cheltuieli: materia primă s-a modificat și există prețuri de achiziție de aprobat. */
export function PurchasePendingBanner({ state, go }) {
  let groups = React.useMemo(() => purchasePreview(state), [state]);
  if (!groups.length) return null;
  let n = groups.reduce((s, g) => s + g.rows.length, 0);
  return (
    <div className="purchase-banner">
      <div>
        <b>
          {n} {n === 1 ? 'produs cumpărat are' : 'produse cumpărate au'} preț de achiziție recalculat
        </b>
        <small>
          {groups
            .map(
              (g) =>
                materialLabel(g.material) +
                (g.change != null
                  ? ' ' + fmtSigned(g.change, 3) + ' ' + currencyLabel(g.material.currency) + '/kg'
                  : ''),
            )
            .join(' · ')}
          . Prețurile active nu se schimbă până la aprobare.
        </small>
      </div>
      <Button size="sm" onClick={() => focusTo(go, 'purchases', { view: 'preview' })}>
        Previzualizează și aprobă
        <ArrowRightIcon size={13} />
      </Button>
    </div>
  );
}

/** Materii prime folosite doar ca referință pentru indexarea achizițiilor (ex. PET, PP), cu prețul pe kg. */
export function MaterialIndicesZone({ state, edit, locked, go, focus }) {
  let [name, setName] = React.useState(''),
    [err, setErr] = React.useState(''),
    list = state.materialIndices || [],
    fx = state.config?.fx,
    // Operațiile care pot fi refuzate se încearcă întâi pe o copie: o eroare în editarea stării ar bloca pagina.
    safe = (fn) => {
      try {
        fn(structuredClone(state));
      } catch (e) {
        setErr(e.message);
        return false;
      }
      edit(fn);
      setErr('');
      return true;
    };
  React.useEffect(() => {
    // Salt din costul de achiziție al unui produs: materia primă de referință.
    focus?.kind === 'index' && focus.materialId && flash('[data-material-index="' + focus.materialId + '"]');
  }, [focus]);
  return (
    <ExpenseZone
      kind="purchase"
      title="Materii prime de referință pentru produse cumpărate"
      hint="Materiile prime pe care nu le prelucrăm noi, dar după care se indexează prețul produselor cumpărate (ex. PET pentru flacoane cumpărate, PP pentru capace cumpărate). HDPE, LDPE și materiile flexibilelor de mai sus se pot folosi direct."
    >
      {list.length > 0 && (
        <table className="flex-table purchase-index-table">
          <thead>
            <tr>
              <th>Materie primă</th>
              <th>Monedă</th>
              <th>Preț</th>
              <th>Produse indexate</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {list.map((m, i) => {
              let used = purchaseUsage(state, 'index:' + m.id),
                refs = purchaseMaterialRefs(state, 'index:' + m.id);
              return (
                <tr key={m.id} data-material-index={m.id}>
                  <td>
                    <Input
                      aria-label={'Denumirea materiei prime de referință ' + (i + 1)}
                      disabled={locked}
                      value={m.name}
                      maxLength={120}
                      onChange={(e) =>
                        edit((s) => {
                          s.materialIndices[i].name = e.target.value;
                        })
                      }
                    />
                  </td>
                  <td>
                    <NativeSelect
                      label={'Moneda ' + m.name}
                      disabled={locked}
                      value={m.currency}
                      options={[
                        { value: 'EUR', label: '€ / kg' },
                        { value: 'RON', label: 'lei / kg' },
                      ]}
                      onChange={(v) =>
                        edit((s) => {
                          s.materialIndices[i].currency = v;
                        })
                      }
                    />
                  </td>
                  <td>
                    <UnitNumberInput
                      unit={currencyLabel(m.currency) + ' / kg'}
                      label={'Preț ' + m.name}
                      disabled={locked}
                      value={m.price}
                      onChange={(v) =>
                        edit((s) => {
                          s.materialIndices[i].price = v;
                        })
                      }
                    />
                    {m.price != null && m.currency === 'EUR' && fx ? (
                      <small className="muted">{formatNumber(m.price * fx, 2)} lei/kg</small>
                    ) : null}
                  </td>
                  <td>
                    {used.length ? (
                      <button
                        type="button"
                        className="row-link"
                        onClick={() => focusTo(go, 'purchases', { materialRef: 'index:' + m.id })}
                      >
                        {used.length} {used.length === 1 ? 'produs' : 'produse'}
                      </button>
                    ) : refs.length ? (
                      <span className="muted" title={refs.map((x) => x.label).join(', ')}>
                        doar în reguli / furnizori neindexați
                      </span>
                    ) : (
                      <span className="muted">niciunul</span>
                    )}
                  </td>
                  <td>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={'Șterge materia primă ' + m.name}
                      disabled={locked || refs.length > 0}
                      title={
                        refs.length
                          ? 'Este referința de indexare pentru: ' + refs.map((x) => x.label).join(', ')
                          : undefined
                      }
                      onClick={() => safe((s) => removeMaterialIndex(s, m.id))}
                    >
                      <Trash2Icon size={14} />
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      <div className="purchase-index-add">
        <Input
          aria-label="Materie primă de referință nouă"
          placeholder="ex. PET granule, PP"
          disabled={locked}
          value={name}
          maxLength={120}
          onChange={(e) => (setName(e.target.value), setErr(''))}
        />
        <Button
          size="sm"
          variant="outline"
          disabled={locked || !name.trim()}
          onClick={() => {
            let n = name;
            safe((s) => addMaterialIndex(s, n)) && setName('');
          }}
        >
          <PlusIcon size={14} />
          Materie primă de referință
        </Button>
        {err && <small className="flex-warn">{err}</small>}
      </div>
    </ExpenseZone>
  );
}

/** Unde se modifică prețul unei materii prime (Cheltuieli → Materie primă sau, la familii, Produse). */
export function openMaterial(go, m) {
  if (!m) return;
  if (m.kind === 'category') return focusTo(go, 'costs', { family: m.id });
  focusTo(go, 'expenses', { tab: 'materials', kind: m.kind, materialId: m.id });
}

/** Lista materiilor prime pentru select (grupate pe zonă), cu prețul de acum. */
export function materialOptions(materials, empty = 'Alege materia primă') {
  return [
    { value: '', label: empty },
    ...materials.map((m) => ({
      value: m.ref,
      label: materialLabel(m) + (m.price != null ? ' · ' + fmtMaterial(m.price, m) : ' · fără preț'),
    })),
  ];
}

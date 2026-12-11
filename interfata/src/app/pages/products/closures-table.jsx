import * as React from 'react';
import '../closures.css';
import { ArrowRightIcon } from '../../icons';
import { Button } from '../../components/ui/button-dialog';
import { Field, NativeSelect, UnitNumberInput } from '../../components/ui/form-controls';
import { formatNumber } from '../../lib/format';
import { computePrice } from '../../engine/pricing';
import {
  CLOSURE_FAMILIES,
  CLOSURE_KINDS,
  CLOSURE_STANDARDS,
  DEFAULT_CLOSURE_FORMULA,
  closureKind,
  closureMm,
  closureProduction,
  closureStandardKey,
  composeNeck,
  createClosureSettings,
  fitsStandard,
  standardInfo,
  standardKey,
  standardLabel,
} from '../../engine/closures';
import { randomId } from '../SalesWizard';
import { editClosureSettings } from '../closure-settings';
import { focusTo } from '../../lib/focus';
import { PurchaseBlock } from '../purchase/PurchaseDialog';
import { recipesForSection } from '../../engine/recipes';
import { recipeLabel } from './recipe-select';
import { MachineLink, machineChoiceOptions } from '../machine-groups-panel';
import { groupAverage } from '../../engine/machine-groups';
import { CostCellDialog } from './cost-cell';

// Capace, mânere, pompițe și triggere în Produse: fabricate de noi (injecție) sau cumpărate.
// Materia primă, ambalarea și transportul vin din Cheltuieli; marjele din Politici comerciale.

export var isInjectionMachine = (m) => m.categoryId === 'injection' || m.process === 'injection';

export var isClosure = (p) => !!p && CLOSURE_FAMILIES.includes(p.family);

export function closureModel(state, p) {
  return (p.model || state.categories[p.family]?.model) === 'purchase' ? 'purchase' : 'injection';
}

export function newClosureProduct(family) {
  let made = family === 'closures';
  return {
    id: randomId(),
    name: made ? 'Capac nou' : 'Pompiță nouă',
    family,
    unit: 'buc',
    neck: '',
    grams: null,
    volumeMl: null,
    preformId: null,
    capId: null,
    model: made ? 'injection' : 'purchase',
    formula: '',
    machine: '',
    machineId: null,
    hourlyOutput: null,
    energyKw: null,
    operators: null,
    packUnits: null,
    trayUnits: null,
    unitsPerPallet: null,
    truckUnits: null,
    packaging: 'manual',
    packagingFlags: { bag: false, tray: false, stretch: false, pallet: false },
    packagingCost: 0,
    acquisition: null,
    materialEurKg: null,
    retailCap: 0,
    retailHandle: 0,
    includePallet: false,
    active: true,
    reviewed: true,
    note: '',
    markup: {},
    productionMode: 'fixed',
    closureKind: made ? 'cap' : 'dosing',
    standard: null,
    neckMm: null,
    materialId: null,
    recipeId: null,
    cavities: null,
    cycleSeconds: null,
    boxUnits: null,
    acquisitionEur1000: null,
  };
}

/** Toate modificările închiderilor pornesc calculatorul în ediție (setările comune se creează la nevoie). */
export function editProduct(edit, id, fn) {
  editClosureSettings(edit, (_, s) => {
    let p = s.products.find((x) => x.id === id);
    p && fn(p, s);
  });
}

function Money({ result, digits }) {
  if (!result) return <small className="muted">—</small>;
  if (!result.ok)
    return (
      <small className="closure-error" title={result.error}>
        {result.error}
      </small>
    );
  return (
    <span className="closure-money">
      <b>{formatNumber(result.net, digits)}</b>
      <small> lei</small>
    </span>
  );
}

export function ClosureBreakdown({ result, digits, onCell }) {
  if (!result?.ok) return <p className="closure-error">{result?.error || 'Preț indisponibil.'}</p>;
  let rows = Object.entries(result.breakdown || {}).filter(
    ([k, v]) => k !== 'Rotunjire' && Math.abs(v) > 1e-12,
  );
  return (
    <table className="closure-breakdown">
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k}>
            <td>
              {onCell ? (
                // 2.24.0: din ce se compune valoarea și unde se modifică
                <button
                  type="button"
                  className="calc-value"
                  data-closure-cell={k}
                  onClick={() => onCell(k, v)}
                >
                  {k}
                </button>
              ) : (
                k
              )}
            </td>
            <td>{formatNumber(v, digits + 2)} lei</td>
          </tr>
        ))}
        <tr className="closure-breakdown-total">
          <td>Preț fără TVA</td>
          <td>{formatNumber(result.net, digits)} lei</td>
        </tr>
      </tbody>
    </table>
  );
}

function pricingState(state) {
  return state.closureSettings ? state : { ...state, closureSettings: createClosureSettings() };
}

/** Preț de control în fișa produsului: distribuitor, Vrancea, fără transport. */
export function ClosurePriceSummary({ state, p, go }) {
  let s = pricingState(state),
    digits = state.config.rounding ?? 4,
    ctx = {
      county: state.counties.some((c) => c.id === 'vrancea') ? 'vrancea' : state.counties[0]?.id,
      segment: 'distributor',
      delivery: 'exw',
      locality: '',
      quantity: 1e4,
    },
    factory = computePrice(s, p, ctx, true),
    exw = computePrice(s, p, ctx, false),
    [cell, setCell] = React.useState(null);
  return (
    <div className="closure-summary">
      <h3>Preț calculat</h3>
      {!factory.ok && !exw.ok ? (
        <p className="closure-error closure-summary-error">{exw.error}</p>
      ) : (
        <>
          <div className="closure-prices">
            <span className="closure-price-line">
              <small>fabrică</small>
              <Money result={factory} digits={digits} />
            </span>
            <span className="closure-price-line">
              <small>distribuitor, fără transport</small>
              <Money result={exw} digits={digits} />
            </span>
          </div>
          <h4>Defalcare</h4>
          <ClosureBreakdown
            result={exw}
            digits={digits}
            onCell={
              go
                ? (col, value) => setCell({ p, col, value, cost: { price: exw, digits: digits + 2 } })
                : undefined
            }
          />
          {cell && <CostCellDialog state={s} cell={cell} go={go} onClose={() => setCell(null)} />}
        </>
      )}
    </div>
  );
}

export function MadeToggle({ state, edit, locked, p, large }) {
  let model = closureModel(state, p),
    set = (v) =>
      editProduct(edit, p.id, (x) => {
        x.model = v;
      });
  return (
    <div
      className={'closure-toggle' + (large ? ' large' : '')}
      role="group"
      aria-label={'Cum obținem ' + p.name}
    >
      <button
        type="button"
        disabled={locked}
        aria-pressed={model === 'injection'}
        onClick={() => set('injection')}
      >
        {large ? 'Fabricat de noi (injecție)' : 'Fabricat'}
      </button>
      <button
        type="button"
        disabled={locked}
        aria-pressed={model === 'purchase'}
        onClick={() => set('purchase')}
      >
        Cumpărat
      </button>
    </div>
  );
}

/** Flacoanele (standardele) la care se potrivește închiderea. */
export function compatibleStandards(state, p) {
  let counts = new Map();
  for (let b of state.products)
    if ((b.family === 'pet' || b.family === 'jars') && b.active) {
      let k = standardKey(b.neck);
      counts.set(k, (counts.get(k) || 0) + 1);
    }
  return [...counts.entries()].filter(([k]) => fitsStandard(p, k)).map(([key, count]) => ({ key, count }));
}

function compatText(state, p) {
  let list = compatibleStandards(state, p),
    kind = closureKind(p);
  if (!list.length) return 'Nu există flacoane active cu acest filet.';
  return (
    (kind === 'handle'
      ? `Mâner de ${formatNumber(closureMm(p) ?? 0, 0)} mm: se potrivește la `
      : 'Se potrivește la ') +
    list.map((x) => `${standardLabel(x.key)} (${x.count})`).join(', ') +
    ' variante de flacoane / borcane.'
  );
}

/** Ciclul și eficiența aceluiași reper pe o anumită mașină (mașina folosită la preț ține valorile în produs). */
export function closureRateFor(p, machineId) {
  return machineId === p.machineId
    ? { cycleSeconds: p.cycleSeconds ?? null, efficiency: p.efficiency ?? null }
    : p.machineRates?.[machineId] || { cycleSeconds: null, efficiency: null };
}

function setMachineRate(x, machineId, field, value) {
  x.machineRates = {
    ...(x.machineRates || {}),
    [machineId]: { ...closureRateFor(x, machineId), [field]: value },
  };
  machineId === x.machineId && (x[field] = value);
}

export function selectMachine(x, machineId) {
  x.machineRates = { ...(x.machineRates || {}) };
  x.machineId &&
    (x.machineRates[x.machineId] = {
      cycleSeconds: x.cycleSeconds ?? null,
      efficiency: x.efficiency ?? null,
    });
  let r = x.machineRates[machineId] || {};
  ((x.machineId = machineId),
    (x.cycleSeconds = r.cycleSeconds ?? null),
    (x.efficiency = r.efficiency ?? null));
}

/**
 * 2.22.0 · Mașina sau familia de mașini a reperului injectat. Pe familie, ciclul rămâne al reperului (matrița), iar
 * operatorii, consumul și costul orar sunt media familiei; la trecerea pe o mașină, ciclul ei (dacă e completat) are
 * prioritate. Ciclul mașinii părăsite se păstrează în productivitatea pe mașini.
 */
export function chooseClosureMachine(x, v) {
  if (v.startsWith('g:')) {
    x.machineId &&
      (x.machineRates = {
        ...(x.machineRates || {}),
        [x.machineId]: { cycleSeconds: x.cycleSeconds ?? null, efficiency: x.efficiency ?? null },
      });
    x.machineId = null;
    x.machineGroupId = v.slice(2);
    return;
  }
  let fromGroup = !!x.machineGroupId,
    keep = { cycleSeconds: x.cycleSeconds ?? null, efficiency: x.efficiency ?? null };
  x.machineGroupId = null;
  selectMachine(x, v === 'none' ? null : v);
  fromGroup && ((x.cycleSeconds ??= keep.cycleSeconds), (x.efficiency ??= keep.efficiency));
}

/** Productivitatea pe perechea mașină–reper: același capac are alt ciclu pe altă mașină. */
function MachineRates({ edit, locked, p, machines, state }) {
  let current = (state.machines || []).find((m) => m.id === p.machineId),
    list = current && !machines.includes(current) ? [current, ...machines] : machines,
    output = (r) =>
      p.cavities > 0 && r.cycleSeconds > 0
        ? ((p.cavities * 3600) / r.cycleSeconds) * (r.efficiency ?? 1)
        : null;
  return (
    <div className="machine-rates">
      <h4>Productivitate pe mașini</h4>
      <table>
        <thead>
          <tr>
            <th>La preț</th>
            <th>Mașină</th>
            <th>Ciclu</th>
            <th>Eficiență</th>
            <th className="num">Buc / oră</th>
          </tr>
        </thead>
        <tbody>
          {list.map((m) => {
            let r = closureRateFor(p, m.id),
              o = output(r);
            return (
              <tr key={m.id} data-selected={m.id === p.machineId || undefined}>
                <td>
                  <input
                    type="radio"
                    name={'machine-' + p.id}
                    aria-label={'Folosește ' + m.name + ' la preț'}
                    disabled={locked}
                    checked={m.id === p.machineId}
                    onChange={() => editProduct(edit, p.id, (x) => chooseClosureMachine(x, m.id))}
                  />
                </td>
                <td>{m.name}</td>
                <td>
                  <UnitNumberInput
                    unit="s"
                    label={'Ciclu ' + m.name}
                    disabled={locked}
                    value={r.cycleSeconds}
                    placeholder="—"
                    onChange={(v) =>
                      editProduct(edit, p.id, (x) => setMachineRate(x, m.id, 'cycleSeconds', v))
                    }
                  />
                </td>
                <td>
                  <UnitNumberInput
                    unit="%"
                    percent
                    label={'Eficiență ' + m.name}
                    disabled={locked}
                    value={r.efficiency}
                    placeholder="100"
                    onChange={(v) => editProduct(edit, p.id, (x) => setMachineRate(x, m.id, 'efficiency', v))}
                  />
                </td>
                <td className="num">{o == null ? '—' : formatNumber(o, 0)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!list.length && <p className="help-text">Nu există mașini de injecție active în Utilaje.</p>}
    </div>
  );
}

/** Fișa unei închideri (în dialogul din Produse). Fără volum și fără conversii: se vinde doar la bucată. */
export function ClosureFields({ state, edit, locked, p, go }) {
  let model = closureModel(state, p),
    made = model === 'injection',
    view = state.closureSettings || createClosureSettings(),
    machines = (state.machines || []).filter((m) => m.active && isInjectionMachine(m)),
    machine = (state.machines || []).find((m) => m.id === p.machineId),
    key = closureStandardKey(p),
    up = (field) => (v) =>
      editProduct(edit, p.id, (x) => {
        x[field] = v;
      }),
    num = (field, label, unit, placeholder) => (
      <Field label={label}>
        <UnitNumberInput
          unit={unit}
          label={label}
          disabled={locked}
          value={p[field]}
          placeholder={placeholder}
          onChange={up(field)}
        />
      </Field>
    ),
    pct = (field, label, placeholder) => (
      <Field label={label}>
        <UnitNumberInput
          unit="%"
          percent
          label={label}
          disabled={locked}
          value={p[field] ?? null}
          placeholder={placeholder}
          onChange={up(field)}
        />
      </Field>
    ),
    rates = null,
    group = null,
    missing = [];
  if (made)
    try {
      rates = closureProduction(state, p);
    } catch {}
  // 2.22.0: pe familie, indiciile vin din media familiei (chiar dacă reperul nu are încă ciclul completat).
  if (made && p.machineGroupId)
    try {
      group = groupAverage(state, p.machineGroupId, {
        accept: (m) => isInjectionMachine(m) || (m.families || []).includes(p.family),
      });
    } catch {}
  let src = group || machine,
    srcTag = group ? ' (media familiei)' : ' (mașina)';
  made &&
    !p.recipeId &&
    p.materialId &&
    view.materials.some((m) => m.eurKg == null) &&
    missing.push('prețul HDPE / LDPE (Materie primă)');
  made && !p.recipeId && !p.materialId && missing.push('rețeta de materii prime');
  made && (view.boxPrice == null || view.sackPrice == null) && missing.push('cutia și sacul (Ambalaje)');
  made &&
    !p.recipeId &&
    (p.masterbatchPct ?? 0) > 0 &&
    view.masterbatchEurKg == null &&
    missing.push('prețul masterbatch-ului (Materie primă)');
  view.boxesPerPallet == null && missing.push('cutiile pe palet (Transport · cantități)');
  return (
    <>
      <section className="form-section">
        <h3>Cum obținem produsul</h3>
        <MadeToggle state={state} edit={edit} locked={locked} p={p} large />
      </section>
      <section className="form-section">
        <h3>Filet și compatibilitate</h3>
        <div className="form-grid closure-identity">
          <Field label="Tip">
            <NativeSelect
              label="Tipul închiderii"
              disabled={locked}
              value={closureKind(p)}
              options={CLOSURE_KINDS}
              onChange={up('closureKind')}
            />
          </Field>
          <Field label="Standard filet">
            <NativeSelect
              label="Standard filet"
              disabled={locked}
              value={key}
              options={[
                ...(standardInfo(key) ? [] : [{ value: key, label: key || 'Alege standardul' }]),
                ...CLOSURE_STANDARDS.map((s) => ({ value: s.key, label: s.label })),
              ]}
              onChange={(v) =>
                editProduct(edit, p.id, (x) => {
                  let mm = standardInfo(v)?.mm ?? closureMm(x);
                  ((x.standard = v), (x.neckMm = mm), (x.neck = composeNeck(v, mm)));
                })
              }
            />
          </Field>
          <Field label="Diametru filet">
            <UnitNumberInput
              unit="mm"
              label="Diametru filet"
              disabled={locked}
              value={closureMm(p)}
              onChange={(v) =>
                editProduct(edit, p.id, (x) => {
                  let k = closureStandardKey(x);
                  ((x.standard = k), (x.neckMm = v), (x.neck = composeNeck(k, v)));
                })
              }
            />
          </Field>
        </div>
        <p className="help-text closure-compat">{compatText(state, p)}</p>
      </section>
      {made ? (
        <>
          <section className="form-section">
            <h3>Producție</h3>
            <div className="form-grid closure-grid3">
              <Field label="Rețeta de materii prime">
                {/* 2.16.0: rețetele din lista comună (Cheltuieli → Materii prime & rețete); granulele vechi
                    (HDPE / LDPE + masterbatch) rămân doar la reperele care le folosesc deja. */}
                <NativeSelect
                  label="Rețeta de materii prime"
                  disabled={locked}
                  value={p.recipeId ? 'r:' + p.recipeId : p.materialId ? 'm:' + p.materialId : ''}
                  options={[
                    ...(p.recipeId || p.materialId ? [] : [{ value: '', label: 'Alege rețeta' }]),
                    ...recipesForSection(state, 'injection', p.recipeId).map((r) => ({
                      value: 'r:' + r.id,
                      label: recipeLabel(state, r),
                    })),
                    ...(p.materialId && !p.recipeId
                      ? view.materials.map((m) => ({
                          value: 'm:' + m.id,
                          label:
                            m.name +
                            ' (granule, varianta veche)' +
                            (m.eurKg != null ? ' · ' + formatNumber(m.eurKg, 3) + ' €/kg' : ''),
                        }))
                      : []),
                  ]}
                  onChange={(v) =>
                    editProduct(edit, p.id, (x) => {
                      v.startsWith('r:')
                        ? ((x.recipeId = v.slice(2)), (x.materialId = null), (x.masterbatchPct = null))
                        : ((x.materialId = v.slice(2) || null), (x.recipeId = null));
                    })
                  }
                />
                {p.recipeId && go && (
                  <button
                    type="button"
                    className="text-link material-jump"
                    onClick={() =>
                      focusTo(go, 'expenses', { tab: 'materials', kind: 'recipe', recipeId: p.recipeId })
                    }
                  >
                    Rețeta și unde se mai folosește →
                  </button>
                )}
                {p.materialId && !p.recipeId && go && (
                  <button
                    type="button"
                    className="text-link material-jump"
                    onClick={() =>
                      focusTo(go, 'expenses', { tab: 'materials', kind: 'closure', materialId: p.materialId })
                    }
                  >
                    Prețul și unde se mai folosește →
                  </button>
                )}
              </Field>
              <Field label="Mașina sau familia">
                <NativeSelect
                  label={'Mașina de injecție sau familia pentru ' + p.name}
                  disabled={locked}
                  value={p.machineGroupId ? 'g:' + p.machineGroupId : p.machineId || 'none'}
                  options={[
                    { value: 'none', label: 'Alege mașina sau familia' },
                    ...machineChoiceOptions(
                      state,
                      machines
                        .concat(machine && !machines.includes(machine) ? [machine] : [])
                        .map((m) => ({ value: m.id, label: m.name + (m.active ? '' : ' · inactiv') })),
                      (m) => isInjectionMachine(m) || (m.families || []).includes(p.family),
                      p.machineGroupId ? 'g:' + p.machineGroupId : p.machineId,
                    ),
                  ]}
                  onChange={(v) =>
                    editProduct(edit, p.id, (x) => (chooseClosureMachine(x, v), (x.reviewed = false)))
                  }
                />
                <MachineLink state={state} go={go} machineId={p.machineId} groupId={p.machineGroupId} />
              </Field>
              {num('grams', 'Gramaj', 'g / buc')}
              {num('cavities', 'Cavități matriță', 'cavități')}
              {num(
                'operators',
                'Operatori',
                'pe mașină',
                src?.operators != null ? formatNumber(src.operators, 2) + srcTag : 'De completat',
              )}
              {num(
                'energyKw',
                'Consum',
                'kW',
                src?.energyKw != null ? formatNumber(src.energyKw, 1) + srcTag : 'De completat',
              )}
              {num(
                'machineHourlyCost',
                'Amortizare + întreținere mașină',
                'lei / oră',
                formatNumber(src?.hourlyCost ?? 0, 2) + srcTag,
              )}
              {num('boxUnits', 'Bucăți într-o cutie', 'buc / cutie')}
            </div>
            <MachineRates state={state} edit={edit} locked={locked} p={p} machines={machines} />
            <p className="help-text">
              {'Productivitate la preț: '}
              {rates
                ? formatNumber(rates.hourlyOutput, 0) +
                  ' buc/oră pe ' +
                  (group ? 'familia ' + group.name : machine?.name || 'mașina aleasă') +
                  ' (cavități × 3600 ÷ ciclu × eficiență)'
                : 'alege mașina (sau familia) și completează ciclul'}
              {group
                ? '. Pe familie: ciclul este al reperului, iar operatorii, consumul și amortizarea sunt media celor ' +
                  group.count +
                  ' mașini active ale familiei, dacă nu completezi altă valoare.'
                : '. Operatorii, consumul și amortizarea + întreținerea vin de la mașină, dacă nu completezi altă valoare.'}
            </p>
          </section>
          <section className="form-section">
            <h3>Matriță, culee și colorant</h3>
            <div className="form-grid closure-grid3">
              {num('runnerGrams', 'Culee (rețea de injectare)', 'g / injectare', '0')}
              {pct('regrindPct', 'Culee reintrodusă (măcinată)', '0')}
              {!p.recipeId && pct('masterbatchPct', 'Masterbatch (colorant)', '0')}
              {num('moldCostEur', 'Cost matriță', '€', '0')}
              {num('moldLifePieces', 'Durata de viață a matriței', 'buc')}
              {num('extraPer1000', 'Operații suplimentare', 'lei / 1.000 buc', '0')}
              {num('setupHours', 'Schimbare matriță / pornire', 'ore / lot', '0')}
              {num('lotPieces', 'Lot de producție', 'buc / lot')}
            </div>
            <p className="help-text closure-formula">
              <b>Materie primă / buc</b> = (gramaj + culee ÷ cavități × (1 − culee reintrodusă)) × prețul
              rețetei (€/kg) × curs × rebut; colorantul (masterbatch) este o materie primă a rețetei.
              <br />
              <b>Producție / buc</b> = (salarii + bonuri + energie + amortizare și întreținere mașină) ÷
              buc/oră + cost matriță × curs ÷ durata de viață + ore schimbare × (echipă + energie +
              amortizare) ÷ lot + operații suplimentare ÷ 1.000.
              <br />
              {'Preț = '}
              {p.formula || view.formula || DEFAULT_CLOSURE_FORMULA}. Câmpurile goale sau 0 nu adaugă nimic.
            </p>
          </section>
        </>
      ) : (
        <section className="form-section">
          <h3>Achiziție</h3>
          <PurchaseBlock state={state} edit={edit} locked={locked} p={p} go={go} />
          <div className="form-grid">
            {num('grams', 'Gramaj', 'g / buc')}
            {num('boxUnits', 'Bucăți într-o cutie', 'buc / cutie')}
          </div>
          <p className="help-text">
            Prețul furnizorului (în € sau lei, la bucată sau la 1.000 buc) se transformă în lei pe bucată cu
            cursul din Cheltuieli. Gramajul se folosește la indexarea după materia primă. Se vinde doar la
            bucată.
          </p>
        </section>
      )}
      {missing.length > 0 && (
        <div className="info-note closures-hint">
          <span>
            {'De completat în Cheltuieli: '}
            {missing.join(', ')}.
          </span>
          <Button size="sm" variant="outline" onClick={() => go?.('expenses')}>
            Cheltuieli
            <ArrowRightIcon size={14} />
          </Button>
        </div>
      )}
    </>
  );
}

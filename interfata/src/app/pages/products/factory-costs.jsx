import { createEmptyQuoteDetails, formatDeliveryAddress } from '../../lib/quote-details';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';
import * as React from 'react';
import { toast } from 'sonner';
import {
  ActivityIcon,
  CalculatorIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  LayersIcon,
  PackageIcon,
  PlusIcon,
  Settings2Icon,
  ShoppingBagIcon,
  Trash2Icon,
} from '../../icons';
import { Button } from '../../components/ui/button-dialog';
import { getProductGrams, normalizeStandardKey } from '../../engine/suppliers';
import { familyNames, formatLei, formatNeckLabel, formatNumber, formatVolumeText } from '../../lib/format';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/alert-checkbox-table';
import { roundMoney } from '../../engine/formula';
import { roNumberFormat } from '../../../lib/intl.js';
import { packagingModeLabels, usesPackagingCatalog } from '../../engine/packaging-catalog';
import {
  addPetVariant,
  baseCostPrice,
  baseCostPricePartial,
  hasWeightVariants,
  isUsualProduct,
  petGroupKey,
  petVariants,
  priceProduct,
  withPricingBatch,
  primaryProducts,
  productBaseName,
  productionRates,
} from '../../engine/pricing';
import { CheckboxField, NativeSelect, SelectField, UnitNumberInput } from '../../components/ui/form-controls';
import { getFlexCategories, randomId } from '../SalesWizard';
import {
  CLOSURE_FAMILIES,
  CLOSURE_KINDS,
  closureKind,
  closureMm,
  closureProduction,
  closureStandardKey,
  createClosureSettings,
  standardLabel,
} from '../../engine/closures';
import { flexPublic, flexStageLabelList } from '../../engine/flex';
import { isFlexProduct } from './flex-product';
import { CostCellDialog, PACKAGING_COLUMN, PACK_COLUMNS, missingColumns } from './cost-cell';
import {
  ClosureMachineCell,
  FlexRouteEditCell,
  MachineLink,
  PriceFromCell,
  PurchaseCell,
} from './production-cells';
import { machineChoiceOptions } from '../machine-groups-panel';
import { errorLink } from './price-sheet';
import { focusTo } from '../../lib/focus';

export { createEmptyQuoteDetails, formatDeliveryAddress };
export var DEFAULT_PRICING_CONTEXT = {
  county: 'vrancea',
  segment: 'distributor',
  delivery: 'exw',
  quantity: 1e3,
};
export function getScopedVariants(e, t, n) {
  return (hasWeightVariants(t) ? petVariants(e, t) : [t]).filter((e) => n === 'all' || isUsualProduct(e));
}
export function markProductsReviewed(e, t, n, r = true) {
  let i = 0,
    a = 0;
  for (let o of primaryProducts(e.products).filter((e) => t.includes(e.id)))
    for (let t of getScopedVariants(e, o, n)) {
      if (!r) {
        t.reviewed = false;
        continue;
      }
      t.active && priceProduct(e, t, DEFAULT_PRICING_CONTEXT).ok ? ((t.reviewed = true), i++) : a++;
    }
  return {
    verified: i,
    skipped: a,
  };
}
export function setProductsActive(e, t, n) {
  for (let r of primaryProducts(e.products).filter((e) => t.includes(e.id)))
    for (let t of getScopedVariants(e, r, 'all')) t.active = n;
}
export function deleteProductsWithVariants(e, t) {
  let n = new Set(
    primaryProducts(e.products)
      .filter((e) => t.includes(e.id))
      .flatMap((t) => getScopedVariants(e, t, 'all').map((e) => e.id)),
  );
  // 2.27.0: culorile produselor șterse (prețul lor este al produsului de bază).
  for (let p of e.products) p.colorOf && n.has(p.colorOf) && n.add(p.id);
  // Relațiile cu furnizorii ale produselor șterse dispar și ele (edițiile publicate și ofertele emise le păstrează).
  e.purchaseOffers && (e.purchaseOffers = e.purchaseOffers.filter((o) => !n.has(o.productId)));
  return ((e.products = e.products.filter((e) => !n.has(e.id))), n.size);
}
export function PetWeightVariants({ state: e, edit: t, locked: n, p: r, onSelect: i, packaging: a }) {
  let [o, s] = React.useState(false),
    [c, l] = React.useState([]),
    u = petVariants(e, r),
    d = e.preforms
      .filter(
        (e) =>
          normalizeStandardKey(e.neck) === normalizeStandardKey(r.neck) &&
          !u.some((t) => t.preformId === e.id && t.active),
      )
      .sort((e, t) => e.grams - t.grams);
  return (
    <section className="pet-variants">
      <div className="pet-variants-heading">
        <div>
          <h3>
            {'Gramaje pentru '}
            {formatNeckLabel(r.neck)}
          </h3>
          <small>Uzual = ofertă generală. Proiect special = selecție detaliată.</small>
        </div>
        <Button
          size="sm"
          variant="outline"
          disabled={n || !d.length}
          onClick={() => {
            (s(!o), l([]));
          }}
        >
          <PlusIcon size={14} />
          Adaugă gramaje
        </Button>
      </div>
      {o && (
        <div className="pet-add-weights">
          <b>Selectează preformele din catalog</b>
          <div>
            {d.map((e) => (
              <CheckboxField
                key={e.id}
                checked={c.includes(e.id)}
                onChange={(t) => l((n) => (t ? [...n, e.id] : n.filter((t) => t !== e.id)))}
              >
                {formatNumber(e.grams, 2)}
                {' g'}
              </CheckboxField>
            ))}
          </div>
          <Button
            size="sm"
            disabled={n || !c.length}
            onClick={() => {
              (t((e) => {
                for (let t of c) addPetVariant(e, r.id, t, randomId());
              }),
                l([]),
                s(false));
            }}
          >
            {'Adaugă '}
            {c.length || ''}
            {' gramaje'}
          </Button>
        </div>
      )}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Gramaj</TableHead>
            <TableHead>Ofertare</TableHead>
            <TableHead>Fabrică / buc</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {u
            .filter((e) => e.active)
            .map((o) => {
              let s = baseCostPrice(e, o, a);
              return (
                <TableRow
                  key={o.id}
                  data-selected={r.id === o.id}
                  className={isUsualProduct(o) ? 'pet-usual-row' : 'pet-special-row'}
                >
                  <TableCell>
                    <button className="row-link" onClick={() => i(o.id)}>
                      <b>
                        {formatNumber(o.grams || 0, o.grams && o.grams % 1 ? 2 : 0)}
                        {' g'}
                      </b>
                      <small>{r.id === o.id ? 'Selectat pentru configurare' : 'Configurează'}</small>
                    </button>
                  </TableCell>
                  <TableCell>
                    <SelectField
                      label={'Ofertare pentru ' + o.grams + ' g'}
                      disabled={n}
                      value={isUsualProduct(o) ? 'usual' : 'special'}
                      onChange={(e) =>
                        t((t) => {
                          t.products.find((e) => e.id === o.id).petUsual = e === 'usual';
                        })
                      }
                      options={[
                        {
                          value: 'usual',
                          label: 'Uzual',
                        },
                        {
                          value: 'special',
                          label: 'Proiect special',
                        },
                      ]}
                    />
                  </TableCell>
                  <TableCell>
                    {s.ok ? (
                      formatLei(
                        s.net,
                        {
                          ...e.config,
                          ...e.expenseOverrides?.[o.family],
                        }.rounding,
                      )
                    ) : (
                      <small title={s.error}>{s.error || 'De completat'}</small>
                    )}
                  </TableCell>
                  <TableCell>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={'Elimină gramajul ' + o.grams + ' g'}
                      disabled={n || u.filter((e) => e.active).length <= 1}
                      onClick={() => {
                        let e = u.find((e) => e.active && e.id !== o.id);
                        (t((e) => {
                          e.products.find((e) => e.id === o.id).active = false;
                        }),
                          r.id === o.id && i(e.id));
                      }}
                    >
                      <Trash2Icon size={14} />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
        </TableBody>
      </Table>
      <p className="compact-help">
        {'Prețurile se recalculează din preforma aleasă. Datele tehnice de mai jos aparțin variantei de '}
        <b>
          {formatNumber(r.grams || 0, 2)}
          {' g'}
        </b>
        . Denumirea și volumul se modifică pentru întregul produs.
      </p>
    </section>
  );
}
export var COST_GROUPS = ['material', 'labor', 'energy', 'packaging', 'cap', 'overhead', 'profit', 'other'],
  COST_LABEL_GROUPS = {
    'Materie primă': 'material',
    'Rebuturi material': 'material',
    'Transport materie primă': 'material',
    'Achiziție produs': 'material',
    Salarii: 'labor',
    'Bonuri de masă': 'labor',
    'Energie electrică': 'energy',
    'Amortizare mașină': 'other',
    Consumabile: 'other',
    'Pregătire comandă': 'other',
    Ambalare: 'packaging',
    'Capac borcan': 'cap',
    'Indirecte de producție': 'overhead',
    'Indirecte generale': 'overhead',
    'Profit în formula de bază': 'profit',
  },
  EXCLUDED_FACTORY_COST_LABELS = new Set([
    'Adaos comercial',
    'Transport livrare',
    'Accesorii incluse',
    'Rotunjire',
  ]);
var ALWAYS_COLUMNS = new Set([
  'Salarii',
  'Bonuri de masă',
  'Energie electrică',
  'Amortizare mașină',
  'Indirecte de producție',
  'Indirecte generale',
]);
/** 2.18.0: coloanele comune în care se împarte costul pașilor flexibilelor. */
export var FLEX_STAGE_COLUMNS = [
  ['Salarii', 'salary'],
  ['Bonuri de masă', 'meal'],
  ['Energie electrică', 'energy'],
  // 2.23.0: amortizarea + întreținerea utilajului (aceeași coloană ca la PET și injecție).
  ['Amortizare mașină', 'machine'],
  ['Consumabile', 'extra'],
  ['Pregătire comandă', 'setup'],
];
/** Gramajul cu zecimalele necesare (10 g, 16,3 g, 3,25 g), nu „10,000 g”. */
var formatGrams = (v) => (v == null ? '' : roNumberFormat(0, 3).format(v));
export function computeFactoryCost(e, t, n) {
  // 2.23.0: prețul care nu se poate calcula: componentele calculate fără valoarea lipsă (care se adună), marcate
  // „incomplet”, ca să se poată verifica restul (materie primă, salarii, energie, utilaj).
  let r0 = baseCostPrice(e, t, n),
    rp = r0.ok ? null : baseCostPricePartial(e, t, n),
    partial = rp?.ok && rp.partial?.length ? { error: r0.error, missing: rp.partial } : null,
    r = partial ? rp : r0,
    i = {
      ...e.config,
      ...e.expenseOverrides?.[t.family],
    }.rounding,
    a = Object.fromEntries(COST_GROUPS.map((e) => [e, 0])),
    o = new Set(Object.keys(r.packagingDetails || {})),
    s = Object.entries(r.breakdown || {})
      .filter(([e]) => !EXCLUDED_FACTORY_COST_LABELS.has(e))
      .map(([e, t]) => {
        let n = o.has(e) ? 'packaging' : COST_LABEL_GROUPS[e] || 'other';
        return (
          (a[n] += t),
          {
            label: e,
            value: t,
            group: n,
          }
        );
      }),
    c = r.ok ? r.net : 0;
  // 2.18.0: la flexibile, costul pașilor (extrudare, imprimare, confecționare) apare pe aceleași coloane ca la
  // celelalte familii: salarii, bonuri, energie, cost orar utilaj, consumabile, pregătire (detaliul pe pași rămâne
  // în „Defalcare”). Fiecare pas se împarte proporțional cu valoarea lui din defalcare, deci totalul nu se schimbă.
  if (r.ok && r.flexStages?.length) {
    let labels = flexStageLabelList(r.flexStages),
      byLabel = Object.fromEntries(s.map((d) => [d.label, d])),
      sums = Object.fromEntries(FLEX_STAGE_COLUMNS.map(([l]) => [l, 0]));
    r.flexStages.forEach((st, k) => {
      let d = byLabel[labels[k]];
      if (!d) return;
      let f = st.cost ? d.value / st.cost : 0;
      for (let [l, key] of FLEX_STAGE_COLUMNS) sums[l] += st[key] * f;
      ((a[d.group] -= d.value), (d.drop = true));
    });
    s = s.filter((d) => !d.drop);
    let at = s.findIndex(
      (d) => !['Materie primă', 'Rebuturi material', 'Transport materie primă'].includes(d.label),
    );
    s.splice(
      at < 0 ? s.length : at,
      0,
      ...FLEX_STAGE_COLUMNS.map(([l]) => {
        let g = COST_LABEL_GROUPS[l] || 'other';
        a[g] += sums[l];
        return { label: l, value: sums[l], group: g };
      }),
    );
  }
  let l = r.ok ? roundMoney(c - COST_GROUPS.reduce((e, t) => e + roundMoney(a[t], i), 0), i) : 0;
  return {
    mode: n,
    label: n ? packagingModeLabels[n] : t.flex ? 'Pe kilogram' : 'Ambalare definită',
    price: r0,
    partial,
    // rezultatul folosit la componente (cel incomplet, dacă prețul nu se poate calcula)
    result: r,
    digits: i,
    total: c,
    groups: a,
    details: s,
    rounding: l,
  };
}
export function computeFactoryCostsByPacking(e, t) {
  return (
    (t.model || e.categories[t.family].model) !== 'purchase' && usesPackagingCatalog(e, t)
      ? ['bag', 'tray', 'mini']
      : [void 0]
  ).map((n) => computeFactoryCost(e, t, n));
}
export function getProductVariants(e, t) {
  let n = e.products.find((e) => e.id === t);
  return n ? (hasWeightVariants(n) ? petVariants(e, n) : [n]) : [];
}
export function assignProductMachine(e, t, n) {
  for (let r of getProductVariants(e, t))
    ((r.productionMode = 'fixed'),
      (r.machineId = n),
      (r.machineGroupId = null),
      (r.operators = null),
      (r.energyKw = null),
      (r.reviewed = false));
}
/** 2.22.0 · Utilaj sau familie de utilaje („g:<id>”), pe toate gramajele produsului. */
export function assignProductMachineChoice(e, t, v) {
  if (v && v.startsWith('g:')) {
    for (let r of getProductVariants(e, t))
      ((r.productionMode = 'fixed'),
        (r.machineId = null),
        (r.machineGroupId = v.slice(2)),
        (r.operators = null),
        (r.energyKw = null),
        (r.reviewed = false));
  } else assignProductMachine(e, t, v === 'none' ? null : v);
}
export function setProductHourlyOutput(e, t, n) {
  for (let r of getProductVariants(e, t)) ((r.hourlyOutput = n), (r.reviewed = false));
}
export function NativeCheckbox({ checked: e, onCheckedChange: t, ...n }) {
  return (
    <input
      {...n}
      type="checkbox"
      className="product-native-check"
      checked={e === true}
      aria-checked={e === 'indeterminate' ? 'mixed' : e}
      ref={(t) => {
        t && (t.indeterminate = e === 'indeterminate');
      }}
      onChange={(e) => t(e.target.checked)}
    />
  );
}
export var PACKING_MODE_ICONS = {
    bag: ShoppingBagIcon,
    tray: LayersIcon,
    mini: PackageIcon,
  },
  PRODUCTION_MODEL_LABELS = {
    pet: 'Preformă + suflare',
    hdpe: 'Extrudare-suflare',
    film: 'Ambalaje flexibile',
    injection: 'Injecție',
    purchase: 'Produse cumpărate',
    flex: 'Calcul pe kilogram · traseu de producție',
  };
// Ambalarea pe coloane: husă, tăviță mare, tăviță mică, folie termo.; stretch-ul, paletul și taxele
// împreună într-o coloană (detaliul rămâne în „Defalcare”).
var PACKAGING_REST_WORDS = { Stretch: 'stretch', Palet: 'palet', 'Taxe ambalaje': 'taxe' },
  PACKAGING_REST = new Set(['Stretch', 'Palet', 'Taxe ambalaje']),
  PACKAGING_MODE_COLUMNS = new Set(['Sac / husă', 'Tăviță standard', 'Tăviță mini']),
  costColumn = (d) => (d.group === 'packaging' && PACKAGING_REST.has(d.label) ? PACKAGING_COLUMN : d.label),
  costColumnValue = (cost, col) =>
    cost.details.reduce((sum, d) => (costColumn(d) === col ? sum + d.value : sum), 0);
var SHORT_COST_LABELS = {
  'Rebuturi material': 'Rebuturi',
  'Transport materie primă': 'Transport MP',
  'Bonuri de masă': 'Bonuri',
  'Energie electrică': 'Energie',
  'Pregătire comandă': 'Pregătire',
  'Sac / husă': 'Husă',
  'Tăviță standard': 'Tăviță std.',
  'Tăviță mini': 'Tăviță mini',
  'Folie termocontractibilă': 'Folie termo.',
  'Taxe ambalaje': 'Taxe amb.',
  'Indirecte de producție': 'Indirecte prod.',
  'Indirecte generale': 'Indirecte gen.',
  'Profit în formula de bază': 'Profit bază',
  'Amortizare mașină': 'Amort. mașină',
  'Amortizare matriță': 'Matriță',
  'Schimbare matriță': 'Schimb. matriță',
  'Operații suplimentare': 'Operații supl.',
  'Cutie carton': 'Cutie',
};
// Capul coloanei comune arată doar ce conține: „Stretch, palet, taxe” la flacoane, „Palet, taxe” la capace.
function packagingRestHeader(items) {
  let words = Object.keys(PACKAGING_REST_WORDS)
    .filter((k) =>
      items.some((t) => t.costs.some((c) => c.details.some((d) => d.label === k && d.value !== 0))),
    )
    .map((k) => PACKAGING_REST_WORDS[k])
    .join(', ');
  return words ? words[0].toUpperCase() + words.slice(1) : PACKAGING_COLUMN;
}
/** Închiderile se calculează cu setările din Cheltuieli (implicite până la prima completare). */
function closurePricingState(e) {
  return e.closureSettings ? e : { ...e, closureSettings: createClosureSettings() };
}
var isClosureProduct = (p) => CLOSURE_FAMILIES.includes(p.family);
function closureSubtitle(p) {
  let mm = closureMm(p);
  return [
    CLOSURE_KINDS.find((k) => k.value === closureKind(p))?.label.split(' /')[0],
    standardLabel(closureStandardKey(p)) || 'filet de completat',
    mm != null ? formatNumber(mm, 0) + ' mm' : null,
  ]
    .filter(Boolean)
    .join(' · ');
}
export function FactoryMoney({ value: e, unit: t, digits: n, bare }) {
  return (
    <span className="factory-money">
      <b>{formatNumber(e, n)}</b>
      {!bare && (
        <small>
          {'lei / '}
          {t}
        </small>
      )}
    </span>
  );
}
export function PackingModeLabel({ cost: e }) {
  return (
    <span className="factory-packing">
      {jsx(e.mode ? PACKING_MODE_ICONS[e.mode] : PackageIcon, {
        size: 16,
      })}
      {e.label}
    </span>
  );
}
export function FactoryCostBreakdown({ cost: e, p: t, state, go, onOpen, onCell }) {
  if (!e.price.ok && !e.partial) return <p className="factory-missing">{e.price.error}</p>;
  let pr = e.result || e.price,
    n = e.details.filter((e) => Math.abs(e.value) > 1e-12),
    r = roundMoney(e.total - n.reduce((t, n) => t + roundMoney(n.value, e.digits), 0), e.digits);
  return (
    <>
      <div className="factory-detail-grid">
        {n.map((n) =>
          onCell ? (
            // 2.24.0: și rândurile defalcării se deschid: din ce se compune și unde se modifică.
            <button
              type="button"
              key={n.label}
              className="factory-detail-btn"
              data-breakdown-cell={n.label}
              onClick={() => onCell(costColumn(n), costColumnValue(e, costColumn(n)))}
            >
              <span>{n.label === 'Folie termocontractibilă' ? 'Folie termo.' : n.label}</span>
              <b>
                {formatLei(n.value, e.digits)}
                {' / '}
                {t.unit}
              </b>
            </button>
          ) : (
            <div key={n.label}>
              <span>{n.label === 'Folie termocontractibilă' ? 'Folie termo.' : n.label}</span>
              <b>
                {formatLei(n.value, e.digits)}
                {' / '}
                {t.unit}
              </b>
            </div>
          ),
        )}
        {e.partial && state && (
          <div data-breakdown-partial>
            <span className="factory-partial">Lipsesc: {e.partial.missing.join(', ')}</span>
            <MissingLink state={state} p={t} error={e.partial.error} go={go} onOpen={onOpen} partial />
          </div>
        )}
      </div>
      {pr.flexStages?.length > 0 && (
        <div className="factory-stage-grid" data-flex-stages>
          {flexStageLabelList(pr.flexStages).map((l, k) => {
            let st = pr.flexStages[k];
            return (
              <div key={l}>
                <span>
                  {l}
                  <small>
                    {formatNumber(st.kgHour, st.kgHour % 1 ? 1 : 0)} kg/oră · {formatNumber(st.input, 3)} kg
                    intrat
                  </small>
                </span>
                <b>
                  {formatLei(st.cost, e.digits)}
                  {' / kg'}
                </b>
              </div>
            );
          })}
        </div>
      )}
      {pr.breakdownNote && <p className="factory-note">{pr.breakdownNote}</p>}
      {pr.supplier && (
        <p className="factory-note">
          {'Preforma: furnizorul preferat '}
          <b>{pr.supplier}</b>, cu transportul până la Focșani și rebuturile. Cantitățile de ambalaj și taxele
          sunt incluse mai sus.
        </p>
      )}
    </>
  );
}
export function FactoryPriceSummary({ state: e, p: t, mode: n, onMode: r, go, onOpen }) {
  let i = computeFactoryCostsByPacking(e, t),
    a = i.find((e) => e.mode === n) || i[0],
    [cell, setCell] = React.useState(null);
  return (
    <>
      <h3>Preț de fabrică</h3>
      <p className="factory-live">
        <ActivityIcon size={14} />
        Recalculat pe loc
      </p>
      <div className="factory-summary-options">
        {i.map((e) => (
          <button
            key={e.label}
            className={'factory-summary-option factory-' + (e.mode || 'plain')}
            data-selected={e === a}
            aria-pressed={e === a}
            onClick={() => e.mode && r(e.mode)}
          >
            <PackingModeLabel cost={e} />
            {e.price.ok ? (
              <FactoryMoney value={e.total} digits={e.digits} unit={t.unit} />
            ) : e.partial ? (
              <span className="factory-partial" title={'Preț incomplet: ' + e.partial.error}>
                {'≈ '}
                <FactoryMoney value={e.total} digits={e.digits} unit={t.unit} />
              </span>
            ) : (
              <small>{e.price.error}</small>
            )}
          </button>
        ))}
      </div>
      <h4 className="factory-detail-heading">
        {'Defalcare · '}
        {a.label.toLocaleLowerCase('ro-RO')}
      </h4>
      {(a.partial || !a.price.ok) && (
        <MissingLink
          state={e}
          p={t}
          error={a.partial ? a.partial.error : a.price.error}
          go={go}
          onOpen={onOpen}
          partial={!!a.partial}
        />
      )}
      {a.partial && (
        <p className="factory-note" data-partial-note>
          Prețul nu se poate calcula încă: componentele de mai jos sunt calculate fără{' '}
          {a.partial.missing.join(', ')}. După completare, prețul apare întreg.
        </p>
      )}
      <FactoryCostBreakdown
        cost={a}
        p={t}
        onCell={go ? (col, value) => setCell({ p: t, cost: a, col, value }) : undefined}
      />
      {cell && (
        <CostCellDialog
          state={isClosureProduct(t) ? closurePricingState(e) : e}
          cell={cell}
          go={go}
          onOpen={onOpen}
          onClose={() => setCell(null)}
        />
      )}
      <p className="factory-note">
        Include indirectele și profitul din formula produsului. Fără TVA, adaos comercial și livrare către
        client. Salvează pentru a păstra modificările.
      </p>
    </>
  );
}
/**
 * 2.23.0 · Ce lipsește la preț, cu saltul direct la căsuța de completat (Cheltuieli, familia flexibilă, utilajul…);
 * când lipsa ține de produs, se deschide fișa produsului.
 */
export function MissingLink({ state, p, error, go, onOpen, partial }) {
  let link = errorLink(state, p, error),
    own = !link || (link.page === 'costs' && link.target?.productId === p.id);
  return (
    <button
      type="button"
      className={'factory-missing' + (partial ? ' factory-missing-partial' : '')}
      data-missing-link={own ? 'product' : link.page}
      onClick={() => (own || !go ? onOpen?.() : focusTo(go, link.page, link.target))}
    >
      {partial ? 'Incomplet: ' : ''}
      {error || 'Completează datele produsului.'}
      {!own && link?.label ? <small> → {link.label}</small> : null}
    </button>
  );
}

export function FactoryPriceTables({
  state: e,
  edit: t,
  locked: n,
  rows: r,
  checked: i,
  setChecked: a,
  onSelect: o,
  scope: s,
  onSheet,
  go,
}) {
  let [c, l] = React.useState({}),
    [u, d] = React.useState({}),
    // 2.24.0: cheltuiala deschisă („din ce se compune”, cu legăturile spre căsuțele de modificat)
    [cell, setCell] = React.useState(null),
    // 2.19.0 · Viteză: la deschidere se desenează întâi primele tabele, restul imediat după (pagina apare mai repede).
    [upto, setUpto] = React.useState(1),
    flexFams = e.flexSettings?.families || [],
    flexFamIndex = (id) => (id ? flexFams.findIndex((x) => x.id === id) : -1),
    flexFamName = (id) => flexFams.find((x) => x.id === id)?.name || familyNames.film,
    subList = (fam) => e.subcategories?.[fam] || [],
    subIndex = (g) =>
      g.sub == null ? -1 : g.sub === '' ? 999 : subList(g.family).findIndex((x) => x.id === g.sub),
    subName = (g) =>
      g.sub == null
        ? ''
        : g.sub === ''
          ? 'fără subcategorie'
          : subList(g.family).find((x) => x.id === g.sub)?.name || '',
    f = React.useMemo(
      () =>
        withPricingBatch(e, () => {
          let t = new Map();
          for (let n of r) {
            let r =
                (hasWeightVariants(n) ? petVariants(e, n) : [n]).find(
                  (e) => e.id === c[petGroupKey(n)] && e.active,
                ) || n,
              // 2.18.0: un flexibil cumpărat stă cu produsele cumpărate (prețul vine din achiziție, nu din traseu).
              i =
                isFlexProduct(r) && (r.model || e.categories[r.family].model) !== 'purchase'
                  ? 'flex'
                  : r.model || e.categories[r.family].model,
              // 2.18.0: flexibilele pe familiile lor (Folii, Saci, Pungi…), fiecare cu tabelul ei.
              ff = isFlexProduct(r) ? r.flex.familyId : null,
              // 2.19.0: subcategoriile familiei (dacă are) — câte un tabel pe subcategorie.
              sc = !ff && e.subcategories?.[r.family]?.length ? r.subcategoryId || '' : null,
              a = r.family + ':' + i + (ff ? ':' + ff : '') + (sc !== null ? ':sub:' + sc : ''),
              ps = isClosureProduct(r) ? closurePricingState(e) : e;
            (t.has(a) ||
              t.set(a, {
                family: r.family,
                model: i,
                flexFamily: ff,
                sub: sc,
                items: [],
              }),
              t.get(a).items.push({
                representative: n,
                p: r,
                costs: computeFactoryCostsByPacking(ps, r),
              }));
          }
          return t;
        }),
      [e, r, c],
    );
  // Familii (și familii flexibile) cu produse și fabricate, și cumpărate: titlurile secțiilor le deosebesc.
  let kinds = {};
  for (let g of f.values()) {
    let k = g.family + ':' + (g.flexFamily || '') + ':' + (g.sub ?? '');
    (kinds[k] ??= new Set()).add(g.model === 'purchase');
  }
  let bothKinds = new Set(Object.keys(kinds).filter((k) => kinds[k].size > 1));
  React.useEffect(() => {
    if (upto >= f.size) return;
    let t = setTimeout(() => setUpto((n) => n + 2), 0);
    return () => clearTimeout(t);
  }, [upto, f.size]);
  return (
    <div className="factory-tables">
      <div className="factory-overview-bar">
        <span className="factory-live">
          <ActivityIcon size={14} />
          {'Calcul în timp real · '}
          {r.length}
          {r.length === 1 ? ' produs' : ' produse'}
        </span>
        <span>Fiecare cheltuială separat · fără TVA, adaos comercial și livrare</span>
      </div>
      {!r.length && (
        <div className="panel panel-pad">
          Niciun produs în această selecție. Poți adăuga unul din butonul „Produs”.
        </div>
      )}
      {[...f]
        .sort(
          (e, t) =>
            Object.keys(familyNames).indexOf(e[1].family) - Object.keys(familyNames).indexOf(t[1].family) ||
            flexFamIndex(e[1].flexFamily) - flexFamIndex(t[1].flexFamily) ||
            subIndex(e[1]) - subIndex(t[1]) ||
            (isClosureProduct(e[1]) ? (e[1].model === 'purchase') - (t[1].model === 'purchase') : 0),
        )
        .slice(0, upto)
        .map(([r, c]) => {
          let f = c.model === 'purchase',
            p = c.items.some((e) => e.costs.some((e) => e.mode)),
            m = [
              'Materie primă',
              'Rebuturi material',
              'Transport materie primă',
              'Achiziție produs',
              'Salarii',
              'Bonuri de masă',
              'Energie electrică',
              'Amortizare mașină',
              'Consumabile',
              'Pregătire comandă',
              'Amortizare matriță',
              'Schimbare matriță',
              'Operații suplimentare',
              'Cutie carton',
              'Sac',
              'Sac / husă',
              'Tăviță standard',
              'Tăviță mini',
              'Folie termocontractibilă',
              PACKAGING_COLUMN,
              'Ambalare',
              'Stretch',
              'Palet',
              'Taxe ambalaje',
              'Capac borcan',
              'Indirecte de producție',
              'Indirecte generale',
              'Profit în formula de bază',
            ],
            h = new Set([
              ...c.items.flatMap((e) => e.costs.flatMap((e) => e.details.map(costColumn))),
              // 2.18.0: coloanele de bază rămân și când niciun produs al familiei nu are încă preț.
              'Materie primă',
              ...(f ? [] : [...ALWAYS_COLUMNS]),
            ]),
            extra =
              (!f && ![...h].some((x) => PACK_COLUMNS.has(x)) && h.add('Ambalare'),
              [...h].filter((e) => !m.includes(e))),
            g = [
              ...m.slice(0, m.indexOf('Sac / husă')).filter((e) => h.has(e)),
              ...extra,
              ...m.slice(m.indexOf('Sac / husă')).filter((e) => h.has(e)),
            ].filter(
              (e) =>
                ['Materie primă', 'Achiziție produs'].includes(e) ||
                // 2.18.0: aceleași coloane de bază la toate familiile fabricate (și când valoarea e 0).
                // 2.24.0: toate cheltuielile fabricației apar mereu (cu 0 unde lipsesc), inclusiv amortizarea și ambalarea.
                (!f && (ALWAYS_COLUMNS.has(e) || e === 'Ambalare')) ||
                c.items.some((t) => t.costs.some((t) => costColumnValue(t, e) !== 0)),
            ),
            v = 3 + +!!p + g.length + 2;
          return (
            f || c.model,
            (
              <section key={r} className="panel factory-section" data-family={c.family}>
                <div className="factory-section-heading">
                  <h2>
                    {c.flexFamily ? flexFamName(c.flexFamily) : familyNames[c.family]}
                    {c.sub != null ? ' · ' + subName(c) : ''}
                    {/* 2.18.0: aceeași familie cu produse fabricate și cumpărate: titluri diferite. */}
                    {f
                      ? ' · cumpărate'
                      : bothKinds.has(c.family + ':' + (c.flexFamily || '') + ':' + (c.sub ?? ''))
                        ? ' · fabricate'
                        : ''}{' '}
                    {c.flexFamily && <small className="factory-parent">{familyNames.film} · </small>}
                    <small>
                      {c.items.length}
                      {c.items.length === 1 ? ' produs' : ' produse'}
                    </small>
                  </h2>
                  <span>
                    {PRODUCTION_MODEL_LABELS[c.model]}
                    {' · valori în lei / '}
                    {c.items[0]?.p.unit || 'buc'}
                    {', fără TVA'}
                  </span>
                </div>
                <Table className={'factory-table' + (f ? ' factory-purchase-table' : '')}>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="factory-check">
                        <NativeCheckbox
                          aria-label={'Selectează ' + familyNames[c.family]}
                          checked={c.items.every((e) => i.includes(e.representative.id))}
                          onCheckedChange={(e) => {
                            let t = c.items.map((e) => e.representative.id);
                            a((n) =>
                              e === true ? [...new Set([...n, ...t])] : n.filter((e) => !t.includes(e)),
                            );
                          }}
                        />
                      </TableHead>
                      <TableHead className="factory-product-col">Produs / gramaj</TableHead>
                      <TableHead className="factory-machine-col">Utilaj și producție</TableHead>
                      {p && <TableHead>Ambalare</TableHead>}
                      {g.map((e) => (
                        <TableHead key={e} className="factory-number">
                          {e === 'Materie primă'
                            ? f
                              ? 'Achiziție'
                              : c.model === 'pet'
                                ? 'Preformă'
                                : e
                            : e === PACKAGING_COLUMN
                              ? packagingRestHeader(c.items)
                              : SHORT_COST_LABELS[e] || e}
                        </TableHead>
                      ))}
                      <TableHead className="factory-total-head">Preț fabrică</TableHead>
                      <TableHead className="factory-review-head">Activ</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {c.items.map(({ representative: r, p: c, costs: m }) => {
                      let h = hasWeightVariants(c) ? petVariants(e, c).filter((e) => e.active) : [],
                        y = m.length,
                        b = !!u[r.id],
                        C = getScopedVariants(e, r, 'all'),
                        w;
                      let cl = isClosureProduct(c),
                        fp = isFlexProduct(c) ? flexPublic(e, c) : null;
                      if (!f)
                        try {
                          w = cl ? closureProduction(e, c) : fp ? null : productionRates(e, c);
                        } catch {}
                      let T = c.hourlyOutput ?? w?.hourlyOutput ?? null,
                        // 2.19.0: aceeași lipsă pe toate ambalările se scrie o singură dată (pe primul rând).
                        errs = m.map((x) => (x.price.ok ? null : x.price.error || '')),
                        E = e.machines?.find((e) => e.id === c.machineId),
                        D =
                          c.family === 'film'
                            ? getFlexCategories(e).find((e) => e.id === c.flexCategoryId)?.name
                            : void 0;
                      return (
                        <React.Fragment key={r.id}>
                          {m.map((u, m) => (
                            <TableRow
                              key={u.label}
                              className={
                                'factory-cost-row factory-' +
                                (u.mode || 'plain') +
                                (m === 0 ? ' factory-first' : '')
                              }
                              data-product-id={c.id}
                              data-packaging={u.mode || 'configured'}
                            >
                              {m === 0 && (
                                <>
                                  <TableCell rowSpan={y} className="factory-check">
                                    <NativeCheckbox
                                      aria-label={'Selectează ' + c.name + ' ' + c.neck}
                                      checked={i.includes(r.id)}
                                      onCheckedChange={(e) =>
                                        a((t) =>
                                          e === true
                                            ? [...new Set([...t, r.id])]
                                            : t.filter((e) => e !== r.id),
                                        )
                                      }
                                    />
                                  </TableCell>
                                  <TableCell rowSpan={y} className="factory-product-col">
                                    <button className="row-link" onClick={() => o(c.id)}>
                                      <b>{formatVolumeText(productBaseName(c))}</b>
                                      <span>
                                        {cl
                                          ? closureSubtitle(c)
                                          : fp
                                            ? fp.familyName + (fp.printed ? ' · imprimat' : '')
                                            : formatVolumeText(c.neck) || D || c.materialName}
                                        {c.active ? '' : ' · inactiv'}
                                      </span>
                                    </button>
                                    {h.length > 1 ? (
                                      <NativeSelect
                                        label={'Gramaj afișat pentru ' + c.name + ' ' + c.neck}
                                        value={c.id}
                                        onChange={(e) =>
                                          l((t) => ({
                                            ...t,
                                            [petGroupKey(c)]: e,
                                          }))
                                        }
                                        options={h.map((t) => ({
                                          value: t.id,
                                          label:
                                            formatGrams(getProductGrams(e, t) || 0) +
                                            ' g · ' +
                                            (isUsualProduct(t) ? 'uzual' : 'special'),
                                        }))}
                                      />
                                    ) : fp ? (
                                      <small className="cell-small">
                                        {fp.perKg
                                          ? 'la kilogram' +
                                            (fp.rollKg ? ' · ' + formatNumber(fp.rollKg, 2) + ' kg/rolă' : '')
                                          : fp.netGrams != null
                                            ? formatNumber(fp.netGrams, 3) + ' g/buc'
                                            : fp.rollKg
                                              ? formatNumber(fp.rollKg, 2) + ' kg/rolă'
                                              : fp.error || ''}
                                      </small>
                                    ) : (
                                      getProductGrams(e, c) != null && (
                                        <small className="cell-small">
                                          {formatGrams(getProductGrams(e, c))}
                                          {' g'}
                                          {hasWeightVariants(c) && isUsualProduct(c) ? ' · uzual' : ''}
                                        </small>
                                      )
                                    )}
                                    <div className="factory-row-actions">
                                      <button
                                        aria-expanded={b}
                                        onClick={() =>
                                          d((e) => ({
                                            ...e,
                                            [r.id]: !b,
                                          }))
                                        }
                                      >
                                        {b ? <ChevronUpIcon size={13} /> : <ChevronDownIcon size={13} />}
                                        Defalcare
                                      </button>
                                      <button
                                        aria-label={'Configurează ' + c.name + ' ' + c.neck}
                                        onClick={() => o(c.id)}
                                      >
                                        <Settings2Icon size={13} />
                                        Editează
                                      </button>
                                      {onSheet && (
                                        <button
                                          aria-label={'Fișa de calcul · ' + c.name + ' ' + c.neck}
                                          title="Fișa de calcul: tot lanțul prețului, cu legături spre fiecare valoare"
                                          data-sheet-open={c.id}
                                          onClick={() => onSheet(c.id)}
                                        >
                                          <CalculatorIcon size={13} />
                                          Fișa
                                        </button>
                                      )}
                                    </div>
                                  </TableCell>
                                  {f && (
                                    <TableCell rowSpan={y} className="factory-machine-col">
                                      <PurchaseCell state={e} edit={t} locked={n} p={c} closure={cl} />
                                    </TableCell>
                                  )}
                                  {!f && fp && (
                                    <TableCell rowSpan={y} className="factory-machine-col">
                                      {c.flex?.priceFromId ? (
                                        <PriceFromCell state={e} p={c} go={go} />
                                      ) : (
                                        <FlexRouteEditCell state={e} edit={t} locked={n} p={c} go={go} />
                                      )}
                                    </TableCell>
                                  )}
                                  {!f && cl && (
                                    <TableCell rowSpan={y} className="factory-machine-col">
                                      <ClosureMachineCell
                                        state={e}
                                        edit={t}
                                        locked={n}
                                        p={c}
                                        rates={w}
                                        go={go}
                                      />
                                    </TableCell>
                                  )}
                                  {!f && !cl && !fp && (
                                    <TableCell rowSpan={y} className="factory-machine-col">
                                      <NativeSelect
                                        label={'Utilaj pentru ' + c.name + ' ' + c.neck}
                                        disabled={n}
                                        value={
                                          c.machineGroupId ? 'g:' + c.machineGroupId : c.machineId || 'none'
                                        }
                                        onChange={(e) => t((t) => assignProductMachineChoice(t, c.id, e))}
                                        options={[
                                          {
                                            value: 'none',
                                            label: 'Alege utilajul sau familia',
                                          },
                                          // 2.22.0: familiile de utilaje (media) și utilajele secției.
                                          ...machineChoiceOptions(
                                            e,
                                            (e.machines || [])
                                              .filter(
                                                (e) =>
                                                  (e.active && e.families.includes(c.family)) ||
                                                  e.id === c.machineId,
                                              )
                                              .map((e) => ({
                                                value: e.id,
                                                label: e.name + (e.active ? '' : ' · inactiv'),
                                              })),
                                            (m) => (m.families || []).includes(c.family),
                                            c.machineGroupId ? 'g:' + c.machineGroupId : c.machineId,
                                          ),
                                        ]}
                                      />
                                      <MachineLink
                                        state={e}
                                        go={go}
                                        machineId={c.machineId}
                                        groupId={c.machineGroupId}
                                      />
                                      <UnitNumberInput
                                        label={'Producție bună pentru ' + c.name + ' ' + c.neck}
                                        unit={c.unit + ' / 24 h'}
                                        value={T == null ? null : T * 24}
                                        disabled={n}
                                        onChange={(e) =>
                                          t((t) => setProductHourlyOutput(t, c.id, e == null ? null : e / 24))
                                        }
                                      />
                                      <div className="factory-machine-note">
                                        <span>
                                          {c.hourlyOutput == null
                                            ? 'Productivitate utilaj'
                                            : 'Productivitate proprie'}
                                        </span>
                                        {c.hourlyOutput != null && (
                                          <button
                                            disabled={n || !(E || c.machineGroupId)}
                                            onClick={() => t((e) => setProductHourlyOutput(e, c.id, null))}
                                          >
                                            {c.machineGroupId ? 'Preia media familiei' : 'Preia utilajul'}
                                          </button>
                                        )}
                                      </div>
                                      <small className="factory-machine-specs">
                                        {w?.energyKw == null
                                          ? 'Consum de completat'
                                          : formatNumber(w.energyKw, 2) + ' kW'}
                                        {' · '}
                                        {w?.operators == null
                                          ? 'Operatori de completat'
                                          : formatNumber(w.operators, 2) + ' operatori'}
                                      </small>
                                    </TableCell>
                                  )}
                                </>
                              )}
                              {p && (
                                <TableCell className="factory-pack-col">
                                  <PackingModeLabel cost={u} />
                                </TableCell>
                              )}
                              {u.price.ok || u.partial ? (
                                <>
                                  {(() => {
                                    // 2.24.0: ce lipsește la prețul incomplet se arată pe coloana lui (0, de completat).
                                    let miss = u.partial ? missingColumns(u.partial.missing, g).cols : null;
                                    return g.map((e) => {
                                      let val = costColumnValue(u, e),
                                        lack = miss?.get(e),
                                        lackHere =
                                          lack &&
                                          (val === 0 ||
                                            ![...miss.keys()].some((k) => costColumnValue(u, k) === 0));
                                      return (
                                        <TableCell
                                          key={e}
                                          className={
                                            'factory-number' + (lackHere ? ' factory-cell-missing' : '')
                                          }
                                        >
                                          {PACKAGING_MODE_COLUMNS.has(e) && val === 0 && !lackHere ? (
                                            <span className="factory-na">—</span>
                                          ) : (
                                            <button
                                              type="button"
                                              className="factory-cell-btn"
                                              data-cost-cell={e}
                                              data-missing={lackHere ? '' : undefined}
                                              aria-label={
                                                (SHORT_COST_LABELS[e] || e) +
                                                ' · ' +
                                                c.name +
                                                (lackHere ? ' · de completat' : '') +
                                                ': din ce se compune'
                                              }
                                              title={
                                                lackHere
                                                  ? 'De completat: ' + lack.join(', ')
                                                  : 'Din ce se compune'
                                              }
                                              onClick={() =>
                                                setCell({
                                                  p: c,
                                                  cost: u,
                                                  col: e,
                                                  value: val,
                                                  title: e === 'Materie primă' && f ? 'Achiziție' : e,
                                                })
                                              }
                                            >
                                              <FactoryMoney
                                                value={val}
                                                digits={u.digits}
                                                unit={c.unit}
                                                bare
                                              />
                                              {lackHere && (
                                                <small className="factory-cell-flag">de completat</small>
                                              )}
                                            </button>
                                          )}
                                        </TableCell>
                                      );
                                    });
                                  })()}
                                  <TableCell className="factory-total">
                                    <span
                                      key={u.total}
                                      className={
                                        'factory-total-value' + (u.partial ? ' factory-partial' : '')
                                      }
                                      title={u.partial ? 'Preț incomplet: ' + u.partial.error : undefined}
                                    >
                                      {u.partial ? '≈ ' : ''}
                                      <FactoryMoney value={u.total} digits={u.digits} unit={c.unit} bare />
                                    </span>
                                    {u.partial && (
                                      <button
                                        type="button"
                                        className="factory-partial-chip"
                                        data-partial-chip
                                        title={'Preț incomplet: lipsesc ' + u.partial.missing.join(', ')}
                                        onClick={() =>
                                          setCell({
                                            p: c,
                                            cost: u,
                                            col: '__total',
                                            value: u.total,
                                            title: 'Preț incomplet',
                                          })
                                        }
                                      >
                                        incomplet
                                      </button>
                                    )}
                                    {u.price.breakdownNote && (
                                      <small className="factory-rounding">
                                        Formulă proprie · vezi defalcarea
                                      </small>
                                    )}
                                  </TableCell>
                                </>
                              ) : (
                                <>
                                  <TableCell colSpan={Math.max(1, g.length)}>
                                    {m > 0 && errs[m] === errs[m - 1] ? (
                                      <small className="factory-missing-same">
                                        aceeași completare ca mai sus
                                      </small>
                                    ) : (
                                      <MissingLink
                                        state={e}
                                        p={c}
                                        error={u.price.error}
                                        go={go}
                                        onOpen={() => o(c.id)}
                                      />
                                    )}
                                  </TableCell>
                                  <TableCell className="factory-total">
                                    <span className="factory-na">—</span>
                                  </TableCell>
                                </>
                              )}
                              {m === 0 && (
                                <TableCell rowSpan={y} className="factory-review-cell">
                                  <label className="check-label">
                                    <NativeCheckbox
                                      aria-label={'Produs activ ' + c.name + ' ' + c.neck}
                                      disabled={n}
                                      checked={
                                        C.every((e) => e.active)
                                          ? true
                                          : C.some((e) => e.active)
                                            ? 'indeterminate'
                                            : false
                                      }
                                      onCheckedChange={(e) =>
                                        t((t) => setProductsActive(t, [r.id], e === true))
                                      }
                                    />
                                    <span>Activ</span>
                                  </label>
                                </TableCell>
                              )}
                            </TableRow>
                          ))}
                          {b && (
                            <TableRow className="factory-details-row">
                              <TableCell colSpan={v}>
                                <div className="factory-expanded">
                                  {m.map((x) => (
                                    <section key={x.label} className={'factory-' + (x.mode || 'plain')}>
                                      <h4>
                                        <PackingModeLabel cost={x} />
                                      </h4>
                                      <FactoryCostBreakdown
                                        cost={x}
                                        p={c}
                                        state={e}
                                        go={go}
                                        onOpen={() => o(c.id)}
                                        onCell={(col, value) => setCell({ p: c, cost: x, col, value })}
                                      />
                                    </section>
                                  ))}
                                </div>
                              </TableCell>
                            </TableRow>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </TableBody>
                </Table>
              </section>
            )
          );
        })}
      {cell && (
        <CostCellDialog
          state={cell.p && isClosureProduct(cell.p) ? closurePricingState(e) : e}
          cell={cell}
          go={go}
          onOpen={() => o(cell.p.id)}
          onClose={() => setCell(null)}
        />
      )}
      <p className="factory-note">
        Clic pe o valoare: din ce se compune și unde se modifică. Gramajul ales în tabel servește
        previzualizării; nu modifică variantele uzuale. Utilajul și productivitatea se aplică tuturor
        gramajelor aceluiași volum și filet. Toate produsele active cu preț calculat ajung la agenți după
        activarea ediției.
      </p>
    </div>
  );
}
export var CALCULATION_MODEL_OPTIONS = [
  {
    value: 'pet',
    label: 'Preformă + suflare PET',
  },
  {
    value: 'purchase',
    label: 'Produs cumpărat',
  },
  {
    value: 'injection',
    label: 'Injecție',
  },
  {
    value: 'hdpe',
    label: 'Extrudare-suflare PE',
  },
  {
    value: 'film',
    label: 'Folie / saci',
  },
];

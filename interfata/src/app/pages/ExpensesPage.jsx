import * as React from 'react';
import {
  ArrowRightIcon,
  LayersIcon,
  PackageIcon,
  Settings2Icon,
  TruckIcon,
  UsersIcon,
  ZapIcon,
} from '../icons';
import { Button } from '../components/ui/button-dialog';
import {
  CheckboxField,
  Field,
  SelectField,
  UnitNumberInput,
  familyOptions,
} from '../components/ui/form-controls';
import { PackagingPage } from './PackagingPage';
import { Tabs, TabsList, TabsTrigger } from './preforms/preform-editors';
import { TransportPage } from './TransportPage';
import {
  BottleMaterialsZone,
  ClosureMaterialsZone,
  ClosureOverridesZone,
  ClosurePackagingZone,
  ClosureTransportZone,
  ExpenseZone,
  OperatorCost,
  ZoneDivider,
} from './closure-settings';
import { RecipesPanel } from './flex-recipes';
import { sectionNames } from '../lib/format';
import { CLOSURE_FAMILIES } from '../engine/closures';
import { FlexMaterialsZone, FlexPackagingZone, FlexTransportZone } from './flex-settings';
import { FLEX_FAMILY } from '../engine/flex';
import { flash, useFocus, useSubnav } from '../lib/focus';
import { MaterialIndicesZone, PurchasePendingBanner } from './purchase/purchase-ui';

/**
 * 2.16.0: prețurile vechi pentru injecție (granule HDPE/LDPE + masterbatch) apar doar cât timp un reper fabricat le
 * mai folosește (fără rețetă); reperele noi aleg o rețetă din lista comună.
 */
function closureLegacyMaterials(s) {
  return (
    !!s.closureSettings &&
    ((s.products || []).some(
      (p) =>
        CLOSURE_FAMILIES.includes(p.family) &&
        (p.model || s.categories[p.family]?.model) !== 'purchase' &&
        !p.recipeId &&
        p.materialId,
    ) ||
      (s.purchaseOffers || []).some((o) => o.rule?.materialRef?.startsWith('closure:')) ||
      (s.purchaseRules || []).some((r) => r.materialRef?.startsWith('closure:')))
  );
}

// Ce poate avea valoare proprie la capace, mânere și pompițe, pe fiecare tip de cheltuială.
var closureItems = {
  staff: ['salary', 'meal', 'days', 'hours'],
  energy: ['electricity'],
  general: ['scrapPer1000', 'productionOverhead', 'indirect', 'profit'],
};

export var expenseUnits = {
    salary: 'lei / lună',
    meal: 'lei / zi',
    days: 'zile / lună',
    hours: 'ore / zi',
    electricity: 'lei / kWh',
    bagPriceKg: 'lei / kg',
    bagGrams: 'g / sac',
    trayPrice: 'lei / tăviță',
    trayGrams: 'g',
    stretchPriceKg: 'lei / kg',
    stretchGrams: 'g / palet',
    palletPrice: 'lei / palet',
    palletKg: 'kg',
    packagingTax: 'lei / kg',
    unitsPallet: 'buc / palet',
    truckKm: 'lei / km',
    truckReturn: '×',
    tirKm: 'lei / km',
    tirCapacityFactor: '×',
    pallexRate: 'lei',
    fx: 'lei / €',
    fxUsd: 'lei / $',
    vat: '%',
    scrapPer1000: 'buc / 1.000',
    productionOverhead: '%',
    indirect: '%',
    profit: '%',
    rounding: 'zecimale',
  },
  expenseSections = [
    {
      id: 'staff',
      label: 'Personal',
      icon: UsersIcon,
      hint: 'O singură setare pentru salarii și bonuri. Numărul de operatori se stabilește la fiecare utilaj.',
      items: [
        ['salary', 'Cost lunar / operator', 'lei / lună'],
        ['meal', 'Bon de masă', 'lei / zi'],
        ['days', 'Zile lucrate', 'zile / lună'],
        ['hours', 'Ore lucrate', 'ore / zi'],
      ],
    },
    {
      id: 'energy',
      label: 'Energie',
      icon: ZapIcon,
      hint: 'Tariful se aplică tuturor utilajelor. Consumul fiecărui utilaj se completează la Utilaje.',
      items: [['electricity', 'Energie electrică', 'lei / kWh']],
    },
    {
      id: 'materials',
      label: 'Materii prime & rețete',
      icon: LayersIcon,
      hint: '',
      items: [],
    },
    {
      id: 'packaging',
      label: 'Ambalaje',
      icon: PackageIcon,
      hint: 'Prețuri comune pentru ambalaje. În Produse bifezi ce se folosește și câte bucăți intră în fiecare ambalaj.',
      items: [
        ['bagPriceKg', 'Folie pentru sac / husă', 'lei / kg'],
        ['bagGrams', 'Greutate sac / husă', 'g / ambalaj'],
        ['trayPrice', 'Tăviță de carton', 'lei / tăviță'],
        ['trayGrams', 'Greutate tăviță', 'g'],
        ['stretchPriceKg', 'Stretch', 'lei / kg'],
        ['stretchGrams', 'Stretch consumat', 'g / palet'],
        ['palletPrice', 'Palet', 'lei / palet'],
        ['palletKg', 'Greutate palet', 'kg'],
        ['packagingTax', 'Taxă ambalaje folosită în calcul', 'lei / kg'],
        ['unitsPallet', 'Bucăți / palet, dacă produsul nu are o valoare proprie', 'buc'],
      ],
    },
    // 2.16.1: transportul pe două pagini — cantitățile (ce intră într-o cursă / pe un palet) și costurile (tarifele).
    {
      id: 'loads',
      label: 'Transport · cantități',
      icon: TruckIcon,
      hint: 'Câte bucăți intră într-o cursă și pe un palet, pe secții.',
      items: [],
    },
    {
      id: 'freight',
      label: 'Transport · costuri',
      icon: TruckIcon,
      hint: 'Tarifele pentru livrarea produselor către client. Transportul preformelor până la Focșani se completează la furnizori.',
      items: [],
    },
    {
      id: 'general',
      label: 'Curs & costuri generale',
      icon: Settings2Icon,
      hint: 'Cursurile se folosesc doar la valorile exprimate în euro sau în dolari. Transportul în lei rămâne în lei.',
      items: [
        ['fx', 'Curs euro', 'lei / EUR'],
        ['fxUsd', 'Curs dolar (achiziții în USD)', 'lei / USD'],
        ['vat', 'TVA', '%', true],
        ['scrapPer1000', 'Preforme în plus pentru 1.000 produse bune', 'ex.: 30 → consum 1.030 la 1.000'],
        ['productionOverhead', 'Cheltuieli indirecte de producție', '%', true],
        ['indirect', 'Cheltuieli indirecte generale', '%', true],
        ['profit', 'Profit inclus în baza de calcul', '%', true],
        ['rounding', 'Zecimale pentru prețul fără TVA', '2–6'],
      ],
    },
  ];
export function ExpensesPage({ state: e, edit: t, locked: n, advanced: r, go: i }) {
  let [a, o] = React.useState('staff'),
    [s, c] = React.useState('all'),
    [focus, setFocus] = React.useState(null),
    l = expenseSections.find((e) => e.id === a),
    u = r && s !== 'all' && ['staff', 'energy', 'packaging'].includes(a),
    d = {
      ...e.config,
      ...(u ? e.expenseOverrides?.[s] : {}),
    };
  // Salt din produs / rețetă: tab-ul cerut și materia primă deschisă.
  useFocus('expenses', (t) => {
    o(t.tab || 'materials');
    setFocus({ ...t });
    // 2.19.0 · Din fișa de calcul: valoarea proprie a secției (dacă există) și câmpul exact, evidențiat.
    t.family && r && e.expenseOverrides?.[t.family]?.[t.cost] != null && c(t.family);
    // 2.23.0: ambalarea / paletul unei familii flexibile: rândul familiei, cu cursorul în căsuță.
    t.flexPacking
      ? flash('[data-flex-packing="' + t.flexPacking + '"]', true)
      : t.flexPallet
        ? flash('[data-flex-pallet="' + t.flexPallet + '"]', true)
        : t.cost
          ? flash(
              // 2.24.0: la Ambalaje, tarifele comune (nu valorile proprii ale injecției), dacă nu e o închidere
              t.tab === 'packaging' && !CLOSURE_FAMILIES.includes(t.family)
                ? ['[data-packaging-tariffs] [data-cost="' + t.cost + '"]', '[data-cost="' + t.cost + '"]']
                : '[data-cost="' + t.cost + '"]',
              true,
            )
          : t.zone
            ? flash('.zone-divider-' + t.zone)
            : t.tab === 'freight' && flash('[data-freight-part="rates"]');
  });
  useSubnav('expenses', a);
  return (
    <>
      <div className="section-tabs">
        <Tabs value={a} onValueChange={o}>
          <TabsList>
            {expenseSections.map((e) => (
              <TabsTrigger key={e.id} value={e.id}>
                <e.icon size={16} />
                {e.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
      {a === 'materials' ? (
        <>
          <PurchasePendingBanner state={e} go={i} />
          {/* 2.16.0: o singură listă de materii prime și rețete pentru flexibile, PE/PP și injecție. */}
          <ZoneDivider kind="common" />
          <FlexMaterialsZone state={e} edit={t} locked={n} go={i} focus={focus} />
          <ExpenseZone
            kind="common"
            title="Rețete de materii prime"
            hint="Amestecuri procentuale din materiile prime de mai sus (totalul 100%). Denumirea rețetei apare în ofertă. Alegi la fiecare rețetă secțiile în care se folosește (gol = toate); produsele PE/PP și reperele din Injecție aleg rețeta în fișa lor, iar familia PE/PP poate avea o rețetă implicită."
          >
            <RecipesPanel state={e} edit={t} locked={n} go={i} focus={focus} />
          </ExpenseZone>
          <ZoneDivider kind="bottles" label={sectionNames.pet} />
          <BottleMaterialsZone state={e} go={i} />
          {closureLegacyMaterials(e) && (
            <>
              <ZoneDivider kind="closures" />
              <ClosureMaterialsZone state={e} edit={t} locked={n} go={i} focus={focus} />
            </>
          )}
          <ZoneDivider kind="purchase" />
          <MaterialIndicesZone state={e} edit={t} locked={n} go={i} focus={focus} />
        </>
      ) : a === 'packaging' ? (
        <>
          <ZoneDivider kind="bottles" />
          <PackagingPage state={e} edit={t} locked={n} advanced={r} go={i} />
          <ZoneDivider kind="closures" />
          <ClosurePackagingZone state={e} edit={t} locked={n} />
          <ZoneDivider kind="flexible" />
          <FlexPackagingZone state={e} edit={t} locked={n} />
          {/* 2.16.1: tarifele comune, abia la finalul paginii (le folosesc toate secțiile). */}
          <ZoneDivider kind="common" label="Tarife comune · toate secțiile" />
          <PackagingPage state={e} edit={t} locked={n} advanced={r} go={i} part="tariffs" />
        </>
      ) : a === 'loads' ? (
        <>
          <ZoneDivider kind="bottles" />
          <TransportPage state={e} edit={t} locked={n} part="loads" />
          <ZoneDivider kind="closures" />
          <ClosureTransportZone state={e} edit={t} locked={n} />
          <ZoneDivider kind="flexible" />
          <FlexTransportZone state={e} edit={t} locked={n} part="loads" />
        </>
      ) : a === 'freight' ? (
        <>
          <ZoneDivider kind="common" label="Tarife comune · toate secțiile" />
          <TransportPage state={e} edit={t} locked={n} part="rates" />
          <ZoneDivider kind="flexible" />
          <FlexTransportZone state={e} edit={t} locked={n} part="rates" />
        </>
      ) : (
        <>
          <ZoneDivider kind="bottles" />
          <section className="panel expense-panel" data-expense={a}>
            <div className="panel-title">
              <div>
                <h2>{l.label}</h2>
                <p className="muted">{l.hint}</p>
              </div>
              {['staff', 'energy'].includes(a) && (
                <Button variant="outline" onClick={() => i?.('machines')}>
                  Vezi utilajele
                  <ArrowRightIcon size={16} />
                </Button>
              )}
            </div>
            <div className="panel-pad">
              {r && ['staff', 'energy', 'packaging'].includes(a) && (
                <div className="scope-picker">
                  <Field label="Aplicare">
                    <SelectField
                      value={s}
                      onChange={c}
                      options={[
                        {
                          value: 'all',
                          label: 'Cheltuieli comune · toate secțiile',
                        },
                        ...familyOptions,
                      ]}
                    />
                  </Field>
                  <p className="muted">Valorile proprii secției înlocuiesc doar cheltuielile bifate.</p>
                </div>
              )}
              <div className="expense-grid">
                {l.items.map(([r, i, a, o]) => {
                  let c = u && e.expenseOverrides?.[s]?.[r] != null;
                  return (
                    <div key={r} className="expense-card" data-cost={r}>
                      <Field label={i} hint={r === 'scrapPer1000' ? a : void 0}>
                        <UnitNumberInput
                          unit={expenseUnits[r]}
                          label={i}
                          disabled={n || (u && !c)}
                          value={d[r]}
                          percent={o}
                          onChange={(e) =>
                            t((t) => {
                              u
                                ? ((t.expenseOverrides ??= {}),
                                  (t.expenseOverrides[s] ??= {}),
                                  (t.expenseOverrides[s][r] = e))
                                : (t.config[r] = e);
                            })
                          }
                        />
                      </Field>
                      {u && (
                        <CheckboxField
                          disabled={n}
                          checked={!!c}
                          onChange={(e) =>
                            t((t) => {
                              ((t.expenseOverrides ??= {}),
                                (t.expenseOverrides[s] ??= {}),
                                e
                                  ? (t.expenseOverrides[s][r] = t.config[r])
                                  : delete t.expenseOverrides[s][r]);
                            })
                          }
                        >
                          Valoare proprie acestei secții
                        </CheckboxField>
                      )}
                    </div>
                  );
                })}
              </div>
              {a === 'staff' && (
                <OperatorCost
                  v={d}
                  inherited={
                    u
                      ? ['salary', 'meal', 'days', 'hours'].filter(
                          (k) => e.expenseOverrides?.[s]?.[k] == null,
                        )
                      : []
                  }
                  note="Suma lunară trebuie să reprezinte costul pe care dorești să îl incluzi pentru firmă."
                />
              )}
              {a === 'general' && (
                <div className="subtle-note">
                  {'Adaosurile pentru reprezentant, distribuitor și producători se stabilesc în '}
                  <button className="text-link" onClick={() => i?.('policies')}>
                    Politici comerciale
                  </button>
                  .
                </div>
              )}
            </div>
          </section>
          <ZoneDivider kind="closures" />
          <ClosureOverridesZone
            state={e}
            edit={t}
            locked={n}
            units={expenseUnits}
            items={l.items
              .filter(([k]) => closureItems[a]?.includes(k))
              .map(([k, label, unit, pct]) =>
                k === 'scrapPer1000'
                  ? [k, 'Material în plus pentru 1.000 produse bune', unit, pct]
                  : [k, label, unit, pct],
              )}
            title={l.label + ' pentru capace, mânere și pompițe'}
            hint={
              a === 'general'
                ? 'Implicit aceleași valori ca la flacoane. Cursul, TVA-ul și zecimalele sunt comune.'
                : 'Implicit aceleași valori ca la flacoane. Bifează doar ce diferă la capace.'
            }
          />
          <ZoneDivider kind="flexible" />
          <ClosureOverridesZone
            state={e}
            edit={t}
            locked={n}
            units={expenseUnits}
            families={[FLEX_FAMILY]}
            kind="flexible"
            suffix="flexibile"
            items={l.items.filter(([k]) => closureItems[a]?.includes(k) && k !== 'scrapPer1000')}
            title={l.label + ' pentru ambalaje flexibile'}
            hint={
              a === 'general'
                ? 'Implicit aceleași valori ca la flacoane. Rebuturile flexibilelor se dau pe fiecare pas al traseului.'
                : 'Implicit aceleași valori ca la flacoane. Bifează doar ce diferă la ambalaje flexibile.'
            }
          />
        </>
      )}
    </>
  );
}

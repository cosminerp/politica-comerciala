import * as React from 'react';
import { PlusIcon, RefreshCwIcon, Trash2Icon } from '../icons';
import { Button } from '../components/ui/button-dialog';
import { familyNames, formatNumber } from '../lib/format';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/alert-checkbox-table';
import { formatVolume } from '../engine/formula';
import {
  buildPackagingCatalogRow,
  catalogPackagedFamilies,
  packagingModeLabels,
  packagingModeSizes,
  withDerivedPackagingPrices,
} from '../engine/packaging-catalog';
import { migrateState, packingCost, seedPackagingCatalog } from '../engine/pricing';
import { Field, SelectField, UnitNumberInput } from '../components/ui/form-controls';
import { focusTo } from '../lib/focus';
import { CalcValue } from '../components/CalcValue';
import { LINK, nf } from '../lib/calc-explain';

// 2.24.0 · Costul de ambalare pe bucată (sac, tăviță, mini): fiecare componentă cu tariful din care vine.
var PART_COSTS = {
  'Sac / husă': [['bagPriceKg', 'Plastic sac / husă']],
  'Tăviță standard': [['trayPrice', 'Carton standard']],
  'Tăviță mini': [['miniTrayPrice', 'Carton mini']],
  'Folie termocontractibilă': [['shrinkPriceKg', 'Folie termo']],
  'Husă tăviță standard': [['bagPriceKg', 'Plastic sac / husă']],
  Stretch: [
    ['stretchPriceKg', 'Preț stretch'],
    ['stretchGrams', 'Consum stretch'],
  ],
  Palet: [['palletPrice', 'Preț palet']],
  'Taxe ambalaje': [['packagingTax', 'Taxa de ambalaj']],
};
function explainPacking(state, row, mode, config, label, sel) {
  let r = null,
    error = '';
  try {
    r = packingCost(
      state,
      { family: row.family, volumeMl: row.volumeMl, unit: 'buc', unitsPerPallet: null, truckUnits: null },
      config,
      mode,
    );
  } catch (e) {
    error = e.message;
  }
  let here = LINK.here('Bucăți, gramaje, paletizare (rândul volumului)', sel);
  return {
    title: 'Cost ambalare · ' + label + ' · ' + formatVolume(row.volumeMl),
    subtitle: familyNames[row.family] + ' · lei pe bucată',
    value: r ? nf(r.total, 4) + ' lei / buc' : null,
    formula:
      mode === 'bag'
        ? 'Sac = greutate × preț / kg ÷ bucăți în sac; taxa = kg de ambalaj pe bucată × taxa / kg'
        : 'Tăvița ÷ bucăți pe tăviță; stretch și palet ÷ bucăți pe palet; taxa = kg de ambalaj pe bucată × taxa / kg',
    rows: r
      ? [
          ...Object.entries(r.parts).map(([k, v]) => ({
            label: k,
            value: nf(v, 5) + ' lei',
            links: [
              ...(PART_COSTS[k] || []).map(([c, l]) => LINK.packaging(c, l)),
              k !== 'Taxe ambalaje' && here,
            ],
          })),
          {
            label: 'Bucăți în ' + (mode === 'bag' ? 'sac' : 'tăviță'),
            value: nf(r.spec?.units, 0),
            links: [here],
          },
          mode !== 'bag' && { label: 'Bucăți pe palet', value: nf(r.spec?.unitsPerPallet, 0), links: [here] },
        ]
      : [],
    missing: error
      ? [
          {
            label: error,
            link: /taxa/.test(error)
              ? LINK.packaging('packagingTax', 'Taxa de ambalaj')
              : /prețul (stretch|paletului|tăviței|foliei|pe kilogram)/.test(error)
                ? LINK.packaging(
                    /stretch/.test(error)
                      ? 'stretchPriceKg'
                      : /paletului/.test(error)
                        ? 'palletPrice'
                        : /mini/.test(error)
                          ? 'miniTrayPrice'
                          : /tăviței/.test(error)
                            ? 'trayPrice'
                            : /foliei/.test(error)
                              ? 'shrinkPriceKg'
                              : 'bagPriceKg',
                  )
                : here,
          },
        ]
      : [],
  };
}

export function PackagingPage({ state: e, edit: t, locked: n, advanced: r, go: i, part = 'catalog' }) {
  let [a, o] = React.useState('pet'),
    [s, c] = React.useState(null),
    [l, u] = React.useState('ml'),
    [d, f] = React.useState('all');
  if (!e.packagingCatalog)
    return (
      <section className="panel panel-pad">
        <h2>Ambalare</h2>
        <p>Configurează ambalarea într-o revizie nouă.</p>
        {!n && (
          <Button onClick={() => t((e) => Object.assign(e, migrateState(e)))}>Activează ambalarea</Button>
        )}
      </section>
    );
  let p = e.packagingCatalog.rows.filter((e) => e.family === a).sort((e, t) => e.volumeMl - t.volumeMl),
    m = r && d !== 'all',
    h = withDerivedPackagingPrices(e, {
      ...e.config,
      ...(m ? e.expenseOverrides?.[d] : {}),
    }),
    g = {
      ...e.config,
      ...e.expenseOverrides?.[a],
    },
    v = s == null ? null : s * (l === 'L' ? 1e3 : 1),
    y = (e, n) =>
      t((t) => {
        if (e === 'shrinkGrams' && t.petCatalogVersion === 1) {
          t.config.shrinkGrams = n;
          return;
        }
        m
          ? ((t.expenseOverrides ??= {}), (t.expenseOverrides[d] ??= {}), (t.expenseOverrides[d][e] = n))
          : (t.config[e] = n);
      }),
    b = (r, i, a) => (
      <Field key={r} label={i} data-cost={r}>
        <UnitNumberInput label={i} unit={a} disabled={n} value={h[r]} onChange={(e) => y(r, e)} />
        {m && e.expenseOverrides?.[d]?.[r] != null && (
          <button
            disabled={n}
            className="text-link"
            onClick={() =>
              t((e) => {
                delete e.expenseOverrides[d][r];
              })
            }
          >
            Folosește tariful comun
          </button>
        )}
      </Field>
    ),
    x = (e, n, r, i) =>
      t((t) => {
        let a = t.packagingCatalog.rows.find((t) => t.family === e.family && t.volumeMl === e.volumeMl);
        if (n === 'shrinkGrams' && t.petCatalogVersion === 1) {
          t.config.shrinkGrams = r;
          for (let e of t.packagingCatalog.rows) e.shrinkGrams = r;
        } else n === 'palletUnits' ? ((a.palletUnits ??= {}), (a.palletUnits[i] = r)) : (a[n] = r);
        ((a.origins ??= {}),
          (a.origins[n] = {
            kind: 'manual',
            note: 'Valoare introdusă manual.',
          }),
          n === 'tray' &&
            r &&
            a.origins.mini?.kind !== 'manual' &&
            ((a.mini = Math.max(1, Math.floor(r / 3))),
            (a.palletUnits ??= {}),
            a.palletUnits.tray &&
              (a.palletUnits.mini = Math.max(1, Math.floor(a.palletUnits.tray / r)) * 3 * a.mini)));
        for (let e of t.products) e.family === a.family && e.volumeMl === a.volumeMl && (e.reviewed = false);
      }),
    S = (t, n) => {
      try {
        return formatNumber(
          packingCost(
            e,
            {
              family: t.family,
              volumeMl: t.volumeMl,
              unit: 'buc',
              unitsPerPallet: null,
              truckUnits: null,
            },
            g,
            n,
          ).total,
          4,
        );
      } catch {
        return null;
      }
    },
    C = (e) =>
      e === 'bag'
        ? [['bagGrams', 'Gramaj sac / husă']]
        : e === 'tray'
          ? [['trayGrams', 'Carton']]
          : [
              ['miniTrayGrams', 'Carton'],
              ['shrinkGrams', 'Folie termo'],
            ];
  // 2.16.1: tarifele comune (sac, tăvițe, stretch, palet, taxa pe ambalaj) stau la finalul paginii Ambalaje,
  // după toate secțiile, pentru că le folosesc toate (PET, PE/PP, injecție, flexibile).
  if (part === 'tariffs')
    return (
      <section className="panel packaging-tariffs" data-packaging-tariffs>
        <div className="panel-title">
          <div>
            <h2>Tarife și costuri comune de ambalare</h2>
            <p className="muted">
              Prețurile materialelor de ambalare, stretch-ul, paletul și taxa pe ambalaj. Le folosesc toate
              secțiile: cantitățile (bucăți pe sac / tăviță / cutie) sunt mai sus, pe secții.
            </p>
          </div>
        </div>
        <div className="panel-pad">
          {r && (
            <Field label="Aplicare tarife">
              <SelectField
                label="Costuri de ambalare pe secție"
                value={d}
                onChange={f}
                options={[
                  {
                    value: 'all',
                    label: 'Toate secțiile',
                  },
                  ...catalogPackagedFamilies.map((e) => ({
                    value: e,
                    label: familyNames[e],
                  })),
                ]}
              />
            </Field>
          )}
          <div className="packaging-cost-grid">
            <article className="packing-cost-bag">
              <h3>Sac / husă</h3>
              {b('bagPriceKg', 'Plastic sac / husă', 'lei / kg')}
            </article>
            <article className="packing-cost-tray">
              <h3>Tăviță standard · 800 × 1.200mm</h3>
              {b('trayPrice', 'Carton standard', 'lei / tăviță')}
            </article>
            <article className="packing-cost-mini">
              <h3>Tăviță mini · 400 × 800mm</h3>
              {b('miniTrayPrice', 'Carton mini', 'lei / tăviță')}
              {b('shrinkPriceKg', 'Folie termo', 'lei / kg')}
              {e.packagingCatalog.referenceVersion === 1 && (
                <>
                  <small>
                    Tarife proprii sau preluare automată din cartonul standard și plasticul pentru husă.
                  </small>
                  <button
                    className="text-link"
                    disabled={n}
                    onClick={() => {
                      (y('miniTrayPrice', null), y('shrinkPriceKg', null));
                    }}
                  >
                    Preia automat tarifele
                  </button>
                </>
              )}
            </article>
          </div>
          <div className="packaging-shared trays-only">
            <h3>Stretch și palet · tăvițe PET și ambalaje flexibile</h3>
            <div className="expense-grid">
              {b('stretchPriceKg', 'Stretch', 'lei / kg')}
              {b('stretchGrams', 'Consum stretch', 'g / palet')}
              {b('palletPrice', 'Preț palet', 'lei / palet')}
              {b('palletKg', 'Greutate palet', 'kg / palet')}
            </div>
          </div>
          <div className="packaging-tax">
            <h3>Taxa de ambalaj · toate variantele</h3>
            {b('packagingTax', 'Taxă ambalaje', 'lei / kg')}
          </div>
          {r && (
            <details className="compact-details">
              <summary>Valori de rezervă pentru volume fără gramaje proprii</summary>
              <div className="expense-grid">
                {b('bagGrams', 'Sac / husă', 'g')}
                {b('trayGrams', 'Carton standard', 'g')}
                {b('miniTrayGrams', 'Carton mini', 'g')}
                {b('shrinkGrams', 'Folie termo', 'g')}
                {b('unitsPallet', 'Capacitate palet', 'buc / palet')}
              </div>
            </details>
          )}
        </div>
      </section>
    );
  return (
    <>
      <section className="panel packaging-compact">
        <div className="panel-title">
          <h2>Ambalare după volum</h2>
          <SelectField
            label="Familia ambalării"
            value={a}
            onChange={(e) => o(e)}
            options={catalogPackagedFamilies.map((e) => ({
              value: e,
              label: familyNames[e],
            }))}
          />
        </div>
        <div className="packing-toolbar">
          <span>
            {e.petCatalogVersion === 1 && (
              <>
                {'Folie termo: '}
                {e.config.shrinkGrams}
                {' g pentru fiecare tăviță mini. '}
              </>
            )}
            Husă → Tăviță standard → Tăviță mini · cantități și costuri editabile
          </span>
        </div>
        <div className="compact-table-scroll">
          <Table className="packaging-unified-table">
            <TableHeader>
              <TableRow>
                <TableHead>Volum</TableHead>
                <TableHead>Ambalare · bucăți, gramaj și cost</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {p.map((i) => (
                <TableRow key={i.volumeMl}>
                  <TableCell>
                    <div className="volume-cell">
                      <b>{formatVolume(i.volumeMl)}</b>
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={n}
                        aria-label={'Șterge volumul ' + formatVolume(i.volumeMl)}
                        onClick={() =>
                          t((e) => {
                            e.packagingCatalog.rows = e.packagingCatalog.rows.filter(
                              (e) => e.family !== i.family || e.volumeMl !== i.volumeMl,
                            );
                            for (let t of e.products)
                              t.family === i.family && t.volumeMl === i.volumeMl && (t.reviewed = false);
                          })
                        }
                      >
                        <Trash2Icon size={13} />
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell>
                    {/* 2.19.0: pe ecranele late cele trei ambalări stau una lângă alta (pagina de 3 ori mai scurtă). */}
                    <div className="packing-variants">
                      {['bag', 'tray', 'mini'].map((a) => {
                        let o = S(i, a),
                          s = a === 'bag' ? 'sac' : 'tăviță';
                        return (
                          <div
                            key={a}
                            className={'packing-variant packing-variant-' + a}
                            data-packing-variant={i.family + '-' + i.volumeMl + '-' + a}
                          >
                            <img
                              className="packing-illustration"
                              src={'packaging/' + a + '.png'}
                              alt=""
                              width={60}
                              height={60}
                              loading="lazy"
                              decoding="async"
                            />
                            <div className="packing-variant-title">
                              <b>{packagingModeLabels[a]}</b>
                              <small>
                                {a === 'bag'
                                  ? 'Fără stretch și palet'
                                  : packagingModeSizes[a] +
                                    (a === 'tray' ? ' · fără husă' : ' · folie termo')}
                              </small>
                            </div>
                            <div className="packing-line">
                              <div className="packing-fields">
                                <label>
                                  <span>Bucăți</span>
                                  <UnitNumberInput
                                    label={
                                      'Bucăți / ' + packagingModeLabels[a] + ' · ' + formatVolume(i.volumeMl)
                                    }
                                    unit={'buc / ' + s}
                                    disabled={n}
                                    value={i[a]}
                                    onChange={(e) => x(i, a, e, a)}
                                  />
                                </label>
                                <div className="packing-weight-fields">
                                  {C(a).map(([t, r]) => (
                                    <label key={t}>
                                      <span>
                                        {t === 'shrinkGrams' && e.petCatalogVersion === 1
                                          ? 'Folie termo · consum comun'
                                          : r}
                                      </span>
                                      <UnitNumberInput
                                        label={
                                          r +
                                          ' / ' +
                                          packagingModeLabels[a] +
                                          ' · ' +
                                          formatVolume(i.volumeMl)
                                        }
                                        unit={'g / ' + s}
                                        disabled={n}
                                        value={
                                          t === 'shrinkGrams' && e.petCatalogVersion === 1
                                            ? e.config.shrinkGrams
                                            : (i[t] ?? g[t])
                                        }
                                        onChange={(e) => x(i, t, e, a)}
                                      />
                                    </label>
                                  ))}
                                </div>
                                {r && a !== 'bag' && (
                                  <label>
                                    <span>Paletizare</span>
                                    <UnitNumberInput
                                      label={
                                        'Paletizare ' +
                                        packagingModeLabels[a] +
                                        ' · ' +
                                        formatVolume(i.volumeMl)
                                      }
                                      unit="buc / palet"
                                      disabled={n}
                                      value={i.palletUnits?.[a] ?? g.unitsPallet}
                                      onChange={(e) => x(i, 'palletUnits', e, a)}
                                    />
                                  </label>
                                )}
                              </div>
                              <div className="packing-unit-cost">
                                <span>Cost ambalare</span>
                                <CalcValue
                                  id={'packing-' + a}
                                  className={o ? '' : 'calc-missing'}
                                  explain={() =>
                                    explainPacking(
                                      e,
                                      i,
                                      a,
                                      g,
                                      packagingModeLabels[a],
                                      '[data-packing-variant="' +
                                        i.family +
                                        '-' +
                                        i.volumeMl +
                                        '-' +
                                        a +
                                        '"] .packing-fields',
                                    )
                                  }
                                >
                                  <strong>
                                    {o ?? '—'} <small>lei/buc</small>
                                  </strong>
                                </CalcValue>
                                {!o && <small>Completează tarifele</small>}
                              </div>
                            </div>
                            {a === 'mini' && i.tray && i.mini !== Math.max(1, Math.floor(i.tray / 3)) ? (
                              <div className="packing-ratio">
                                <span>
                                  {'Raport propriu: '}
                                  {i.tray}
                                  {' standard / '}
                                  {i.mini}
                                  {' mini.'}
                                </span>
                                <button
                                  className="text-link"
                                  disabled={n}
                                  onClick={() =>
                                    t((e) => {
                                      let t = e.packagingCatalog.rows.find(
                                        (e) => e.family === i.family && e.volumeMl === i.volumeMl,
                                      );
                                      ((t.mini = Math.max(1, Math.floor(t.tray / 3))),
                                        (t.origins ??= {}),
                                        (t.origins.mini = {
                                          kind: 'estimate',
                                          note: 'Raport standard / mini: 3:1.',
                                        }),
                                        t.palletUnits?.tray &&
                                          (t.palletUnits.mini =
                                            Math.max(1, Math.floor(t.palletUnits.tray / t.tray)) *
                                            3 *
                                            t.mini));
                                      for (let n of e.products)
                                        n.family === t.family &&
                                          n.volumeMl === t.volumeMl &&
                                          (n.reviewed = false);
                                    })
                                  }
                                >
                                  Aplică raportul 3:1
                                </button>
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <div className="packaging-add panel-pad">
          <Field label="Volum nou">
            <UnitNumberInput label="Volum nou" unit={l} disabled={n} value={s} onChange={c} />
          </Field>
          <SelectField
            label="Unitatea volumului nou"
            value={l}
            onChange={u}
            options={[
              {
                value: 'ml',
                label: 'ml',
              },
              {
                value: 'L',
                label: 'L',
              },
            ]}
          />
          <Button
            variant="outline"
            disabled={n || !v || v <= 0 || p.some((e) => e.volumeMl === v)}
            onClick={() => {
              (t((t) =>
                t.packagingCatalog.rows.push(
                  e.packagingCatalog?.referenceVersion === 1 && ['pet', 'jars'].includes(a)
                    ? buildPackagingCatalogRow(t, a, v)
                    : {
                        family: a,
                        volumeMl: v,
                        bag: null,
                        tray: null,
                        mini: null,
                      },
                ),
              ),
                c(null));
            }}
          >
            <PlusIcon size={14} />
            Adaugă
          </Button>
          <Button variant="ghost" disabled={n} onClick={() => t(seedPackagingCatalog)}>
            <RefreshCwIcon size={14} />
            Volume din catalog
          </Button>
        </div>
        <p className="compact-help">
          Costul include materialele și taxa de ambalaj. Pentru un material nefolosit introdu 0.
          {i && (
            <>
              {' '}
              <button className="text-link" onClick={() => focusTo(i, 'expenses', { tab: 'loads' })}>
                Câte intră într-o cursă și pe palet: Cheltuieli → Transport · cantități.
              </button>
            </>
          )}
        </p>
      </section>
    </>
  );
}

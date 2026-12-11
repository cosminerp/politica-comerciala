import * as React from 'react';
import { toast } from 'sonner';
import { ArrowRightIcon, MapPinIcon, PlusIcon, Trash2Icon, TruckIcon } from '../icons';
import { Button } from '../components/ui/button-dialog';
import { familyNames, formatLei, formatNumber, segmentNames } from '../lib/format';
import {
  defaultPackagingMode,
  packagingModeOptions,
  usesPackagingCatalog,
} from '../engine/packaging-catalog';
import { computePricePartial, priceProduct, productLabel } from '../engine/pricing';
import { Field, Input, SelectField, UnitNumberInput } from '../components/ui/form-controls';
import { randomId } from './SalesWizard';
import { focusTo, useFocus } from '../lib/focus';
import { PriceSheet } from './products/price-sheet';

export var costChartColors = [
  '#d8312d',
  '#d87e31',
  '#cca647',
  '#657dc2',
  '#8e6cba',
  '#439ab0',
  '#4c927e',
  '#b5758e',
  '#8c8f55',
  '#545d70',
  '#786352',
  '#a6535a',
  '#377797',
  '#777f9d',
  '#a3a5ad',
];
// 2.19.0 · Ultimul produs deschis în fișa de calcul (pentru revenirea din paginile de setare).
var lastPick = { family: 'pet', productId: '' };
export function CostAnalysisPage({
  state: e,
  edit: t,
  locked: n,
  context: r,
  setContext: i,
  onOffer: a,
  onFormula: o,
  go,
}) {
  let [s, c] = React.useState(lastPick.family),
    [l, u] = React.useState(lastPick.productId),
    [d, f] = React.useState(''),
    [p, m] = React.useState(''),
    [h, g] = React.useState(null),
    E = e.products.filter(
      (e) => e.active && e.family === s && e.name.toLowerCase().includes(d.toLowerCase()),
    ),
    D = E.find((e) => e.id === l) || E[0],
    O = D ? priceProduct(e, D, r) : null,
    // 2.23.0: prețul incomplet (fără valorile lipsă), ca să se vadă ce s-a calculat deja
    Op = D && O && !O.ok ? computePricePartial(e, D, r, false) : null,
    Opart = Op?.ok && Op.partial?.length ? Op : null,
    ee = e.localities?.find((e) => e.id === r.locality && e.countyId === r.county),
    te = e.counties.find((e) => e.id === r.county),
    k = Object.entries(O?.breakdown || {}).filter(([, e]) => Math.abs(e) > 1e-12),
    A = O?.net || 0,
    // 2.19.0 · Legăturile fișei de calcul: pagina unde se setează valoarea (formula: asistentul formulei).
    onGo = (l) => {
      // După salt, pagina de setare arată „Înapoi la fișa de calcul” (același produs).
      window.dispatchEvent(
        new CustomEvent('electric-return', {
          detail: { page: 'analysis', target: { productId: D.id }, label: productLabel(D) },
        }),
      );
      // 2.23.0: fără asistentul de formule: formula se deschide în fișa produsului.
      l.formula ? o(l.family, l.productId) : focusTo(go, l.page, l.target);
    };
  // Produsul ales rămâne la revenirea în pagină.
  lastPick.family = s;
  lastPick.productId = D?.id || '';
  // Din Produse („Fișa de calcul”) sau din Verificare: produsul cerut, cu familia lui.
  useFocus('analysis', (t) => {
    let p = t.productId && e.products.find((x) => x.id === t.productId);
    p && (c(p.family), f(''), u(p.id));
    // 2.26.0: din coloana unei categorii (Prețuri & ofertare) fișa se deschide pe categoria ei.
    t.segment && t.segment !== r.segment && i({ ...r, segment: t.segment });
  });
  let N = k.some(([e, t]) => t < -1e-6 && e !== 'Rotunjire'),
    P = k.reduce((e, [, t]) => e + Math.max(0, t), 0);

  function re() {
    if (!p.trim() || h == null) return;
    if (
      e.localities?.find(
        (e) => e.countyId === r.county && e.name.toLocaleLowerCase('ro') === p.trim().toLocaleLowerCase('ro'),
      )
    ) {
      toast.error('Localitatea există deja. Modifică distanța din lista de mai jos.');
      return;
    }
    let n = randomId();
    (t((e) => {
      ((e.localities ??= []),
        e.localities.push({
          id: n,
          countyId: r.county,
          name: p.trim(),
          distance: h,
        }));
    }),
      i({
        ...r,
        locality: n,
      }),
      m(''),
      g(null));
  }
  return (
    <>
      <section className="panel panel-pad analysis-filters">
        <div className="form-grid">
          <Field label="Familie">
            <SelectField
              label="Familie analizată"
              value={s}
              onChange={(e) => {
                (c(e), f(''), u(''));
              }}
              options={Object.entries(familyNames).map(([e, t]) => ({
                value: e,
                label: t,
              }))}
            />
          </Field>
          <Field label="Caută produs">
            <Input placeholder="Denumire / volum" value={d} onChange={(e) => f(e.target.value)} />
          </Field>
          <div className="span-2">
            <Field label="Produs">
              <SelectField
                label="Produs analizat"
                value={D?.id || 'none'}
                onChange={u}
                options={
                  E.length
                    ? E.map((e) => ({
                        value: e.id,
                        label: productLabel(e),
                      }))
                    : [
                        {
                          value: 'none',
                          label: 'Niciun produs în selecție',
                        },
                      ]
                }
              />
            </Field>
          </div>
          <Field label="Cantitate analizată">
            <UnitNumberInput
              unit={D?.unit || 'UM'}
              label="Cantitate analizată"
              value={r.quantity ?? 1e3}
              onChange={(e) =>
                i({
                  ...r,
                  quantity: e ?? 1e3,
                })
              }
            />
          </Field>
          {D && usesPackagingCatalog(e, D) && (
            <Field label="Ambalare">
              <SelectField
                label="Ambalare analizată"
                value={r.packaging ?? defaultPackagingMode(D)}
                onChange={(e) =>
                  i({
                    ...r,
                    packaging: e,
                  })
                }
                options={packagingModeOptions}
              />
            </Field>
          )}
          <Field label="Tipul clientului">
            <SelectField
              label="Client analizat"
              value={r.segment}
              onChange={(e) =>
                i({
                  ...r,
                  segment: e,
                })
              }
              options={Object.entries(segmentNames).map(([e, t]) => ({
                value: e,
                label: t,
              }))}
            />
          </Field>
          <Field label="Județ">
            <SelectField
              label="Județ analizat"
              value={r.county}
              onChange={(e) =>
                i({
                  ...r,
                  county: e,
                  locality: '',
                })
              }
              options={e.counties.map((e) => ({
                value: e.id,
                label: e.name,
              }))}
            />
          </Field>
          <Field label="Localitate">
            <SelectField
              label="Localitate analizată"
              value={r.locality || 'county'}
              onChange={(e) =>
                i({
                  ...r,
                  locality: e === 'county' ? '' : e,
                })
              }
              options={[
                {
                  value: 'county',
                  label: 'Distanța de referință a județului',
                },
                ...(e.localities || [])
                  .filter((e) => e.countyId === r.county)
                  .map((e) => ({
                    value: e.id,
                    label: e.name,
                  })),
              ]}
            />
          </Field>
          <Field label="Varianta de preț">
            <SelectField
              label="Livrare analizată"
              value={r.delivery}
              onChange={(e) =>
                i({
                  ...r,
                  delivery: e,
                })
              }
              options={[
                {
                  value: 'truck',
                  label: 'Camion · transport inclus',
                },
                {
                  value: 'tir',
                  label: 'TIR · transport inclus',
                },
                {
                  value: 'exw',
                  label: 'Ridicare din fabrică',
                },
                {
                  value: 'pallex',
                  label: 'Pallex · transport inclus',
                },
              ]}
            />
          </Field>
        </div>
        <p className="subtle-note">
          <MapPinIcon size={13} />
          {ee?.name || te?.name}
          {' · '}
          {formatNumber(ee?.distance ?? te?.distance ?? 0, 0)}
          {' km de la Focșani. '}
          {!ee && 'Selectează sau adaugă localitatea pentru o distanță proprie.'}
        </p>
      </section>
      <details className="panel locality-manager">
        <summary>
          <MapPinIcon size={16} />
          Localități și distanțe de livrare
        </summary>
        <div className="panel-pad">
          <p className="help-text">
            Distanța este pe un sens, de la Focșani. Tarifele/km și factorul de retur rămân cele din
            Cheltuieli. Localitățile preiau politica comercială a județului și se păstrează în fiecare ediție.
          </p>
          <div className="locality-add">
            <Field label={'Localitate nouă · ' + te?.name}>
              <Input disabled={n} maxLength={250} value={p} onChange={(e) => m(e.target.value)} />
            </Field>
            <Field label="Distanță">
              <UnitNumberInput unit="km" disabled={n} value={h} onChange={g} />
            </Field>
            <Button disabled={n || !p.trim() || h == null || h > 1e4} onClick={re}>
              <PlusIcon />
              Adaugă localitatea
            </Button>
          </div>
          {(e.localities || [])
            .filter((e) => e.countyId === r.county)
            .map((e) => (
              <div key={e.id} className="locality-row">
                <b>{e.name}</b>
                <UnitNumberInput
                  unit="km"
                  label={'Distanța până la ' + e.name}
                  disabled={n}
                  value={e.distance}
                  onChange={(n) => {
                    n != null &&
                      n <= 1e4 &&
                      t((t) => {
                        t.localities.find((t) => t.id === e.id).distance = n;
                      });
                  }}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={n}
                  aria-label={'Șterge localitatea ' + e.name}
                  onClick={() => {
                    (t((t) => {
                      t.localities = t.localities?.filter((t) => t.id !== e.id);
                    }),
                      r.locality === e.id &&
                        i({
                          ...r,
                          locality: '',
                        }));
                  }}
                >
                  <Trash2Icon size={15} />
                </Button>
              </div>
            ))}
        </div>
      </details>
      {D && (
        <>
          <div className="delivery-price-cards">
            {['truck', 'tir'].map((t) => {
              let n = priceProduct(e, D, {
                  ...r,
                  delivery: t,
                }),
                np = n.ok ? null : computePricePartial(e, D, { ...r, delivery: t }, false);
              np = np?.ok && np.partial?.length ? np : null;
              return (
                <button
                  key={t}
                  className={'delivery-price-card ' + (r.delivery === t ? 'active' : '')}
                  onClick={() =>
                    i({
                      ...r,
                      delivery: t,
                    })
                  }
                >
                  <span>
                    <TruckIcon size={18} />
                    {t === 'truck' ? 'Preț la camion' : 'Preț la TIR'}
                  </span>
                  <strong>
                    {n.ok
                      ? formatLei(n.display, r.segment === 'retail' ? 2 : e.config.rounding)
                      : np
                        ? '≈ ' + formatLei(np.display, r.segment === 'retail' ? 2 : e.config.rounding)
                        : 'De completat'}
                  </strong>
                  <small>
                    {np && 'incomplet · '}
                    {r.segment === 'retail' ? 'cu' : 'fără'}
                    {' TVA / '}
                    {D.unit}
                    {' · transport inclus'}
                  </small>
                </button>
              );
            })}
            <div className="delivery-price-card">
              <span>Preț de fabrică</span>
              <strong data-factory-card-partial={Opart ? '' : undefined}>
                {O?.ok ? formatLei(O.base) : Opart ? '≈ ' + formatLei(Opart.base) : 'De completat'}
              </strong>
              <small>
                {Opart
                  ? 'incomplet · fără ' + Opart.partial.join(', ')
                  : 'înainte de adaosul comercial și livrare'}
              </small>
            </div>
          </div>
          {O?.ok ? (
            <div className="cost-analysis-grid">
              <div className="psheet-wrap">
                <div className="psheet-head">
                  <h2>Fișa de calcul</h2>
                  <p className="help-text">
                    {productLabel(D)} · {segmentNames[r.segment]} · fiecare valoare are legătura spre pagina
                    unde se setează.
                  </p>
                </div>
                <PriceSheet
                  state={e}
                  p={D}
                  ctx={r}
                  onGo={onGo}
                  onSegment={(seg) => i({ ...r, segment: seg })}
                />
                <div className="row-actions">
                  <Button onClick={() => a(D.id)}>
                    Pregătește ofertă
                    <ArrowRightIcon />
                  </Button>
                  <Button variant="outline" onClick={() => focusTo(go, 'costs', { productId: D.id })}>
                    Deschide produsul
                  </Button>
                </div>
              </div>
              <div className="cost-side">
                <section className="panel panel-pad cost-shares">
                  <div className="panel-title">
                    <h2>Ponderea în preț</h2>
                    <strong>
                      {formatLei(A)}
                      {' / '}
                      {D.unit}
                    </strong>
                  </div>
                  {!N && P > 0 && (
                    <div className="cost-share-bar" aria-label="Ponderea componentelor în preț">
                      {k.map(
                        ([e, t], n) =>
                          t > 0 && (
                            <div
                              key={e}
                              style={{
                                width: (t / P) * 100 + '%',
                                background: costChartColors[n % costChartColors.length],
                              }}
                              title={`${e}: ${formatLei(t)} · ${formatNumber((t / A) * 100, 2)}%`}
                            />
                          ),
                      )}
                    </div>
                  )}
                  {N && (
                    <p className="info-note">
                      Formula include scăderi. Lista păstrează contribuțiile cu semnul lor.
                    </p>
                  )}
                  {O.breakdownNote && <p className="info-note">{O.breakdownNote}</p>}
                  <ul className="cost-share-list">
                    {k.map(([e, t], n) => (
                      <li key={e}>
                        <span
                          className="cost-dot"
                          style={{
                            background: costChartColors[n % costChartColors.length],
                          }}
                        />
                        <span>{e}</span>
                        <b className="num">{A ? formatNumber((t / A) * 100, 1) + '%' : '—'}</b>
                      </li>
                    ))}
                  </ul>
                  <p className="help-text">
                    Pondere în prețul fără TVA. Adaosul comercial urmează politica aleasă; nu reprezintă
                    profitul net contabil.
                  </p>
                </section>
                {/* 2.23.0: analiza cu AI (legată de asistentul de formule) este ascunsă. */}
              </div>
            </div>
          ) : (
            // 2.23.0: fișa arată singură ce lipsește (cu saltul la căsuța de completat) și ce s-a calculat deja.
            <PriceSheet state={e} p={D} ctx={r} onGo={onGo} />
          )}
        </>
      )}
    </>
  );
}

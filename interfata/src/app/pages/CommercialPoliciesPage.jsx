import * as React from 'react';
import { CheckIcon, PlusIcon, RotateCcwIcon, Trash2Icon } from '../icons';
import { Button } from '../components/ui/button-dialog';
import { segmentNames } from '../lib/format';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/alert-checkbox-table';
import { validateQuantityPolicies } from '../engine/schemas';
import { productLabel } from '../engine/pricing';
import {
  CheckboxField,
  Field,
  Input,
  SelectField,
  UnitNumberInput,
  familyOptions,
} from '../components/ui/form-controls';
import { randomId } from './SalesWizard';
import { useFocus, useSubnav } from '../lib/focus';
import { Tabs, TabsList, TabsTrigger } from './preforms/preform-editors';
import { SegmentTiersPanel } from './segment-tiers';
import { TargetMarkupPanel } from './target-markup';

export function QuantityPoliciesPanel({ state: e, edit: t, locked: n, family: r }) {
  let i = (e.quantityPolicies || []).filter((e) => e.family === r),
    a = validateQuantityPolicies(e),
    o = (e, n, r) =>
      t((t) => {
        let i = t.quantityPolicies.find((t) => t.id === e);
        i[n] = r;
      });
  return (
    <section className="panel quantity-policy-panel">
      <div className="panel-title">
        <div>
          <h2>Adaosuri în funcție de cantitate</h2>
          <p className="muted">
            Cantitatea fiecărui produs din ofertă stabilește adaosul. Utilajul rămâne cel ales de tine.
          </p>
        </div>
        <Button
          disabled={n}
          onClick={() =>
            t((e) => {
              ((e.quantityPolicies ??= []),
                e.quantityPolicies.push({
                  id: randomId(),
                  family: r,
                  unit: r === 'film' ? 'kg' : 'buc',
                  countyId: null,
                  minQuantity: 1,
                  maxQuantity: null,
                  rates: {},
                  active: true,
                }));
            })
          }
        >
          <PlusIcon size={16} />
          Adaugă prag
        </Button>
      </div>
      <Table className="quantity-policy-table">
        <TableHeader>
          <TableRow>
            <TableHead>Aplicare</TableHead>
            <TableHead>De la, inclusiv</TableHead>
            <TableHead>Până la, exclusiv</TableHead>
            {Object.values(segmentNames).map((e) => (
              <TableHead key={e}>{e}</TableHead>
            ))}
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {i.map((i) => (
            <TableRow key={i.id}>
              <TableCell>
                <SelectField
                  label="Județul pragului"
                  disabled={n}
                  value={i.countyId || 'all'}
                  onChange={(e) => o(i.id, 'countyId', e === 'all' ? null : e)}
                  options={[
                    {
                      value: 'all',
                      label: 'Toate județele',
                    },
                    ...e.counties.map((e) => ({
                      value: e.id,
                      label: e.name,
                    })),
                  ]}
                />
                <SelectField
                  label="Unitatea pragului"
                  disabled={n}
                  value={i.unit}
                  onChange={(e) => o(i.id, 'unit', e)}
                  options={(r === 'pet' || r === 'jars' ? ['buc'] : ['buc', 'kg', 'rolă', 'set']).map(
                    (e) => ({
                      value: e,
                      label: e,
                    }),
                  )}
                />
                <CheckboxField disabled={n} checked={i.active} onChange={(e) => o(i.id, 'active', e)}>
                  Activ
                </CheckboxField>
              </TableCell>
              <TableCell>
                <UnitNumberInput
                  label="Cantitate de la"
                  unit={i.unit}
                  disabled={n}
                  value={i.minQuantity}
                  onChange={(e) => o(i.id, 'minQuantity', e ?? 0)}
                />
              </TableCell>
              <TableCell>
                <UnitNumberInput
                  label="Cantitate până la"
                  unit={i.unit}
                  disabled={n}
                  value={i.maxQuantity}
                  placeholder="Fără limită"
                  onChange={(e) => o(i.id, 'maxQuantity', e)}
                />
              </TableCell>
              {Object.entries(segmentNames).map(([e, r]) => (
                <TableCell key={e}>
                  <UnitNumberInput
                    label={'Adaos ' + r}
                    unit="%"
                    disabled={n}
                    value={i.rates[e]}
                    percent={true}
                    placeholder="Preia"
                    onChange={(n) =>
                      t((t) => {
                        let r = t.quantityPolicies.find((e) => e.id === i.id);
                        n == null ? delete r.rates[e] : (r.rates[e] = n);
                      })
                    }
                  />
                </TableCell>
              ))}
              <TableCell>
                <Button
                  size="icon"
                  variant="ghost"
                  disabled={n}
                  aria-label="Șterge pragul"
                  onClick={() =>
                    t((e) => {
                      e.quantityPolicies = e.quantityPolicies?.filter((e) => e.id !== i.id);
                    })
                  }
                >
                  <Trash2Icon size={16} />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {!i.length && (
        <p className="panel-pad muted">
          Fără praguri. Se aplică adaosurile existente pe produs, județ și categorie de client.
        </p>
      )}
      {a.length > 0 && (
        <div className="warning-block">
          {a.map((e, t) => (
            <p key={t}>{e}</p>
          ))}
        </div>
      )}
      <div className="table-foot">
        Un procent completat înlocuiește adaosul comercial pentru cantitatea respectivă. Județul ales are
        prioritate față de „Toate județele”. Gol = preia adaosul existent. 0% = adaos zero. Pentru conversii,
        pragul se aplică în unitatea de bază a produsului.
      </div>
    </section>
  );
}
export var SEGMENT_LABEL_ENTRIES = Object.entries(segmentNames);
export function CommercialPoliciesPage({ state: e, edit: t, locked: n, advanced: r }) {
  let [i, a] = React.useState('pet'),
    [o, s] = React.useState('counties'),
    [c, l] = React.useState(''),
    [u, d] = React.useState([]),
    [f, p] = React.useState({}),
    // 2.19.0: „Adaos pe produs” arată implicit doar produsele active (cele care se ofertează).
    [withInactive, setWithInactive] = React.useState(false),
    m = e.categories[i],
    h = e.counties.filter((e) => e.name.toLocaleLowerCase('ro').includes(c.toLocaleLowerCase('ro'))),
    g = e.products.filter(
      (e) =>
        e.family === i &&
        // 2.27.0: culorile au adaosul produsului de bază (nu se setează separat).
        !e.colorOf &&
        (withInactive || e.active) &&
        e.name.toLocaleLowerCase('ro').includes(c.toLocaleLowerCase('ro')),
    ),
    v = o === 'products',
    y = v
      ? g.map((e) => ({
          ...e,
          name: productLabel(e),
        }))
      : h;
  function b(e) {
    (s(e), l(''), d([]), p({}));
  }
  // 2.15.0: submeniul din meniul principal deschide fila; meniul marchează fila deschisă.
  // 2.19.0: din Verificare se deschide și familia (ex. Județe → Borcane PET).
  useFocus('policies', (t) => (t.tab && b(t.tab), t.family && e.categories[t.family] && a(t.family)));
  useSubnav('policies', o);
  function x() {
    (t((e) => {
      for (let t of u) {
        let n = v ? e.products.find((e) => e.id === t).markup : (e.policyOverrides[`${t}:${i}`] ??= {});
        for (let [r, i] of Object.entries(f))
          i != null && ((n[r] = i), v && (e.products.find((e) => e.id === t).markupOverridesQuantity = true));
      }
    }),
      p({}));
  }
  return (
    <>
      <div className="list-toolbar">
        <Field label="Familia de produse">
          <SelectField
            value={i}
            onChange={(e) => {
              (a(e), d([]), p({}));
            }}
            options={familyOptions}
          />
        </Field>
        <span className="subtle-note">
          Toate valorile sunt adaosuri procentuale. 0% este o valoare explicită.
        </span>
      </div>
      <div className="section-tabs">
        <Tabs value={o} onValueChange={b}>
          <TabsList>
            <TabsTrigger value="category">Categorii de clienți</TabsTrigger>
            <TabsTrigger value="counties">Județe</TabsTrigger>
            <TabsTrigger value="products">Adaos pe produs</TabsTrigger>
            <TabsTrigger value="quantities">Cantități</TabsTrigger>
            <TabsTrigger value="tiers">Încadrare clienți</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      <div className="info-note">
        Reprezentantul cumpără de la ELECTRIC la prețul calculat aici. Adaosul pe care îl aplică ulterior
        clientului său nu intră în prețul nostru.
      </div>
      {/* 2.26.0: adaosul propriu al produselor calculat din prețul dorit (ex. oferta Borcane PET 2026). */}
      {v && <TargetMarkupPanel state={e} edit={t} locked={n} family={i} />}
      {o === 'tiers' ? (
        <SegmentTiersPanel state={e} edit={t} locked={n} family={i} />
      ) : o === 'quantities' ? (
        <QuantityPoliciesPanel state={e} edit={t} locked={n} family={i} />
      ) : (
        <section className="panel policy-panel">
          <div className="panel-title">
            <div>
              <h2>
                {o === 'category'
                  ? 'Adaosurile de bază'
                  : v
                    ? 'Adaosuri proprii produselor'
                    : 'Adaosuri pe județe'}
              </h2>
              <p className="muted">
                {o === 'category'
                  ? 'Alegi baza politicii pentru această familie.'
                  : v
                    ? 'Un câmp gol preia politica familiei și a județului. O valoare completată are prioritate.'
                    : 'Valorile moștenite sunt afișate direct. Completezi doar diferențele necesare pentru această familie.'}
              </p>
            </div>
            {o !== 'category' && (
              <Input
                className="policy-search"
                aria-label="Caută în politici"
                placeholder={v ? 'Caută produs sau volum…' : 'Caută județ…'}
                value={c}
                onChange={(e) => l(e.target.value)}
              />
            )}
            {v && (
              <CheckboxField checked={withInactive} onChange={setWithInactive}>
                Și produsele inactive
              </CheckboxField>
            )}
          </div>
          {o === 'category' ? (
            <>
              <div className="panel-pad">
                <Field label="Adaosurile de bază provin din">
                  <SelectField
                    disabled={n}
                    value={m.rateSource}
                    onChange={(e) =>
                      t((t) => {
                        t.categories[i].rateSource = e;
                      })
                    }
                    options={[
                      {
                        value: 'county',
                        label: 'Politica inițială a fiecărui județ',
                      },
                      {
                        value: 'category',
                        label: 'Valorile comune acestei familii',
                      },
                    ]}
                  />
                </Field>
              </div>
              <Table className="stable-table policy-table category-policy">
                <TableHeader>
                  <TableRow>
                    <TableHead>Familia selectată</TableHead>
                    {SEGMENT_LABEL_ENTRIES.map(([e, t]) => (
                      <TableHead key={e}>{t}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell>
                      <b>Valori comune familiei</b>
                      <small className="cell-small">
                        {m.rateSource === 'county'
                          ? 'Disponibile dacă alegi baza pe familie'
                          : 'Baza activă pentru toate județele'}
                      </small>
                    </TableCell>
                    {SEGMENT_LABEL_ENTRIES.map(([e, r]) => (
                      <TableCell key={e}>
                        <UnitNumberInput
                          unit="%"
                          label={r + ' pe familie'}
                          disabled={n}
                          percent={true}
                          value={m.rates[e]}
                          onChange={(n) =>
                            t((t) => {
                              t.categories[i].rates[e] = n;
                            })
                          }
                        />
                      </TableCell>
                    ))}
                  </TableRow>
                </TableBody>
              </Table>
            </>
          ) : (
            <>
              <div className="bulk-policy">
                <CheckboxField
                  disabled={n}
                  checked={y.length > 0 && y.every((e) => u.includes(e.id))}
                  onChange={(e) => d(e ? y.map((e) => e.id) : [])}
                >
                  Selectează toate rezultatele
                </CheckboxField>
                <span>
                  {u.length}
                  {' selectate'}
                </span>
              </div>
              {u.length > 0 && (
                <div className="bulk-policy-inputs">
                  <p>
                    <b>Aplică aceleași adaosuri selecției</b>
                    {' · Câmpurile goale nu schimbă nimic.'}
                  </p>
                  <div className="bulk-rates">
                    {SEGMENT_LABEL_ENTRIES.map(([e, t]) => (
                      <Field key={e} label={t}>
                        <UnitNumberInput
                          unit="%"
                          disabled={n}
                          percent={true}
                          value={f[e]}
                          onChange={(t) =>
                            p((n) => ({
                              ...n,
                              [e]: t,
                            }))
                          }
                        />
                      </Field>
                    ))}
                  </div>
                  <p className="bulk-preview">
                    {'Se vor înlocui adaosurile completate mai sus pentru '}
                    {u.length} {v ? 'produse' : 'județe'}
                    {' din familia '}
                    {familyOptions.find((e) => e.value === i)?.label}. Schimbările rămân în ciorna curentă
                    până la salvare și activare.
                  </p>
                  <Button size="sm" disabled={n || !Object.values(f).some((e) => e != null)} onClick={x}>
                    <CheckIcon size={16} />
                    {'Aplică celor '}
                    {u.length}
                    {' poziții'}
                  </Button>
                </div>
              )}
              <Table className="stable-table policy-table">
                <TableHeader>
                  <TableRow>
                    <TableHead>{v ? 'Produs' : 'Județ'}</TableHead>
                    {SEGMENT_LABEL_ENTRIES.map(([e, t]) => (
                      <TableHead key={e}>{t}</TableHead>
                    ))}
                    <TableHead>Resetează</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {y.map((r) => {
                    let a = v
                        ? e.products.find((e) => e.id === r.id).markup
                        : e.policyOverrides[`${r.id}:${i}`] || {},
                      o = v
                        ? null
                        : m.rateSource === 'county'
                          ? e.counties.find((e) => e.id === r.id).rates
                          : m.rates;
                    return (
                      <TableRow key={r.id}>
                        <TableCell>
                          <CheckboxField
                            disabled={n}
                            checked={u.includes(r.id)}
                            onChange={(e) => d((t) => (e ? [...t, r.id] : t.filter((e) => e !== r.id)))}
                          >
                            <b>{r.name}</b>
                          </CheckboxField>
                          <small className="cell-small">
                            {Object.values(a).some((e) => e != null)
                              ? v
                                ? e.products.find((e) => e.id === r.id).markupOverridesQuantity
                                  ? 'Prioritate: produs'
                                  : 'Prioritate: praguri cantitative'
                                : 'Cu valori proprii'
                              : v
                                ? 'Preia politica comercială'
                                : 'Valori moștenite'}
                          </small>
                        </TableCell>
                        {SEGMENT_LABEL_ENTRIES.map(([e, s]) => (
                          <TableCell key={e} className={a[e] == null ? '' : 'own-rate'}>
                            <UnitNumberInput
                              unit="%"
                              label={r.name + ' · ' + s}
                              disabled={n}
                              percent={true}
                              placeholder={v ? 'Moștenit' : 'De completat'}
                              value={a[e] ?? o?.[e] ?? null}
                              onChange={(n) =>
                                t((t) => {
                                  let a = v
                                    ? t.products.find((e) => e.id === r.id).markup
                                    : (t.policyOverrides[`${r.id}:${i}`] ??= {});
                                  n == null
                                    ? delete a[e]
                                    : ((a[e] = n),
                                      v &&
                                        (t.products.find((e) => e.id === r.id).markupOverridesQuantity =
                                          true));
                                })
                              }
                            />
                          </TableCell>
                        ))}
                        <TableCell>
                          <Button
                            title="Revino la valorile moștenite"
                            aria-label={'Resetează ' + r.name}
                            disabled={n || !Object.values(a).some((e) => e != null)}
                            size="icon"
                            variant="ghost"
                            onClick={() =>
                              t((e) => {
                                v
                                  ? (e.products.find((e) => e.id === r.id).markup = {})
                                  : delete e.policyOverrides[`${r.id}:${i}`];
                              })
                            }
                          >
                            <RotateCcwIcon size={15} />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              {y.length === 0 && <p className="panel-pad muted">Niciun rezultat pentru căutarea curentă.</p>}
            </>
          )}
          <div className="table-foot">
            Noile procente proprii au prioritate față de pragurile cantitative. Prioritatea valorilor
            existente se păstrează și poate fi schimbată în fișa produsului. Un câmp gol preia politica
            familiei și a județului. Câmpurile marcate cu roșu deschis sunt valori proprii.
          </div>
        </section>
      )}
      {r && (
        <section className="panel panel-pad advanced-box">
          <h3>Mod avansat · aplicarea adaosului</h3>
          <div className="form-grid">
            <Field label="Combinarea profitului cu adaosul comercial">
              <SelectField
                disabled={n}
                value={m.rateMode}
                onChange={(e) =>
                  t((t) => {
                    t.categories[i].rateMode = e;
                  })
                }
                options={[
                  {
                    value: 'add',
                    label: 'Aditiv · modelul inițial',
                  },
                  {
                    value: 'compound',
                    label: 'Succesiv · adaos peste baza cu profit',
                  },
                ]}
              />
            </Field>
            <Field label="Coeficient distribuție">
              <UnitNumberInput
                unit="×"
                disabled={n}
                value={m.distributionFactor}
                onChange={(e) =>
                  t((t) => {
                    t.categories[i].distributionFactor = e ?? 0;
                  })
                }
              />
            </Field>
          </div>
        </section>
      )}
    </>
  );
}

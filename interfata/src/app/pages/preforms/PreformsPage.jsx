import * as React from 'react';
import { flash, flashLabel, useFocus, useSubnav } from '../../lib/focus';
import { CalcValue } from '../../components/CalcValue';
import { capLinks, explainCapPallet, explainCapTotal, explainCapTransport } from './cap-calc';
import { usedBy, usedByTitle } from '../../engine/integrity';
import { toast } from 'sonner';
import { ChevronRightIcon, PlusIcon, SearchIcon, Trash2Icon } from '../../icons';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/button-dialog';
import {
  addSupplier,
  ensurePreformOffer,
  getStandardRateBasis,
  getSupplierFreightMode,
  getSupplierRate,
  removeSupplier,
  setPreformOfferActive,
  setSupplierEurKg,
  setSupplierStandardRate,
  supplierDisplayName,
} from '../../engine/suppliers';
import { formatLei, formatNeckLabel, formatNumber, formatVolumeText } from '../../lib/format';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/alert-checkbox-table';
import { octabinSizeForNeck } from '../../engine/formula';
import { inboundCost, jarCapCost, preformOfferPrice, selectPreformOffer } from '../../engine/pricing';
import {
  CheckboxField,
  Field,
  FreightFields,
  Input,
  SelectField,
  UnitNumberInput,
} from '../../components/ui/form-controls';
import { randomId } from '../SalesWizard';
import {
  CapCostPreview,
  CapPalletPreview,
  OfferEditor,
  PreferredSupplierSelect,
  RetailAccessoriesPanel,
  StandardRatesDialog,
  Tabs,
  TabsList,
  TabsTrigger,
  comparePreformsByNeckGrams,
  preformNeckGramsKey,
} from './preform-editors';

export function PreformsPage({
  state: e,
  edit: t,
  locked: n,
  advanced: r,
  context: i = {
    county: 'vrancea',
    segment: 'distributor',
    delivery: 'exw',
    quantity: 1e3,
  },
}) {
  let [a, o] = React.useState('preforms'),
    [s, c] = React.useState(''),
    [l, u] = React.useState('all'),
    [d, f] = React.useState('all'),
    [p, m] = React.useState('all'),
    [h, g] = React.useState(null),
    [v, y] = React.useState(e.suppliers[0]?.id),
    [b, x] = React.useState(null),
    [S, C] = React.useState(false),
    [w, T] = React.useState('PCO1810'),
    [E, D] = React.useState(null),
    [O, ee] = React.useState(null),
    [te, k] = React.useState(false),
    [A, j] = React.useState(''),
    [M, N] = React.useState(''),
    [P, ne] = React.useState(''),
    [re, ie] = React.useState(null),
    ae = e.suppliers.find((e) => e.id === re),
    I = () => {
      (j(''), N(''), ne(''), k(true));
    },
    L = () => {
      try {
        let n = randomId();
        (addSupplier(structuredClone(e), n, A, M),
          t((e) => addSupplier(e, n, A, M)),
          k(false),
          y(n),
          m('all'),
          o('suppliers'),
          toast.success('Furnizor adăugat. Completează tariful și selectează preformele pe care le oferă.'));
      } catch (e) {
        ne(e.message);
      }
    },
    oe = e.suppliers.filter((e) => p === 'all' || e.id === p),
    se = e.preforms
      .filter(
        (e) =>
          (l === 'all' || e.neck === l) &&
          (d === 'all' || e.grams === Number(d)) &&
          `${e.neck} ${e.grams} ${String(e.grams).replace('.', ',')} ${e.color} ${e.variant || ''}`
            .toLowerCase()
            .includes(s.toLowerCase()),
      )
      .sort(comparePreformsByNeckGrams),
    ce = e.preforms.find((e) => e.id === h),
    // Saltul la o preformă deschide fișa ei cu furnizorul folosit (nu primul furnizor din listă).
    _focus = useFocus(
      'preforms',
      // 2.24.0: capId (+ field) = fișa „Baxare și transport” a capacului, cu câmpul evidențiat.
      (tg) => (
        tg.tab && o(tg.tab),
        tg.preformId && pe(tg.preformId),
        tg.capId && (x(tg.capId), tg.field && flashLabel(tg.field))
      ),
    ),
    // Fișa capacului cu un câmp evidențiat / prețul de achiziție din tabel (din ferestrele de calcul).
    openCap = (id, field) => (x(id), field && flashLabel(field)),
    capPrice = (id) => (x(null), flash('[data-cap-row="' + id + '"] [data-cap-price]', true)),
    _sub = useSubnav('preforms', a),
    le = e.caps.find((e) => e.id === b),
    ue = (n, r) => {
      if (
        ce &&
        ['neck', 'grams'].includes(n) &&
        e.preforms.some(
          (e) =>
            e.id !== ce.id &&
            preformNeckGramsKey(e) ===
              preformNeckGramsKey({
                ...ce,
                [n]: r,
              }),
        )
      ) {
        toast.error('Există deja acest standard și gramaj. Adaugă furnizorul la rândul existent.');
        return;
      }
      t((e) => {
        let t = e.preforms.find((e) => e.id === h);
        t[n] = r;
        for (let t of e.products)
          t.preformId === h &&
            (n === 'grams' && (t.grams = r),
            n === 'neck' &&
              ((t.neck = r),
              (t.petGroupId &&=
                t.petGroupId +
                '-filet-' +
                String(r)
                  .replace(/[^a-z0-9]/gi, '')
                  .slice(0, 15))),
            (t.reviewed = false));
      });
    },
    de = ce ? e.preformOffers?.find((e) => e.preformId === ce.id && e.supplierId === v) : void 0,
    fe = (e, n) =>
      t((t) => {
        ensurePreformOffer(t, h, v)[e] = n;
      }),
    pe = (t) => {
      g(t);
      let n = e.preforms.find((e) => e.id === t),
        r = selectPreformOffer(e, n),
        i = e.preformOffers?.filter((e) => e.preformId === t && e.active) || [];
      y(
        (r.manual ? n.preferredSupplierId : r.selected?.supplierId) ||
          i.find((e) => e.supplierId === p)?.supplierId ||
          i[0]?.supplierId ||
          e.suppliers[0]?.id,
      );
    },
    me = (e, t) => {
      (g(e), y(t));
    },
    he = (e, n) => {
      (t((t) => setPreformOfferActive(t, e, n, false)),
        toast.success('Preforma a fost eliminată de la furnizor.', {
          action: {
            label: 'Anulează',
            onClick: () =>
              t((t) => {
                ensurePreformOffer(t, e, n).active = true;
              }),
          },
        }));
    };
  return (
    <>
      <div className="section-tabs">
        <Tabs value={a} onValueChange={o}>
          <TabsList>
            <TabsTrigger value="preforms">Tabel preforme</TabsTrigger>
            <TabsTrigger value="suppliers">{'Furnizori & tarife'}</TabsTrigger>
            <TabsTrigger value="caps">Capace de borcane</TabsTrigger>
            <TabsTrigger value="retail">{'Capace & mânere PF'}</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      {a === 'preforms' && (
        <>
          <div className="list-toolbar preform-filters">
            <div className="search-input">
              <SearchIcon size={17} />
              <Input
                aria-label="Caută preformă"
                placeholder="Caută gramaj, filet, culoare…"
                value={s}
                onChange={(e) => c(e.target.value)}
              />
            </div>
            <SelectField
              label="Standard preformă"
              value={l}
              onChange={u}
              options={[
                {
                  value: 'all',
                  label: 'Toate standardele',
                },
                ...[...new Set(e.preforms.map((e) => e.neck))].map((e) => ({
                  value: e,
                  label: formatNeckLabel(e),
                })),
              ]}
            />
            <SelectField
              label="Gramaj preformă"
              value={d}
              onChange={f}
              options={[
                {
                  value: 'all',
                  label: 'Toate gramajele',
                },
                ...[...new Set(e.preforms.map((e) => e.grams))]
                  .sort((e, t) => e - t)
                  .map((e) => ({
                    value: String(e),
                    label: formatNumber(e, e % 1 ? 1 : 0) + ' g',
                  })),
              ]}
            />
            <SelectField
              label="Furnizor afișat"
              value={p}
              onChange={m}
              options={[
                {
                  value: 'all',
                  label: 'Toți furnizorii',
                },
                ...e.suppliers.map((e) => ({
                  value: e.id,
                  label: supplierDisplayName(e),
                })),
              ]}
            />
            <Button
              disabled={n}
              variant="outline"
              onClick={() => {
                (T(l === 'all' ? 'PCO1810' : l), D(d === 'all' ? null : Number(d)), C(true));
              }}
            >
              <PlusIcon />
              Preformă
            </Button>
          </div>
          <p className="common-rate-note">
            Selectează un standard pentru a introduce tariful lui sub fiecare furnizor. În „Tarife pe
            standard” alegi €/kg sau €/1.000 buc. Tabelul calculează €/1.000 buc.
          </p>
          <section className="panel matrix-panel">
            <div className="panel-title">
              <h2>
                {se.length}
                {se.length === 1 ? ' preformă' : ' preforme'}
              </h2>
              <span className="muted">€/1.000 buc · fără TVA</span>
            </div>
            <Table
              className="stable-table supplier-matrix"
              // 2.13.0: toți furnizorii încap pe lățimea paginii (fără derulare laterală); coloanele lor împart spațiul.
              style={{ minWidth: 0 }}
            >
              <colgroup>
                <col style={{ width: 112 }} />
                <col style={{ width: 56 }} />
                {oe.map((e) => (
                  <col key={e.id} />
                ))}
                <col style={{ width: 204 }} />
              </colgroup>
              <TableHeader>
                <TableRow>
                  <TableHead className="sticky-col">
                    Standard<small>Culoare</small>
                  </TableHead>
                  <TableHead className="sticky-grams">Gramaj</TableHead>
                  {oe.map((e) => (
                    <TableHead key={e.id}>
                      <div className="supplier-rate-head">
                        <strong>
                          {supplierDisplayName(e)}
                          {e.active === false ? ' · inactiv' : ''}
                        </strong>
                        <div className="supplier-rate-input">
                          <UnitNumberInput
                            unit={
                              l !== 'all' && getStandardRateBasis(e, l) === 'thousand'
                                ? '€ / 1.000 buc'
                                : '€ / kg'
                            }
                            label={'Tarif ' + (l === 'all' ? 'general' : l) + ' ' + supplierDisplayName(e)}
                            disabled={n || e.active === false}
                            value={l === 'all' ? e.eurKg : getSupplierRate(e, l)}
                            placeholder="De completat"
                            onChange={(n) =>
                              t((t) =>
                                l === 'all'
                                  ? setSupplierEurKg(t, e.id, n)
                                  : setSupplierStandardRate(t, e.id, l, n),
                              )
                            }
                          />
                          <small>{l === 'all' ? 'Tarif general' : l}</small>
                        </div>
                        <button className="text-link" onClick={() => ee(e.id)}>
                          Tarife pe standard
                        </button>
                      </div>
                    </TableHead>
                  ))}
                  <TableHead className="maximum-col">
                    Preferat la Focșani<small>Automat = furnizorul cel mai scump, cu transport</small>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {se.map((r) => {
                  let i = selectPreformOffer(e, r);
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="sticky-col">
                        <button
                          className="row-link"
                          aria-label={
                            'Configurează ' +
                            formatNeckLabel(r.neck) +
                            ' · ' +
                            formatNumber(r.grams, r.grams % 1 ? 2 : 0) +
                            ' g · ' +
                            r.color
                          }
                          onClick={() => pe(r.id)}
                        >
                          <b>{formatNeckLabel(r.neck)}</b>
                          <span>{r.color}</span>
                          <ChevronRightIcon size={14} />
                        </button>
                      </TableCell>
                      <TableCell className="sticky-grams">
                        <b>
                          {formatNumber(r.grams, r.grams % 1 ? 2 : 0)} <small>g</small>
                        </b>
                      </TableCell>
                      {oe.map((a) => {
                        let o = e.preformOffers?.find((e) => e.preformId === r.id && e.supplierId === a.id),
                          s = null,
                          c = false;
                        try {
                          let t = o?.active ? preformOfferPrice(e, r, o) : null;
                          t && ((s = t.eur1000), (c = t.usesDefault));
                        } catch {}
                        let l = !!o && !!i.selected && i.selected.offerId === o.id;
                        return (
                          <TableCell key={a.id} className={l ? 'chosen-price' : ''}>
                            {o?.active ? (
                              <>
                                <div className="matrix-price">
                                  <button
                                    aria-label={
                                      'Detalii ' +
                                      r.neck +
                                      ' ' +
                                      r.grams +
                                      ' g ' +
                                      r.color +
                                      ' · ' +
                                      supplierDisplayName(a)
                                    }
                                    onClick={() => me(r.id, a.id)}
                                  >
                                    {s == null ? (
                                      <span className="missing-link">Lipsește tariful</span>
                                    ) : (
                                      <span className="matrix-amount">
                                        <b>{formatNumber(s, 2)}</b>
                                        <small>€/1.000 buc</small>
                                      </span>
                                    )}
                                  </button>
                                  <Button
                                    className="remove-offer"
                                    size="icon"
                                    variant="ghost"
                                    disabled={n}
                                    title="Elimină de la acest furnizor"
                                    aria-label={
                                      'Elimină ' +
                                      r.neck +
                                      ' ' +
                                      r.grams +
                                      ' g ' +
                                      r.color +
                                      ' de la ' +
                                      supplierDisplayName(a)
                                    }
                                    onClick={() => he(r.id, a.id)}
                                  >
                                    <Trash2Icon size={14} />
                                  </Button>
                                </div>
                                {(l || (!c && s != null)) && (
                                  <small className="price-origin">{l ? 'Preferat' : 'Preț propriu'}</small>
                                )}
                              </>
                            ) : (
                              <button
                                className="matrix-empty"
                                disabled={n || a.active === false}
                                title="Adaugă preforma la acest furnizor"
                                aria-label={
                                  'Adaugă ' +
                                  r.neck +
                                  ' ' +
                                  r.grams +
                                  ' g ' +
                                  r.color +
                                  ' la ' +
                                  supplierDisplayName(a)
                                }
                                onClick={() => t((e) => setPreformOfferActive(e, r.id, a.id, true))}
                              >
                                <PlusIcon size={13} />
                                Nu oferă
                              </button>
                            )}
                          </TableCell>
                        );
                      })}
                      <TableCell className="maximum-col">
                        <PreferredSupplierSelect
                          state={e}
                          edit={t}
                          locked={n}
                          preform={r}
                          result={i}
                          onDetails={me}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            <details className="table-foot matrix-help">
              <summary>Cum se alege preforma și ce includ prețurile</summary>
              <p>
                În „Preferat la Focșani” alegi automat costul maxim sau manual furnizorul folosit în calcule.
                Preferatul include transportul; tarifele din coloanele furnizorilor nu includ transportul.
                Coșul elimină doar asocierea cu furnizorul. „+” o adaugă din nou.
              </p>
            </details>
          </section>
        </>
      )}
      {a === 'suppliers' && (
        <>
          <div className="list-toolbar">
            <p className="muted">
              Tarif general și tarife separate pe standard. Modifici un standard fără să schimbi celelalte
              prețuri.
            </p>
            <Button disabled={n} onClick={I}>
              <PlusIcon />
              Adaugă furnizor
            </Button>
          </div>
          <section className="panel">
            <Table className="stable-table supplier-list">
              <TableHeader>
                <TableRow>
                  <TableHead>Furnizor</TableHead>
                  <TableHead>Tarif general</TableHead>
                  <TableHead>Transport până la Focșani</TableHead>
                  <TableHead>Cost / cursă</TableHead>
                  <TableHead>Monedă</TableHead>
                  <TableHead>Preforme</TableHead>
                  <TableHead>
                    <span className="sr-only">Acțiuni furnizor</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {e.suppliers.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7}>
                      Nu există furnizori. Folosește „Adaugă furnizor” pentru a începe.
                    </TableCell>
                  </TableRow>
                )}
                {e.suppliers.map((i) => {
                  let a = (e, n) =>
                    t((t) => {
                      t.suppliers.find((e) => e.id === i.id)[e] = n;
                    });
                  return (
                    <TableRow key={i.id}>
                      <TableCell>
                        <Input
                          aria-label="Denumire furnizor"
                          data-kind="company"
                          disabled={n}
                          value={i.name}
                          onBlur={() => {
                            let e = supplierDisplayName(i);
                            e !== i.name && a('name', e);
                          }}
                          onChange={(e) => a('name', e.target.value)}
                        />
                        {r && (
                          <CheckboxField
                            disabled={n}
                            checked={i.active !== false}
                            onChange={(e) => a('active', e)}
                          >
                            Activ
                          </CheckboxField>
                        )}
                      </TableCell>
                      <TableCell>
                        <UnitNumberInput
                          unit="€ / kg"
                          label={'Tarif general ' + i.name}
                          disabled={n}
                          value={i.eurKg}
                          onChange={(e) => t((t) => setSupplierEurKg(t, i.id, e))}
                        />
                        <button
                          className="text-link"
                          aria-label={'Tarife pe standard ' + supplierDisplayName(i)}
                          onClick={() => ee(i.id)}
                        >
                          Pe standard ({Object.keys(i.standardRates || {}).length})
                        </button>
                      </TableCell>
                      <TableCell>
                        <SelectField
                          label={'Transport ' + i.name}
                          disabled={n}
                          value={getSupplierFreightMode(i)}
                          onChange={(e) => a('freightMode', e)}
                          options={[
                            {
                              value: 'unknown',
                              label: 'De precizat',
                            },
                            {
                              value: 'included',
                              label: 'Inclus în preț',
                            },
                            {
                              value: 'shipment',
                              label: 'Separat · camion omogen',
                            },
                          ]}
                        />
                        {getSupplierFreightMode(i) === 'shipment' && (
                          <small className="cell-small">26 poziții · 52 octabine mari / 104 mici</small>
                        )}
                      </TableCell>
                      <TableCell>
                        {getSupplierFreightMode(i) === 'shipment' ? (
                          <UnitNumberInput
                            unit={(i.freightCurrency === 'RON' ? 'lei' : '€') + ' / cursă'}
                            disabled={n}
                            value={i.freight}
                            onChange={(e) => a('freight', e)}
                          />
                        ) : (
                          <span className="muted">
                            {getSupplierFreightMode(i) === 'included' ? 'Inclus' : '—'}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <SelectField
                          disabled={n || getSupplierFreightMode(i) !== 'shipment'}
                          value={i.freightCurrency || 'EUR'}
                          onChange={(e) => a('freightCurrency', e)}
                          options={[
                            {
                              value: 'EUR',
                              label: 'Euro',
                            },
                            {
                              value: 'RON',
                              label: 'Lei',
                            },
                          ]}
                        />
                      </TableCell>
                      <TableCell>
                        <button
                          className="text-link"
                          onClick={() => {
                            (m(i.id), o('preforms'));
                          }}
                        >
                          {e.preformOffers?.filter((e) => e.supplierId === i.id && e.active).length || 0}
                          {' preforme →'}
                        </button>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={n}
                          aria-label={'Șterge furnizorul ' + supplierDisplayName(i)}
                          title="Șterge furnizorul"
                          onClick={() => ie(i.id)}
                        >
                          <Trash2Icon size={16} />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </section>
          <div className="subtle-note">
            Pentru un lot parțial, mixt sau un transport diferit pe o anumită preformă, deschizi preforma și
            alegi „Alt transport”.
          </div>
        </>
      )}
      {a === 'retail' && <RetailAccessoriesPanel state={e} edit={t} locked={n} />}
      {a === 'caps' && (
        <section className="panel">
          <div className="panel-title">
            <div>
              <h2>Capace incluse în prețul borcanelor</h2>
              <p className="muted">Un capac la un borcan bun, pentru toate categoriile de clienți.</p>
            </div>
            <Button
              disabled={n}
              variant="outline"
              onClick={() => {
                let e = randomId();
                (t((t) =>
                  t.caps.push({
                    id: e,
                    name: 'Capac nou',
                    grams: 28,
                    unitPrice: null,
                    currency: 'EUR',
                    freightMode: 'unknown',
                    unitsPerBox: 170,
                    boxesPerPallet: 30,
                    palletsPerShipment: 26,
                    stackLevels: 1,
                    freight: null,
                    freightCurrency: 'EUR',
                  }),
                ),
                  x(e));
              }}
            >
              <PlusIcon />
              Capac
            </Button>
          </div>
          <Table className="stable-table cap-table">
            <TableHeader>
              <TableRow>
                <TableHead>Capac</TableHead>
                <TableHead>Achiziție / bucată</TableHead>
                <TableHead>Monedă</TableHead>
                <TableHead>Bucăți / palet</TableHead>
                <TableHead>Transport / bucată</TableHead>
                <TableHead>Cost complet / bucată</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {e.caps.map((r) => {
                let i,
                  a,
                  cl = capLinks(r, openCap, capPrice);
                try {
                  i = formatLei(jarCapCost(e, r.id), 6);
                } catch {
                  i = 'De completat';
                }
                try {
                  a = formatLei(inboundCost(e, r), 6);
                } catch {
                  a = 'De completat';
                }
                return (
                  <TableRow key={r.id} data-cap-row={r.id}>
                    <TableCell>
                      <b>{r.name}</b>
                      <small className="cell-small">
                        {r.grams}
                        {' g · fără stivuire'}
                      </small>
                    </TableCell>
                    <TableCell data-cap-price>
                      <UnitNumberInput
                        unit={(r.currency === 'EUR' ? '€' : 'lei') + ' / buc'}
                        disabled={n}
                        value={r.unitPrice}
                        onChange={(e) =>
                          t((t) => {
                            t.caps.find((e) => e.id === r.id).unitPrice = e;
                          })
                        }
                      />
                    </TableCell>
                    <TableCell>
                      <SelectField
                        disabled={n}
                        value={r.currency}
                        onChange={(e) =>
                          t((t) => {
                            t.caps.find((e) => e.id === r.id).currency = e;
                          })
                        }
                        options={[
                          {
                            value: 'EUR',
                            label: 'Euro',
                          },
                          {
                            value: 'RON',
                            label: 'Lei',
                          },
                        ]}
                      />
                    </TableCell>
                    <TableCell>
                      <CalcValue id="cap-pallet" explain={() => explainCapPallet(r, cl)}>
                        {formatNumber((r.unitsPerBox || 0) * (r.boxesPerPallet || 0), 0)}
                      </CalcValue>
                    </TableCell>
                    <TableCell>
                      <CalcValue
                        id="cap-transport"
                        className={a === 'De completat' ? 'calc-missing' : ''}
                        explain={() => explainCapTransport(e, r, cl)}
                      >
                        {a}
                      </CalcValue>
                    </TableCell>
                    <TableCell>
                      <CalcValue
                        id="cap-total"
                        className={i === 'De completat' ? 'calc-missing' : ''}
                        explain={() => explainCapTotal(e, r, cl)}
                      >
                        <b>{i}</b>
                      </CalcValue>
                      <small className="cell-small">La Focșani · fără TVA</small>
                    </TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm" onClick={() => x(r.id)}>
                        {'Baxare & transport'}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </section>
      )}
      <Dialog open={!!ce} onOpenChange={(e) => !e && g(null)}>
        <DialogContent
          className="admin-dialog wide-dialog preform-dialog"
          saveScope="edition"
          autoPrimary={false}
        >
          <DialogHeader>
            <DialogTitle>
              {ce
                ? formatNeckLabel(ce.neck) + ' · ' + formatNumber(ce.grams) + ' g · ' + ce.color
                : 'Preformă'}
            </DialogTitle>
            <DialogDescription>
              Un singur produs pentru standard și gramaj. Baxarea, tariful și transportul se completează pe
              furnizor.
            </DialogDescription>
          </DialogHeader>
          {ce && (
            <>
              <div className="form-grid three">
                <Field label="Standard">
                  <Input
                    aria-label="Standard preformă"
                    disabled={n}
                    value={formatVolumeText(ce.neck)}
                    onChange={(e) => ue('neck', e.target.value)}
                  />
                </Field>
                <Field label="Gramaj">
                  <UnitNumberInput
                    unit="g"
                    label="Gramaj preformă"
                    disabled={n}
                    value={ce.grams}
                    onChange={(e) => ue('grams', e ?? 0)}
                  />
                </Field>
                <Field label="Culoare">
                  <Input disabled={n} value={ce.color} onChange={(e) => ue('color', e.target.value)} />
                </Field>
              </div>
              <section className="preference-detail">
                <div>
                  <h3>Preferat la Focșani</h3>
                  <p>Furnizorul folosit pentru toate produsele din această preformă, în revizia curentă.</p>
                </div>
                <PreferredSupplierSelect state={e} edit={t} locked={n} preform={ce} onDetails={me} />
              </section>
              <hr />
              {e.suppliers.length ? (
                <>
                  <Field label="Oferta furnizorului">
                    <SelectField
                      value={v}
                      onChange={y}
                      options={e.suppliers.map((e) => ({
                        value: e.id,
                        label: supplierDisplayName(e),
                      }))}
                    />
                  </Field>
                  <CheckboxField disabled={n} checked={de?.active === true} onChange={(e) => fe('active', e)}>
                    Acest furnizor oferă preforma
                  </CheckboxField>
                  {de?.active && (
                    <OfferEditor key={de.id} state={e} edit={t} locked={n} preform={ce} offer={de} />
                  )}
                </>
              ) : (
                <Button
                  disabled={n}
                  onClick={() => {
                    (g(null), I());
                  }}
                >
                  Adaugă primul furnizor
                </Button>
              )}
              <Button onClick={() => g(null)}>Gata · înapoi la tabel</Button>
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={!!le} onOpenChange={(e) => !e && x(null)}>
        <DialogContent className="admin-dialog" saveScope="edition">
          <DialogHeader>
            <DialogTitle>Baxare și transport capace</DialogTitle>
            <DialogDescription>
              Paleții cu cutii de capace nu se suprapun: cel mult 26 pe camion.
            </DialogDescription>
          </DialogHeader>
          {le && (
            <>
              <Field label="Denumire capac">
                <Input
                  data-kind="product"
                  disabled={n}
                  value={le.name}
                  onChange={(e) =>
                    t((t) => {
                      t.caps.find((e) => e.id === le.id).name = e.target.value;
                    })
                  }
                />
              </Field>
              <CapPalletPreview cap={le} />
              <FreightFields
                cap={true}
                p={le}
                locked={n}
                up={(e, n) =>
                  t((t) => {
                    t.caps.find((e) => e.id === le.id)[e] = n;
                  })
                }
              />
              <CapCostPreview state={e} cap={le} context={i} links={capLinks(le, openCap, capPrice)} />
              <Button onClick={() => x(null)}>Gata</Button>
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={S} onOpenChange={C}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adaugă preformă</DialogTitle>
            <DialogDescription>
              O singură preformă pentru fiecare standard și gramaj. Furnizorii se adaugă apoi pe același rând.
            </DialogDescription>
          </DialogHeader>
          <Field label="Standard">
            <Input aria-label="Standard nou" value={w} onChange={(e) => T(e.target.value)} />
          </Field>
          <Field label="Gramaj">
            <UnitNumberInput label="Gramaj nou" unit="g" value={E} onChange={D} />
          </Field>
          <Button
            disabled={n || !w.trim() || !E || E <= 0}
            onClick={() => {
              let n = w.replace(/\s+/g, '').toUpperCase().replace(/MM$/, 'mm'),
                r = E,
                i = e.preforms.find(
                  (e) =>
                    preformNeckGramsKey(e) ===
                    preformNeckGramsKey({
                      neck: n,
                      grams: r,
                    }),
                );
              if (i) {
                (C(false), pe(i.id), toast.info('Preforma există deja. Adaugă furnizorul în acest rând.'));
                return;
              }
              let a = randomId();
              (t((e) =>
                e.preforms.push({
                  id: a,
                  neck: n,
                  grams: r,
                  color: 'Nespecificată',
                  supplierId: null,
                  eurKg: null,
                  octabinSize: octabinSizeForNeck(n),
                  freightMode: 'unknown',
                  unitsPerBox: null,
                  boxesPerPallet: 1,
                  palletsPerShipment: 52,
                  stackLevels: 2,
                  freight: null,
                  freightCurrency: 'EUR',
                }),
              ),
                C(false),
                g(a));
            }}
          >
            Adaugă în catalog
          </Button>
        </DialogContent>
      </Dialog>
      <Dialog open={te} onOpenChange={k}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adaugă furnizor</DialogTitle>
            <DialogDescription>
              Completezi o singură dată tariful și transportul, apoi alegi preformele disponibile în tabel.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              (e.preventDefault(), n || L());
            }}
            className="supplier-form"
          >
            <Field label="Denumire furnizor nou">
              <Input
                data-kind="company"
                autoFocus={true}
                required={true}
                maxLength={250}
                value={A}
                onChange={(e) => j(e.target.value)}
              />
            </Field>
            <Field label="Țara (opțional)">
              <Input maxLength={250} value={M} onChange={(e) => N(e.target.value)} />
            </Field>
            {P && (
              <p className="error-banner" role="alert">
                {P}
              </p>
            )}
            <div className="row-actions">
              <Button type="button" variant="outline" onClick={() => k(false)}>
                Renunță
              </Button>
              <Button type="submit" disabled={n || !A.trim()}>
                Adaugă furnizorul
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={!!ae} onOpenChange={(e) => !e && ie(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {'Ștergi '}
              {ae && supplierDisplayName(ae)}?
            </DialogTitle>
            <DialogDescription>
              Furnizorul și ofertele lui se elimină din această revizie. Preformele și produsele rămân în
              catalog; selecția automată se recalculează din furnizorii rămași. Dacă era furnizorul preferat
              ales manual, alegi un înlocuitor înainte de ofertare.
            </DialogDescription>
          </DialogHeader>
          {/* 2.15.0: furnizorul folosit la preforme nu se șterge. */}
          {re && usedBy(e, 'supplier', re).length > 0 ? (
            <p className="flex-warn" data-supplier-used>
              {'Furnizorul nu se poate șterge: ' +
                usedByTitle(usedBy(e, 'supplier', re), 'apare la') +
                ' Scoate-l întâi de la aceste preforme („Elimină de la acest furnizor”).'}
            </p>
          ) : (
            <p>
              Furnizorul nu mai este folosit la nicio preformă. Edițiile publicate și ofertele emise se
              păstrează.
            </p>
          )}
          <div className="row-actions">
            <Button variant="outline" onClick={() => ie(null)}>
              Renunță
            </Button>
            <Button
              variant="destructive"
              disabled={n || (!!re && usedBy(e, 'supplier', re).length > 0)}
              onClick={() => {
                if (!re || usedBy(e, 'supplier', re).length) return;
                let n = re;
                (t((e) => removeSupplier(e, n)),
                  p === n && m('all'),
                  v === n && y(e.suppliers.find((e) => e.id !== n)?.id || ''),
                  ie(null),
                  toast.success('Furnizor șters din revizia curentă.'));
              }}
            >
              Șterge furnizorul
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <StandardRatesDialog state={e} edit={t} locked={n} supplierId={O} onClose={() => ee(null)} />
    </>
  );
}

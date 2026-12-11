import * as React from 'react';
import { toast } from 'sonner';
import { RadioGroup as RadioGroupPrimitive } from 'radix-ui';
import { Tabs as TabsPrimitive } from 'radix-ui';
import { CircleIcon } from '../../icons';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  cn,
  cva,
} from '../../components/ui/button-dialog';
import {
  convertOfferPriceUnit,
  deleteSupplierStandardRate,
  ensurePreformOffer,
  getStandardRateBasis,
  getSupplierFreightMode,
  getSupplierRate,
  hasStandardRate,
  neckHandleDiameter,
  normalizeNeck,
  normalizeStandardKey,
  resetOfferToSupplierPrice,
  resolveOfferPrice,
  setOfferOwnPrice,
  setPreferredSupplier,
  setSupplierStandardRate,
  supplierDisplayName,
} from '../../engine/suppliers';
import { formatLei, formatNeckLabel, formatNumber, formatVolumeText, segmentNames } from '../../lib/format';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/alert-checkbox-table';
import {
  defaultOctabinsPerShipment,
  getOctabinSize,
  convertOctabins,
  octabinSizeFactor,
  octabinStackLevels,
} from '../../engine/formula';
import {
  inboundCost,
  jarCapCostBreakdown,
  preformOfferPrice,
  priceProduct,
  resolveOfferLogistics,
  selectPreformOffer,
} from '../../engine/pricing';
import {
  CheckboxField,
  Field,
  NativeSelect,
  SelectField,
  UnitNumberInput,
} from '../../components/ui/form-controls';
import { partLabel, partsForStandard } from '../products/accessory-fields';
import { CalcValue } from '../../components/CalcValue';
import { LINK, explainInbound, fxRow, nf } from '../../lib/calc-explain';
import { explainCapTotal, explainCapTransport } from './cap-calc';

export function PreferredSupplierSelect({
  state: e,
  edit: t,
  locked: n,
  preform: r,
  result: i = selectPreformOffer(e, r),
  onDetails: a,
}) {
  let o = new Set([...i.candidates, ...i.incomplete].map((e) => e.supplierId)),
    s = e.suppliers.filter((e) => o.has(e.id) || (i.manual && e.id === r.preferredSupplierId)),
    c = e.suppliers.find((e) => e.id === r.preferredSupplierId),
    l = i.manual ? (c ? 'supplier:' + c.id : 'missing') : 'auto_max';
  i.manual && c && supplierDisplayName(c);
  let u =
      'Furnizor preferat ' +
      formatNeckLabel(r.neck) +
      ' ' +
      formatNumber(r.grams, r.grams % 1 ? 2 : 0) +
      ' g',
    d = () => {
      let e = i.blocking[0] || i.selected;
      e ? a?.(e.preformId, e.supplierId) : c && a?.(r.id, c.id);
    };
  return (
    <div className="preform-preference" data-manual={i.manual}>
      <NativeSelect
        label={u}
        value={l}
        disabled={n}
        onChange={(e) => {
          try {
            t((t) => setPreferredSupplier(t, r.id, e === 'auto_max' ? null : e.slice(9)));
          } catch (e) {
            toast.error(e.message);
          }
        }}
        options={[
          {
            value: 'auto_max',
            label: 'Automat',
          },
          ...(i.manual && !c
            ? [
                {
                  value: 'missing',
                  label: 'Alege furnizorul',
                },
              ]
            : []),
          ...s
            .filter((e) => e.active !== false && o.has(e.id))
            .map((t) => {
              let n = i.candidates.find((e) => e.supplierId === t.id);
              return {
                value: 'supplier:' + t.id,
                label:
                  supplierDisplayName(t) +
                  (n
                    ? ' · ' + formatNumber((n.netUnit * 1e3) / e.config.fx, 2) + ' €/1.000'
                    : ' · de completat'),
              };
            }),
        ]}
      />
      {i.selected ? (
        <>
          <button
            type="button"
            className="preference-price"
            disabled={!a}
            aria-label={'Detalii cost preferat ' + formatNeckLabel(r.neck) + ' ' + r.grams + ' g'}
            onClick={d}
          >
            <b>{formatNumber((i.selected.netUnit * 1e3) / e.config.fx, 2)}</b>
            <small>{' €/1.000 buc'}</small>
          </button>
          <small className="preference-origin" title={i.selected.supplier}>
            {i.selected.supplier}
          </small>
        </>
      ) : (
        <button
          type="button"
          className="missing-link preference-error"
          disabled={!a}
          title={i.error}
          onClick={d}
        >
          {i.manual
            ? 'Preferat de verificat'
            : i.blocking.some((e) => e.stage === 'price')
              ? 'Tarif de completat'
              : 'Date de completat'}
          <small>
            {i.blocking[0]?.supplier || (c && supplierDisplayName(c)) || 'Alege o ofertă completă'}
          </small>
        </button>
      )}
    </div>
  );
}
export function RadioGroup({ className: e, ...t }) {
  return <RadioGroupPrimitive.Root data-slot="radio-group" className={cn('grid gap-3', e)} {...t} />;
}
export function RadioGroupItem({ className: e, ...t }) {
  return (
    <RadioGroupPrimitive.Item
      data-slot="radio-group-item"
      className={cn(
        'aspect-square size-4 shrink-0 rounded-full border border-input text-primary shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:bg-input/30 dark:aria-invalid:ring-destructive/40',
        e,
      )}
      {...t}
    >
      <RadioGroupPrimitive.Indicator
        data-slot="radio-group-indicator"
        className="relative flex items-center justify-center"
      >
        <CircleIcon className="absolute top-1/2 left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 fill-primary" />
      </RadioGroupPrimitive.Indicator>
    </RadioGroupPrimitive.Item>
  );
}
export function OctabinSelector({ preform: e, locked: t, onChange: n }) {
  let r = React.useId(),
    i = getOctabinSize(e),
    a = octabinStackLevels(i),
    o = defaultOctabinsPerShipment(i),
    s = octabinSizeFactor(i);
  return (
    <section className="octabin-selector" aria-label="Ambalarea preformei">
      <figure className="octabin-reference">
        <img
          src={'packaging/' + (i === 'small' ? 'octabin-mini-unwrapped.png' : 'octabin-large-unwrapped.png')}
          alt={
            i === 'small'
              ? 'Patru octabine mini fără folie: două pe paletul de jos și două pe paletul intermediar'
              : 'Două octabine mari fără folie: fiecare pe propriul palet, cu palet între ele'
          }
          width={150}
          height={160}
        />
        <figcaption>
          {a} {i === 'small' ? 'mini' : 'mari'}
          {' · 2 paleți'}
        </figcaption>
      </figure>
      <div className="octabin-controls">
        <RadioGroup
          className="octabin-options"
          value={i}
          disabled={t}
          aria-label="Tip octabin"
          onValueChange={(e) => n(e)}
        >
          {['large', 'small'].map((e) => (
            <label key={e} className="octabin-option" data-selected={i === e} htmlFor={r + '-' + e}>
              <RadioGroupItem id={r + '-' + e} value={e} />
              <div>
                <b>
                  {'Octabin '}
                  {e === 'large' ? 'mare' : 'mini'}
                </b>
                <span>
                  {octabinSizeFactor(e)} {e === 'large' ? 'octabin' : 'octabine'}
                  {' / palet · 2 paleți suprapuși'}
                </span>
              </div>
            </label>
          ))}
        </RadioGroup>
        <p className="octabin-stack-note">
          {i === 'small'
            ? 'Pe fiecare palet: două mini, una peste alta. Cei doi paleți se suprapun.'
            : 'Fiecare octabin stă pe propriul palet. Paletul de sus rămâne între octabine.'}
        </p>
        <p className="octabin-caption">
          {'26 poziții × 2 paleți × '}
          {s} {s === 1 ? 'octabin' : 'octabine'}
          {' = '}
          <b>
            {o}
            {' octabine / camion'}
          </b>
        </p>
        <p className="octabin-footprint">
          O poziție la podea: 1.000×1.200mm. Același spațiu: 1 mare = 2 mini.
        </p>
        <p className="octabin-total">
          {e.unitsPerBox ? (
            <>
              <span>
                {formatNumber(e.unitsPerBox * s, 0)}
                {' buc / palet'}
              </span>
              <b>
                {formatNumber(e.unitsPerBox * a, 0)}
                {' buc / poziție'}
              </b>
              <span>
                {formatNumber(e.unitsPerBox * o, 0)}
                {' buc / camion'}
              </span>
            </>
          ) : (
            'Completează bucățile într-un octabin.'
          )}
        </p>
      </div>
    </section>
  );
}
export function CapPalletPreview({ cap: e }) {
  let t = e.unitsPerBox && e.boxesPerPallet ? e.unitsPerBox * e.boxesPerPallet : null;
  return (
    <section className="octabin-selector cap-pallet-preview" aria-label="Ambalarea capacelor pe palet">
      <figure className="octabin-reference">
        <img
          src="packaging/caps-pallet-unwrapped.png"
          alt="Cutii de carton cu capace, fără folie, pe un singur palet la bază"
          width={150}
          height={160}
        />
        <figcaption>1 palet · fără stivuire</figcaption>
      </figure>
      <div className="octabin-controls">
        <b>Cutii pe un singur palet</b>
        <p className="octabin-caption">Paleții cu capace nu se suprapun.</p>
        <p className="octabin-caption">
          {'26 poziții × 1 palet = '}
          <b>26 paleți / camion</b>
        </p>
        <p className="octabin-total">
          {e.boxesPerPallet != null && (
            <span>
              {formatNumber(e.boxesPerPallet, 0)}
              {' cutii / palet'}
            </span>
          )}
          {t != null && (
            <>
              <b>
                {formatNumber(t, 0)}
                {' buc / palet'}
              </b>
              <span>
                {formatNumber(t * 26, 0)}
                {' buc / camion'}
              </span>
            </>
          )}
        </p>
      </div>
    </section>
  );
}
export function OfferEditor({ state: e, edit: t, locked: n, preform: r, offer: i }) {
  let a = e.suppliers.find((e) => e.id === i.supplierId),
    o = resolveOfferPrice(a, r.neck, i),
    s = resolveOfferLogistics(e, r, i),
    c = s.octabinSize ? defaultOctabinsPerShipment(s.octabinSize) : 52,
    l = (e) => t((t) => Object.assign(ensurePreformOffer(t, r.id, i.supplierId), e)),
    u = (e) =>
      t((t) =>
        Object.assign(
          t.suppliers.find((e) => e.id === i.supplierId),
          e,
        ),
      ),
    d = (e, n) => {
      try {
        t((t) => convertOfferPriceUnit(t, r.id, i.supplierId, e, n));
      } catch (e) {
        toast.error(e.message);
      }
    },
    f = i.inheritShipping ? 'supplier' : i.freightMode === 'included' ? 'included' : 'own',
    p = (e) => {
      l(
        e === 'supplier'
          ? {
              inheritShipping: true,
            }
          : e === 'included'
            ? {
                inheritShipping: false,
                freightMode: 'included',
              }
            : {
                inheritShipping: false,
                freightMode: 'shipment',
                freight: i.freight ?? s.freight,
                freightCurrency: i.freight == null ? s.freightCurrency : i.freightCurrency,
                octabinsPerShipment: i.octabinsPerShipment ?? c,
              },
      );
    },
    m = null,
    h = null,
    g = '',
    _ = '';
  try {
    ((m = preformOfferPrice(e, r, i)?.eur1000 ?? null),
      m ?? (g = 'Completează prețul sau tariful preluat de la furnizor.'));
  } catch (e) {
    g = e.message;
  }
  try {
    h = inboundCost(e, s);
  } catch (e) {
    _ = e.message;
  }
  let v = selectPreformOffer(e, r),
    y = v.incomplete.filter((e) => e.offerId !== i.id),
    // 2.24.0: valorile calculate (achiziție, transport, la Focșani) duc la căsuțele care le influențează
    sel = '[data-offer-editor="' + i.id + '"] ',
    ol = {
      price: LINK.here('1. Preț de achiziție · „Preț aplicat”', sel + '.offer-rate'),
      grams: LINK.field('Gramajul preformei', 'Gramaj'),
      mode: LINK.here('2. Transport până la Focșani', sel + '.offer-transport-options'),
      freight: LINK.field(
        '2. Transport · costul cursei',
        i.inheritShipping ? 'Costul cursei · furnizor' : 'Costul alocat acestui lot',
      ),
      units: LINK.field('3. Bucăți într-un octabin', 'Bucăți într-un octabin'),
      count: LINK.field('2. Octabine în cursă', 'Octabine în cursă'),
    },
    ol2 = { ...ol, boxes: ol.units, pallets: ol.count },
    acqRows = () => [
      {
        label: 'Preț aplicat',
        value:
          o.price == null
            ? 'de completat'
            : nf(o.price, 4) +
              ' ' +
              (o.currency === 'EUR' ? '€' : 'lei') +
              (o.basis === 'kg' ? ' / kg' : ' / 1.000 buc'),
        detail: b,
        links: [ol.price],
      },
      o.basis === 'kg' && { label: 'Gramaj preformă', value: nf(r.grams, 2) + ' g', links: [ol.grams] },
      fxRow(e, o.currency !== 'EUR'),
    ],
    explainAcq = () => ({
      title: 'Achiziție / 1.000 buc · ' + supplierDisplayName(a),
      subtitle: formatNeckLabel(r.neck) + ' · ' + nf(r.grams, 2) + ' g · ' + r.color,
      value: m == null ? null : nf(m, 4) + ' € / 1.000 buc',
      formula:
        (o.basis === 'kg' ? '€ / 1.000 buc = preț pe kg × gramaj (g)' : 'Preț pe 1.000 bucăți') +
        (o.currency !== 'EUR' ? ' ÷ curs (prețul este în lei)' : ''),
      rows: acqRows(),
      missing: g ? [{ label: g, link: /curs/i.test(g) ? LINK.fx() : ol.price }] : [],
    }),
    explainIn = () => ({
      title: 'Transport / bucată · ' + supplierDisplayName(a),
      subtitle: formatNeckLabel(r.neck) + ' · ' + nf(r.grams, 2) + ' g · până la Focșani',
      ...explainInbound(e, s, ol2),
    }),
    explainLanded = () => {
      let t = explainInbound(e, s, ol2);
      return {
        title: 'La Focșani / bucată · ' + supplierDisplayName(a),
        subtitle: formatNeckLabel(r.neck) + ' · ' + nf(r.grams, 2) + ' g · fără TVA',
        value:
          m == null || h == null || !(e.config.fx > 0)
            ? null
            : nf((m * e.config.fx) / 1e3 + h, 6) + ' lei / buc',
        formula: 'La Focșani = achiziție (€ / 1.000 buc × curs ÷ 1.000) + transport / bucată',
        rows: [
          {
            label: 'Achiziție / bucată',
            value: m == null ? 'de completat' : nf((m * (e.config.fx || 0)) / 1e3, 6) + ' lei',
            detail: m == null ? '' : nf(m, 4) + ' € / 1.000 buc',
            links: [ol.price, o.basis === 'kg' && ol.grams],
          },
          fxRow(e),
          {
            label: 'Transport / bucată',
            value: h == null ? 'de completat' : nf(h, 6) + ' lei',
            detail: t.formula,
            links: [ol.mode, s.freightMode === 'shipment' && ol.freight],
          },
        ],
        missing: [...(g ? [{ label: g, link: ol.price }] : []), ...t.missing],
      };
    },
    b =
      o.source === 'own'
        ? 'Preț propriu · doar această preformă'
        : o.source === 'standard'
          ? 'Tarif pe standard · ' + formatNeckLabel(r.neck)
          : 'Tarif general · ' + supplierDisplayName(a),
    x = {
      included: 'Inclus în preț',
      shipment: 'Separat',
      unknown: 'De precizat',
    }[s.freightMode];
  return (
    <div key={i.id} className="offer-editor" data-offer-editor={i.id}>
      <div className="offer-preference-action">
        <span>
          {v.selected?.offerId === i.id
            ? 'Folosit în calcul · ' + (v.manual ? 'ales manual' : 'automat')
            : 'Condițiile acestui furnizor'}
        </span>
        <Button
          size="sm"
          variant="outline"
          disabled={n || a.active === false || (v.manual && r.preferredSupplierId === a.id)}
          onClick={() => t((e) => setPreferredSupplier(e, r.id, a.id))}
        >
          {v.manual && r.preferredSupplierId === a.id ? 'Furnizor preferat' : 'Folosește acest furnizor'}
        </Button>
      </div>
      <section className="offer-live-cost" aria-label="Costul calculat pentru furnizor" aria-live="polite">
        <div>
          <small>Achiziție / 1.000 buc</small>
          <CalcValue id="offer-acq" explain={explainAcq}>
            <b>{m == null ? 'De completat' : formatNumber(m, 4) + ' €'}</b>
          </CalcValue>
        </div>
        <div>
          <small>Transport / bucată</small>
          <CalcValue id="offer-inbound" explain={explainIn}>
            <b>{h == null ? 'De completat' : formatNumber(h, 4) + ' lei'}</b>
          </CalcValue>
        </div>
        <div>
          <small>La Focșani / bucată · fără TVA</small>
          <CalcValue id="offer-landed" explain={explainLanded}>
            <b>
              {m == null || h == null || !(e.config.fx > 0)
                ? 'De completat'
                : formatNumber((m * e.config.fx) / 1e3 + h, 6) + ' lei'}
            </b>
          </CalcValue>
        </div>
      </section>
      <section className="offer-section offer-rate">
        <div className="offer-section-head">
          <h3>1. Preț de achiziție</h3>
          <span className="offer-source" data-own={o.source === 'own'}>
            {b}
          </span>
        </div>
        <div className="form-grid three">
          <Field
            label="Preț aplicat"
            hint="Valoarea afișată este cea folosită în calcul. Dacă o modifici, devine preț propriu."
          >
            <UnitNumberInput
              label="Preț aplicat preformei"
              unit={(o.currency === 'EUR' ? '€' : 'lei') + (o.basis === 'kg' ? ' / kg' : ' / 1.000 buc')}
              disabled={n}
              value={o.price}
              onChange={(e) => t((t) => setOfferOwnPrice(t, r.id, i.supplierId, e))}
            />
          </Field>
          <Field label="Unitatea prețului">
            <SelectField
              label="Unitatea prețului aplicat"
              disabled={n}
              value={o.basis}
              onChange={(e) => d(e, o.currency)}
              options={[
                {
                  value: 'kg',
                  label: 'Pe kilogram',
                },
                {
                  value: 'thousand',
                  label: 'Pe 1.000 bucăți',
                },
              ]}
            />
          </Field>
          <Field label="Moneda prețului">
            <SelectField
              label="Moneda prețului aplicat"
              disabled={n}
              value={o.currency}
              onChange={(e) => d(o.basis, e)}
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
          </Field>
        </div>
        {o.source === 'own' && (
          <Button
            size="sm"
            variant="outline"
            disabled={n}
            onClick={() => t((e) => resetOfferToSupplierPrice(e, r.id, i.supplierId))}
          >
            Reia tariful furnizorului
          </Button>
        )}
        {g && (
          <p role="alert" className="offer-warning">
            {g}
          </p>
        )}
      </section>
      <section className="offer-section offer-transport">
        <div className="offer-section-head">
          <h3>2. Transport până la Focșani</h3>
          <span className="offer-source">{x}</span>
        </div>
        <div className="offer-transport-options" role="radiogroup" aria-label="Sursa transportului">
          {[
            {
              id: 'supplier',
              name: 'Transportul furnizorului',
              hint: {
                included: 'Inclus în preț',
                shipment: 'Separat · tarif furnizor',
                unknown: 'Condiții de precizat',
              }[getSupplierFreightMode(a)],
            },
            {
              id: 'included',
              name: 'Inclus pentru această preformă',
              hint: 'Fără cost suplimentar',
            },
            {
              id: 'own',
              name: 'Alt transport',
              hint: 'Cost propriu / lot parțial',
            },
          ].map((e) => (
            <label key={e.id} data-selected={f === e.id}>
              <input
                type="radio"
                name={'transport-' + i.id}
                value={e.id}
                checked={f === e.id}
                disabled={n}
                onChange={() => p(e.id)}
              />
              <span>
                <b>{e.name}</b>
                <small>{e.hint}</small>
              </span>
            </label>
          ))}
        </div>
        {i.inheritShipping && (
          <div className="offer-supplier-transport">
            <Field
              label={'Condițiile furnizorului · ' + supplierDisplayName(a)}
              hint="Modificarea se aplică tuturor preformelor care preiau transportul acestui furnizor."
            >
              <SelectField
                label="Condițiile transportului furnizorului"
                value={getSupplierFreightMode(a)}
                disabled={n}
                onChange={(e) =>
                  u({
                    freightMode: e,
                  })
                }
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
                    label: 'Separat · camion complet',
                  },
                ]}
              />
            </Field>
          </div>
        )}
        {s.freightMode === 'shipment' && (
          <div className="form-grid three">
            <Field
              label={i.inheritShipping ? 'Costul cursei · furnizor' : 'Costul alocat acestui lot'}
              hint={
                i.inheritShipping
                  ? 'Camion omogen, complet. Pentru un lot mixt alege „Alt transport”.'
                  : 'La un camion mixt introdu doar costul alocat acestui lot.'
              }
            >
              <UnitNumberInput
                label="Cost transport aplicat"
                unit={(s.freightCurrency === 'EUR' ? '€' : 'lei') + ' / cursă'}
                value={s.freight}
                disabled={n}
                onChange={(e) =>
                  i.inheritShipping
                    ? u({
                        freight: e,
                      })
                    : l({
                        freight: e,
                      })
                }
              />
            </Field>
            <Field label="Moneda transportului">
              <SelectField
                label="Moneda transportului aplicat"
                disabled={n}
                value={s.freightCurrency}
                onChange={(e) =>
                  i.inheritShipping
                    ? u({
                        freightCurrency: e,
                      })
                    : l({
                        freightCurrency: e,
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
            </Field>
            <Field
              label="Octabine în cursă"
              hint={
                i.inheritShipping
                  ? 'Capacitate calculată din tipul octabinului.'
                  : `Cel mult ${c} octabine în această cursă.`
              }
            >
              <UnitNumberInput
                label="Octabine în cursă"
                unit="octabine"
                value={s.octabinsPerShipment ?? c}
                disabled={n || i.inheritShipping}
                onChange={(e) =>
                  l({
                    octabinsPerShipment: e,
                  })
                }
              />
            </Field>
          </div>
        )}
        {s.freightMode === 'included' && (
          <p className="offer-success">Transport inclus în prețul de achiziție · 0 lei/buc suplimentar.</p>
        )}
        {_ && (
          <p role="alert" className="offer-warning">
            {supplierDisplayName(a)}
            {': '}
            {_}
            {i.inheritShipping && s.freightMode === 'unknown'
              ? ' Alege condițiile furnizorului de mai sus sau un transport pentru această preformă.'
              : ''}
          </p>
        )}
      </section>
      <section className="offer-section offer-packing">
        <div className="offer-section-head">
          <h3>3. Baxare la acest furnizor</h3>
          <span className="muted">
            {s.freightMode === 'included'
              ? 'Opțională pentru calculul transportului'
              : 'Folosită la repartizarea transportului'}
          </span>
        </div>
        <Field label="Bucăți într-un octabin">
          <UnitNumberInput
            label="Bucăți într-un octabin"
            unit="buc / octabin"
            disabled={n}
            value={s.unitsPerBox}
            onChange={(e) =>
              l({
                unitsPerBox: e,
              })
            }
          />
        </Field>
        <OctabinSelector
          preform={{
            ...r,
            ...s,
          }}
          locked={n}
          onChange={(e) =>
            // Numărul de octabine din cursă se convertește în ambele sensuri (mare <-> mini), pe același spațiu.
            l({
              octabinSize: e,
              octabinsPerShipment: convertOctabins(
                i.octabinsPerShipment ?? null,
                getOctabinSize({ ...r, ...s }),
                e,
              ),
            })
          }
        />
      </section>
      <p className="offer-calculation-note">
        {supplierDisplayName(a)}
        {' · curs '}
        {formatNumber(e.config.fx, 4)}
        {' lei/€. '}
        {s.freightMode === 'shipment' && s.unitsPerBox && s.freight != null
          ? `${formatNumber(s.freight ?? 0, 2)} ${s.freightCurrency === 'EUR' ? '€' : 'lei'} ÷ ${formatNumber(s.unitsPerBox * (s.octabinsPerShipment ?? c), 0)} buc în cursă.`
          : ''}{' '}
        {v.manual
          ? 'Calculul produselor folosește furnizorul ales manual.'
          : 'Selecția automată compară costul complet al furnizorilor activi și folosește maximul.'}
      </p>
      {!!y.length && !v.manual && (
        <p role="alert" className="offer-warning">
          {'Selecția automată rămâne indisponibilă deoarece mai sunt date de completat la alți furnizori: '}
          {y.map((e) => e.supplier + ': ' + e.error).join(' ')}
        </p>
      )}
    </div>
  );
}
export function StandardRatesDialog({ state: e, edit: t, locked: n, supplierId: r, onClose: i }) {
  let a = e.suppliers.find((e) => e.id === r),
    o = new Set(e.preformOffers?.filter((e) => e.supplierId === r && e.active).map((e) => e.preformId)),
    s = [
      ...new Set([
        ...e.preforms.filter((e) => o.has(e.id)).map((e) => normalizeStandardKey(e.neck)),
        ...Object.keys(a?.standardRates || {}),
      ]),
    ].sort();
  return (
    <Dialog open={!!a} onOpenChange={(e) => !e && i()}>
      <DialogContent className="admin-dialog" saveScope="edition" autoPrimary={false}>
        <DialogHeader>
          <DialogTitle>
            {'Tarife pe standard · '}
            {a && supplierDisplayName(a)}
          </DialogTitle>
          <DialogDescription>
            Preț și unitate de tarif pentru fiecare standard. Modificarea actualizează preformele care preiau
            tariful. Prețurile proprii se păstrează.
          </DialogDescription>
        </DialogHeader>
        {a && (
          <>
            <p className="subtle-note">
              Bifează „Tarif general” pentru a folosi prețul general al furnizorului. Un tarif separat lăsat
              gol trebuie completat. La schimbarea unității introduci un tarif nou.
            </p>
            <Table className="stable-table standard-rates-table">
              <TableHeader>
                <TableRow>
                  <TableHead>Standard</TableHead>
                  <TableHead>Tarif general</TableHead>
                  <TableHead>Preț</TableHead>
                  <TableHead>Preforme</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {s.map((r) => {
                  let i = hasStandardRate(a, r),
                    s = e.preforms.filter((e) => o.has(e.id) && normalizeStandardKey(e.neck) === r).length;
                  return (
                    <TableRow key={r}>
                      <TableCell>
                        <b>{formatNeckLabel(r)}</b>
                      </TableCell>
                      <TableCell>
                        <CheckboxField
                          disabled={n}
                          checked={!i}
                          onChange={(e) =>
                            t((t) =>
                              e
                                ? deleteSupplierStandardRate(t, a.id, r)
                                : setSupplierStandardRate(t, a.id, r, getSupplierRate(a, r)),
                            )
                          }
                        >
                          Tarif general
                        </CheckboxField>
                      </TableCell>
                      <TableCell>
                        <SelectField
                          label={'Unitate tarif ' + r}
                          disabled={n || !i}
                          value={getStandardRateBasis(a, r)}
                          onChange={(e) => t((t) => setSupplierStandardRate(t, a.id, r, null, e))}
                          options={[
                            {
                              value: 'kg',
                              label: '€/kg',
                            },
                            {
                              value: 'thousand',
                              label: '€/1.000 buc',
                            },
                          ]}
                        />
                        <UnitNumberInput
                          unit={getStandardRateBasis(a, r) === 'kg' ? '€ / kg' : '€ / 1.000 buc'}
                          label={'Tarif ' + r + ' ' + supplierDisplayName(a)}
                          disabled={n || !i}
                          value={getSupplierRate(a, r)}
                          onChange={(e) => t((t) => setSupplierStandardRate(t, a.id, r, e))}
                        />
                      </TableCell>
                      <TableCell>{s}</TableCell>
                    </TableRow>
                  );
                })}
                {!s.length && (
                  <TableRow>
                    <TableCell colSpan={4}>
                      Adaugă mai întâi preformele oferite de acest furnizor în tabel.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            <Button onClick={i}>Gata · înapoi la furnizori</Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
/** Valoare calculată cu fereastra „din ce se compune”, dacă sunt legăturile (altfel valoarea simplă). */
function CalcMaybe({ links, id, explain, children }) {
  return links ? (
    <CalcValue id={id} explain={explain}>
      {children}
    </CalcValue>
  ) : (
    children
  );
}

export function CapCostPreview({ state: e, cap: t, context: n, links: cl }) {
  let r = null,
    i = '',
    a = null;
  try {
    ((a = inboundCost(e, t)), (r = jarCapCostBreakdown(e, t.id)));
  } catch (e) {
    i = e.message;
  }
  let o = e.products.filter((e) => e.active && e.family === 'jars' && e.capId === t.id);
  return (
    <section className="cap-cost-preview" aria-label="Calcul în timp real capac" aria-live="polite">
      <div className="cap-cost-grid">
        <div>
          <small>Achiziție</small>
          <CalcMaybe links={cl} id="cap-acq" explain={() => explainCapTotal(e, t, cl)}>
            <b>{r ? formatLei(r.acquisition, 4) : 'De completat'}</b>
          </CalcMaybe>
          <span>/ buc</span>
        </div>
        <div>
          <small>Transport până la Focșani</small>
          <CalcMaybe links={cl} id="cap-inbound" explain={() => explainCapTransport(e, t, cl)}>
            <b data-testid="cap-inbound">{a == null ? 'De completat' : formatLei(a, 4)}</b>
          </CalcMaybe>
          <span>/ buc</span>
        </div>
        <div className="cap-cost-total">
          <small>Cost complet capac</small>
          <CalcMaybe links={cl} id="cap-landed" explain={() => explainCapTotal(e, t, cl)}>
            <b data-testid="cap-landed">{r ? formatLei(r.total, 4) : 'De completat'}</b>
          </CalcMaybe>
          <span>/ buc · fără TVA</span>
        </div>
      </div>
      {i && (
        <p className="error-banner" role="alert">
          {i}
        </p>
      )}
      <p className="help-text">
        {t.freightMode === 'included'
          ? 'Transportul este inclus în achiziție; nu se adaugă din nou.'
          : t.freightMode === 'shipment'
            ? 'Transport / bucată = costul livrării în lei ÷ (bucăți / cutie × cutii / palet × paleți livrați).'
            : 'Precizează condiția de transport pentru a calcula totalul.'}
        {' Achiziția rămâne tariful furnizorului. Costul complet se preia automat în borcanele asociate.'}
      </p>
      {!!o.length && (
        <details className="cap-impact">
          <summary>
            {'Prețuri borcane actualizate · '}
            {o.length}
            {o.length === 1 ? ' produs' : ' produse'}
          </summary>
          <p className="help-text">
            {segmentNames[n.segment]}
            {' · '}
            {e.counties.find((e) => e.id === n.county)?.name}
            {' · '}
            {n.delivery === 'exw' ? 'ridicare din fabrică' : 'livrare ' + n.delivery}
            {' · '}
            {n.quantity ?? 1e3}
            {' buc / produs. Prețurile sunt fără TVA.'}
          </p>
          <div>
            {o.map((t) => {
              let r = priceProduct(e, t, n);
              return (
                <div key={t.id} className="cap-impact-row">
                  <span>{t.name}</span>
                  <b>{r.ok ? formatLei(r.net, e.config.rounding) + ' / buc' : r.error}</b>
                </div>
              );
            })}
          </div>
        </details>
      )}
      <p className="help-text">
        Salvează modificările și activează revizia pentru a folosi noile prețuri în ofertele agenților.
        Ofertele deja emise își păstrează prețurile.
      </p>
    </section>
  );
}
export function Tabs({ className: e, orientation: t = 'horizontal', ...n }) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={t}
      orientation={t}
      className={cn('group/tabs flex gap-2 data-[orientation=horizontal]:flex-col', e)}
      {...n}
    />
  );
}
export var tabsListVariants = cva(
  'group/tabs-list inline-flex w-fit items-center justify-center rounded-lg p-[3px] text-muted-foreground group-data-[orientation=horizontal]/tabs:h-9 group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col data-[variant=line]:rounded-none',
  {
    variants: {
      variant: {
        default: 'bg-muted',
        line: 'gap-1 bg-transparent',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);
export function TabsList({ className: e, variant: t = 'default', ...n }) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={t}
      className={cn(
        tabsListVariants({
          variant: t,
        }),
        e,
      )}
      {...n}
    />
  );
}
export function TabsTrigger({ className: e, ...t }) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-2 py-1 text-sm font-medium whitespace-nowrap text-foreground/60 transition-all group-data-[orientation=vertical]/tabs:w-full group-data-[orientation=vertical]/tabs:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 group-data-[variant=default]/tabs-list:data-[state=active]:shadow-sm group-data-[variant=line]/tabs-list:data-[state=active]:shadow-none dark:text-muted-foreground dark:hover:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        'group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-[state=active]:bg-transparent dark:group-data-[variant=line]/tabs-list:data-[state=active]:border-transparent dark:group-data-[variant=line]/tabs-list:data-[state=active]:bg-transparent',
        'data-[state=active]:bg-background data-[state=active]:text-foreground dark:data-[state=active]:border-input dark:data-[state=active]:bg-input/30 dark:data-[state=active]:text-foreground',
        'after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-[orientation=horizontal]/tabs:after:inset-x-0 group-data-[orientation=horizontal]/tabs:after:bottom-[-5px] group-data-[orientation=horizontal]/tabs:after:h-0.5 group-data-[orientation=vertical]/tabs:after:inset-y-0 group-data-[orientation=vertical]/tabs:after:-right-1 group-data-[orientation=vertical]/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-[state=active]:after:opacity-100',
        e,
      )}
      {...t}
    />
  );
}
/**
 * 2.16.0 · Accesoriul implicit la persoane fizice: un reper din Injecție (capac / pompiță pe filet, mâner pe diametru),
 * cu costul lui de acolo; fără reper ales rămâne costul manual de până acum.
 */
function RetailPartCell({ state, locked, kind, standard, label, row, onChange }) {
  let parts = partsForStandard(state, standard, kind),
    id = row?.productId || '';
  return (
    <div className="retail-part-cell">
      <NativeSelect
        label={label + ' din Injecție'}
        disabled={locked}
        value={id}
        options={[
          {
            value: '',
            label: parts.length ? 'Cost manual (fără reper)' : 'Niciun reper potrivit în Injecție',
          },
          ...parts.map((p) => ({ value: p.id, label: partLabel(state, p) })),
          ...(id && !parts.some((p) => p.id === id) ? [{ value: id, label: 'Reper indisponibil' }] : []),
        ]}
        onChange={(v) => onChange({ productId: v || null })}
      />
      {!id && (
        <UnitNumberInput
          label={'Cost ' + label}
          unit="lei / buc"
          disabled={locked}
          value={row?.price ?? null}
          onChange={(v) => onChange({ price: v })}
        />
      )}
    </div>
  );
}

export function RetailAccessoriesPanel({ state: e, edit: t, locked: n }) {
  let state = e,
    r = e.retailAccessories;
  if (!r)
    return (
      <section className="panel panel-pad">
        <p>
          Această versiune păstrează costurile accesoriilor în fiecare produs. Tabelul comun este disponibil
          în revizia nouă.
        </p>
      </section>
    );
  let i = [
      ...new Map(
        [
          ...r.caps.map((e) => e.standard),
          ...e.preforms.map((e) => e.neck),
          ...e.products.filter((e) => e.family === 'hdpe').map((e) => e.neck),
        ]
          .filter((e) => e.trim() && !['105', '105MM'].includes(normalizeNeck(e)))
          .map((e) => [normalizeNeck(e), e]),
      ).values(),
    ],
    a = (e) => {
      for (let t of e.products) (t.family === 'pet' || t.family === 'hdpe') && (t.reviewed = false);
    };
  return (
    <section className="panel retail-accessory-panel">
      <div className="panel-title">
        <div>
          <h2>{'Capace & mânere · persoane fizice'}</h2>
          <p>
            Ce primește implicit flaconul vândut persoanelor fizice: alegi reperul din Injecție (costul lui se
            adaugă fără TVA, fără adaos), iar în ofertă se poate alege altă închidere potrivită (pompiță,
            trigger). Fără reper ales rămâne costul manual.
          </p>
        </div>
      </div>
      <div className="retail-accessory-tables">
        <div>
          <Table className="stable-table">
            <TableHeader>
              <TableRow>
                <TableHead>Standard capac</TableHead>
                <TableHead>Capacul implicit</TableHead>
                <TableHead>Mâner compatibil</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {i.map((e) => (
                <TableRow key={normalizeNeck(e)} data-retail-cap={normalizeNeck(e)}>
                  <TableCell>
                    <b>{formatVolumeText(e)}</b>
                  </TableCell>
                  <TableCell>
                    <RetailPartCell
                      state={state}
                      locked={n}
                      kind="cap"
                      standard={e}
                      label={'Capac ' + formatVolumeText(e)}
                      row={r.caps.find((t) => normalizeNeck(t.standard) === normalizeNeck(e))}
                      onChange={(patch) =>
                        t((t) => {
                          let r = t.retailAccessories.caps.find(
                            (t) => normalizeNeck(t.standard) === normalizeNeck(e),
                          );
                          (r
                            ? Object.assign(r, patch)
                            : t.retailAccessories.caps.push({ standard: e, price: null, ...patch }),
                            a(t));
                        })
                      }
                    />
                  </TableCell>
                  <TableCell>{neckHandleDiameter(e) ? neckHandleDiameter(e) + 'mm' : '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <div>
          <Table className="stable-table">
            <TableHeader>
              <TableRow>
                <TableHead>Mâner</TableHead>
                <TableHead>Mânerul implicit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {r.handles.map((e) => (
                <TableRow key={e.diameter}>
                  <TableCell>
                    <b>{e.diameter}mm</b>
                  </TableCell>
                  <TableCell>
                    <RetailPartCell
                      state={state}
                      locked={n}
                      kind="handle"
                      standard={e.diameter}
                      label={'Mâner ' + e.diameter + 'mm'}
                      row={e}
                      onChange={(patch) =>
                        t((t) => {
                          (Object.assign(
                            t.retailAccessories.handles.find((t) => t.diameter === e.diameter),
                            patch,
                          ),
                            a(t));
                        })
                      }
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="compact-help">
            PCO1810, PCO1881 și 28/410 → 28mm
            <br />
            BRC38 → 38mm · BRC48 → 48mm
          </p>
          <p className="compact-help">
            La borcane, capacul este inclus pentru toate categoriile: se alege în fișa borcanului (un reper
            din Injecție sau un capac din „Capace de borcane”).
          </p>
        </div>
      </div>
    </section>
  );
}
export var preformNeckGramsKey = (e) => normalizeStandardKey(e.neck) + ':' + e.grams,
  comparePreformsByNeckGrams = (e, t) =>
    normalizeStandardKey(e.neck).localeCompare(normalizeStandardKey(t.neck), 'ro', {
      numeric: true,
    }) || e.grams - t.grams;

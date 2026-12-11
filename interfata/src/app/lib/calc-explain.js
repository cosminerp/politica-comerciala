import { formatNumber } from './format';
import { flash, flashLabel } from './focus';
import { inboundCost } from '../engine/pricing';

// 2.24.0 · Explicațiile valorilor calculate (pentru <CalcValue>): din ce se compune valoarea și legătura spre căsuța
// fiecărei valori care o influențează. Legăturile: { label, page, target } (altă pagină) sau { label, run } (aici).

export var nf = (v, d = 2) => (v == null || !Number.isFinite(v) ? '—' : formatNumber(v, d));
export var cur = (c) => (c === 'EUR' ? '€' : 'lei');

export var LINK = {
  fx: () => ({ label: 'Curs euro · Cheltuieli', page: 'expenses', target: { tab: 'general', cost: 'fx' } }),
  expense: (tab, cost, label, family) => ({
    label,
    page: 'expenses',
    target: { tab, cost, ...(family ? { family } : {}) },
  }),
  staff: (family) => ({
    label: 'Salariu și bonuri · Personal',
    page: 'expenses',
    target: { tab: 'staff', cost: 'salary', ...(family ? { family } : {}) },
  }),
  energy: (family) => ({
    label: 'Tariful energiei',
    page: 'expenses',
    target: { tab: 'energy', cost: 'electricity', ...(family ? { family } : {}) },
  }),
  machine: (id, field, label = 'Fișa utilajului') =>
    id && { label, page: 'machines', target: { machineId: id, ...(field ? { field } : {}) } },
  group: (id, label = 'Familia de utilaje') => id && { label, page: 'machines', target: { groupId: id } },
  pallex: () => ({
    label: 'Pallex · preț pe palet (Transport · costuri)',
    page: 'expenses',
    target: { tab: 'freight', fieldLabel: 'Pallex · preț pe palet' },
  }),
  flexPallex: () => ({
    label: 'Pallex flexibile (Transport · costuri)',
    page: 'expenses',
    target: { tab: 'freight', fieldLabel: 'Preț Pallex pe palet (flexibile)' },
  }),
  flexPallet: (famId, label = 'Kg pe palet · Transport · cantități') => ({
    label,
    page: 'expenses',
    target: { tab: 'loads', flexPallet: famId },
  }),
  packaging: (cost, label = 'Ambalaje · tarife comune') => ({
    label,
    page: 'expenses',
    target: { tab: 'packaging', cost },
  }),
  product: (id, label = 'Fișa produsului') => ({ label, page: 'costs', target: { productId: id } }),
  /** Câmpul cu eticheta dată, în fereastra deschisă (după închiderea ferestrei de calcul). */
  field: (label, fieldLabel) => ({ label, run: () => flashLabel(fieldLabel, undefined, 120) }),
  /** Un element din pagina / fereastra de dedesubt, evidențiat, cu cursorul în căsuța lui. */
  here: (label, selector) => ({ label, run: () => flash(selector, true) }),
  run: (label, fn) => ({ label, run: fn }),
};

export var fxRow = (state, used = true) =>
  used && {
    label: 'Curs euro',
    value: nf(state.config?.fx, 4) + ' lei / €',
    links: [LINK.fx()],
  };

var MODE = { included: 'Inclus în preț', shipment: 'Separat (costul cursei)', unknown: 'De precizat' };

/**
 * Transportul până la Focșani pe bucată (capace de borcan, oferta unei preforme): costul cursei (× curs) ÷ bucățile
 * din cursă. `links`: { mode, freight, units, boxes, pallets, count } — unde se modifică fiecare valoare.
 */
export function explainInbound(state, t, links = {}) {
  let value = null,
    error = '';
  try {
    value = inboundCost(state, t);
  } catch (e) {
    error = e.message;
  }
  let rows = [{ label: 'Transport până la Focșani', value: MODE[t.freightMode] || '—', links: [links.mode] }],
    formula = '';
  if (t.freightMode === 'shipment') {
    let eur = t.freightCurrency === 'EUR',
      oct = !!t.octabinSize,
      per = oct
        ? (t.unitsPerBox || 0) * (t.octabinsPerShipment || 0)
        : (t.unitsPerBox || 0) * (t.boxesPerPallet || 0) * (t.palletsPerShipment || 0);
    rows.push({
      label: 'Costul cursei',
      value: t.freight == null ? 'de completat' : nf(t.freight, 2) + ' ' + cur(t.freightCurrency),
      links: [links.freight],
    });
    eur && rows.push(fxRow(state));
    if (oct)
      rows.push(
        { label: 'Bucăți într-un octabin', value: nf(t.unitsPerBox, 0), links: [links.units] },
        { label: 'Octabine în cursă', value: nf(t.octabinsPerShipment, 0), links: [links.count] },
      );
    else
      rows.push(
        { label: 'Bucăți / cutie', value: nf(t.unitsPerBox, 0), links: [links.units] },
        { label: 'Cutii / palet', value: nf(t.boxesPerPallet, 0), links: [links.boxes] },
        { label: 'Paleți în livrare', value: nf(t.palletsPerShipment, 0), links: [links.pallets] },
      );
    rows.push({ label: 'Bucăți în cursă', value: nf(per, 0), detail: 'calculat din valorile de mai sus' });
    formula =
      'Transport / bucată = costul cursei' +
      (eur ? ' × curs' : '') +
      ' ÷ ' +
      (oct ? '(bucăți / octabin × octabine)' : '(bucăți / cutie × cutii / palet × paleți)');
  } else if (t.freightMode === 'included')
    formula = 'Transportul este inclus în prețul de achiziție: 0 lei pe bucată.';
  return {
    value: value == null ? null : nf(value, 6) + ' lei / buc',
    formula,
    rows,
    missing: error ? [{ label: error, link: inboundErrorLink(error, links) }] : [],
  };
}

function inboundErrorLink(m, links) {
  m = m.toLowerCase();
  return (
    (/curs/.test(m) && LINK.fx()) ||
    (/precizează|inclus sau separat/.test(m) && links.mode) ||
    (/costul transportului/.test(m) && links.freight) ||
    (/octabine/.test(m) && links.count) ||
    (/bucățile|octabin/.test(m) && links.units) ||
    (/ambalajele pe palet|cutiile/.test(m) && links.boxes) ||
    (/paleț/.test(m) && links.pallets) ||
    links.mode ||
    null
  );
}

/** Costul paletului complet (palet + taxa pe lemn + stretch cu taxa), cu valorile din Ambalaje. */
export function palletLotRows(c) {
  let tax = c.packagingTax ?? 0;
  return [
    { label: 'Palet', value: nf(c.palletPrice ?? 0, 2) + ' lei', links: [LINK.packaging('palletPrice')] },
    {
      label: 'Taxa pe lemnul paletului',
      value: nf((c.palletKg ?? 0) * tax, 2) + ' lei',
      detail: nf(c.palletKg ?? 0, 1) + ' kg × ' + nf(tax, 2) + ' lei/kg',
      links: [
        LINK.packaging('palletKg', 'Greutate palet'),
        LINK.packaging('packagingTax', 'Taxa de ambalaj'),
      ],
    },
    {
      label: 'Stretch (cu taxa)',
      value: nf(((c.stretchGrams ?? 0) / 1e3) * ((c.stretchPriceKg ?? 0) + tax), 2) + ' lei',
      detail:
        nf(c.stretchGrams ?? 0, 0) +
        ' g × (' +
        nf(c.stretchPriceKg ?? 0, 2) +
        ' lei/kg + ' +
        nf(tax, 2) +
        ' lei/kg taxă)',
      links: [
        LINK.packaging('stretchGrams', 'Consum stretch'),
        LINK.packaging('stretchPriceKg', 'Preț stretch'),
      ],
    },
  ];
}

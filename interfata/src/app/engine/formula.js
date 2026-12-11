import { roNumberFormat } from '../../lib/intl.js';
import { getSupplierFreightMode } from './suppliers';

export function roundMoney(e, t = 2) {
  if (!Number.isFinite(e) || !Number.isInteger(t) || t < 0 || t > 6)
    throw Error('Valoare monetară invalidă.');
  let n = 10 ** t;
  return Math.round((e + 2 ** -52) * n) / n;
}
export var DEFAULT_PALLEX_BANDS = [
  {
    maxVolumeMl: 500,
    trays: 20,
  },
  {
    maxVolumeMl: 1e3,
    trays: 17,
  },
  {
    maxVolumeMl: 2e3,
    trays: 12,
  },
  {
    maxVolumeMl: 5e3,
    trays: 7,
  },
  {
    maxVolumeMl: null,
    trays: 5,
  },
];
export function formatVolume(e) {
  return e == null
    ? '—'
    : roNumberFormat(undefined, 3).format(e >= 1e3 ? e / 1e3 : e) + (e >= 1e3 ? 'L' : 'ml');
}
export function migrateTransportPolicy(e) {
  if (e.transportPolicy) return e;
  let t = structuredClone(e);
  ((t.transportPolicy = {
    version: 1,
    pallexPrice: 550,
    pallexBands: structuredClone(DEFAULT_PALLEX_BANDS),
  }),
    (t.config.tirCapacityFactor = 2.2));
  for (let e of t.products) e.reviewed = false;
  return t;
}
export var findPackagingRow = (e, t) =>
    e.packagingCatalog?.rows.find((e) => e.family === t.family && e.volumeMl === t.volumeMl),
  resolvePackagingMode = (e, t) => t ?? e.defaultPackaging ?? (e.packaging === 'tray' ? 'tray' : 'bag');
export function getTruckUnits(e, t, n) {
  return findPackagingRow(e, t)?.truckUnits?.[n] ?? t.truckUnits;
}
export function getTirUnits(e, t, n, r = e.config) {
  let i = findPackagingRow(e, t)?.tirUnits?.[n];
  if (i != null) return i;
  let a = getTruckUnits(e, t, n);
  return a == null ? null : Math.floor(a * r.tirCapacityFactor);
}
export function getPallexPacks(e, t, n) {
  if (t.pallexPacks?.[n] != null) return t.pallexPacks[n];
  let r =
    t.pallexPacks?.tray ??
    e.transportPolicy?.pallexBands.find((e) => e.maxVolumeMl == null || t.volumeMl <= e.maxVolumeMl)?.trays;
  return r == null ? null : r * (n === 'mini' ? 3 : 1);
}
export function getPalletUnits(e, t, n) {
  let r = findPackagingRow(e, t);
  if (r && n !== 'bag') {
    let t = getPallexPacks(e, r, n),
      i = r[n];
    return t != null && i != null ? t * i : null;
  }
  return (
    r?.pallexBagUnits ??
    r?.palletUnits?.[n] ??
    t.unitsPerPallet ??
    {
      ...e.config,
      ...e.expenseOverrides?.[t.family],
    }.unitsPallet
  );
}
export var requireTransportValue = (e, t) => {
  if (e == null || !Number.isFinite(e) || e <= 0)
    throw Error('Completează ' + t + ' în Cheltuieli → Transport · cantități.');
  return e;
};
export function transportCostPerUnit(e, t, n, r, i, a, o) {
  if (r === 'pallex') {
    let n = requireTransportValue(getPalletUnits(e, t, a), 'capacitatea pe palet'),
      r = o == null ? n : requireTransportValue(o, 'cantitatea livrată');
    return (e.transportPolicy.pallexPrice * Math.ceil(r / n)) / r;
  }
  return r === 'tir'
    ? (i * n.tirKm) / requireTransportValue(getTirUnits(e, t, a, n), 'capacitatea TIR-ului')
    : (i * n.truckKm * n.truckReturn) /
        requireTransportValue(getTruckUnits(e, t, a), 'capacitatea camionului');
}
export var FORMULA_TEST_VALUES = {
    material: 1,
    material_net: 0.95,
    rebuturi: 0.03,
    transport_intrare: 0.02,
    productie: 0.3,
    salarii: 0.1,
    bonuri: 0.02,
    energie: 0.13,
    indirecte_productie: 0.05,
    ambalare: 0.1,
    capac: 0.2,
    indirecte: 0.1,
    profit: 0.1,
    rebut: 1.03,
    achizitie: 1,
    gramaj: 30,
    curs: 5,
  },
  addScaledParts = (e, t, n = 1) => {
    let r = {
      ...e,
    };
    for (let [e, i] of Object.entries(t)) r[e] = (r[e] || 0) + i * n;
    return r;
  },
  scaleParts = (e, t) => Object.fromEntries(Object.entries(e).map(([e, n]) => [e, n * t]));
export function parseCostFormula(e, t, n) {
  let r = e.trim();
  if (!r || r.length > 500) throw Error('Formula trebuie să aibă între 1 și 500 de caractere.');
  let i = r.match(/[a-z_]+|\d+(?:\.\d+)?|[()+*/-]/g) || [];
  if (i.join('') !== r.replace(/\s/g, ''))
    throw Error('Formula acceptă variabile, numere, paranteze și + − × /.');
  let a = 0,
    o = () => {
      let e = i[a++];
      if (e === '(') {
        let e = c();
        if (i[a++] !== ')') throw Error('Paranteze incomplete.');
        return e;
      }
      if (e === '-') {
        let e = o();
        return {
          value: -e.value,
          parts: scaleParts(e.parts, -1),
        };
      }
      if (e === '+') return o();
      if (e && /^\d/.test(e))
        return {
          value: Number(e),
          parts: {},
        };
      if (e && Object.hasOwn(t, e))
        return {
          value: t[e],
          parts: n?.[e] || {},
        };
      throw Error(`Variabilă necunoscută: ${e || 'sfârșit de formulă'}.`);
    },
    s = () => {
      let e = o();
      for (; i[a] === '*' || i[a] === '/';) {
        let t = i[a++],
          r = o();
        if (t === '/' && r.value === 0) throw Error('Împărțire la zero.');
        if (
          n &&
          ((Object.keys(e.parts).length && Object.keys(r.parts).length) ||
            (t === '/' && Object.keys(r.parts).length))
        )
          throw Error('Formula neliniară nu permite defalcarea exactă a costurilor.');
        e =
          t === '*'
            ? {
                value: e.value * r.value,
                parts: addScaledParts(scaleParts(e.parts, r.value), scaleParts(r.parts, e.value)),
              }
            : {
                value: e.value / r.value,
                parts: scaleParts(e.parts, 1 / r.value),
              };
      }
      return e;
    },
    c = () => {
      let e = s();
      for (; i[a] === '+' || i[a] === '-';) {
        let t = i[a++],
          n = s(),
          r = t === '+' ? 1 : -1;
        e = {
          value: e.value + r * n.value,
          parts: addScaledParts(e.parts, n.parts, r),
        };
      }
      return e;
    },
    l = c();
  if (a !== i.length || !Number.isFinite(l.value) || l.value < 0)
    throw Error('Formula nu produce un cost valid.');
  return l;
}
export function evaluateFormula(e, t) {
  return parseCostFormula(e, t).value;
}
export function evaluateFormulaBreakdown(e, t, n) {
  return parseCostFormula(e, t, n);
}
export function mergeFormulaInputs(e, t) {
  return [
    ...new Map([...(e.formulaInputs || []), ...(t.formulaInputs || [])].map((e) => [e.key, e])).values(),
  ];
}
export function validateFormula(e, t = [], n = false) {
  if (new Set(t.map((e) => e.key)).size !== t.length) throw Error('Variabile suplimentare duplicate.');
  if (n && !/\bcapac\b/.test(e)) throw Error('Formula borcanelor trebuie să includă capacul.');
  let r = {
    ...FORMULA_TEST_VALUES,
    ...Object.fromEntries(t.map((e) => [e.key, e.value ?? 1])),
  };
  if (
    (evaluateFormula(e, r),
    n &&
      evaluateFormula(e, {
        ...r,
        capac: 2,
      }) <=
        evaluateFormula(e, {
          ...r,
          capac: 1,
        }))
  )
    throw Error('Capacul trebuie să contribuie pozitiv la prețul borcanului.');
  for (let t of [0.1, 2, 10])
    evaluateFormula(
      e,
      Object.fromEntries(
        Object.entries(r).map(([e, n]) => [
          e,
          ['profit', 'indirecte', 'rebut', 'curs', 'gramaj'].includes(e) ? n : n * t,
        ]),
      ),
    );
}
export var octabinSizeFactor = (e) => (e === 'small' ? 2 : 1),
  octabinStackLevels = (e) => 2 * octabinSizeFactor(e),
  defaultOctabinsPerShipment = (e) => 26 * octabinStackLevels(e),
  octabinSizeForNeck = (e) => (/\b105\s*(?:mm)?\b/i.test(e) ? 'small' : 'large'),
  getOctabinSize = (e) => e.octabinSize ?? octabinSizeForNeck(e.neck);

/**
 * Octabinele dintr-o cursă când se schimbă tipul octabinului: același spațiu în camion (1 mare = 2 mini).
 * Mare -> mini dublează, mini -> mare înjumătățește (rotunjit în sus: marfa nu încape în mai puțin spațiu);
 * rezultatul rămâne între 1 și capacitatea camionului pentru noul tip. Merge în ambele sensuri, de oricâte ori.
 */
export function convertOctabins(count, from, to) {
  if (count == null || from === to) return count;
  let v = (count * octabinStackLevels(to)) / octabinStackLevels(from);
  return Math.min(Math.max(1, Math.ceil(v - 1e-9)), defaultOctabinsPerShipment(to));
}
export function migratePreformLogistics(e) {
  if (e.preformLogisticsVersion === 1) return e;
  let t = structuredClone(e);
  t.preformLogisticsVersion = 1;
  for (let e of t.suppliers) e.freightMode = getSupplierFreightMode(e);
  for (let e of t.preformOffers || [])
    !e.inheritShipping &&
      e.freightMode === 'unknown' &&
      getSupplierFreightMode(t.suppliers.find((t) => t.id === e.supplierId)) !== 'unknown' &&
      (e.inheritShipping = true);
  for (let e of t.preforms)
    ((e.octabinSize = getOctabinSize(e)), (e.stackLevels = octabinStackLevels(e.octabinSize)));
  for (let e of t.preformOffers || [])
    !e.inheritShipping && e.octabinsPerShipment == null && (e.octabinsPerShipment = e.palletsPerShipment);
  for (let e of t.products) (e.family === 'pet' || e.family === 'jars') && (e.reviewed = false);
  return t;
}

import { lenient, lenientMissing } from './lenient';
import { roNumberFormat } from '../../lib/intl.js';
import { z } from 'zod';
import {
  getProductGrams,
  getProductNeck,
  getRetailAccessoryPrices,
  neckHandleDiameter,
  normalizeNeck,
  getSupplierFreightMode,
  getSupplierRate,
  isManualSupplierSelection,
  isPreformFamily,
  migrateRetailAccessories,
  normalizeStandardKey,
  resolveOfferPrice,
  retailAccessoryInclusion,
  supplierDisplayName,
} from './suppliers';
import { formatVolumeText } from '../lib/format';
import { purchaseUnitCost } from './purchase';
import { colorBase, priceSource } from './variants';
import {
  CLOSURE_FAMILIES,
  DEFAULT_CLOSURE_FORMULA,
  closureFreight,
  closureExtraCosts,
  closureMaterialCost,
  closurePacking,
  closurePackagingCost,
  closurePackagingParts,
  closureProduction,
  closurePurchaseCost,
  closureSettingsFor,
  closureKind,
  closureStandardKey,
  standardKey,
} from './closures';
import {
  DEFAULT_FLEX_FORMULA,
  flexCost,
  flexFamily,
  flexFreight,
  flexFreightInfo,
  flexGeometry,
  flexSettingsFor,
  flexStageLabels,
  flexPublic,
  flexUnits,
  requireFlexFamily,
  flexEffectiveConfig,
  flexPriceBase,
  FLEX_FAMILY,
  tierSegment,
} from './flex';
import { productRecipeId, recipeEurKg } from './recipes';
import { groupAverage, unitRate } from './machine-groups';
import {
  packagingModeSchema,
  quantityMarkupRate,
  quoteConditionsSchema,
  resolveProductionRule,
  unitSchema,
} from './schemas';
import {
  defaultOctabinsPerShipment,
  evaluateFormula,
  evaluateFormulaBreakdown,
  formatVolume,
  getOctabinSize,
  getPalletUnits,
  mergeFormulaInputs,
  migratePreformLogistics,
  migrateTransportPolicy,
  octabinStackLevels,
  resolvePackagingMode,
  roundMoney,
  transportCostPerUnit,
} from './formula';
import {
  buildPackagingCatalogRow,
  defaultPackagingMode,
  findPackagingRowForProduct,
  isCatalogPackagedProduct,
  migratePackagingCorrelation,
  migratePackagingReference,
  migrateTrayNoSleeve,
  packagingModeOptions,
  requirePackagingValue,
  resolvePackingSpec,
  usesPackagingCatalog,
  withDerivedPackagingPrices,
} from './packaging-catalog';

export function packingCost(e, t, n, r, i, a) {
  let o = resolvePackingSpec(e, t, r);
  if (!o) return null;
  (i != null && (o.unitsPerPallet = i), (n = withDerivedPackagingPrices(e, n)));
  let s = findPackagingRowForProduct(e, t),
    c = requirePackagingValue(
      o.units,
      'bucățile în ' + o.label + ' pentru volumul ' + formatVolume(t.volumeMl),
      true,
    ),
    l = requirePackagingValue(n.packagingTax, 'taxa pe kilogram de ambalaj'),
    u = {},
    d = 0;
  if (o.mode === 'bag') {
    let e = requirePackagingValue(s?.bagGrams ?? n.bagGrams, 'greutatea sacului / husei') / 1e3;
    ((u['Sac / husă'] =
      (e * requirePackagingValue(n.bagPriceKg, 'prețul pe kilogram al sacului / husei')) / c),
      (d += e / c));
  } else {
    let t = o.mode === 'mini',
      r =
        requirePackagingValue(
          t ? (s?.miniTrayGrams ?? n.miniTrayGrams) : (s?.trayGrams ?? n.trayGrams),
          t ? 'greutatea tăviței mini' : 'greutatea tăviței standard',
        ) / 1e3;
    ((u[t ? 'Tăviță mini' : 'Tăviță standard'] =
      requirePackagingValue(
        t ? n.miniTrayPrice : n.trayPrice,
        t ? 'prețul tăviței mini' : 'prețul tăviței standard',
      ) / c),
      (d += r / c));
    let i = requirePackagingValue(o.unitsPerPallet, 'bucățile pe palet', true);
    if (i < c) throw Error('Bucățile pe palet nu pot fi mai puține decât cele pe tăviță.');
    let l = a == null ? i : requirePackagingValue(a, 'cantitatea livrată', true) / Math.ceil(a / i),
      f = requirePackagingValue(n.stretchGrams, 'stretchul consumat pe palet') / 1e3,
      p = requirePackagingValue(n.palletKg, 'greutatea paletului');
    if (
      ((u.Stretch = (f * requirePackagingValue(n.stretchPriceKg, 'prețul stretchului')) / l),
      (u.Palet = requirePackagingValue(n.palletPrice, 'prețul paletului') / l),
      (d += (f + p) / l),
      t)
    ) {
      let t =
        requirePackagingValue(
          e.petCatalogVersion === 1 ? e.config.shrinkGrams : (s?.shrinkGrams ?? n.shrinkGrams),
          'folia termocontractibilă consumată pe tăviță mini',
        ) / 1e3;
      ((u['Folie termocontractibilă'] =
        (t * requirePackagingValue(n.shrinkPriceKg, 'prețul foliei termocontractibile')) / c),
        (d += t / c));
    } else if (!e.packagingCatalog?.standardTrayNoSleeve && s?.traySleeveGrams) {
      let e = requirePackagingValue(s.traySleeveGrams, 'husa tăviței standard') / 1e3;
      ((u['Husă tăviță standard'] =
        (e * requirePackagingValue(n.bagPriceKg, 'prețul pe kilogram al husei')) / c),
        (d += e / c));
    }
  }
  return (
    (u['Taxe ambalaje'] = d * l),
    {
      spec: o,
      parts: u,
      total: Object.values(u).reduce((e, t) => e + t, 0),
    }
  );
}
export var uniquePositiveInteger = (e) => {
  let t = e.filter((e) => e != null && Number.isInteger(e) && e > 0);
  return t.length && new Set(t).size === 1 ? t[0] : null;
};
export function seedPackagingCatalog(e) {
  e.packagingCatalog ??= {
    version: 1,
    rows: [],
  };
  for (let t of e.products.filter(isCatalogPackagedProduct)) {
    if (
      !t.volumeMl ||
      e.packagingCatalog.rows.some((e) => e.family === t.family && e.volumeMl === t.volumeMl)
    )
      continue;
    let n = e.products.filter(
      (e) => isCatalogPackagedProduct(e) && e.family === t.family && e.volumeMl === t.volumeMl,
    );
    e.packagingCatalog.rows.push(
      e.packagingCatalog.referenceVersion === 1 && ['pet', 'jars'].includes(t.family)
        ? buildPackagingCatalogRow(e, t.family, t.volumeMl)
        : {
            family: t.family,
            volumeMl: t.volumeMl,
            bag: uniquePositiveInteger(
              n.filter((e) => e.packaging === 'bag' || e.packagingFlags?.bag).map((e) => e.packUnits),
            ),
            tray: uniquePositiveInteger(
              n
                .filter((e) => e.packaging === 'tray' || e.packagingFlags?.tray)
                .map((e) => e.trayUnits ?? e.packUnits),
            ),
            mini: null,
          },
    );
  }
  e.packagingCatalog.rows.sort((e, t) => e.volumeMl - t.volumeMl);
}
export function migrateState(e) {
  if (e.packagingCatalog)
    return migrateRetailAccessories(
      migratePreformLogistics(
        migrateTrayNoSleeve(
          migrateTransportPolicy(migratePackagingCorrelation(migratePackagingReference(e))),
        ),
      ),
    );
  let t = structuredClone(e);
  seedPackagingCatalog(t);
  for (let e of t.products.filter(isCatalogPackagedProduct))
    ((e.defaultPackaging = defaultPackagingMode(e)), (e.reviewed = false));
  return migrateRetailAccessories(
    migratePreformLogistics(
      migrateTrayNoSleeve(migrateTransportPolicy(migratePackagingCorrelation(migratePackagingReference(t)))),
    ),
  );
}
export var requireValue = (e, t, n = false) => {
  if (e == null || !Number.isFinite(e) || e < 0 || (n && e <= 0)) {
    let z = lenientMissing(e, t, n);
    if (z != null) return z;
    throw Error(`Completează ${t}.`);
  }
  return e;
};
export function inboundCost(e, t) {
  if (t.freightMode === 'unknown')
    throw Error('Precizează dacă transportul până la Focșani este inclus sau separat.');
  if (t.freightMode === 'included') return 0;
  if (t.octabinSize) {
    let n = defaultOctabinsPerShipment(t.octabinSize),
      r = t.octabinsPerShipment ?? n;
    if (!Number.isInteger(r) || r <= 0 || r > n)
      throw Error(`Introdu între 1 și ${n} octabine în această cursă.`);
    let i = requireValue(t.unitsPerBox, 'bucățile într-un octabin', true);
    if (!Number.isInteger(i)) throw Error('Bucățile într-un octabin trebuie să fie un număr întreg.');
    return (
      (requireValue(t.freight, 'costul transportului până la Focșani') *
        (t.freightCurrency === 'EUR' ? requireValue(e.config.fx, 'cursul EUR/RON', true) : 1)) /
      (i * r)
    );
  }
  let n = requireValue(t.unitsPerBox, 'bucățile pe ambalaj', true),
    r = requireValue(t.boxesPerPallet, 'ambalajele pe palet', true);
  if (![n, r, t.palletsPerShipment, t.stackLevels].every((e) => Number.isInteger(e) && Number(e) > 0))
    throw Error('Bucățile, cutiile și paleții trebuie să fie numere întregi pozitive.');
  let i = n * r,
    a = requireValue(t.palletsPerShipment, 'paleții efectiv transportați', true);
  if (a > 26 * t.stackLevels)
    throw Error(
      `Capacitatea acestui transport este de ${26 * t.stackLevels} paleți. Folosește cantitatea unei curse.`,
    );
  return (
    (requireValue(t.freight, 'costul transportului până la Focșani') *
      (t.freightCurrency === 'EUR' ? requireValue(e.config.fx, 'cursul EUR/RON', true) : 1)) /
    (i * a)
  );
}
export function jarCapCostBreakdown(e, t) {
  return batchMemo('caps', e, t, () => computeJarCapCost(e, t));
}
function computeJarCapCost(e, t) {
  let n = e.caps.find((e) => e.id === t);
  if (!n) throw Error('Selectează capacul borcanului.');
  let r =
      requireValue(n.unitPrice, 'prețul de achiziție al capacului') *
      (n.currency === 'EUR' ? requireValue(e.config.fx, 'cursul EUR/RON', true) : 1),
    i = inboundCost(e, n);
  return {
    acquisition: r,
    transport: i,
    total: r + i,
  };
}
export function jarCapCost(e, t) {
  return jarCapCostBreakdown(e, t).total;
}
// Memorie pentru calculul în lot (același catalog, multe produse): costul unei preforme și al unui capac
// depinde doar de ediție și de identificator, deci se calculează o singură dată pe lot.
let pricingBatch = null;
export function withPricingBatch(state, fn) {
  if (pricingBatch) return fn();
  pricingBatch = { state, preforms: new Map(), caps: new Map(), accessories: new Map() };
  try {
    return fn();
  } finally {
    pricingBatch = null;
  }
}
function batchMemo(kind, state, id, compute) {
  if (!pricingBatch || pricingBatch.state !== state) return compute();
  let map = pricingBatch[kind],
    hit = map.get(id);
  if (!hit) {
    try {
      hit = { value: compute() };
    } catch (error) {
      hit = { error };
    }
    map.set(id, hit);
  }
  if (hit.error) throw hit.error;
  return hit.value;
}
// 2.16.0 · Accesoriile din Injecție (capace, mânere, pompițe, triggere) puse pe flacoane și borcane.
// Costul unui reper pus pe flacon = costul lui direct din Injecție: formula reperului fără indirectele generale și
// fără profit (cumpărat: prețul de achiziție; fabricat: material + producție + ambalare). Borcanul îl preia în
// variabila „capac”; la persoane fizice se adaugă după adaos, ca până acum.
export function accessoryCost(e, id) {
  return batchMemo('accessories', e, id, () => {
    let p = (e.products || []).find((x) => x.id === id);
    if (!p || !CLOSURE_FAMILIES.includes(p.family)) throw Error('Reperul ales din Injecție nu mai există.');
    if (!p.active) throw Error('Reperul „' + p.name + '” din Injecție este inactiv.');
    let r = computePrice(e, p, { county: '', segment: 'distributor', delivery: 'exw', quantity: 1e3 }, true);
    if (!r.ok) throw Error('Costul reperului „' + p.name + '” din Injecție: ' + r.error);
    return evaluateFormula(r.formula, { ...r.variables, indirecte: 0, profit: 0 });
  });
}

/** Închiderile din Injecție care se potrivesc pe filetul flaconului (capace, pompițe, triggere; fără mânere). */
var fittingCache = new WeakMap();
export function fittingClosures(e, t) {
  let key = standardKey(getProductNeck(e, t));
  if (!key) return [];
  // O singură trecere prin produse pentru fiecare listă de produse (aceeași ediție => aceleași grupe pe filet).
  let byKey = fittingCache.get(e.products || []);
  if (!byKey) {
    byKey = new Map();
    for (let p of e.products || [])
      if (p.active && CLOSURE_FAMILIES.includes(p.family) && closureKind(p) !== 'handle') {
        let k = closureStandardKey(p);
        byKey.has(k) ? byKey.get(k).push(p) : byKey.set(k, [p]);
      }
    e.products && fittingCache.set(e.products, byKey);
  }
  return byKey.get(key) || [];
}

/**
 * Accesoriile PF ale flaconului: capacul implicit al standardului (sau închiderea aleasă în ofertă) și mânerul
 * diametrului. Fiecare vine dintr-un reper din Injecție, dacă e legat; altfel din costul vechi din „Capace & mânere PF”.
 */
export function retailAccessoryLinks(e, t, chosen) {
  let neck = getProductNeck(e, t),
    ra = e.retailAccessories,
    capRow = ra?.caps.find((x) => normalizeNeck(x.standard) === normalizeNeck(neck)),
    dia = neckHandleDiameter(neck),
    handleRow = dia ? ra?.handles.find((x) => x.diameter === dia) : null,
    legacy = getRetailAccessoryPrices(e, t);
  if (chosen) {
    let p = (e.products || []).find((x) => x.id === chosen);
    if (!p || !p.active || !CLOSURE_FAMILIES.includes(p.family))
      throw Error('Închiderea aleasă nu mai există în Injecție.');
    if (closureKind(p) === 'handle' || closureStandardKey(p) !== standardKey(neck))
      throw Error('Închiderea „' + p.name + '” nu se potrivește pe filetul flaconului.');
  }
  return {
    chosen: !!chosen,
    capId: chosen || capRow?.productId || null,
    handleId: handleRow?.productId || null,
    legacyCap: legacy.cap,
    legacyHandle: legacy.handle,
  };
}

export function preformCost(e, t) {
  return batchMemo('preforms', e, t, () => computePreformCost(e, t));
}
function computePreformCost(e, t) {
  let n = e.preforms.find((e) => e.id === t);
  if (!n) throw Error('Selectează preforma.');
  if (e.schemaVersion === 2) {
    let t = selectPreformOffer(e, n);
    if (!t.selected) throw Error(t.error);
    return t.selected;
  }
  let r = e.suppliers.find((e) => e.id === n.supplierId),
    i = requireValue(n.eurKg ?? getSupplierRate(r, n.neck), 'prețul preformei în €/kg', true),
    a = n.grams * i,
    o = inboundCost(e, n);
  return {
    eur1000: a,
    inboundUnit: o,
    netUnit: (a * e.config.fx) / 1e3 + o,
    grams: n.grams,
    supplier: r?.name || '',
  };
}
export function preformOfferPrice(e, t, n) {
  let r = resolveOfferPrice(
      e.suppliers.find((e) => e.id === n.supplierId),
      t.neck,
      n,
    ),
    i = r.source !== 'own';
  if (r.price == null) return null;
  let a = requireValue(r.price, 'prețul furnizorului', true),
    { basis: o, currency: s } = r,
    c = a * (o === 'kg' ? t.grams : 1);
  return {
    eur1000: s === 'EUR' ? c : c / requireValue(e.config.fx, 'cursul EUR/RON', true),
    raw1000: c,
    currency: s,
    basis: o,
    price: a,
    usesDefault: i,
    usesStandard: r.source === 'standard',
  };
}
export function resolveOfferLogistics(e, t, n) {
  let r = e.suppliers.find((e) => e.id === n.supplierId),
    i = {
      ...t,
      ...n,
      unitsPerBox: n.unitsPerBox ?? t.unitsPerBox,
      boxesPerPallet: n.boxesPerPallet ?? t.boxesPerPallet,
      ...(n.inheritShipping
        ? {
            freightMode: getSupplierFreightMode(r),
            freight: r?.freight ?? null,
            freightCurrency: r?.freightCurrency || 'EUR',
            palletsPerShipment: r?.palletsPerShipment ?? t.palletsPerShipment,
            stackLevels: r?.stackLevels ?? 2,
          }
        : {}),
    };
  if (e.preformLogisticsVersion === 1) {
    let r = e.preformCatalogVersion === 1 ? (n.octabinSize ?? getOctabinSize(t)) : getOctabinSize(t);
    return {
      ...i,
      unitsPerBox: e.preformCatalogVersion === 1 ? n.unitsPerBox : t.unitsPerBox,
      octabinSize: r,
      boxesPerPallet: 1,
      stackLevels: octabinStackLevels(r),
      octabinsPerShipment: n.inheritShipping
        ? defaultOctabinsPerShipment(r)
        : (n.octabinsPerShipment ?? defaultOctabinsPerShipment(r)),
    };
  }
  let { octabinSize: a, octabinsPerShipment: o, ...s } = i;
  return s;
}
export function rankPreformOffers(e, t) {
  if (pricingBatch && pricingBatch.state === e) {
    let map = (pricingBatch.ranks ??= new Map()),
      hit = map.get(t);
    return hit || (map.set(t, (hit = computeRankPreformOffers(e, t))), hit);
  }
  return computeRankPreformOffers(e, t);
}
function computeRankPreformOffers(e, t) {
  let n = (e) => e.trim().toLowerCase().replace(/\s+/g, ''),
    r = new Set(
      e.preforms
        .filter((e) => n(e.neck) === n(t.neck) && e.grams === t.grams && n(e.color) === n(t.color))
        .map((e) => e.id),
    ),
    i = [],
    a = [];
  for (let n of e.preformOffers || []) {
    let o = e.suppliers.find((e) => e.id === n.supplierId);
    if (!n.active || !r.has(n.preformId) || !o || o.active === false) continue;
    let s = e.preforms.find((e) => e.id === n.preformId),
      c = 'price';
    try {
      let r = preformOfferPrice(e, s, n);
      if (!r) throw Error('Completează tariful acestei preforme sau tariful preluat de la furnizor.');
      c = 'shipping';
      let a = inboundCost(e, resolveOfferLogistics(e, s, n));
      i.push({
        eur1000: r.eur1000,
        inboundUnit: a,
        netUnit: (r.eur1000 * requireValue(e.config.fx, 'cursul EUR/RON', true)) / 1e3 + a,
        grams: t.grams,
        supplier: supplierDisplayName(o),
        supplierId: o.id,
        preformId: n.preformId,
        offerId: n.id,
      });
    } catch (e) {
      a.push({
        supplier: supplierDisplayName(o),
        supplierId: o.id,
        preformId: n.preformId,
        offerId: n.id,
        stage: c,
        error: e.message,
      });
    }
  }
  return (
    i.sort((e, t) => t.netUnit - e.netUnit || e.offerId.localeCompare(t.offerId)),
    {
      candidates: i,
      incomplete: a,
      maximum: a.length ? null : i[0] || null,
    }
  );
}
export function selectPreformOffer(e, t, n = rankPreformOffers(e, t)) {
  let r = isManualSupplierSelection(t),
    i = r ? e.suppliers.find((e) => e.id === t.preferredSupplierId) : void 0,
    a = r ? n.incomplete.filter((e) => e.supplierId === t.preferredSupplierId) : n.incomplete,
    o = r ? (n.candidates.find((e) => e.supplierId === t.preferredSupplierId) ?? null) : n.maximum,
    s = '';
  return (
    r && !i
      ? (s = 'Alege din nou furnizorul preferat; furnizorul selectat nu mai există.')
      : r && i?.active === false
        ? (s =
            'Furnizorul preferat ' +
            supplierDisplayName(i) +
            ' este inactiv. Alege alt furnizor sau reactivează-l.')
        : a.length
          ? (s = 'Completează oferta furnizorului: ' + a.map((e) => e.supplier + ': ' + e.error).join('; '))
          : o ||
            (s = r
              ? 'Furnizorul preferat nu mai oferă această preformă. Alege alt furnizor sau reactivează asocierea.'
              : 'Completează cel puțin un preț de furnizor pentru această preformă.'),
    {
      ...n,
      manual: r,
      selected: s ? null : o,
      error: s,
      blocking: a,
    }
  );
}
export function productionRates(e, t, n = 1e3) {
  let r = resolveProductionRule(e, t, n);
  if (r) {
    let { rule: e, machine: t } = r;
    return {
      hourlyOutput: e.hourlyOutput ?? t.hourlyOutput,
      operators: t.operators,
      energyKw: t.energyKw,
      // 2.23.0: amortizarea + întreținerea utilajului (lei/oră), dacă e completată.
      hourlyCost: t.hourlyCost ?? 0,
      production: {
        machineId: t.id,
        machineName: t.name,
        ruleId: e.id,
        ruleName: e.name,
        quantity: n,
        hourlyOutput: e.hourlyOutput ?? t.hourlyOutput,
      },
    };
  }
  let i = e.categories[t.family];
  if (e.schemaVersion !== 2)
    return {
      hourlyOutput: t.hourlyOutput ?? i.hourlyOutput,
      operators: t.operators ?? i.operators,
      energyKw: t.energyKw ?? i.energyKw,
    };
  // 2.22.0 · Familia de utilaje: media utilajelor active ale familiei, compatibile cu familia produsului.
  if (t.machineGroupId) {
    let g = groupAverage(e, t.machineGroupId, {
      accept: (m) => (m.families || []).includes(t.family),
      rate: unitRate(t.unit),
    });
    return {
      hourlyOutput:
        t.hourlyOutput ??
        requireValue(
          g.rate,
          'productivitatea (' +
            t.unit +
            '/oră) la utilajele familiei „' +
            g.name +
            '” sau productivitatea proprie a produsului',
          true,
        ),
      operators:
        t.operators ?? requireValue(g.operators, 'operatorii la utilajele familiei „' + g.name + '”'),
      energyKw:
        t.energyKw ?? requireValue(g.energyKw, 'consumul (kW) la utilajele familiei „' + g.name + '”'),
      hourlyCost: g.hourlyCost ?? 0,
    };
  }
  let a = e.machines?.find((e) => e.id === t.machineId);
  if (!a || !a.active) throw Error('Alege un utilaj activ în Produse.');
  if (!a.families.includes(t.family)) throw Error('Utilajul ales nu este alocat acestei familii de produse.');
  if (a.outputUnit && a.outputUnit !== t.unit && t.hourlyOutput == null)
    throw Error(
      'Completează productivitatea proprie produsului în ' +
        t.unit +
        '/oră; utilajul este configurat în ' +
        a.outputUnit +
        '/oră.',
    );
  return {
    hourlyOutput: t.hourlyOutput ?? a.hourlyOutput,
    operators: t.operators ?? a.operators,
    energyKw: t.energyKw ?? a.energyKw,
    hourlyCost: a.hourlyCost ?? 0,
  };
}
/** Categoria folosită la preț: clienții producători se reîncadrează după cantitate, dacă familia are praguri. */
export function effectiveSegment(e, t, n) {
  return tierSegment(e, t, n.segment, n.quantity ?? 1e3);
}
export function markupValue(e, t, n) {
  let r = e.categories[t.family],
    i = e.counties.find((e) => e.id === n.county);
  if (!i) throw Error('Selectează județul.');
  let seg = effectiveSegment(e, t, n);
  seg !== n.segment && (n = { ...n, segment: seg });
  let a = e.policyOverrides[`${n.county}:${t.family}`]?.[n.segment],
    fam = flexSettingsFor(e, t) ? flexFamily(e.flexSettings, t.flex.familyId) : null,
    o =
      n.clientRates?.[t.family] ??
      (t.markupOverridesQuantity ? t.markup[n.segment] : null) ??
      quantityMarkupRate(e, t, n) ??
      t.markup[n.segment] ??
      fam?.rates?.[n.segment] ??
      a ??
      (r.rateSource === 'county' ? i.rates[n.segment] : r.rates[n.segment]);
  return (
    requireValue(o, 'adaosul pentru această categorie comercială'),
    r.rateMode === 'compound'
      ? requireValue(r.distributionFactor, 'factorul de distribuție', true) * (1 + o) - 1
      : o
  );
}
export function priceProduct(e, t, n) {
  return computePrice(e, t, n, false);
}
/**
 * 2.26.0 · Adaosul propriu al produsului care dă prețul dorit (fără TVA, în unitatea produsului), în condițiile date
 * (județ, transport, cantitate, ambalare) și pentru categoria din `n.segment`. Prețul = bază × (1 + adaos) +
 * transport + accesorii, rotunjit; adaosul se întoarce exact cât trebuie (cu 0,0001% precizie) ca prețul rotunjit să
 * fie cel dorit. Se pune în product.markup[segment], cu prioritate față de județ, familie și pragurile cantitative.
 */
export function markupForPrice(e, t, n, target) {
  let before = priceInUnit(e, t, n, t.unit);
  if (!before.ok) return { ok: false, error: before.error || 'Prețul nu se poate calcula.', before };
  if (!Number.isFinite(target) || target <= 0)
    return { ok: false, error: 'Completează prețul dorit.', before };
  // categoria folosită efectiv (producătorii se pot reîncadra după cantitate)
  let seg = before.segment || n.segment,
    c = e.categories[t.family],
    T = before.base,
    rest = (before.freight || 0) + (before.accessories || 0),
    step = 10 ** -(e.config.rounding ?? 2);
  if (!(T > 0)) return { ok: false, error: 'Baza de cost a produsului este zero.', before };
  let toRate = (eff) =>
      c.rateMode === 'compound'
        ? (1 + eff) / requireValue(c.distributionFactor, 'factorul de distribuție', true) - 1
        : eff,
    priced = (rate) =>
      priceInUnit(
        e,
        { ...t, markup: { ...t.markup, [seg]: rate }, markupOverridesQuantity: true },
        n,
        t.unit,
      ),
    rate = Math.round(toRate((target - rest) / T - 1) * 1e6) / 1e6,
    after = priced(rate);
  // rotunjirea procentului poate muta prețul cu o unitate: se ajustează în pași de 0,0001%
  for (let i = 0; i < 40 && after.ok && Math.abs(after.net - target) > step / 2 + 1e-9; i++) {
    rate = Math.round((rate + (after.net > target ? -1e-6 : 1e-6)) * 1e6) / 1e6;
    after = priced(rate);
  }
  if (!after.ok) return { ok: false, error: after.error, before };
  return {
    ok: true,
    segment: seg,
    rate,
    net: after.net,
    exact: Math.abs(after.net - target) <= step / 2 + 1e-9,
    belowCost: (target - rest) / T - 1 < 0,
    before,
  };
}
export function computePrice(e, t, n, r) {
  // 2.27.0 · Culoarea are prețul produsului de bază (orice culoare, același preț).
  if (t.colorOf) {
    let b;
    try {
      b = priceSource(e, t);
    } catch (err) {
      return { ok: false, error: err.message, net: 0, gross: 0, display: 0, breakdown: {} };
    }
    return computePrice(e, b, n, r);
  }
  // 2.22.0 · Reperul cu prețul pe kg din produsul la kilogram: prețul pe kg este al produsului la kg (aceeași politică),
  // iar unitățile (rolă, bucată, set) vin din gramajul reperului.
  if (t.family === FLEX_FAMILY && t.flex?.priceFromId && flexSettingsFor(e, t))
    return priceFromKgBase(e, t, n, r);
  let i = {
    ok: false,
    net: 0,
    gross: 0,
    display: 0,
    material: 0,
    processing: 0,
    packaging: 0,
    overhead: 0,
    base: 0,
    freight: 0,
    accessories: 0,
    capCost: 0,
    markup: 0,
    formula: '',
    preformEur1000: null,
    inboundUnit: 0,
    reviewed: t.reviewed,
  };
  try {
    if (!t.active) throw Error('Produs inactiv.');
    if (
      n.quantity != null &&
      (!Number.isFinite(n.quantity) ||
        n.quantity <= 0 ||
        n.quantity > 1e9 ||
        (t.unit !== 'kg' && !Number.isInteger(n.quantity)))
    )
      throw Error('Introdu o cantitate validă pentru acest produs.');
    let a = {
        ...e.config,
        ...e.expenseOverrides?.[t.family],
      },
      o = e.categories[t.family],
      cs = closureSettingsFor(e, t),
      fl = flexSettingsFor(e, t),
      fam = fl ? requireFlexFamily(fl, t) : null,
      geo = fl ? flexGeometry(fl, fam, flexEffectiveConfig(e, t)) : null,
      // Produs cumpărat (modelul „purchase”, inclusiv un flexibil cumpărat): costul vine din oferta de achiziție.
      s = (t.model || o.model) === 'purchase' ? 'purchase' : fl ? 'flex' : t.model || o.model,
      pc = null,
      stages = null;
    fl &&
      (i.flex = {
        netGrams: geo.netGrams,
        grossGrams: geo.grossGrams,
        setGrams: geo.setGrams ?? null,
        rollKg: geo.rollKg ?? null,
        kgPer: geo.kgPer,
        density: geo.density,
      });
    if (
      ((i.packing = cs
        ? closurePacking(cs, t)
        : fl
          ? { mode: null, label: null, units: null, unitsPerPallet: null, truckUnits: null }
          : resolvePackingSpec(e, t, n.packaging)),
      requireValue(a.fx, 'cursul EUR/RON', true),
      !r && (requireValue(a.vat, 'TVA-ul'), a.vat > 1))
    )
      throw Error('TVA invalid.');
    if (!Number.isInteger(a.rounding) || a.rounding < 2 || a.rounding > 6)
      throw Error('Alege între 2 și 6 zecimale.');
    let c =
        s === 'purchase' || fl
          ? 1
          : 1 + requireValue(a.scrapPer1000, 'rebuturile la 1.000 produse bune') / 1e3,
      l = 0,
      u = 0,
      d = 0,
      f = null,
      p = 0,
      m = 0,
      h = 0,
      g = 0,
      ex = null,
      am = 0;
    if (s === 'purchase')
      ((pc = purchaseUnitCost(e, t, a.fx)),
        (l = pc
          ? pc.cost
          : cs
            ? closurePurchaseCost(t, a.fx)
            : requireValue(t.acquisition, 'prețul de achiziție')),
        pc && (i.purchase = { offerId: pc.offer.id, unitCost: pc.cost, inbound: pc.inbound }));
    else if (fl) {
      let fc = flexCost(e, fl, fam, t, geo, a, n.quantity ?? 1e3);
      ((c = fc.consumption),
        (l = fc.material),
        (m = fc.salary),
        (h = fc.meal),
        (g = fc.energy),
        (u = fc.processing),
        (d = fc.packaging),
        (i.packagingDetails = fc.packagingParts),
        // 2.18.0: pașii traseului (salarii, energie, utilaj, consumabile, pregătire), pentru tabelul din Produse.
        (i.flexStages = fc.stages),
        (stages = fc.stages));
    } else {
      if (s === 'pet') {
        let n = preformCost(e, t.preformId || '');
        ((l = n.netUnit * c), (f = n.eur1000), (p = n.inboundUnit * c), (i.supplier = n.supplier));
      } else if (cs) l = closureMaterialCost(cs, t, a.fx, c, e);
      else {
        // 2.16.0: materia primă din rețetă (lista comună), altfel prețul €/kg vechi al produsului / familiei.
        let rid = productRecipeId(e, t);
        l =
          (t.unit === 'kg' ? 1 : requireValue(t.grams, 'gramajul', true) / 1e3) *
          (rid
            ? recipeEurKg(e, rid)
            : requireValue(t.materialEurKg ?? o.materialEurKg, 'rețeta de materii prime', true)) *
          a.fx *
          c;
      }
      let r = cs ? closureProduction(e, t) : productionRates(e, t, n.quantity ?? 1e3);
      r.production && (i.production = r.production);
      let _ = requireValue(r.hourlyOutput, 'productivitatea netă pe oră', true),
        v = requireValue(r.operators, 'operatorii alocați utilajului'),
        y = requireValue(r.energyKw, 'consumul utilajului'),
        b =
          ((requireValue(a.salary, 'salariul lunar') / requireValue(a.days, 'zilele de lucru', true) +
            requireValue(a.meal, 'bonurile de masă')) /
            requireValue(a.hours, 'orele de lucru', true)) *
          v;
      if (
        ((m = ((a.salary / a.days / a.hours) * v) / _),
        (h = ((a.meal / a.hours) * v) / _),
        (g = (y * requireValue(a.electricity, 'tariful energiei')) / _),
        (u = (b + y * a.electricity) / _),
        // 2.23.0: amortizarea + întreținerea utilajului (PET, borcane, PE / PP), doar dacă e completată.
        !cs &&
          r.hourlyCost > 0 &&
          ((am = requireValue(r.hourlyCost, 'amortizarea utilajului') / _), (u = u + am)),
        cs)
      ) {
        ex = closureExtraCosts(t, r, a, a.fx, b);
        u = u + ex.machine + ex.mold + ex.setup + ex.extra;
        d = closurePackagingCost(cs, t, a);
        i.packagingDetails = closurePackagingParts(cs, t, a);
      } else if (usesPackagingCatalog(e, t)) {
        let r = packingCost(
          e,
          t,
          a,
          n.packaging,
          e.transportPolicy && n.delivery === 'pallex'
            ? getPalletUnits(e, t, resolvePackagingMode(t, n.packaging))
            : void 0,
          e.transportPolicy && n.delivery === 'pallex' ? (n.quantity ?? 1e3) : void 0,
        );
        ((d = r.total), (i.packagingDetails = r.parts));
      } else if (e.schemaVersion === 2 && t.packagingFlags) {
        let e = t.packagingFlags;
        t.packaging === 'manual'
          ? (d = requireValue(t.packagingCost, 'costul ambalării pe unitate'))
          : (e.bag &&
              (d +=
                ((requireValue(a.bagGrams, 'gramajul sacului') / 1e3) *
                  (requireValue(a.bagPriceKg, 'prețul foliei de ambalare') +
                    requireValue(a.packagingTax, 'taxa de ambalare'))) /
                requireValue(t.packUnits, 'bucățile în sac', true)),
            e.tray &&
              (d +=
                (requireValue(a.trayPrice, 'prețul tăviței') +
                  (requireValue(a.trayGrams, 'gramajul tăviței') / 1e3) *
                    requireValue(a.packagingTax, 'taxa de ambalare')) /
                requireValue(t.trayUnits, 'bucățile pe tăviță', true)));
        let n =
          e.stretch || e.pallet
            ? requireValue(t.unitsPerPallet ?? a.unitsPallet, 'bucățile pe palet', true)
            : 1;
        (e.stretch &&
          (d +=
            ((requireValue(a.stretchGrams, 'stretchul pe palet') / 1e3) *
              (requireValue(a.stretchPriceKg, 'prețul stretchului') +
                requireValue(a.packagingTax, 'taxa de ambalare'))) /
            n),
          e.pallet &&
            (d +=
              (requireValue(a.palletPrice, 'prețul paletului') +
                requireValue(a.palletKg, 'greutatea paletului') *
                  requireValue(a.packagingTax, 'taxa de ambalare')) /
              n));
      } else {
        if (t.packaging === 'manual') d = requireValue(t.packagingCost, 'ambalarea pe unitate');
        else {
          let e = requireValue(t.packUnits, 'bucăți în ambalaj', true);
          d =
            t.packaging === 'bag'
              ? ((a.bagGrams / 1e3) * (a.bagPriceKg + a.packagingTax)) / e
              : (a.trayPrice + (a.trayGrams / 1e3) * a.packagingTax) / e;
        }
        ((d +=
          ((a.stretchGrams / 1e3) * (a.stretchPriceKg + a.packagingTax)) /
          requireValue(a.unitsPallet, 'unități/palet', true)),
          t.includePallet && (d += (a.palletPrice + a.palletKg * a.packagingTax) / a.unitsPallet));
      }
    }
    let _ =
        s === 'purchase'
          ? 0
          : (u + d) * requireValue(a.productionOverhead, 'cheltuielile indirecte de producție'),
      v = fl
        ? t.formula || DEFAULT_FLEX_FORMULA
        : t.formula || (cs && s !== 'purchase' ? cs.formula || DEFAULT_CLOSURE_FORMULA : o.formula),
      // 2.16.0: capacul borcanului poate fi un reper din Injecție (capProductId) sau un capac cumpărat (capId).
      y =
        t.family === 'jars'
          ? t.capProductId
            ? accessoryCost(e, t.capProductId)
            : jarCapCost(e, t.capId || '')
          : 0;
    if (t.family === 'jars' && !/\bcapac\b/.test(v))
      throw Error('Formula borcanelor trebuie să includă variabila capac.');
    let b = s === 'purchase' ? l : (l - p) / c,
      x = l - b - p,
      S = mergeFormulaInputs(o, t),
      C = new Set(v.match(/[a-z_]+/g) || []),
      w = {
        material: l,
        material_net: b,
        rebuturi: x,
        transport_intrare: p,
        productie: u + _,
        salarii: m,
        bonuri: h,
        energie: g,
        indirecte_productie: _,
        ambalare: d,
        capac: y,
        indirecte: C.has('indirecte') ? requireValue(a.indirect, 'cheltuielile indirecte generale') : 0,
        profit: C.has('profit') ? requireValue(a.profit, 'profitul inclus în bază') : 0,
        rebut: c,
        achizitie: pc ? pc.cost : t.acquisition || 0,
        gramaj: getProductGrams(e, t) || 0,
        curs: a.fx,
        ...Object.fromEntries(S.map((e) => [e.key, C.has(e.key) ? requireValue(e.value, e.label) : 0])),
      },
      T = evaluateFormula(v, w);
    if (
      t.family === 'jars' &&
      evaluateFormula(v, {
        ...w,
        capac: y + Math.max(1, y),
      }) <= T
    )
      throw Error(
        'Formula trebuie să preia costul capacului și transportul lui. Capacul nu contribuie pozitiv la preț.',
      );
    let E = 0,
      D = 0;
    if (!r) {
      let r = e.counties.find((e) => e.id === n.county);
      if (!r) throw Error('Selectează județul.');
      let o = n.locality ? e.localities?.find((e) => e.id === n.locality && e.countyId === n.county) : null;
      if (n.locality && !o)
        throw Error('Localitatea selectată nu aparține județului sau nu mai există în ediție.');
      let s = o?.distance ?? r.distance;
      if (n.delivery !== 'exw' && cs) E = closureFreight(e, cs, t, a, n.delivery, s, n.quantity ?? 1e3);
      else if (n.delivery !== 'exw' && fl)
        ((E = flexFreight(e, fl, fam, t, n.quantity ?? 1e3, !!n.fullPallet)),
          (i.freightInfo = flexFreightInfo(e, fl, fam, t, n.quantity ?? 1e3, !!n.fullPallet)));
      else if (n.delivery !== 'exw' && e.transportPolicy)
        E = transportCostPerUnit(
          e,
          t,
          a,
          n.delivery,
          s,
          resolvePackagingMode(t, n.packaging),
          n.quantity ?? 1e3,
        );
      else if (n.delivery !== 'exw') {
        let e = requireValue(i.packing?.truckUnits ?? t.truckUnits, 'cantitatea pe camion', true);
        (n.delivery === 'truck' && (E = (s * a.truckKm * a.truckReturn) / e),
          n.delivery === 'tir' && (E = (s * a.tirKm) / (e * a.tirCapacityFactor)),
          n.delivery === 'pallex' &&
            (E =
              (a.pallexRate * s) /
              30 /
              requireValue(i.packing?.unitsPerPallet ?? a.unitsPallet, 'unități/palet', true)));
      }
      if (n.segment === 'retail' && (t.family === 'pet' || t.family === 'hdpe')) {
        let inc = retailAccessoryInclusion(t, true),
          r = retailAccessoryLinks(e, t, n.accessory || null);
        // 2.16.0: închiderea aleasă în ofertă se include întotdeauna (înlocuiește capacul implicit).
        (inc.cap || r.chosen) &&
          ((D += r.capId
            ? accessoryCost(e, r.capId)
            : requireValue(r.legacyCap, 'costul capacului în Capace & mânere PF')),
          (i.accessory = r.capId));
        inc.handle &&
          (D += r.handleId
            ? accessoryCost(e, r.handleId)
            : requireValue(r.legacyHandle, 'costul mânerului în Capace & mânere PF'));
      }
    }
    i.segment = r ? n.segment : effectiveSegment(e, t, n);
    let O = r ? 0 : markupValue(e, t, n),
      ee = T * (1 + O) + E + D;
    requireValue(ee, 'prețul final');
    let te = roundMoney(ee, a.rounding),
      k = r ? te : roundMoney(te * (1 + a.vat)),
      A = {},
      j = '';
    try {
      let e = {
          'Materie primă': b,
          'Rebuturi material': x,
          'Transport materie primă': p,
        },
        n = stages
          ? { ...flexStageLabels(stages), 'Indirecte de producție': _ }
          : {
              Salarii: m,
              'Bonuri de masă': h,
              'Energie electrică': g,
              ...(ex
                ? {
                    'Amortizare mașină': ex.machine,
                    'Amortizare matriță': ex.mold,
                    'Schimbare matriță': ex.setup,
                    'Operații suplimentare': ex.extra,
                  }
                : am > 0
                  ? { 'Amortizare mașină': am }
                  : {}),
              'Indirecte de producție': _,
            },
        r = evaluateFormulaBreakdown(
          v,
          {
            ...w,
            indirecte: 0,
            profit: 0,
          },
          {
            material: e,
            material_net: {
              'Materie primă': b,
            },
            rebuturi: {
              'Rebuturi material': x,
            },
            transport_intrare: {
              'Transport materie primă': p,
            },
            productie: n,
            salarii: {
              Salarii: m,
            },
            bonuri: {
              'Bonuri de masă': h,
            },
            energie: {
              'Energie electrică': g,
            },
            indirecte_productie: {
              'Indirecte de producție': _,
            },
            ambalare: i.packagingDetails || {
              Ambalare: d,
            },
            capac: {
              'Capac borcan': y,
            },
            achizitie: {
              'Achiziție produs': pc ? pc.cost : t.acquisition || 0,
            },
            ...Object.fromEntries(
              S.map((e) => [
                e.key,
                {
                  [e.label]: w[e.key],
                },
              ]),
            ),
          },
        );
      A = r.parts;
      let a = Object.values(A).reduce((e, t) => e + t, 0);
      Math.abs(r.value - a) > 1e-10 && (A['Alte valori din formulă'] = r.value - a);
      let o = evaluateFormula(v, {
        ...w,
        profit: 0,
      });
      ((A['Indirecte generale'] = o - r.value), (A['Profit în formula de bază'] = T - o));
    } catch {
      ((A = {
        'Formula de bază': T,
      }),
        (j =
          'Formula personalizată nu permite separarea exactă a componentelor. Este afișată integral, fără ponderi estimate.'));
    }
    return (
      (A['Adaos comercial'] = T * O),
      (A['Transport livrare'] = E),
      (A['Accesorii incluse'] = D),
      (A.Rotunjire = te - ee),
      {
        ...i,
        ok: true,
        rawNet: ee,
        net: te,
        gross: k,
        breakdown: A,
        breakdownNote: j,
        variables: w,
        display: n.segment === 'retail' ? k : te,
        material: l,
        processing: u,
        packaging: d,
        overhead: _,
        base: T,
        freight: E,
        accessories: D,
        capCost: y,
        markup: O,
        formula: v,
        preformEur1000: f,
        inboundUnit: p,
      }
    );
  } catch (e) {
    return {
      ...i,
      error: e instanceof Error ? e.message : 'Calcul indisponibil.',
    };
  }
}
/** Prețul reperului din produsul la kilogram (vezi computePrice). */
function priceFromKgBase(e, t, n, r) {
  let fail = (msg) => ({
    ok: false,
    net: 0,
    gross: 0,
    display: 0,
    material: 0,
    processing: 0,
    packaging: 0,
    overhead: 0,
    base: 0,
    freight: 0,
    accessories: 0,
    capCost: 0,
    markup: 0,
    formula: '',
    preformEur1000: null,
    inboundUnit: 0,
    reviewed: t.reviewed,
    error: msg,
  });
  let base, geo;
  try {
    if (!t.active) throw Error('Produs inactiv.');
    base = flexPriceBase(e, t);
    geo = flexGeometry(e.flexSettings, requireFlexFamily(e.flexSettings, t), flexEffectiveConfig(e, t));
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Calcul indisponibil.');
  }
  let res = computePrice(e, base, n, r);
  return {
    ...res,
    reviewed: t.reviewed,
    priceFrom: { id: base.id, name: base.name },
    flex: {
      netGrams: geo.netGrams,
      grossGrams: geo.grossGrams,
      setGrams: geo.setGrams ?? null,
      rollKg: geo.rollKg ?? null,
      kgPer: geo.kgPer,
      density: geo.density,
    },
  };
}
export function publicProduct(e, t, n) {
  return {
    petGroupId: e.petGroupId,
    petUsual: e.petUsual,
    priceDecimals: n?.config.rounding ?? 4,
    id: e.id,
    name: formatVolumeText(e.name),
    family: e.family,
    unit: e.unit,
    neck: formatVolumeText(e.neck),
    grams: n ? getProductGrams(n, e) : e.grams,
    volumeMl: e.volumeMl,
    packUnits: t.packing ? t.packing.units : e.packUnits,
    packaging: t.packing?.mode,
    packagingLabel: t.packing?.label,
    packagingOptions: n && usesPackagingCatalog(n, e) ? packagingModeOptions : [],
    reviewed: e.reviewed,
    price: t.ok
      ? {
          ok: true,
          net: t.net,
          gross: t.gross,
          display: t.display,
        }
      : {
          ok: false,
          error: 'Preț indisponibil. Contactează administratorul.',
        },
  };
}
export function baseCostPrice(e, t, n) {
  return computePrice(
    e,
    t,
    {
      county: '',
      segment: 'distributor',
      delivery: 'exw',
      packaging: n,
      quantity: 1e3,
    },
    true,
  );
}
/**
 * 2.23.0 · Prețul calculat cu valorile lipsă care se adună puse 0 (doar pentru afișare, când prețul nu se poate
 * calcula): același rezultat ca computePrice, plus `partial` = ce lipsește. Nu se folosește la ofertare.
 */
export function computePricePartial(e, t, n, r) {
  let saved = pricingBatch;
  ((pricingBatch = null), (lenient.on = true), (lenient.missing = []));
  try {
    let res = computePrice(e, t, n, r),
      // 2.24.0: componentele trebuie să rămână numere (o valoare lipsă la care se înmulțește nu se poate ocoli)
      finite =
        res.ok &&
        Number.isFinite(res.net) &&
        Number.isFinite(res.base ?? 0) &&
        Object.values(res.breakdown || {}).every((v) => typeof v !== 'number' || Number.isFinite(v));
    return res.ok && !finite
      ? { ok: false, error: 'Prețul nu se poate calcula încă.', partial: lenient.missing.slice() }
      : res.ok
        ? { ...res, partial: lenient.missing.slice() }
        : res;
  } finally {
    ((lenient.on = false), (lenient.missing = []), (pricingBatch = saved));
  }
}
export function baseCostPricePartial(e, t, n) {
  return computePricePartial(
    e,
    t,
    { county: '', segment: 'distributor', delivery: 'exw', packaging: n, quantity: 1e3 },
    true,
  );
}
export var SALE_UNITS = ['buc', 'kg', 'rolă', 'set'];
export function unitFactor(e, t, st) {
  st && e.colorOf && (e = colorBase(st, e));
  let fl = st && flexSettingsFor(st, e);
  if (fl) {
    let fam = requireFlexFamily(fl, e),
      geo = flexGeometry(fl, fam, flexEffectiveConfig(st, e));
    if (e.unit !== 'kg') throw Error('Produsele flexibile se calculează pe kilogram.');
    if (!flexUnits(fam, geo).includes(t))
      throw Error('Unitate indisponibilă pentru acest produs: ' + t + '.');
    return geo.kgPer[t];
  }
  if (isPreformFamily(e) && (e.unit !== 'buc' || t !== 'buc'))
    throw Error('PET-urile și borcanele PET se vând doar la bucată.');
  if (CLOSURE_FAMILIES.includes(e.family) && (e.unit !== 'buc' || t !== 'buc'))
    throw Error('Capacele, mânerele și pompițele se vând doar la bucată.');
  if (t === e.unit) return 1;
  let n = e.unitSpecs;
  if (!n?.verified) throw Error('Administratorul trebuie să valideze conversiile acestui produs.');
  let r = {
      buc: 1,
      kg: n.pieceGrams && n.pieceGrams > 0 ? 1e3 / n.pieceGrams : null,
      rolă: n.piecesPerRoll,
      set: n.piecesPerSet,
    },
    i = r[e.unit],
    a = r[t];
  if (!i || !a || !Number.isFinite(i) || !Number.isFinite(a) || i <= 0 || a <= 0)
    throw Error('Lipsește conversia verificată ' + e.unit + ' → ' + t + '.');
  return a / i;
}
export function baseQuantity(e, t, n, st) {
  if (!Number.isFinite(t) || t <= 0 || t > 1e9 || (n !== 'kg' && !Number.isInteger(t)))
    throw Error('Cantitate invalidă în ' + n + '.');
  let r = unitFactor(e, n, st),
    i = t * r,
    a = Math.round(i);
  if (i > 1e9 || !Number.isFinite(i)) throw Error('Cantitate prea mare după conversie.');
  if (e.unit !== 'kg' && Math.abs(i - a) > 1e-7)
    throw Error(
      'Cantitatea aleasă înseamnă ' +
        i.toFixed(4) +
        ' ' +
        e.unit +
        '. Alege un multiplu întreg al unității de bază.',
    );
  return {
    factor: r,
    quantity: e.unit === 'kg' ? i : a,
  };
}
export function availableUnits(e, st) {
  // PET-urile și borcanele se vând doar la bucată: același rezultat, fără excepții generate inutil.
  if (isPreformFamily(e) || CLOSURE_FAMILIES.includes(e.family))
    return e.unit === 'buc' ? SALE_UNITS.filter((t) => t === 'buc') : [];
  return SALE_UNITS.filter((t) => {
    try {
      return (unitFactor(e, t, st), true);
    } catch {
      return false;
    }
  });
}
export function priceInUnit(e, t, n, r = t.unit) {
  try {
    let i = baseQuantity(t, n.quantity ?? 1e3, r, e),
      a = priceProduct(e, t, {
        ...n,
        quantity: i.quantity,
      });
    if (!a.ok || i.factor === 1) return a;
    let o = i.factor,
      s = (a.rawNet ?? a.net - (a.breakdown?.Rotunjire ?? 0)) * o,
      c = roundMoney(s, e.config.rounding),
      l = roundMoney(c * (1 + e.config.vat)),
      u = (e) => e && Object.fromEntries(Object.entries(e).map(([e, t]) => [e, t * o])),
      d = u(a.breakdown);
    return (
      d && (d.Rotunjire = c - s),
      {
        ...a,
        rawNet: s,
        net: c,
        gross: l,
        display: n.segment === 'retail' ? l : c,
        breakdown: d,
        packagingDetails: u(a.packagingDetails),
        material: a.material * o,
        processing: a.processing * o,
        packaging: a.packaging * o,
        overhead: a.overhead * o,
        base: a.base * o,
        freight: a.freight * o,
        accessories: a.accessories * o,
        capCost: a.capCost * o,
        inboundUnit: a.inboundUnit * o,
      }
    );
  } catch (r) {
    return {
      ...priceProduct(
        e,
        {
          ...t,
          active: false,
        },
        n,
      ),
      error: r.message,
    };
  }
}
export function sellingProduct(e, t, n, r = t.unit, i) {
  let a = i ?? priceInUnit(e, t, n, r);
  return {
    ...publicProduct(t, a, e),
    unit: r,
    baseUnit: t.unit,
    unitOptions: availableUnits(t, e),
    unitSpecs: isPreformFamily(t) || CLOSURE_FAMILIES.includes(t.family) || t.flex ? void 0 : t.unitSpecs,
    flexCategoryId: t.flexCategoryId,
    // 2.19.0: subcategoria (doar organizare: filtrul „Subcategorii” la ofertare), ca la server.
    subcategoryId: t.subcategoryId,
    ...(flexSettingsFor(e, t)
      ? { flex: flexPublic(e, t.colorOf ? colorBase(e, t) : t), grams: a.flex?.netGrams ?? null }
      : {}),
    // 2.27.0: culoarea (produs propriu, cu prețul bazei)
    ...(t.colorOf ? { colorOf: t.colorOf, color: t.color } : {}),
    closureKind: t.closureKind,
    standard: t.standard,
    neckMm: t.neckMm,
    // 2.16.0: la persoane fizice, capacul implicit sau altă închidere potrivită din Injecție (pompiță, trigger).
    ...(n.segment === 'retail' && (t.family === 'pet' || t.family === 'hdpe') && fittingClosures(e, t).length
      ? {
          accessory: a.accessory ?? null,
          accessoryOptions: fittingClosures(e, t).map((x) => ({ value: x.id, label: x.name })),
        }
      : {}),
    price: a.ok
      ? {
          ok: true,
          net: a.net,
          gross: a.gross,
          display: a.display,
        }
      : {
          ok: false,
          error:
            a.error?.includes('convers') || a.error?.includes('Cantitat') || a.error?.includes('multiplu')
              ? a.error
              : 'Preț indisponibil. Contactează administratorul.',
        },
  };
}
export var normalizeText = (e) =>
  e
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9.,]+/g, ' ')
    .trim();
export function parseUnit(e) {
  let t = normalizeText(e);
  return /^(buc|bucata|bucati|pcs|pc)$/.test(t)
    ? 'buc'
    : /^(kg|kilogram|kilograme)$/.test(t)
      ? 'kg'
      : /^(rola|role|roll)$/.test(t)
        ? 'rolă'
        : /^(set|seturi)$/.test(t)
          ? 'set'
          : null;
}
export function parseLocaleNumber(e) {
  if (typeof e == 'number') return Number.isFinite(e) ? e : null;
  let t = String(e ?? '')
    .trim()
    .replace(/\s/g, '');
  if (
    !t ||
    (t.includes(',')
      ? (t = t.replace(/\./g, '').replace(',', '.'))
      : /^\d{1,3}(\.\d{3})+$/.test(t) && (t = t.replace(/\./g, '')),
    !/^-?\d+(\.\d+)?$/.test(t))
  )
    return null;
  let n = Number(t);
  return Number.isFinite(n) ? n : null;
}
z.object({
  county: z.string().nullable(),
  locality: z.string().nullable(),
  segment: z.enum(['representative', 'distributor', 'large', 'medium', 'small', 'retail']).nullable(),
  delivery: z.enum(['exw', 'truck', 'tir', 'pallex']).nullable(),
  questions: z.array(z.string().max(1e3)).max(20),
  rows: z
    .array(
      z.object({
        description: z.string().min(1).max(1e3),
        quantity: z.number().finite().positive().max(1e9).nullable(),
        unit: unitSchema.nullable(),
        oldPrice: z.number().finite().min(0).max(1e9).nullable(),
        oldCurrency: z.enum(['EUR', 'RON']).nullable(),
        oldUnit: unitSchema.nullable(),
        oldVatMode: z.enum(['net', 'gross']).nullable(),
        oldVatRate: z.number().min(0).max(1).nullable(),
      }),
    )
    .max(100),
});
export function matchProducts(e, t) {
  let n = normalizeText(e),
    r = n.split(/\s+/).filter((e) => e.length > 2),
    i = n.match(/(\d+(?:[.,]\d+)?)\s*(ml|litri|litru|l)\b/),
    a = i ? Number(i[1].replace(',', '.')) * (i[2] === 'ml' ? 1 : 1e3) : null,
    o = n.match(/(\d+(?:[.,]\d+)?)\s*(?:g|gr|grame)\b/),
    s = o ? Number(o[1].replace(',', '.')) : null,
    c = (e
      .toUpperCase()
      .replace(/\s/g, '')
      .match(/PCO1810|PCO1881|BRC38|BRC48|28\/410|18\/410|OIL29\/21/) || [])[0],
    l = /borcan/.test(n)
      ? 'jars'
      : /\bpet\b/.test(n)
        ? 'pet'
        : /flacon.*polietilen|flacon.*\bpe\b/.test(n)
          ? 'hdpe'
          : /menajer|saci|pungi|plicuri|sacose|folie|folii/.test(n)
            ? 'film'
            : null;
  return t
    .filter(
      (e) =>
        (s == null || e.grams === s) &&
        (!c || e.neck.toUpperCase().replace(/\s/g, '') === c) &&
        (!l || e.family === l) &&
        (!a || e.volumeMl === a || e.family === 'film'),
    )
    .map((e) => {
      let t = normalizeText(e.name + ' ' + e.neck);
      return {
        id: e.id,
        name: e.name,
        score: t === n ? 100 : r.reduce((e, n) => e + +!!t.includes(n), 0) + (a === e.volumeMl ? 5 : 0),
      };
    })
    .filter((e) => e.score > 0)
    .sort((e, t) => t.score - e.score)
    .slice(0, 12);
}
export var optionalPositiveNumber = z.number().finite().positive().max(1e9).nullable(),
  salesReviewRowSchema = z.object({
    key: z.string().max(100),
    id: z.string().min(1).max(100),
    quantity: z.number().finite().positive().max(1e9),
    unit: unitSchema,
    packaging: packagingModeSchema.optional(),
    sourceName: z.string().max(1e3).default(''),
    oldPrice: z.number().finite().min(0).max(1e9).nullable().default(null),
    oldCurrency: z.enum(['EUR', 'RON']).nullable().default(null),
    oldUnit: unitSchema.nullable().default(null),
    oldVatMode: z.enum(['net', 'gross']).nullable().default(null),
    oldVatRate: z.number().finite().min(0).max(1).nullable().default(null),
    sourceUnitsPerOfferUnit: optionalPositiveNumber.default(null),
    confirmed: z.literal(true),
  });
z.object({
  editionId: z.string().max(100),
  historicalEdition: z.boolean().default(false),
  context: quoteConditionsSchema,
  rows: z.array(salesReviewRowSchema).min(1).max(100),
});
export function compareOldPrice(e, t, n) {
  if (e.oldPrice == null)
    return {
      oldNet: null,
      difference: null,
      percent: null,
      issue: 'Preț vechi necompletat.',
    };
  if (!e.oldCurrency || !e.oldUnit || !e.oldVatMode)
    return {
      oldNet: null,
      difference: null,
      percent: null,
      issue: 'Clarifică moneda, unitatea și TVA-ul prețului vechi.',
    };
  if (e.oldVatMode === 'gross' && e.oldVatRate == null)
    return {
      oldNet: null,
      difference: null,
      percent: null,
      issue: 'Completează cota TVA a prețului vechi.',
    };
  let r = e.oldUnit === e.unit ? 1 : e.sourceUnitsPerOfferUnit;
  if (r == null)
    return {
      oldNet: null,
      difference: null,
      percent: null,
      issue:
        'Completează conversia produsului furnizorului actual. Poate avea alt gramaj sau alt număr de bucăți / rolă.',
    };
  let i =
      (e.oldPrice * (e.oldCurrency === 'EUR' ? n : 1) * r) /
      (e.oldVatMode === 'gross' ? 1 + e.oldVatRate : 1),
    a = t - i;
  return {
    oldNet: i,
    difference: a,
    percent: i ? a / i : null,
    issue: null,
  };
}
// Flacoanele și borcanele PET au variante de gramaj (preforme diferite) grupate pe produs.
// „Uzual” / „Proiect special” este o denumire internă: nu apare în documentele pentru client.
// Tot ce nu este marcat explicit „special” este uzual (implicit pentru produsele existente).
export var petGroupKey = (e) => e.petGroupId || e.id,
  hasWeightVariants = (e) => isPreformFamily(e),
  /** Denumirea fără gramajul scris la final (gramajul ține de variantă, nu de produs). */
  productBaseName = (e) =>
    hasWeightVariants(e) ? e.name.replace(/\s*[·–-]\s*\d+(?:[.,]\d+)?\s*g\s*$/iu, '') : e.name,
  productLabel = (e) =>
    formatVolumeText(productBaseName(e)) +
    (hasWeightVariants(e)
      ? ' · ' + e.neck + (e.grams == null ? '' : ' · ' + roNumberFormat(undefined, 3).format(e.grams) + ' g')
      : ''),
  isUsualProduct = (e) => !hasWeightVariants(e) || e.petUsual !== false;
export function petVariants(e, t) {
  return e.products
    .filter((e) => e.family === t.family && hasWeightVariants(e) && petGroupKey(e) === petGroupKey(t))
    .sort((e, t) => (e.grams ?? 0) - (t.grams ?? 0));
}
export function primaryProducts(e) {
  let t = new Map();
  for (let n of e) {
    // 2.27.0: culorile apar la produsul de bază (fișa lui), nu ca rânduri separate în Produse.
    if (n.colorOf) continue;
    let e = hasWeightVariants(n) ? petGroupKey(n) : n.id,
      r = t.get(e);
    (!r || (!r.active && n.active) || (r.active === n.active && !isUsualProduct(r) && isUsualProduct(n))) &&
      t.set(e, n);
  }
  return [...t.values()].sort(
    (e, t) =>
      e.family.localeCompare(t.family) ||
      (e.volumeMl ?? 0) - (t.volumeMl ?? 0) ||
      e.neck.localeCompare(t.neck),
  );
}
export function addPetVariant(e, t, n, r) {
  let i = e.products.find((e) => e.id === t),
    a = e.preforms.find((e) => e.id === n);
  if (!i || !hasWeightVariants(i) || !a)
    throw Error('Alege un flacon sau un borcan PET și o preformă existentă.');
  if (normalizeStandardKey(i.neck) !== normalizeStandardKey(a.neck))
    throw Error(
      'Filetul preformei trebuie să corespundă produsului. Pentru alt filet, adaugă un produs separat.',
    );
  i.petGroupId ??= i.id;
  // Cu mai multe gramaje, gramajul nu mai face parte din denumire (îl arată fiecare variantă).
  let base = productBaseName(i);
  for (let v of petVariants(e, i)) v.name = base;
  let o = petVariants(e, i).find((e) => e.preformId === n);
  if (o) return ((o.active = true), o.id);
  if (e.products.some((e) => e.id === r)) throw Error('Identificator de variantă deja folosit.');
  return (
    e.products.push({
      ...structuredClone(i),
      id: r,
      petGroupId: i.petGroupId,
      petUsual: false,
      grams: a.grams,
      preformId: a.id,
      neck: i.neck,
      reviewed: false,
      active: true,
    }),
    r
  );
}
export function setGroupField(e, t, n, r) {
  let i = e.products.find((e) => e.id === t);
  if (i)
    for (let t of hasWeightVariants(i) ? petVariants(e, i) : [i])
      ((t[n] = r), n === 'volumeMl' && (t.reviewed = false));
}
export function filterProducts(e, t, n, r = '', i = 'all', a = 'all') {
  let o = (e) =>
      e
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLocaleLowerCase('ro'),
    s = o(r.trim());
  return e
    .filter(
      (e) =>
        t.includes(e.family) &&
        (n || isUsualProduct(e)) &&
        (i === 'all' || String(e.volumeMl) === i) &&
        (a === 'all' || e.neck === a) &&
        o(`${e.name} ${e.neck} ${e.grams ?? ''}`).includes(s),
    )
    .sort(
      (e, n) =>
        t.indexOf(e.family) - t.indexOf(n.family) ||
        (e.volumeMl ?? 0) - (n.volumeMl ?? 0) ||
        e.neck.localeCompare(n.neck) ||
        (e.grams ?? 0) - (n.grams ?? 0) ||
        e.name.localeCompare(n.name),
    );
}
export function offerableProducts(e, t) {
  return e.filter((e) => e.price.ok);
}

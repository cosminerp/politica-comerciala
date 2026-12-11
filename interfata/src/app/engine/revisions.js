import { getProductNeck, neckHandleDiameter, normalizeStandardKey } from './suppliers';

export var romanianMonthNames = [
  'ianuarie',
  'februarie',
  'martie',
  'aprilie',
  'mai',
  'iunie',
  'iulie',
  'august',
  'septembrie',
  'octombrie',
  'noiembrie',
  'decembrie',
];
export function nextPolicyEditionName(e, t = new Date()) {
  let n = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Bucharest',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(t),
    r = (e) => Number(n.find((t) => t.type === e).value),
    i = new Date(Date.UTC(r('year'), r('month') - 1 + +(r('day') > 20), 1)),
    a = `Politică comercială · ${romanianMonthNames[i.getUTCMonth()]} ${i.getUTCFullYear()} · revizia `;
  return (
    a +
    (e.reduce(
      (e, t) =>
        Math.max(
          e,
          t.name.toLocaleLowerCase('ro-RO').startsWith(a.toLocaleLowerCase('ro-RO'))
            ? Number(t.name.slice(a.length).match(/^\d+/)?.[0] || 0)
            : 0,
        ),
      0,
    ) +
      1)
  );
}
export function stableStringify(e) {
  return e === void 0
    ? 'null'
    : typeof e != 'object' || !e
      ? JSON.stringify(e)
      : Array.isArray(e)
        ? '[' + e.map(stableStringify).join(',') + ']'
        : '{' +
          Object.keys(e)
            .sort()
            .filter((t) => e[t] !== void 0)
            .map((t) => JSON.stringify(t) + ':' + stableStringify(e[t]))
            .join(',') +
          '}';
}
export var omitKeys = (e, t) => Object.fromEntries(Object.entries(e || {}).filter(([e]) => !t.includes(e))),
  NON_PRICING_KEYS = [
    'name',
    'note',
    'source',
    'sourceRow',
    'sourceFile',
    'warnings',
    'origins',
    'code',
    'serialNumber',
    'manufacturer',
    'year',
    'location',
    'section',
    'capabilities',
    'capacityNote',
  ],
  stripNonPricingKeys = (e) => omitKeys(e, NON_PRICING_KEYS),
  canonicalizeRecords = (e) =>
    e.map(stripNonPricingKeys).sort((e, t) => String(e.id || '').localeCompare(String(t.id || '')));
export function productPricingSnapshot(e, t, n) {
  let r = e.preforms.find((e) => e.id === t.preformId),
    i = normalizeStandardKey(r?.neck || t.neck),
    a = (e.preformOffers || []).filter((e) => e.preformId === t.preformId),
    o = new Set([r?.supplierId, ...a.map((e) => e.supplierId)]),
    s = e.suppliers
      .filter((e) => o.has(e.id))
      .map((e) => {
        let t = Object.entries(e.standardRates || {}).filter(([e]) => normalizeStandardKey(e) === i);
        return {
          ...stripNonPricingKeys(e),
          standardRates: Object.fromEntries(t),
          standardRateBasis: Object.fromEntries(
            Object.entries(e.standardRateBasis || {}).filter(([e]) => normalizeStandardKey(e) === i),
          ),
          eurKg: t.length ? null : e.eurKg,
        };
      }),
    c = t.model || e.categories[t.family].model,
    l = {
      ...e.config,
      ...e.expenseOverrides?.[t.family],
    },
    u =
      c === 'purchase'
        ? Object.fromEntries(
            [
              'fx',
              'vat',
              'rounding',
              'indirect',
              'profit',
              'truckKm',
              'truckReturn',
              'tirKm',
              'tirCapacityFactor',
              'pallexRate',
              'unitsPallet',
            ].map((e) => [e, l[e]]),
          )
        : l,
    d = e.packagingCatalog?.rows.find((e) => e.family === t.family && e.volumeMl === t.volumeMl),
    f = t.family + ':' + c,
    p = n?.get(f);
  return (
    p ||
      ((p = {
        config: u,
        category: e.categories[t.family],
        counties: canonicalizeRecords(e.counties),
        localities: canonicalizeRecords(e.localities || []),
        transport: e.transportPolicy,
        quantityPolicies: canonicalizeRecords(
          (e.quantityPolicies || []).filter((e) => e.family === t.family),
        ),
        policyOverrides: e.policyOverrides,
      }),
      n?.set(f, p)),
    {
      ...p,
      product: omitKeys(t, [...NON_PRICING_KEYS, 'id', 'active', 'reviewed', 'petGroupId', 'petUsual']),
      purchase: canonicalizeRecords((e.purchaseOffers || []).filter((o) => o.productId === t.id)),
      preform: r ? stripNonPricingKeys(r) : null,
      offers: canonicalizeRecords(a),
      suppliers: canonicalizeRecords(s),
      cap: stripNonPricingKeys(e.caps.find((e) => e.id === t.capId)),
      machine: stripNonPricingKeys((e.machines || []).find((e) => e.id === t.machineId)),
      // 2.22.0: familia de utilaje (membrii ei) și produsul la kilogram din care reperul își ia prețul.
      machineGroup: t.machineGroupId
        ? {
            group: (e.machineGroups || []).find((g) => g.id === t.machineGroupId) || null,
            machines: canonicalizeRecords(
              (e.machines || [])
                .filter((m) =>
                  ((e.machineGroups || []).find((g) => g.id === t.machineGroupId)?.machineIds || []).includes(
                    m.id,
                  ),
                )
                .map(stripNonPricingKeys),
            ),
          }
        : null,
      priceFrom:
        t.flex?.priceFromId && t.flex.priceFromId !== t.id
          ? (() => {
              let b = e.products.find((x) => x.id === t.flex.priceFromId);
              return b && !b.flex?.priceFromId ? productPricingSnapshot(e, b, n) : null;
            })()
          : null,
      packaging:
        c === 'purchase'
          ? null
          : {
              ...omitKeys(e.packagingCatalog, ['rows']),
              row: d ? stripNonPricingKeys(d) : null,
              shrinkGrams: e.config.shrinkGrams,
            },
      retail: ['pet', 'hdpe'].includes(t.family)
        ? {
            caps: e.retailAccessories?.caps.filter(
              (n) => normalizeStandardKey(n.standard) === normalizeStandardKey(getProductNeck(e, t)),
            ),
            handles: e.retailAccessories?.handles.filter(
              (n) => n.diameter === neckHandleDiameter(getProductNeck(e, t)),
            ),
          }
        : null,
      rules:
        t.productionMode === 'auto'
          ? canonicalizeRecords((e.productionRules || []).filter((e) => e.family === t.family))
          : [],
      autoMachines:
        t.productionMode === 'auto'
          ? canonicalizeRecords((e.machines || []).filter((e) => e.families.includes(t.family)))
          : [],
    }
  );
}
export function changedPricingProductIds(e, t) {
  let n = new Map(e.products.map((e) => [e.id, e])),
    r = new Map(),
    i = new Map(),
    a = new WeakMap(),
    o = (e) => {
      if (e === void 0) return 'null';
      if (typeof e != 'object' || !e) return JSON.stringify(e);
      let t = a.get(e);
      if (t !== void 0) return t;
      let n = Array.isArray(e)
        ? '[' + e.map(o).join(',') + ']'
        : '{' +
          Object.keys(e)
            .sort()
            .filter((t) => e[t] !== void 0)
            .map((t) => JSON.stringify(t) + ':' + o(e[t]))
            .join(',') +
          '}';
      return (a.set(e, n), n);
    };
  return t.products
    .filter((a) => {
      let s = n.get(a.id);
      return !!s && o(productPricingSnapshot(e, s, r)) !== o(productPricingSnapshot(t, a, i));
    })
    .map((e) => e.id);
}
export function hasPricingChanges(e, t, n) {
  let r = (e) => ({
    config: e.config,
    expenseOverrides: e.expenseOverrides,
    categories: e.categories,
    transportPolicy: e.transportPolicy,
    retailAccessories: e.retailAccessories,
    policyOverrides: e.policyOverrides,
    counties: canonicalizeRecords(e.counties),
    localities: canonicalizeRecords(e.localities || []),
    quantityPolicies: canonicalizeRecords(e.quantityPolicies || []),
    closureSettings: e.closureSettings ?? null,
    flexSettings: e.flexSettings ?? null,
    segmentTiers: e.segmentTiers ?? null,
    purchaseRules: e.purchaseRules ?? null,
    materialIndices: e.materialIndices ?? null,
    machineGroups: canonicalizeRecords(e.machineGroups || []),
  });
  for (let n of ['suppliers', 'preforms', 'preformOffers', 'caps', 'machines']) {
    let r = new Map((e[n] || []).map((e) => [e.id, e]));
    for (let e of t[n] || []) {
      let t = r.get(e.id);
      if (t && stableStringify(stripNonPricingKeys(t)) !== stableStringify(stripNonPricingKeys(e)))
        return true;
    }
  }
  return stableStringify(r(e)) !== stableStringify(r(t)) || (n ?? changedPricingProductIds(e, t)).length > 0;
}

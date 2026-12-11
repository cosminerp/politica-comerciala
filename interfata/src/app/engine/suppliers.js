export var getSupplierFreightMode = (e) =>
    e?.freightMode ??
    (e && (e.id === 'alpla' || e.name.trim().toUpperCase() === 'ALPLA') ? 'included' : 'unknown'),
  supplierDisplayName = (e) =>
    /^(?:k[öo]ksan)(?:\s*[·,–-]?\s*turcia)?$/i.test(e.name.trim()) ||
    (e.id === 'turcia' &&
      /^(?:turcia|kioxan|chioxan|kloxan|kioxa)(?:\s*[·,–-]?\s*turcia)?$/i.test(e.name.trim()))
      ? 'Köksan · Turcia'
      : e.name;
export function createPreformOffer(e, t) {
  return {
    id: e + ':' + t,
    preformId: e,
    supplierId: t,
    price: null,
    basis: 'kg',
    currency: 'EUR',
    active: true,
    inheritShipping: true,
    freightMode: 'unknown',
    unitsPerBox: null,
    boxesPerPallet: null,
    palletsPerShipment: 52,
    stackLevels: 2,
    freight: null,
    freightCurrency: 'EUR',
  };
}
export function ensurePreformOffer(e, t, n) {
  if (!e.suppliers.some((e) => e.id === n) || !e.preforms.some((e) => e.id === t))
    throw Error('Selectează o preformă și un furnizor existent.');
  e.preformOffers ??= [];
  let r = e.preformOffers.find((e) => e.preformId === t && e.supplierId === n);
  return (r || ((r = createPreformOffer(t, n)), e.preformOffers.push(r)), r);
}
export function addSupplier(e, t, n, r = '') {
  let i = n.trim();
  if (!i || i.length > 250) throw Error('Completează denumirea furnizorului (maximum 250 caractere).');
  if (e.suppliers.length >= 200) throw Error('Poți introduce cel mult 200 de furnizori.');
  if (
    e.suppliers.some(
      (e) =>
        e.id === t || supplierDisplayName(e).trim().toLocaleLowerCase('ro') === i.toLocaleLowerCase('ro'),
    )
  )
    throw Error('Furnizorul există deja.');
  e.suppliers.push({
    id: t,
    name: i,
    country: r.trim(),
    eurKg: null,
    active: true,
    freightMode: 'unknown',
    freight: null,
    freightCurrency: 'EUR',
    palletsPerShipment: 52,
    stackLevels: 2,
  });
}
export function removeSupplier(e, t) {
  if (!e.suppliers.some((e) => e.id === t)) throw Error('Furnizor inexistent.');
  let n = new Set((e.preformOffers || []).filter((e) => e.supplierId === t).map((e) => e.preformId));
  for (let r of e.preforms)
    r.preferredSupplierId === t &&
      (n.add(r.id), (r.preferredSupplierId = null), (r.supplierSelection = 'manual'));
  for (let r of e.preforms) r.supplierId === t && (n.add(r.id), (r.supplierId = null), (r.eurKg = null));
  let r = (e) =>
      [e.neck.replace(/\s/g, '').toLowerCase(), e.grams, e.color.replace(/\s/g, '').toLowerCase()].join(':'),
    i = new Set(e.preforms.filter((e) => n.has(e.id)).map(r)),
    a = new Set(e.preforms.filter((e) => i.has(r(e))).map((e) => e.id));
  // Relațiile de achiziție rămân (cu istoricul lor); păstrează doar numele furnizorului șters.
  let gone = e.suppliers.find((e) => e.id === t);
  for (let o of e.purchaseOffers || [])
    o.supplierId === t && ((o.supplierId = null), (o.supplierName = supplierDisplayName(gone)));
  ((e.preformOffers = e.preformOffers?.filter((e) => e.supplierId !== t)),
    (e.suppliers = e.suppliers.filter((e) => e.id !== t)));
  for (let t of e.products) t.preformId && a.has(t.preformId) && (t.reviewed = false);
}
export var normalizeStandardKey = (e) => e.replace(/\s+/g, '').toUpperCase();
export function hasStandardRate(e, t) {
  return !!e?.standardRates && Object.hasOwn(e.standardRates, normalizeStandardKey(t));
}
export var getStandardRateBasis = (e, t) =>
  (hasStandardRate(e, t) && e?.standardRateBasis?.[normalizeStandardKey(t)]) || 'kg';
export function getSupplierRate(e, t) {
  return hasStandardRate(e, t) ? e.standardRates[normalizeStandardKey(t)] : (e?.eurKg ?? null);
}
export function setSupplierStandardRate(e, t, n, r, i) {
  let a = e.suppliers.find((e) => e.id === t);
  if (!a) throw Error('Furnizor inexistent.');
  let o = normalizeStandardKey(n);
  if (!o) throw Error('Alege standardul.');
  ((a.standardRates ??= {}),
    (a.standardRates[o] = r),
    i && ((a.standardRateBasis ??= {}), (a.standardRateBasis[o] = i)));
}
export function deleteSupplierStandardRate(e, t, n) {
  let r = e.suppliers.find((e) => e.id === t);
  if (!r) throw Error('Furnizor inexistent.');
  (r.standardRates && delete r.standardRates[normalizeStandardKey(n)],
    r.standardRateBasis && delete r.standardRateBasis[normalizeStandardKey(n)]);
}
export function setSupplierEurKg(e, t, n) {
  let r = e.suppliers.find((e) => e.id === t);
  if (!r) throw Error('Furnizor inexistent.');
  r.eurKg = n;
}
export function setPreformOfferActive(e, t, n, r) {
  let i = ensurePreformOffer(e, t, n);
  i.active = r;
}
export function resolveOfferPrice(e, t, n) {
  let r = n.priceMode ? n.priceMode === 'own' : n.price != null;
  return {
    source: r ? 'own' : hasStandardRate(e, t) ? 'standard' : 'general',
    price: r ? n.price : getSupplierRate(e, t),
    basis: r ? n.basis : getStandardRateBasis(e, t),
    currency: r ? n.currency : 'EUR',
  };
}
export function setOfferOwnPrice(e, t, n, r) {
  let i = ensurePreformOffer(e, t, n),
    a = e.preforms.find((e) => e.id === t),
    o = resolveOfferPrice(
      e.suppliers.find((e) => e.id === n),
      a.neck,
      i,
    );
  Object.assign(i, {
    priceMode: 'own',
    price: r,
    basis: o.basis,
    currency: o.currency,
  });
}
export function resetOfferToSupplierPrice(e, t, n) {
  Object.assign(ensurePreformOffer(e, t, n), {
    priceMode: 'supplier',
    price: null,
    basis: 'kg',
    currency: 'EUR',
  });
}
export function convertOfferPriceUnit(e, t, n, r, i) {
  let a = ensurePreformOffer(e, t, n),
    o = e.preforms.find((e) => e.id === t),
    s = resolveOfferPrice(
      e.suppliers.find((e) => e.id === n),
      o.neck,
      a,
    ),
    c = s.price;
  if (c != null) {
    if (r !== s.basis) {
      if (!(o.grams > 0)) throw Error('Completează gramajul preformei.');
      c *= r === 'thousand' ? o.grams : 1 / o.grams;
    }
    if (i !== s.currency) {
      if (!(e.config.fx > 0)) throw Error('Completează cursul EUR/RON.');
      c *= i === 'RON' ? e.config.fx : 1 / e.config.fx;
    }
  }
  Object.assign(a, {
    priceMode: 'own',
    price: c,
    basis: r,
    currency: i,
  });
}
export var isManualSupplierSelection = (e) => e.supplierSelection === 'manual';
export function setPreferredSupplier(e, t, n) {
  let r = e.preforms.find((e) => e.id === t);
  if (!r) throw Error('Preformă inexistentă.');
  if (n != null) {
    let t = e.suppliers.find((e) => e.id === n);
    if (!t || t.active === false) throw Error('Alege un furnizor activ.');
    let i = (e) =>
      normalizeStandardKey(e.neck) === normalizeStandardKey(r.neck) &&
      e.grams === r.grams &&
      e.color.replace(/\s/g, '').toLowerCase() === r.color.replace(/\s/g, '').toLowerCase();
    if (
      !(e.preformOffers || []).some(
        (t) => t.active && t.supplierId === n && e.preforms.some((e) => e.id === t.preformId && i(e)),
      )
    )
      throw Error('Acest furnizor nu oferă preforma selectată.');
  }
  ((r.supplierSelection = n == null ? 'auto_max' : 'manual'), (r.preferredSupplierId = n));
}
export var isPreformFamily = (e) => e.family === 'pet' || e.family === 'jars',
  getProductGrams = (e, t) =>
    isPreformFamily(t) ? (e.preforms.find((e) => e.id === t.preformId)?.grams ?? null) : t.grams,
  PREFORM_MISMATCH_NOTE =
    'Asocierea preformei diferă de formula Excel. Verificați gramajul, filetul și accesoriile.',
  stripPreformMismatchNote = (e) => e.replaceAll(PREFORM_MISMATCH_NOTE, '').trim(),
  normalizeNeck = (e) => e.toUpperCase().replace(/\s+/g, '');
export function neckHandleDiameter(e) {
  let t = normalizeNeck(e);
  return ['PCO1810', 'PCO1881', '28/410'].includes(t) ? 28 : t === 'BRC38' ? 38 : t === 'BRC48' ? 48 : null;
}
export function getProductNeck(e, t) {
  return e.preforms.find((e) => e.id === t.preformId)?.neck || t.neck;
}
export function retailAccessoryInclusion(e, t) {
  let n = t && (e.family === 'pet' || e.family === 'hdpe'),
    r = e.family === 'jars' || (n && e.retailCapIncluded !== false),
    i = n && (e.retailHandleIncluded ?? (e.retailHandle ?? 0) > 0);
  return {
    cap: r,
    handle: i,
    text:
      r && i
        ? 'Capac și mâner incluse'
        : r
          ? 'Capac inclus'
          : i
            ? 'Mâner inclus · capac neinclus'
            : e.family === 'pet' || e.family === 'hdpe'
              ? 'Capac și accesorii neincluse'
              : '',
  };
}
export function getRetailAccessoryPrices(e, t) {
  if (!e.retailAccessories)
    return {
      cap: t.retailCap,
      handle: t.retailHandle,
    };
  let n = getProductNeck(e, t),
    r = neckHandleDiameter(n);
  return {
    cap: e.retailAccessories.caps.find((e) => normalizeNeck(e.standard) === normalizeNeck(n))?.price ?? null,
    handle: r ? (e.retailAccessories.handles.find((e) => e.diameter === r)?.price ?? null) : null,
  };
}
export function migrateRetailAccessories(e) {
  if (e.retailAccessories) return e;
  let t = structuredClone(e),
    n = [...new Set([...t.preforms.map((e) => e.neck), 'PCO1881'])],
    r = (e) => {
      let t = e.filter((e) => e != null);
      return t.length ? Math.max(...t) : null;
    };
  t.retailAccessories = {
    version: 1,
    caps: n.map((e) => ({
      standard: e,
      price: r(
        t.products
          .filter(
            (n) =>
              (n.family === 'pet' || n.family === 'hdpe') &&
              normalizeNeck(getProductNeck(t, n)) === normalizeNeck(e),
          )
          .map((e) => e.retailCap),
      ),
    })),
    handles: [28, 38, 48].map((e) => ({
      diameter: e,
      price: r(
        t.products
          .filter(
            (n) =>
              (n.family === 'pet' || n.family === 'hdpe') && neckHandleDiameter(getProductNeck(t, n)) === e,
          )
          .map((e) => e.retailHandle),
      ),
    })),
  };
  for (let e of t.products)
    ((e.note = stripPreformMismatchNote(e.note)),
      isPreformFamily(e) && ((e.unit = 'buc'), (e.grams = getProductGrams(t, e))),
      (e.family === 'pet' || e.family === 'hdpe') && (e.reviewed = false));
  return t;
}

// Costul de achiziție al produselor cumpărate (oricare familie: capace, pompițe, flacoane, ambalaje flexibile…).
//
// Un produs este „achiziționat” când modelul lui de calcul este „purchase”; configurația de fabricație (preformă,
// injecție, flexibil) rămâne în produs, deci același produs poate fi trecut oricând înapoi pe „fabricat”.
// Relația produs–furnizor („oferta de achiziție”, state.purchaseOffers) are prețul ei de referință, moneda,
// unitatea, regula de indexare și istoricul; un produs poate avea mai mulți furnizori (unul activ).
//
// Prețul activ este singura valoare folosită la prețul de vânzare (aceeași conversie în lib/purchase.php).
// Prețul calculat prin indexare este o propunere: devine activ doar după aprobare.
//   Preț calculat = preț bază + (preț MP acum − preț MP la bază) × kg pe unitatea de achiziție × coeficient + fix
// La bucată, kg pe unitate vine din gramaj (gramajul produsului, al geometriei flexibile sau unul propriu ofertei);
// la 1.000 buc, din același gramaj × 1.000 — aceeași conversie de unități ca în restul platformei.

import { closureSettingsFor } from './closures';
import { evaluateFormula } from './formula';
import { flexFamily, flexGeometry, flexSettingsFor, requireFlexFamily } from './flex';
import { getProductGrams } from './suppliers';
import { familyNames } from '../lib/format';

export var PURCHASE_UNITS = [
  { value: 'kg', label: 'kg', base: 'kg', mult: 1 },
  { value: 'buc', label: 'buc', base: 'buc', mult: 1 },
  { value: '1000 buc', label: '1.000 buc', base: 'buc', mult: 1000 },
  { value: 'set', label: 'set', base: 'set', mult: 1 },
  { value: 'rolă', label: 'rolă', base: 'rolă', mult: 1 },
];
export var PURCHASE_CURRENCIES = [
  { value: 'RON', label: 'lei' },
  { value: 'EUR', label: '€' },
  { value: 'USD', label: '$' },
];
// 2.27.0 · Transportul de la furnizor până la noi (ca la preforme): inclus în preț sau separat, pe transport.
export var PURCHASE_FREIGHT_MODES = [
  { value: '', label: 'Nespecificat' },
  { value: 'included', label: 'Inclus în prețul furnizorului' },
  { value: 'shipment', label: 'Separat · cost pe transport' },
];
export var PURCHASE_FORMULA_VARS = ['baza', 'mp_nou', 'mp_baza', 'delta', 'kg', 'coef', 'fix', 'curs'];
export var DEFAULT_PURCHASE_FORMULA = 'baza + delta * kg * coef + fix';
export var PURCHASE_STATUS = {
  auto: { label: 'Indexare automată la zi', tone: 'ok' },
  pending: { label: 'Preț calculat – în așteptarea aprobării', tone: 'warn' },
  override: { label: 'Override manual activ', tone: 'info' },
  manual: { label: 'Preț manual', tone: 'muted' },
  'no-material': { label: 'Fără materie primă de referință', tone: 'bad' },
  'no-material-price': { label: 'Materia primă nu are preț', tone: 'bad' },
  'no-base-material': { label: 'Lipsește prețul materiei prime la bază', tone: 'bad' },
  'no-grams': { label: 'Fără gramaj (necesar la bucată)', tone: 'bad' },
  'no-base': { label: 'Fără preț de achiziție', tone: 'bad' },
  error: { label: 'Calcul imposibil', tone: 'bad' },
};
var HISTORY_MAX = 200;

var need = (v, label, positive = false) => {
  if (v == null || !Number.isFinite(v) || v < 0 || (positive && v <= 0)) throw Error(`Completează ${label}.`);
  return v;
};
var round6 = (v) => Math.round(v * 1e6) / 1e6;
var uid = (p) =>
  p +
  (globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
export var unitDef = (u) => PURCHASE_UNITS.find((x) => x.value === u) || null;
export var currencyLabel = (c) => (c === 'EUR' ? '€' : c === 'USD' ? '$' : 'lei');
/** Cursul monedei în lei (RON = 1; EUR = cursul euro, USD = cursul dolarului din Cheltuieli). */
export function currencyRate(state, c) {
  if (c === 'EUR') return need(state.config?.fx, 'cursul EUR/RON', true);
  if (c === 'USD') return need(state.config?.fxUsd, 'cursul USD/RON (Cheltuieli → Curs & costuri generale)', true);
  return 1;
}
export var unitLabel = (u) => unitDef(u)?.label || u;
export var priceUnitText = (o) => currencyLabel(o.currency) + ' / ' + unitLabel(o.unit);

/** Produsul este cumpărat (modelul propriu sau al familiei este „purchase”). */
export function isPurchased(state, p) {
  return (p.model || state.categories?.[p.family]?.model) === 'purchase';
}

export function purchaseOffersFor(state, p) {
  return (state.purchaseOffers || []).filter((o) => o.productId === p.id);
}

/** Relația activă: furnizorul ales în produs sau prima relație activă. */
export function activePurchaseOffer(state, p) {
  let list = purchaseOffersFor(state, p).filter((o) => o.active !== false);
  return list.find((o) => o.id === p.purchaseOfferId) || list[0] || null;
}

// ── materiile prime de referință (toate diviziile, o singură listă) ──────────────────────────────────────

/** Toate materiile prime cu preț pe kg din ediție: flexibile, injecție capace, familii, materii de referință. */
export function purchaseMaterials(state) {
  let out = [];
  for (let m of state.materialIndices || [])
    out.push({
      ref: 'index:' + m.id,
      id: m.id,
      kind: 'index',
      name: m.name,
      group: 'Materii prime de referință',
      currency: m.currency === 'RON' ? 'RON' : 'EUR',
      price: m.price ?? null,
    });
  let fs = state.flexSettings;
  if (fs?.version === 1)
    for (let m of fs.materials || [])
      out.push({
        ref: 'flex:' + m.id,
        id: m.id,
        kind: 'flex',
        name: m.name,
        group: 'Ambalaje flexibile',
        currency: 'EUR',
        price: m.eurKg ?? null,
      });
  let cs = state.closureSettings;
  if (cs?.version === 1) {
    for (let m of cs.materials || [])
      out.push({
        ref: 'closure:' + m.id,
        id: m.id,
        kind: 'closure',
        name: m.name,
        group: 'Capace (injecție)',
        currency: 'EUR',
        price: m.eurKg ?? null,
      });
    out.push({
      ref: 'closure:masterbatch',
      id: 'masterbatch',
      kind: 'closure',
      name: 'Masterbatch',
      group: 'Capace (injecție)',
      currency: 'EUR',
      price: cs.masterbatchEurKg ?? null,
    });
  }
  for (let [family, c] of Object.entries(state.categories || {}))
    if (c.materialEurKg != null || c.model === 'hdpe')
      out.push({
        ref: 'category:' + family,
        id: family,
        kind: 'category',
        name: 'Materie primă ' + (FAMILY_SHORT[family] || family),
        group: 'Familii de produse',
        currency: 'EUR',
        price: c.materialEurKg ?? null,
      });
  return out;
}
var FAMILY_SHORT = {
  pet: 'flacoane PET',
  jars: 'borcane PET',
  closures: 'capace',
  dosing: 'pompițe',
  hdpe: 'flacoane PE/PP',
  film: 'flexibile',
};

export function purchaseMaterial(state, ref) {
  return ref ? purchaseMaterials(state).find((m) => m.ref === ref) || null : null;
}

export var materialLabel = (m) => (m ? m.name + ' · ' + m.group.toLowerCase() : '');

// ── reguli de indexare: produs → familie flexibilă → familie (moștenire + suprascriere) ─────────────────────

/** Domeniile de reguli pentru un produs, de la cel mai specific la cel mai general. */
export function purchaseScopes(state, p) {
  let s = [];
  p.flex?.familyId && s.push('flex:' + p.flex.familyId);
  s.push('family:' + p.family);
  return s;
}

export function purchaseRuleFor(state, scope) {
  return (state.purchaseRules || []).find((r) => r.scope === scope) || null;
}

/** Numele unui domeniu de reguli („Capace & mânere”, „Sacoșe maiou”). */
export function scopeLabel(state, scope) {
  let [kind, id] = scope.split(':');
  if (kind === 'flex') return flexFamily(state.flexSettings, id)?.name || id;
  // 2.16.0: denumirile curente ale familiilor (redenumibile).
  return familyNames[id] || id;
}

/**
 * Regula efectivă a ofertei: fiecare câmp vine din ofertă, altfel din familia flexibilă, altfel din familie.
 * `from` spune de unde vine fiecare valoare (null = valoarea implicită).
 */
export function resolvePurchaseRule(state, p, offer) {
  let own = offer?.rule || {},
    chain = purchaseScopes(state, p)
      .map((s) => [s, purchaseRuleFor(state, s)])
      .filter(([, r]) => r),
    pick = (k, dflt) => {
      if (own[k] != null && own[k] !== '') return [own[k], 'offer'];
      for (let [s, r] of chain) if (r[k] != null && r[k] !== '') return [r[k], s];
      return [dflt, null];
    },
    [materialRef, materialFrom] = pick('materialRef', null),
    [coefficient, coefficientFrom] = pick('coefficient', 1),
    [formula, formulaFrom] = pick('formula', null);
  return {
    materialRef,
    coefficient,
    formula: formula ? String(formula).trim() || null : null,
    fixed: offer?.fixed ?? 0,
    from: { materialRef: materialFrom, coefficient: coefficientFrom, formula: formulaFrom },
  };
}

// ── unități: kg pe unitatea de achiziție și conversia la unitatea produsului ──────────────────────────────

/** Gramajul pe bucată folosit pentru conversii: al ofertei, al geometriei flexibile sau al produsului. */
export function purchasePieceGrams(state, p, offer) {
  if (offer?.grams > 0) return { grams: offer.grams, source: 'offer' };
  let fl = flexSettingsFor(state, p);
  if (fl) {
    try {
      let g = flexGeometry(fl, requireFlexFamily(fl, p), p.flex);
      if (g.pieces && g.netGrams > 0) return { grams: g.netGrams, source: 'flex' };
    } catch {}
    return { grams: null, source: null };
  }
  let g = getProductGrams(state, p) ?? p.unitSpecs?.pieceGrams ?? null;
  return g > 0 ? { grams: g, source: 'product' } : { grams: null, source: null };
}

/** Kilograme într-o unitate (de achiziție sau de vânzare) a produsului. */
export function purchaseKgPer(state, p, unit, offer) {
  let u = unitDef(unit);
  if (!u) throw Error('Unitate de achiziție necunoscută: ' + unit + '.');
  if (u.base === 'kg') return 1;
  let fl = flexSettingsFor(state, p);
  if (fl && !(offer?.grams > 0)) {
    let g = flexGeometry(fl, requireFlexFamily(fl, p), p.flex),
      k = g.kgPer[u.base];
    if (!(k > 0)) throw Error('Produsul nu are conversia kg → ' + u.base + '.');
    return k * u.mult;
  }
  let { grams } = purchasePieceGrams(state, p, offer);
  if (!(grams > 0)) throw Error('Completează gramajul pe bucată (produs sau ofertă de achiziție).');
  let pieces =
    u.base === 'buc'
      ? 1
      : u.base === 'set'
        ? (p.flex?.piecesPerSet ?? p.unitSpecs?.piecesPerSet)
        : (p.flex?.piecesPerRoll ?? p.unitSpecs?.piecesPerRoll);
  if (!(pieces > 0)) throw Error('Completează bucățile dintr-un ' + u.base + ' (conversiile produsului).');
  return ((pieces * grams) / 1e3) * u.mult;
}

/** Câte unități de vânzare (unitatea de bază a produsului) intră într-o unitate de achiziție. */
export function purchaseUnitsRatio(state, p, unit, offer) {
  if (unit === p.unit) return 1;
  let a = unitDef(unit),
    b = unitDef(p.unit);
  if (a && b && a.base === b.base) return a.mult / b.mult;
  return purchaseKgPer(state, p, unit, offer) / purchaseKgPer(state, p, p.unit, offer);
}

/**
 * Costul de achiziție în lei pe unitatea de vânzare, din prețul activ al furnizorului activ.
 * null = produsul nu are încă ofertă de achiziție (se folosește prețul vechi din produs).
 */
export function purchaseUnitCost(state, p, fx) {
  let o = activePurchaseOffer(state, p);
  if (!o) return null;
  let price = need(o.activePrice, 'prețul de achiziție activ (' + priceUnitText(o) + ')', true),
    lei =
      o.currency === 'EUR'
        ? price * need(fx, 'cursul EUR/RON', true)
        : price * currencyRate(state, o.currency),
    product = lei / purchaseUnitsRatio(state, p, o.unit, o),
    inbound = purchaseInbound(state, p, o);
  return { cost: product + inbound.perUnit, product, inbound: inbound.perUnit, offer: o };
}

/**
 * 2.27.0 · Transportul până la noi, pe unitatea de vânzare: costul transportului (în moneda lui) ÷ bucățile dintr-un
 * transport (bucăți în cutie × cutii pe palet × paleți pe transport). Bucățile sunt în unitatea de bază a prețului
 * furnizorului (bucăți la „buc” și „1.000 buc”, role, seturi sau kg). Inclus / nespecificat = 0.
 */
export function purchaseInbound(state, p, o) {
  let none = { perUnit: 0, perBase: 0, shipmentUnits: null, freightLei: null };
  if (!o || o.freightMode !== 'shipment') return none;
  let freight = need(o.freight, 'costul transportului de la furnizor', true),
    lei = freight * currencyRate(state, o.freightCurrency || 'EUR'),
    units =
      need(o.unitsPerBox, 'bucățile dintr-o cutie (de la furnizor)', true) *
      need(o.boxesPerPallet, 'cutiile pe palet (de la furnizor)', true) *
      need(o.palletsPerShipment, 'paleții pe transport (de la furnizor)', true),
    base = unitDef(o.unit)?.base || o.unit,
    perBase = lei / units;
  return {
    perUnit: perBase / purchaseUnitsRatio(state, p, base, o),
    perBase,
    shipmentUnits: units,
    freightLei: lei,
  };
}

/** Prețul vechi din produs (fără ofertă de achiziție), ca valoare de pornire pentru o ofertă nouă. */
export function legacyPurchasePrice(state, p) {
  // Aceeași ordine ca la calcul: la închideri, € / 1.000 buc (dacă există), altfel lei pe unitatea produsului.
  if (closureSettingsFor(state, p) && p.acquisitionEur1000 != null)
    return { price: p.acquisitionEur1000, currency: 'EUR', unit: '1000 buc' };
  if (p.acquisition != null) return { price: p.acquisition, currency: 'RON', unit: p.unit };
  return null;
}

// ── indexarea ─────────────────────────────────────────────────────────────────────────────────────────────

var conv = (from, to, fx, state) =>
  from === to
    ? 1
    : from === 'USD' || to === 'USD'
      ? currencyRate(state, from) / currencyRate(state, to)
      : from === 'EUR'
        ? fx
        : 1 / fx;

/**
 * Prețul calculat prin indexare și starea ofertei (fără să modifice nimic). Toate valorile în moneda și
 * unitatea ofertei; `delta` = variația materiei prime pe kg, în moneda ofertei.
 */
export function purchaseIndexation(state, p, offer) {
  let rule = resolvePurchaseRule(state, p, offer),
    material = purchaseMaterial(state, rule.materialRef),
    base = offer?.base || null,
    fx = state.config?.fx,
    r = {
      rule,
      material,
      base,
      computed: null,
      delta: null,
      kg: null,
      grams: purchasePieceGrams(state, p, offer),
      impact: null,
      error: '',
      status: 'error',
      active: offer?.activePrice ?? null,
      diff: null,
      pct: null,
    };
  let fail = (status, error) => ((r.status = status), (r.error = error), r);
  if (!offer) return fail('no-base', 'Produsul nu are încă preț de achiziție.');
  if (!(base?.price > 0)) return fail('no-base', 'Introdu prețul de achiziție primit de la furnizor.');
  let status = (s) => (offer.mode === 'manual' ? 'manual' : s);
  if (!rule.materialRef) return fail(status('no-material'), 'Alege materia primă de referință.');
  if (!material) return fail(status('no-material'), 'Materia primă de referință nu mai există în ediție.');
  if (material.price == null)
    return fail(status('no-material-price'), 'Completează prețul ' + material.name + '.');
  if (base.materialPrice == null)
    return fail(status('no-base-material'), 'Completează prețul materiei prime la data prețului de bază.');
  if (base.materialRef && base.materialRef !== material.ref)
    return fail(
      status('no-base-material'),
      'Materia primă de referință s-a schimbat: completează prețul ' +
        material.name +
        ' la data prețului de bază.',
    );
  try {
    r.kg = purchaseKgPer(state, p, offer.unit, offer);
  } catch (e) {
    return fail(status('no-grams'), e.message);
  }
  try {
    let c = conv(material.currency, offer.currency, need(fx, 'cursul EUR/RON', true), state),
      vars = {
        baza: base.price,
        mp_nou: material.price * c,
        mp_baza: base.materialPrice * c,
        delta: (material.price - base.materialPrice) * c,
        kg: r.kg,
        coef: need(rule.coefficient, 'coeficientul de indexare'),
        fix: rule.fixed || 0,
        curs: fx,
      };
    r.delta = vars.delta;
    r.impact = vars.delta * r.kg * vars.coef;
    let v = rule.formula ? evaluateFormula(rule.formula, vars) : vars.baza + r.impact + vars.fix;
    if (!Number.isFinite(v) || v < 0) throw Error('Prețul calculat ar fi negativ.');
    r.computed = round6(v);
  } catch (e) {
    return fail(status('error'), e.message);
  }
  if (r.active != null) {
    r.diff = round6(r.computed - r.active);
    r.pct = r.active > 0 ? r.diff / r.active : null;
  }
  r.status =
    offer.mode === 'manual'
      ? 'manual'
      : offer.activeSource === 'manual'
        ? 'override'
        : Math.abs(r.diff ?? 1) > 1e-9
          ? 'pending'
          : 'auto';
  return r;
}

/** Starea costului de achiziție al unui produs cumpărat (cu sau fără ofertă). */
export function purchaseStatus(state, p) {
  let o = activePurchaseOffer(state, p);
  if (!o) return legacyPurchasePrice(state, p) ? 'manual' : 'no-base';
  return purchaseIndexation(state, p, o).status;
}

/** Produsele cumpărate cu oferta activă și indexarea ei (pentru pagina Costuri de achiziție). */
export function purchaseRows(state) {
  return (state.products || [])
    // 2.27.0: culorile au costul produsului de bază (nu au furnizor propriu).
    .filter((p) => !p.colorOf && isPurchased(state, p))
    .map((p) => {
      let offer = activePurchaseOffer(state, p),
        ix = offer ? purchaseIndexation(state, p, offer) : null;
      return {
        product: p,
        offer,
        ix,
        legacy: offer ? null : legacyPurchasePrice(state, p),
        status: offer ? ix.status : legacyPurchasePrice(state, p) ? 'manual' : 'no-base',
      };
    });
}

/**
 * Previzualizarea: ofertele indexate cu preț calculat diferit de cel activ, grupate pe materie primă.
 * Pentru fiecare materie: prețul de acum, prețul la ultima aprobare (cel mai frecvent) și variația.
 */
export function purchasePreview(state) {
  let groups = new Map();
  for (let r of purchaseRows(state)) {
    if (r.status !== 'pending') continue;
    let m = r.ix.material,
      g = groups.get(m.ref) || { material: m, rows: [], last: new Map() };
    g.rows.push(r);
    let lastMat = r.offer.accepted?.materialPrice ?? r.offer.base?.materialPrice;
    lastMat != null && g.last.set(lastMat, (g.last.get(lastMat) || 0) + 1);
    groups.set(m.ref, g);
  }
  return [...groups.values()].map((g) => {
    let last = [...g.last.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    return {
      material: g.material,
      previous: last,
      change: last != null && g.material.price != null ? g.material.price - last : null,
      rows: g.rows.sort((a, b) => Math.abs(b.ix.pct ?? 0) - Math.abs(a.ix.pct ?? 0)),
    };
  });
}

/** Produsele cumpărate indexate după o materie primă (legătura inversă din Cheltuieli). */
export function purchaseUsage(state, ref) {
  return purchaseRows(state)
    .filter((r) => r.offer && r.offer.mode === 'indexed' && r.ix.rule.materialRef === ref)
    .map((r) => ({
      id: r.product.id,
      name: r.product.name,
      family: r.product.family,
      status: r.status,
      active: r.product.active !== false,
    }));
}

/**
 * Toate trimiterile la o materie primă din costurile de achiziție: relațiile cu furnizorii (orice mod, active sau nu,
 * inclusiv la produse trecute înapoi pe „fabricat”) și regulile pe familii. O materie trimisă nu se poate șterge.
 */
export function purchaseMaterialRefs(state, ref) {
  let names = new Map((state.products || []).map((p) => [p.id, p.name])),
    out = [];
  for (let o of state.purchaseOffers || [])
    o.rule?.materialRef === ref &&
      names.has(o.productId) &&
      !out.some((x) => x.productId === o.productId) &&
      out.push({ productId: o.productId, label: names.get(o.productId) });
  for (let r of state.purchaseRules || [])
    r.materialRef === ref &&
      out.push({ scope: r.scope, label: 'regula familiei ' + scopeLabel(state, r.scope) });
  return out;
}

// ── operațiile (modifică ediția de lucru și scriu istoricul) ─────────────────────────────────────────────
// Cine și în ce revizie: serverul completează by / byName / at / edition la salvare (nu se pot falsifica).

function findOffer(st, id) {
  let o = (st.purchaseOffers || []).find((x) => x.id === id);
  if (!o) throw Error('Oferta de achiziție nu mai există.');
  return o;
}

function log(o, entry, merge = false) {
  let top = o.history?.[0];
  // Setările modificate de mai multe ori în aceeași sesiune (până la salvare) rămân o singură intrare.
  if (merge && top && top.kind === entry.kind && !top.edition) {
    Object.assign(top, entry, { at: new Date().toISOString() });
    return;
  }
  o.history = [
    { id: uid('ph-'), at: new Date().toISOString(), by: null, byName: null, edition: null, ...entry },
    ...(o.history || []),
  ].slice(0, HISTORY_MAX);
}

function productOf(st, o) {
  let p = st.products.find((x) => x.id === o.productId);
  if (!p) throw Error('Produsul ofertei de achiziție nu mai există.');
  return p;
}

/**
 * Prețul activ copiat și în câmpurile vechi ale produsului (lei pe unitatea produsului; la închideri și € / 1.000 buc),
 * ca o revenire la o versiune anterioară a platformei să găsească ultimul preț. Calculul de acum folosește oferta.
 */
function syncLegacy(st, productId) {
  let p = st.products.find((x) => x.id === productId);
  if (!p) return;
  try {
    let r = purchaseUnitCost(st, p, st.config?.fx);
    if (!r) return;
    p.acquisition = Math.round(r.cost * 1e6) / 1e6;
    closureSettingsFor(st, p) &&
      (p.acquisitionEur1000 =
        r.offer.currency === 'EUR' && r.offer.unit === '1000 buc' ? r.offer.activePrice : null);
  } catch {}
}

/** Ofertă nouă pentru un produs (pornește de la prețul vechi din produs, dacă există). */
export function addPurchaseOffer(st, productId, fields = {}) {
  let p = st.products.find((x) => x.id === productId);
  if (!p) throw Error('Produsul nu mai există.');
  st.purchaseOffers ??= [];
  if (st.purchaseOffers.filter((o) => o.productId === productId).length >= 20)
    throw Error('Un produs poate avea cel mult 20 de furnizori.');
  let legacy = legacyPurchasePrice(st, p),
    first = !st.purchaseOffers.some((o) => o.productId === productId),
    o = {
      id: fields.id || uid('po-'),
      productId,
      supplierId: fields.supplierId ?? null,
      supplierName: null,
      active: true,
      currency: fields.currency || (first && legacy ? legacy.currency : p.family === 'film' ? 'RON' : 'EUR'),
      unit:
        fields.unit ||
        (first && legacy ? legacy.unit : ['closures', 'dosing'].includes(p.family) ? '1000 buc' : p.unit),
      mode: 'manual',
      base: null,
      rule: { materialRef: null, coefficient: null, formula: null },
      fixed: 0,
      grams: null,
      manual: null,
      accepted: null,
      activePrice: null,
      activeSource: 'base',
      history: [],
    };
  st.purchaseOffers.push(o);
  if (first && legacy && fields.price == null)
    setPurchaseBase(st, o.id, legacy.price, 'Preț preluat din fișa produsului');
  else if (fields.price != null) setPurchaseBase(st, o.id, fields.price, fields.note || '');
  first && (p.purchaseOfferId = o.id);
  syncLegacy(st, productId);
  return o.id;
}

/** Furnizorul activ al produsului (relația folosită la preț). */
export function setActivePurchaseOffer(st, productId, offerId) {
  let p = st.products.find((x) => x.id === productId),
    o = findOffer(st, offerId);
  if (!p || o.productId !== productId) throw Error('Oferta nu aparține produsului.');
  o.active = true;
  if (p.purchaseOfferId !== offerId) {
    p.purchaseOfferId = offerId;
    log(o, { kind: 'supplier', note: 'Furnizor activ pentru produs', active: o.activePrice });
  }
  syncLegacy(st, productId);
}

/** Câmpurile relației: furnizor, monedă, unitate, gramaj, adaos fix, regula proprie, activă. */
export function updatePurchaseOffer(st, offerId, patch) {
  let o = findOffer(st, offerId),
    before = JSON.stringify([o.currency, o.unit]),
    rb = JSON.stringify([o.rule, o.fixed, o.grams]);
  for (let k of [
    'supplierId',
    'currency',
    'unit',
    'grams',
    'fixed',
    'active',
    'freightMode',
    'freight',
    'freightCurrency',
    'unitsPerBox',
    'boxesPerPallet',
    'palletsPerShipment',
  ])
    k in patch && (o[k] = patch[k]);
  patch.rule && (o.rule = { ...(o.rule || {}), ...patch.rule });
  if (JSON.stringify([o.currency, o.unit]) !== before && o.base) {
    // Prețul nu se convertește automat: aceeași valoare în altă monedă / unitate ar fi alt preț.
    log(
      o,
      {
        kind: 'setting',
        note:
          'Moneda / unitatea prețului: ' +
          priceUnitText(o) +
          '. Reintrodu prețul furnizorului în noua unitate.',
      },
      true,
    );
  }
  JSON.stringify([o.rule, o.fixed, o.grams]) !== rb &&
    log(
      o,
      {
        kind: 'rule',
        note: 'Regula de indexare modificată',
        materialRef: o.rule?.materialRef ?? null,
        coefficient: o.rule?.coefficient ?? null,
        formula: o.rule?.formula ?? null,
        fixed: o.fixed ?? 0,
        grams: o.grams ?? null,
      },
      true,
    );
  syncLegacy(st, o.productId);
}

/** Modul de preț: manual (prețul introdus) sau indexat (după materia primă). Prețul activ nu se schimbă. */
export function setPurchaseMode(st, offerId, mode) {
  let o = findOffer(st, offerId);
  if (o.mode === mode) return;
  o.mode = mode;
  let note = mode === 'indexed' ? 'Mod indexat după materia primă' : 'Mod manual';
  if (mode === 'indexed' && o.base && o.base.materialPrice == null) {
    // Prețul furnizorului fusese introdus fără materie primă: baza ia prețul de acum (se poate corecta).
    let p = productOf(st, o),
      m = purchaseMaterial(st, resolvePurchaseRule(st, p, o).materialRef);
    m?.price != null &&
      ((o.base.materialPrice = m.price),
      (o.base.materialRef = m.ref),
      (note +=
        '; prețul materiei prime la bază = prețul de acum (de corectat dacă prețul furnizorului e mai vechi)'));
  }
  log(o, { kind: 'mode', note, active: o.activePrice, baseMaterialPrice: o.base?.materialPrice ?? null });
}

/**
 * Prețul primit de la furnizor devine noua bază (și prețul activ), legat de prețul materiei prime de acum.
 * Istoricul păstrează cât prevedea indexarea și diferența față de prețul real.
 */
export function setPurchaseBase(st, offerId, price, note = '') {
  let o = findOffer(st, offerId),
    p = productOf(st, o);
  need(price, 'prețul furnizorului', true);
  let before = o.base ? purchaseIndexation(st, p, o) : null,
    rule = resolvePurchaseRule(st, p, o),
    m = purchaseMaterial(st, rule.materialRef);
  o.base = {
    price,
    materialRef: m?.ref ?? null,
    materialPrice: m?.price ?? null,
    edition: null,
    at: new Date().toISOString(),
  };
  ((o.activePrice = price), (o.activeSource = 'base'), (o.accepted = null));
  log(o, {
    kind: 'base',
    note,
    basePrice: price,
    materialRef: m?.ref ?? null,
    materialPrice: m?.price ?? null,
    computed: before?.computed ?? null,
    active: price,
    currency: o.currency,
    unit: o.unit,
  });
  syncLegacy(st, o.productId);
}

/** Prețul materiei prime la data prețului de bază (corectare, dacă prețul furnizorului e mai vechi). */
export function setPurchaseBaseMaterial(st, offerId, value) {
  let o = findOffer(st, offerId);
  if (!o.base) throw Error('Introdu întâi prețul furnizorului.');
  let ref = resolvePurchaseRule(st, productOf(st, o), o).materialRef;
  ((o.base.materialPrice = value), (o.base.materialRef = ref ?? null));
  log(o, {
    kind: 'setting',
    note: 'Prețul materiei prime la bază',
    materialRef: ref ?? null,
    baseMaterialPrice: value,
  });
}

/** Aprobarea prețurilor calculate (una sau mai multe relații): devin prețuri active în această revizie. */
export function acceptPurchasePrices(st, offerIds, kind = 'accept') {
  let n = 0;
  for (let id of offerIds) {
    let o = findOffer(st, id),
      p = productOf(st, o),
      ix = purchaseIndexation(st, p, o);
    if (ix.computed == null) throw Error(p.name + ': ' + (ix.error || 'prețul calculat lipsește.'));
    let before = o.activePrice;
    o.accepted = {
      price: ix.computed,
      materialRef: ix.material.ref,
      materialPrice: ix.material.price,
      edition: null,
      at: new Date().toISOString(),
    };
    ((o.activePrice = ix.computed), (o.activeSource = 'indexed'));
    log(o, {
      kind,
      basePrice: o.base.price,
      materialRef: ix.material.ref,
      materialPrice: ix.material.price,
      baseMaterialPrice: o.base.materialPrice,
      delta: ix.delta,
      kg: ix.kg,
      coefficient: ix.rule.coefficient,
      fixed: ix.rule.fixed,
      formula: ix.rule.formula,
      computed: ix.computed,
      activeBefore: before,
      active: ix.computed,
    });
    syncLegacy(st, o.productId);
    n++;
  }
  return n;
}

/** Prețul introdus manual devine activ; baza și calculul rămân (se poate reveni oricând la calcul). */
export function overridePurchasePrice(st, offerId, price, note = '') {
  let o = findOffer(st, offerId),
    p = productOf(st, o);
  need(price, 'prețul manual', true);
  let ix = purchaseIndexation(st, p, o),
    before = o.activePrice;
  o.manual = { price, note, at: new Date().toISOString(), edition: null };
  ((o.activePrice = price), (o.activeSource = 'manual'));
  log(o, {
    kind: 'manual',
    note,
    computed: ix.computed,
    manual: price,
    activeBefore: before,
    active: price,
    materialPrice: ix.material?.price ?? null,
  });
  syncLegacy(st, o.productId);
}

/** Revenire la calcul automat: prețul calculat de acum redevine activ (aceeași bază și aceeași regulă). */
export function revertPurchaseToIndexed(st, offerId) {
  return acceptPurchasePrices(st, [offerId], 'revert');
}

/** Ștergerea unei relații fără istoric (adăugată din greșeală); cele cu istoric se dezactivează. */
export function removePurchaseOffer(st, offerId) {
  let o = findOffer(st, offerId),
    p = productOf(st, o);
  if ((o.history || []).some((h) => h.edition)) {
    o.active = false;
    log(o, { kind: 'supplier', note: 'Relație dezactivată' });
  } else st.purchaseOffers = st.purchaseOffers.filter((x) => x.id !== offerId);
  p.purchaseOfferId === offerId && (p.purchaseOfferId = activePurchaseOffer(st, p)?.id ?? null);
  syncLegacy(st, p.id);
}

/** Regula unei familii: materia primă, coeficientul, formula (null = fără valoare proprie). */
export function setPurchaseRule(st, scope, patch) {
  st.purchaseRules ??= [];
  let r = st.purchaseRules.find((x) => x.scope === scope);
  r ||
    st.purchaseRules.push(
      (r = { id: uid('pr-'), scope, materialRef: null, coefficient: null, formula: null }),
    );
  Object.assign(r, patch);
  if (r.materialRef == null && r.coefficient == null && !r.formula)
    st.purchaseRules = st.purchaseRules.filter((x) => x !== r);
}

/** Materie primă de referință (doar pentru indexare, ex. PET, PP), cu preț pe kg. */
export function addMaterialIndex(st, name, currency = 'EUR') {
  let n = String(name || '').trim();
  if (!n || n.length > 120) throw Error('Completează denumirea materiei prime.');
  st.materialIndices ??= [];
  if (st.materialIndices.some((m) => m.name.toLocaleLowerCase('ro') === n.toLocaleLowerCase('ro')))
    throw Error('Materia primă există deja.');
  let id = uid('mi-');
  st.materialIndices.push({ id, name: n, currency, price: null });
  return id;
}

export function removeMaterialIndex(st, id) {
  let used = purchaseMaterialRefs(st, 'index:' + id);
  if (used.length)
    throw Error(
      'Materia primă este folosită în costurile de achiziție: ' +
        used
          .slice(0, 4)
          .map((x) => x.label)
          .join(', ') +
        (used.length > 4 ? ' și încă ' + (used.length - 4) : '') +
        '.',
    );
  st.materialIndices = (st.materialIndices || []).filter((m) => m.id !== id);
}
